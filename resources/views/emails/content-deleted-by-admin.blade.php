<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Pemberitahuan Penghapusan {{ $contentType === 'komentar' ? 'Komentar' : 'Utas' }} di Rembug</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #ffffff; color: #18181b; line-height: 1.6; -webkit-font-smoothing: antialiased;">
    <div style="display: none; max-height: 0; overflow: hidden; mso-hide: all;">
        {{ $contentType === 'komentar' ? 'Komentar' : 'Utas' }} Anda di Rembug telah dihapus oleh administrator.
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #ffffff; padding: 32px 20px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 520px; text-align: left;">
                    <tr>
                        <td style="padding: 0 0 20px 0; border-bottom: 1px solid #e4e4e7;">
                            <span style="font-size: 16px; font-weight: 600; color: #18181b; letter-spacing: -0.02em;">Rembug</span>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 28px 0 24px 0;">
                            <p style="margin: 0 0 16px 0; font-size: 15px; color: #18181b;">
                                Halo {{ $recipientName }},
                            </p>

                            @if ($contentType === 'komentar')
                                <p style="margin: 0 0 16px 0; font-size: 14px; color: #3f3f46;">
                                    Kami menginformasikan bahwa komentar Anda pada utas <strong>"{{ $threadTitle }}"</strong> telah dihapus oleh administrator ({{ $deletedBy }}).
                                </p>
                                @if ($commentExcerpt)
                                    <div style="margin: 0 0 16px 0; padding: 12px 14px; background-color: #f4f4f5; border-left: 3px solid #a1a1aa; border-radius: 6px; font-size: 13px; color: #52525b;">
                                        "{{ $commentExcerpt }}"
                                    </div>
                                @endif
                            @else
                                <p style="margin: 0 0 16px 0; font-size: 14px; color: #3f3f46;">
                                    Kami menginformasikan bahwa utas Anda yang berjudul <strong>"{{ $threadTitle }}"</strong> telah dihapus oleh administrator ({{ $deletedBy }}).
                                </p>
                            @endif

                            <p style="margin: 0; font-size: 13px; color: #71717a;">
                                Mohon pastikan konten yang Anda bagikan tetap mengikuti pedoman komunitas Rembug. Jika Anda merasa penghapusan ini adalah sebuah kekeliruan, silakan hubungi tim pengelola Rembug.
                            </p>
                        </td>
                    </tr>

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
