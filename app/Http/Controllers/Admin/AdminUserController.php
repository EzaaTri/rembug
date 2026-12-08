<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Mail\AccountDeletedByAdmin;
use App\Models\AdminActivityLog;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AdminUserController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $role = (string) $request->query('role', '');
        $status = (string) $request->query('status', '');

        $users = User::query()
            ->withCount(['threads', 'comments'])
            ->when($search !== '', function ($query) use ($search) {
                $needle = '%'.mb_strtolower($search).'%';
                $query->where(function ($q) use ($needle) {
                    $q->whereRaw('LOWER(name) LIKE ?', [$needle])
                        ->orWhereRaw('LOWER(username) LIKE ?', [$needle])
                        ->orWhereRaw('LOWER(email) LIKE ?', [$needle]);
                });
            })
            ->when(in_array($role, [User::ROLE_USER, User::ROLE_ADMIN, User::ROLE_SUPERADMIN], true), function ($query) use ($role) {
                $query->where('role', $role);
            })
            ->when($status === 'banned', function ($query) {
                $query->whereNotNull('banned_at');
            })
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('admin/users', [
            'users' => $users,
            'filters' => [
                'search' => $search,
                'role' => $role,
                'status' => $status,
            ],
        ]);
    }

    public function toggleBan(Request $request, User $user): RedirectResponse
    {
        $actor = $request->user();

        if ($actor->id === $user->id) {
            return back()->withErrors([
                'user' => 'Anda tidak dapat membekukan akun sendiri.',
            ]);
        }

        if ($user->isSuperAdmin()) {
            return back()->withErrors([
                'user' => 'Akun superadmin tidak dapat dibekukan.',
            ]);
        }

        if ($user->isAdmin() && ! $actor->isSuperAdmin()) {
            return back()->withErrors([
                'user' => 'Hanya superadmin yang dapat membekukan akun admin.',
            ]);
        }

        if ($user->isBanned()) {
            $user->update([
                'banned_at' => null,
                'ban_reason' => null,
            ]);

            AdminActivityLog::record(
                $actor,
                'user.unban',
                "Mencabut pembekuan akun {$user->name} (@{$user->username}).",
                'User',
                (string) $user->id,
            );

            return back()->with('status', "Pembekuan akun {$user->name} berhasil dicabut.");
        }

        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $reason = isset($validated['reason']) ? trim($validated['reason']) : null;

        $user->update([
            'banned_at' => now(),
            'ban_reason' => $reason !== '' ? $reason : null,
        ]);

        AdminActivityLog::record(
            $actor,
            'user.ban',
            "Membekukan akun {$user->name} (@{$user->username})".($reason ? " — Alasan: {$reason}" : '.'),
            'User',
            (string) $user->id,
        );

        return back()->with('status', "Akun {$user->name} berhasil dibekukan.");
    }

    public function updateRole(Request $request, User $user): RedirectResponse
    {
        if ($request->user()->id === $user->id) {
            return back()->withErrors([
                'role' => 'Anda tidak dapat mengubah role akun sendiri.',
            ]);
        }

        if ($user->isSuperAdmin()) {
            return back()->withErrors([
                'role' => 'Role superadmin lain tidak dapat diubah.',
            ]);
        }

        $validated = $request->validate([
            'role' => ['required', Rule::in([User::ROLE_USER, User::ROLE_ADMIN])],
        ]);

        $user->update(['role' => $validated['role']]);

        AdminActivityLog::record(
            $request->user(),
            'user.update_role',
            "Mengubah role {$user->name} (@{$user->username}) menjadi {$validated['role']}.",
            'User',
            (string) $user->id,
        );

        return back()->with('status', "Role {$user->name} diubah menjadi {$validated['role']}.");
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        if ($request->user()->id === $user->id) {
            return back()->withErrors([
                'user' => 'Anda tidak dapat menghapus akun sendiri dari panel admin.',
            ]);
        }

        if ($user->isSuperAdmin()) {
            return back()->withErrors([
                'user' => 'Akun superadmin tidak dapat dihapus.',
            ]);
        }

        $name = $user->name;
        $username = $user->username;
        $email = $user->email;
        $id = (string) $user->id;
        $actor = $request->user();
        $user->delete();

        // Kirim email pemberitahuan ke alamat email akun yang dihapus
        if ($email) {
            try {
                Mail::to($email)->send(new AccountDeletedByAdmin($name, $username, $actor->name));
            } catch (\Throwable $e) {
                Log::warning('Gagal mengirim email penghapusan akun: '.$e->getMessage());
            }
        }

        AdminActivityLog::record(
            $actor,
            'user.delete',
            "Menghapus akun pengguna {$name} (@{$username}).",
            'User',
            $id,
        );

        return back()->with('status', 'Akun pengguna berhasil dihapus dan email pemberitahuan telah dikirim.');
    }
}
