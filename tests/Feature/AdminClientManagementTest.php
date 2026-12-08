<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminClientManagementTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Membuat akun client lalu menghapusnya secara soft delete.
     */
    private function createSoftDeletedClient(array $attributes = []): Client
    {
        $user = User::factory()->client()->create($attributes);

        $client = Client::findOrFail($user->id);
        $client->delete();

        return $client;
    }

    public function test_unauthenticated_user_cannot_access_client_management_endpoints(): void
    {
        $this->getJson('/api/admin/clients')->assertUnauthorized();
        $this->getJson('/api/admin/clients/deleted')->assertUnauthorized();
        $this->postJson('/api/admin/clients/1/restore')->assertUnauthorized();
    }

    public function test_non_eo_users_are_forbidden_from_client_management_endpoints(): void
    {
        $client = User::factory()->client()->create();
        $vendor = User::factory()->vendor()->create();
        $deleted = $this->createSoftDeletedClient();

        foreach ([$client, $vendor] as $user) {
            $this->actingAs($user, 'sanctum')->getJson('/api/admin/clients')->assertForbidden();
            $this->actingAs($user, 'sanctum')->getJson('/api/admin/clients/deleted')->assertForbidden();
            $this->actingAs($user, 'sanctum')
                ->postJson("/api/admin/clients/{$deleted->id}/restore")
                ->assertForbidden();
        }

        $this->assertSoftDeleted('users', ['id' => $deleted->id]);
    }

    public function test_eo_can_list_only_active_client_accounts(): void
    {
        $eo = User::factory()->eo()->create();
        $first = User::factory()->client()->create();
        $second = User::factory()->client()->create();
        User::factory()->vendor()->create();
        User::factory()->eo()->create();
        $this->createSoftDeletedClient();

        $response = $this->actingAs($eo, 'sanctum')->getJson('/api/admin/clients');

        $response->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('total', 2)
            ->assertJsonPath('data.0.id', $second->id)
            ->assertJsonPath('data.1.id', $first->id);
    }

    public function test_eo_can_search_clients_by_name_or_email(): void
    {
        $eo = User::factory()->eo()->create();
        User::factory()->client()->create(['name' => 'Budi Santoso', 'email' => 'budi@example.test']);
        User::factory()->client()->create(['name' => 'Siti Rahma', 'email' => 'rahma.siti@example.test']);
        User::factory()->vendor()->create(['name' => 'Budi Vendor', 'email' => 'vendor-budi@example.test']);

        $this->actingAs($eo, 'sanctum')
            ->getJson('/api/admin/clients?search=Budi')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Budi Santoso');

        $this->actingAs($eo, 'sanctum')
            ->getJson('/api/admin/clients?search=rahma.siti')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Siti Rahma');

        $this->actingAs($eo, 'sanctum')
            ->getJson('/api/admin/clients?search=tidak-ada')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonPath('total', 0);
    }

    public function test_eo_can_list_soft_deleted_clients_with_restore_metadata(): void
    {
        $eo = User::factory()->eo()->create();
        User::factory()->client()->create();

        $this->travelTo(now()->subDays(20));
        $expired = $this->createSoftDeletedClient(['name' => 'Expired Client']);
        $this->travelBack();

        $this->travelTo(now()->subDays(2));
        $recent = $this->createSoftDeletedClient(['name' => 'Recent Client']);
        $this->travelBack();

        $response = $this->actingAs($eo, 'sanctum')->getJson('/api/admin/clients/deleted');

        $response->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('total', 2)
            ->assertJsonPath('data.0.id', $recent->id)
            ->assertJsonPath('data.0.can_restore', true)
            ->assertJsonPath('data.1.id', $expired->id)
            ->assertJsonPath('data.1.can_restore', false)
            ->assertJsonPath(
                'data.0.restore_expires_at',
                $recent->fresh()->deleted_at->copy()->addDays(14)->toDateTimeString()
            );
    }

    public function test_eo_can_search_soft_deleted_clients(): void
    {
        $eo = User::factory()->eo()->create();
        $this->createSoftDeletedClient(['name' => 'Andi Wijaya', 'email' => 'andi@example.test']);
        $this->createSoftDeletedClient(['name' => 'Rina Putri', 'email' => 'rina@example.test']);

        $this->actingAs($eo, 'sanctum')
            ->getJson('/api/admin/clients/deleted?search=rina@')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Rina Putri');
    }

    public function test_eo_can_restore_soft_deleted_client_within_fourteen_days(): void
    {
        $eo = User::factory()->eo()->create();

        $this->travelTo(now()->subDays(13));
        $client = $this->createSoftDeletedClient();
        $this->travelBack();

        $this->actingAs($eo, 'sanctum')
            ->postJson("/api/admin/clients/{$client->id}/restore")
            ->assertOk()
            ->assertJsonPath('data.id', $client->id)
            ->assertJsonPath('data.deleted_at', null);

        $this->assertNotSoftDeleted('users', ['id' => $client->id]);
    }

    public function test_restore_fails_with_410_after_fourteen_day_window(): void
    {
        $eo = User::factory()->eo()->create();

        $this->travelTo(now()->subDays(14)->subMinute());
        $client = $this->createSoftDeletedClient();
        $this->travelBack();

        $this->actingAs($eo, 'sanctum')
            ->postJson("/api/admin/clients/{$client->id}/restore")
            ->assertStatus(410)
            ->assertJsonStructure(['message', 'restore_expires_at']);

        $this->assertSoftDeleted('users', ['id' => $client->id]);
    }

    public function test_restore_returns_409_for_active_client(): void
    {
        $eo = User::factory()->eo()->create();
        $client = User::factory()->client()->create();

        $this->actingAs($eo, 'sanctum')
            ->postJson("/api/admin/clients/{$client->id}/restore")
            ->assertStatus(409);
    }

    public function test_restore_returns_404_for_missing_or_non_client_accounts(): void
    {
        $eo = User::factory()->eo()->create();
        $vendor = User::factory()->vendor()->create();

        $this->actingAs($eo, 'sanctum')
            ->postJson('/api/admin/clients/999999/restore')
            ->assertNotFound();

        $this->actingAs($eo, 'sanctum')
            ->postJson("/api/admin/clients/{$vendor->id}/restore")
            ->assertNotFound();
    }
}
