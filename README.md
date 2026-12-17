# Rembug — Platform Forum Diskusi Real-Time

![Laravel 12](https://img.shields.io/badge/Laravel-12-FF2D20?logo=laravel&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Inertia.js v2](https://img.shields.io/badge/Inertia.js-v2-9553E9)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Laravel Reverb](https://img.shields.io/badge/WebSocket-Reverb-FF2D20)
![Pest](https://img.shields.io/badge/Tested_with-Pest-F4685F)

**Rembug** adalah aplikasi forum diskusi berbasis web modern dengan interaksi **real-time**. Dibangun dengan arsitektur *monolith* modern **Laravel 12 + Inertia.js v2 + React 19 (TypeScript)** untuk memberikan pengalaman secepat SPA dengan keamanan dan produktivitas *backend* Laravel.

---

## Sorotan Fitur

### 1. Diskusi & Interaksi Real-Time (WebSocket)
* **Utas Kaya Konten:** Rich-text editor (TipTap), *multi-image gallery* dengan *lightbox*, daftar isi otomatis (*Table of Contents*), dan pengelompokan topik (`#tag`).
* **Komentar & Like Real-Time:** Komentar bersarang (*nested replies*), edit/hapus komentar, serta penghitung *like* pada utas & komentar langsung ter-update di layar seluruh pembaca melalui **Laravel Reverb & Echo**.
* **Mention `@username` Autocomplete:** Ketik `@` di utas maupun komentar untuk mencari pengguna secara langsung dan mengirim notifikasi instan.
* **Pencarian & Filter Cepat:** *Live search preview*, *infinite scroll*, filter topik, urutan (*Terbaru*, *Teramai*, *Terlama*), serta filter rentang waktu (*Hari Ini*, *Minggu Ini*, *Bulan Ini*, *Tahun Ini*).

### 2. Akun, Profil & Notifikasi
* **Autentikasi Terverifikasi OTP:** Registrasi dengan verifikasi kode OTP 6-digit via email, *reset password*, serta validasi konfirmasi kata sandi secara *real-time*.
* **Profil Publik (`/u/username`):** Kustomisasi avatar, *interactive banner crop*, bio, riwayat utas/komentar, dan daftar utas tersimpan (*bookmarks*).
* **Pusat Notifikasi Real-Time:** *Badge* lonceng dan halaman notifikasi otomatis bertambah tanpa *refresh*, lengkap dengan filter *Belum Dibaca* dan hapus notifikasi.

### 3. Moderasi, Admin Panel & Keamanan
* **Role-Based Access Control (RBAC):** 3 tingkat peran (`user`, `admin`, `superadmin`) beserta pencatatan *Admin Activity Logs*.
* **Moderasi Konten:** Sistem pelaporan (*report*) utas & komentar dengan pilihan alasan, *pin/lock* utas, manajemen *tag*, serta pembekuan akun (*ban user*).
* **Keamanan Berlapis:** Sanitasi HTML (`symfony/html-sanitizer`), pencegahan XSS pada *search highlight*, *rate limiting* (`throttle`) anti-spam & anti-*brute-force* OTP, CSPRNG (`random_int`) untuk kode OTP, serta HTTP Security Headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).

---

## Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| **Backend** | PHP 8.2+, Laravel 12, Inertia.js v2, Ziggy |
| **Real-Time** | Laravel Reverb (Lokal) / Pusher Channels (Produksi), Laravel Echo, Pusher JS |
| **Email** | SMTP (Lokal) & Brevo HTTPS API Transport (`MAIL_MAILER=brevo`, Produksi) |
| **Frontend** | React 19, TypeScript, Tailwind CSS v4, Radix UI, TipTap, Lucide Icons, Vite 6 |
| **Database** | PostgreSQL (Production/Dev), SQLite In-Memory (Automated Testing) |
| **Testing** | Pest PHP v3 (70+ Feature & Security Tests) |

---

## Menjalankan Project Secara Lokal

### Prasyarat
* PHP >= 8.2 & Composer
* Node.js >= 20 & npm
* PostgreSQL (atau SQLite jika ingin mencoba cepat)

### Langkah Instalasi

```bash
# 1. Clone repository & masuk ke direktori project
git clone <url-repository-anda> rembug
cd rembug

# 2. Instal dependensi PHP & JavaScript
composer install
npm install

# 3. Salin konfigurasi environment & buat application key
cp .env.example .env
php artisan key:generate
```

Sesuaikan koneksi database (`DB_*`), pengaturan email (`MAIL_MAILER=smtp` untuk SMTP lokal atau `MAIL_MAILER=brevo` dan `BREVO_API_KEY` lewat HTTPS port 443 untuk produksi), serta kredensial lokal Reverb di `.env`:

```env
BROADCAST_CONNECTION=reverb

REVERB_APP_ID=684219
REVERB_APP_KEY=rembuglocalkey
REVERB_APP_SECRET=rembuglocalsecret
REVERB_HOST="127.0.0.1"
REVERB_PORT=8080
REVERB_SCHEME=http

VITE_REVERB_APP_KEY="${REVERB_APP_KEY}"
VITE_REVERB_HOST="${REVERB_HOST}"
VITE_REVERB_PORT="${REVERB_PORT}"
VITE_REVERB_SCHEME="${REVERB_SCHEME}"
```

Jalankan migrasi database, symlink storage, dan server development:

```bash
# 4. Jalankan migrasi beserta data contoh (seeder) & buat symlink storage
php artisan migrate --seed
php artisan storage:link

# 5. Jalankan semua layanan sekaligus (Laravel, Reverb WebSocket, Queue, Vite)
composer dev
```

Buka `http://localhost:8000` di browser (atau `http://<IP-LAN-ANDA>:8000` untuk membuka dari HP di jaringan Wi-Fi yang sama).

### Akun Demo (Hasil Seeder)

| Role | Email | Kata Sandi |
| :--- | :--- | :--- |
| **Superadmin** | `admin@rembug.test` | `password` |
| **User** | `test@example.com` | `password` |

---

## Manajemen Role & Pengujian

Mengubah role pengguna menjadi `admin` atau `superadmin` melalui CLI:

```bash
php artisan user:role email@contoh.com superadmin
```

Menjalankan *automated tests* (Pest) dan pengecekan tipe TypeScript:

```bash
php artisan test
npx tsc --noEmit
```

---

## Struktur Utama Project

```text
app/
├── Console/Commands/    # Custom CLI (user:role)
├── Events/              # Real-time WebSocket events (komentar, like, solusi)
├── Http/
│   ├── Controllers/     # Thread, Comment, Profile, Notification, Auth & Admin
│   └── Middleware/      # RBAC, Ban check, Security Headers, Inertia shared props
├── Models/              # Eloquent models berbasis UUID
└── Notifications/       # Database + Real-time Broadcast notifications
resources/js/
├── components/          # Komponen UI reusable, CommentTree, RichTextEditor, Mention
├── hooks/               # Custom hooks (real-time Echo, @mention search, theme)
├── layouts/             # Layout responsif dengan sidebar & dark mode
└── pages/               # Halaman Inertia (threads, profile, notifications, admin, auth)
tests/Feature/           # Automated feature, auth, profile & security tests
```

---

## Lisensi

Project ini dilisensikan di bawah [MIT License](https://opensource.org/licenses/MIT).
