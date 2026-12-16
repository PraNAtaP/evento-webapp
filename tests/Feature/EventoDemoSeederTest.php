<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\EventCategory;
use App\Models\EventVendorAssignment;
use App\Models\Payment;
use App\Models\ProgressLog;
use App\Models\Vendor;
use App\Models\VendorPackage;
use Database\Seeders\EventoDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class EventoDemoSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_seeder_prepares_five_active_categories_and_keeps_existing_rows(): void
    {
        Storage::fake('public');

        $legacy = EventCategory::create([
            'name' => 'Kategori Lama',
            'slug' => 'lama',
            'min_booking_days' => 14,
            'is_active' => true,
        ]);

        $this->seed(EventoDemoSeeder::class);
        $this->seed(EventoDemoSeeder::class);

        $this->assertSame(
            ['birthday', 'expo', 'seminar', 'wedding', 'workshop'],
            EventCategory::query()->active()->orderBy('slug')->pluck('slug')->all(),
        );
        $this->assertFalse($legacy->refresh()->is_active);
        $this->assertSame(6, Vendor::count());
        $this->assertSame(10, VendorPackage::count());
        $this->assertSame(8, Event::count());
        $this->assertSame(6, Payment::query()->whereNotNull('invoice_snapshot')->count());
        $this->assertSame(3, Payment::query()->whereNotNull('receipt_snapshot')->count());
        $this->assertSame(1, EventVendorAssignment::query()->whereNotNull('payout_snapshot')->count());
        $this->assertSame(4, ProgressLog::count());
        Storage::disk('public')->assertExists('demo-evento/contoh-bukti-transfer.svg');
    }
}
