# Radar Pinjol

> Visualisasi dan analisis spasial pinjaman online berizin di 38 provinsi Indonesia sepanjang 2025, dengan data resmi dari Otoritas Jasa Keuangan (OJK).

🌐 Demo: https://radar-pinjol.vercel.app/

## Isi Dashboard

- Chart 1: Line chart tren, menampilkan TWP90 atau outstanding per bulan untuk nasional, Jawa, luar Jawa, dan DKI Jakarta (otomatis menyesuaikan dengan filter provinsi/wilayah/risiko aktif), dilengkapi tombol penghalusan Moving Average 3 bulan (MA3) dan penanda vertikal bulan aktif yang bergeser halus
- Chart 2: Stacked bar chart porsi, membandingkan porsi pinjaman dan pinjaman macet per wilayah maupun terhadap provinsi/kelompok yang difilter dengan transisi morphing halus antarbulan
- Chart 3: Bar chart 10 provinsi teratas berdasarkan outstanding atau TWP90
- Chart 4: Scatter plot hubungan outstanding (skala logaritmik) dan TWP90 di 38 provinsi, dilengkapi garis rata-rata nasional dan koefisien korelasi log-log (r)
- Peta: choropleth interaktif sebaran TWP90 atau outstanding di 38 provinsi
- Tabel & Insight: tabel 38 provinsi yang dapat diurutkan serta kartu Insight Utama dinamis yang menyoroti temuan paling relevan untuk periode dan filter aktif
- Pop-up Informasi Detail: klik elemen pada peta, grafik batang, scatter plot, tabel, maupun hasil pencarian langsung membuka pop-up detail wilayah (siluet peta datar dengan warna sesuai skala peta di bagian atas, indikator kunci dan grafik tren 12 bulan di bagian bawah); klik pada grafik tren dan porsi membuka pop-up ringkasan bulan atau kelompok wilayah
- Navigasi & Filter: navigasi atas di sebelah judul tetap tersedia disertai tombol lingkaran melayang di kanan bawah yang membuka navbar pill di tengah bawah, pencarian cepat provinsi/bulan, serta filter periode, wilayah, provinsi, dan risiko TWP90 yang tersinkronisasi ke seluruh visualisasi
- Animasi: tombol kaca melayang **Eksplor Data** di tengah bawah (naik otomatis di atas navbar filter saat dibuka) dengan *outline progress bar* jeda antarbulan (~2,75 detik/bulan) yang menampilkan periode aktif dan kembali ke periode awal pilihan pengguna setelah Desember, angka KPI count-up, animasi CSS fade-in kartu, dan entrance Chart.js

## Sumber Data

- Nama dataset: Statistik LPBBTI Desember 2025, Tabel 9, Otoritas Jasa Keuangan
- URL sumber: https://ojk.go.id/id/kanal/iknb/data-dan-statistik/fintech/default.aspx
- Cakupan: 38 provinsi, Januari sampai Desember 2025 (456 baris provinsi per bulan)

| Variabel | Arti | Satuan |
|---|---|---|
| Outstanding | Sisa pinjaman yang belum lunas | Miliar rupiah |
| Rekening aktif | Jumlah rekening penerima pinjaman aktif | Rekening |
| TWP90 | Porsi pinjaman yang menunggak lebih dari 90 hari | Persen |

Data hanya mencakup 95 penyelenggara berizin OJK, tidak termasuk pinjol ilegal. Pilihan "Keseluruhan 2025" menampilkan rata-rata 12 bulan, dan rata-rata TWP90 dibobot dengan outstanding.

## Cara Jalankan di Lokal

Buka `index.html` langsung di browser, atau jalankan server statis sederhana (misalnya Live Server di VS Code atau `python -m http.server 8080`). Perlu koneksi internet untuk memuat Chart.js, Leaflet, dan font.

## Struktur File

```
radar-pinjol/
├── index.html   halaman utama
├── style.css    tampilan
├── app.js       logika grafik, peta, filter, animasi halus, pop-up detail, navigasi, dan tabel
├── data.js      data OJK per provinsi per bulan
├── peta.js      batas 38 provinsi (GeoJSON)
└── README.md
```

## Teknologi

- Chart.js 4.4.9 (visualisasi grafik)
- Leaflet 1.9.4 (peta choropleth)
- HTML + CSS + JavaScript
- Vercel (deployment)

## Anggota

- Aprilianza Muhammad Yusup (103012300025)
- Muhammad Irgiansyah (103012300039)
- Arfian Ghifari Mahya (103012300337)
- Jeany Ferliza Nayla (103012300357)
- Bill Stephen Sembiring (103012330197)
