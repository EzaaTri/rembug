<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\OtpCode;
use App\Models\User;
use App\Mail\OtpCodeSent;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules;

class OtpVerificationController extends Controller
{
    public function create(Request $request): \Inertia\Response
    {
        $email = $request->session()->get('otp_email');

        if (!$email) {
            return redirect()->route('register');
        }

        return \Inertia\Inertia::render('auth/verify-otp', [
            'email' => $email,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'email' => 'required|email|exists:users,email',
            'code' => 'required|string|size:6',
        ]);

        $otp = OtpCode::where('email', $request->email)
            ->where('code', $request->code)
            ->where('used', false)
            ->where('expires_at', '>', now())
            ->latest()
            ->first();

        if (!$otp) {
            return back()->withErrors([
                'code' => 'Kode OTP tidak valid atau sudah kedaluwarsa.',
            ])->withInput();
        }

        $user = User::where('email', $request->email)->first();

        if (!$user->email_verified_at) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        $otp->update(['used' => true]);

        Auth::login($user);

        $request->session()->forget('otp_email');

        return redirect()->route('home')->with('status', 'Email berhasil diverifikasi. Selamat datang!');
    }

    public function resend(Request $request): RedirectResponse
    {
        $request->validate([
            'email' => 'required|email|exists:users,email',
        ]);

        $user = User::where('email', $request->email)->first();

        if ($user->email_verified_at) {
            return back()->with('status', 'Email sudah terverifikasi.');
        }

        // Batasi resend maksimal 3x per 15 menit
        $recentCount = OtpCode::where('email', $request->email)
            ->where('created_at', '>=', now()->subMinutes(15))
            ->count();

        if ($recentCount >= 3) {
            return back()->withErrors([
                'email' => 'Terlalu banyak permintaan. Coba lagi dalam 15 menit.',
            ]);
        }

        // Tandai kode lama sebagai used
        OtpCode::where('email', $request->email)
            ->where('used', false)
            ->update(['used' => true]);

        $code = Str::random(6);
        // Pastikan kode hanya angka
        $code = substr(str_shuffle('0123456789'), 0, 6);

        OtpCode::create([
            'email' => $request->email,
            'code' => $code,
            'expires_at' => now()->addMinutes(10),
        ]);

        Mail::to($request->email)->send(new OtpCodeSent($code, $user->name));

        return back()->with('status', 'Kode OTP baru telah dikirim ke email Anda.');
    }
}
