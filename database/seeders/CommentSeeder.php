<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Comment;
use App\Models\Thread;
use App\Models\User;

class CommentSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
     public function run(): void
    {
        if (Comment::count() > 0) {
            return;
        }

        $users = User::all();

        Thread::all()->each(function (Thread $thread) use ($users) {
            // Komentar utama
            $comments = Comment::factory(rand(0, 6))
                ->recycle($users)
                ->create(['thread_id' => $thread->id]);

            foreach ($comments as $comment) {
                if (rand(0, 1)) {
                    Comment::factory(rand(1, 3))
                        ->recycle($users)
                        ->create([
                            'thread_id' => $thread->id,
                            'parent_id' => $comment->id,
                        ]);
                }
            }

            $thread->update([
                'comments_count' => $thread->comments()->count(),
            ]);
        });
    }
}
