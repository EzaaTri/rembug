<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Atur Ulang Kata Sandi - Rembug</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #ffffff; color: #18181b; line-height: 1.6; -webkit-font-smoothing: antialiased;">
    <div style="display: none; max-height: 0; overflow: hidden; mso-hide: all;">
        Anda menerima email ini karena kami menerima permintaan atur ulang kata sandi untuk akun Anda.
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #ffffff; padding: 32px 20px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 520px; text-align: left;">
                    <!-- Header -->
                    <tr>
                        <td style="padding: 0 0 20px 0; border-bottom: 1px solid #e4e4e7;">
                            <span style="font-size: 16px; font-weight: 600; color: #18181b; letter-spacing: -0.02em;">Rembug</span>
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td style="padding: 28px 0 24px 0;">
                            <p style="margin: 0 0 16px 0; font-size: 15px; color: #18181b;">
                                Halo {{ $name }},
                            </p>
                            <p style="margin: 0 0 20px 0; font-size: 14px; color: #3f3f46;">
                                Anda menerima email ini karena kami menerima permintaan atur ulang kata sandi untuk akun Anda. Klik tombol di bawah ini untuk membuat kata sandi baru:
                            </p>

                            <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 0 0 24px 0;">
                                <tr>
                                    <td style="background-color: #18181b; border-radius: 6px; padding: 10px 20px;">
                                        <a href="{{ $url }}" target="_blank" style="font-size: 14px; font-weight: 500; color: #ffffff; text-decoration: none; display: inline-block;">Atur Ulang Kata Sandi</a>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin: 0 0 12px 0; font-size: 13px; color: #52525b;">
                                Tautan atur ulang kata sandi ini akan kedaluwarsa dalam {{ $expireMinutes ?? 60 }} menit.
                            </p>
                            <p style="margin: 0 0 16px 0; font-size: 13px; color: #52525b; word-break: break-all;">
                                Jika tombol di atas tidak berfungsi, salin dan tempel tautan berikut ke browser Anda:<br>
                                <a href="{{ $url }}" style="color: #2563eb; text-decoration: underline;">{{ $url }}</a>
                            </p>
                            <p style="margin: 0; font-size: 13px; color: #71717a;">
                                Jika Anda tidak meminta atur ulang kata sandi, abaikan email ini dan kata sandi Anda akan tetap aman.
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="padding: 20px 0 0 0; border-top: 1px solid #e4e4e7;">
                            <p style="margin: 0 0 4px 0; font-size: 13px; color: #3f3f46;">
                                Salam, Tim Rembug
                            </p>
                            <p style="margin: 0; font-size: 12px; color: #a1a1aa;">
                                Email ini dikirim otomatis, mohon tidak membalas email ini.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
