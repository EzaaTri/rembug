<?php

namespace App\Models;

use App\Events\BestAnswerUpdated;
use App\Events\CommentDeleted;
use App\Models\User;
use Illuminate\Broadcasting\BroadcastException;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Log;

class Comment extends Model
{
    /** @use HasFactory<\Database\Factories\CommentFactory> */
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = ['thread_id', 'user_id', 'parent_id', 'body'];

    public function thread(): BelongsTo
    {
        return $this->belongsTo(Thread::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function likes(): HasMany
    {
        return $this->hasMany(CommentLike::class);
    }

    public function reports(): HasMany
    {
        return $this->hasMany(CommentReport::class);
    }

    public function isLikedBy(?User $user): bool
    {
        if (!$user) {
            return false;
        }

        return $this->likes()->where('user_id', $user->id)->exists();
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(Comment::class, 'parent_id');
    }

    public function replies(): HasMany
    {
        return $this->hasMany(Comment::class, 'parent_id');
    }

    // Hapus komentar beserta balasan, laporan terkait, reset solusi jika perlu, dan sinkronkan jumlah komentar
    public function deleteCascade(): void
    {
        $thread = $this->thread;
        $commentId = (string) $this->id;

        // Kumpulkan seluruh ID balasan bertingkat agar tidak ada balasan yatim
        $allIds = [$commentId];
        $frontier = [$commentId];
        while (! empty($frontier)) {
            $childIds = static::whereIn('parent_id', $frontier)->pluck('id')->map(fn ($id) => (string) $id)->all();
            if (empty($childIds)) {
                break;
            }
            $allIds = array_merge($allIds, $childIds);
            $frontier = $childIds;
        }

        // Hapus semua laporan yang terkait dengan komentar ini atau balasannya
        CommentReport::whereIn('comment_id', $allIds)->delete();

        // Hapus balasan anak lalu komentar utama
        $descendantIds = array_values(array_diff($allIds, [$commentId]));
        if (! empty($descendantIds)) {
            static::whereIn('id', $descendantIds)->delete();
        }
        $this->delete();

        if (! $thread) {
            return;
        }

        $bestAnswerCleared = $thread->best_comment_id && in_array((string) $thread->best_comment_id, $allIds, true);
        $remainingCount = $thread->comments()->count();

        $thread->comments_count = $remainingCount;
        if ($bestAnswerCleared) {
            $thread->best_comment_id = null;
        }
        $thread->save();

        try {
            broadcast(new CommentDeleted((string) $thread->id, $commentId, $remainingCount));
            if ($bestAnswerCleared) {
                broadcast(new BestAnswerUpdated((string) $thread->id, null));
            }
        } catch (BroadcastException $e) {
            Log::warning('Broadcast hapus komentar gagal: '.$e->getMessage());
        }
    }
}
