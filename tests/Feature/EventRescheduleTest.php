<?php

namespace Tests\Feature;

use App\Mail\EventRescheduledMail;
use App\Models\Event;
use App\Models\User;
use App\Models\Vendor;
use App\Models\VendorPackage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class EventRescheduleTest extends TestCase
{
    use RefreshDatabase;

    private function futureDate(int $days): string
    {
        return now()->addDays($days)->format('Y-m-d');
    }

    public function test_eo_can_reschedule_single_day_event(): void
    {
        $eo = User::factory()->eo()->create();
        $event = Event::factory()->create([
            'event_date' => $this->futureDate(400),
            'kanban_status' => 'request',
        ]);
        $newDate = $this->futureDate(450);

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/events/{$event->id}/reschedule", ['event_date' => $newDate])
            ->assertOk()
            ->assertJsonPath('message', 'Jadwal acara berhasil diperbarui (Reschedule).')
            ->assertJsonPath('data.id', $event->id)
            ->assertJsonPath('data.event_date', $newDate)
            ->assertJsonPath('data.is_multi_day', false)
            ->assertJsonPath('data.end_date', null);

        $event->refresh();
        $this->assertSame($newDate, $event->event_date->format('Y-m-d'));
        $this->assertFalse((bool) $event->is_multi_day);
        $this->assertNull($event->end_date);
    }

    public function test_eo_can_reschedule_to_multi_day_event(): void
    {
        $eo = User::factory()->eo()->create();
        $event = Event::factory()->draftingQuotation()->create(['event_date' => $this->futureDate(400)]);
        $start = $this->futureDate(500);
        $end = $this->futureDate(502);

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/events/{$event->id}/reschedule", [
                'event_date' => $start,
                'is_multi_day' => true,
                'end_date' => $end,
            ])
            ->assertOk()
            ->assertJsonPath('data.event_date', $start)
            ->assertJsonPath('data.end_date', $end)
            ->assertJsonPath('data.is_multi_day', true);

        $event->refresh();
        $this->assertTrue((bool) $event->is_multi_day);
        $this->assertSame($end, $event->end_date->format('Y-m-d'));
    }

    public function test_end_date_is_cleared_when_rescheduled_to_single_day(): void
    {
        $eo = User::factory()->eo()->create();
        $event = Event::factory()->clientReview()->create([
            'event_date' => $this->futureDate(400),
            'is_multi_day' => true,
            'end_date' => $this->futureDate(402),
        ]);
        $newDate = $this->futureDate(600);

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/events/{$event->id}/reschedule", [
                'event_date' => $newDate,
                'is_multi_day' => false,
                'end_date' => $this->futureDate(603),
            ])
            ->assertOk()
            ->assertJsonPath('data.is_multi_day', false)
            ->assertJsonPath('data.end_date', null);

        $this->assertNull($event->fresh()->end_date);
    }

    public function test_string_boolean_is_multi_day_is_accepted(): void
    {
        $eo = User::factory()->eo()->create();
        $event = Event::factory()->awaitingDp()->create(['event_date' => $this->futureDate(400)]);

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/events/{$event->id}/reschedule", [
                'event_date' => $this->futureDate(700),
                'is_multi_day' => 'true',
                'end_date' => $this->futureDate(701),
            ])
            ->assertOk()
            ->assertJsonPath('data.is_multi_day', true);
    }

    public function test_reschedule_is_allowed_for_every_status_from_request_to_awaiting_dp(): void
    {
        $eo = User::factory()->eo()->create();

        foreach (['request', 'drafting_quotation', 'client_review', 'awaiting_dp'] as $index => $status) {
            $event = Event::factory()->create([
                'kanban_status' => $status,
                'event_date' => $this->futureDate(300 + $index),
            ]);

            $this->actingAs($eo, 'sanctum')
                ->patchJson("/api/events/{$event->id}/reschedule", ['event_date' => $this->futureDate(800 + $index)])
                ->assertOk();
        }
    }

    public function test_reschedule_is_rejected_for_status_outside_allowed_range(): void
    {
        $eo = User::factory()->eo()->create();

        foreach (['on_progress', 'done', 'completed', 'cancelled', 'rejected'] as $index => $status) {
            $originalDate = $this->futureDate(300 + $index);
            $event = Event::factory()->create([
                'kanban_status' => $status,
                'event_date' => $originalDate,
            ]);

            $this->actingAs($eo, 'sanctum')
                ->patchJson("/api/events/{$event->id}/reschedule", ['event_date' => $this->futureDate(900 + $index)])
                ->assertUnprocessable()
                ->assertJsonValidationErrors(['event_date']);

            $this->assertSame($originalDate, $event->fresh()->event_date->format('Y-m-d'));
        }
    }

    public function test_event_date_is_required_and_must_be_valid_format(): void
    {
        $eo = User::factory()->eo()->create();
        $event = Event::factory()->create();

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/events/{$event->id}/reschedule", [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['event_date']);

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/events/{$event->id}/reschedule", ['event_date' => '15-06-2030'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['event_date']);
    }

    public function test_event_date_cannot_be_in_the_past(): void
    {
        $eo = User::factory()->eo()->create();
        $event = Event::factory()->create();

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/events/{$event->id}/reschedule", ['event_date' => now()->subDay()->format('Y-m-d')])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['event_date']);
    }

    public function test_end_date_is_required_when_multi_day_and_cannot_precede_start(): void
    {
        $eo = User::factory()->eo()->create();
        $event = Event::factory()->create();

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/events/{$event->id}/reschedule", [
                'event_date' => $this->futureDate(500),
                'is_multi_day' => true,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['end_date']);

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/events/{$event->id}/reschedule", [
                'event_date' => $this->futureDate(500),
                'is_multi_day' => true,
                'end_date' => $this->futureDate(499),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['end_date']);
    }

    public function test_reschedule_rejects_date_overlapping_another_active_multi_day_event(): void
    {
        $eo = User::factory()->eo()->create();
        Event::factory()->draftingQuotation()->create([
            'event_date' => $this->futureDate(500),
            'is_multi_day' => true,
            'end_date' => $this->futureDate(502),
        ]);
        $event = Event::factory()->create(['event_date' => $this->futureDate(400)]);

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/events/{$event->id}/reschedule", ['event_date' => $this->futureDate(501)])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['event_date']);
    }

    public function test_reschedule_rejects_multi_day_range_covering_another_event(): void
    {
        $eo = User::factory()->eo()->create();
        Event::factory()->create(['event_date' => $this->futureDate(501)]);
        $event = Event::factory()->create(['event_date' => $this->futureDate(400)]);

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/events/{$event->id}/reschedule", [
                'event_date' => $this->futureDate(500),
                'is_multi_day' => true,
                'end_date' => $this->futureDate(503),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['event_date']);
    }

    public function test_reschedule_ignores_cancelled_and_rejected_events_when_checking_conflicts(): void
    {
        $eo = User::factory()->eo()->create();
        Event::factory()->create([
            'kanban_status' => 'cancelled',
            'event_date' => $this->futureDate(500),
            'is_multi_day' => true,
            'end_date' => $this->futureDate(502),
        ]);
        Event::factory()->create([
            'kanban_status' => 'rejected',
            'event_date' => $this->futureDate(500),
            'is_multi_day' => true,
            'end_date' => $this->futureDate(502),
        ]);
        $event = Event::factory()->create(['event_date' => $this->futureDate(400)]);

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/events/{$event->id}/reschedule", ['event_date' => $this->futureDate(501)])
            ->assertOk();
    }

    public function test_event_can_be_rescheduled_to_its_own_current_date(): void
    {
        Mail::fake();
        $eo = User::factory()->eo()->create();
        $date = $this->futureDate(400);
        $event = Event::factory()->create([
            'event_date' => $date,
            'is_multi_day' => true,
            'end_date' => $this->futureDate(401),
        ]);

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/events/{$event->id}/reschedule", [
                'event_date' => $date,
                'is_multi_day' => true,
                'end_date' => $this->futureDate(401),
            ])
            ->assertOk();

        Mail::assertNothingSent();
    }

    public function test_reschedule_emails_client_and_only_vendors_who_accepted(): void
    {
        Mail::fake();
        $eo = User::factory()->eo()->create();
        $client = User::factory()->client()->create();
        $event = Event::factory()->draftingQuotation()->for($client, 'client')->create([
            'event_date' => $this->futureDate(400),
            'is_multi_day' => true,
            'end_date' => $this->futureDate(401),
        ]);
        $acceptedVendor = Vendor::factory()->create();
        $pendingVendor = Vendor::factory()->create();
        foreach (['accepted' => $acceptedVendor, 'pending' => $pendingVendor] as $status => $vendor) {
            $package = VendorPackage::factory()->for($vendor)->create();
            $event->vendorAssignments()->create([
                'vendor_id' => $vendor->id,
                'package_id' => $package->id,
                'locked_price' => $package->price,
                'eo_offer_status' => $status,
            ]);
        }

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/events/{$event->id}/reschedule", [
                'event_date' => $this->futureDate(400),
                'is_multi_day' => true,
                'end_date' => $this->futureDate(403),
            ])->assertOk();

        $previousEnd = now()->addDays(401)->locale('id')->translatedFormat('d F Y');
        $newEnd = now()->addDays(403)->locale('id')->translatedFormat('d F Y');
        Mail::assertSent(EventRescheduledMail::class, function (EventRescheduledMail $mail) use ($client, $previousEnd, $newEnd): bool {
            if (! $mail->hasTo($client->email)) {
                return false;
            }

            $mail->assertSeeInHtml($previousEnd)
                ->assertSeeInHtml($newEnd)
                ->assertSeeInHtml('/client/booked-events');

            return true;
        });
        Mail::assertSent(EventRescheduledMail::class, fn (EventRescheduledMail $mail): bool => $mail->hasTo($acceptedVendor->user->email)
            && $mail->portalUrl === url('/vendor/job-offers'));
        Mail::assertSentCount(2);
    }

    public function test_missing_event_returns_not_found(): void
    {
        $eo = User::factory()->eo()->create();

        $this->actingAs($eo, 'sanctum')
            ->patchJson('/api/events/999999/reschedule', ['event_date' => $this->futureDate(400)])
            ->assertNotFound();
    }

    public function test_guest_cannot_reschedule_event(): void
    {
        $event = Event::factory()->create();

        $this->patchJson("/api/events/{$event->id}/reschedule", ['event_date' => $this->futureDate(400)])
            ->assertUnauthorized();
    }

    public function test_client_and_vendor_cannot_reschedule_event(): void
    {
        $originalDate = $this->futureDate(400);
        $event = Event::factory()->create(['event_date' => $originalDate]);

        foreach ([User::factory()->client()->create(), User::factory()->vendor()->create()] as $forbiddenUser) {
            $this->actingAs($forbiddenUser, 'sanctum')
                ->patchJson("/api/events/{$event->id}/reschedule", ['event_date' => $this->futureDate(450)])
                ->assertForbidden();
        }

        $this->assertSame($originalDate, $event->fresh()->event_date->format('Y-m-d'));
    }

    public function test_reschedule_updates_smart_calendar_booked_dates_and_event_detail(): void
    {
        $eo = User::factory()->eo()->create();
        $client = User::factory()->client()->create();
        $oldDate = $this->futureDate(410);
        $newStart = $this->futureDate(460);
        $newEnd = $this->futureDate(461);

        $event = Event::factory()->draftingQuotation()->create([
            'client_id' => $client->id,
            'event_name' => 'Gala Sync Kalender',
            'event_date' => $oldDate,
            'is_multi_day' => false,
            'end_date' => null,
        ]);

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/events/{$event->id}/reschedule", [
                'event_date' => $newStart,
                'is_multi_day' => true,
                'end_date' => $newEnd,
            ])
            ->assertOk();

        // Kalender EO harus melepas tanggal lama dan memblokir rentang tanggal baru
        $calendar = $this->actingAs($eo, 'sanctum')
            ->getJson('/api/admin/smart-calendar')
            ->assertOk();

        $bookedDates = $calendar->json('booked_dates');
        $this->assertNotContains($oldDate, $bookedDates);
        $this->assertContains($newStart, $bookedDates);
        $this->assertContains($newEnd, $bookedDates);
        $calendar->assertJsonPath("events_by_date.{$newStart}.id", $event->id);

        // Kalender klien (booked-dates) juga harus mencerminkan jadwal terbaru
        $clientDates = $this->actingAs($client, 'sanctum')
            ->getJson('/api/bookings/booked-dates')
            ->assertOk()
            ->json();

        $this->assertNotContains($oldDate, $clientDates);
        $this->assertContains($newStart, $clientDates);
        $this->assertContains($newEnd, $clientDates);

        // Detail acara di Board Inspector menampilkan tanggal baru
        $this->actingAs($eo, 'sanctum')
            ->getJson("/api/events/{$event->id}")
            ->assertOk()
            ->assertJsonPath('data.event_date', $newStart)
            ->assertJsonPath('data.is_multi_day', true)
            ->assertJsonPath('data.end_date', $newEnd);
    }
}
