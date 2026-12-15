# Hasil pengujian Pranata

Penguji tercatat: Pranata Putrandana. Pengujian dijalankan dengan bantuan Codex pada 15 Desember 2026 di branch `test/pranata-evento`. Kode aplikasi yang diuji berasal dari `devel` commit `3441c54`. Skenario Playwright yang diperbarui ada di commit `7b67143` dan `efb9965`.

## Lingkungan dan hasil

PHPUnit memakai SQLite in-memory. Vitest menjalankan tes fungsi frontend. Playwright berjalan di Chromium dengan server Laravel lokal, PostgreSQL khusus pengujian yang diisi data contoh, penyimpanan sementara, dan mailer array. Tes fitur memakai mail fake untuk memeriksa isi email. Pengiriman email sungguhan tidak diperiksa.

| Pengujian | Lulus | Gagal | Terblokir |
| --- | ---: | ---: | ---: |
| PHPUnit Unit | 1 | 0 | 0 |
| PHPUnit Feature | 305 | 0 | 0 |
| Vitest | 33 | 0 | 0 |
| Playwright, skenario bagian Pranata | 7 | 0 | 0 |

PHPUnit Unit adalah tes contoh bawaan. Validasi pesanan, autentikasi, dan notifikasi diperiksa lewat feature test karena memakai route, database, atau layanan email. Angka Playwright hanya mencakup skenario pada tabel berikut.

## Skenario

| ID | Hasil yang diharapkan | Hasil aktual | Status |
| --- | --- | --- | --- |
| E01 | EO masuk ke dashboard lalu bisa keluar | Dashboard EO tampil dan keluar mengembalikan pengguna ke formulir masuk | PASS |
| E01b Klien | Klien masuk ke dashboard Klien | Browser diarahkan ke dashboard Klien | PASS |
| E01b Vendor | Vendor masuk ke dashboard Vendor | Browser diarahkan ke dashboard Vendor | PASS |
| E02 | Pendaftar diarahkan ke verifikasi email | Halaman verifikasi tampil dengan email uji yang baru | PASS |
| E05 / BUG048 | Alasan kosong atau spasi dicegah. Alasan valid tersimpan | Form mencegah pengiriman kosong, menampilkan pesan untuk spasi, lalu menampilkan alasan yang valid pada tab Ditolak | PASS |
| E15 | Permintaan pemulihan kata sandi memberi konfirmasi | Halaman menampilkan konfirmasi instruksi pemulihan | PASS |
| E17 | Tombol tampilkan kata sandi bisa dipakai berulang | Kolom di halaman masuk dan daftar berganti antara teks dan kata sandi | PASS |
| BUG048 (feature) | Alasan tidak valid tidak mengubah pesanan. Penolakan valid menjadwalkan email | Respons validasi muncul, status tetap berupa permintaan, dan email dijadwalkan untuk penolakan dengan alasan | PASS |
| BUG051 (feature) | Nama acara muncul pada notifikasi, subjek, dan isi email tagihan | Tes persetujuan penawaran menemukan nama acara pada ketiganya | PASS |

BUG048 dan BUG051 sudah mempunyai perbaikan di `devel`. Pengujian ini tidak memerlukan perubahan pada kode aplikasi. Tes penolakan sebelumnya diperkuat karena menunggu respons yang kosong saja bisa membuatnya lulus tanpa membuktikan validasi formulir. Percobaan awal E2E juga sempat terhambat oleh aset HTTPS pada server HTTP. Pengulangan menggunakan `APP_ENV=local` dengan database uji yang terpisah.

## Perintah yang dijalankan

```sh
vendor/bin/phpunit
vendor/bin/phpunit --testsuite Unit
vendor/bin/phpunit --testsuite Feature
npm test
npx --no-install playwright test --config "$qa/playwright.config.mjs" evento-alur-lanjutan --grep 'E01|E02\.|E05\.|E15\.|E17\.' --output "$qa/final"
```

`$qa` adalah direktori sementara untuk database, penyimpanan, dan artefak pengujian. Konfigurasi sementara memakai konfigurasi Playwright proyek dengan `baseURL` diarahkan ke server uji di `127.0.0.1:8128` dan `webServer` bawaan dinonaktifkan karena server sudah berjalan. Siapkan data awal yang baru di database pengujian sebelum mengulang E05 karena skenario itu mengubah status pesanan contoh.
