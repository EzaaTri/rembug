<?php

use App\Models\AdminActivityLog;
use App\Models\Comment;
use App\Models\CommentReport;
use App\Models\Tag;
use App\Models\Thread;
use App\Models\User;

test('regular user cannot access admin dashboard', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->get('/admin')->assertForbidden();
    $this->actingAs($user)->get('/admin/users')->assertForbidden();
    $this->actingAs($user)->get('/admin/reports')->assertForbidden();
});

test('admin and superadmin can access admin pages', function () {
    $admin = User::factory()->admin()->create();
    $superadmin = User::factory()->superadmin()->create();

    foreach ([$admin, $superadmin] as $staff) {
        $this->actingAs($staff)->get('/admin')->assertOk();
        $this->actingAs($staff)->get('/admin/reports')->assertOk();
        $this->actingAs($staff)->get('/admin/threads')->assertOk();
        $this->actingAs($staff)->get('/admin/comments')->assertOk();
        $this->actingAs($staff)->get('/admin/tags')->assertOk();
        $this->actingAs($staff)->get('/admin/users')->assertOk();
    }

    $this->actingAs($admin)->get('/admin/activity-logs')->assertForbidden();
    $this->actingAs($superadmin)->get('/admin/activity-logs')->assertOk();
});

test('admin can moderate reports, threads, and tags', function () {
    $admin = User::factory()->admin()->create();
    $author = User::factory()->create();
    $reporter = User::factory()->create();

    $thread = Thread::create([
        'user_id' => $author->id,
        'title' => 'Thread Uji Moderasi',
        'slug' => 'thread-uji-moderasi',
        'body' => '<p>Isi thread</p>',
    ]);

    $comment1 = Comment::create([
        'thread_id' => $thread->id,
        'user_id' => $author->id,
        'body' => 'Komentar aman',
    ]);

    $comment2 = Comment::create([
        'thread_id' => $thread->id,
        'user_id' => $author->id,
        'body' => 'Komentar melanggar',
    ]);

    $report1 = CommentReport::create([
        'user_id' => $reporter->id,
        'comment_id' => $comment1->id,
        'reason' => 'Spam',
    ]);

    $report2 = CommentReport::create([
        'user_id' => $reporter->id,
        'comment_id' => $comment2->id,
        'reason' => 'Kasar',
    ]);

    // Dismiss report keeps comment
    $this->actingAs($admin)
        ->delete("/admin/reports/{$report1->id}")
        ->assertRedirect();
    expect(CommentReport::find($report1->id))->toBeNull();
    expect(Comment::find($comment1->id))->not->toBeNull();

    // Delete reported comment removes comment
    $this->actingAs($admin)
        ->delete("/admin/reports/{$report2->id}/comment")
        ->assertRedirect();
    expect(Comment::find($comment2->id))->toBeNull();

    // Manage tags
    $this->actingAs($admin)
        ->post('/admin/tags', ['name' => 'Teknologi'])
        ->assertSessionHasNoErrors();
    $tag = Tag::where('slug', 'teknologi')->first();
    expect($tag)->not->toBeNull();

    $this->actingAs($admin)
        ->delete("/admin/tags/{$tag->id}")
        ->assertRedirect();
    expect(Tag::find($tag->id))->toBeNull();

    // Delete thread
    $this->actingAs($admin)
        ->delete("/admin/threads/{$thread->slug}")
        ->assertRedirect();
    expect(Thread::find($thread->id))->toBeNull();
});

test('admin cannot change user roles or delete users', function () {
    $admin = User::factory()->admin()->create();
    $member = User::factory()->create();

    $this->actingAs($admin)
        ->patch("/admin/users/{$member->id}/role", ['role' => 'admin'])
        ->assertForbidden();

    $this->actingAs($admin)
        ->delete("/admin/users/{$member->id}")
        ->assertForbidden();

    expect($member->refresh()->role)->toBe('user');
});

test('superadmin can promote, demote, and delete users but not self or other superadmin', function () {
    $superadmin = User::factory()->superadmin()->create();
    $otherSuperadmin = User::factory()->superadmin()->create();
    $member = User::factory()->create();

    // Promote user -> admin
    $this->actingAs($superadmin)
        ->patch("/admin/users/{$member->id}/role", ['role' => 'admin'])
        ->assertSessionHasNoErrors();
    expect($member->refresh()->role)->toBe('admin');

    // Demote admin -> user
    $this->actingAs($superadmin)
        ->patch("/admin/users/{$member->id}/role", ['role' => 'user'])
        ->assertSessionHasNoErrors();
    expect($member->refresh()->role)->toBe('user');

    // Cannot demote self or other superadmin
    $this->actingAs($superadmin)
        ->patch("/admin/users/{$superadmin->id}/role", ['role' => 'user'])
        ->assertSessionHasErrors('role');
    $this->actingAs($superadmin)
        ->patch("/admin/users/{$otherSuperadmin->id}/role", ['role' => 'admin'])
        ->assertSessionHasErrors('role');

    // Cannot delete other superadmin
    $this->actingAs($superadmin)
        ->delete("/admin/users/{$otherSuperadmin->id}")
        ->assertSessionHasErrors('user');
    expect($otherSuperadmin->fresh())->not->toBeNull();

    // Can delete regular member
    $this->actingAs($superadmin)
        ->delete("/admin/users/{$member->id}")
        ->assertSessionHasNoErrors();
    expect($member->fresh())->toBeNull();
});

test('artisan user:role command updates user role', function () {
    $user = User::factory()->create();

    $this->artisan('user:role', [
        'email' => $user->email,
        'role' => 'superadmin',
    ])->assertExitCode(0);

    expect($user->refresh()->role)->toBe('superadmin');
});

test('admin can pin and lock threads, edit tags, delete comments, and ban regular users', function () {
    $admin = User::factory()->admin()->create();
    $otherAdmin = User::factory()->admin()->create();
    $member = User::factory()->create();

    $thread = Thread::create([
        'user_id' => $member->id,
        'title' => 'Thread Pin Lock',
        'slug' => 'thread-pin-lock',
        'body' => '<p>Isi thread</p>',
    ]);

    $comment = Comment::create([
        'thread_id' => $thread->id,
        'user_id' => $member->id,
        'body' => 'Komentar untuk dihapus admin',
    ]);

    // Pin & Lock thread
    $this->actingAs($admin)->patch("/admin/threads/{$thread->slug}/pin")->assertRedirect();
    expect($thread->refresh()->is_pinned)->toBeTrue();

    $this->actingAs($admin)->patch("/admin/threads/{$thread->slug}/lock")->assertRedirect();
    expect($thread->refresh()->is_locked)->toBeTrue();

    // Direct comment delete
    $this->actingAs($admin)->delete("/admin/comments/{$comment->id}")->assertRedirect();
    expect(Comment::find($comment->id))->toBeNull();

    // Edit tag
    $tag = Tag::create(['name' => 'Tekno', 'slug' => 'tekno']);
    $this->actingAs($admin)->patch("/admin/tags/{$tag->id}", ['name' => 'Teknologi'])->assertSessionHasNoErrors();
    expect($tag->refresh()->name)->toBe('Teknologi');
    expect($tag->slug)->toBe('teknologi');

    // Ban & unban regular user
    $this->actingAs($admin)->patch("/admin/users/{$member->id}/ban", ['reason' => 'Spam'])->assertSessionHasNoErrors();
    expect($member->refresh()->isBanned())->toBeTrue();
    expect($member->ban_reason)->toBe('Spam');

    // Banned user is redirected to login
    $this->actingAs($member)->get('/')->assertRedirect('/login');

    // Regular admin cannot ban another admin
    $this->actingAs($admin)->patch("/admin/users/{$otherAdmin->id}/ban")->assertSessionHasErrors('user');
    expect($otherAdmin->refresh()->isBanned())->toBeFalse();

    // Unban user
    $this->actingAs($admin)->patch("/admin/users/{$member->id}/ban")->assertSessionHasNoErrors();
    expect($member->refresh()->isBanned())->toBeFalse();

    // Activity logs recorded
    expect(AdminActivityLog::count())->toBeGreaterThanOrEqual(5);
});
