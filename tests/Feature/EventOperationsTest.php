<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\EventVendorAssignment;
use App\Models\Review;
use App\Models\User;
use App\Models\Vendor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EventOperationsTest extends TestCase
{
    use RefreshDatabase;

    public function test_each_role_sees_its_own_review_inbox(): void
    {
        $event = Event::factory()->done()->create();
        $vendor = Vendor::factory()->create();
        $vendorReview = Review::create([
            'event_id' => $event->id, 'client_id' => $event->client_id,
            'reviewee_type' => 'vendor', 'vendor_id' => $vendor->id, 'rating' => 4,
        ]);
        $eoReview = Review::create([
            'event_id' => $event->id, 'client_id' => $event->client_id,
            'reviewee_type' => 'eo', 'rating' => 5,
        ]);
        $this->actingAs($event->client, 'sanctum')->getJson('/api/reviews/inbox')
            ->assertOk()->assertJsonCount(2, 'data');
        $this->actingAs($vendor->user, 'sanctum')->getJson('/api/reviews/inbox')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $vendorReview->id);
        $this->actingAs(User::factory()->eo()->create(), 'sanctum')->getJson('/api/reviews/inbox')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $eoReview->id);
    }

    public function test_vendor_picker_reports_review_average_and_count(): void
    {
        $event = Event::factory()->done()->create();
        $vendor = Vendor::factory()->create();
        Review::create([
            'event_id' => $event->id, 'client_id' => $event->client_id,
            'reviewee_type' => 'vendor', 'vendor_id' => $vendor->id, 'rating' => 4,
        ]);

        $this->actingAs(User::factory()->eo()->create(), 'sanctum')
            ->getJson("/api/events/{$event->id}/vendor-catalog")
            ->assertOk()->assertJsonPath('data.0.average_rating', 4)->assertJsonPath('data.0.review_count', 1);
    }

    public function test_completed_job_and_paid_honor_stay_visible_to_vendor(): void
    {
        $event = Event::factory()->done()->create();
        $assignment = EventVendorAssignment::factory()->accepted()->for($event)->create([
            'payout_status' => 'paid', 'payout_nominal' => 1250000, 'payout_at' => now(),
        ]);
        $this->actingAs($assignment->vendor->user, 'sanctum')
            ->getJson('/api/vendor/active-jobs')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/vendor/job-history')->assertOk()
            ->assertJsonPath('history.data.0.id', $assignment->id)
            ->assertJsonPath('summary.paid_count', 1)
            ->assertJsonPath('summary.paid_total', fn ($amount) => (float) $amount === 1250000.0);
    }

    public function test_eo_history_and_cash_recap_use_recorded_transactions(): void
    {
        $event = Event::factory()->done()->create();
        $assignment = EventVendorAssignment::factory()->accepted()->for($event)->create([
            'payout_status' => 'paid', 'payout_nominal' => 1250000, 'payout_at' => now(),
        ]);
        EventVendorAssignment::factory()->for($event)->create([
            'payout_status' => 'unpaid', 'payout_nominal' => null,
        ]);
        foreach ([
            ['dp', 'paid', 2000000],
            ['pelunasan', 'pending_verification', 4000000],
        ] as [$type, $status, $nominal]) {
            $event->payments()->create([
                'payment_type' => $type, 'status' => $status, 'nominal' => $nominal,
                'due_date' => now()->toDateString(),
            ]);
        }

        $this->actingAs(User::factory()->eo()->create(), 'sanctum')
            ->getJson('/api/admin/event-history')->assertOk()
            ->assertJsonPath('data.0.id', $event->id)
            ->assertJsonCount(2, 'data.0.vendor_assignments')
            ->assertJsonCount(2, 'data.0.payments');
        $this->getJson('/api/admin/cash-summary')->assertOk()
            ->assertJsonCount(1, 'income.data')->assertJsonCount(1, 'expense.data')
            ->assertJsonPath('expense.data.0.id', $assignment->id)
            ->assertJsonPath('summary.income', fn ($amount) => (float) $amount === 2000000.0)
            ->assertJsonPath('summary.expense', fn ($amount) => (float) $amount === 1250000.0)
            ->assertJsonPath('summary.net', 750000);
    }

    public function test_verified_vendor_can_check_status_before_approval_and_read_history_after(): void
    {
        $vendor = Vendor::factory()->create(['status' => Vendor::STATUS_PENDING, 'is_active' => false]);

        $this->actingAs($vendor->user, 'sanctum')
            ->getJson('/api/user')->assertOk()->assertJsonPath('user.vendor.status', 'pending');
        $this->getJson('/api/vendor/job-history')->assertForbidden();

        $vendor->update(['status' => Vendor::STATUS_APPROVED, 'is_active' => true]);
        $this->actingAs($vendor->user->fresh(), 'sanctum')
            ->getJson('/api/vendor/job-history')->assertOk();
    }
}
