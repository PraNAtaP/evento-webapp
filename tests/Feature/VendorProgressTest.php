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

class VendorProgressTest extends TestCase
{
    use RefreshDatabase;

    private function createAcceptedAssignment(
        ?Vendor $vendor = null,
        string $eventStatus = 'on_progress',
        string $offerStatus = 'accepted'
    ): EventVendorAssignment {
        $vendor ??= Vendor::factory()->create();

        $event = Event::factory()->create([
            'kanban_status' => $eventStatus,
        ]);

        $package = VendorPackage::factory()->create([
            'vendor_id' => $vendor->id,
        ]);

        return EventVendorAssignment::factory()->create([
            'event_id' => $event->id,
            'vendor_id' => $vendor->id,
            'package_id' => $package->id,
            'eo_offer_status' => $offerStatus,
        ]);
    }

    public function test_vendor_can_view_only_own_active_accepted_jobs(): void
    {
        $vendor = Vendor::factory()->create();
        $otherVendor = Vendor::factory()->create();

        $ownJob = $this->createAcceptedAssignment($vendor);
        $this->createAcceptedAssignment($otherVendor);
        $this->createAcceptedAssignment($vendor, 'done');
        $this->createAcceptedAssignment($vendor, 'on_progress', 'pending');

        $this->actingAs($vendor->user, 'sanctum')
            ->getJson('/api/vendor/active-jobs')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $ownJob->id);
    }

    public function test_vendor_can_submit_progress_note_successfully(): void
    {
        $vendor = Vendor::factory()->create();
        $assignment = $this->createAcceptedAssignment($vendor);

        $this->actingAs($vendor->user, 'sanctum')
            ->postJson("/api/vendor/active-jobs/{$assignment->id}/progress", [
                'note' => 'Persiapan dekorasi sudah mencapai 80%.',
            ])
            ->assertCreated()
            ->assertJsonPath(
                'message',
                'Progress kesiapan berhasil diperbarui.'
            );

        $this->assertDatabaseHas('progress_logs', [
            'assignment_id' => $assignment->id,
            'note' => 'Persiapan dekorasi sudah mencapai 80%.',
        ]);
    }

    public function test_progress_note_is_required(): void
    {
        $vendor = Vendor::factory()->create();
        $assignment = $this->createAcceptedAssignment($vendor);

        $this->actingAs($vendor->user, 'sanctum')
            ->postJson("/api/vendor/active-jobs/{$assignment->id}/progress", [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['note']);

        $this->assertDatabaseCount('progress_logs', 0);
    }

    public function test_progress_note_cannot_exceed_2000_characters(): void
    {
        $vendor = Vendor::factory()->create();
        $assignment = $this->createAcceptedAssignment($vendor);

        $this->actingAs($vendor->user, 'sanctum')
            ->postJson("/api/vendor/active-jobs/{$assignment->id}/progress", [
                'note' => str_repeat('A', 2001),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['note']);
    }

    public function test_vendor_cannot_submit_progress_to_another_vendors_job(): void
    {
        $vendor = Vendor::factory()->create();
        $otherVendor = Vendor::factory()->create();

        $assignment = $this->createAcceptedAssignment($otherVendor);

        $this->actingAs($vendor->user, 'sanctum')
            ->postJson("/api/vendor/active-jobs/{$assignment->id}/progress", [
                'note' => 'Mencoba mengakses pekerjaan vendor lain.',
            ])
            ->assertNotFound();

        $this->assertDatabaseCount('progress_logs', 0);
    }

    public function test_vendor_cannot_submit_progress_to_unaccepted_job(): void
    {
        $vendor = Vendor::factory()->create();
        $assignment = $this->createAcceptedAssignment(
            $vendor,
            'on_progress',
            'pending'
        );

        $this->actingAs($vendor->user, 'sanctum')
            ->postJson("/api/vendor/active-jobs/{$assignment->id}/progress", [
                'note' => 'Pekerjaan belum diterima.',
            ])
            ->assertNotFound();
    }

    public function test_vendor_cannot_update_progress_for_finished_or_cancelled_events(): void
    {
        $vendor = Vendor::factory()->create();

        foreach (['done', 'cancelled', 'rejected'] as $status) {
            $assignment = $this->createAcceptedAssignment(
                $vendor,
                $status
            );

            $this->actingAs($vendor->user, 'sanctum')
                ->postJson("/api/vendor/active-jobs/{$assignment->id}/progress", [
                    'note' => 'Mencoba memperbarui progres acara.',
                ])
                ->assertUnprocessable();
        }

        $this->assertDatabaseCount('progress_logs', 0);
    }

    public function test_vendor_without_profile_cannot_access_progress_features(): void
    {
        $vendorUser = User::factory()->vendor()->create();

        $this->actingAs($vendorUser, 'sanctum')
            ->getJson('/api/vendor/active-jobs')
            ->assertNotFound()
            ->assertJsonPath('message', 'Profil vendor tidak ditemukan.');
    }

    public function test_unauthenticated_and_non_vendor_users_cannot_access_progress_features(): void
    {
        $this->getJson('/api/vendor/active-jobs')
            ->assertUnauthorized();

        $client = User::factory()->client()->create();

        $this->actingAs($client, 'sanctum')
            ->getJson('/api/vendor/active-jobs')
            ->assertForbidden();
    }
}