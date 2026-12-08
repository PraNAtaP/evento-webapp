<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\Review;
use App\Models\User;
use App\Models\Vendor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VendorReviewListTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_users_cannot_access_vendor_or_event_review_lists(): void
    {
        $vendor = Vendor::factory()->create();
        $event = Event::factory()->done()->create();

        $this->getJson("/api/vendors/{$vendor->id}/reviews")->assertUnauthorized();
        $this->getJson("/api/events/{$event->id}/reviews")->assertUnauthorized();
    }

    public function test_authenticated_users_can_list_paginated_vendor_reviews_with_rating_summary(): void
    {
        $viewer = User::factory()->client()->create();
        $reviewer = User::factory()->client()->create(['name' => 'Rina Sari']);
        $vendor = Vendor::factory()->create();
        $otherVendor = Vendor::factory()->create();

        $event1 = Event::factory()->done()->create(['client_id' => $reviewer->id, 'event_name' => 'Resepsi 1']);
        $event2 = Event::factory()->done()->create(['client_id' => $reviewer->id, 'event_name' => 'Resepsi 2']);

        $this->travelTo(now()->subMinute());
        Review::create([
            'event_id' => $event1->id,
            'client_id' => $reviewer->id,
            'vendor_id' => $vendor->id,
            'reviewee_type' => 'vendor',
            'rating' => 4,
            'comment' => 'Rapi dan komunikatif.',
        ]);
        $this->travelBack();

        $latestReview = Review::create([
            'event_id' => $event2->id,
            'client_id' => $reviewer->id,
            'vendor_id' => $vendor->id,
            'reviewee_type' => 'vendor',
            'rating' => 5,
            'comment' => 'Hasil dekorasi luar biasa!',
        ]);

        // Ulasan vendor lain tidak boleh tercampur
        Review::create([
            'event_id' => $event1->id,
            'client_id' => $reviewer->id,
            'vendor_id' => $otherVendor->id,
            'reviewee_type' => 'vendor',
            'rating' => 2,
            'comment' => 'Kurang tepat waktu.',
        ]);

        $this->actingAs($viewer, 'sanctum')
            ->getJson("/api/vendors/{$vendor->id}/reviews")
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonCount(2, 'data.data')
            ->assertJsonPath('data.data.0.id', $latestReview->id)
            ->assertJsonPath('data.data.0.client.name', 'Rina Sari')
            ->assertJsonPath('data.data.0.event.event_name', 'Resepsi 2')
            ->assertJsonPath('meta.average_rating', 4.5)
            ->assertJsonPath('meta.review_count', 2);
    }

    public function test_vendor_without_reviews_returns_empty_list_and_zero_average_and_missing_vendor_returns_404(): void
    {
        $viewer = User::factory()->eo()->create();
        $vendor = Vendor::factory()->create();

        $this->actingAs($viewer, 'sanctum')
            ->getJson("/api/vendors/{$vendor->id}/reviews")
            ->assertOk()
            ->assertJsonCount(0, 'data.data')
            ->assertJsonPath('meta.average_rating', 0)
            ->assertJsonPath('meta.review_count', 0);

        $this->actingAs($viewer, 'sanctum')
            ->getJson('/api/vendors/999999/reviews')
            ->assertNotFound();
    }

    public function test_authenticated_user_can_list_reviews_for_an_event(): void
    {
        $client = User::factory()->client()->create(['name' => 'Dedi Pratama']);
        $vendor = Vendor::factory()->create(['business_name' => 'Cahaya Sound']);
        $event = Event::factory()->done()->create(['client_id' => $client->id]);

        Review::create([
            'event_id' => $event->id,
            'client_id' => $client->id,
            'vendor_id' => null,
            'reviewee_type' => 'eo',
            'rating' => 5,
            'comment' => 'EO sangat sigap.',
        ]);
        Review::create([
            'event_id' => $event->id,
            'client_id' => $client->id,
            'vendor_id' => $vendor->id,
            'reviewee_type' => 'vendor',
            'rating' => 4,
            'comment' => 'Sound jernih.',
        ]);

        $this->actingAs($client, 'sanctum')
            ->getJson("/api/events/{$event->id}/reviews")
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonCount(2, 'data');
    }
}
