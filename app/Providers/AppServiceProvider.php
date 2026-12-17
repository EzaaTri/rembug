<?php

namespace App\Providers;

use App\Mail\Transport\BrevoTransport;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if ($this->app->environment('production')) {
            URL::forceScheme('https');
        }

        Mail::extend('brevo', static function (array $config = []): BrevoTransport {
            return new BrevoTransport(
                (string) ($config['key'] ?? config('services.brevo.key', ''))
            );
        });

        // Aturan default kata sandi: minimal 8 karakter, wajib mengandung huruf dan angka
        Password::defaults(function () {
            return Password::min(8)->letters()->numbers();
        });

        ResetPassword::toMailUsing(function (object $notifiable, string $token) {
            $url = url(route('password.reset', [
                'token' => $token,
                'email' => $notifiable->getEmailForPasswordReset(),
            ], false));

            $expireMinutes = config('auth.passwords.'.config('auth.defaults.passwords').'.expire');

            return (new MailMessage)
                ->subject('Atur Ulang Kata Sandi Akun Rembug')
                ->view(['emails.reset-password', 'emails.reset-password-text'], [
                    'url' => $url,
                    'name' => $notifiable->name,
                    'expireMinutes' => $expireMinutes,
                ]);
        });
    }
}
