<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\InvoiceIssuedMail;
use App\Models\Event;
use App\Services\AdminNotificationService;
use App\Services\KanbanTransitionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

class ClientEventController extends Controller
{
    public function __construct(
        protected KanbanTransitionService $transitionService
    ) {}

    /**
     * Mengambil daftar seluruh event yang dimiliki oleh klien yang sedang login.
     */
    public function index(Request $request): JsonResponse
    {
        $events = Event::with([
            'vendorAssignments' => fn ($query) => $query->where('eo_offer_status', '!=', 'rejected'),
            'vendorAssignments.package.images',
            'vendorAssignments.vendor',
            'vendorAssignments.vendor.reviews' => fn ($q) => $q->with('client:id,name,avatar_url')->latest()->take(5),
            'vendorAssignments.progressLogs' => fn ($query) => $query->where('is_visible_to_client', true)->orderByDesc('created_at'),
            'payments',
        ])
            ->where('client_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->get();

        $events->each($this->prepareClientEvent(...));

        return response()->json([
            'events' => $events,
        ]);
    }

    /**
     * Menampilkan detail suatu event milik klien.
     */
    public function show(Request $request, Event $event): JsonResponse
    {
        if ($event->client_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses ke acara ini.',
            ], 403);
        }

        $event->load([
            'vendorAssignments' => fn ($query) => $query->where('eo_offer_status', '!=', 'rejected'),
            'vendorAssignments.package.images',
            'vendorAssignments.vendor',
            'vendorAssignments.vendor.reviews' => fn ($q) => $q->with('client:id,name,avatar_url')->latest()->take(5),
            'vendorAssignments.progressLogs' => fn ($query) => $query->where('is_visible_to_client', true)->orderByDesc('created_at'),
            'payments',
        ]);

        $this->prepareClientEvent($event);

        return response()->json([
            'event' => $event,
        ]);
    }

    /**
     * Endpoint bagi klien untuk menyetujui penawaran EO.
     * Mengubah seluruh assignment aktif menjadi approved dan memicu transisi ke awaiting_dp.
     */
    public function approveQuotation(Request $request, Event $event): JsonResponse
    {
        if ($event->client_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses ke acara ini.',
            ], 403);
        }

        if ($event->kanban_status !== 'client_review') {
            throw ValidationException::withMessages([
                'event' => ['Acara ini tidak sedang dalam tahap review klien.'],
            ]);
        }

        // Validasi persetujuan Syarat dan Ketentuan
        $validated = $request->validate([
            'terms_accepted' => ['required', 'accepted'],
        ], [
            'terms_accepted.required' => 'Anda harus menyetujui Syarat dan Ketentuan terlebih dahulu.',
            'terms_accepted.accepted' => 'Anda harus menyetujui Syarat dan Ketentuan terlebih dahulu.',
        ]);

        $updatedEvent = DB::transaction(function () use ($event): Event {
            $lockedEvent = $this->lockEventForQuotationReview($event);
            $lockedEvent->update([
                'terms_accepted_at' => now(),
                'terms_version' => '1.0',
            ]);

            $lockedEvent->vendorAssignments()
                ->where('eo_offer_status', '!=', 'rejected')
                ->update(['client_approval' => 'approved']);

            return $this->transitionService->transition($lockedEvent, 'awaiting_dp');
        });

        // Kirim email tagihan DP ke klien
        $dpPayment = $updatedEvent->payments()->where('payment_type', 'dp')->first();
        $clientEmail = $request->user()->email;
        if ($clientEmail) {
            try {
                Mail::to($clientEmail)->send(new InvoiceIssuedMail($updatedEvent, $dpPayment));
            } catch (\Throwable $e) {
                Log::warning("Gagal mengirim email InvoiceIssuedMail ke {$clientEmail}: ".$e->getMessage());
            }
        }

        // Kirim notifikasi internal ke Admin EO
        AdminNotificationService::notifyAdmins(
            title: 'Penawaran Disetujui Klien',
            message: "Klien {$request->user()->name} telah menyetujui penawaran acara '{$event->event_name}'. Menunggu pembayaran DP.",
            category: 'payment',
            actionUrl: '/admin/payments',
            metadata: ['event_id' => $event->id]
        );

        return response()->json([
            'message' => 'Penawaran berhasil disetujui. Tagihan pembayaran DP telah diterbitkan.',
            'event' => $this->prepareClientEvent($updatedEvent),
        ]);
    }

    /**
     * Endpoint bagi klien untuk meminta revisi penawaran kepada EO.
     * Memicu transisi client_review -> drafting_quotation.
     */
    public function requestRevision(Request $request, Event $event): JsonResponse
    {
        if ($event->client_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses ke acara ini.',
            ], 403);
        }

        if ($event->kanban_status !== 'client_review') {
            throw ValidationException::withMessages([
                'event' => ['Acara ini tidak sedang dalam tahap review klien.'],
            ]);
        }

        $validated = $request->validate([
            'note' => ['nullable', 'string', 'max:1000'],
        ]);

        $updatedEvent = DB::transaction(fn (): Event => $this->transitionService->transition(
            $this->lockEventForQuotationReview($event),
            'drafting_quotation',
            ['revision_note' => $validated['note'] ?? null],
        ));

        // Kirim notifikasi internal ke Admin EO
        AdminNotificationService::notifyAdmins(
            title: 'Permintaan Revisi Penawaran',
            message: "Klien {$request->user()->name} mengajukan revisi penawaran acara '{$event->event_name}'.",
            category: 'order',
            actionUrl: '/admin/orders',
            metadata: ['event_id' => $event->id]
        );

        return response()->json([
            'message' => 'Permintaan revisi berhasil dikirim ke Event Organizer.',
            'event' => $this->prepareClientEvent($updatedEvent),
        ]);
    }

    private function lockEventForQuotationReview(Event $event): Event
    {
        $lockedEvent = Event::query()->lockForUpdate()->findOrFail($event->id);

        if ($lockedEvent->kanban_status !== 'client_review') {
            throw ValidationException::withMessages([
                'event' => ['Acara ini tidak sedang dalam tahap review klien.'],
            ]);
        }

        return $lockedEvent;
    }

    private function prepareClientEvent(Event $event): Event
    {
        $canRevealVendor = $event->canRevealVendorIdentity();
        $event->is_vendor_unmasked = $canRevealVendor;

        foreach ($event->vendorAssignments as $assignment) {
            $vendor = $assignment->vendor;
            if (! $vendor) {
                continue;
            }

            $vendor->setVisible([
                'id', 'category', 'business_name', 'contact_number', 'social_media',
                'address', 'description', 'image_url', 'average_rating', 'review_count', 'reviews',
            ]);

            if (! $canRevealVendor) {
                $category = ucfirst($vendor->category ?? 'Layanan');
                $vendor->business_name = "Mitra {$category} EO";
                $vendor->contact_number = null;
                $vendor->social_media = null;
                $vendor->address = null;
                $vendor->description = null;
                $vendor->image_url = null;
                $vendor->unsetRelation('reviews');
            }
        }

        return $event;
    }
}
