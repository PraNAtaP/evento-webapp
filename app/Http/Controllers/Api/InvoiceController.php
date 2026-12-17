<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\VendorPayoutMail;
use App\Models\EventVendorAssignment;
use App\Models\Payment;
use App\Services\TransactionDocumentSnapshot;
use Cloudinary\Uploader;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class InvoiceController extends Controller
{
    public function __construct(private TransactionDocumentSnapshot $documents) {}

    /**
     * Menampilkan data detail invoice / kuitansi resmi untuk klien atau EO.
     */
    public function clientInvoice(Request $request, Payment $payment): JsonResponse
    {
        $user = $request->user();

        // Autorisasi: Hanya klien pemilik dan EO yang dapat melihat invoice
        if (
            ! in_array($user->role, ['client', 'eo'], true) ||
            ($user->role === 'client' && $payment->event->client_id !== $user->id)
        ) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses untuk melihat invoice ini.',
            ], 403);
        }

        $payment->loadMissing(['verifiedBy:id,name']);
        $event = $payment->event;
        $document = ($payment->status === 'paid' ? $payment->receipt_snapshot : null)
            ?? $payment->invoice_snapshot
            ?? $this->documents->invoice($event);

        $items = $document['items'];
        if ($user->role === 'client' && ! $event->canRevealVendorIdentity()) {
            foreach ($items as $index => $item) {
                if (! $item['is_eo_fee']) {
                    $items[$index]['vendor_name'] = "Mitra {$item['category']} EO";
                }
            }
        }

        $totalPaid = $document['financial_summary']['total_paid']
            ?? (float) $event->payments()->where('status', 'paid')->sum('nominal');
        $remainingBalance = $document['financial_summary']['remaining_balance']
            ?? max(0.0, $document['financial_summary']['total_contract'] - $totalPaid);

        $data = [
            'document_type' => $payment->status === 'paid' ? 'receipt' : 'invoice',
            'title' => $payment->status === 'paid' ? 'KUITANSI PEMBAYARAN RESMI' : 'INVOICE TAGIHAN ACARA',
            'invoice_number' => $payment->invoice_number,
            'receipt_number' => $payment->receipt_number,
            'issue_date' => $payment->created_at?->format('Y-m-d'),
            'paid_date' => $payment->verified_at?->format('Y-m-d'),
            'due_date' => $payment->due_date?->format('Y-m-d') ?? $payment->created_at?->addDays(3)->format('Y-m-d'),
            'payment' => [
                'id' => $payment->id,
                'type' => $payment->payment_type,
                'type_label' => $payment->payment_type === 'dp' ? 'Uang Muka (Down Payment)' : 'Pelunasan Biaya Acara',
                'nominal' => (float) $payment->nominal,
                'status' => $payment->status,
                'status_label' => match ($payment->status) {
                    'paid' => 'LUNAS / TERVERIFIKASI',
                    'pending_verification' => 'MENUNGGU VERIFIKASI EO',
                    default => 'MENUNGGU PEMBAYARAN',
                },
                'verified_by' => $document['verified_by'] ?? $payment->verifiedBy?->name ?? 'Tim Keuangan EVENTO',
                'verified_at' => $payment->verified_at?->toIso8601String(),
            ],
            'event' => $document['event'],
            'client' => $document['client'],
            'company' => $document['company'],
            'items' => $items,
            'financial_summary' => [
                'vendors_subtotal' => $document['financial_summary']['vendors_subtotal'],
                'eo_fee' => $document['financial_summary']['eo_fee'],
                'total_contract' => $document['financial_summary']['total_contract'],
                'billed_amount' => (float) $payment->nominal,
                'total_paid' => $totalPaid,
                'remaining_balance' => $remainingBalance,
            ],
        ];

        return response()->json([
            'data' => $data,
        ]);
    }

    /**
     * Menampilkan data tagihan vendor & voucher pencairan honor ke vendor.
     */
    public function vendorInvoice(Request $request, EventVendorAssignment $assignment): JsonResponse
    {
        $user = $request->user();

        // Autorisasi: Hanya vendor pemilik atau EO yang dapat melihat
        if (
            ! in_array($user->role, ['vendor', 'eo'], true) ||
            ($user->role === 'vendor' && $assignment->vendor->user_id !== $user->id)
        ) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses untuk melihat invoice pekerjaan ini.',
            ], 403);
        }

        $assignment->load([
            'event.client:id,name',
            'vendor.user:id,name,email',
            'package',
        ]);

        $vendorHonor = $assignment->getVendorHonorAmount();
        $document = $assignment->payout_snapshot ?? $this->documents->vendorPayout($assignment);

        $data = [
            'document_type' => $assignment->payout_status === 'paid' ? 'payout_voucher' : 'vendor_invoice',
            'title' => $assignment->payout_status === 'paid'
                ? 'VOUCHER PENCAIRAN HONOR VENDOR'
                : 'SURAT TAGIHAN HONOR VENDOR (INVOICE)',
            'vendor_invoice_number' => $assignment->vendor_invoice_number,
            'payout_receipt_number' => $assignment->payout_receipt_number,
            'issue_date' => $assignment->created_at?->format('Y-m-d'),
            'payout_date' => $assignment->payout_at?->format('Y-m-d'),
            'assignment' => [
                'id' => $assignment->id,
                'package_name' => $assignment->package_name,
                'quantity' => max(1, (int) ($assignment->quantity ?? 1)),
                'unit_price' => (float) ($assignment->package_price ?? $assignment->package?->price ?? $vendorHonor),
                'vendor_fee' => $vendorHonor,
                'locked_price' => $vendorHonor,
                'eo_offer_status' => $assignment->eo_offer_status,
                'client_approval' => $assignment->client_approval,
                'payout_status' => $assignment->payout_status,
                'payout_nominal' => (float) ($assignment->payout_nominal ?? $vendorHonor),
                'payout_at' => $assignment->payout_at?->toIso8601String(),
                'payout_proof_url' => $assignment->payout_proof_url,
                'payout_note' => $assignment->payout_note,
            ],
            'event' => $document['event'],
            'vendor' => $document['vendor'],
            'company' => $document['company'],
        ];

        return response()->json([
            'data' => $data,
        ]);
    }

    /**
     * [EO] Mencatat pencairan honorarium dari EO ke Vendor.
     */
    public function disburseVendorPayout(Request $request, EventVendorAssignment $assignment): JsonResponse
    {
        $this->ensurePayoutCanBeRecorded($assignment);

        $validated = $request->validate([
            'nominal' => ['nullable', 'numeric', 'min:1'],
            'note' => ['nullable', 'string', 'max:500'],
            'proof' => ['nullable', 'image', 'max:3072'],
        ], [
            'nominal.numeric' => 'Nominal transfer harus berupa angka.',
            'nominal.min' => 'Nominal transfer minimal Rp 1.',
            'proof.image' => 'Bukti transfer harus berupa file gambar (JPG/PNG).',
            'proof.max' => 'Ukuran bukti transfer maksimal 3 MB.',
        ]);

        $nominal = ! empty($validated['nominal'])
            ? (float) $validated['nominal']
            : $assignment->getVendorHonorAmount();

        $proofUrl = null;
        if ($request->hasFile('proof')) {
            // Upload bukti bayar vendor
            try {
                \Cloudinary::config();
                $upload = Uploader::upload(
                    $request->file('proof')->getRealPath(),
                    ['folder' => 'evento/vendor-payouts']
                );
                $proofUrl = $upload['secure_url'];
            } catch (\Throwable $e) {
                // Fallback local storage
                $path = $request->file('proof')->store('vendor-payouts', 'public');
                $proofUrl = Storage::disk('public')->url($path);
            }
        }

        $assignment = DB::transaction(function () use ($assignment, $nominal, $proofUrl, $validated): EventVendorAssignment {
            $assignment = EventVendorAssignment::query()->lockForUpdate()->findOrFail($assignment->id);
            $this->ensurePayoutCanBeRecorded($assignment);

            $receiptNumber = sprintf('VCH/EVN/%s/%04d', now()->format('Ym'), $assignment->id);

            $assignment->update([
                'payout_status' => 'paid',
                'payout_snapshot' => $this->documents->vendorPayout($assignment),
                'payout_nominal' => $nominal,
                'payout_at' => now(),
                'payout_proof_url' => $proofUrl ?? $assignment->payout_proof_url,
                'payout_receipt_number' => $receiptNumber,
                'payout_note' => $validated['note'] ?? 'Transfer honorarium vendor via Rekening Resmi EO.',
            ]);

            return $assignment;
        });

        $assignment->load(['vendor.user', 'event']);
        $vendorEmail = $assignment->vendor?->user?->email;
        if ($vendorEmail) {
            try {
                Mail::to($vendorEmail)->send(new VendorPayoutMail($assignment, $assignment->vendor, $assignment->event));
            } catch (\Throwable $e) {
                Log::warning("Gagal mengirim email VendorPayoutMail ke {$vendorEmail}: ".$e->getMessage());
            }
        }

        return response()->json([
            'message' => "Honorarium untuk {$assignment->vendor->business_name} sebesar Rp ".number_format($nominal, 0, ',', '.').' berhasil dicatat LUNAS.',
            'data' => $assignment->fresh(['vendor', 'event']),
        ]);
    }

    private function ensurePayoutCanBeRecorded(EventVendorAssignment $assignment): void
    {
        if ($assignment->payout_status === 'paid') {
            throw ValidationException::withMessages([
                'assignment' => ['Honorarium untuk pekerjaan ini sudah dicairkan.'],
            ]);
        }

        if ($assignment->eo_offer_status !== 'accepted') {
            throw ValidationException::withMessages([
                'assignment' => ['Hanya pekerjaan yang telah diterima (accepted) oleh vendor yang dapat dicairkan honornya.'],
            ]);
        }

        if (in_array($assignment->event->kanban_status, ['cancelled', 'rejected'], true)) {
            throw ValidationException::withMessages([
                'assignment' => ['Tidak dapat mencairkan honor untuk acara yang sudah dibatalkan atau ditolak.'],
            ]);
        }
    }

    /**
     * [VENDOR] Memperbarui informasi rekening bank vendor.
     */
    public function updateVendorBankAccount(Request $request): JsonResponse
    {
        $vendor = $request->user()->vendor;
        if (! $vendor) {
            return response()->json(['message' => 'Profil vendor tidak ditemukan.'], 404);
        }

        $validated = $request->validate([
            'bank_name' => ['required', 'string', 'max:50'],
            'bank_account_number' => ['required', 'string', 'max:50'],
            'bank_account_holder' => ['required', 'string', 'max:100'],
        ], [
            'bank_name.required' => 'Nama bank wajib diisi (misal: BCA, Mandiri, BRI).',
            'bank_account_number.required' => 'Nomor rekening bank wajib diisi.',
            'bank_account_holder.required' => 'Nama pemilik rekening bank wajib diisi.',
        ]);

        $vendor->update($validated);

        return response()->json([
            'message' => 'Informasi rekening bank vendor berhasil diperbarui.',
            'data' => $vendor->fresh(),
        ]);
    }
}
