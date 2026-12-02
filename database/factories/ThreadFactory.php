<?php

namespace Database\Factories;

use App\Models\Thread;
use App\Models\Category;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Thread>
 */
class ThreadFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $title = rtrim(fake()->sentence(rand(4, 8)), '.');

        return [
            'user_id' => User::factory(),
            'category_id' => Category::inRandomOrder()->value('id'),
            'title' => $title,
            'slug' => Str::slug($title) . '-' . Str::lower(Str::random(6)),
            'body' => implode("\n\n", fake()->paragraphs(rand(2, 4))),
            'views_count' => rand(0, 500),
            'last_activity_at' => fake()->dateTimeBetween('-30 days', 'now'),
        ];
    }
}
