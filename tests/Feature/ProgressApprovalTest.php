<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\EventVendorAssignment;
use App\Models\ProgressLog;
use App\Models\User;
use App\Models\Vendor;
use App\Models\VendorPackage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProgressApprovalTest extends TestCase
{
    use RefreshDatabase;

    private function createProgressLog(bool $visible = false): ProgressLog
    {
        $event = Event::factory()->onProgress()->create(['event_name' => 'Resepsi Agung']);
        $vendor = Vendor::factory()->create(['business_name' => 'Flora Dekorasi']);
        $package = VendorPackage::factory()->create(['vendor_id' => $vendor->id]);
        $assignment = EventVendorAssignment::factory()->accepted()->create([
            'event_id' => $event->id,
            'vendor_id' => $vendor->id,
            'package_id' => $package->id,
        ]);

        return ProgressLog::create([
            'assignment_id' => $assignment->id,
            'note' => 'Rangka pelaminan sudah terpasang 80%.',
            'photo_url' => 'https://example.test/progress.jpg',
            'is_visible_to_client' => $visible,
        ]);
    }

    public function test_unauthenticated_and_non_eo_users_cannot_access_progress_approval_endpoints(): void
    {
        $log = $this->createProgressLog();

        $this->getJson('/api/admin/progress-logs')->assertUnauthorized();
        $this->patchJson("/api/admin/progress-logs/{$log->id}/visibility", [
            'is_visible_to_client' => true,
        ])->assertUnauthorized();

        foreach ([User::factory()->client()->create(), User::factory()->vendor()->create()] as $forbidden) {
            $this->actingAs($forbidden, 'sanctum')
                ->getJson('/api/admin/progress-logs')
                ->assertForbidden();

            $this->actingAs($forbidden, 'sanctum')
                ->patchJson("/api/admin/progress-logs/{$log->id}/visibility", [
                    'is_visible_to_client' => true,
                ])
                ->assertForbidden();
        }
    }

    public function test_eo_can_list_progress_logs_with_event_and_vendor_context(): void
    {
        $eo = User::factory()->eo()->create();

        $this->travelTo(now()->subHour());
        $older = $this->createProgressLog(false);
        $this->travelBack();

        $newer = $this->createProgressLog(true);

        $this->actingAs($eo, 'sanctum')
            ->getJson('/api/admin/progress-logs')
            ->assertOk()
            ->assertJsonCount(2, 'logs')
            ->assertJsonPath('logs.0.id', $newer->id)
            ->assertJsonPath('logs.1.id', $older->id)
            ->assertJsonPath('logs.0.assignment.event.event_name', 'Resepsi Agung')
            ->assertJsonPath('logs.0.assignment.vendor.business_name', 'Flora Dekorasi');
    }

    public function test_eo_can_toggle_progress_log_visibility_on_and_off(): void
    {
        $eo = User::factory()->eo()->create();
        $log = $this->createProgressLog(false);

        $visibleRes = $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/admin/progress-logs/{$log->id}/visibility", [
                'is_visible_to_client' => true,
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Progress berhasil dibagikan ke Klien.');

        $this->assertTrue((bool) $visibleRes->json('log.is_visible_to_client'));
        $this->assertDatabaseHas('progress_logs', [
            'id' => $log->id,
            'is_visible_to_client' => 1,
        ]);

        $hiddenRes = $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/admin/progress-logs/{$log->id}/visibility", [
                'is_visible_to_client' => false,
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Progress berhasil disembunyikan dari Klien.');

        $this->assertFalse((bool) $hiddenRes->json('log.is_visible_to_client'));
        $this->assertDatabaseHas('progress_logs', [
            'id' => $log->id,
            'is_visible_to_client' => 0,
        ]);
    }

    public function test_toggle_visibility_validates_payload_and_returns_404_for_missing_log(): void
    {
        $eo = User::factory()->eo()->create();
        $log = $this->createProgressLog();

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/admin/progress-logs/{$log->id}/visibility", [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['is_visible_to_client']);

        $this->actingAs($eo, 'sanctum')
            ->patchJson("/api/admin/progress-logs/{$log->id}/visibility", [
                'is_visible_to_client' => 'bukan-boolean',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['is_visible_to_client']);

        $this->actingAs($eo, 'sanctum')
            ->patchJson('/api/admin/progress-logs/999999/visibility', [
                'is_visible_to_client' => true,
            ])
            ->assertNotFound();
    }
}
