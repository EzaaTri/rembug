<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Akun demo Superadmin
        User::updateOrCreate(
            ['email' => 'admin@rembug.test'],
            [
                'name' => 'Admin Rembug',
                'username' => 'admin_rembug',
                'password' => Hash::make('password'),
                'role' => User::ROLE_SUPERADMIN,
                'email_verified_at' => now(),
            ]
        );

        // Akun demo pengguna biasa
        User::updateOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test User',
                'username' => 'test_user',
                'password' => Hash::make('password'),
                'role' => User::ROLE_USER,
                'email_verified_at' => now(),
            ]
        );

        $this->call([
            TagSeeder::class,
            ThreadSeeder::class,
            CommentSeeder::class,
        ]);
    }
}
