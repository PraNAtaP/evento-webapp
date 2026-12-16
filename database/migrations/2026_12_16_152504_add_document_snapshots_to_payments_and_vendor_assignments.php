<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table): void {
            $table->json('invoice_snapshot')->nullable();
            $table->json('receipt_snapshot')->nullable();
        });

        Schema::table('event_vendor_assignments', function (Blueprint $table): void {
            $table->json('payout_snapshot')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('event_vendor_assignments', function (Blueprint $table): void {
            $table->dropColumn('payout_snapshot');
        });

        Schema::table('payments', function (Blueprint $table): void {
            $table->dropColumn(['invoice_snapshot', 'receipt_snapshot']);
        });
    }
};
