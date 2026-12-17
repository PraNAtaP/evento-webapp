<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\EventCategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminSmartCalendarTest extends TestCase
{
    use RefreshDatabase;

    private function futureDate(int $days): string
    {
        return now()->addDays($days)->format('Y-m-d');
    }

    public function test_unauthenticated_and_non_eo_users_cannot_access_smart_calendar(): void
    {
        $this->getJson('/api/admin/smart-calendar')->assertUnauthorized();
        $this->postJson('/api/admin/smart-calendar/bookings', [])->assertUnauthorized();

        foreach ([User::factory()->client()->create(), User::factory()->vendor()->create()] as $forbidden) {
            $this->actingAs($forbidden, 'sanctum')
                ->getJson('/api/admin/smart-calendar')
                ->assertForbidden();

            $this->actingAs($forbidden, 'sanctum')
                ->postJson('/api/admin/smart-calendar/bookings', [])
                ->assertForbidden();
        }
    }

    public function test_index_returns_expanded_booked_dates_excluding_cancelled_and_rejected_events(): void
    {
        $eo = User::factory()->eo()->create();
        $client = User::factory()->client()->create(['name' => 'Dian Kartika']);

        $singleDate = $this->futureDate(20);
        $multiStart = $this->futureDate(30);
        $multiMid = $this->futureDate(31);
        $multiEnd = $this->futureDate(32);

        $singleEvent = Event::factory()->create([
            'client_id' => $client->id,
            'event_date' => $singleDate,
            'kanban_status' => 'request',
        ]);

        $multiEvent = Event::factory()->draftingQuotation()->create([
            'client_id' => $eo->id,
            'booked_by_eo' => true,
            'manual_client_name' => 'Tamu Walk-in',
            'event_date' => $multiStart,
            'is_multi_day' => true,
            'end_date' => $multiEnd,
        ]);

        Event::factory()->create([
            'client_id' => $client->id,
            'event_date' => $this->futureDate(40),
            'kanban_status' => 'rejected',
        ]);
        Event::factory()->create([
            'client_id' => $client->id,
            'event_date' => $this->futureDate(41),
            'kanban_status' => 'cancelled',
        ]);

        $response = $this->actingAs($eo, 'sanctum')->getJson('/api/admin/smart-calendar');

        $response->assertOk()
            ->assertJsonPath('booked_dates', [$singleDate, $multiStart, $multiMid, $multiEnd])
            ->assertJsonPath("events_by_date.{$singleDate}.id", $singleEvent->id)
            ->assertJsonPath("events_by_date.{$singleDate}.client_name", 'Dian Kartika')
            ->assertJsonPath("events_by_date.{$multiMid}.id", $multiEvent->id)
            ->assertJsonPath("events_by_date.{$multiMid}.client_name", 'Tamu Walk-in')
            ->assertJsonCount(1, 'clients')
            ->assertJsonPath('clients.0.id', $client->id);
    }

    public function test_eo_can_create_manual_walk_in_booking_without_min_days_lead_time(): void
    {
        $eo = User::factory()->eo()->create();
        $tomorrow = $this->futureDate(1);

        $response = $this->actingAs($eo, 'sanctum')
            ->postJson('/api/admin/smart-calendar/bookings', [
                'manual_client_name' => 'Bapak Hendra',
                'manual_client_contact' => '081234567890',
                'event_name' => 'Pernikahan Mendadak',
                'category' => 'wedding',
                'guest_count' => 200,
                'budget' => 75000000,
                'has_own_venue' => false,
                'venue' => 'Harus Dikosongkan',
                'event_date' => $tomorrow,
            ]);

        $response->assertCreated()
            ->assertJsonPath('event.booked_by_eo', true)
            ->assertJsonPath('event.client_id', $eo->id)
            ->assertJsonPath('event.manual_client_name', 'Bapak Hendra')
            ->assertJsonPath('event.venue', null)
            ->assertJsonPath('event.kanban_status', 'request');

        $this->assertDatabaseHas('events', [
            'event_name' => 'Pernikahan Mendadak',
            'booked_by_eo' => 1,
            'estimated_budget' => 75000000,
        ]);
    }

    public function test_eo_can_create_multi_day_booking_with_registered_client_and_own_venue(): void
    {
        $eo = User::factory()->eo()->create();
        $client = User::factory()->client()->create();
        $start = $this->futureDate(15);
        $end = $this->futureDate(17);

        $this->actingAs($eo, 'sanctum')
            ->postJson('/api/admin/smart-calendar/bookings', [
                'client_id' => $client->id,
                'event_name' => 'Konferensi Tahunan',
                'category' => 'seminar',
                'guest_count' => 300,
                'budget' => 120000000,
                'has_own_venue' => true,
                'venue' => 'JCC Senayan',
                'lat' => -6.2146,
                'lng' => 106.8072,
                'start_date' => $start,
                'is_multi_day' => true,
                'end_date' => $end,
            ])
            ->assertCreated()
            ->assertJsonPath('event.client_id', $client->id)
            ->assertJsonPath('event.has_own_venue', true)
            ->assertJsonPath('event.venue', 'JCC Senayan')
            ->assertJsonPath('event.is_multi_day', true)
            ->assertJsonPath('event.end_date', $end);
    }

    public function test_store_validates_client_venue_category_dates_and_schedule_conflicts(): void
    {
        $eo = User::factory()->eo()->create();
        $inactiveCategory = EventCategory::factory()->inactive()->create(['slug' => 'festival-lama']);

        // Tanpa client_id maupun manual_client_name + has_own_venue tanpa koordinat
        $this->actingAs($eo, 'sanctum')
            ->postJson('/api/admin/smart-calendar/bookings', [
                'event_name' => 'Acara Uji',
                'category' => 'seminar',
                'guest_count' => 50,
                'budget' => 10000000,
                'has_own_venue' => true,
                'event_date' => $this->futureDate(10),
                'is_multi_day' => true,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['manual_client_name', 'venue', 'lat', 'lng', 'end_date']);

        // Kategori tidak aktif
        $this->actingAs($eo, 'sanctum')
            ->postJson('/api/admin/smart-calendar/bookings', [
                'manual_client_name' => 'Klien A',
                'event_name' => 'Acara Uji',
                'category' => $inactiveCategory->slug,
                'guest_count' => 50,
                'budget' => 10000000,
                'has_own_venue' => false,
                'event_date' => $this->futureDate(10),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['category']);

        // Kategori tidak dikenal
        $this->actingAs($eo, 'sanctum')
            ->postJson('/api/admin/smart-calendar/bookings', [
                'manual_client_name' => 'Klien A',
                'event_name' => 'Acara Uji',
                'category' => 'kategori-fiktif',
                'guest_count' => 50,
                'budget' => 10000000,
                'has_own_venue' => false,
                'event_date' => $this->futureDate(10),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['category']);

        // Konflik tanggal dengan acara aktif
        Event::factory()->draftingQuotation()->create([
            'event_date' => $this->futureDate(50),
            'is_multi_day' => true,
            'end_date' => $this->futureDate(52),
        ]);

        $this->actingAs($eo, 'sanctum')
            ->postJson('/api/admin/smart-calendar/bookings', [
                'manual_client_name' => 'Klien Bentrok',
                'event_name' => 'Acara Bentrok',
                'category' => 'birthday',
                'guest_count' => 40,
                'budget' => 15000000,
                'has_own_venue' => false,
                'event_date' => $this->futureDate(51),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['event_date']);
    }

    public function test_eo_manual_booking_syncs_with_orders_and_frees_calendar_date_after_eo_cancellation(): void
    {
        $eo = User::factory()->eo()->create();
        $bookingDate = $this->futureDate(25);

        $created = $this->actingAs($eo, 'sanctum')
            ->postJson('/api/admin/smart-calendar/bookings', [
                'manual_client_name' => 'PT Nusantara Jaya',
                'manual_client_contact' => '081299998888',
                'event_name' => 'Rapat Tahunan Manual',
                'category' => 'seminar',
                'guest_count' => 120,
                'budget' => 45000000,
                'has_own_venue' => false,
                'event_date' => $bookingDate,
            ])
            ->assertCreated();

        $eventId = $created->json('event.id');

        // Pesanan manual harus muncul di daftar pesanan masuk EO
        $orderIds = collect(
            $this->actingAs($eo, 'sanctum')
                ->getJson('/api/admin/orders?status=request')
                ->assertOk()
                ->json('data')
        )->pluck('id')->all();

        $this->assertContains($eventId, $orderIds);

        // Tanggal terisi di Smart Calendar EO
        $beforeCancel = $this->actingAs($eo, 'sanctum')
            ->getJson('/api/admin/smart-calendar')
            ->assertOk();
        $this->assertContains($bookingDate, $beforeCancel->json('booked_dates'));

        // Batalkan acara oleh EO dengan alasan valid
        $this->actingAs($eo, 'sanctum')
            ->postJson("/api/events/{$eventId}/cancel", [
                'reason' => 'Klien membatalkan jadwal rapat secara mendadak.',
            ])
            ->assertOk();

        // Tanggal harus bebas kembali di Smart Calendar dan detail acara berstatus cancelled
        $afterCancel = $this->actingAs($eo, 'sanctum')
            ->getJson('/api/admin/smart-calendar')
            ->assertOk();
        $this->assertNotContains($bookingDate, $afterCancel->json('booked_dates'));

        $this->actingAs($eo, 'sanctum')
            ->getJson("/api/events/{$eventId}")
            ->assertOk()
            ->assertJsonPath('data.kanban_status', 'cancelled')
            ->assertJsonPath('data.cancellation_reason', 'Klien membatalkan jadwal rapat secara mendadak.');
    }

    public function test_eo_manual_booking_rejects_non_client_or_soft_deleted_client_id_and_zero_budget(): void
    {
        $eo = User::factory()->eo()->create();
        $vendor = User::factory()->vendor()->create();
        $deletedClient = User::factory()->client()->create();
        $deletedClient->forceFill(['deleted_at' => now()])->save();

        // Menolak client_id milik vendor
        $this->actingAs($eo, 'sanctum')
            ->postJson('/api/admin/smart-calendar/bookings', [
                'client_id' => $vendor->id,
                'event_name' => 'Booking ID Vendor',
                'category' => 'seminar',
                'guest_count' => 80,
                'budget' => 25000000,
                'has_own_venue' => false,
                'event_date' => $this->futureDate(26),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['client_id']);

        // Menolak client_id milik akun EO
        $this->actingAs($eo, 'sanctum')
            ->postJson('/api/admin/smart-calendar/bookings', [
                'client_id' => $eo->id,
                'event_name' => 'Booking ID EO',
                'category' => 'seminar',
                'guest_count' => 80,
                'budget' => 25000000,
                'has_own_venue' => false,
                'event_date' => $this->futureDate(27),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['client_id']);

        // Menolak client_id milik klien yang sudah di-soft-delete
        $this->actingAs($eo, 'sanctum')
            ->postJson('/api/admin/smart-calendar/bookings', [
                'client_id' => $deletedClient->id,
                'event_name' => 'Booking Klien Terhapus',
                'category' => 'seminar',
                'guest_count' => 80,
                'budget' => 25000000,
                'has_own_venue' => false,
                'event_date' => $this->futureDate(28),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['client_id']);

        // Menolak anggaran Rp 0
        $this->actingAs($eo, 'sanctum')
            ->postJson('/api/admin/smart-calendar/bookings', [
                'manual_client_name' => 'Klien Budget Nol',
                'event_name' => 'Acara Budget Nol',
                'category' => 'seminar',
                'guest_count' => 50,
                'budget' => 0,
                'has_own_venue' => false,
                'event_date' => $this->futureDate(29),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['budget']);
    }
}
