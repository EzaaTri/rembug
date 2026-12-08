<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

// Email pemberitahuan saat utas atau komentar pengguna dihapus oleh admin/superadmin (dikirim lewat queue)
class ContentDeletedByAdmin extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $recipientName,
        public string $contentType,
        public string $threadTitle,
        public string $deletedBy,
        public ?string $commentExcerpt = null,
    ) {}

    public function envelope(): Envelope
    {
        $label = $this->contentType === 'komentar' ? 'Komentar' : 'Utas';

        return new Envelope(
            subject: "Pemberitahuan Penghapusan {$label} di Rembug",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.content-deleted-by-admin',
            text: 'emails.content-deleted-by-admin-text',
            with: [
                'recipientName' => $this->recipientName,
                'contentType' => $this->contentType,
                'threadTitle' => $this->threadTitle,
                'deletedBy' => $this->deletedBy,
                'commentExcerpt' => $this->commentExcerpt,
            ],
        );
    }
}
