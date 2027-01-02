# Radar Pinjol

> Visualisasi dan analisis spasial pinjaman online berizin di 38 provinsi Indonesia sepanjang 2025, dengan data dari Otoritas Jasa Keuangan (OJK).

🌐 Demo: [ISI URL SETELAH DEPLOY]

## Isi Dashboard

- Chart 1: Line chart tren, menampilkan TWP90 atau outstanding per bulan untuk nasional, Jawa, luar Jawa, dan DKI Jakarta
- Chart 2: Stacked bar chart porsi, membandingkan porsi pinjaman dan pinjaman macet per wilayah
- Chart 3: Bar chart 10 provinsi dengan outstanding terbesar
- Chart 4: Scatter plot hubungan outstanding dan TWP90 di 38 provinsi
- Peta: sebaran TWP90 atau outstanding per provinsi
- Tabel: outstanding, rekening aktif, dan TWP90 tiap provinsi
- Fitur interaktif: tooltip, filter periode (keseluruhan 2025 atau per bulan), pilihan ukuran di grafik tren dan peta, legenda tren yang bisa diklik, dan tabel yang bisa diurutkan
- Animasi: angka ringkasan menghitung naik, grafik muncul saat digulir, dan peta yang bisa diputar dari Januari sampai Desember

## Sumber Data

- Nama dataset: Statistik LPBBTI Desember 2025, Tabel 9, Otoritas Jasa Keuangan
- URL sumber: https://ojk.go.id/id/kanal/iknb/data-dan-statistik/fintech/default.aspx
- Cakupan: 38 provinsi, Januari sampai Desember 2025 (456 baris provinsi per bulan)

| Variabel | Arti | Satuan |
|---|---|---|
| Outstanding | Sisa pinjaman yang belum lunas | Miliar rupiah |
| Rekening aktif | Jumlah rekening penerima pinjaman aktif | Rekening |
| TWP90 | Porsi pinjaman yang menunggak lebih dari 90 hari | Persen |

Data hanya mencakup penyelenggara berizin OJK, tidak termasuk pinjol ilegal. Pilihan "Keseluruhan 2025" menampilkan rata-rata 12 bulan. Rata-rata TWP90 dibobot dengan outstanding.

## Cara Jalankan di Lokal

Buka `index.html` langsung di browser, atau pakai Live Server di VS Code. Perlu koneksi internet untuk memuat Chart.js, Leaflet, dan font.

## Struktur File

```
radar-pinjol/
├── index.html   halaman utama
├── style.css    tampilan
├── app.js       logika grafik, peta, filter, dan tabel
├── data.js      data OJK per provinsi per bulan
├── peta.js      batas 38 provinsi (GeoJSON)
└── README.md
```

## Teknologi

- Chart.js 4.4.9 (grafik)
- Leaflet 1.9.4 (peta)
- HTML + CSS + JavaScript
- Vercel (deployment)

## Anggota

- Aprilianza Muhammad Yusup (103012300025)
- Muhammad Irgiansyah (103012300039)
- Arfian Ghifari Mahya (103012300337)
- Jeany Ferliza Nayla (103012300357)
- Bill Stephen Sembiring (103012330197)
