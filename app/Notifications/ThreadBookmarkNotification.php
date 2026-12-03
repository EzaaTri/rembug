<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;

class ThreadBookmarkNotification extends Notification
{
    use Queueable;

    public $threadSlug;
    public $threadTitle;
    public $bookmarkerName;

    public function __construct(string $threadSlug, string $threadTitle, string $bookmarkerName)
    {
        $this->threadSlug = $threadSlug;
        $this->threadTitle = $threadTitle;
        $this->bookmarkerName = $bookmarkerName;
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
            'bookmarker_name' => $this->bookmarkerName,
            'message' => "{$this->bookmarkerName} menandai thread Anda \"{$this->threadTitle}\".",
        ];
    }
}