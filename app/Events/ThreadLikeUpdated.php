<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ThreadLikeUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public string $threadId;

    public int $likesCount;

    public function __construct(string $threadId, int $likesCount)
    {
        $this->threadId = $threadId;
        $this->likesCount = $likesCount;
    }

    public function broadcastOn(): array
    {
        return [
            new Channel("thread.{$this->threadId}"),
        ];
    }

    public function broadcastAs(): string
    {
        return 'thread.like.updated';
    }

    public function broadcastWith(): array
    {
        return [
            'likes_count' => $this->likesCount,
        ];
    }
}
