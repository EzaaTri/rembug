<?php

test('registration screen can be rendered', function () {
    $response = $this->get('/register');

    $response->assertStatus(200);
});

test('new users can register', function () {
    $response = $this->post('/register', [
        'name' => 'Test User',
        'email' => 'test@gmail.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ]);

    $this->assertGuest();
    $response->assertRedirect(route('register.verify-otp', absolute: false));
});

test('registration rejects non-gmail domains', function () {
    $this->post('/register', [
        'name' => 'Test User',
        'email' => 'test@yahoo.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ])->assertSessionHasErrors('email');
});

test('unverified user can re-register with same email and username', function () {
    \Illuminate\Support\Facades\Mail::fake();

    $this->post('/register', [
        'name' => 'User Awal',
        'username' => 'user_ulang',
        'email' => 'ulang@gmail.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ])->assertRedirect(route('register.verify-otp', absolute: false));

    $this->post('/register', [
        'name' => 'User Baru',
        'username' => 'user_ulang',
        'email' => 'ulang@gmail.com',
        'password' => 'password456',
        'password_confirmation' => 'password456',
    ])->assertRedirect(route('register.verify-otp', absolute: false));

    expect(\App\Models\User::where('email', 'ulang@gmail.com')->count())->toBe(1);
    expect(\App\Models\User::where('email', 'ulang@gmail.com')->value('name'))->toBe('User Baru');
});
