<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use App\Models\Category;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CategorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $categories = [
            ['Umum', 'Obrolan santai dan topik bebas'],
            ['Teknologi', 'Diskusi gadget, software, dan programming'],
            ['Tanya Jawab', 'Punya pertanyaan? Tanyakan di sini'],
            ['Hobi', 'Game, olahraga, musik, dan kegiatan lainnya'],
            ['Karier', 'Tips kerja, belajar, dan pengembangan diri'],
            ['Pengumuman', 'Informasi resmi dari tim Rembug'],
        ];

        foreach ($categories as $i => [$name, $description]) {
            Category::updateOrCreate(
                ['slug' => Str::slug($name)],
                [
                    'name' => $name,
                    'description' => $description,
                    'sort_order' => $i,
                ]
            );
        }
    }
}
