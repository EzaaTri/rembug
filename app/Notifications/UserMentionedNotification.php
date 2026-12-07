<?php

namespace App\Notifications;

use App\Notifications\Channels\SafeBroadcastChannel;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

class UserMentionedNotification extends Notification
{
    use Queueable;

    public string $threadSlug;

    public string $threadTitle;

    public string $mentionerName;

    public function __construct(string $threadSlug, string $threadTitle, string $mentionerName)
    {
        $this->threadSlug = $threadSlug;
        $this->threadTitle = $threadTitle;
        $this->mentionerName = $mentionerName;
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
            'mentioner_name' => $this->mentionerName,
            'message' => "{$this->mentionerName} menyebut Anda di utas \"{$this->threadTitle}\".",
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
