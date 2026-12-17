<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Menangani proses login pengguna.
     */
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $validated['email'])->first();

        // Memeriksa apakah akun Client sudah dihapus.
        $clientDeleted = $user
            && $user->role === 'client'
            && $user->deleted_at !== null;

        if (
            ! $user
            || $clientDeleted
            || ! Hash::check($validated['password'], $user->password)
        ) {
            throw ValidationException::withMessages([
                'email' => ['Email atau password yang Anda masukkan salah.'],
            ]);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        $vendorData = null;

        if ($user->vendor) {
            $vendorData = [
                'id' => $user->vendor->id,
                'business_name' => $user->vendor->business_name,
                'category' => $user->vendor->category,
                'contact_number' => $user->vendor->contact_number,
                'address' => $user->vendor->address,
                'status' => $user->vendor->status,
                'is_active' => $user->vendor->is_active,
                'rejection_reason' => $user->vendor->rejection_reason,
                'bank_name' => $user->vendor->bank_name,
                'bank_account_number' => $user->vendor->bank_account_number,
                'bank_account_holder' => $user->vendor->bank_account_holder,
            ];
        }

        return response()->json([
            'message' => 'Login berhasil.',
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'email_verified_at' => $user->email_verified_at,
                'is_email_verified' => $user->hasVerifiedEmail(),
                'vendor' => $vendorData,
            ],
        ]);
    }

    /**
     * Mendapatkan data pengguna yang sedang login.
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        $vendorData = null;

        if ($user->vendor) {
            $vendorData = [
                'id' => $user->vendor->id,
                'business_name' => $user->vendor->business_name,
                'category' => $user->vendor->category,
                'contact_number' => $user->vendor->contact_number,
                'address' => $user->vendor->address,
                'status' => $user->vendor->status,
                'is_active' => $user->vendor->is_active,
                'rejection_reason' => $user->vendor->rejection_reason,
                'bank_name' => $user->vendor->bank_name,
                'bank_account_number' => $user->vendor->bank_account_number,
                'bank_account_holder' => $user->vendor->bank_account_holder,
            ];
        }

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'email_verified_at' => $user->email_verified_at,
                'is_email_verified' => $user->hasVerifiedEmail(),
                'vendor' => $vendorData,
            ],
        ]);
    }

    /**
     * Menangani proses logout pengguna.
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logout berhasil.',
        ]);
    }
}
