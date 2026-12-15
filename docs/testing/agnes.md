# Dokumentasi Pengujian - Agnes

## 1. Identitas Pengujian

- Tester: Agnes Titania Kinanti
- Proyek: EVENTO
- Modul: Vendor
- Branch: `test/agnes-evento`
- Commit yang telah dibuat: `828d95e`, `41f0899`, `40dc4bf`
- Commit yang diuji: `41f0899`
- Tanggal dokumentasi: 15-12-2026
- Environment: Laravel, React, PostgreSQL, PHPUnit, Vitest, Playwright
- Database utama: `evento_db`

## 2. Riwayat Commit Agnes

Berikut merupakan riwayat commit yang berkaitan dengan pekerjaan pengujian Agnes pada branch `test/agnes-evento`.

1. **Commit 828d95e**

   Pesan commit: `test: tambah pengujian pembatasan akses invoice vendor`

   Keterangan: Menambahkan pengujian pembatasan akses vendor terhadap invoice milik Client.

2. **Commit 41f0899**

   Pesan commit: `test: tambah pengujian progres vendor`

   Keterangan: Menambahkan pengujian fitur progres pekerjaan vendor.

3. **Commit 40dc4bf**

   Pesan commit: `test: tambah pengujian E2E dan dokumentasi vendor Agnes`

   Keterangan: Menambahkan empat skenario pengujian E2E khusus Agnes dan dokumentasi hasil pengujian.

Ketiga commit tersebut telah dibuat pada branch `test/agnes-evento` dan dikirim ke repository GitHub melalui Pull Request #58 dengan tujuan branch `devel`.

## 3. Lingkup Pengujian

Pengujian berfokus pada:

1. Pengelolaan paket jasa vendor.
2. Tawaran pekerjaan vendor.
3. Pengiriman catatan progres pekerjaan.
4. Akses vendor terhadap data dan dokumen sesuai hak akses.

Pemeriksaan tambahan mencakup fasilitas foto paket dan foto progres.

Pengujian dilakukan dengan menjalankan beberapa pengujian yang telah tersedia di proyek serta menambahkan pengujian baru sesuai lingkup tugas Agnes.

Pengujian yang telah tersedia mencakup pengelolaan paket jasa vendor dan tawaran pekerjaan vendor. Sementara itu, pengujian baru yang ditambahkan Agnes berfokus pada pembatasan akses invoice vendor, pengiriman progres pekerjaan, dan skenario E2E khusus vendor.

## 4. Hasil Pengujian PHPUnit

Total: **80 PASS, 421 assertions, 0 FAIL**.

Hasil pengujian berdasarkan file:

- `InvoiceAndPayoutTest.php`: 12 PASS.
- `VendorPackageManagementTest.php`: 7 PASS.
- `EventVendorTest.php`: 48 PASS.
- `ProgressApprovalTest.php`: 4 PASS.
- `VendorProgressTest.php`: 9 PASS.

**Keterangan pengujian:**

Pengujian pada `VendorPackageManagementTest.php` merupakan pengujian yang telah tersedia di proyek dan dijalankan kembali oleh Agnes. Pengujian ini mencakup pengelolaan paket jasa vendor, seperti penambahan, perubahan, penghapusan, validasi data, serta pengelolaan foto paket. Hasilnya adalah 7 PASS dengan 45 assertions. Pengujian tersebut bukan pengujian baru yang ditambahkan oleh Agnes.

Pengujian tawaran pekerjaan vendor juga mencakup pengujian yang telah tersedia pada `EventVendorTest.php`, dengan hasil 48 PASS dan 274 assertions.

Adapun pengujian baru yang ditambahkan Agnes melalui PHPUnit adalah:

- Satu pengujian pembatasan akses vendor terhadap invoice milik Client pada `InvoiceAndPayoutTest.php`.
- Sembilan pengujian fitur progres pekerjaan vendor pada `VendorProgressTest.php`.

Dengan demikian, hasil pengujian PHPUnit merupakan gabungan antara pengujian yang telah tersedia di proyek dan pengujian baru yang ditambahkan Agnes. Pengujian yang dijalankan kembali tetap dicatat sebagai hasil pengujian, tetapi tidak diklaim sebagai pengujian yang dibuat sendiri oleh Agnes.

## 5. Hasil Pengujian Vitest

Total: **33 PASS**.

Hasil pengujian berdasarkan file:

- `vendorHelpers.test.js`: 15 PASS.
- `formatters.test.js`: 18 PASS.

Pengujian dilakukan untuk memeriksa fungsi bantuan pada modul Vendor dan fungsi pemformatan data pada frontend.

## 6. Hasil Pengujian Playwright - Agnes

File pengujian: `tests/e2e/agnes-vendor.spec.js`

Pengujian E2E khusus Agnes terdiri dari empat skenario:

1. **AG01 – Vendor login dan membuka halaman tawaran pekerjaan.** Hasil: PASS.
2. **AG02 – Vendor melihat pekerjaan aktif dan formulir progres.** Hasil: PASS.
3. **AG03 – Vendor mengirim catatan progres pekerjaan.** Hasil: PASS.
4. **AG04 – Vendor mengakses fasilitas unggah foto progres.** Hasil: PASS.

Total hasil pengujian: **4 PASS, 0 FAIL**.

Catatan: AG04 memeriksa ketersediaan input unggah gambar, belum melakukan upload foto sungguhan ke Cloudinary.

Selain itu, pengujian penerimaan tawaran pekerjaan E09 yang telah tersedia di proyek juga pernah dijalankan secara terpisah dan berhasil. Pengujian tersebut berbeda dari empat skenario E2E AG01–AG04 yang ditambahkan Agnes.

## 7. Pemeriksaan Fitur Foto Paket

Pemeriksaan kode menunjukkan:

- Formulir mendukung pemilihan beberapa foto sekaligus.
- Foto utama dan foto tambahan dikirim menggunakan FormData.
- Backend menerima foto utama melalui `image` dan foto tambahan melalui `images[]`.
- Backend memvalidasi file gambar dengan batas maksimal 2 MB per foto.
- Pengelolaan foto lama saat edit sudah tercakup dalam pengujian PHPUnit.

Pemeriksaan ini dilakukan melalui peninjauan kode dan pengujian pengelolaan foto yang sudah tersedia pada proyek.

## 8. Kesimpulan

Pengujian pada modul Vendor telah dilakukan menggunakan PHPUnit, Vitest, dan Playwright. Pengujian PHPUnit memperoleh 80 PASS dengan 421 assertions, pengujian unit frontend Vitest memperoleh 33 PASS, serta empat skenario E2E khusus Agnes berhasil dijalankan dengan hasil 4 PASS.

Pengujian mencakup pengelolaan paket jasa vendor, tawaran pekerjaan, pembatasan akses invoice, dan pengiriman progres pekerjaan. Pemeriksaan fitur foto paket juga telah dilakukan melalui peninjauan kode dan pengujian pengelolaan foto yang sudah tersedia.

Dokumentasi ini membedakan pengujian yang telah tersedia di proyek dengan pengujian baru yang ditambahkan Agnes agar hasil pekerjaan dan pengujian dapat dipertanggungjawabkan.