<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\EventVendorAssignment;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EventOperationsController extends Controller
{
    public function vendorHistory(Request $request): JsonResponse
    {
        $vendor = $request->user()->vendor;
        abort_unless($vendor, 404, 'Profil vendor tidak ditemukan.');

        $assignments = EventVendorAssignment::query()->where('vendor_id', $vendor->id);
        $paid = (clone $assignments)->where('payout_status', 'paid');

        return response()->json([
            'history' => $assignments
                ->where(fn ($query) => $query->where('payout_status', 'paid')
                    ->orWhereHas('event', fn ($event) => $event->whereIn('kanban_status', ['completed', 'done', 'cancelled', 'rejected'])))
                ->select(['id', 'event_id', 'package_id', 'package_name', 'eo_offer_status', 'locked_price', 'payout_status', 'payout_nominal', 'payout_at', 'payout_receipt_number'])
                ->with(['event:id,event_name,event_date,kanban_status', 'package:id,package_name'])
                ->latest('id')->paginate(15),
            'summary' => [
                'paid_count' => $paid->count(),
                'paid_total' => $paid->sum('payout_nominal'),
            ],
        ]);
    }

    public function eventHistory(): JsonResponse
    {
        return response()->json(Event::query()
            ->whereIn('kanban_status', ['completed', 'done', 'cancelled', 'rejected'])
            ->select(['id', 'client_id', 'event_name', 'event_date', 'kanban_status', 'agreed_price'])
            ->with([
                'client:id,name',
                'vendorAssignments:id,event_id,vendor_id,package_name,eo_offer_status,payout_status,payout_nominal,payout_at,payout_receipt_number',
                'vendorAssignments.vendor:id,business_name',
                'payments:id,event_id,payment_type,status,nominal,verified_at',
            ])
            ->orderByDesc('event_date')->orderByDesc('id')->paginate(15));
    }

    public function cashSummary(): JsonResponse
    {
        $income = Payment::query()->where('status', 'paid');
        $expense = EventVendorAssignment::query()->where('payout_status', 'paid');
        $incomeTotal = $income->sum('nominal');
        $expenseTotal = $expense->sum('payout_nominal');

        return response()->json([
            'summary' => [
                'income' => $incomeTotal,
                'expense' => $expenseTotal,
                'net' => round((float) $incomeTotal - (float) $expenseTotal, 2),
            ],
            'income' => $income->select(['id', 'event_id', 'payment_type', 'nominal', 'verified_at'])
                ->with('event:id,event_name')->latest('id')->paginate(15, pageName: 'income_page'),
            'expense' => $expense->select(['id', 'event_id', 'vendor_id', 'payout_nominal', 'payout_at', 'payout_receipt_number'])
                ->with(['event:id,event_name', 'vendor:id,business_name'])->latest('id')->paginate(15, pageName: 'expense_page'),
        ]);
    }
}
