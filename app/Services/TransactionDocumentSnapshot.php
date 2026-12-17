<?php

namespace App\Services;

use App\Models\Event;
use App\Models\EventVendorAssignment;
use App\Models\Payment;

class TransactionDocumentSnapshot
{
    /** @return array<string, mixed> */
    public function invoice(Event $event): array
    {
        $event->load([
            'client:id,name,email',
            'vendorAssignments' => fn ($query) => $query->where('eo_offer_status', '!=', 'rejected')->with('vendor:id,business_name,category'),
        ]);

        $vendorsSubtotal = (float) $event->vendorAssignments->sum('locked_price');
        $eoFee = (float) ($event->eo_fee ?? 0);
        $totalAgreed = (float) ($event->agreed_price ?? ($vendorsSubtotal + $eoFee));

        $items = $event->vendorAssignments->map(function ($assignment): array {
            $quantity = max(1, (int) ($assignment->quantity ?? 1));
            $unitPrice = (float) ($assignment->package_price ?? ($quantity > 0 ? ((float) $assignment->locked_price / $quantity) : $assignment->locked_price));

            return [
                'category' => ucfirst($assignment->vendor->category ?? 'Layanan'),
                'vendor_name' => $assignment->vendor->business_name ?? 'Mitra Vendor',
                'package_name' => $assignment->package_name ?? 'Paket Layanan',
                'quantity' => $quantity,
                'unit_price' => round($unitPrice, 2),
                'price' => (float) $assignment->locked_price,
                'is_eo_fee' => false,
            ];
        })->values()->all();

        if ($eoFee > 0) {
            $items[] = [
                'category' => 'Jasa Event Organizer',
                'vendor_name' => config('app.name', 'EVENTO').' Event Management',
                'package_name' => 'Biaya Jasa Pengelolaan & Koordinasi Acara (EO)',
                'quantity' => 1,
                'unit_price' => $eoFee,
                'price' => $eoFee,
                'is_eo_fee' => true,
            ];
        }

        return [
            'event' => [
                'id' => $event->id,
                'name' => $event->event_name,
                'category' => ucfirst($event->category),
                'date' => $event->event_date,
                'venue' => $event->venue ?? 'Ditentukan kemudian',
                'guest_count' => $event->guest_count,
                'eo_fee' => $eoFee,
                'agreed_price' => $totalAgreed,
            ],
            'client' => [
                'id' => $event->client?->id,
                'name' => $event->manual_client_name ?: ($event->client?->name ?? 'Klien'),
                'email' => $event->client?->email ?? '-',
                'contact' => $event->manual_client_contact ?? '-',
            ],
            'company' => $this->getCompanyProfile(),
            'items' => $items,
            'financial_summary' => [
                'vendors_subtotal' => $vendorsSubtotal,
                'eo_fee' => $eoFee,
                'total_contract' => $totalAgreed,
            ],
        ];
    }

    /** @return array<string, mixed> */
    public function receipt(Payment $payment, string $verifierName): array
    {
        $invoice = $payment->invoice_snapshot ?? $this->invoice($payment->event);
        $totalPaid = (float) $payment->event->payments()->where('status', 'paid')->sum('nominal');

        $invoice['financial_summary']['total_paid'] = $totalPaid;
        $invoice['financial_summary']['remaining_balance'] = max(0.0, $invoice['financial_summary']['total_contract'] - $totalPaid);
        $invoice['verified_by'] = $verifierName;

        return $invoice;
    }

    /** @return array<string, mixed> */
    public function vendorPayout(EventVendorAssignment $assignment): array
    {
        $assignment->loadMissing(['event', 'vendor']);

        return [
            'event' => [
                'id' => $assignment->event->id,
                'name' => $assignment->event->event_name,
                'category' => ucfirst($assignment->event->category),
                'date' => $assignment->event->event_date,
                'status' => $assignment->event->kanban_status,
            ],
            'vendor' => [
                'id' => $assignment->vendor->id,
                'business_name' => $assignment->vendor->business_name,
                'category' => ucfirst($assignment->vendor->category),
                'contact_number' => $assignment->vendor->contact_number,
                'address' => $assignment->vendor->address,
                'bank_name' => $assignment->vendor->bank_name ?? 'Belum Diatur',
                'bank_account_number' => $assignment->vendor->bank_account_number ?? '-',
                'bank_account_holder' => $assignment->vendor->bank_account_holder ?? $assignment->vendor->business_name,
            ],
            'company' => $this->getCompanyProfile(),
        ];
    }

    /**
     * Profil resmi perusahaan EO untuk kop surat invoice & kuitansi.
     *
     * @return array<string, mixed>
     */
    private function getCompanyProfile(): array
    {
        return [
            'name' => config('app.name', 'EVENTO').' Event Management',
            'legal_name' => 'PT EVENTO KREASI NUSANTARA',
            'address' => 'Gedung Graha Evento Lt. 5, Jl. Rasuna Said Kav. B-12, Jakarta Selatan 12920',
            'phone' => '+62 21 5550 8899 / +62 812 8899 7700',
            'email' => 'billing@evento.id',
            'website' => 'https://evento.id',
            'bank_accounts' => [
                [
                    'bank' => 'Bank Central Asia (BCA)',
                    'account_number' => '883-091-2345',
                    'account_holder' => 'PT EVENTO KREASI NUSANTARA',
                ],
                [
                    'bank' => 'Bank Mandiri',
                    'account_number' => '137-00-9876543-2',
                    'account_holder' => 'PT EVENTO KREASI NUSANTARA',
                ],
            ],
        ];
    }
}
