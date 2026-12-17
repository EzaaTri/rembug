<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\OtpCode;
use App\Models\User;
use App\Mail\OtpCodeSent;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules;
use Inertia\Inertia;
use Inertia\Response;

class RegisteredUserController extends Controller
{
    /**
     * Show the registration page.
     */
    public function create(): Response
    {
        return Inertia::render('auth/register');
    }

    /**
     * Handle an incoming registration request.
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function store(Request $request): RedirectResponse
    {
        $normalizedEmail = strtolower(trim((string) $request->input('email', '')));
        $existingUser = $normalizedEmail !== ''
            ? User::where('email', $normalizedEmail)->first()
            : null;
        $ignoreUserId = ($existingUser && $existingUser->email_verified_at === null)
            ? $existingUser->id
            : null;

        $request->validate([
            'name' => 'required|string|max:255',
            'username' => [
                'nullable',
                'string',
                'regex:/^[a-z0-9_-]{3,30}$/',
                Rule::unique('users', 'username')->ignore($ignoreUserId),
            ],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'regex:/^[^@\s]+@gmail\.com$/i'],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
        ], [
            'name.required' => 'Nama lengkap wajib diisi.',
            'name.max' => 'Nama lengkap maksimal 255 karakter.',
            'username.regex' => 'Username harus 3–30 karakter: huruf kecil, angka, underscore (_) atau strip (-).',
            'username.unique' => 'Username sudah dipakai.',
            'email.required' => 'Email wajib diisi.',
            'email.lowercase' => 'Email harus menggunakan huruf kecil.',
            'email.email' => 'Format email tidak valid.',
            'email.max' => 'Email maksimal 255 karakter.',
            'email.regex' => 'Domain email tidak didukung. Hanya email @gmail.com yang didukung.',
            'password.required' => 'Kata sandi wajib diisi.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
            'password.min' => 'Kata sandi minimal :min karakter.',
            'password.letters' => 'Kata sandi harus mengandung minimal satu huruf.',
            'password.numbers' => 'Kata sandi harus mengandung minimal satu angka.',
        ]);

        $existingUser = User::where('email', $request->email)->first();

        if ($existingUser) {
            if ($existingUser->email_verified_at !== null) {
                return back()->withErrors([
                    'email' => 'Email sudah terdaftar.',
                ])->withInput();
            }

            // User belum terverifikasi — perbarui data dan kirim ulang OTP
            $existingUser->update([
                'name' => $request->name,
                'username' => filled($request->username)
                    ? $request->username
                    : ($existingUser->username ?: User::generateUsername((string) $request->name)),
                'password' => Hash::make($request->password),
            ]);

            $user = $existingUser;
        } else {
            $user = User::create([
                'name' => $request->name,
                'username' => $request->username,
                'email' => $request->email,
                'password' => Hash::make($request->password),
            ]);
        }

        OtpCode::where('email', $request->email)
            ->where('used', false)
            ->update(['used' => true]);

        $code = OtpCode::generateCode();

        OtpCode::create([
            'email' => $request->email,
            'code' => $code,
            'expires_at' => now()->addMinutes(10),
        ]);

        Mail::to($request->email)->send(new OtpCodeSent($code, $user->name));

        $request->session()->put('otp_email', $request->email);

        return redirect()->route('register.verify-otp');
    }
}
