<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class BestAnswerUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public string $threadId;

    public ?string $bestCommentId;

    public function __construct(string $threadId, ?string $bestCommentId)
    {
        $this->threadId = $threadId;
        $this->bestCommentId = $bestCommentId;
    }

    public function broadcastOn(): array
    {
        return [
            new Channel("thread.{$this->threadId}"),
        ];
    }

    public function broadcastAs(): string
    {
        return 'best-answer.updated';
    }

    public function broadcastWith(): array
    {
        return [
            'best_comment_id' => $this->bestCommentId,
        ];
    }
}
