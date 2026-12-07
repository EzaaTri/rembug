<?php

namespace App\Notifications;

use App\Notifications\Channels\SafeBroadcastChannel;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\BroadcastMessage;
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
        return ['database', SafeBroadcastChannel::class];
    }

    public function toDatabase($notifiable): array
    {
        return [
            'thread_slug' => $this->threadSlug,
            'thread_title' => $this->threadTitle,
            'bookmarker_name' => $this->bookmarkerName,
            'message' => "{$this->bookmarkerName} menandai utas Anda \"{$this->threadTitle}\".",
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