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
        $existingEvent = Event::factory()->create([
            'event_name' => 'Acara Sebelum Demo',
            'event_date' => now()->addDays(90)->toDateString(),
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
        $demoEvents = Event::query()->where('event_name', 'like', '[DEMO] %');
        $this->assertSame(20, $demoEvents->count());
        $this->assertSame(20, (clone $demoEvents)->distinct()->count('event_name'));
        $this->assertSame(21, Event::count());
        $this->assertDatabaseHas('events', [
            'id' => $existingEvent->id,
            'event_name' => $existingEvent->event_name,
            'event_date' => $existingEvent->getRawOriginal('event_date'),
            'kanban_status' => $existingEvent->kanban_status,
        ]);
        $this->assertSame(18, Payment::query()->whereNotNull('invoice_snapshot')->count());
        $this->assertSame(9, Payment::query()->whereNotNull('receipt_snapshot')->count());
        $this->assertSame(3, EventVendorAssignment::query()->whereNotNull('payout_snapshot')->count());
        $this->assertSame(12, ProgressLog::count());
        Storage::disk('public')->assertExists('demo-evento/contoh-bukti-transfer.svg');
    }
}
