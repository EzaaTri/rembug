<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Thread;
use App\Models\User;

class ThreadSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $users = User::factory(10)->create();
        $tags = \App\Models\Tag::all();

        Thread::factory(40)->recycle($users)->create()->each(function ($thread) use ($tags) {
            if ($tags->isNotEmpty()) {
                $thread->tags()->attach(
                    $tags->random(rand(1, 3))->pluck('id')->toArray()
                );
            }
        });
    }
}
