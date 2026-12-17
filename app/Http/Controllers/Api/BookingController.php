<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreBookingRequest;
use App\Models\Event;
use App\Models\User;
use App\Services\AdminNotificationService;
use App\Services\EventScheduleLockService;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

class BookingController extends Controller
{
    /**
     * Nomor WhatsApp default jika belum ada akun EO yang mengisi nomor telepon di profil.
     */
    private const DEFAULT_EO_WHATSAPP = '6281234567890';

    /**
     * Mengembalikan nomor WhatsApp EO terbaru yang diperbarui di profil (dengan fallback default).
     */
    public function eoContact(): JsonResponse
    {
        $eo = User::query()
            ->where('role', 'eo')
            ->whereNotNull('phone')
            ->where('phone', '!=', '')
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->first(['id', 'name', 'phone']);

        $normalized = $this->normalizeWhatsAppPhone($eo?->phone);
        $isFallback = $normalized === null;

        return response()->json([
            'phone' => $normalized ?? self::DEFAULT_EO_WHATSAPP,
            'display_phone' => $eo?->phone,
            'eo_name' => $eo?->name ?? 'Admin EO Evento',
            'is_fallback' => $isFallback,
        ]);
    }

    /**
     * Menormalisasi nomor telepon Indonesia ke format digit WhatsApp (contoh: 0812-345 -> 62812345).
     */
    private function normalizeWhatsAppPhone(?string $rawPhone): ?string
    {
        if (! $rawPhone) {
            return null;
        }

        $digits = preg_replace('/\D+/', '', $rawPhone);
        if (! $digits) {
            return null;
        }

        if (str_starts_with($digits, '0')) {
            return '62'.substr($digits, 1);
        }

        if (str_starts_with($digits, '8')) {
            return '62'.$digits;
        }

        return $digits;
    }

    /**
     * Mengembalikan daftar tanggal yang sudah dibooking dalam format JSON (array tanggal).
     * Mendukung rentang tanggal acara multi-day.
     *
     * @return JsonResponse list<string> (e.g. ["2026-10-25", "2026-10-26"])
     */
    public function bookedDates(): JsonResponse
    {
        $events = Event::query()
            ->whereNotIn('kanban_status', ['rejected', 'cancelled'])
            ->orderBy('event_date', 'asc')
            ->get(['event_date', 'end_date', 'is_multi_day']);

        $dates = collect();

        foreach ($events as $event) {
            $startDate = Carbon::parse($event->event_date);
            if ($event->is_multi_day && $event->end_date) {
                $endDate = Carbon::parse($event->end_date);
                while ($startDate->lte($endDate)) {
                    $dates->push($startDate->format('Y-m-d'));
                    $startDate->addDay();
                }
            } else {
                $dates->push($startDate->format('Y-m-d'));
            }
        }

        return response()->json($dates->unique()->sort()->values()->all());
    }

    /**
     * Menyimpan booking baru dari klien.
     * Terapkan validasi ketat bahwa satu tanggal hanya untuk satu acara,
     * aturan range tanggal multi-day, serta batas minimal pemesanan H-min dinamis sesuai kategori.
     *
     * @throws ValidationException
     */
    public function store(StoreBookingRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $isMultiDay = (bool) ($validated['is_multi_day'] ?? false);

        $hasOwnVenue = (bool) $validated['has_own_venue'];
        $venueValue = $hasOwnVenue
            ? ($validated['venue'] ?? null)
            : sprintf(
                'Preferensi Area: %s, %s',
                trim((string) $validated['preferred_city']),
                trim((string) $validated['preferred_province'])
            );

        $endDate = $isMultiDay ? ($validated['end_date'] ?? null) : null;

        try {
            $event = app(EventScheduleLockService::class)->runWithScheduleLock(
                startDate: $validated['event_date'],
                endDate: $endDate,
                conflictMessage: 'Tanggal sudah terisi',
                callback: fn (): Event => Event::create([
                    'client_id' => $request->user()->id,
                    'event_name' => $validated['event_name'],
                    'category' => $validated['category'],
                    'guest_count' => $validated['guest_count'],
                    'budget' => $validated['budget'],
                    'has_own_venue' => $hasOwnVenue,
                    'venue' => $venueValue,
                    'lat' => $hasOwnVenue ? ($validated['lat'] ?? null) : null,
                    'lng' => $hasOwnVenue ? ($validated['lng'] ?? null) : null,
                    'event_date' => $validated['event_date'],
                    'is_multi_day' => $isMultiDay,
                    'end_date' => $endDate,
                    'kanban_status' => 'request',
                ]),
            );
        } catch (UniqueConstraintViolationException|QueryException $e) {
            throw ValidationException::withMessages([
                'event_date' => ['Tanggal sudah terisi'],
            ]);
        }

        AdminNotificationService::notifyAdmins(
            title: 'Pesanan Acara Baru Masuk',
            message: "Klien {$request->user()->name} mengajukan pesanan acara '{$event->event_name}' ({$event->category}).",
            category: 'order',
            actionUrl: '/admin/orders',
            metadata: ['event_id' => $event->id]
        );

        return response()->json([
            'message' => 'Booking acara berhasil dibuat.',
            'event' => [
                'id' => $event->id,
                'client_id' => $event->client_id,
                'event_name' => $event->event_name,
                'category' => $event->category,
                'guest_count' => $event->guest_count,
                'budget' => $event->budget,
                'has_own_venue' => $event->has_own_venue,
                'venue' => $event->venue,
                'lat' => $event->lat,
                'lng' => $event->lng,
                'event_date' => Carbon::parse($event->event_date)->format('Y-m-d'),
                'is_multi_day' => $event->is_multi_day,
                'end_date' => $event->end_date ? Carbon::parse($event->end_date)->format('Y-m-d') : null,
                'kanban_status' => $event->kanban_status,
                'created_at' => $event->created_at?->toISOString(),
                'updated_at' => $event->updated_at?->toISOString(),
            ],
        ], 201);
    }
}
