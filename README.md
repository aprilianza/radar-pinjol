# Radar Pinjol

> Dashboard visualisasi dan analisis spasial pinjaman online (LPBBTI) berizin OJK di 38 provinsi Indonesia sepanjang 2025, terintegrasi dari 12 tabel resmi Statistik LPBBTI Otoritas Jasa Keuangan (OJK).

🌐 Demo: https://radar-pinjol.vercel.app *(sesuaikan URL publik setelah deploy ke Vercel)*

## Isi Dashboard

- **Headbar & "Eksplor Seluruh Data"**: Logo vektor modern tanpa latar (*radar-pin pulse* di `favicon.svg` + headbar) bersama tombol **`▶ Eksplor Seluruh Data`** dan pemilih bulan langsung (ganti bulan tanpa menghentikan animasi) di samping status 95 penyelenggara berizin OJK.
- **Hero Atas-Bawah & Peta Radar Mandiri**: Headline terpusat dengan ruang lega, peta SVG 38 provinsi Indonesia berukuran besar tanpa bingkai (*frameless*) yang beranimasi mandiri (`Keseluruhan 2025` lalu `Januari` sampai `Desember 2025`), indikator `RADAR OTOMATIS` tanpa latar di tengah atas peta, serta kartu sorotan risiko tertinggi yang meluncur mengikuti titik merah pada peta.
- **Panel Filter Terpadu & Pencarian Live Interaktif**: Pencarian pintar dengan *live dropdown* hasil provinsi (nama, kode, wilayah) dan periode/bulan yang dapat langsung diklik untuk membuka pop-up detail wilayah atau memfilter peta, grafik, dan tabel, dilengkapi pilihan periode *highlight* bulan aktif, filter wilayah, filter risiko TWP90, dan tombol bulan cepat.
- **Pop-Up Modal Tengah & Peta Wilayah Melayang**: Klik provinsi mana pun untuk membuka pop-up di tengah layar dengan header hijau penuh tanpa bingkai putih: sisi kiri menyajikan 4 KPI, grafik tren 12 bulan, dan profil provinsi; sisi kanan menampilkan bentuk GeoJSON asli provinsi dengan animasi melayang halus dan 3 chip peringkat nasional.
- **Chart 01 (Line Chart Tren + MA3 Smoothing)**: Tren bulanan TWP90, Outstanding, dan Penyaluran (Nasional, Jawa, Luar Jawa, DKI Jakarta) dengan opsi *Moving Average* 3 bulan (`MA3`).
- **Chart 02 (100% Stacked Bar Chart)**: Perbandingan porsi pinjaman (*outstanding*) vs porsi kredit macet (>90 hari) per wilayah.
- **Chart 03 (Peta Choropleth Leaflet 38 Provinsi)**: Peta spasial interaktif dengan saklar metrik (TWP90, Outstanding, Penyaluran Bulanan), penanda DKI Jakarta, dan klik provinsi untuk membuka pop-up detail wilayah.
- **Chart 04 (Horizontal Bar Top 10)**: Peringkat 10 provinsi teratas berdasarkan Outstanding atau TWP90 tertinggi.
- **Chart 05 (Log-Scale Scatter & Bubble Plot)**: Hubungan Outstanding (skala logaritmik) vs TWP90 dengan garis rata-rata nasional, korelasi Pearson log-log (`r`), dan mode *Bubble*.
- **Chart 06 (Matriks Perubahan TWP90 / Heatmap)**: Peta panas pergeseran TWP90 38 provinsi dari Januari ke Desember 2025.
- **Chart 07 (Profil Lanjutan Database OJK, 4 Tab + Doughnut Chart)**: Demografi Umur & Gender (Tabel 11), Sumber Dana Lender & Perbankan (Tabel 12 & 8), Sektor Produktif & UMKM (Tabel 7 & 10), serta Kualitas Kredit & Syariah (Tabel 1, 4, 10 & Syariah).
- **Chart 08 (Tabel 38 Provinsi + Ekspor CSV)**, **Seksi Insight dari Data (5 Sorotan Unik OJK)**, **Konteks Sebelum Menarik Kesimpulan (Atas-Bawah)**, & **Floating Centered Pill Navbar**.

## Sumber Data

- **Nama dataset**: Statistik LPBBTI Desember 2025 (`STATISTIK LPBBTI Desember 2025.xlsx`), Otoritas Jasa Keuangan (OJK)
- **URL sumber**: https://ojk.go.id/id/kanal/iknb/data-dan-statistik/fintech/default.aspx
- **Cakupan**: Tabel 1, 4, 5, 6, 7, 8, 9, 10, 11, 12, 18, dan Ikhtisar LPBBTI Syariah · 38 provinsi × 12 bulan (456 baris spasial) · 95 penyelenggara berizin OJK (88 konvensional, 7 syariah).

| Variabel Utama | Arti | Satuan |
|---|---|---|
| Outstanding | Sisa pokok pinjaman yang belum lunas (posisi akhir bulan) | Miliar / Triliun rupiah |
| Rekening aktif | Jumlah rekening penerima pinjaman aktif | Rekening |
| TWP90 | Persentase pinjaman menunggak lebih dari 90 hari | Persen (%) |
| TKB90 | Tingkat keberhasilan bayar ≤ 90 hari (`100% - TWP90`) | Persen (%) |
| Penyaluran Bulanan | Nilai pinjaman baru yang disalurkan pada bulan terkait | Miliar / Triliun rupiah |

## Cara Jalankan di Lokal

```bash
# Jalur A (static langsung):
# Buka index.html langsung di browser atau pakai Live Server di VS Code

# Jalur B (server lokal ringan):
python -m http.server 8080
# Lalu buka http://localhost:8080
```

## Struktur File

```
radar-pinjol/
├── index.html   Halaman utama dashboard
├── style.css    Sistem desain hijau terang yang simpel & responsif
├── app.js       Logika grafik, peta SVG & Leaflet, animasi, filter, dan navigasi melayang
├── data.js      Dataset resmi OJK Statistik LPBBTI Des 2025 (12 tabel)
├── peta.js      Batas wilayah GeoJSON 38 provinsi Indonesia
├── favicon.svg  Logo & ikon tab browser Radar Pinjol Indonesia
└── README.md    Dokumentasi proyek
```

## Teknologi

- Chart.js 4.4.9 (visualisasi grafik interaktif)
- Leaflet 1.9.4 (peta choropleth spasial 38 provinsi)
- HTML5 + CSS3 + Vanilla JavaScript (Static Frontend)
- Vercel (deployment)

## Anggota

- Aprilianza Muhammad Yusup (103012300025)
- Muhammad Irgiansyah (103012300039)
- Arfian Ghifari Mahya (103012300337)
- Jeany Ferliza Nayla (103012300357)
- Bill Stephen Sembiring (103012330197)
