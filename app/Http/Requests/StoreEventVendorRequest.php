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
            'quantity' => ['nullable', 'integer', 'min:1', 'max:100'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * Memastikan harga paket vendor yang dipilih lebih dari Rp 0.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->has('package_id')) {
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

            if ((float) $package->price <= 0) {
                $validator->errors()->add('package_id', 'Harga paket vendor harus lebih dari Rp 0.');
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
            'quantity.integer' => 'Jumlah paket harus berupa bilangan bulat.',
            'quantity.min' => 'Jumlah paket minimal 1.',
            'quantity.max' => 'Jumlah paket maksimal 100.',
            'notes.max' => 'Catatan maksimal 500 karakter.',
        ];
    }
}
