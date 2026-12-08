<?php

use App\Models\User;
use Illuminate\Support\Str;

test('user ids are random uuids, not sequential integers', function () {
    $a = User::factory()->create();
    $b = User::factory()->create();

    expect(Str::isUuid($a->id))->toBeTrue()
        ->and(Str::isUuid($b->id))->toBeTrue()
        ->and($a->id)->not->toBe($b->id);
});

test('username is generated automatically when left empty', function () {
    $user = User::factory()->create(['name' => 'Budi Santoso', 'username' => null]);

    expect($user->username)->toMatch('/^budisantoso_[a-z0-9]{6}$/');
});

test('generated usernames are unique for identical names', function () {
    $a = User::factory()->create(['name' => 'Budi', 'username' => null]);
    $b = User::factory()->create(['name' => 'Budi', 'username' => null]);

    expect($a->username)->not->toBe($b->username);
});

test('username falls back to "user" prefix for names without latin letters', function () {
    $user = User::factory()->create(['name' => '!!!', 'username' => null]);

    expect($user->username)->toMatch('/^user_[a-z0-9]{6}$/');
});

test('registration creates a user with an auto-generated username', function () {
    \Illuminate\Support\Facades\Mail::fake();

    $this->post('/register', [
        'name' => 'Siti Aminah',
        'email' => 'siti@gmail.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ])->assertRedirect(route('register.verify-otp'));

    $user = User::where('email', 'siti@gmail.com')->firstOrFail();

    expect($user->username)->toStartWith('sitiaminah_')
        ->and(Str::isUuid($user->id))->toBeTrue();
});

test('registration accepts an explicit username', function () {
    \Illuminate\Support\Facades\Mail::fake();

    $this->post('/register', [
        'name' => 'Rina Kartika',
        'username' => 'rina_k',
        'email' => 'rina@gmail.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ])->assertRedirect(route('register.verify-otp'));

    expect(User::where('email', 'rina@gmail.com')->firstOrFail()->username)->toBe('rina_k');
});

test('registration rejects a taken username but still works when it is omitted', function () {
    \Illuminate\Support\Facades\Mail::fake();
    User::factory()->create(['username' => 'sudah_dipakai']);

    $this->post('/register', [
        'name' => 'Dewi',
        'username' => 'sudah_dipakai',
        'email' => 'dewi@gmail.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ])->assertSessionHasErrors('username');

    $this->post('/register', [
        'name' => 'Dewi',
        'email' => 'dewi2@gmail.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ])->assertSessionHasNoErrors();

    expect(User::where('email', 'dewi2@gmail.com')->firstOrFail()->username)->toStartWith('dewi_');
});

test('public profile hides the likes and bookmarks tabs from visitors', function () {
    $owner = User::factory()->create(['username' => 'pemilik']);
    $visitor = User::factory()->create();

    $this->actingAs($visitor)->get('/u/pemilik?tab=likes')->assertOk()->assertInertia(
        fn ($page) => $page->where('tab', 'posts')
    );

    $this->actingAs($visitor)->get('/u/pemilik?tab=bookmarks')->assertOk()->assertInertia(
        fn ($page) => $page->where('tab', 'posts')
    );

    $this->actingAs($owner)->get('/profile?tab=likes')->assertOk()->assertInertia(
        fn ($page) => $page->where('tab', 'likes')
    );
});

test('public profile does not expose the owner email', function () {
    $owner = User::factory()->create(['username' => 'pemilik2']);
    $visitor = User::factory()->create();

    $this->actingAs($visitor)->get('/u/pemilik2')->assertOk()->assertInertia(
        fn ($page) => $page->missing('user.email')
    );
});

test('user can change their username', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->patch('/settings/profile', [
            'name' => $user->name,
            'email' => $user->email,
            'username' => 'budi_123',
        ])
        ->assertSessionHasNoErrors();

    expect($user->refresh()->username)->toBe('budi_123');
});

test('username must be unique, lowercase and well formed', function (string $value) {
    User::factory()->create(['username' => 'taken_name']);
    $user = User::factory()->create();

    $this->actingAs($user)
        ->patch('/settings/profile', [
            'name' => $user->name,
            'email' => $user->email,
            'username' => $value,
        ])
        ->assertSessionHasErrors('username');
})->with(['taken_name', 'AB', 'has space', 'Upper_Case', 'a.b.c']);
