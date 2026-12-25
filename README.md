# EVENTO — Platform Manajemen Acara

**EVENTO** adalah aplikasi web manajemen acara yang dibangun dengan **Laravel** (backend API & server aplikasi) dan **React + Vite + Tailwind CSS** (antarmuka pengguna). Aplikasi ini menghubungkan tiga peran utama—**Klien (Client)**, **Event Organizer / Admin (EO)**, dan **Vendor**—untuk mengelola pemesanan acara, katalog vendor, papan kerja Kanban, penawaran harga, pembayaran & invoice, pemantauan progres pekerjaan, diskusi acara, hingga ulasan.

---

## Prasyarat

Pastikan perangkat lunak berikut sudah terinstal di komputer Anda sebelum menjalankan proyek:

- **PHP** versi `^8.3` (minimal PHP 8.3; pastikan ekstensi `pdo_pgsql` dan `pgsql` aktif di `php.ini`)
- **Composer** versi 2.x (`[PERLU DICEK]` — versi minimum spesifik tidak dicantumkan di proyek)
- **Node.js** versi `^20.19.0` atau `>= 22.12.0` (sesuai kebutuhan Vite 8) beserta **npm**
- **PostgreSQL** (`[PERLU DICEK]` — versi minimum spesifik tidak dicantumkan di proyek; proyek dikonfigurasi menggunakan PostgreSQL di port default `5432`)
- **Git** (opsional, jika ingin mengambil kode dengan `git clone`)

---

## Cara Menjalankan Proyek (Dari Nol)

### 1. Clone atau Unduh Proyek

Ambil kode sumber menggunakan Git, lalu masuk ke folder proyek:

```bash
git clone https://github.com/PraNAtaP/evento-webapp.git
cd evento-webapp
```

> Jika Anda mengunduh proyek dalam bentuk file ZIP, ekstrak terlebih dahulu lalu buka terminal di dalam folder hasil ekstrak tersebut.

### 2. Instal Dependensi Backend dan Frontend

Instal paket PHP (Laravel) dan paket JavaScript (React & Vite):

```bash
composer install
```

```bash
npm install
```

### 3. Atur File Lingkungan (`.env`)

Salin file contoh `.env.example` menjadi `.env`:

- **Windows (PowerShell / Command Prompt):**

```powershell
copy .env.example .env
```

- **macOS / Linux / Git Bash:**

```bash
cp .env.example .env
```

Buat kunci enkripsi aplikasi Laravel (`APP_KEY`):

```bash
php artisan key:generate
```

Buka file `.env` dan sesuaikan pengaturan database PostgreSQL sesuai komputer Anda:

```env
APP_URL=http://localhost:8000

DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=evento_db
DB_USERNAME=postgres
DB_PASSWORD=password_postgres_anda
```

> **Catatan tambahan:**
> - Secara default, pengiriman email diatur ke `MAIL_MAILER=log` (isi email akan ditulis ke file log di `storage/logs/laravel.log`). Jika ingin mengirim email sungguhan, sesuaikan pengaturan `MAIL_*` di `.env` (`[PERLU DICEK]`).
> - Untuk unggah gambar (seperti bukti pembayaran dan foto progres), proyek mendukung Cloudinary jika variabel `CLOUDINARY_URL` diatur (`[PERLU DICEK]`), tetapi tetap dapat berjalan menggunakan penyimpanan lokal jika tidak diatur.

### 4. Siapkan Database

1. Pastikan layanan **PostgreSQL** sudah berjalan.
2. Buat database kosong bernama `evento_db` (sesuai nilai `DB_DATABASE` di `.env`), misalnya melalui pgAdmin atau perintah `psql`:

```sql
CREATE DATABASE evento_db;
```

3. Jalankan migrasi tabel sekaligus seeder untuk mengisi data awal (kategori acara, katalog vendor, data acara, ulasan, dan akun uji):

```bash
php artisan migrate --seed
```

4. Pastikan tautan penyimpanan publik (`public/storage`) sudah dibuat agar file lokal dapat diakses dari browser (biasanya otomatis dibuat saat `composer install`, namun aman dijalankan ulang):

```bash
php artisan storage:link
```

### 5. Jalankan Aplikasi

Anda dapat memilih salah satu dari dua cara berikut:

#### Cara A — Dua Terminal Terpisah (Disarankan)

- **Terminal 1** (menjalankan server backend Laravel):

```bash
php artisan serve
```

- **Terminal 2** (menjalankan server frontend Vite):

```bash
npm run dev
```

#### Cara B — Satu Perintah Sekaligus

```bash
composer run dev
```

> Jika hanya ingin menjalankan aplikasi tanpa mode pengembangan (*live reload*) frontend, bangun aset frontend terlebih dahulu lalu jalankan server Laravel:
>
> ```bash
> npm run build
> php artisan serve
> ```

### 6. Buka Aplikasi di Browser

Setelah server berjalan, buka alamat berikut di browser Anda:

```text
http://localhost:8000
```

---

## Akun Uji

Berdasarkan peran yang tersedia di kode aplikasi (`client`, `eo`, dan `vendor`), berikut daftar akun uji:

| Peran | Email / Username | Password |
| :--- | :--- | :--- |
| **Klien (`client`)** | `client@evento.test` | `testing@123$` |
| **Event Organizer / Admin (`eo`)** | `eo@evento.test` | `testing@123$` |
| **Vendor (`vendor`)** | `vendor.aroma@evento.test` | `testing@123$` |

---

## Kendala Umum dan Solusinya

### 1. Gagal terhubung ke database atau muncul `could not find driver`
- **Penyebab:** Layanan PostgreSQL belum aktif, database `evento_db` belum dibuat, kredensial di `.env` salah, atau ekstensi PHP PostgreSQL belum diaktifkan.
- **Solusi:**
  - Pastikan layanan PostgreSQL berjalan dan database `evento_db` sudah dibuat.
  - Periksa kembali `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, dan `DB_PASSWORD` di file `.env`.
  - Buka `php.ini` lalu pastikan baris `extension=pdo_pgsql` dan `extension=pgsql` tidak diawali tanda titik koma (`;`), kemudian buka ulang terminal.

### 2. Muncul error `ViteException: Unable to locate file in Vite manifest` atau halaman kosong
- **Penyebab:** Server pengembangan Vite belum dijalankan dan aset frontend belum pernah di-*build*.
- **Solusi:** Pastikan `npm run dev` sedang berjalan di terminal terpisah, atau jalankan `npm run build` satu kali sebelum mengakses `http://localhost:8000`.

### 3. Error PowerShell di Windows saat menjalankan `npm` (`running scripts is disabled on this system`)
- **Penyebab:** Kebijakan eksekusi skrip PowerShell di Windows memblokir `npm.ps1`.
- **Solusi:** Jalankan perintah berikut di PowerShell, atau gunakan **Command Prompt (CMD)** / **Git Bash**:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

### 4. Gambar unggahan (bukti pembayaran / foto progres) tidak tampil
- **Penyebab:** Tautan simbolis (`storage link`) belum dibuat atau `APP_URL` di `.env` tidak cocok dengan alamat yang dibuka di browser.
- **Solusi:** Jalankan `php artisan storage:link` dan pastikan `APP_URL=http://localhost:8000` di `.env`.

### 5. Port `8000` sudah digunakan aplikasi lain
- **Penyebab:** Ada proses lain yang sedang memakai port `8000`.
- **Solusi:** Jalankan server Laravel di port lain, misalnya `8001`:

```bash
php artisan serve --port=8001
```

Lalu buka `http://localhost:8001` di browser.

### 6. Email verifikasi atau reset password tidak masuk ke kotak masuk (inbox)
- **Penyebab:** Pengaturan bawaan di `.env.example` menggunakan `MAIL_MAILER=log` sehingga email tidak dikirim melalui internet.
- **Solusi:** Buka file `storage/logs/laravel.log` untuk melihat isi email dan tautan verifikasi/reset password selama pengujian lokal.
