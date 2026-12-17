<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('event_categories', function (Blueprint $table) {
            $table->boolean('is_archived')->default(false);
        });

        $archived = DB::table('event_categories')
            ->whereIn('slug', ['corporate', 'concert', 'exhibition', 'engagement'])
            ->update(['is_archived' => true]);

        if ($archived > 0) {
            foreach ([
                ['workshop', 'Workshop', 14, 'Pelatihan dan kelas praktik.'],
                ['expo', 'Expo', 30, 'Pameran industri kreatif dan produk.'],
            ] as [$slug, $name, $minimumDays, $description]) {
                DB::table('event_categories')->insertOrIgnore([
                    'slug' => $slug,
                    'name' => $name,
                    'min_booking_days' => $minimumDays,
                    'description' => $description,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('event_categories', function (Blueprint $table) {
            $table->dropColumn('is_archived');
        });
    }
};
