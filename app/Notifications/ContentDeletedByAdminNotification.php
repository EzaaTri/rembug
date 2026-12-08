<?php

namespace App\Notifications;

use App\Notifications\Channels\SafeBroadcastChannel;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

// Notifikasi in-app dan real-time saat utas/komentar dihapus oleh admin atau superadmin
class ContentDeletedByAdminNotification extends Notification
{
    use Queueable;

    public function __construct(
        public string $contentType,
        public string $threadTitle,
        public ?string $threadSlug,
        public string $deletedBy,
    ) {}

    public function via($notifiable): array
    {
        return ['database', SafeBroadcastChannel::class];
    }

    public function toDatabase($notifiable): array
    {
        $message = $this->contentType === 'komentar'
            ? "Komentar Anda di utas \"{$this->threadTitle}\" telah dihapus oleh administrator."
            : "Utas Anda \"{$this->threadTitle}\" telah dihapus oleh administrator.";

        return [
            'thread_slug' => $this->threadSlug,
            'thread_title' => $this->threadTitle,
            'content_type' => $this->contentType,
            'deleted_by' => $this->deletedBy,
            'message' => $message,
        ];
    }

    public function toBroadcast($notifiable): BroadcastMessage
    {
        return (new BroadcastMessage([
            ...$this->toDatabase($notifiable),
            'created_at' => now()->toIso8601String(),
        ]))->onConnection('sync');
    }
}
