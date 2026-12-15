# Dokumentasi Pengujian - Agnes

## 1. Identitas Pengujian

- Tester: Agnes Titania Kinanti
- Proyek: EVENTO
- Modul: Vendor
- Branch: `test/agnes-evento`
- Commit yang telah dibuat: `828d95e`, `41f0899`
- Commit yang diuji: `41f0899`
- Tanggal dokumentasi: 15-12-2026
- Environment: Laravel, React, PostgreSQL, PHPUnit, Vitest, Playwright
- Database pengujian E2E: `evento_e2e_test`

## 2. Riwayat Commit Agnes

Berikut merupakan riwayat commit yang berkaitan dengan pekerjaan pengujian Agnes pada branch test/agnes-evento.

1. Commit 828d95e

Pesan commit:
test: tambah pengujian pembatasan akses invoice vendor

Keterangan: Menambahkan pengujian pembatasan akses vendor terhadap invoice milik Client.

2. Commit 41f0899

Pesan commit:
test: tambah pengujian progres vendor

Keterangan: Menambahkan pengujian fitur progres pekerjaan vendor.

Kedua commit tersebut telah dibuat dan disimpan sebelumnya. Pengujian E2E Agnes dan dokumentasi ini akan dimasukkan ke dalam commit berikutnya setelah proses pengujian dan dokumentasi selesai.

## 3. Lingkup Pengujian

Pengujian berfokus pada:
1. Pengelolaan paket jasa vendor.
2. Tawaran pekerjaan vendor.
3. Pengiriman catatan progres pekerjaan.
4. Akses vendor terhadap data dan dokumen sesuai hak akses.

Pemeriksaan tambahan mencakup fasilitas foto paket dan foto progres.

## 4. Hasil Pengujian PHPUnit

Total: **80 PASS, 421 assertions, 0 FAIL**.

| File pengujian | Hasil |
|---|---:|
| `InvoiceAndPayoutTest.php` | 12 PASS |
| `VendorPackageManagementTest.php` | 7 PASS |
| `EventVendorTest.php` | 48 PASS |
| `ProgressApprovalTest.php` | 4 PASS |
| `VendorProgressTest.php` | 9 PASS |
| **Total** | **80 PASS** |

Pengujian mencakup pengelolaan paket, validasi data, pembatasan akses vendor, serta proses progres pekerjaan dan invoice.

## 5. Hasil Pengujian Vitest

Total: **33 PASS**.

| File pengujian | Hasil |
|---|---:|
| `vendorHelpers.test.js` | 15 PASS |
| `formatters.test.js` | 18 PASS |
| **Total** | **33 PASS** |

## 6. Hasil Pengujian Playwright - Agnes

File: `tests/e2e/agnes-vendor.spec.js`

| ID | Skenario | Hasil |
|---|---|---|
| AG01 | Vendor login dan membuka halaman tawaran pekerjaan | PASS |
| AG02 | Vendor melihat pekerjaan aktif dan formulir progres | PASS |
| AG03 | Vendor mengirim catatan progres pekerjaan | PASS |
| AG04 | Vendor mengakses fasilitas unggah foto progres | PASS |

Total: **4 PASS, 0 FAIL**.

Catatan: AG04 memeriksa ketersediaan input unggah gambar, belum melakukan upload foto sungguhan ke Cloudinary.

## 7. Hasil Pengujian Playwright Seluruh Proyek

Perintah:
`npx playwright test`

- Total: 33 pengujian.
- PASS: 14.
- FAIL: 19.

Sebagian pengujian mengalami kendala pada proses login, registrasi, dan beberapa alur lanjutan. Hasil ini dicatat terpisah dari pengujian khusus Agnes dan tidak dianggap sebagai seluruh pengujian modul Agnes gagal.

## 8. Pemeriksaan Fitur Foto Paket

Pemeriksaan kode menunjukkan:
- Formulir mendukung pemilihan beberapa foto sekaligus.
- Foto utama dan foto tambahan dikirim menggunakan FormData.
- Backend menerima foto utama melalui `image` dan foto tambahan melalui `images[]`.
- Backend memvalidasi file gambar dengan batas maksimal 2 MB per foto.
- Pengelolaan foto lama saat edit sudah tercakup dalam pengujian PHPUnit.

Status upload beberapa foto baru ke Cloudinary secara langsung: **BELUM DIUJI**.

## 9. Fitur yang Belum Diverifikasi dalam Pengujian Ini

- Upload foto progres sungguhan ke Cloudinary.
- Upload beberapa foto paket baru secara langsung ke Cloudinary.
- Pengujian persetujuan Syarat dan Ketentuan secara khusus.
- Pengujian pengelolaan akun Client secara khusus.

Fitur tersebut tidak dinyatakan PASS karena belum ada hasil pengujian langsung yang memastikannya.

## 10. Kesimpulan

Pengujian yang telah dilakukan menunjukkan bahwa pengujian backend PHPUnit, pengujian unit frontend Vitest, dan empat skenario E2E khusus Agnes berhasil dijalankan dengan hasil PASS.

Pengujian seluruh proyek masih memiliki 19 kegagalan yang perlu ditinjau lebih lanjut. Fitur upload gambar ke Cloudinary dan beberapa fitur tambahan belum diverifikasi secara langsung.

Dokumentasi ini membedakan hasil pengujian yang berhasil, kendala pengujian, dan fitur yang belum diuji agar hasil pengujian dapat dipertanggungjawabkan.