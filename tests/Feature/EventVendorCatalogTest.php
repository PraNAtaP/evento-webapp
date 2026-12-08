<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\EventVendorAssignment;
use App\Models\User;
use App\Models\Vendor;
use App\Models\VendorPackage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EventVendorCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_and_non_eo_users_cannot_access_event_vendor_catalog(): void
    {
        $event = Event::factory()->draftingQuotation()->create();
        $vendor = Vendor::factory()->create();

        $this->getJson("/api/events/{$event->id}/vendor-catalog")->assertUnauthorized();
        $this->getJson("/api/events/{$event->id}/vendor-catalog/{$vendor->id}/packages")->assertUnauthorized();

        foreach ([User::factory()->client()->create(), User::factory()->vendor()->create()] as $forbidden) {
            $this->actingAs($forbidden, 'sanctum')
                ->getJson("/api/events/{$event->id}/vendor-catalog")
                ->assertForbidden();

            $this->actingAs($forbidden, 'sanctum')
                ->getJson("/api/events/{$event->id}/vendor-catalog/{$vendor->id}/packages")
                ->assertForbidden();
        }
    }

    public function test_eo_can_list_vendor_catalog_with_attachment_counts_and_categories(): void
    {
        $eo = User::factory()->eo()->create();
        $event = Event::factory()->draftingQuotation()->create();

        $attachedVendor = Vendor::factory()->inCategory('Catering')->create(['business_name' => 'Alpha Catering']);
        $pkg1 = VendorPackage::factory()->create(['vendor_id' => $attachedVendor->id]);
        VendorPackage::factory()->create(['vendor_id' => $attachedVendor->id]);

        EventVendorAssignment::factory()->accepted()->create([
            'event_id' => $event->id,
            'vendor_id' => $attachedVendor->id,
            'package_id' => $pkg1->id,
        ]);

        $uncategorizedVendor = Vendor::factory()->inCategory('')->create(['business_name' => 'Beta Umum']);

        $response = $this->actingAs($eo, 'sanctum')
            ->getJson("/api/events/{$event->id}/vendor-catalog");

        $response->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $attachedVendor->id)
            ->assertJsonPath('data.0.packages_count', 2)
            ->assertJsonPath('data.0.attached_packages_count', 1)
            ->assertJsonPath('data.0.is_attached', true)
            ->assertJsonPath('data.1.id', $uncategorizedVendor->id)
            ->assertJsonPath('data.1.category', null)
            ->assertJsonPath('data.1.is_attached', false)
            ->assertJsonPath('categories.0.value', 'catering')
            ->assertJsonPath('categories.1.value', '__none__');
    }

    public function test_catalog_supports_search_category_none_and_validates_per_page(): void
    {
        $eo = User::factory()->eo()->create();
        $event = Event::factory()->draftingQuotation()->create();

        Vendor::factory()->inCategory('Photography')->create(['business_name' => 'Lensa Emas']);
        Vendor::factory()->inCategory('Decoration')->create(['business_name' => 'Bunga Indah']);
        $uncategorized = Vendor::factory()->inCategory('')->create(['business_name' => 'Vendor Bebas']);

        $this->actingAs($eo, 'sanctum')
            ->getJson("/api/events/{$event->id}/vendor-catalog?search=Lensa")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.business_name', 'Lensa Emas');

        $this->actingAs($eo, 'sanctum')
            ->getJson("/api/events/{$event->id}/vendor-catalog?category=photography")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.business_name', 'Lensa Emas');

        $this->actingAs($eo, 'sanctum')
            ->getJson("/api/events/{$event->id}/vendor-catalog?category=__none__")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $uncategorized->id);

        $this->actingAs($eo, 'sanctum')
            ->getJson("/api/events/{$event->id}/vendor-catalog?per_page=100")
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page']);
    }

    public function test_eo_can_list_vendor_packages_for_event_with_is_attached_flag_and_without_public_id_leak(): void
    {
        $eo = User::factory()->eo()->create();
        $event = Event::factory()->draftingQuotation()->create();
        $vendor = Vendor::factory()->create();

        $attachedPkg = VendorPackage::factory()->withImage()->create([
            'vendor_id' => $vendor->id,
            'package_name' => 'A Paket Utama',
            'price' => 12000000,
        ]);
        $unattachedPkg = VendorPackage::factory()->withImage()->create([
            'vendor_id' => $vendor->id,
            'package_name' => 'B Paket Tambahan',
            'price' => 5000000,
        ]);

        EventVendorAssignment::factory()->pending()->create([
            'event_id' => $event->id,
            'vendor_id' => $vendor->id,
            'package_id' => $attachedPkg->id,
        ]);

        $response = $this->actingAs($eo, 'sanctum')
            ->getJson("/api/events/{$event->id}/vendor-catalog/{$vendor->id}/packages");

        $response->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $attachedPkg->id)
            ->assertJsonPath('data.0.is_attached', true)
            ->assertJsonPath('data.1.id', $unattachedPkg->id)
            ->assertJsonPath('data.1.is_attached', false);

        $firstItem = $response->json('data.0');
        $this->assertArrayNotHasKey('image_public_id', $firstItem);
    }
}
