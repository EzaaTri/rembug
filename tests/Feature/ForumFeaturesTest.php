<?php

use App\Events\BestAnswerUpdated;
use App\Events\CommentCreated;
use App\Events\CommentDeleted;
use App\Events\CommentLikeUpdated;
use App\Events\CommentUpdated;
use App\Events\ThreadLikeUpdated;
use App\Models\Comment;
use App\Models\Thread;
use App\Models\User;
use App\Notifications\CommentPostedNotification;
use App\Notifications\CommentReplyNotification;
use App\Notifications\UserMentionedNotification;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;

test('posting a comment broadcasts event and notifies thread owner', function () {
    Event::fake([CommentCreated::class]);
    Notification::fake();

    $owner = User::factory()->create();
    $commenter = User::factory()->create();
    $thread = Thread::create([
        'user_id' => $owner->id,
        'title' => 'Judul Utas Tes',
        'slug' => 'judul-utas-tes',
        'body' => '<p>Isi utas tes</p>',
        'last_activity_at' => now(),
    ]);

    $this->actingAs($commenter)
        ->post(route('threads.comments.store', $thread), [
            'body' => 'Komentar pertama!',
        ])
        ->assertRedirect(route('threads.show', $thread));

    Event::assertDispatched(CommentCreated::class);
    Notification::assertSentTo($owner, CommentPostedNotification::class);
});

test('replying to a comment notifies parent comment owner and @mentioned users without duplicates', function () {
    Notification::fake();

    $threadOwner = User::factory()->create();
    $parentAuthor = User::factory()->create(['username' => 'parentuser']);
    $mentionedUser = User::factory()->create(['username' => 'targetuser']);
    $replier = User::factory()->create();

    $thread = Thread::create([
        'user_id' => $threadOwner->id,
        'title' => 'Diskusi Fitur',
        'slug' => 'diskusi-fitur',
        'body' => '<p>Halo semua</p>',
        'last_activity_at' => now(),
    ]);

    $parentComment = $thread->comments()->create([
        'user_id' => $parentAuthor->id,
        'body' => 'Komentar induk',
    ]);

    $this->actingAs($replier)
        ->post(route('threads.comments.store', $thread), [
            'body' => 'Setuju @parentuser dan @targetuser!',
            'parent_id' => $parentComment->id,
        ])
        ->assertRedirect();

    Notification::assertSentTo($parentAuthor, CommentReplyNotification::class);
    Notification::assertNotSentTo($parentAuthor, UserMentionedNotification::class);
    Notification::assertSentTo($threadOwner, CommentReplyNotification::class);
    Notification::assertSentTo($mentionedUser, UserMentionedNotification::class);
});

test('editing and deleting a comment broadcasts update and delete events', function () {
    Event::fake([CommentUpdated::class, CommentDeleted::class]);

    $user = User::factory()->create();
    $thread = Thread::create([
        'user_id' => $user->id,
        'title' => 'Utas Edit',
        'slug' => 'utas-edit',
        'body' => '<p>Konten</p>',
        'last_activity_at' => now(),
    ]);

    $comment = $thread->comments()->create([
        'user_id' => $user->id,
        'body' => 'Sebelum edit',
    ]);
    $thread->increment('comments_count');

    $this->actingAs($user)
        ->patchJson(route('comments.update', $comment), ['body' => 'Sesudah edit'])
        ->assertOk();

    Event::assertDispatched(CommentUpdated::class);

    $this->actingAs($user)
        ->delete(route('comments.destroy', $comment))
        ->assertRedirect();

    Event::assertDispatched(CommentDeleted::class);
});

test('liking thread and comment broadcasts real-time like events', function () {
    Event::fake([ThreadLikeUpdated::class, CommentLikeUpdated::class]);

    $owner = User::factory()->create();
    $liker = User::factory()->create();
    $thread = Thread::create([
        'user_id' => $owner->id,
        'title' => 'Utas Like',
        'slug' => 'utas-like',
        'body' => '<p>Isi</p>',
        'last_activity_at' => now(),
    ]);
    $comment = $thread->comments()->create([
        'user_id' => $owner->id,
        'body' => 'Komentar untuk disukai',
    ]);

    $this->actingAs($liker)
        ->postJson(route('threads.like', $thread))
        ->assertOk()
        ->assertJson(['liked' => true, 'likes_count' => 1]);

    Event::assertDispatched(ThreadLikeUpdated::class);

    $this->actingAs($liker)
        ->postJson(route('comments.like', $comment))
        ->assertOk()
        ->assertJson(['liked' => true, 'likes_count' => 1]);

    Event::assertDispatched(CommentLikeUpdated::class);
});

test('only thread owner or staff can mark best answer', function () {
    Event::fake([BestAnswerUpdated::class]);

    $owner = User::factory()->create();
    $other = User::factory()->create();
    $thread = Thread::create([
        'user_id' => $owner->id,
        'title' => 'Tanya Solusi',
        'slug' => 'tanya-solusi',
        'body' => '<p>Bagaimana cara solve?</p>',
        'last_activity_at' => now(),
    ]);
    $comment = $thread->comments()->create([
        'user_id' => $other->id,
        'body' => 'Ini solusinya!',
    ]);

    $this->actingAs($other)
        ->patchJson(route('threads.best-answer', [$thread, $comment]))
        ->assertForbidden();

    $this->actingAs($owner)
        ->patchJson(route('threads.best-answer', [$thread, $comment]))
        ->assertOk()
        ->assertJson(['best_comment_id' => $comment->id]);

    expect($thread->fresh()->best_comment_id)->toBe($comment->id);
    Event::assertDispatched(BestAnswerUpdated::class);

    // Toggle off
    $this->actingAs($owner)
        ->patchJson(route('threads.best-answer', [$thread, $comment]))
        ->assertOk()
        ->assertJson(['best_comment_id' => null]);

    expect($thread->fresh()->best_comment_id)->toBeNull();
});

test('reporting a comment saves reason and notifications can be filtered and deleted', function () {
    $owner = User::factory()->create();
    $reporter = User::factory()->create();
    $thread = Thread::create([
        'user_id' => $owner->id,
        'title' => 'Utas Laporan',
        'slug' => 'utas-laporan',
        'body' => '<p>Konten</p>',
        'last_activity_at' => now(),
    ]);
    $comment = $thread->comments()->create([
        'user_id' => $owner->id,
        'body' => 'Komentar spam',
    ]);

    $this->actingAs($reporter)
        ->postJson(route('comments.report', $comment), ['reason' => 'Spam atau promosi'])
        ->assertOk()
        ->assertJson(['reported' => true]);

    expect($comment->reports()->first()?->reason)->toBe('Spam atau promosi');

    // Notification filter & delete
    $owner->notify(new CommentPostedNotification($thread->slug, $thread->title, $reporter->name));
    $notification = $owner->notifications()->first();

    $this->actingAs($owner)
        ->get('/notifications?filter=unread')
        ->assertOk();

    $this->actingAs($owner)
        ->deleteJson(route('notifications.destroy', $notification->id))
        ->assertOk()
        ->assertJson(['success' => true]);

    expect($owner->notifications()->count())->toBe(0);
});

test('user search API returns matching non-banned users for @mention autocomplete', function () {
    $alice = User::factory()->create(['name' => 'Alice Wonderland', 'username' => 'alice_dev']);
    User::factory()->create(['name' => 'Bob Builder', 'username' => 'bob_dev']);
    User::factory()->create(['name' => 'Alicia Banned', 'username' => 'alicia_ban', 'banned_at' => now()]);

    $response = $this->getJson('/api/users/search?q=ali')
        ->assertOk();

    $usernames = collect($response->json('data'))->pluck('username')->all();
    expect($usernames)->toContain('alice_dev')
        ->not->toContain('bob_dev')
        ->not->toContain('alicia_ban');
});

test('creating a thread with @username sends mention notification', function () {
    Notification::fake();

    $author = User::factory()->create(['username' => 'author_one']);
    $mentioned = User::factory()->create(['username' => 'zenn_dev']);

    $this->actingAs($author)
        ->post(route('threads.store'), [
            'title' => 'Utas Mention Baru',
            'body' => '<p>Halo @zenn_dev dan @author_one tolong cek ini!</p>',
        ])
        ->assertRedirect();

    Notification::assertSentTo($mentioned, UserMentionedNotification::class);
    Notification::assertNotSentTo($author, UserMentionedNotification::class);
});

test('threads can be filtered by time period (today, week, month, year)', function () {
    $user = User::factory()->create();

    $todayThread = Thread::create([
        'user_id' => $user->id,
        'title' => 'Utas Hari Ini',
        'slug' => 'utas-hari-ini',
        'body' => '<p>Baru dibuat</p>',
        'last_activity_at' => now(),
    ]);

    $oldYearThread = Thread::create([
        'user_id' => $user->id,
        'title' => 'Utas Dua Tahun Lalu',
        'slug' => 'utas-dua-tahun-lalu',
        'body' => '<p>Lama</p>',
        'last_activity_at' => now()->subYears(2),
    ]);
    Thread::whereKey($oldYearThread->id)->update(['created_at' => now()->subYears(2)]);

    $todayIds = collect($this->getJson('/api/threads?period=today')->assertOk()->json('data'))
        ->pluck('id')
        ->all();

    expect($todayIds)->toContain($todayThread->id)
        ->not->toContain($oldYearThread->id);

    $yearIds = collect($this->getJson('/api/threads?period=year')->assertOk()->json('data'))
        ->pluck('id')
        ->all();

    expect($yearIds)->toContain($todayThread->id)
        ->not->toContain($oldYearThread->id);
});
