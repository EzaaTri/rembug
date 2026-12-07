<?php

namespace App\Http\Requests\Settings;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProfileUpdateRequest extends FormRequest
{
    public function messages(): array
    {
        return [
            'name.required' => 'Nama wajib diisi.',
            'bio.max' => 'Bio maksimal 160 karakter.',
            'avatar.image' => 'Avatar harus berupa file gambar.',
            'avatar.mimes' => 'Format avatar harus JPG, PNG, atau WEBP.',
            'avatar.max' => 'Ukuran avatar maksimal 5MB.',
            'banner.image' => 'Banner harus berupa file gambar.',
            'banner.mimes' => 'Format banner harus JPG, PNG, atau WEBP.',
            'banner.max' => 'Ukuran banner maksimal 8MB.',
            'username.regex' => 'Username harus 3–30 karakter: huruf kecil, angka, underscore (_) atau strip (-).',
            'username.unique' => 'Username sudah dipakai.',
        ];
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'bio' => ['nullable', 'string', 'max:160'],
            'avatar' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'banner' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
            'remove_banner' => ['nullable', 'boolean'],

            'username' => [
                'required',
                'string',
                'regex:/^[a-z0-9_-]{3,30}$/',
                Rule::unique(User::class)->ignore($this->user()->id),
            ],

        ];
    }
}
