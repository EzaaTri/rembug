<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;

class CommentPostedNotification extends Notification
{
    use Queueable;

    public $threadSlug;
    public $threadTitle;
    public $commenterName;

    public function __construct(string $threadSlug, string $threadTitle, string $commenterName)
    {
        $this->threadSlug = $threadSlug;
        $this->threadTitle = $threadTitle;
        $this->commenterName = $commenterName;
    }

    public function via($notifiable): array
    {
        return ['database'];
    }

    public function toDatabase($notifiable): array
    {
        return [
            'thread_slug' => $this->threadSlug,
            'thread_title' => $this->threadTitle,
            'commenter_name' => $this->commenterName,
            'message' => "{$this->commenterName} menulis komentar baru di \"{$this->threadTitle}\".",
        ];
    }
}