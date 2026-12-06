<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;
use Illuminate\Database\Eloquent\Relations\HasMany;
use App\Models\Thread;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, HasUuids, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'username',
        'email',
        'password',
        'avatar',
        'banner',
        'bio',
        'email_verified_at',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (User $user) {
            if (blank($user->username)) {
                $user->username = static::generateUsername((string) $user->name);
            }
        });
    }

    /**
     * Buat username unik dari nama: huruf/angka lowercase + sufiks acak 6 karakter.
     * Contoh: "Budi Santoso" → "budisantoso_k3x9ab". Pengguna bisa mengubahnya nanti.
     */
    public static function generateUsername(string $name): string
    {
        $base = substr(preg_replace('/[^a-z0-9]/', '', Str::lower(Str::ascii($name))) ?? '', 0, 20);
        $base = strlen($base) >= 3 ? $base : 'user';

        do {
            $username = $base.'_'.Str::lower(Str::random(6));
        } while (static::where('username', $username)->exists());

        return $username;
    }

    public function threads(): HasMany
    {
        return $this->hasMany(Thread::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    public function likedThreads(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(Thread::class, 'thread_likes')->withTimestamps();
    }

    public function bookmarkedThreads(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(Thread::class, 'thread_bookmarks')->withTimestamps();
    }
}
