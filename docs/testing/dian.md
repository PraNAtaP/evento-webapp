# Dokumentasi Pengujian - Dian

## 1. Identitas & Cakupan Pengujian

- **Penguji**: Dian (`dianmitha89031@gmail.com`)
- **Proyek**: EVENTO
- **Cakupan modul**: Smart Calendar, booking (validasi batas H-min per kategori, tanggal terisi, rentang multi-hari, booking manual oleh EO), sinkronisasi pesanan masuk, perubahan jadwal (*reschedule*), dan pembatalan acara oleh EO (di luar alur penolakan pesanan dengan alasan yang dikerjakan Pranata).
- **Acuan riwayat Git**:
  - `6337f6d` — `feat(client): implement multi-day range selection in smart calendar`
  - `28f6d26` — `test(category): tambah feature test untuk CRUD kategori dan validasi batas hari booking`
  - `082362c` — `feat(eo): add smart calendar page for manual bookings and read-only date inspection`
  - `41a931b` — `feat(orders): sync manual eo calendar bookings and rescheduled dates in incoming orders`
  - `611f695` — `feat(kanban): add event reschedule calendar picker with light theme in board inspector`
  - `1374b97` — `feat(kanban,client): implement eo cancellation modal and read-only client lock banner`
- **Tanggal pengujian**: 15 Desember 2026
- **Branch pengujian**: `test/dian-evento` (dibuat dari `origin/devel`)
- **Commit kode aplikasi yang diuji**: `7bb3698` (`origin/devel`)

## 2. Lingkungan Uji

- **Backend / API Test (PHPUnit)**: PHP 8.5, Laravel, PHPUnit 12.5, SQLite in-memory (`phpunit.xml`), `MAIL_MAILER=array`, `CACHE_STORE=array`, `QUEUE_CONNECTION=sync`.
- **Frontend Unit Test (Vitest)**: Vitest v4.1.12 untuk helper frontend murni (`BookingCalendar.jsx`, `formatters.js`, `vendorHelpers.js`).
- **Browser E2E (Playwright)**: Playwright 1.65 (Chromium) terhadap server Laravel lokal (`http://127.0.0.1:8001` via `--env=testing`) yang terhubung ke database PostgreSQL khusus pengujian (`evento_e2e_test`, port `5433`, di-reset dengan `php artisan migrate:fresh --seed --env=testing`) sehingga database utama lokal (`evento_db`) tidak tersentuh.

## 3. Ringkasan Hasil Pengujian

| Jenis Uji | Dijalankan Ulang (Existing) | Ditambahkan Baru (Dian) | Lulus | Gagal | Terblokir |
| --- | ---: | ---: | ---: | ---: | ---: |
| PHPUnit Unit (`tests/Unit`) | 1 | 0 | 1 | 0 | 0 |
| PHPUnit Feature (7 file cakupan Dian) | 74 | 2 | 76 | 0 | 0 |
| PHPUnit Feature (seluruh suite) | 319 | 2 | 321 | 0 | 0 |
| Vitest (unit helper frontend) | 33 | 9 | 42 | 0 | 0 |
| Playwright E2E (skenario baru `dian-smart-calendar-booking.spec.js`) | 0 | 4 | 4 | 0 | 0 |
| Playwright E2E (skenario lama terkait di `evento-alur-lanjutan.spec.js`: `E03`, `E11`, `E14`) | 3 | 0 | 2 | 1 | 0 |

> **Catatan PHPUnit Unit**: `tests/Unit/ExampleTest.php` adalah tes contoh bawaan (1 PASS). Logika booking, batas H-min kategori, Smart Calendar EO, *reschedule*, dan pembatalan oleh EO melibatkan route API, validasi `FormRequest`, transaksi database, serta sinkronisasi antar-endpoint sehingga tepat diuji melalui **PHPUnit Feature Test**. Untuk fungsi murni di sisi frontend Smart Calendar (`CATEGORY_CONFIG`, `formatDateToYMD`, `formatDateToDMY`, `checkRangeOverlap`, `generateWhatsAppUrl`), pengujian unit dilakukan lewat **Vitest** pada `resources/js/components/client/BookingCalendar.test.js` (9 tes baru, seluruhnya PASS).

### Rincian PHPUnit Feature Test (Cakupan Dian)

| File Test | Jumlah Test | Keterangan | Status |
| --- | ---: | --- | --- |
| `tests/Feature/EventCategoryTest.php` | 12 | Existing dijalankan ulang (CRUD kategori & validasi batas H-min dinamis) | PASS |
| `tests/Feature/BookingTest.php` | 15 | Existing dijalankan ulang (booking klien, batas H-min, bentrok tanggal, multi-hari) | PASS |
| `tests/Feature/AdminSmartCalendarTest.php` | 6 | 5 existing + **1 baru** (sinkronisasi booking manual EO ke Pesanan Masuk & pelepasan tanggal kalender setelah dibatalkan EO) | PASS |
| `tests/Feature/AdminEventOrderIndexTest.php` | 3 | Existing dijalankan ulang (daftar & filter pesanan masuk EO) | PASS |
| `tests/Feature/EventRescheduleTest.php` | 17 | 16 existing + **1 baru** (sinkronisasi tanggal baru hasil reschedule ke Smart Calendar EO, booked-dates klien, dan detail acara) | PASS |
| `tests/Feature/CancellationRequestTest.php` | 10 | Existing dijalankan ulang (kebijakan & alur pembatalan acara) | PASS |
| `tests/Feature/BoardInspectorTest.php` | 13 | Existing dijalankan ulang (detail acara & kontrol Board Inspector) | PASS |
| **Total Cakupan Dian** | **76** | **74 existing + 2 baru (355 assertions)** | **PASS** |

## 4. Tabel Skenario Pengujian

### A. Skenario Playwright E2E (Baru & Lama Terkait)

| ID | Jenis | Hasil yang diharapkan | Hasil aktual | Status |
| --- | --- | --- | --- | --- |
| `DN01` | E2E (Baru) | Klien melihat batas H-min dinamis (Wedding H-60 berubah ke Birthday H-14) dan tanggal sebelum batas H-min / terisi berstatus `disabled` | Badge batas minimal berubah dari H-60 ke H-14 dan tile tanggal di bawah batas H-min tampil `disabled` di kalender | PASS |
| `DN02` | E2E (Baru) | EO membuka Smart Calendar, membuat booking manual tanpa batas H-min, pesanan tampil di Pesanan Masuk (`/admin/orders`), dan tanggal terisi membuka panel *Detail Acara (Read-Only)* | Booking tersimpan (HTTP 201), muncul di `/admin/orders`, tile tanggal berubah menjadi terisi (`.react-calendar__tile--booked`) dan menampilkan *Detail Acara (Read-Only)* saat diklik | PASS |
| `DN03` | E2E (Baru) | EO menerima pesanan manual, membuka Board Inspector di Kanban, mengubah jadwal via *Reschedule Tanggal*, lalu tanggal baru tampil di detail acara dan Smart Calendar (tanggal lama terlepas) | Reschedule berhasil (HTTP 200), tanggal baru tampil di Board Inspector & Smart Calendar, serta tanggal lama tidak lagi ada di `booked_dates` | PASS |
| `DN04` | E2E (Baru) | EO membuka modal *Batalkan Acara* (tombol konfirmasi nonaktif saat alasan kosong), mengisi alasan valid, status acara menjadi dibatalkan, dan tanggal kembali bebas di Smart Calendar | Tombol konfirmasi nonaktif saat alasan kosong; setelah alasan diisi & dikonfirmasi (HTTP 200), banner *Acara Ini Telah Dibatalkan* tampil dan tanggal terlepas dari `booked_dates` | PASS |
| `E11` | E2E (Existing) | EO dapat menambahkan kategori acara baru di `/admin/categories` | Kategori *Pameran Seni* berhasil ditambahkan dan tampil di daftar | PASS |
| `E14` | E2E (Existing) | EO dapat memasukkan pesanan manual lewat Smart Calendar | Pesanan manual *Acara Manual E2E* berhasil disimpan dengan notifikasi sukses | PASS |
| `E03` | E2E (Existing) | Klien mengajukan acara baru dari kalender pada tanggal 20 | Gagal menyimpan karena skrip lama men-hardcode tanggal `20` (`2027-02-20`) yang pada data seeder saat ini sudah terisi; aplikasi justru menampilkan validasi *"Tanggal sudah terisi"* dengan benar | FAIL |

> **Catatan `E03` (Existing)**: Kegagalan `E03` berasal dari skrip lama `tests/e2e/evento-alur-lanjutan.spec.js` yang men-hardcode angka tanggal `20` sebelum daftar tanggal terisi selesai dimuat, sementara tanggal `2027-02-20` pada data seeder memang sudah terisi. Tidak ada bug pada aplikasi; validasi bentrok jadwal bekerja sesuai rancangan. Sesuai ruang lingkup, skrip lama milik tim tidak diubah.

### B. Skenario Baru PHPUnit Feature & Vitest Unit

| ID | Jenis | Hasil yang diharapkan | Hasil aktual | Status |
| --- | --- | --- | --- | --- |
| `FT-RS17` | PHPUnit Feature (Baru) | Setelah reschedule ke rentang multi-hari, tanggal lama dilepas dan tanggal baru diblokir di `/api/admin/smart-calendar`, `/api/bookings/booked-dates`, serta tampil di `/api/events/{id}` | Seluruh endpoint langsung mencerminkan tanggal baru dan melepas tanggal lama | PASS |
| `FT-SC06` | PHPUnit Feature (Baru) | Booking manual EO muncul di `/api/admin/orders?status=request` & Smart Calendar, lalu setelah dibatalkan EO lewat `/api/events/{id}/cancel`, tanggal kembali bebas di Smart Calendar dan status detail acara menjadi `cancelled` | Pesanan manual tersinkronisasi di Pesanan Masuk & Smart Calendar, lalu tanggal bebas kembali setelah dibatalkan EO | PASS |
| `VT-BC01..09` | Vitest Unit (Baru) | Helper kalender (`CATEGORY_CONFIG`, `formatDateToYMD`, `formatDateToDMY`, `checkRangeOverlap` termasuk rentang terbalik & bentrok, `generateWhatsAppUrl`) mengembalikan hasil valid dan menangani input kosong/tidak valid | 9/9 unit test pada `BookingCalendar.test.js` lulus | PASS |

## 5. Perintah yang Dijalankan

```powershell
# Persiapan database uji terpisah & aset frontend
php artisan migrate:fresh --seed --env=testing
npm.cmd run build

# PHPUnit (Unit, cakupan Dian, dan seluruh Feature suite)
vendor\bin\phpunit --testsuite Unit
vendor\bin\phpunit tests/Feature/EventCategoryTest.php tests/Feature/BookingTest.php tests/Feature/AdminSmartCalendarTest.php tests/Feature/AdminEventOrderIndexTest.php tests/Feature/EventRescheduleTest.php tests/Feature/CancellationRequestTest.php tests/Feature/BoardInspectorTest.php
vendor\bin\phpunit --testsuite Feature

# Format PHP (Pint)
vendor\bin\pint --dirty --format agent

# Vitest (Frontend Unit Test)
npm.cmd test

# Playwright E2E (skenario baru bagian Dian)
php artisan migrate:fresh --seed --env=testing
npx.cmd playwright test tests/e2e/dian-smart-calendar-booking.spec.js

# Playwright E2E (skenario lama terkait pada evento-alur-lanjutan.spec.js)
php artisan migrate:fresh --seed --env=testing
node ./node_modules/@playwright/test/cli.js test tests/e2e/evento-alur-lanjutan.spec.js --grep "E03\.|E11\.|E14\."
```
