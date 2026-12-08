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
    // Tahap 1a: Kirim kode OTP ke alamat email lama pengguna
    public function sendOldEmailOtp(Request $request): RedirectResponse
    {
        $user = $request->user();
        $oldEmail = $user->email;

        $recentCount = OtpCode::where('email', $oldEmail)
            ->where('created_at', '>=', now()->subMinutes(15))
            ->count();

        if ($recentCount >= 3) {
            return back()->withErrors([
                'old_code' => 'Terlalu banyak permintaan. Coba lagi dalam 15 menit.',
            ]);
        }

        OtpCode::where('email', $oldEmail)
            ->where('used', false)
            ->update(['used' => true]);

        $code = OtpCode::generateCode();

        OtpCode::create([
            'email' => $oldEmail,
            'code' => $code,
            'expires_at' => now()->addMinutes(10),
        ]);

        Mail::to($oldEmail)->send(new OtpCodeSent($code, $user->name));

        return back()->with('status', 'Kode OTP telah dikirim ke email lama Anda. Periksa inbox.');
    }

    // Tahap 1b: Verifikasi kode OTP dari email lama sebelum membuka panel email baru
    public function verifyOldEmailOtp(Request $request): RedirectResponse
    {
        $request->validate([
            'old_code' => 'required|string|size:6',
        ]);

        $user = $request->user();

        $otp = OtpCode::where('email', $user->email)
            ->where('code', $request->old_code)
            ->where('used', false)
            ->where('expires_at', '>', now())
            ->latest()
            ->first();

        if (! $otp) {
            return back()->withErrors([
                'old_code' => 'Kode OTP tidak valid atau sudah kedaluwarsa.',
            ]);
        }

        $otp->update(['used' => true]);
        $request->session()->put('email_change_verified_until', now()->addMinutes(15)->timestamp);

        return back()->with('status', 'Email lama terverifikasi. Silakan masukkan email baru Anda.');
    }

    // Tahap 2a: Kirim kode OTP ke alamat email baru (wajib sudah verifikasi email lama)
    public function sendOtp(Request $request): RedirectResponse
    {
        if (! $this->hasVerifiedOldEmail($request)) {
            return back()->withErrors([
                'new_email' => 'Silakan verifikasi email lama Anda terlebih dahulu.',
            ]);
        }

        $request->validate([
            'new_email' => [
                'required',
                'string',
                'email',
                'max:255',
                'regex:/^[^@\s]+@gmail\.com$/i',
                Rule::unique('users', 'email')->ignore($request->user()->id),
            ],
        ], [
            'new_email.email' => 'Format email tidak valid.',
            'new_email.regex' => 'Domain email tidak didukung. Hanya email @gmail.com yang didukung.',
            'new_email.unique' => 'Email sudah terdaftar.',
        ]);

        $newEmail = strtolower(trim($request->new_email));

        if (strtolower($newEmail) === strtolower($request->user()->email)) {
            return back()->withErrors([
                'new_email' => 'Email baru tidak boleh sama dengan email saat ini.',
            ]);
        }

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

    // Tahap 2b: Verifikasi OTP email baru lalu simpan email baru pengguna
    public function verifyOtp(Request $request): RedirectResponse
    {
        if (! $this->hasVerifiedOldEmail($request)) {
            return back()->withErrors([
                'code' => 'Sesi verifikasi email lama kedaluwarsa. Silakan ulangi dari awal.',
            ]);
        }

        $request->validate([
            'code' => 'required|string|size:6',
        ]);

        $pendingEmail = $request->session()->get('pending_email');

        if (! $pendingEmail) {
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

        if (! $otp) {
            return back()->withErrors([
                'code' => 'Kode OTP tidak valid atau sudah kedaluwarsa.',
            ]);
        }

        $user = $request->user();
        $user->email = $pendingEmail;
        $user->email_verified_at = now();
        $user->save();

        $otp->update(['used' => true]);
        $request->session()->forget(['pending_email', 'email_change_verified_until']);

        return redirect()->route('profile')->with('status', 'Email berhasil diperbarui dan terverifikasi.');
    }

    private function hasVerifiedOldEmail(Request $request): bool
    {
        return (int) $request->session()->get('email_change_verified_until', 0) > now()->timestamp;
    }
}
