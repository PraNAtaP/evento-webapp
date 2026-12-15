<?php

namespace App\Http\Requests;

use App\Models\Event;
use App\Models\VendorPackage;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreEventVendorRequest extends FormRequest
{
    /**
     * Akses dijaga middleware `role:eo` pada route.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $event = $this->route('event');
        $eventId = $event instanceof Event ? $event->id : $event;

        return [
            'package_id' => [
                'required',
                'integer',
                'exists:vendor_packages,id',
                Rule::unique('event_vendor_assignments', 'package_id')
                    ->where('event_id', $eventId),
            ],
            // Batas decimal(12,2). Harga tidak dapat diedit setelah ditambahkan.
            'price' => ['nullable', 'numeric', 'gt:0', 'max:9999999999.99'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * Memastikan harga tidak bernilai 0 dan penyesuaian minimal sama dengan harga paket vendor.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->has('package_id') || $validator->errors()->has('price')) {
                return;
            }

            $packageId = $this->input('package_id');
            if (! $packageId) {
                return;
            }

            $package = VendorPackage::query()->find($packageId);
            if (! $package) {
                return;
            }

            $rawPrice = $this->input('price');
            $hasCustomPrice = $rawPrice !== null && trim((string) $rawPrice) !== '';
            $effectivePrice = $hasCustomPrice ? (float) $rawPrice : (float) $package->price;

            if ($effectivePrice <= 0) {
                $validator->errors()->add('price', 'Harga vendor harus lebih dari Rp 0.');

                return;
            }

            if ($hasCustomPrice && $effectivePrice < (float) $package->price) {
                $formattedPackagePrice = 'Rp '.number_format((float) $package->price, 0, ',', '.');
                $validator->errors()->add(
                    'price',
                    "Harga yang disesuaikan tidak boleh di bawah harga paket vendor ({$formattedPackagePrice})."
                );
            }
        });
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'package_id.required' => 'Paket wajib dipilih.',
            'package_id.exists' => 'Paket tidak ditemukan.',
            'package_id.unique' => 'Paket ini sudah ada di acara ini.',
            'price.numeric' => 'Harga harus berupa angka.',
            'price.gt' => 'Harga vendor harus lebih dari Rp 0.',
            'price.max' => 'Harga terlalu besar.',
            'notes.max' => 'Catatan maksimal 500 karakter.',
        ];
    }
}
