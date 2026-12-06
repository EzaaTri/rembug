<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ThreadImage extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = ['thread_id', 'image_url'];

    public function thread(): BelongsTo
    {
        return $this->belongsTo(Thread::class);
    }
}
