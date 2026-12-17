<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureApprovedVendor
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user?->role === 'vendor') {
            $vendor = $user->vendor;
            abort_if($vendor && (! $vendor->isApproved() || ! $vendor->is_active), 403, 'Akses vendor menunggu persetujuan EO.');
        }

        return $next($request);
    }
}
