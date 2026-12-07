<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Mail\OtpCodeSent;
use App\Models\OtpCode;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;

class EmailUpdateController extends Controller
{
    // Kirim kode OTP ke alamat email baru
    public function sendOtp(Request $request): RedirectResponse
    {
        $request->validate([
            'new_email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($request->user()->id)],
        ]);

        $newEmail = $request->new_email;

        // Batasi pengiriman OTP maksimal 3 kali per 15 menit
        $recentCount = OtpCode::where('email', $newEmail)
            ->where('created_at', '>=', now()->subMinutes(15))
            ->count();

        if ($recentCount >= 3) {
            return back()->withErrors([
                'new_email' => 'Terlalu banyak permintaan. Coba lagi dalam 15 menit.',
            ]);
        }

        // Tandai kode OTP lama sebagai sudah terpakai
        OtpCode::where('email', $newEmail)
            ->where('used', false)
            ->update(['used' => true]);

        $code = OtpCode::generateCode();

        OtpCode::create([
            'email' => $newEmail,
            'code' => $code,
            'expires_at' => now()->addMinutes(10),
        ]);

        Mail::to($newEmail)->send(new OtpCodeSent($code, $request->user()->name));

        $request->session()->put('pending_email', $newEmail);

        return back()->with('status', 'Kode OTP telah dikirim ke email baru Anda. Periksa inbox.');
    }

    // Verifikasi OTP lalu simpan email baru pengguna
    public function verifyOtp(Request $request): RedirectResponse
    {
        $request->validate([
            'code' => 'required|string|size:6',
        ]);

        $pendingEmail = $request->session()->get('pending_email');

        if (!$pendingEmail) {
            return back()->withErrors([
                'code' => 'Sesi kedaluwarsa. Kirim ulang kode OTP.',
            ]);
        }

        $otp = OtpCode::where('email', $pendingEmail)
            ->where('code', $request->code)
            ->where('used', false)
            ->where('expires_at', '>', now())
            ->latest()
            ->first();

        if (!$otp) {
            return back()->withErrors([
                'code' => 'Kode OTP tidak valid atau sudah kedaluwarsa.',
            ]);
        }

        $user = $request->user();
        $user->email = $pendingEmail;
        $user->email_verified_at = now();
        $user->save();

        $otp->update(['used' => true]);
        $request->session()->forget('pending_email');

        return redirect()->route('profile')->with('status', 'Email berhasil diperbarui dan terverifikasi.');
    }
}
