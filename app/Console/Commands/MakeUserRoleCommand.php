<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

class MakeUserRoleCommand extends Command
{
    protected $signature = 'user:role {email : Email pengguna} {role : Role baru (user, admin, superadmin)}';

    protected $description = 'Ubah role pengguna (user, admin, superadmin)';

    public function handle(): int
    {
        $email = $this->argument('email');
        $role = $this->argument('role');

        if (! in_array($role, [User::ROLE_USER, User::ROLE_ADMIN, User::ROLE_SUPERADMIN], true)) {
            $this->error("Role tidak valid. Gunakan: user, admin, atau superadmin.");

            return self::FAILURE;
        }

        $user = User::where('email', $email)->first();

        if (! $user) {
            $this->error("Pengguna dengan email {$email} tidak ditemukan.");

            return self::FAILURE;
        }

        $user->update(['role' => $role]);
        $this->info("Role {$user->name} ({$user->email}) berhasil diubah menjadi {$role}.");

        return self::SUCCESS;
    }
}
