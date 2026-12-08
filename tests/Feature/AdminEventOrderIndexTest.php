<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminEventOrderIndexTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_and_non_eo_users_cannot_list_admin_orders(): void
    {
        $this->getJson('/api/admin/orders')->assertUnauthorized();

        $client = User::factory()->client()->create();
        $vendor = User::factory()->vendor()->create();

        $this->actingAs($client, 'sanctum')->getJson('/api/admin/orders')->assertForbidden();
        $this->actingAs($vendor, 'sanctum')->getJson('/api/admin/orders')->assertForbidden();
    }

    public function test_default_index_returns_only_request_orders_ordered_by_updated_at(): void
    {
        $eo = User::factory()->eo()->create();

        $this->travelTo(now()->subMinutes(10));
        $olderRequest = Event::factory()->create(['kanban_status' => 'request']);
        $this->travelBack();

        $newerRequest = Event::factory()->create(['kanban_status' => 'request']);
        Event::factory()->draftingQuotation()->create();
        Event::factory()->create(['kanban_status' => 'rejected']);

        $this->actingAs($eo, 'sanctum')
            ->getJson('/api/admin/orders')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $newerRequest->id)
            ->assertJsonPath('data.1.id', $olderRequest->id)
            ->assertJsonStructure([
                'data' => [
                    ['id', 'event_name', 'kanban_status', 'client' => ['id', 'name', 'email']],
                ],
            ]);
    }

    public function test_index_filters_by_accepted_rejected_cancellation_requests_and_all(): void
    {
        $eo = User::factory()->eo()->create();

        $req = Event::factory()->create(['kanban_status' => 'request']);
        $draft = Event::factory()->draftingQuotation()->create([
            'cancellation_request_status' => 'pending',
        ]);
        $done = Event::factory()->done()->create();
        $rejected = Event::factory()->create(['kanban_status' => 'rejected']);

        $acceptedIds = collect(
            $this->actingAs($eo, 'sanctum')
                ->getJson('/api/admin/orders?status=accepted')
                ->assertOk()
                ->json('data')
        )->pluck('id')->all();

        $this->assertEqualsCanonicalizing([$draft->id, $done->id], $acceptedIds);

        $this->actingAs($eo, 'sanctum')
            ->getJson('/api/admin/orders?status=rejected')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $rejected->id);

        $this->actingAs($eo, 'sanctum')
            ->getJson('/api/admin/orders?status=cancellation_requests')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $draft->id);

        $this->actingAs($eo, 'sanctum')
            ->getJson('/api/admin/orders?status=all')
            ->assertOk()
            ->assertJsonPath('total', 4);

        $this->actingAs($eo, 'sanctum')
            ->getJson('/api/admin/orders?status=unknown_filter')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $req->id);
    }
}
