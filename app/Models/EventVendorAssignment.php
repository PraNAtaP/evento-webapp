<?php

namespace App\Models;

use Database\Factories\EventVendorAssignmentFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Catatan: `locked_price` (harga untuk acara ini) tidak dapat diedit setelah baris dibuat.
 * Untuk mengubahnya, hapus baris lalu tambahkan ulang.
 * `notes` dan `package_price` hanya untuk EO sehingga disembunyikan dari serialisasi JSON
 * ke vendor dan klien.
 */
#[Fillable([
    'event_id',
    'vendor_id',
    'package_id',
    'package_name',
    'package_price',
    'quantity',
    'eo_offer_status',
    'status',
    'client_approval',
    'locked_price',
    'notes',
    'rejection_reason',
    'payout_status',
    'payout_nominal',
    'payout_at',
    'payout_proof_url',
    'payout_receipt_number',
    'payout_note',
    'payout_snapshot',
])]
#[Hidden(['notes', 'package_price', 'payout_snapshot'])]
class EventVendorAssignment extends Model
{
    /** @use HasFactory<EventVendorAssignmentFactory> */
    use HasFactory;

    /**
     * Bootstrap the model and its traits.
     */
    protected static function booted(): void
    {
        static::creating(function (EventVendorAssignment $assignment) {
            $assignment->quantity ??= 1;
            $quantity = max(1, (int) $assignment->quantity);

            $needsPackage = $assignment->package_id
                && ($assignment->locked_price === null
                    || $assignment->package_name === null
                    || $assignment->package_price === null);

            if ($needsPackage) {
                $package = $assignment->package ?? VendorPackage::find($assignment->package_id);
                if ($package) {
                    $assignment->locked_price ??= round((float) $package->price * $quantity, 2);
                    $assignment->package_name ??= $package->package_name;
                    $assignment->package_price ??= $package->price;
                }
            }
        });
    }

    /**
     * Alias atribut status untuk kompatibilitas ke eo_offer_status.
     */
    protected function status(): Attribute
    {
        return Attribute::make(
            get: fn () => $this->eo_offer_status,
            set: fn ($value) => ['eo_offer_status' => $value]
        );
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'locked_price' => 'decimal:2',
            'package_price' => 'decimal:2',
            'payout_nominal' => 'decimal:2',
            'payout_at' => 'datetime',
            'payout_snapshot' => 'array',
        ];
    }

    /**
     * Accessor nomor invoice tagihan vendor.
     */
    public function getVendorInvoiceNumberAttribute(): string
    {
        $ym = $this->created_at ? $this->created_at->format('Ym') : date('Ym');

        return sprintf('INV/VND/%s/%04d', $ym, $this->id);
    }

    /**
     * Accessor nomor voucher pencairan honor ke vendor.
     */
    public function getPayoutReceiptNumberAttribute(?string $value): ?string
    {
        if (! empty($value)) {
            return $value;
        }

        if ($this->payout_status !== 'paid') {
            return null;
        }

        $ym = $this->payout_at ? $this->payout_at->format('Ym') : date('Ym');

        return sprintf('VCH/EVN/%s/%04d', $ym, $this->id);
    }

    /**
     * Mengembalikan basis honorarium vendor (harga asli paket sebelum penyesuaian/markup EO).
     */
    public function getVendorHonorAmount(): float
    {
        $quantity = max(1, (int) ($this->quantity ?? 1));
        $unitPrice = $this->package_price ?? $this->package?->price;

        if ($unitPrice !== null) {
            return round((float) $unitPrice * $quantity, 2);
        }

        return (float) ($this->locked_price ?? 0);
    }

    /**
     * Get the event associated with this assignment.
     *
     * @return BelongsTo<Event, $this>
     */
    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }

    /**
     * Get the vendor assigned.
     *
     * @return BelongsTo<Vendor, $this>
     */
    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }

    /**
     * Get the vendor package assigned.
     *
     * @return BelongsTo<VendorPackage, $this>
     */
    public function package(): BelongsTo
    {
        return $this->belongsTo(VendorPackage::class, 'package_id');
    }

    /**
     * Get progress logs for this assignment.
     *
     * @return HasMany<ProgressLog, $this>
     */
    public function progressLogs(): HasMany
    {
        return $this->hasMany(ProgressLog::class, 'assignment_id');
    }
}
