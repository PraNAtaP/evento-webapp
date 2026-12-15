# Dokumentasi Pengujian - Nafisah

## 1. Identitas & Cakupan Pengujian

- **Penguji**: Nafisah Aliyah
- **Proyek**: EVENTO
- **Cakupan modul**: Kanban, penugasan vendor (Board Inspector & pemilihan paket vendor), perhitungan & pengiriman penawaran (termasuk regresi **BUG046**), Dashboard Analitik EO, serta smoke test landing page menuju login.
- **Acuan riwayat Git**:
  - `ea031e1` — menambahkan fitur untuk assign dan mengirim tawaran
  - `9b90f99` — assign vendor dan vendor masking
  - `92bdf7d` — edit style kanban and drag and drop kanban
  - `5e9111e` — dashboard analitik eo
  - `0bcbd48` — landing page awal
  - `40d9c8d` & `cfdd16e` (PR #59 `fix/kanban`, sudah tergabung di `devel` pada `b556f85`) — proteksi harga assign vendor (read-only mengikuti paket > Rp 0) dan Biaya Jasa EO per acara
- **Tanggal pengujian**: 15 Desember 2026
- **Branch pengujian**: `test/nafisah-evento` (dibuat dari `origin/devel`)
- **Commit kode aplikasi yang diuji**: `b556f85` (`Merge pull request #59 from PraNAtaP/fix/kanban`)

## 2. Lingkungan Uji

- **Backend / API Test (PHPUnit)**: PHP 8.5, Laravel, SQLite in-memory (`phpunit.xml`), `MAIL_MAILER=array`, `CACHE_STORE=array`, `QUEUE_CONNECTION=sync`.
- **Frontend Unit Test (Vitest)**: Vitest v4.1.12 untuk helper frontend (`vendorHelpers.js`, `formatters.js`).
- **Browser E2E (Playwright)**: Playwright dengan Chrome lokal (`channel: "chrome"`, headless `1280x800`), dijalankan terhadap server Laravel lokal (`http://127.0.0.1:8129`, `APP_ENV=local`, `MAIL_MAILER=array`, `CACHE_STORE=array`) yang terhubung ke database SQLite uji terpisah (`migrate:fresh --seed`) sehingga database utama lokal tidak berubah.

## 3. Ringkasan Hasil Pengujian

| Jenis Uji | Dijalankan Ulang (Existing) | Ditambahkan Baru (Nafisah) | Lulus | Gagal | Terblokir |
| --- | ---: | ---: | ---: | ---: | ---: |
| PHPUnit Unit (`tests/Unit`) | 1 | 0 | 1 | 0 | 0 |
| PHPUnit Feature (5 file cakupan) | 88 | 1 | 89 | 0 | 0 |
| Vitest (unit helper frontend) | 33 | 0 | 33 | 0 | 0 |
| Playwright E2E | 2 | 5 | 7 | 0 | 0 |

> **Catatan PHPUnit Unit**: `tests/Unit/ExampleTest.php` adalah tes contoh bawaan (1 PASS). Logika Kanban, penugasan vendor, perhitungan total penawaran, dan perpindahan status melibatkan route API, transaksi database, validasi `FormRequest`, dan koordinasi beberapa model, sehingga tepat diuji melalui PHPUnit Feature Test. Untuk fungsi murni di sisi frontend, pengujian unit dilakukan lewat Vitest (`vendorHelpers.test.js` 15 PASS dan `formatters.test.js` 18 PASS).

### Rincian PHPUnit Feature Test (Cakupan Nafisah)

| File Test | Jumlah Test | Assertions | Keterangan | Status |
| --- | ---: | ---: | --- | --- |
| `tests/Feature/BoardInspectorTest.php` | 13 | 56 | Existing dijalankan ulang | PASS |
| `tests/Feature/EventVendorTest.php` | 48 | 307 | 47 existing + **1 baru (regresi BUG046)** | PASS |
| `tests/Feature/KanbanTransitionTest.php` | 15 | 59 | Existing dijalankan ulang | PASS |
| `tests/Feature/ClientQuotationTest.php` | 8 | 35 | Existing dijalankan ulang | PASS |
| `tests/Feature/EventSummaryTest.php` | 5 | 76 | Existing dijalankan ulang | PASS |
| **Total** | **89** | **533** | **88 existing + 1 baru** | **PASS** |

## 4. Tabel Skenario Pengujian

### A. Skenario Baru & Regresi (Ditambahkan Nafisah)

| ID | Jenis | Hasil yang Diharapkan | Hasil Aktual | Status |
| --- | --- | --- | --- | --- |
| BUG046 (Feature) | PHPUnit Feature (`EventVendorTest`) | Paket Rp 0 ditolak saat assign; event dengan total Rp 0 / `eo_fee = 0` tidak bisa dikirim (`422`); setelah paket valid (`Rp 25.000.000`) diterima vendor dan `eo_fee` (`Rp 5.000.000`) diatur, penawaran terkirim ke `client_review` dan tampil di endpoint klien dengan total `Rp 30.000.000` | Validasi menolak paket Rp 0 (`package_id`), menolak kirim saat tanpa vendor/tanpa `eo_fee`, lalu berhasil mengirim dan mengembalikan `quotation_total: 30000000` & `eo_fee: "5000000.00"` di `/api/client/events/{event}` | PASS |
| NF01 | Playwright E2E (`nafisah-kanban-quotation.spec.js`) | Halaman landing (`/`) menampilkan heading `Evento`, klik `Masuk` mengarahkan ke `/login` dengan form email & kata sandi | Heading `Evento` tampil, klik `Masuk` berpindah ke `/login`, input email dan kata sandi tampil | PASS |
| NF02 | Playwright E2E (`nafisah-kanban-quotation.spec.js`) | EO membuka Kanban (`/admin/kanban`), membuka Board Inspector untuk `Pameran Industri Kreatif Jakarta 2027`, memilih vendor `Aroma Selera Catering` paket `Coffee Break & Pastry Set`, harga tampil read-only (tanpa input edit harga), lalu tersimpan ke daftar vendor | Modal pemilih vendor menampilkan harga paket secara read-only (`#vendor-price` tidak ada), setelah klik `Simpan`, vendor dan paket muncul pada daftar vendor Board Inspector | PASS |
| NF03 / BUG046 | Playwright E2E (`nafisah-kanban-quotation.spec.js`) | Saat `eo_fee = 0`, tombol `Kirim penawaran ke klien` nonaktif dengan pesan blocker `Biaya jasa EO wajib diatur lebih dari Rp 0.`, dan input `0` ditolak validasi form tanpa memanggil API | Tombol kirim dalam kondisi disabled, pesan blocker tampil, dan input `0` ditolak validasi native (`validity.valid === false`) tanpa request `/eo-fee` berhasil | PASS |
| NF04 | Playwright E2E (`nafisah-kanban-quotation.spec.js`) | Setelah vendor menerima tawaran, EO menyimpan Biaya Jasa EO `Rp 5.000.000`, mengirim penawaran lewat modal konfirmasi, lalu Klien (`client@evento.test`) melihat acara `Pameran Industri Kreatif Jakarta 2027` di `/client/offers` lengkap dengan baris Biaya Jasa EO dan total penawaran > Rp 0 | Biaya EO tersimpan, modal menampilkan Subtotal Paket Vendor + Biaya Jasa EO `Rp 5.000.000`, penawaran terkirim, dan portal Klien `/client/offers` menampilkan acara beserta Biaya Jasa EO `Rp 5.000.000` dan total valid bukan `Rp 0` | PASS |
| NF05 | Playwright E2E (`nafisah-kanban-quotation.spec.js`) | EO membuka `/admin/dashboard` dan melihat judul `Dashboard Analitik` beserta metrik `Pendapatan Selesai Diakui` dan `Kas Masuk Terverifikasi` | Halaman `/admin/dashboard` tampil normal beserta kartu `Pendapatan Selesai Diakui` dan `Kas Masuk Terverifikasi` | PASS |

### B. Skenario E2E Existing yang Dijalankan Ulang (Rujukan)

| ID | File | Hasil yang Diharapkan | Hasil Aktual | Status |
| --- | --- | --- | --- | --- |
| Core #1 | `tests/e2e/evento-core-flow.spec.js` | Akses landing page `/`, klik `Masuk` menuju `/login`, logo dan form login tampil | Landing page tampil dan tombol `Masuk` mengarahkan ke `/login` dengan logo & form lengkap | PASS |
| Core #5 | `tests/e2e/evento-core-flow.spec.js` | EO login, membuka Dashboard Analitik, dropdown Kotak Masuk Notifikasi, Papan Kanban, dan halaman Review Vendor | Seluruh halaman EO (`/admin/dashboard`, `/admin/kanban`, `/admin/vendors`) dan dropdown notifikasi tampil tanpa error | PASS |

## 5. Perintah yang Dijalankan

```powershell
# 1. PHPUnit Unit & Feature (cakupan Nafisah)
php artisan test --compact --testsuite Unit
php artisan test --compact tests/Feature/BoardInspectorTest.php tests/Feature/EventVendorTest.php tests/Feature/KanbanTransitionTest.php tests/Feature/ClientQuotationTest.php tests/Feature/EventSummaryTest.php

# 2. Frontend Unit Test (Vitest)
npm.cmd test

# 3. Persiapan DB uji SQLite terpisah & server lokal untuk Playwright E2E
$env:APP_ENV="local"; $env:APP_URL="http://127.0.0.1:8129"; $env:DB_CONNECTION="sqlite"; $env:DB_DATABASE="$qa\test.sqlite"; $env:DB_URL=""; $env:MAIL_MAILER="array"; $env:CACHE_STORE="array"; $env:QUEUE_CONNECTION="sync"
php artisan migrate:fresh --seed --force
php artisan serve --host=127.0.0.1 --port=8129

# 4. Playwright E2E (skenario baru Nafisah + rujukan existing)
npx.cmd playwright test --config "$qa\playwright.config.mjs" nafisah-kanban-quotation.spec.js --output "$qa\artifacts"
npx.cmd playwright test --config "$qa\playwright.config.mjs" evento-core-flow.spec.js --grep "1\. Akses halaman awal|5\. Login EO Admin" --output "$qa\artifacts-ref"
```

*(Konfigurasi sementara `$qa\playwright.config.mjs` dan file `$qa\test.sqlite` disimpan di luar repository sehingga tidak mengotori working tree maupun mengubah `playwright.config.js` proyek).*
