<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (! Schema::hasColumn('events', 'eo_fee')) {
            Schema::table('events', function (Blueprint $table) {
                $table->decimal('eo_fee', 15, 2)
                    ->default(0)
                    ->after('estimated_budget');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasColumn('events', 'eo_fee')) {
            Schema::table('events', function (Blueprint $table) {
                $table->dropColumn('eo_fee');
            });
        }
    }
};
