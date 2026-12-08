<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

// Email pemberitahuan saat akun pengguna dihapus oleh admin/superadmin (dikirim lewat queue)
class AccountDeletedByAdmin extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $name,
        public string $username,
        public string $deletedBy,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Pemberitahuan Penghapusan Akun Rembug',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.account-deleted-by-admin',
            text: 'emails.account-deleted-by-admin-text',
            with: [
                'name' => $this->name,
                'username' => $this->username,
                'deletedBy' => $this->deletedBy,
            ],
        );
    }
}
