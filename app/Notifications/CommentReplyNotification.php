<?php

namespace App\Notifications;

use App\Notifications\Channels\SafeBroadcastChannel;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

class CommentReplyNotification extends Notification
{
    use Queueable;

    public $threadSlug;
    public $threadTitle;
    public $replyerName;

    public function __construct(string $threadSlug, string $threadTitle, string $replyerName)
    {
        $this->threadSlug = $threadSlug;
        $this->threadTitle = $threadTitle;
        $this->replyerName = $replyerName;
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
            'replyer_name' => $this->replyerName,
            'message' => "{$this->replyerName} membalas di utas \"{$this->threadTitle}\".",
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