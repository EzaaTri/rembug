<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Mail\OtpCodeSent;
use App\Models\OtpCode;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;

class AccountDeleteController extends Controller
{
    // Kirim kode OTP ke email pengguna untuk konfirmasi hapus akun
    public function sendOtp(Request $request): RedirectResponse
    {
        $user = $request->user();
        $email = $user->email;

        // Batasi pengiriman OTP maksimal 3 kali per 15 menit
        $recentCount = OtpCode::where('email', $email)
            ->where('created_at', '>=', now()->subMinutes(15))
            ->count();

        if ($recentCount >= 3) {
            return back()->withErrors([
                'otp' => 'Terlalu banyak permintaan. Coba lagi dalam 15 menit.',
            ]);
        }

        // Tandai kode OTP lama sebagai sudah terpakai
        OtpCode::where('email', $email)
            ->where('used', false)
            ->update(['used' => true]);

        $code = OtpCode::generateCode();

        OtpCode::create([
            'email' => $email,
            'code' => $code,
            'expires_at' => now()->addMinutes(10),
        ]);

        Mail::to($email)->send(new OtpCodeSent($code, $user->name));

        $request->session()->put('delete_account_pending', true);

        return back();
    }

    // Verifikasi OTP lalu hapus akun secara permanen
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'code' => 'required|string|size:6',
        ]);

        $user = $request->user();
        $email = $user->email;

        $otp = OtpCode::where('email', $email)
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

        $otp->update(['used' => true]);

        Auth::logout();
        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/')->with('status', 'Akun Anda telah dihapus.');
    }
}
