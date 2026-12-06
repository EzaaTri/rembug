<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to the login page', function () {
    $this->get('/profile')->assertRedirect('/login');
});

test('authenticated users can visit the profile', function () {
    $this->actingAs($user = User::factory()->create());

    $this->get('/profile')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('profile')
            ->where('is_owner', true)
            ->where('tab', 'posts'));
});

test('profile tabs can be switched', function (string $tab) {
    $this->actingAs(User::factory()->create());

    $this->get("/profile?tab={$tab}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('tab', $tab));
})->with(['posts', 'comments', 'likes', 'bookmarks']);

test('guests can view a public profile by username', function () {
    $user = User::factory()->create(['username' => 'budi']);

    $this->get('/u/budi')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('profile')
            ->where('user.id', $user->id)
            ->where('is_owner', false)
            ->missing('user.email'));
});

test('numeric identifiers are not accepted as public profile URLs', function () {
    $user = User::factory()->create();

    $this->get('/u/'.$user->id)->assertNotFound();
});

test('bookmarks tab is hidden from other users', function () {
    User::factory()->create(['username' => 'budi']);
    $this->actingAs(User::factory()->create());

    $this->get('/u/budi?tab=bookmarks')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('tab', 'posts')
            ->where('counts.bookmarks', null));
});

test('unknown profile returns 404', function () {
    $this->get('/u/tidak-ada')->assertNotFound();
});
