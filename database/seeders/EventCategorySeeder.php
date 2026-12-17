<?php

namespace Database\Seeders;

use App\Models\EventCategory;
use Illuminate\Database\Seeder;

class EventCategorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $categories = [
            [
                'name' => 'Wedding',
                'slug' => 'wedding',
                'min_booking_days' => 60,
                'description' => 'Pernikahan indah adat nusantara, internasional, maupun intimate modern.',
                'is_active' => true,
            ],
            [
                'name' => 'Seminar',
                'slug' => 'seminar',
                'min_booking_days' => 30,
                'description' => 'Seminar nasional, simposium bisnis, dan konferensi profesional.',
                'is_active' => true,
            ],
            [
                'name' => 'Birthday',
                'slug' => 'birthday',
                'min_booking_days' => 14,
                'description' => 'Perayaan ulang tahun pribadi, sweet seventeen, anak, dan pesta keluarga.',
                'is_active' => true,
            ],
            [
                'name' => 'Workshop',
                'slug' => 'workshop',
                'min_booking_days' => 14,
                'description' => 'Pelatihan dan kelas praktik.',
                'is_active' => true,
            ],
            [
                'name' => 'Expo',
                'slug' => 'expo',
                'min_booking_days' => 30,
                'description' => 'Pameran industri kreatif, bazar kuliner, expo properti, dan pameran multiproduk.',
                'is_active' => true,
            ],
        ];

        foreach ($categories as $category) {
            EventCategory::updateOrCreate(
                ['slug' => $category['slug']],
                $category
            );
        }
    }
}
