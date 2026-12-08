<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Services\ImageOptimizer;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
            'pendingEmail' => $request->session()->get('pending_email'),
            'oldEmailVerified' => (int) $request->session()->get('email_change_verified_until', 0) > now()->timestamp,
        ]);
    }

    /**
     * Update the user's profile settings.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        $validated = $request->validated();

        if ($request->hasFile('avatar')) {
            if ($user->avatar && str_starts_with($user->avatar, '/storage/')) {
                Storage::disk('public')->delete(substr($user->avatar, strlen('/storage/')));
            }

            $path = ImageOptimizer::store($request->file('avatar'), 'avatars', 400, 82);
            $validated['avatar'] = '/storage/'.ltrim($path, '/');
        } else {
            unset($validated['avatar']);
        }

        if ($request->hasFile('banner')) {
            if ($user->banner && str_starts_with($user->banner, '/storage/')) {
                Storage::disk('public')->delete(substr($user->banner, strlen('/storage/')));
            }

            $path = ImageOptimizer::store($request->file('banner'), 'banners', 1600, 82);
            $validated['banner'] = '/storage/'.ltrim($path, '/');
        } elseif ($request->boolean('remove_banner')) {
            if ($user->banner && str_starts_with($user->banner, '/storage/')) {
                Storage::disk('public')->delete(substr($user->banner, strlen('/storage/')));
            }

            $validated['banner'] = null;
        } else {
            unset($validated['banner']);
        }

        unset($validated['remove_banner']);

        $user->fill($validated);
        $user->save();

        return to_route('profile');
    }
}
