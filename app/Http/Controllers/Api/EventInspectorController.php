<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\RescheduleEventRequest;
use App\Http\Resources\EventInspectorResource;
use App\Mail\CancellationApprovedMail;
use App\Mail\EventRescheduledMail;
use App\Models\Event;
use App\Services\EventScheduleLockService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

class EventInspectorController extends Controller
{
    /**
     * Menampilkan detail read-only satu event untuk Board Inspector.
     *
     * Catatan: tidak ada pengecekan kepemilikan karena aplikasi ini diasumsikan
     * memiliki satu EO; middleware `role:eo` pada route sudah cukup.
     */
    public function show(Event $event): EventInspectorResource
    {
        $event->load([
            'client:id,name',
            'vendorAssignments' => fn ($query) => $query->orderBy('id'),
            'vendorAssignments.vendor:id,business_name,category',
        ]);

        return new EventInspectorResource($event);
    }

    /**
     * Mengubah tanggal pelaksanaan acara (Reschedule) oleh EO
     * untuk acara berstatus Request hingga Menunggu DP, serta memperbarui updated_at.
     */
    public function reschedule(RescheduleEventRequest $request, Event $event): JsonResponse
    {
        $validated = $request->validated();
        $isMultiDay = (bool) ($validated['is_multi_day'] ?? false);
        $newEndDate = $isMultiDay ? $validated['end_date'] : null;

        [$event, $previousSchedule, $newSchedule] = app(EventScheduleLockService::class)->runWithScheduleLock(
            startDate: $validated['event_date'],
            endDate: $newEndDate,
            conflictMessage: 'Tanggal tujuan bentrok dengan acara lain yang sudah terjadwal.',
            ignoreEventId: $event->id,
            callback: function () use ($event, $validated, $isMultiDay, $newEndDate): array {
                $event = Event::query()->lockForUpdate()->findOrFail($event->id);
                if (! in_array($event->kanban_status, RescheduleEventRequest::ALLOWED_STATUSES, true)) {
                    throw ValidationException::withMessages([
                        'event_date' => ['Reschedule hanya diperbolehkan untuk acara dengan status Request hingga Menunggu DP.'],
                    ]);
                }

                $previousSchedule = $this->formatSchedule($event);
                $event->is_multi_day = $isMultiDay;
                $event->event_date = $validated['event_date'];
                $event->end_date = $newEndDate;
                $event->updated_at = Carbon::now();
                $event->save();

                return [$event, $previousSchedule, $this->formatSchedule($event)];
            },
        );

        $event->load([
            'client:id,name,email',
            'vendorAssignments' => fn ($query) => $query->orderBy('id'),
            'vendorAssignments.package:id,vendor_id,package_name,price',
            'vendorAssignments.vendor:id,business_name,category',
            'payments',
        ]);

        if ($previousSchedule !== $newSchedule) {
            $this->sendRescheduleEmails($event, $previousSchedule, $newSchedule);
        }

        return response()->json([
            'message' => 'Jadwal acara berhasil diperbarui (Reschedule).',
            'data' => new EventInspectorResource($event),
            'event' => $event,
        ]);
    }

    private function formatSchedule(Event $event): string
    {
        $start = $event->event_date->locale('id')->translatedFormat('d F Y');

        if ($event->is_multi_day && $event->end_date) {
            return $start.' – '.$event->end_date->locale('id')->translatedFormat('d F Y');
        }

        return $start;
    }

    private function sendRescheduleEmails(Event $event, string $previousSchedule, string $newSchedule): void
    {
        $recipients = $event->vendorAssignments()
            ->where('eo_offer_status', 'accepted')
            ->with('vendor.user:id,email')
            ->get()
            ->pluck('vendor.user.email')
            ->filter()
            ->mapWithKeys(fn (string $email) => [$email => url('/vendor/job-offers')]);

        if ($event->client?->email) {
            $recipients->put($event->client->email, url('/client/booked-events'));
        }

        foreach ($recipients as $email => $portalUrl) {
            try {
                Mail::to($email)->send(new EventRescheduledMail(
                    $event->event_name,
                    $previousSchedule,
                    $newSchedule,
                    $portalUrl,
                ));
            } catch (\Throwable $e) {
                Log::warning('Gagal mengirim email perubahan jadwal acara.', [
                    'event_id' => $event->id,
                    'exception' => $e,
                ]);
            }
        }
    }

    /**
     * Mengatur Biaya Jasa EO per acara saat berada pada tahap Penyusunan Penawaran.
     */
    public function updateEoFee(Request $request, Event $event): JsonResponse
    {
        $validated = $request->validate([
            'eo_fee' => ['required', 'numeric', 'gt:0', 'max:9999999999.99'],
        ], [
            'eo_fee.required' => 'Biaya jasa EO wajib diisi.',
            'eo_fee.numeric' => 'Biaya jasa EO harus berupa angka.',
            'eo_fee.gt' => 'Biaya jasa EO harus lebih dari Rp 0.',
            'eo_fee.max' => 'Biaya jasa EO terlalu besar.',
        ]);

        $updatedEvent = DB::transaction(function () use ($event, $validated): Event {
            $lockedEvent = Event::query()->lockForUpdate()->findOrFail($event->id);

            if (! $lockedEvent->canManageVendors()) {
                throw ValidationException::withMessages([
                    'event' => ['Biaya jasa EO hanya dapat diubah saat acara berada di tahap Penyusunan Penawaran.'],
                ]);
            }

            $lockedEvent->update([
                'eo_fee' => $validated['eo_fee'],
            ]);

            return $lockedEvent->fresh([
                'client:id,name',
                'vendorAssignments' => fn ($query) => $query->orderBy('id'),
                'vendorAssignments.vendor:id,business_name,category',
            ]);
        });

        return response()->json([
            'message' => 'Biaya jasa EO berhasil disimpan.',
            'data' => new EventInspectorResource($updatedEvent),
        ]);
    }

    /**
     * Membatalkan acara oleh EO dengan menyertakan alasan pembatalan.
     * Mengubah status acara menjadi cancelled, membebaskan jadwal vendor terkait,
     * serta mempertahankan data (tanpa hard delete).
     */
    public function cancel(Request $request, Event $event): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['required_without:cancellation_reason', 'nullable', 'string', 'max:1000'],
            'cancellation_reason' => ['required_without:reason', 'nullable', 'string', 'max:1000'],
        ], [
            'reason.required_without' => 'Alasan pembatalan wajib diisi.',
            'cancellation_reason.required_without' => 'Alasan pembatalan wajib diisi.',
            'reason.max' => 'Alasan pembatalan maksimal 1000 karakter.',
            'cancellation_reason.max' => 'Alasan pembatalan maksimal 1000 karakter.',
        ]);

        $reason = $validated['reason'] ?? $validated['cancellation_reason'];

        $event = DB::transaction(function () use ($event, $reason): Event {
            $lockedEvent = Event::query()->lockForUpdate()->findOrFail($event->id);

            if ($lockedEvent->kanban_status === 'cancelled') {
                throw ValidationException::withMessages([
                    'event' => ['Acara sudah dibatalkan sebelumnya.'],
                ]);
            }

            if (in_array($lockedEvent->kanban_status, ['done', 'rejected'], true)) {
                throw ValidationException::withMessages([
                    'event' => ['Acara yang sudah selesai atau ditolak tidak dapat dibatalkan.'],
                ]);
            }

            $now = Carbon::now();
            $updateData = [
                'kanban_status' => 'cancelled',
                'cancellation_reason' => $reason,
                'cancelled_at' => $now,
            ];

            // Sinkronkan pengajuan pembatalan klien bila sedang pending agar tidak tertinggal di antrean
            if ($lockedEvent->cancellation_request_status === 'pending') {
                $updateData['cancellation_request_status'] = 'approved';
                $updateData['cancellation_review_note'] = $reason;
                $updateData['cancellation_reviewed_at'] = $now;
            }

            $lockedEvent->update($updateData);

            // Bebaskan seluruh jadwal vendor terkait
            $lockedEvent->vendorAssignments()->update([
                'eo_offer_status' => 'cancelled',
            ]);

            return $lockedEvent;
        });

        $event->load([
            'client:id,name,email',
            'vendorAssignments' => fn ($query) => $query->orderBy('id'),
            'vendorAssignments.package:id,vendor_id,package_name,price',
            'vendorAssignments.vendor:id,business_name,category',
            'payments',
        ]);

        $daysUntilEvent = $event->event_date
            ? (int) now()->startOfDay()->diffInDays($event->event_date, false)
            : 0;
        $forfeitDays = (int) config('evento.cancellation_dp_forfeit_days', 30);
        $isDpForfeited = $event->event_date ? ($daysUntilEvent <= $forfeitDays) : false;

        $clientEmail = $event->client?->email;
        if ($clientEmail) {
            Mail::to($clientEmail)->queue(
                new CancellationApprovedMail(
                    event: $event,
                    isDpForfeited: $isDpForfeited,
                    reviewNote: $reason,
                )
            );
        }

        return response()->json([
            'message' => 'Acara berhasil dibatalkan.',
            'data' => new EventInspectorResource($event),
            'event' => $event,
        ]);
    }
}
