<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Vendor;
use App\Models\VendorPackage;
use App\Models\VendorPackageImage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VendorPackageManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_users_cannot_access_vendor_package_endpoints(): void
    {
        $this->getJson('/api/vendor/packages')->assertUnauthorized();
        $this->postJson('/api/vendor/packages', [])->assertUnauthorized();
        $this->putJson('/api/vendor/packages/1', [])->assertUnauthorized();
        $this->deleteJson('/api/vendor/packages/1')->assertUnauthorized();
    }

    public function test_users_without_vendor_profile_receive_404_on_package_endpoints(): void
    {
        $client = User::factory()->client()->create();
        $vendorWithoutProfile = User::factory()->vendor()->create();
        $existingPackage = VendorPackage::factory()->create();

        foreach ([$client, $vendorWithoutProfile] as $user) {
            $this->actingAs($user, 'sanctum')
                ->getJson('/api/vendor/packages')
                ->assertNotFound()
                ->assertJsonPath('message', 'Profil vendor tidak ditemukan.');

            $this->actingAs($user, 'sanctum')
                ->postJson('/api/vendor/packages', [
                    'package_name' => 'Paket Uji',
                    'description' => 'Deskripsi',
                    'price' => 5000000,
                ])
                ->assertNotFound();

            $this->actingAs($user, 'sanctum')
                ->putJson("/api/vendor/packages/{$existingPackage->id}", [
                    'package_name' => 'Paket Uji',
                    'description' => 'Deskripsi',
                    'price' => 5000000,
                ])
                ->assertNotFound();

            $this->actingAs($user, 'sanctum')
                ->deleteJson("/api/vendor/packages/{$existingPackage->id}")
                ->assertNotFound();
        }
    }

    public function test_vendor_can_list_only_their_own_packages_with_images(): void
    {
        $vendorUser = User::factory()->vendor()->create();
        $vendor = Vendor::factory()->create(['user_id' => $vendorUser->id]);
        $ownPackage = VendorPackage::factory()->create(['vendor_id' => $vendor->id]);
        VendorPackageImage::create([
            'vendor_package_id' => $ownPackage->id,
            'image_url' => 'https://example.test/extra.jpg',
            'image_public_id' => 'evento/packages/extra-1',
        ]);

        // Paket milik vendor lain
        VendorPackage::factory()->create();

        $this->actingAs($vendorUser, 'sanctum')
            ->getJson('/api/vendor/packages')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $ownPackage->id)
            ->assertJsonCount(1, 'data.0.images');
    }

    public function test_vendor_can_create_package_and_validates_required_fields(): void
    {
        $vendorUser = User::factory()->vendor()->create();
        $vendor = Vendor::factory()->create(['user_id' => $vendorUser->id]);

        $this->actingAs($vendorUser, 'sanctum')
            ->postJson('/api/vendor/packages', [
                'package_name' => '',
                'price' => -100,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['package_name', 'description', 'price']);

        $this->actingAs($vendorUser, 'sanctum')
            ->postJson('/api/vendor/packages', [
                'package_name' => 'Paket Platinum Wedding',
                'description' => 'Dekorasi lengkap pelaminan dan taman.',
                'price' => 35000000,
            ])
            ->assertCreated()
            ->assertJsonPath('message', 'Paket berhasil ditambahkan.')
            ->assertJsonPath('data.vendor_id', $vendor->id)
            ->assertJsonPath('data.package_name', 'Paket Platinum Wedding')
            ->assertJsonPath('data.price', 35000000);

        $this->assertDatabaseHas('vendor_packages', [
            'vendor_id' => $vendor->id,
            'package_name' => 'Paket Platinum Wedding',
            'price' => 35000000,
        ]);
    }

    public function test_vendor_can_update_own_package_prune_unkept_images_and_remove_main_image(): void
    {
        $vendorUser = User::factory()->vendor()->create();
        $vendor = Vendor::factory()->create(['user_id' => $vendorUser->id]);
        $package = VendorPackage::factory()->create([
            'vendor_id' => $vendor->id,
            'package_name' => 'Paket Lama',
            'price' => 10000000,
            'image_url' => 'https://example.test/main.jpg',
            'image_public_id' => null,
        ]);

        $keptImage = VendorPackageImage::create([
            'vendor_package_id' => $package->id,
            'image_url' => 'https://example.test/keep.jpg',
            'image_public_id' => '',
        ]);
        $removedImage = VendorPackageImage::create([
            'vendor_package_id' => $package->id,
            'image_url' => 'https://example.test/remove.jpg',
            'image_public_id' => '',
        ]);

        $this->actingAs($vendorUser, 'sanctum')
            ->putJson("/api/vendor/packages/{$package->id}", [
                'package_name' => 'Paket Baru',
                'description' => 'Deskripsi diperbarui.',
                'price' => 12500000,
                'keep_images' => [$keptImage->id],
                'remove_main_image' => true,
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Paket berhasil diperbarui.')
            ->assertJsonPath('data.package_name', 'Paket Baru')
            ->assertJsonPath('data.price', 12500000)
            ->assertJsonPath('data.image_url', null)
            ->assertJsonCount(1, 'data.images')
            ->assertJsonPath('data.images.0.id', $keptImage->id);

        $this->assertDatabaseMissing('vendor_package_images', ['id' => $removedImage->id]);
    }

    public function test_vendor_cannot_update_or_delete_another_vendors_package(): void
    {
        $vendorUser = User::factory()->vendor()->create();
        Vendor::factory()->create(['user_id' => $vendorUser->id]);

        $otherPackage = VendorPackage::factory()->create(['package_name' => 'Paket Vendor Lain']);

        $this->actingAs($vendorUser, 'sanctum')
            ->putJson("/api/vendor/packages/{$otherPackage->id}", [
                'package_name' => 'Bajak Paket',
                'description' => 'Tidak boleh',
                'price' => 1000000,
            ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Anda tidak memiliki akses ke paket ini.');

        $this->actingAs($vendorUser, 'sanctum')
            ->deleteJson("/api/vendor/packages/{$otherPackage->id}")
            ->assertForbidden()
            ->assertJsonPath('message', 'Anda tidak memiliki akses ke paket ini.');

        $this->assertDatabaseHas('vendor_packages', ['id' => $otherPackage->id]);
    }

    public function test_vendor_can_delete_own_package(): void
    {
        $vendorUser = User::factory()->vendor()->create();
        $vendor = Vendor::factory()->create(['user_id' => $vendorUser->id]);
        $package = VendorPackage::factory()->create(['vendor_id' => $vendor->id]);

        $this->actingAs($vendorUser, 'sanctum')
            ->deleteJson("/api/vendor/packages/{$package->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Paket berhasil dihapus.');

        $this->assertDatabaseMissing('vendor_packages', ['id' => $package->id]);
    }

    public function test_vendor_can_create_and_update_package_with_zero_price(): void
    {
        $vendorUser = User::factory()->vendor()->create();
        $vendor = Vendor::factory()->create(['user_id' => $vendorUser->id]);
        $package = VendorPackage::factory()->create(['vendor_id' => $vendor->id, 'price' => 5000000]);

        $this->actingAs($vendorUser, 'sanctum')
            ->postJson('/api/vendor/packages', [
                'package_name' => 'Paket Gratis',
                'description' => 'Paket uji dengan harga nol.',
                'price' => 0,
            ])
            ->assertCreated()
            ->assertJsonPath('data.price', 0);

        $this->putJson("/api/vendor/packages/{$package->id}", [
            'package_name' => 'Paket Diubah Jadi Nol',
            'description' => 'Paket uji dengan harga nol.',
            'price' => 0,
        ])
            ->assertOk()
            ->assertJsonPath('data.price', 0);

        $this->assertDatabaseHas('vendor_packages', ['id' => $package->id, 'price' => 0]);
    }

    public function test_vendor_cannot_create_or_update_package_with_negative_price(): void
    {
        $vendorUser = User::factory()->vendor()->create();
        $vendor = Vendor::factory()->create(['user_id' => $vendorUser->id]);
        $package = VendorPackage::factory()->create(['vendor_id' => $vendor->id, 'price' => 5000000]);

        $this->actingAs($vendorUser, 'sanctum')
            ->postJson('/api/vendor/packages', [
                'package_name' => 'Paket Harga Negatif',
                'description' => 'Tidak valid.',
                'price' => -1,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['price']);

        $this->actingAs($vendorUser, 'sanctum')
            ->putJson("/api/vendor/packages/{$package->id}", [
                'package_name' => 'Paket Diubah Jadi Negatif',
                'description' => 'Tidak valid.',
                'price' => -1,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['price']);
    }
}
