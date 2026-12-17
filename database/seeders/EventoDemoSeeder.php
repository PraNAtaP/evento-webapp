<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\EventCategory;
use App\Models\EventVendorAssignment;
use App\Models\ProgressLog;
use App\Models\Review;
use App\Models\User;
use App\Models\Vendor;
use App\Models\VendorPackage;
use App\Services\TransactionDocumentSnapshot;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class EventoDemoSeeder extends Seeder
{
    public function run(TransactionDocumentSnapshot $documents): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new RuntimeException('Gunakan EventoDemoSeeder hanya pada database demo lokal atau pengujian.');
        }

        $proof = 'demo-evento/contoh-bukti-transfer.svg';
        Storage::disk('public')->put($proof, <<<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" width="720" height="360" viewBox="0 0 720 360">
<rect width="720" height="360" fill="#f3f6f2"/>
<rect x="35" y="35" width="650" height="290" rx="18" fill="#ffffff" stroke="#526c5b"/>
<text x="75" y="105" font-size="35" font-family="sans-serif" fill="#243d32">EVENTO DEMO</text>
<text x="75" y="170" font-size="26" font-family="sans-serif" fill="#243d32">Contoh bukti transfer untuk pengujian</text>
<text x="75" y="232" font-size="22" font-family="sans-serif" fill="#526c5b">Tidak mewakili transaksi sungguhan</text>
</svg>
SVG);

        DB::transaction(function () use ($documents, $proof): void {
            $this->seedCategories();

            $password = Hash::make('testing@123$');
            $eo = $this->account('eo-demo@evento.test', 'Admin EO Demo', 'eo', $password);
            $client = $this->account('klien-demo@evento.test', 'Klien Demo EVENTO', 'client', $password);

            $packages = [];
            foreach ([
                ['dekorasi', 'Ruang Reka Demo', 'Decoration', 'Dekorasi panggung dan photobooth', 4500000, 'Panggung dan dekorasi resepsi', 8500000],
                ['katering', 'Dapur Rasa Demo', 'Catering', 'Snack dan makan siang 100 tamu', 6500000, 'Prasmanan 200 tamu', 12500000],
                ['dokumentasi', 'Lensa Acara Demo', 'Documentation', 'Foto acara 4 jam', 2800000, 'Foto dan video 8 jam', 6200000],
                ['audio', 'Nada Prima Demo', 'Sound System', 'Audio seminar 100 peserta', 3500000, 'Audio dan layar LED expo', 9500000],
                ['venue', 'Ruang Temu Demo', 'Venue', 'Ruang workshop 40 peserta', 3200000, 'Aula seminar 150 peserta', 7500000],
            ] as $index => [$slug, $name, $category, $firstPackage, $firstPrice, $secondPackage, $secondPrice]) {
                $email = $index === 0 ? 'vendor-demo@evento.test' : "vendor-{$slug}-demo@evento.test";
                $account = $this->account($email, $name, 'vendor', $password);
                $vendor = $this->vendor($account, $slug, $category, Vendor::STATUS_APPROVED, $eo);
                $packages[$slug] = [
                    $this->package($vendor, $firstPackage, $firstPrice),
                    $this->package($vendor, $secondPackage, $secondPrice),
                ];
            }

            $pending = $this->account('vendor-pending-demo@evento.test', 'Mitra Baru Demo', 'vendor', $password);
            $this->vendor($pending, 'mitra-pending', 'Decoration', Vendor::STATUS_PENDING, $eo);

            $firstDate = now()->startOfDay()->addDays(75);
            $lastDate = Event::query()->whereNot('event_name', 'like', '[DEMO] %')->max('event_date');
            $lastEndDate = Event::query()->whereNot('event_name', 'like', '[DEMO] %')->max('end_date');
            foreach ([$lastDate, $lastEndDate] as $occupiedDate) {
                if ($occupiedDate && $occupiedDate >= $firstDate->toDateString()) {
                    $firstDate = $firstDate->copy()->setDateFrom($occupiedDate)->addDay();
                }
            }

            foreach ([
                ['Ulang Tahun Nara', 'birthday', 'request', null, null],
                ['Workshop Desain Produk', 'workshop', 'drafting_quotation', $packages['venue'][0], 'pending'],
                ['Expo Karya Mahasiswa', 'expo', 'client_review', $packages['audio'][1], 'accepted'],
                ['Seminar Karier Digital', 'seminar', 'awaiting_dp', $packages['katering'][0], 'accepted'],
                ['Pernikahan Rani dan Ardi', 'wedding', 'on_progress', $packages['dekorasi'][1], 'accepted'],
                ['Workshop Fotografi', 'workshop', 'done', $packages['dokumentasi'][0], 'accepted'],
                ['Seminar Kreatif', 'seminar', 'rejected', null, null],
                ['Expo Komunitas', 'expo', 'cancelled', null, null],
                ['Workshop Batik Pemula', 'workshop', 'request', null, null],
                ['Pernikahan Maya dan Fajar', 'wedding', 'drafting_quotation', $packages['dekorasi'][0], 'pending'],
                ['Ulang Tahun Keluarga Kirana', 'birthday', 'client_review', $packages['dokumentasi'][1], 'accepted'],
                ['Expo Produk UMKM Malang', 'expo', 'awaiting_dp', $packages['audio'][1], 'accepted'],
                ['Seminar Bisnis Berkelanjutan', 'seminar', 'awaiting_dp', $packages['venue'][1], 'accepted'],
                ['Ulang Tahun Damar', 'birthday', 'on_progress', $packages['dekorasi'][0], 'accepted'],
                ['Workshop Kopi Nusantara', 'workshop', 'on_progress', $packages['katering'][0], 'accepted'],
                ['Expo Inovasi Kampus', 'expo', 'done', $packages['audio'][1], 'accepted'],
                ['Pernikahan Citra dan Bagas', 'wedding', 'done', $packages['katering'][1], 'accepted'],
                ['Ulang Tahun Komunitas Lari', 'birthday', 'rejected', null, null],
                ['Pernikahan Nina dan Galih', 'wedding', 'cancelled', null, null],
                ['Seminar Literasi Keuangan', 'seminar', 'request', null, null],
            ] as $index => [$name, $category, $stage, $package, $offerStatus]) {
                $eventName = "[DEMO] {$name}";
                if ($client->events()->where('event_name', $eventName)->exists()) {
                    continue;
                }

                $hasContract = in_array($stage, ['awaiting_dp', 'on_progress', 'done'], true);
                $eoFee = $package ? 1000000 : 0;
                $event = $client->events()->create([
                    'event_name' => $eventName,
                    'category' => $category,
                    'event_date' => $stage === 'done' ? now()->subDays(7)->toDateString() : $firstDate->copy()->addDays($index * 3)->toDateString(),
                    'guest_count' => 100,
                    'estimated_budget' => 18000000,
                    'has_own_venue' => true,
                    'venue' => 'Gedung Contoh EVENTO, Malang',
                    'lat' => -7.9466,
                    'lng' => 112.6150,
                    'is_multi_day' => false,
                    'kanban_status' => $stage,
                    'eo_fee' => $eoFee,
                    'agreed_price' => $hasContract ? ((float) $package->price + $eoFee) : null,
                    'dp_percentage' => 30,
                    'terms_accepted_at' => $hasContract ? now()->subDays(3) : null,
                    'terms_version' => $hasContract ? '1.0' : null,
                    'rejection_reason' => $stage === 'rejected' ? 'Kapasitas tim EO pada jadwal tersebut sudah penuh.' : null,
                    'cancellation_reason' => $stage === 'cancelled' ? 'Jadwal acara dibatalkan oleh pemesan.' : null,
                    'cancelled_at' => $stage === 'cancelled' ? now()->subDay() : null,
                    'completed_at' => $stage === 'done' ? now()->subDays(7) : null,
                ]);

                if ($package) {
                    $assignment = $event->vendorAssignments()->create([
                        'vendor_id' => $package->vendor_id,
                        'package_id' => $package->id,
                        'locked_price' => $package->price,
                        'eo_offer_status' => $offerStatus,
                        'client_approval' => $hasContract ? 'approved' : 'pending',
                    ]);

                    if ($hasContract) {
                        $this->payments($event, $eo, $documents, $proof);
                    }

                    if (in_array($stage, ['on_progress', 'done'], true)) {
                        $this->progress($assignment, $proof);
                    }

                    if ($stage === 'done') {
                        $assignment->update([
                            'payout_status' => 'paid',
                            'payout_nominal' => $assignment->getVendorHonorAmount(),
                            'payout_at' => now()->subDays(6),
                            'payout_proof_url' => Storage::disk('public')->url($proof),
                            'payout_receipt_number' => 'VCH/DEMO/'.$assignment->id,
                            'payout_note' => 'Pencairan contoh untuk demo.',
                            'payout_snapshot' => $documents->vendorPayout($assignment),
                        ]);

                        Review::create([
                            'event_id' => $event->id,
                            'client_id' => $client->id,
                            'vendor_id' => $assignment->vendor_id,
                            'reviewee_type' => 'vendor',
                            'rating' => 5,
                            'comment' => 'Pekerjaan selesai tepat waktu dan ada laporan progres.',
                        ]);
                    }
                }
            }
        });
    }

    private function seedCategories(): void
    {
        $categories = [
            'birthday' => ['Birthday', 14, 'Acara ulang tahun dan perayaan keluarga.'],
            'wedding' => ['Wedding', 60, 'Pernikahan dan resepsi.'],
            'seminar' => ['Seminar', 30, 'Seminar, konferensi, dan sesi narasumber.'],
            'workshop' => ['Workshop', 14, 'Pelatihan dan kelas praktik.'],
            'expo' => ['Expo', 30, 'Pameran produk, karya, atau komunitas.'],
        ];

        EventCategory::query()->whereNotIn('slug', array_keys($categories))->update(['is_active' => false]);

        foreach ($categories as $slug => [$name, $minimumDays, $description]) {
            EventCategory::updateOrCreate(['slug' => $slug], [
                'name' => $name,
                'description' => $description,
                'min_booking_days' => $minimumDays,
                'is_active' => true,
            ]);
        }
    }

    private function account(string $email, string $name, string $role, string $password): User
    {
        return User::firstOrCreate(['email' => $email], [
            'name' => $name,
            'role' => $role,
            'password' => $password,
            'email_verified_at' => now(),
        ]);
    }

    private function vendor(User $user, string $slug, string $category, string $status, User $eo): Vendor
    {
        return Vendor::firstOrCreate(['user_id' => $user->id], [
            'business_name' => $user->name,
            'slug' => 'demo-'.$slug,
            'category' => $category,
            'contact_number' => '080000000000',
            'address' => 'Alamat contoh, Kota Malang',
            'description' => 'Data vendor fiktif untuk demonstrasi EVENTO.',
            'status' => $status,
            'is_active' => $status === Vendor::STATUS_APPROVED,
            'approved_by' => $status === Vendor::STATUS_APPROVED ? $eo->id : null,
            'approved_at' => $status === Vendor::STATUS_APPROVED ? now() : null,
            'agreement_accepted_at' => now(),
            'bank_name' => 'Bank Contoh',
            'bank_account_number' => '0000000000',
            'bank_account_holder' => $user->name,
        ]);
    }

    private function package(Vendor $vendor, string $name, int $price): VendorPackage
    {
        return $vendor->packages()->firstOrCreate(['package_name' => $name], [
            'price' => $price,
            'description' => 'Paket contoh untuk memilih layanan pada demo EVENTO.',
            'is_active' => true,
        ]);
    }

    private function payments(Event $event, User $eo, TransactionDocumentSnapshot $documents, string $proof): void
    {
        $invoice = $documents->invoice($event);
        $dp = round((float) $event->agreed_price * 0.3);

        foreach (['dp' => $dp, 'pelunasan' => (float) $event->agreed_price - $dp] as $type => $nominal) {
            $paid = $event->kanban_status === 'done' || ($type === 'dp' && $event->kanban_status === 'on_progress');
            $pending = $type === 'dp' && $event->kanban_status === 'awaiting_dp';
            $payment = $event->payments()->create([
                'payment_type' => $type,
                'nominal' => $nominal,
                'status' => $paid ? 'paid' : ($pending ? 'pending_verification' : 'unpaid'),
                'due_date' => now()->addDays(7)->toDateString(),
                'payment_proof_url' => $paid || $pending ? $proof : null,
                'verified_by' => $paid ? $eo->id : null,
                'verified_at' => $paid ? now()->subDays(2) : null,
                'invoice_snapshot' => $invoice,
            ]);

            if ($paid) {
                $payment->update([
                    'receipt_number' => 'RCP/DEMO/'.$payment->id,
                    'receipt_snapshot' => $documents->receipt($payment, $eo->name),
                ]);
            }
        }
    }

    private function progress(EventVendorAssignment $assignment, string $proof): void
    {
        ProgressLog::create([
            'assignment_id' => $assignment->id,
            'note' => 'Rencana pekerjaan sudah dikonfirmasi. Catatan ini terlihat oleh klien.',
            'is_visible_to_client' => true,
        ]);

        ProgressLog::create([
            'assignment_id' => $assignment->id,
            'note' => 'Dokumen contoh untuk review progres internal EO.',
            'photo_url' => Storage::disk('public')->url($proof),
            'is_visible_to_client' => false,
        ]);
    }
}
