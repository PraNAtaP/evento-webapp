<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\EventVendorAssignment;
use App\Models\User;
use App\Models\Vendor;
use App\Models\VendorPackage;
use App\Services\KanbanTransitionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientQuotationTest extends TestCase
{
    use RefreshDatabase;

    protected User $client1;

    protected User $client2;

    protected Vendor $vendor;

    protected VendorPackage $package;

    protected function setUp(): void
    {
        parent::setUp();

        $this->client1 = User::factory()->client()->create();
        $this->client2 = User::factory()->client()->create();

        $vendorUser = User::factory()->vendor()->create();
        $this->vendor = Vendor::create([
            'user_id' => $vendorUser->id,
            'business_name' => 'Foto Megah',
            'category' => 'Photography',
            'contact_number' => '08123456789',
            'address' => 'Bandung',
            'bank_name' => 'Bank Demo',
            'bank_account_number' => '12345678',
            'bank_account_holder' => 'Pemilik Uji',
        ]);

        $this->package = VendorPackage::create([
            'vendor_id' => $this->vendor->id,
            'package_name' => 'Paket Wedding Album',
            'description' => 'Dokumentasi 2 Hari',
            'price' => 30000000,
        ]);
    }

    public function test_client_can_view_own_events_and_details(): void
    {
        $event = Event::factory()->create(['client_id' => $this->client1->id]);

        $responseList = $this->actingAs($this->client1, 'sanctum')
            ->getJson('/api/client/events');
        $responseList->assertOk()
            ->assertJsonCount(1, 'events');

        $responseDetail = $this->actingAs($this->client1, 'sanctum')
            ->getJson("/api/client/events/{$event->id}");
        $responseDetail->assertOk()
            ->assertJsonPath('event.id', $event->id);
    }

    public function test_client_cannot_access_other_clients_event(): void
    {
        $eventClient2 = Event::factory()->create(['client_id' => $this->client2->id]);

        $response = $this->actingAs($this->client1, 'sanctum')
            ->getJson("/api/client/events/{$eventClient2->id}");

        $response->assertForbidden();
    }

    public function test_client_can_approve_quotation(): void
    {
        $event = Event::factory()->clientReview()->create([
            'client_id' => $this->client1->id,
            'dp_percentage' => 30.00,
        ]);

        $assignment = EventVendorAssignment::create([
            'event_id' => $event->id,
            'vendor_id' => $this->vendor->id,
            'package_id' => $this->package->id,
            'eo_offer_status' => 'accepted',
            'client_approval' => 'pending',
            'locked_price' => 30000000,
        ]);

        $response = $this->actingAs($this->client1, 'sanctum')
            ->postJson("/api/client/events/{$event->id}/approve-quotation", [
                'terms_accepted' => true,
            ]);

        $response->assertOk()
            ->assertJsonPath('event.vendor_assignments.0.vendor.business_name', 'Mitra Photography EO')
            ->assertJsonMissingPath('event.vendor_assignments.0.vendor.slug')
            ->assertJsonMissingPath('event.vendor_assignments.0.vendor.bank_account_number');
        $event->refresh();
        $assignment->refresh();

        $this->assertEquals('approved', $assignment->client_approval);
        $this->assertEquals('awaiting_dp', $event->kanban_status);
        $this->assertEquals(30000000, (float) $event->agreed_price);

        // Pastikan tagihan DP otomatis terbuat
        $this->assertDatabaseHas('payments', [
            'event_id' => $event->id,
            'payment_type' => 'dp',
            'nominal' => 9000000, // 30% of 30jt
            'status' => 'unpaid',
        ]);
    }

    public function test_client_can_request_revision(): void
    {
        $event = Event::factory()->clientReview()->create([
            'client_id' => $this->client1->id,
            'agreed_price' => 30000000,
        ]);

        $assignment = EventVendorAssignment::create([
            'event_id' => $event->id,
            'vendor_id' => $this->vendor->id,
            'package_id' => $this->package->id,
            'eo_offer_status' => 'accepted',
            'client_approval' => 'approved',
            'locked_price' => 30000000,
        ]);

        $response = $this->actingAs($this->client1, 'sanctum')
            ->postJson("/api/client/events/{$event->id}/request-revision", [
                'note' => 'Tolong sesuaikan durasi pemotretan jadi 1 hari',
            ]);

        $response->assertOk()
            ->assertJsonPath('event.vendor_assignments.0.vendor.business_name', 'Mitra Photography EO')
            ->assertJsonMissingPath('event.vendor_assignments.0.vendor.slug')
            ->assertJsonMissingPath('event.vendor_assignments.0.vendor.bank_account_number');
        $event->refresh();
        $assignment->refresh();

        $this->assertEquals('drafting_quotation', $event->kanban_status);
        $this->assertNull($event->agreed_price);
        $this->assertEquals('pending', $assignment->client_approval);
        $this->assertSame('Tolong sesuaikan durasi pemotretan jadi 1 hari', $event->revision_note);
        $this->assertNotNull($event->revision_requested_at);
    }

    public function test_resending_quotation_clears_revision_note(): void
    {
        $event = Event::factory()->create([
            'client_id' => $this->client1->id,
            'kanban_status' => 'drafting_quotation',
            'eo_fee' => 5000000,
            'revision_note' => 'Mohon revisi dekorasi',
            'revision_requested_at' => now(),
        ]);

        EventVendorAssignment::create([
            'event_id' => $event->id,
            'vendor_id' => $this->vendor->id,
            'package_id' => $this->package->id,
            'eo_offer_status' => 'accepted',
            'client_approval' => 'pending',
            'locked_price' => 30000000,
        ]);

        app(KanbanTransitionService::class)->transition($event, 'client_review');

        $event->refresh();
        $this->assertEquals('client_review', $event->kanban_status);
        $this->assertNull($event->revision_note);
        $this->assertNull($event->revision_requested_at);
    }

    public function test_client_cannot_approve_other_clients_event(): void
    {
        $eventClient2 = Event::factory()->clientReview()->create(['client_id' => $this->client2->id]);

        $response = $this->actingAs($this->client1, 'sanctum')
            ->postJson("/api/client/events/{$eventClient2->id}/approve-quotation");

        $response->assertForbidden();
    }

    public function test_vendor_identity_is_masked_before_dp_and_unmasked_after_dp(): void
    {
        // 1. Sebelum DP: vendor masked
        $eventBeforeDp = Event::factory()->clientReview()->create([
            'client_id' => $this->client1->id,
        ]);
        EventVendorAssignment::create([
            'event_id' => $eventBeforeDp->id,
            'vendor_id' => $this->vendor->id,
            'package_id' => $this->package->id,
            'eo_offer_status' => 'accepted',
            'client_approval' => 'pending',
            'locked_price' => 20000000,
        ]);

        $respBefore = $this->actingAs($this->client1, 'sanctum')
            ->getJson("/api/client/events/{$eventBeforeDp->id}");
        $respBefore->assertOk()
            ->assertJsonPath('event.is_vendor_unmasked', false)
            ->assertJsonPath('event.vendor_assignments.0.vendor.business_name', 'Mitra Photography EO')
            ->assertJsonPath('event.vendor_assignments.0.vendor.contact_number', null);

        // 2. Sesudah DP (on_progress): vendor unmasked dengan profil asli
        $eventAfterDp = Event::factory()->onProgress()->create([
            'client_id' => $this->client1->id,
        ]);
        EventVendorAssignment::create([
            'event_id' => $eventAfterDp->id,
            'vendor_id' => $this->vendor->id,
            'package_id' => $this->package->id,
            'eo_offer_status' => 'accepted',
            'client_approval' => 'approved',
            'locked_price' => 20000000,
        ]);

        $respAfter = $this->actingAs($this->client1, 'sanctum')
            ->getJson("/api/client/events/{$eventAfterDp->id}");
        $respAfter->assertOk()
            ->assertJsonPath('event.is_vendor_unmasked', true)
            ->assertJsonPath('event.vendor_assignments.0.vendor.business_name', 'Foto Megah')
            ->assertJsonPath('event.vendor_assignments.0.vendor.contact_number', '08123456789')
            ->assertJsonMissingPath('event.vendor_assignments.0.vendor.bank_name')
            ->assertJsonMissingPath('event.vendor_assignments.0.vendor.bank_account_number')
            ->assertJsonMissingPath('event.vendor_assignments.0.vendor.bank_account_holder');
    }

    public function test_quotation_total_agreed_price_and_payments_include_eo_fee(): void
    {
        $event = Event::factory()->clientReview()->create([
            'client_id' => $this->client1->id,
            'dp_percentage' => 30.00,
            'eo_fee' => 5000000,
        ]);

        EventVendorAssignment::create([
            'event_id' => $event->id,
            'vendor_id' => $this->vendor->id,
            'package_id' => $this->package->id,
            'eo_offer_status' => 'accepted',
            'client_approval' => 'pending',
            'package_price' => 30000000,
            'locked_price' => 30000000,
        ]);

        // Klien melihat quotation_total = 30jt + 5jt = 35jt beserta eo_fee
        $this->actingAs($this->client1, 'sanctum')
            ->getJson("/api/client/events/{$event->id}")
            ->assertOk()
            ->assertJsonPath('event.eo_fee', '5000000.00')
            ->assertJsonPath('event.quotation_total', 35000000);

        // Klien menyetujui penawaran -> agreed_price 35jt, DP 10.5jt, Pelunasan 24.5jt
        $this->actingAs($this->client1, 'sanctum')
            ->postJson("/api/client/events/{$event->id}/approve-quotation", [
                'terms_accepted' => true,
            ])
            ->assertOk();

        $event->refresh();
        $this->assertEquals(35000000, (float) $event->agreed_price);

        $this->assertDatabaseHas('payments', [
            'event_id' => $event->id,
            'payment_type' => 'dp',
            'nominal' => 10500000,
        ]);
        $this->assertDatabaseHas('payments', [
            'event_id' => $event->id,
            'payment_type' => 'pelunasan',
            'nominal' => 24500000,
        ]);
    }

    public function test_invalid_quotation_transition_leaves_terms_and_assignment_unchanged(): void
    {
        $event = Event::factory()->clientReview()->create([
            'client_id' => $this->client1->id,
            'cancellation_request_status' => 'pending',
        ]);
        $assignment = EventVendorAssignment::factory()->accepted()->create([
            'event_id' => $event->id,
            'client_approval' => 'pending',
        ]);

        $this->actingAs($this->client1, 'sanctum')
            ->postJson("/api/client/events/{$event->id}/approve-quotation", ['terms_accepted' => true])
            ->assertUnprocessable();

        $this->assertNull($event->fresh()->terms_accepted_at);
        $this->assertSame('pending', $assignment->fresh()->client_approval);
        $this->assertFalse($event->payments()->exists());
    }
}
