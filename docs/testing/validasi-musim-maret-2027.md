# Validasi Kategori Curah Hujan terhadap Prediksi BMKG (Maret 2027)

Tanggal pengujian: 17 Desember 2026
Fitur yang diuji: Perkiraan musim (`SeasonalForecastService`, endpoint `/api/musim`)

## 1. Tujuan

Mengukur seberapa sesuai kategori curah hujan yang dihasilkan aplikasi dengan prediksi curah hujan bulanan resmi BMKG untuk Maret 2027.

## 2. Metode

- Sumber data aplikasi: Open-Meteo Seasonal Forecast API (ensemble mean), diolah menjadi estimasi curah hujan bulanan (mm/bulan) dari rata-rata harian pada jendela ±15 hari di sekitar tanggal acara.
- Kategori aplikasi: Rendah (< 100 mm), Menengah (100 sampai < 300), Tinggi (300 sampai < 500), Sangat Tinggi (≥ 500). Mengacu pada klasifikasi curah hujan bulanan BMKG.
- Pembanding: Prediksi Curah Hujan Kumulatif Bulanan Deterministik BMKG
  - URL: https://www.bmkg.go.id/iklim/prediksi-hujan-bulanan/curah-hujan-deterministik/3
  - Tanggal akses: 17 Desember 2026
- Kota yang diuji: Jakarta, Makassar, Medan, Jayapura, Kupang, Pontianak (iklim berbeda-beda).
- Tanggal acara yang dimasukkan: 1 Maret 2027 (jendela ±15 hari mencakup sebagian Februari).

## 3. Hasil

| Kota | Koordinat | mm/bulan (aplikasi) | Kategori aplikasi | Kategori BMKG | Cocok? |
|---|---|---|---|---|---|
| Jakarta | -6.2, 106.85 | 286 | Menengah | Menengah (Jakarta Selatan: Tinggi) | Ya |
| Makassar | -5.15, 119.41 | 507 | Tinggi | Tinggi | Ya |
| Medan | 3.59, 98.67 | 115 | Menengah | Rendah | Tidak (selisih 1 kelas) |
| Jayapura | -2.53, 140.72 | 215 | Rendah | Rendah | Ya |
| Kupang | -10.17, 123.60 | 119 | Menengah | Menengah | Ya |
| Pontianak | -0.03, 109.33 | 345 | Tinggi | Tinggi | Ya |

## 4. Ringkasan

- Cocok persis: 5 dari 6 kota (83%) untuk tanggal 1 Maret 2027.
- Selisih satu kelas: 1 kota (Medan).

## 5. Analisis ketidaksesuaian (Medan)

- Nilai aplikasi untuk Medan: 115 mm/bulan (batas Rendah/Menengah = 100 mm).
- Kemungkinan penyebab:
  - Jendela ±15 hari pada tanggal 1 Maret mencakup sebagian Februari, sedangkan BMKG menilai Maret utuh.
  - Model berbeda: BMKG memakai modelnya sendiri, aplikasi memakai ECMWF SEAS5 melalui Open-Meteo.
  - Skala spasial berbeda: BMKG per kabupaten/kota, aplikasi per titik pada grid sekitar 36 km.
  - Rata-rata ensemble cenderung menghaluskan nilai ekstrem.

## 6. Keterbatasan

- Sampel kecil (6 kota, 1 bulan), sehingga ini validasi awal, bukan ukuran akurasi final.
- Yang diukur adalah kesesuaian dengan prediksi BMKG, bukan dengan curah hujan yang benar-benar terjadi.
- Aplikasi menyajikan perkiraan berbasis aturan (bukan machine learning) sebagai informasi pendukung pemilihan venue.

## 7. Langkah lanjutan

- Perbanyak kota dan bulan.
- Backtesting terhadap data historis (Open-Meteo Historical Weather API) setelah bulan yang diprediksi berlalu.
- Bandingkan dengan baseline sederhana (kategori yang paling umum untuk bulan dan kota yang sama).
