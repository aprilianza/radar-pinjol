// Posisi periode i: 0 = Januari, 11 = Desember, 12 = keseluruhan 2025

const formatAngka = (n, desimal = 0) =>
  n.toLocaleString("id-ID", { minimumFractionDigits: desimal, maximumFractionDigits: desimal });

const SETAHUN = DATA.bulan.length;
const namaBulan = (i, bentuk = "long") => i === SETAHUN ? "Rata-rata 2025" :
  new Date(2025, i).toLocaleDateString("id-ID", bentuk === "long" ? { month: "long", year: "numeric" } : { month: bentuk });

const elemen = (id) => document.getElementById(id);
const triliun = (miliar) => `Rp${formatAngka(miliar / 1000, 1)} triliun`;
const persen = (n, desimal = 2) => `${formatAngka(n, desimal)}%`;

const WARNA = { nasional: "#111114", jawa: "#5b2be8", luar: "#e0a100", dki: "#e04a1b", redup: "#5c5c66", garis: "#e6e6e9" };
const ID_DKI = "31";
const tanpaAnimasi = matchMedia("(prefers-reduced-motion: reduce)").matches;

const kelompok = (p) => (p.id === ID_DKI ? "dki" : p.wilayah === "Jawa" ? "jawa" : "luar");

// Pinjaman macet = outstanding x TWP90. TWP90 gabungan = total macet / total outstanding.
function gabungan(provinsi, i) {
  const outstanding = provinsi.reduce((total, p) => total + p.outstanding[i], 0);
  const macet = provinsi.reduce((total, p) => total + (p.outstanding[i] * p.twp90[i]) / 100, 0);
  return { outstanding, macet, twp90: (macet / outstanding) * 100 };
}

// Outstanding dan rekening adalah posisi tiap bulan, jadi setahun memakai rata-rata, bukan jumlah.
// TWP90 setahun dibobot dengan outstanding.
[DATA.nasional, ...DATA.provinsi].forEach((p) => {
  const jumlah = (nilai) => nilai.reduce((total, n) => total + n, 0);
  const twp90 = jumlah(p.twp90.map((n, i) => n * p.outstanding[i])) / jumlah(p.outstanding);
  p.outstanding.push(jumlah(p.outstanding) / SETAHUN);
  p.rekening.push(jumlah(p.rekening) / SETAHUN);
  p.twp90.push(twp90);
});

// ===== Kartu angka =====
const KARTU = [
  { kunci: "outstanding", label: "Outstanding", tampil: triliun, ubah: (kini, awal) => `${persen((kini / awal - 1) * 100, 1)} dari Januari` },
  { kunci: "rekening", label: "Rekening aktif", tampil: (n) => formatAngka(n), ubah: (kini, awal) => `${persen((kini / awal - 1) * 100, 1)} dari Januari` },
  { kunci: "twp90", label: "TWP90, menunggak lebih dari 90 hari", tampil: persen, ubah: (kini, awal) => `${formatAngka(kini - awal, 2)} poin dari Januari` },
];
const nilaiKartu = {};
let animasiKartu;

function renderKartu(i) {
  const wadah = elemen("kartu");
  if (!wadah.children.length) {
    wadah.innerHTML = KARTU.map((k) =>
      `<div><p class="label">${k.label}</p><p class="angka" id="angka-${k.kunci}"></p><p class="ubah" id="ubah-${k.kunci}"></p></div>`).join("");
  }

  const target = KARTU.map((k) => ({ ...k, dari: nilaiKartu[k.kunci] ?? 0, ke: DATA.nasional[k.kunci][i] }));
  target.forEach((k) => {
    const awal = DATA.nasional[k.kunci][0];
    const tanda = k.ke > awal ? "+" : "";
    elemen(`ubah-${k.kunci}`).textContent = i === SETAHUN ? "Rata-rata 12 bulan" : i === 0 ? "Bulan pembanding" : tanda + k.ubah(k.ke, awal);
  });

  cancelAnimationFrame(animasiKartu);
  const mulai = performance.now();
  const langkah = (kini) => {
    const maju = tanpaAnimasi ? 1 : Math.min(Math.max((kini - mulai) / 900, 0), 1);
    const halus = 1 - (1 - maju) ** 3;
    target.forEach((k) => {
      nilaiKartu[k.kunci] = maju === 1 ? k.ke : k.dari + (k.ke - k.dari) * halus;
      elemen(`angka-${k.kunci}`).textContent = k.tampil(nilaiKartu[k.kunci]);
    });
    if (maju < 1) animasiKartu = requestAnimationFrame(langkah);
  };
  langkah(mulai);
}

// ===== Pengaturan bersama Chart.js =====
const grafik = {};
// Id grafik yang sudah pernah masuk layar. Sebelum itu grafik belum digambar, jadi animasinya tidak terlewat.
const terlihat = new Set();

// Menulis hasil fungsi `teks` milik dataset di sebelah kanan titik atau batangnya
const labelLangsung = {
  id: "labelLangsung",
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    ctx.save();
    ctx.font = `600 14px ${Chart.defaults.font.family}`;
    ctx.fillStyle = WARNA.nasional;
    ctx.textBaseline = "middle";
    chart.data.datasets.forEach((dataset, d) => {
      if (!dataset.teks || !chart.isDatasetVisible(d)) return;
      chart.getDatasetMeta(d).data.forEach((titik, n) => {
        const teks = dataset.teks(n);
        if (!teks) return;
        // Di layar sempit label pindah ke kiri titik agar tidak terpotong
        const lebar = ctx.measureText(teks).width;
        const muat = titik.x + 12 + lebar <= chart.width;
        ctx.fillText(teks, muat ? titik.x + 12 : titik.x - 12 - lebar, muat ? titik.y : titik.y - 8);
      });
    });
    ctx.restore();
  },
};

const sumbuPolos = { border: { display: false }, grid: { display: false }, ticks: { maxRotation: 0 } };
const sumbuBergaris = { border: { display: false }, grid: { color: WARNA.garis } };

function aturChart() {
  Chart.register(labelLangsung);
  Chart.defaults.font.family = "Urbanist, system-ui, sans-serif";
  Chart.defaults.font.size = 14;
  Chart.defaults.font.weight = 500;
  Chart.defaults.color = WARNA.redup;
  Chart.defaults.maintainAspectRatio = false;
  if (tanpaAnimasi) Chart.defaults.animation = false;
  Chart.defaults.plugins.legend.display = false;
  Object.assign(Chart.defaults.plugins.tooltip, {
    backgroundColor: "#fff",
    borderColor: "#dcdcdf",
    borderWidth: 1,
    titleColor: WARNA.nasional,
    bodyColor: WARNA.nasional,
    padding: 12,
    cornerRadius: 12,
    boxPadding: 6,
    usePointStyle: true,
  });
}

// ===== Line chart tren =====
const SERI = [
  { nama: "Nasional", kelas: "nasional", nilai: (i) => gabungan(DATA.provinsi, i) },
  { nama: "Jawa", kelas: "jawa", nilai: (i) => gabungan(DATA.provinsi.filter((p) => p.wilayah === "Jawa"), i) },
  { nama: "Luar Jawa", kelas: "luar", nilai: (i) => gabungan(DATA.provinsi.filter((p) => p.wilayah !== "Jawa"), i) },
  { nama: "DKI Jakarta", kelas: "dki", nilai: (i) => gabungan(DATA.provinsi.filter((p) => p.id === ID_DKI), i) },
];
let metrikTren = "twp90";

function renderTren() {
  const bulanAktif = Number(filterBulan.value);
  const macet = metrikTren === "twp90";
  const tulis = (n) => (macet ? persen(n) : triliun(n));
  const nilai = SERI.map((s) => DATA.bulan.map((_, i) => s.nilai(i)[metrikTren]));

  elemen("judul-tren").textContent = `Bagaimana ${macet ? "kredit macet" : "pinjaman"} berubah sepanjang 2025?`;
  elemen("ket-tren").textContent =
    `${macet ? "TWP90 (%)" : "Outstanding (triliun rupiah)"}, nasional dan per wilayah, Januari sampai Desember 2025`;
  elemen("chart-tren").setAttribute("aria-label",
    `Grafik garis ${macet ? "TWP90" : "outstanding"} Januari sampai Desember 2025. ` +
    SERI.map((s, d) => `${s.nama}: ${tulis(nilai[d][0])} menjadi ${tulis(nilai[d][11])}`).join("; "));

  if (!terlihat.has("chart-tren")) return;
  if (!grafik.tren) {
    grafik.tren = new Chart("chart-tren", {
      type: "line",
      data: {
        labels: DATA.bulan.map((_, i) => namaBulan(i, "short")),
        datasets: SERI.map((s) => ({
          label: s.nama,
          borderColor: WARNA[s.kelas],
          backgroundColor: WARNA[s.kelas],
          borderWidth: s.kelas === "dki" ? 4 : 2.5,
          pointBorderColor: "#fff",
          pointBorderWidth: 2,
          pointHoverRadius: 6,
        })),
      },
      options: {
        interaction: { mode: "index", intersect: false },
        scales: { x: sumbuPolos, y: { ...sumbuBergaris, beginAtZero: true, ticks: { maxTicksLimit: 6 } } },
        plugins: { tooltip: { callbacks: { title: ([t]) => namaBulan(t.dataIndex) } } },
      },
    });
  }

  const { data, options } = grafik.tren;
  data.datasets.forEach((dataset, d) => {
    dataset.data = nilai[d];
    dataset.pointRadius = (titik) => (bulanAktif === SETAHUN ? 4 : titik.dataIndex === bulanAktif ? 6 : 0);
  });
  options.scales.y.ticks.callback = (n) => (macet ? `${n}%` : formatAngka(n / 1000));
  options.plugins.tooltip.callbacks.label = (t) => ` ${t.dataset.label}: ${tulis(t.raw)}`;
  grafik.tren.update();
}

function siapkanKontrolTren() {
  elemen("legenda-tren").innerHTML = SERI.map((s, d) =>
    `<button type="button" data-seri="${d}" aria-pressed="true"><i class="${s.kelas}"></i>${s.nama}</button>`).join("");
  elemen("legenda-tren").addEventListener("click", (e) => {
    const tombol = e.target.closest("button");
    if (!tombol) return;
    const tampil = tombol.getAttribute("aria-pressed") !== "true";
    tombol.setAttribute("aria-pressed", tampil);
    if (!grafik.tren) tampilkan("chart-tren");
    grafik.tren.setDatasetVisibility(Number(tombol.dataset.seri), tampil);
    grafik.tren.update();
  });

  const saklar = document.querySelectorAll("[data-metrik]");
  saklar.forEach((tombol) => tombol.addEventListener("click", () => {
    metrikTren = tombol.dataset.metrik;
    saklar.forEach((t) => t.setAttribute("aria-pressed", t === tombol));
    renderTren();
  }));
}

// ===== Porsi pinjaman dan pinjaman macet =====
const PORSI = [
  { nama: "DKI Jakarta", kelas: "dki" },
  { nama: "Jawa lainnya", kelas: "jawa" },
  { nama: "Luar Jawa", kelas: "luar" },
];

function renderPorsi(i) {
  const total = gabungan(DATA.provinsi, i);
  const nilai = PORSI.map((k) => {
    const g = gabungan(DATA.provinsi.filter((p) => kelompok(p) === k.kelas), i);
    return [(g.outstanding / total.outstanding) * 100, (g.macet / total.macet) * 100];
  });
  const [pinjaman, macet] = nilai[0];

  elemen("ket-porsi").textContent =
    `${namaBulan(i)}: DKI Jakarta memegang ${persen(pinjaman, 1)} pinjaman dan ${persen(macet, 1)} pinjaman macet.`;
  elemen("chart-porsi").setAttribute("aria-label", "Grafik batang porsi pinjaman dan pinjaman macet. " +
    PORSI.map((k, d) => `${k.nama}: ${persen(nilai[d][0], 1)} pinjaman, ${persen(nilai[d][1], 1)} pinjaman macet`).join("; "));

  if (!terlihat.has("chart-porsi")) return;
  if (!grafik.porsi) {
    const isiLabel = {
      id: "isiLabel",
      afterDatasetsDraw(chart) {
        const { ctx } = chart;
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        chart.data.datasets.forEach((dataset, d) => chart.getDatasetMeta(d).data.forEach((batang, n) => {
          const tengah = (batang.y + batang.base) / 2;
          ctx.fillStyle = dataset.warnaTeks;
          if (batang.base - batang.y < 48) {
            ctx.font = `600 14px ${Chart.defaults.font.family}`;
            ctx.fillText(`${dataset.label} ${persen(dataset.data[n], 1)}`, batang.x, tengah);
            return;
          }
          ctx.font = `700 20px ${Chart.defaults.font.family}`;
          ctx.fillText(persen(dataset.data[n], 1), batang.x, tengah - 9);
          ctx.font = `600 14px ${Chart.defaults.font.family}`;
          ctx.fillText(dataset.label, batang.x, tengah + 12);
        }));
        ctx.restore();
      },
    };
    grafik.porsi = new Chart("chart-porsi", {
      type: "bar",
      data: {
        labels: ["Pinjaman", "Pinjaman macet"],
        datasets: PORSI.map((k) => ({
          label: k.nama,
          backgroundColor: WARNA[k.kelas],
          warnaTeks: k.kelas === "jawa" ? "#fff" : WARNA.nasional,
          borderColor: "#fff",
          borderWidth: 2,
          borderRadius: 10,
          borderSkipped: false,
          categoryPercentage: 0.96,
          barPercentage: 0.96,
        })),
      },
      options: {
        scales: { x: { ...sumbuPolos, stacked: true }, y: { display: false, stacked: true, max: 100 } },
        plugins: { tooltip: { callbacks: { label: (t) => ` ${t.dataset.label}: ${persen(t.raw, 1)}` } } },
      },
      plugins: [isiLabel],
    });
  }
  grafik.porsi.data.datasets.forEach((dataset, d) => { dataset.data = nilai[d]; });
  grafik.porsi.update();
}

// ===== Peta provinsi =====
// Batas kelas dibuat tetap agar warna bisa dibandingkan antarbulan
const RAMP = ["#ece6fd", "#c9b8fa", "#9c7ff3", "#6d42ea", "#35109c"];
const KELAS_PETA = {
  twp90: { batas: [1, 2, 3, 5], satuan: "%", judul: "Di mana kredit macet paling tinggi?", ket: "TWP90 (%)" },
  outstanding: { batas: [100, 500, 1500, 5000], satuan: " miliar", judul: "Di mana pinjaman paling besar?", ket: "Outstanding (miliar rupiah)" },
};
let peta, lapisan, penandaDki;

function renderPeta(i) {
  const metrik = elemen("metrik-peta").value;
  const { batas, satuan, judul, ket } = KELAS_PETA[metrik];
  const cari = (id) => DATA.provinsi.find((p) => p.id === id);
  const warna = (n) => RAMP[batas.filter((b) => n >= b).length];
  const isi = (p) => `<strong>${p.nama}</strong><br>TWP90: ${persen(p.twp90[i])}<br>Outstanding: ${triliun(p.outstanding[i])}<br>Rekening aktif: ${formatAngka(p.rekening[i])}`;

  elemen("judul-peta").textContent = judul;
  elemen("ket-peta").textContent = ket;
  elemen("bulan-peta").textContent = namaBulan(i);
  elemen("legenda-peta").innerHTML = RAMP.map((w, n) => {
    const teks = n === 0 ? `di bawah ${formatAngka(batas[0])}${satuan}`
      : n === batas.length ? `${formatAngka(batas[n - 1])}${satuan} ke atas`
      : `${formatAngka(batas[n - 1])} sampai ${formatAngka(batas[n])}${satuan}`;
    return `<li><i style="background:${w}"></i>${teks}</li>`;
  }).join("");

  if (!peta) {
    // Di layar sentuh, geser satu jari baru aktif setelah peta diperbesar agar halaman tetap bisa digulir
    peta = L.map("peta", { center: [-2, 118], zoom: 4, zoomControl: false, zoomSnap: 0, zoomDelta: 0.5, scrollWheelZoom: false, dragging: !L.Browser.mobile });
    L.control.zoom({ position: "topright", zoomInTitle: "Perbesar peta", zoomOutTitle: "Perkecil peta" }).addTo(peta);
    lapisan = L.geoJSON(PETA, {
      style: { weight: 0.8, color: "#6a5f94", fillOpacity: 1 },
      onEachFeature: (_, bentuk) => {
        bentuk.bindTooltip("", { sticky: true, opacity: 1 });
        bentuk.on({
          mouseover: () => bentuk.setStyle({ weight: 2.5, color: WARNA.nasional }).bringToFront(),
          mouseout: () => bentuk.setStyle({ weight: 0.8, color: "#6a5f94" }),
        });
      },
    }).addTo(peta);
    penandaDki = L.circleMarker([-6.2, 106.83], { radius: 8, weight: 3, color: WARNA.dki, fillOpacity: 0, interactive: false })
      .bindTooltip("", { permanent: true, opacity: 1, direction: "bottom", offset: [0, 20], className: "penanda" })
      .addTo(peta);
    let zoomAwal;
    const paskan = () => {
      peta.fitBounds(lapisan.getBounds(), { padding: [4, 4], animate: false });
      zoomAwal = peta.getZoom();
    };
    paskan();
    peta.on("resize", paskan);
    if (L.Browser.mobile) {
      peta.on("zoomend", () => peta.dragging[peta.getZoom() > zoomAwal ? "enable" : "disable"]());
    }
  }

  lapisan.eachLayer((bentuk) => {
    const p = cari(bentuk.feature.properties.id);
    bentuk.setStyle({ fillColor: terlihat.has("peta") ? warna(p[metrik][i]) : RAMP[0] });
    bentuk.setTooltipContent(isi(p));
  });
  const dki = cari(ID_DKI);
  penandaDki.setTooltipContent(`DKI Jakarta ${metrik === "twp90" ? persen(dki.twp90[i]) : triliun(dki.outstanding[i])}`);
}

// ===== Bar chart 10 provinsi =====
function renderBar(i) {
  const teratas = [...DATA.provinsi].sort((a, b) => b.outstanding[i] - a.outstanding[i]).slice(0, 10);

  elemen("chart-bar").setAttribute("aria-label", `Grafik batang outstanding ${namaBulan(i)}. ` +
    teratas.map((p) => `${p.nama}: ${triliun(p.outstanding[i])}`).join("; "));

  if (!terlihat.has("chart-bar")) return;
  if (!grafik.bar) {
    grafik.bar = new Chart("chart-bar", {
      type: "bar",
      data: { labels: [], datasets: [{ borderRadius: 6, barPercentage: 0.82, categoryPercentage: 0.9 }] },
      options: {
        indexAxis: "y",
        layout: { padding: { right: 44 } },
        scales: { x: { display: false, min: 0, max: 25000 }, y: { ...sumbuPolos, ticks: { color: WARNA.nasional, autoSkip: false } } },
        plugins: { tooltip: { callbacks: { label: (t) => ` Outstanding: ${triliun(t.raw)}` } } },
      },
    });
  }
  const { data } = grafik.bar;
  data.labels = teratas.map((p) => p.nama);
  data.datasets[0].data = teratas.map((p) => p.outstanding[i]);
  data.datasets[0].backgroundColor = teratas.map((p) => WARNA[kelompok(p)]);
  data.datasets[0].teks = (n) => formatAngka(teratas[n].outstanding[i] / 1000, 1);
  grafik.bar.update();
}

// ===== Scatter plot =====
function renderScatter(i) {
  const kelas = ["jawa", "luar", "dki"];
  const anggota = kelas.map((k) => DATA.provinsi.filter((p) => kelompok(p) === k));

  elemen("chart-scatter").setAttribute("aria-label",
    `Diagram pencar outstanding terhadap TWP90 untuk 38 provinsi, ${namaBulan(i)}. Angka tiap provinsi ada di tabel.`);

  if (!terlihat.has("chart-scatter")) return;
  if (!grafik.scatter) {
    grafik.scatter = new Chart("chart-scatter", {
      type: "scatter",
      data: {
        datasets: kelas.map((k) => ({
          backgroundColor: WARNA[k],
          borderColor: "#fff",
          borderWidth: 1.5,
          pointStyle: k === "luar" ? "triangle" : "circle",
          radius: k === "dki" ? 9 : 7,
          hoverRadius: 10,
          clip: false,
        })),
      },
      options: {
        layout: { padding: { top: 20 } },
        scales: {
          x: {
            ...sumbuPolos,
            type: "logarithmic",
            min: 1,
            max: 100000,
            title: { display: true, text: "Outstanding (miliar Rp)" },
            ticks: { maxRotation: 0, callback: (n) => (Number.isInteger(Math.log10(n)) ? formatAngka(n) : "") },
          },
          y: {
            ...sumbuBergaris,
            min: 0,
            title: { display: true, text: "TWP90" },
            ticks: { precision: 0, maxTicksLimit: 8, callback: (n) => `${n}%` },
          },
        },
      },
    });
  }
  grafik.scatter.data.datasets.forEach((dataset, d) => {
    dataset.data = anggota[d].map((p) => ({ x: p.outstanding[i], y: p.twp90[i] }));
    dataset.teks = (n) => (anggota[d][n].twp90[i] >= 4 ? anggota[d][n].nama : "");
  });
  grafik.scatter.options.plugins.tooltip.callbacks.label = (t) => {
    const p = anggota[t.datasetIndex][t.dataIndex];
    return [` ${p.nama}`, `Outstanding: ${triliun(p.outstanding[i])}`, `TWP90: ${persen(p.twp90[i])}`];
  };
  grafik.scatter.update();
}

// ===== Tabel semua provinsi =====
let urutan = { kolom: "outstanding", naik: false };

function renderTabel(i) {
  const { kolom, naik } = urutan;
  document.querySelectorAll("[data-urut]").forEach((tombol) => {
    const th = tombol.closest("th");
    if (tombol.dataset.urut === kolom) th.setAttribute("aria-sort", naik ? "ascending" : "descending");
    else th.removeAttribute("aria-sort");
  });

  const banding = (a, b) => (kolom === "nama" ? a.nama.localeCompare(b.nama, "id") : a[kolom][i] - b[kolom][i]);
  elemen("tabel").innerHTML = [...DATA.provinsi]
    .sort((a, b) => (naik ? banding(a, b) : banding(b, a)))
    .map((p) => `<tr><th scope="row">${p.nama}</th><td>${formatAngka(p.outstanding[i], 1)}</td><td>${formatAngka(p.rekening[i])}</td><td>${persen(p.twp90[i])}</td></tr>`)
    .join("");
}

// ===== Filter =====
const filterBulan = elemen("filter-bulan");
filterBulan.add(new Option("Keseluruhan 2025", SETAHUN));
DATA.bulan.forEach((_, i) => filterBulan.add(new Option(namaBulan(i), i)));

const adaChart = typeof Chart !== "undefined";
const adaPeta = typeof L !== "undefined";

function perbarui() {
  const i = Number(filterBulan.value);
  const periode = i === SETAHUN ? "rata-rata 2025" : namaBulan(i);
  document.querySelectorAll(".periode").forEach((el) => { el.textContent = periode; });
  renderKartu(i);
  renderTabel(i);
  if (adaPeta) renderPeta(i);
  if (!adaChart) return;
  renderTren();
  renderPorsi(i);
  renderBar(i);
  renderScatter(i);
}

if (!adaChart || !adaPeta) {
  elemen("pesan").hidden = false;
  elemen("pesan").textContent = "Sebagian grafik gagal dimuat. Periksa koneksi internet, lalu muat ulang halaman. Tabel semua provinsi tetap bisa dibaca.";
}
if (adaChart) {
  aturChart();
  siapkanKontrolTren();
}

document.querySelectorAll("[data-urut]").forEach((tombol) => tombol.addEventListener("click", () => {
  const kolom = tombol.dataset.urut;
  // Klik pertama: nama dari A, angka dari yang terbesar. Klik berikutnya membalik urutan.
  urutan = { kolom, naik: kolom === urutan.kolom ? !urutan.naik : kolom === "nama" };
  renderTabel(Number(filterBulan.value));
}));

// Scrollbar tabel hanya terlihat selama digulir
const areaGulir = document.querySelector(".gulir");
let sembunyikan;
areaGulir.addEventListener("scroll", () => {
  areaGulir.classList.add("digulir");
  clearTimeout(sembunyikan);
  sembunyikan = setTimeout(() => areaGulir.classList.remove("digulir"), 800);
});

// ===== Animasi Januari sampai Desember =====
const tombolPutar = elemen("putar");
let pemutar;

function jeda() {
  clearInterval(pemutar);
  pemutar = undefined;
  tombolPutar.textContent = "Putar";
}

function maju() {
  filterBulan.value = Number(filterBulan.value) + 1;
  perbarui();
  if (Number(filterBulan.value) === SETAHUN - 1) jeda();
}

tombolPutar.addEventListener("click", () => {
  if (pemutar) return jeda();
  // Dari Desember atau keseluruhan 2025, putar ulang dari Januari. Selain itu lanjut dari bulan terpilih.
  if (Number(filterBulan.value) >= SETAHUN - 1) {
    filterBulan.value = 0;
    perbarui();
  }
  tombolPutar.textContent = "Jeda";
  pemutar = setInterval(maju, 1300);
});

filterBulan.addEventListener("change", () => {
  jeda();
  perbarui();
});
elemen("metrik-peta").addEventListener("change", () => adaPeta && renderPeta(Number(filterBulan.value)));

perbarui();

// ===== Animasi saat digulir =====
const PENGGAMBAR = { "chart-tren": renderTren, "chart-porsi": renderPorsi, peta: renderPeta, "chart-bar": renderBar, "chart-scatter": renderScatter };

function tampilkan(id) {
  if (terlihat.has(id) || !(id === "peta" ? adaPeta : adaChart)) return;
  terlihat.add(id);
  PENGGAMBAR[id](Number(filterBulan.value));
}

const pengamat = new IntersectionObserver((daftar) => {
  // Kartu yang masuk layar bersamaan dimulai bergantian
  daftar.filter((e) => e.isIntersecting).forEach((e, urutanMasuk) => {
    pengamat.unobserve(e.target);
    setTimeout(() => tampilkan(e.target.id), urutanMasuk * 600);
  });
}, { threshold: 0.35 });
Object.keys(PENGGAMBAR).forEach((id) => pengamat.observe(elemen(id)));

// Teks di kanvas digambar ulang setelah font selesai dimuat
document.fonts.ready.then(() => Object.values(grafik).forEach((g) => g.update("none")));
