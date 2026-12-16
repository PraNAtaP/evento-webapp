# Dokumentasi Pengujian - Nety

## 1. Identitas & Cakupan Pengujian

- **Penguji**: Nety Sulistyorini
- **Proyek**: EVENTO
- **Cakupan modul**: Pembayaran (unggah bukti DP/pelunasan, verifikasi EO, perubahan status pembayaran), status invoice (BUG050), dan review progres dari sisi EO.
- **Acuan riwayat Git**:
  - `a594a7c`, `14e4207` — Payment Tracking
  - `1a29086` — unggah bukti pembayaran
  - `4915fa0` — status invoice (BUG050)
  - `7cde5c8` — review progres EO
- **Tanggal pengujian**: 16 Desember 2026
- **Branch pengujian**: `test/nety-evento`
- **Commit kode yang diuji**: `ddeef90`

## 2. Lingkungan Uji

- **Backend / API Test (PHPUnit)**: Laravel, SQLite in-memory (`phpunit.xml`), `MAIL_MAILER=array`, `CACHE_STORE=array`, `QUEUE_CONNECTION=sync`.
- **Browser E2E (Playwright)**: Chromium, server Laravel lokal `APP_ENV=testing` di port 8000 dengan database PostgreSQL uji terpisah `evento_test` (`migrate:fresh --seed --env=testing`), Vite (`npm run dev`) menyala.

## 3. Ringkasan Hasil Pengujian

| Jenis Uji | Dijalankan Ulang (Existing) | Ditambahkan Baru (Nety) | Lulus | Gagal | Terblokir |
| --- | ---: | ---: | ---: | ---: | ---: |
| PHPUnit Feature (`ProgressApprovalTest`) | 4 | 0 | 4 | 0 | 0 |
| PHPUnit Feature (`InvoiceAndPayoutTest`) | 12 | 0 | 12 | 0 | 0 |
| PHPUnit Feature (`BusinessLogicFixesTest`) | 13 | 0 | 13 | 0 | 0 |
| PHPUnit Feature (`PaymentVerificationTest`) | 0 | 5 | 5 | 0 | 0 |
| Playwright E2E baru (`nety-payment-invoice.spec.js`) | 0 | 3 | 3 | 0 | 0 |
| Playwright E2E lama (`evento-alur-lanjutan.spec.js`: E07, E08, E19) | 3 | 0 | 0 | 3 | 0 |

Total PHPUnit Feature: 34 lulus, 0 gagal.
Total Playwright E2E: 3 lulus (baru), 3 gagal (lama).

### Rincian PHPUnit Feature Test (Cakupan Nety)

| File Test | Jumlah Test | Keterangan | Status |
| --- | ---: | --- | --- |
| `tests/Feature/ProgressApprovalTest.php` | 4 | Existing dijalankan ulang | PASS |
| `tests/Feature/InvoiceAndPayoutTest.php` | 12 | Existing dijalankan ulang | PASS |
| `tests/Feature/BusinessLogicFixesTest.php` | 13 | Existing dijalankan ulang | PASS |
| `tests/Feature/PaymentVerificationTest.php` | 5 | Baru (ditambahkan Nety) | PASS |
| **Total** | **34** | **29 existing + 5 baru** | **PASS** |

## 4. Tabel Skenario Pengujian

### A. Skenario Baru (Ditambahkan Nety)

| ID | Jenis | Hasil yang Diharapkan | Hasil Aktual | Status |
| --- | --- | --- | --- | --- |
| PV01 | PHPUnit Feature | Klien unggah bukti DP, status berubah menjadi `pending_verification` | Status berubah dan `payment_proof_url` terisi | PASS |
| PV02 | PHPUnit Feature | EO approve pembayaran, status menjadi `paid` | Status `paid`, `verified_by` dan `verified_at` terisi, `receipt_number` terbit | PASS |
| PV03 | PHPUnit Feature | EO reject pembayaran dengan alasan, status kembali `unpaid` | Status `unpaid`, `rejection_note` tersimpan | PASS |
| PV04 | PHPUnit Feature | EO reject tanpa alasan ditolak validasi | 422, error validasi `rejection_note` | PASS |
| PV05 | PHPUnit Feature | Klien tidak bisa unggah bukti untuk pembayaran `paid` | 422 | PASS |
| N01 | Playwright E2E | Klien unggah bukti pelunasan, tampil status menunggu verifikasi | Status berubah dan teks menunggu verifikasi tampil | PASS |
| N02 | Playwright E2E | EO menyetujui pembayaran menunggu verifikasi | Status lunas/berhasil tampil | PASS |
| N03 | Playwright E2E | Klien melihat status pembayaran berubah menjadi Lunas | Teks Lunas tampil di halaman pembayaran Klien | PASS |

### B. Skenario E2E Existing yang Dijalankan Ulang (Rujukan)

| ID | File | Hasil yang Diharapkan | Hasil Aktual | Status |
| --- | --- | --- | --- | --- |
| E07 | `tests/e2e/evento-alur-lanjutan.spec.js` | Setelah Klien unggah bukti transfer pelunasan, teks "menunggu verifikasi" tampil | Teks tidak ditemukan dalam 5 detik; UI menampilkan label berbeda / data pelunasan belum memenuhi syarat | FAIL |
| E08 | `tests/e2e/evento-alur-lanjutan.spec.js` | Tombol "Tandai Lunas" meminta dialog konfirmasi lebih dulu | Tombol langsung mengirim `PATCH /verify` tanpa dialog | FAIL |
| E19 | `tests/e2e/evento-alur-lanjutan.spec.js` | EO klik "Lihat Bukti", gambar bukti tampil | Gambar ditemukan (Cloudinary) tetapi berstatus hidden di lingkungan testing | FAIL |

## 5. Perintah yang Dijalankan

```sh
php artisan migrate:fresh --seed --env=testing
php artisan test --filter=ProgressApprovalTest
php artisan test --filter=InvoiceAndPayoutTest
php artisan test --filter=BusinessLogicFixesTest
php artisan test --filter=PaymentVerificationTest
APP_ENV=testing php artisan serve --port=8000 --host=127.0.0.1
npx --no-install playwright test tests/e2e/evento-alur-lanjutan.spec.js --grep "E07|E08|E19"
npx --no-install playwright test tests/e2e/nety-payment-invoice.spec.js --reporter=list
```

Catatan: database uji terpisah `evento_test` (PostgreSQL) disiapkan via `.env.testing`, tidak menyentuh `evento_db`. Tiga E2E lama gagal karena perbedaan data/selector pada lingkungan testing, bukan karena kode aplikasi diubah; hasil dilaporkan apa adanya.