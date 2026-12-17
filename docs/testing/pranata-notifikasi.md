# Pengujian notifikasi EVENTO

Pengujian ulang dilakukan pada 17 Desember 2026 untuk bagian Pranata. Kode yang diuji ada di branch lokal `fix/fix-rincian-notifikasi` pada commit `3f6d936`. Branch pembanding adalah `devel` pada commit `8fefe03`. Perbaikan Kotak Masuk merujuk ke [issue #82](https://github.com/PraNAtaP/evento-webapp/issues/82).

## Hasil pengujian

| Pengujian | Lulus | Gagal | Bukti |
| --- | ---: | ---: | --- |
| PHPUnit untuk notifikasi dan alur terkait | 81 | 0 | 379 asersi. Mencakup Kotak Masuk, isi email, akun, vendor, pembayaran, pembatalan, dan perubahan jadwal. |
| Playwright khusus #82 | 3 | 0 | Chromium membuka rincian acara, pembayaran, dan vendor dari Kotak Masuk. |
| Vitest frontend | 54 | 0 | Seluruh suite frontend. |
| Build Vite | 1 | 0 | Aset produksi berhasil dibuat. |

PHPUnit memakai SQLite in-memory. Pengujian email memeriksa pemicu, penerima, dan isi yang dirender secara lokal. Penerimaan email melalui SMTP produksi belum diuji. Playwright memakai respons API simulasi untuk memeriksa navigasi browser.

## Skenario utama

| Perubahan | Hasil yang diperiksa | Status |
| --- | --- | --- |
| Rincian acara dari Kotak Masuk | Rincian acara tetap terbuka saat penyimpanan status baca gagal. | Lulus |
| Rincian pembayaran | Notifikasi yang sudah dibaca masih membuka pembayaran yang tepat. | Lulus |
| Rincian vendor | Rincian vendor terbuka dari daftar notifikasi. | Lulus |
| Koreksi dua email pembayaran | Email tagihan DP dan pembayaran terverifikasi menampilkan nominal yang tersimpan. | Lulus |
| Koreksi dua email acara | Email penerimaan pesanan dan tawaran kerja vendor menampilkan lokasi acara yang tersimpan. | Lulus |
| Bukti pembayaran ditolak | Email ke klien memuat alasan dan tautan ke pembayaran. Percobaan penolakan ulang tidak mengirim email kedua. | Lulus |
| Jadwal acara berubah | Klien dan vendor yang sudah menerima tugas mendapat jadwal lama dan baru. Vendor dengan tawaran tertunda tidak menerima email. Simpan ulang jadwal yang sama tidak mengirim email. | Lulus |

## Pembanding pada branch devel

Suite PHP keseluruhan pada branch perbaikan mencatat **337 lulus dan 3 gagal**. Ketiga kasus yang gagal dijalankan ulang langsung pada `devel` commit `8fefe03` dan menghasilkan kegagalan yang sama.

| File pengujian | Penyebab kegagalan pada devel |
| --- | --- |
| `BusinessLogicFixesTest.php` | Data booking tanpa venue di tes belum menyertakan provinsi dan kota sesuai perubahan #81. |
| `EventCategoryTest.php` | Skenario batas hari booking belum menyertakan provinsi dan kota saat venue belum tersedia. |
| `VendorPackageManagementTest.php` | Tes masih mengharapkan harga paket Rp 0 ditolak. Aturan paket sekarang mengizinkannya sesuai #73. |

## Cara menjalankan ulang

Jalankan dari commit kode yang diuji.

```sh
vendor/bin/phpunit --filter 'AdminNotificationTest|NotificationMailContentTest|PaymentVerificationTest|EventRescheduleTest|CustomerRegistrationAndVerificationTest|VendorRegistrationAndApprovalTest|PasswordResetTest|CancellationRequestTest'
npm run build
npm test
PLAYWRIGHT_PORT=8019 npx playwright test tests/e2e/admin-notification-detail.spec.js --reporter=list
```
