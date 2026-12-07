<?php

namespace Database\Seeders;

use App\Models\Tag;
use App\Models\Thread;
use App\Models\User;
use Illuminate\Database\Seeder;

class ThreadSeeder extends Seeder
{
    public function run(): void
    {
        // Hindari duplikasi jika data contoh sudah pernah di-seed
        if (Thread::count() > 0) {
            return;
        }

        $users = User::factory(10)->create();
        $tags = Tag::all();

        Thread::factory(40)->recycle($users)->create()->each(function ($thread) use ($tags) {
            if ($tags->isNotEmpty()) {
                $thread->tags()->attach(
                    $tags->random(rand(1, 3))->pluck('id')->toArray()
                );
            }
        });
    }
}
