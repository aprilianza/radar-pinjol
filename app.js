// Posisi periode i: 0 = Januari, 11 = Desember, 12 = keseluruhan 2025

const formatAngka = (n, desimal = 0) =>
  Number(n).toLocaleString("id-ID", { minimumFractionDigits: desimal, maximumFractionDigits: desimal });

const SETAHUN = DATA.bulan.length;
const namaBulan = (i, bentuk = "long") => i === SETAHUN ? "Rata-rata 2025" :
  new Date(2025, i).toLocaleDateString("id-ID", bentuk === "long" ? { month: "long", year: "numeric" } : { month: bentuk });

const elemen = (id) => document.getElementById(id);
const triliun = (miliar, desimal = 1) => `Rp${formatAngka(miliar / 1000, desimal)} triliun`;
const triliunRingkas = (miliar, desimal = 1) => `Rp${formatAngka(miliar / 1000, desimal)} T`;
const miliarRingkas = (miliar, desimal = 1) => `Rp${formatAngka(miliar, desimal)} M`;
const persen = (n, desimal = 2) => `${formatAngka(n, desimal)}%`;

const WARNA = { nasional: "#111114", jawa: "#5b2be8", luar: "#e0a100", dki: "#e04a1b", angka: "#0f766e", redup: "#5c5c66", garis: "#e6e6e9", latarBar: "#d6d6dc" };
const ID_DKI = "31";
const tanpaAnimasi = matchMedia("(prefers-reduced-motion: reduce)").matches;

const KODE_PROV = {
  "11": "ACEH", "12": "SUMUT", "13": "SUMBAR", "14": "RIAU", "15": "JAMBI",
  "16": "SUMSEL", "17": "BKL", "18": "LPG", "19": "BABEL", "21": "KEPRI",
  "31": "DKI", "32": "JABAR", "33": "JATENG", "34": "DIY", "35": "JATIM", "36": "BANTEN",
  "51": "BALI", "52": "NTB", "53": "NTT",
  "61": "KALBAR", "62": "KALTENG", "63": "KALSEL", "64": "KALTIM", "65": "KALTARA",
  "71": "SULUT", "72": "SULTENG", "73": "SULSEL", "74": "SULTRA", "75": "GTLO", "76": "SULBAR",
  "81": "MALUKU", "82": "MALUT",
  "91-A": "PAPUA", "91-B": "PAPEG", "91-C": "PAPSEL", "91-D": "PAPTGH", "92-A": "PAPBAR", "92-B": "PBD",
};

const KATA_BULAN = [
  { kunci: ["keseluruhan", "semua", "rata", "tahunan"], idx: SETAHUN, label: "Keseluruhan 2025" },
  { kunci: ["januari", "jan"], idx: 0, label: "Januari 2025" },
  { kunci: ["februari", "feb"], idx: 1, label: "Februari 2025" },
  { kunci: ["maret", "mar"], idx: 2, label: "Maret 2025" },
  { kunci: ["april", "apr"], idx: 3, label: "April 2025" },
  { kunci: ["mei"], idx: 4, label: "Mei 2025" },
  { kunci: ["juni", "jun"], idx: 5, label: "Juni 2025" },
  { kunci: ["juli", "jul"], idx: 6, label: "Juli 2025" },
  { kunci: ["agustus", "agu", "ags"], idx: 7, label: "Agustus 2025" },
  { kunci: ["september", "sep"], idx: 8, label: "September 2025" },
  { kunci: ["oktober", "okt"], idx: 9, label: "Oktober 2025" },
  { kunci: ["november", "nov"], idx: 10, label: "November 2025" },
  { kunci: ["desember", "des"], idx: 11, label: "Desember 2025" },
];

const kelompok = (p) => (p.id === ID_DKI ? "dki" : p.wilayah === "Jawa" ? "jawa" : "luar");
const cariProv = (id) => DATA.provinsi.find((p) => p.id === id);

function gabungan(provinsi, i) {
  const outstanding = provinsi.reduce((total, p) => total + p.outstanding[i], 0);
  const rekening = provinsi.reduce((total, p) => total + p.rekening[i], 0);
  const macet = provinsi.reduce((total, p) => total + (p.outstanding[i] * p.twp90[i]) / 100, 0);
  return { outstanding, rekening, macet, twp90: outstanding > 0 ? (macet / outstanding) * 100 : 0 };
}

function rataBergerak(arr, jendela = 3) {
  return arr.map((_, idx) => {
    if (idx < jendela - 1) return null;
    let total = 0;
    for (let k = idx - jendela + 1; k <= idx; k++) total += arr[k];
    return total / jendela;
  });
}

function korelasiLogLog(daftar, i) {
  const titik = daftar
    .filter((p) => p.outstanding[i] > 0 && p.twp90[i] > 0)
    .map((p) => [Math.log10(p.outstanding[i]), Math.log10(p.twp90[i])]);
  const n = titik.length;
  if (n < 3) return null;
  const mx = titik.reduce((s, [x]) => s + x, 0) / n;
  const my = titik.reduce((s, [, y]) => s + y, 0) / n;
  let num = 0, dx = 0, dy = 0;
  titik.forEach(([x, y]) => {
    num += (x - mx) * (y - my);
    dx += (x - mx) ** 2;
    dy += (y - my) ** 2;
  });
  return dx && dy ? num / Math.sqrt(dx * dy) : null;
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

const MAKS_TWP_GLOBAL = Math.ceil(Math.max(...DATA.provinsi.flatMap((p) => p.twp90.slice(0, SETAHUN))) + 1);
const MAKS_OS_GLOBAL = Math.ceil(Math.max(...DATA.provinsi.flatMap((p) => p.outstanding.slice(0, SETAHUN))) * 1.1);

// ===== Skala Warna Choropleth Peta =====
const RAMP = ["#ece6fd", "#c9b8fa", "#9c7ff3", "#6d42ea", "#35109c"];
const KELAS_PETA = {
  twp90: { batas: [1, 2, 3, 5], satuan: "%", judul: "Di mana kredit macet paling tinggi?", ket: "TWP90 (%)" },
  outstanding: { batas: [100, 500, 1500, 5000], satuan: " miliar", judul: "Di mana pinjaman paling besar?", ket: "Outstanding (miliar rupiah)" },
};

function warnaChoropleth(nilai, metrik) {
  const { batas } = KELAS_PETA[metrik] || KELAS_PETA.twp90;
  return RAMP[batas.filter((b) => nilai >= b).length];
}

// ===== State Filter & Pencarian =====
const filterState = {
  wilayah: "semua",
  provinsi: "semua",
  risiko: "semua",
  cari: "",
};

function filterAktif() {
  return (
    filterState.wilayah !== "semua" ||
    filterState.provinsi !== "semua" ||
    filterState.risiko !== "semua" ||
    filterState.cari.trim() !== ""
  );
}

function cocokRisiko(p, i) {
  const t = p.twp90[i];
  if (filterState.risiko === "tinggi") return t >= 4;
  if (filterState.risiko === "sedang") return t >= 2 && t < 4;
  if (filterState.risiko === "rendah") return t < 2;
  return true;
}

function cocokCari(p, q) {
  if (!q) return true;
  if (p.nama.toLowerCase().includes(q)) return true;
  if ((KODE_PROV[p.id] || "").toLowerCase().includes(q)) return true;
  if (q === "jawa" || q === "pulau jawa") return p.wilayah === "Jawa";
  if (q === "luar" || q === "luar jawa") return p.wilayah === "Luar Jawa";
  return false;
}

function provinsiMenurutWilayah() {
  let daftar = DATA.provinsi;
  if (filterState.wilayah === "jawa") daftar = daftar.filter((p) => p.wilayah === "Jawa");
  else if (filterState.wilayah === "luar") daftar = daftar.filter((p) => p.wilayah !== "Jawa");
  else if (filterState.wilayah === "tanpa-dki") daftar = daftar.filter((p) => p.id !== ID_DKI);
  return daftar;
}

function provinsiTersaring(i) {
  let daftar = provinsiMenurutWilayah();
  if (filterState.provinsi !== "semua") {
    daftar = daftar.filter((p) => p.id === filterState.provinsi);
  }
  daftar = daftar.filter((p) => cocokRisiko(p, i));
  const q = filterState.cari.trim().toLowerCase();
  if (q) daftar = daftar.filter((p) => cocokCari(p, q));
  return daftar;
}

function labelPilihanFilter(daftar) {
  if (daftar.length === 1) return daftar[0].nama;
  if (filterState.wilayah === "jawa" && filterState.risiko === "semua" && !filterState.cari.trim()) return "Pulau Jawa";
  if (filterState.wilayah === "luar" && filterState.risiko === "semua" && !filterState.cari.trim()) return "Luar Jawa";
  if (filterState.wilayah === "tanpa-dki" && filterState.risiko === "semua" && !filterState.cari.trim()) return "Tanpa DKI";
  return `Filter aktif (${daftar.length} prov.)`;
}

// ===== Kartu angka (Count-up halus) =====
const KARTU = [
  { kunci: "outstanding", label: "Outstanding", tampil: triliun, ubah: (kini, awal) => `${persen((kini / awal - 1) * 100, 1)} dari Januari` },
  { kunci: "rekening", label: "Rekening aktif", tampil: (n) => formatAngka(Math.round(n)), ubah: (kini, awal) => `${persen((kini / awal - 1) * 100, 1)} dari Januari` },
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

  const tersaring = provinsiTersaring(i);
  const pakaiNasional = !filterAktif() && tersaring.length === DATA.provinsi.length;
  const kiniObj = pakaiNasional
    ? { outstanding: DATA.nasional.outstanding[i], rekening: DATA.nasional.rekening[i], twp90: DATA.nasional.twp90[i] }
    : gabungan(tersaring, i);
  const awalObj = pakaiNasional
    ? { outstanding: DATA.nasional.outstanding[0], rekening: DATA.nasional.rekening[0], twp90: DATA.nasional.twp90[0] }
    : gabungan(tersaring, 0);

  const target = KARTU.map((k) => ({ ...k, dari: nilaiKartu[k.kunci] ?? 0, ke: kiniObj[k.kunci], awal: awalObj[k.kunci] }));
  target.forEach((k) => {
    if (!tersaring.length) {
      elemen(`ubah-${k.kunci}`).textContent = "Tidak ada provinsi yang cocok";
      return;
    }
    const konteks = pakaiNasional ? "" : ` (${tersaring.length === 1 ? tersaring[0].nama : `${tersaring.length} prov.`})`;
    if (i === SETAHUN) {
      elemen(`ubah-${k.kunci}`).textContent = `Rata-rata 12 bulan${konteks}`;
    } else if (i === 0) {
      elemen(`ubah-${k.kunci}`).textContent = `Bulan pembanding${konteks}`;
    } else {
      const tanda = k.ke > k.awal ? "+" : "";
      const teksUbah = k.awal > 0 ? tanda + k.ubah(k.ke, k.awal) : "Data pembanding 0";
      elemen(`ubah-${k.kunci}`).textContent = `${teksUbah}${konteks}`;
    }
  });

  cancelAnimationFrame(animasiKartu);
  const mulai = performance.now();
  const langkah = (kini) => {
    const maju = tanpaAnimasi ? 1 : Math.min(Math.max((kini - mulai) / 760, 0), 1);
    const halus = 1 - (1 - maju) ** 3;
    target.forEach((k) => {
      nilaiKartu[k.kunci] = maju === 1 ? k.ke : k.dari + (k.ke - k.dari) * halus;
      elemen(`angka-${k.kunci}`).textContent = k.tampil(nilaiKartu[k.kunci]);
    });
    if (maju < 1) animasiKartu = requestAnimationFrame(langkah);
  };
  langkah(mulai);
}

// ===== Pengaturan bersama Chart.js (Animasi morphing halus tanpa redraw patah) =====
const grafik = {};
const terlihat = new Set();

const labelLangsung = {
  id: "labelLangsung",
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    ctx.save();
    ctx.font = `600 13.5px ${Chart.defaults.font.family}`;
    ctx.fillStyle = WARNA.nasional;
    ctx.textBaseline = "middle";
    chart.data.datasets.forEach((dataset, d) => {
      if (!dataset.teks || !chart.isDatasetVisible(d)) return;
      chart.getDatasetMeta(d).data.forEach((titik, n) => {
        const teks = dataset.teks(n);
        if (!teks) return;
        const lebar = ctx.measureText(teks).width;
        const muat = titik.x + 10 + lebar <= chart.width;
        ctx.fillText(teks, muat ? titik.x + 10 : titik.x - 10 - lebar, muat ? titik.y : titik.y - 8);
      });
    });
    ctx.restore();
  },
};

const garisRataPlugin = {
  id: "garisRataPlugin",
  afterDatasetsDraw(chart) {
    const nilaiY = chart.$rataNasional;
    if (nilaiY === undefined || nilaiY === null) return;
    const { x: xScale, y: yScale } = chart.scales;
    if (!xScale || !yScale) return;
    const py = yScale.getPixelForValue(nilaiY);
    if (py < yScale.top || py > yScale.bottom) return;

    const { ctx } = chart;
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = "rgba(92, 92, 102, 0.55)";
    ctx.lineWidth = 1.4;
    ctx.moveTo(xScale.left, py);
    ctx.lineTo(xScale.right, py);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = WARNA.redup;
    ctx.font = `600 12px ${Chart.defaults.font.family}`;
    ctx.textAlign = "left";
    ctx.fillText(`Rata-rata Nasional ${persen(nilaiY, 2)}`, xScale.left + 8, py - 7);
    ctx.restore();
  },
};

// Penanda vertikal halus untuk bulan aktif pada grafik Tren (menggeser halus tanpa garis berkedip!)
const garisBulanAktifPlugin = {
  id: "garisBulanAktifPlugin",
  beforeDatasetsDraw(chart) {
    const posX = chart.$posisiBulanX;
    if (posX === undefined || posX === null) return;
    const { y: yScale } = chart.scales;
    if (!yScale) return;
    const { ctx } = chart;
    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = "rgba(15, 118, 110, 0.24)";
    ctx.lineWidth = 2;
    ctx.moveTo(posX, yScale.top);
    ctx.lineTo(posX, yScale.bottom);
    ctx.stroke();
    ctx.restore();
  },
};

const sumbuPolos = { border: { display: false }, grid: { display: false }, ticks: { maxRotation: 0 } };
const sumbuBergaris = { border: { display: false }, grid: { color: WARNA.garis } };

function aturChart() {
  Chart.register(labelLangsung, garisRataPlugin, garisBulanAktifPlugin);
  Chart.defaults.font.family = "Urbanist, system-ui, sans-serif";
  Chart.defaults.font.size = 14;
  Chart.defaults.font.weight = 500;
  Chart.defaults.color = WARNA.redup;
  Chart.defaults.maintainAspectRatio = false;
  if (tanpaAnimasi) {
    Chart.defaults.animation = false;
  } else if (Chart.defaults.animation && typeof Chart.defaults.animation === "object") {
    Chart.defaults.animation.duration = 760;
    Chart.defaults.animation.easing = "easeInOutCubic";
  }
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

// ===== Line chart tren + MA3 (Update in-place halus + geser penanda bulan tanpa berkedip!) =====
const SERI_STANDAR = [
  { nama: "Nasional", kelas: "nasional", nilai: (i) => gabungan(DATA.provinsi, i) },
  { nama: "Jawa", kelas: "jawa", nilai: (i) => gabungan(DATA.provinsi.filter((p) => p.wilayah === "Jawa"), i) },
  { nama: "Luar Jawa", kelas: "luar", nilai: (i) => gabungan(DATA.provinsi.filter((p) => p.wilayah !== "Jawa"), i) },
  { nama: "DKI Jakarta", kelas: "dki", nilai: (i) => gabungan(DATA.provinsi.filter((p) => p.id === ID_DKI), i) },
];
let metrikTren = "twp90";
let tampilMA3 = false;
let modeTrenFilter = null;
let seriTrenAktif = SERI_STANDAR;
let sembunyiTren = new Set();
let rafGeserBulan = null;
let kunciDataTrenSebelumnya = "";

function geserPenandaBulanTren(bulanIdx) {
  const ch = grafik.tren;
  if (!ch || !ch.scales?.x) return;
  cancelAnimationFrame(rafGeserBulan);
  if (bulanIdx === SETAHUN) {
    ch.$posisiBulanX = null;
    ch.draw();
    return;
  }
  const targetX = ch.scales.x.getPixelForValue(bulanIdx);
  const startX = ch.$posisiBulanX ?? targetX;
  if (tanpaAnimasi || Math.abs(targetX - startX) < 1) {
    ch.$posisiBulanX = targetX;
    ch.draw();
    return;
  }
  const t0 = performance.now();
  const dur = 520;
  const step = (now) => {
    const p = Math.min((now - t0) / dur, 1);
    const ease = p < 0.5 ? 4 * p * p * p : 1 - ((-2 * p + 2) ** 3) / 2;
    ch.$posisiBulanX = startX + (targetX - startX) * ease;
    ch.draw();
    if (p < 1) rafGeserBulan = requestAnimationFrame(step);
  };
  rafGeserBulan = requestAnimationFrame(step);
}

function renderLegendaTren() {
  elemen("legenda-tren").innerHTML = seriTrenAktif.map((s, d) =>
    `<button type="button" data-seri="${d}" aria-pressed="${!sembunyiTren.has(d)}"><i class="${s.kelas}"></i>${s.nama}</button>`).join("");
}

function renderTren() {
  const bulanAktif = Number(filterBulan.value);
  const macet = metrikTren === "twp90";
  const tulis = (n) => (macet ? persen(n) : triliun(n));
  const tersaring = provinsiTersaring(bulanAktif);
  const sedangSaring = filterAktif() && tersaring.length > 0 && tersaring.length < DATA.provinsi.length;

  const modeBaru = sedangSaring ? "filter" : "standar";
  const gantiMode = modeTrenFilter !== null && modeTrenFilter !== modeBaru;
  modeTrenFilter = modeBaru;

  if (sedangSaring) {
    const labelPilihan = labelPilihanFilter(tersaring);
    const kelasPilihan = tersaring.length === 1 ? kelompok(tersaring[0]) : "jawa";
    seriTrenAktif = [
      { nama: labelPilihan, kelas: kelasPilihan, utama: true, nilai: (m) => gabungan(tersaring, m) },
      { nama: "Nasional", kelas: "nasional", nilai: (m) => gabungan(DATA.provinsi, m) },
    ];
    if (gantiMode) sembunyiTren.clear();
  } else {
    seriTrenAktif = SERI_STANDAR;
    if (gantiMode) sembunyiTren.clear();
  }

  const nilai = seriTrenAktif.map((s) => DATA.bulan.map((_, m) => s.nilai(m)[metrikTren]));
  const seriNas = DATA.bulan.map((_, m) => gabungan(DATA.provinsi, m)[metrikTren]);
  const ma3 = rataBergerak(seriNas, 3);

  elemen("judul-tren").textContent = `Bagaimana ${macet ? "kredit macet" : "pinjaman"} berubah sepanjang 2025?`;
  elemen("ket-tren").textContent = sedangSaring
    ? `${macet ? "TWP90 (%)" : "Outstanding (triliun rupiah)"}, ${seriTrenAktif[0].nama} dibanding Nasional, Januari sampai Desember 2025`
    : `${macet ? "TWP90 (%)" : "Outstanding (triliun rupiah)"}, nasional dan per wilayah, Januari sampai Desember 2025`;
  elemen("catatan-tren").textContent = sedangSaring
    ? `Menampilkan perbandingan ${seriTrenAktif[0].nama} terhadap Nasional. Klik bulan pada grafik untuk membuka pop-up ringkasan bulan tersebut.`
    : "Jawa termasuk DKI Jakarta. Klik nama wilayah untuk menyembunyikan garisnya, atau klik bulan pada grafik untuk membuka pop-up ringkasan bulan tersebut.";
  elemen("chart-tren").setAttribute("aria-label",
    `Grafik garis ${macet ? "TWP90" : "outstanding"} Januari sampai Desember 2025. ` +
    seriTrenAktif.map((s, d) => `${s.nama}: ${tulis(nilai[d][0])} menjadi ${tulis(nilai[d][11])}`).join("; "));

  renderLegendaTren();

  if (!terlihat.has("chart-tren")) return;

  const buatDatasets = () => {
    const ds = seriTrenAktif.map((s, d) => ({
      label: s.nama,
      data: nilai[d],
      borderColor: WARNA[s.kelas],
      backgroundColor: WARNA[s.kelas],
      borderWidth: s.utama || s.kelas === "dki" ? 3.8 : 2.5,
      tension: 0.25,
      pointBorderColor: "#fff",
      pointBorderWidth: 2,
      pointRadius: (titik) => (Number(filterBulan.value) === SETAHUN ? 3.8 : titik.dataIndex === Number(filterBulan.value) ? 6.5 : 2.2),
      pointHoverRadius: 6.5,
      hidden: sembunyiTren.has(d),
    }));
    ds.push({
      label: "MA3 Nasional",
      data: ma3,
      borderColor: WARNA.angka,
      backgroundColor: WARNA.angka,
      borderWidth: 2.4,
      borderDash: [6, 5],
      tension: 0.3,
      pointRadius: 0,
      pointHoverRadius: 5,
      hidden: !tampilMA3,
    });
    return ds;
  };

  const kunciData = `${modeBaru}|${metrikTren}|${tampilMA3}|${tersaring.map((p) => p.id).join(",")}`;
  const hanyaGantiBulan = Boolean(grafik.tren) && kunciData === kunciDataTrenSebelumnya;
  kunciDataTrenSebelumnya = kunciData;

  if (!grafik.tren) {
    grafik.tren = new Chart("chart-tren", {
      type: "line",
      data: {
        labels: DATA.bulan.map((_, m) => namaBulan(m, "short")),
        datasets: buatDatasets(),
      },
      options: {
        interaction: { mode: "index", intersect: false },
        onHover: (ev, els, chart) => {
          chart.canvas.style.cursor = els.length ? "pointer" : "default";
        },
        onClick: (ev, els) => {
          if (!els.length) return;
          bukaModalBulan(els[0].index);
        },
        scales: { x: sumbuPolos, y: { ...sumbuBergaris, beginAtZero: true, ticks: { maxTicksLimit: 6 } } },
        plugins: {
          tooltip: {
            callbacks: {
              title: ([t]) => namaBulan(t.dataIndex),
              afterBody: () => ["Klik untuk buka ringkasan bulan"],
            },
          },
        },
      },
    });
  } else if (gantiMode || grafik.tren.data.datasets.length !== seriTrenAktif.length + 1) {
    grafik.tren.data.datasets = buatDatasets();
  } else if (!hanyaGantiBulan) {
    // Mutasi IN-PLACE agar kurva bergeser halus tanpa drop-to-zero!
    seriTrenAktif.forEach((s, d) => {
      const ds = grafik.tren.data.datasets[d];
      ds.label = s.nama;
      ds.data = nilai[d];
      ds.borderColor = WARNA[s.kelas];
      ds.backgroundColor = WARNA[s.kelas];
      ds.borderWidth = s.utama || s.kelas === "dki" ? 3.8 : 2.5;
    });
    const dsMa = grafik.tren.data.datasets[seriTrenAktif.length];
    dsMa.data = ma3;
    grafik.tren.setDatasetVisibility(seriTrenAktif.length, tampilMA3);
  }

  grafik.tren.options.scales.y.ticks.callback = (n) => (macet ? `${n}%` : formatAngka(n / 1000));
  grafik.tren.options.plugins.tooltip.callbacks.label = (t) =>
    t.raw === null ? null : ` ${t.dataset.label}: ${tulis(t.raw)}`;

  if (hanyaGantiBulan) {
    // Saat animasi Putar berjalan, garis tetap tenang dan penanda bulan bergeser halus!
    grafik.tren.update("none");
    geserPenandaBulanTren(bulanAktif);
  } else {
    grafik.tren.update();
    requestAnimationFrame(() => geserPenandaBulanTren(bulanAktif));
  }
}

function siapkanKontrolTren() {
  elemen("legenda-tren").addEventListener("click", (e) => {
    const tombol = e.target.closest("button");
    if (!tombol) return;
    const idx = Number(tombol.dataset.seri);
    if (sembunyiTren.has(idx)) sembunyiTren.delete(idx);
    else sembunyiTren.add(idx);
    tombol.setAttribute("aria-pressed", !sembunyiTren.has(idx));
    if (!grafik.tren) tampilkan("chart-tren");
    else {
      grafik.tren.setDatasetVisibility(idx, !sembunyiTren.has(idx));
      grafik.tren.update();
    }
  });

  const saklar = document.querySelectorAll("[data-metrik]");
  saklar.forEach((tombol) => tombol.addEventListener("click", () => {
    metrikTren = tombol.dataset.metrik;
    saklar.forEach((t) => t.setAttribute("aria-pressed", t === tombol));
    renderTren();
  }));

  elemen("toggle-ma3").addEventListener("click", (e) => {
    tampilMA3 = !tampilMA3;
    e.currentTarget.setAttribute("aria-pressed", tampilMA3);
    renderTren();
  });
}

// ===== Porsi pinjaman dan pinjaman macet (Mutasi in-place halus, tidak muncul ulang dari 0!) =====
const PORSI_STANDAR = [
  { nama: "DKI Jakarta", kelas: "dki", provs: () => DATA.provinsi.filter((p) => p.id === ID_DKI) },
  { nama: "Jawa lainnya", kelas: "jawa", provs: () => DATA.provinsi.filter((p) => p.wilayah === "Jawa" && p.id !== ID_DKI) },
  { nama: "Luar Jawa", kelas: "luar", provs: () => DATA.provinsi.filter((p) => p.wilayah !== "Jawa") },
];
let segmenPorsiAktif = [];
let modePorsiSebelumnya = null;

function renderPorsi(i) {
  const total = gabungan(DATA.provinsi, i);
  const tersaring = provinsiTersaring(i);
  const sedangSaring = filterAktif() && tersaring.length > 0 && tersaring.length < DATA.provinsi.length;
  const modeBaru = sedangSaring ? "filter" : "standar";

  let kategori;
  if (sedangSaring) {
    const cocokIds = new Set(tersaring.map((p) => p.id));
    const lainnya = DATA.provinsi.filter((p) => !cocokIds.has(p.id));
    const labelPilihan = labelPilihanFilter(tersaring);
    const warnaPilihan = tersaring.length === 1 ? WARNA[kelompok(tersaring[0])] : WARNA.jawa;
    const teksPilihan = tersaring.length === 1 && kelompok(tersaring[0]) === "luar" ? WARNA.nasional : "#fff";
    kategori = [
      { nama: labelPilihan, warna: warnaPilihan, warnaTeks: teksPilihan, daftar: tersaring },
      { nama: "Provinsi lainnya", warna: WARNA.latarBar, warnaTeks: WARNA.nasional, daftar: lainnya },
    ];
    elemen("sub-porsi").textContent = `${labelPilihan} vs lainnya`;
  } else {
    kategori = PORSI_STANDAR.map((k) => ({
      nama: k.nama,
      warna: WARNA[k.kelas],
      warnaTeks: k.kelas === "jawa" ? "#fff" : WARNA.nasional,
      daftar: k.provs(),
    }));
    elemen("sub-porsi").textContent = "per wilayah";
  }

  segmenPorsiAktif = kategori;
  const nilai = kategori.map((k) => {
    const g = gabungan(k.daftar, i);
    return [(g.outstanding / total.outstanding) * 100, (g.macet / total.macet) * 100];
  });
  const [pinjaman, macet] = nilai[0];

  elemen("ket-porsi").textContent =
    `${namaBulan(i)}: ${kategori[0].nama} memegang ${persen(pinjaman, 1)} pinjaman dan ${persen(macet, 1)} pinjaman macet nasional.`;
  elemen("chart-porsi").setAttribute("aria-label", "Grafik batang porsi pinjaman dan pinjaman macet. " +
    kategori.map((k, d) => `${k.nama}: ${persen(nilai[d][0], 1)} pinjaman, ${persen(nilai[d][1], 1)} pinjaman macet`).join("; "));

  if (!terlihat.has("chart-porsi")) return;

  const buatDatasetsPorsi = () => kategori.map((k, d) => ({
    label: k.nama,
    data: nilai[d],
    backgroundColor: k.warna,
    warnaTeks: k.warnaTeks,
    borderColor: "#fff",
    borderWidth: 2,
    borderRadius: 10,
    borderSkipped: false,
    categoryPercentage: 0.96,
    barPercentage: 0.96,
  }));

  if (!grafik.porsi) {
    const isiLabel = {
      id: "isiLabel",
      afterDatasetsDraw(chart) {
        const { ctx } = chart;
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        chart.data.datasets.forEach((dataset, d) => chart.getDatasetMeta(d).data.forEach((batang, n) => {
          const tinggi = batang.base - batang.y;
          if (tinggi < 20) return;
          const tengah = (batang.y + batang.base) / 2;
          ctx.fillStyle = dataset.warnaTeks;
          if (tinggi < 48) {
            ctx.font = `600 13px ${Chart.defaults.font.family}`;
            ctx.fillText(`${dataset.label} ${persen(dataset.data[n], 1)}`, batang.x, tengah);
            return;
          }
          ctx.font = `700 20px ${Chart.defaults.font.family}`;
          ctx.fillText(persen(dataset.data[n], 1), batang.x, tengah - 9);
          ctx.font = `600 13.5px ${Chart.defaults.font.family}`;
          ctx.fillText(dataset.label, batang.x, tengah + 12);
        }));
        ctx.restore();
      },
    };
    grafik.porsi = new Chart("chart-porsi", {
      type: "bar",
      data: {
        labels: ["Pinjaman", "Pinjaman macet"],
        datasets: buatDatasetsPorsi(),
      },
      options: {
        onHover: (ev, els, chart) => {
          chart.canvas.style.cursor = els.length ? "pointer" : "default";
        },
        onClick: (ev, els) => {
          if (!els.length) return;
          const seg = segmenPorsiAktif[els[0].datasetIndex];
          if (!seg || !seg.daftar.length) return;
          if (seg.daftar.length === 1) bukaModalProvinsi(seg.daftar[0]);
          else bukaModalKelompok(seg.nama, seg.daftar, Number(filterBulan.value));
        },
        scales: { x: { ...sumbuPolos, stacked: true }, y: { display: false, stacked: true, max: 100 } },
        plugins: {
          tooltip: {
            callbacks: {
              label: (t) => ` ${t.dataset.label}: ${persen(t.raw, 1)}`,
              afterBody: () => ["Klik untuk buka rincian"],
            },
          },
        },
      },
      plugins: [isiLabel],
    });
  } else if (modePorsiSebelumnya !== modeBaru || grafik.porsi.data.datasets.length !== kategori.length) {
    grafik.porsi.data.datasets = buatDatasetsPorsi();
  } else {
    // Mutasi IN-PLACE agar batang memanjang/memendek mulus antarbulan tanpa flash dari 0!
    kategori.forEach((k, d) => {
      const ds = grafik.porsi.data.datasets[d];
      ds.label = k.nama;
      ds.data = nilai[d];
      ds.backgroundColor = k.warna;
      ds.warnaTeks = k.warnaTeks;
    });
  }
  modePorsiSebelumnya = modeBaru;
  grafik.porsi.update();
}

// ===== Peta provinsi (Sorotan area di pane teratas tanpa lingkaran + info sorotan di luar peta) =====
const GAYA_DEFAULT = { weight: 0.8, color: "#6a5f94" };
const GAYA_HOVER = { weight: 2.5, color: WARNA.nasional };
const PROV_KECIL = new Set(["31", "34"]); // DKI Jakarta & DI Yogyakarta agar area sorotan tetap tegas pada skala nasional
let peta, lapisan, lapisanSorotanHalo, lapisanSorotanArea, paneSorotan;
let idSorotanPetaAktif = null;

function isiHoverPeta(p, i) {
  return `<strong>${p.nama}</strong><br>TWP90: ${persen(p.twp90[i])}<br>Outstanding: ${triliun(p.outstanding[i])}<br>Rekening aktif: ${formatAngka(Math.round(p.rekening[i]))}<span class="hover-hint">Klik untuk buka detail wilayah</span>`;
}

function tentukanSorotanPeta(i, metrik, tersaring) {
  if (!tersaring.length) return null;
  if (filterAktif() && tersaring.length === 1) {
    return { prov: tersaring[0], tag: "Wilayah terpilih", legenda: "Wilayah terpilih" };
  }
  const tertinggi = [...tersaring].sort((a, b) => b[metrik][i] - a[metrik][i])[0];
  return {
    prov: tertinggi,
    tag: metrik === "twp90" ? "Sorotan TWP90 tertinggi" : "Sorotan Outstanding terbesar",
    legenda: metrik === "twp90" ? "Sorotan TWP90 tertinggi" : "Sorotan terbesar",
  };
}

function renderPanelSorotanPeta(sorotan, i, metrik) {
  const wadah = elemen("sorotan-peta");
  if (!wadah) return;
  if (!sorotan) {
    wadah.innerHTML = `<div class="sorotan-peta-info"><span class="sorotan-metrik">Tidak ada wilayah yang cocok dengan filter aktif.</span></div>`;
    return;
  }
  const p = sorotan.prov;
  const totalNas = gabungan(DATA.provinsi, i);
  const porsiOs = (p.outstanding[i] / totalNas.outstanding) * 100;
  const porsiMacet = (((p.outstanding[i] * p.twp90[i]) / 100) / totalNas.macet) * 100;
  const metrikUtama = metrik === "twp90"
    ? `TWP90 <strong>${persen(p.twp90[i])}</strong> · Outstanding <strong>${triliunRingkas(p.outstanding[i], 1)}</strong> · <strong>${persen(porsiMacet, 1)}</strong> kredit macet nasional`
    : `Outstanding <strong>${triliunRingkas(p.outstanding[i], 1)}</strong> · TWP90 <strong>${persen(p.twp90[i])}</strong> · <strong>${persen(porsiOs, 1)}</strong> pinjaman nasional`;

  wadah.innerHTML = `
    <div class="sorotan-peta-info">
      <div class="sorotan-judul-baris">
        <i class="sorotan-swatch" aria-hidden="true"></i>
        <span class="sorotan-tag">${sorotan.tag}</span>
        <strong class="sorotan-nama">${p.nama}</strong>
      </div>
      <span class="sorotan-metrik">${metrikUtama}</span>
    </div>
    <button type="button" class="sorotan-detail-btn" data-buka-sorotan="${p.id}">Lihat detail →</button>
  `;
}

function perbaruiLayerSorotan(idSorotan, i) {
  if (!peta || !lapisanSorotanHalo || !lapisanSorotanArea) return;
  lapisanSorotanArea.eachLayer((l) => l.closeTooltip());
  lapisanSorotanHalo.clearLayers();
  lapisanSorotanArea.clearLayers();
  if (paneSorotan) paneSorotan.style.opacity = terlihat.has("peta") ? "1" : "0";
  if (!idSorotan) return;

  const fitur = PETA.features.find((f) => f.properties.id === idSorotan);
  const prov = cariProv(idSorotan);
  if (!fitur || !prov) return;
  const kecil = PROV_KECIL.has(idSorotan);

  lapisanSorotanHalo.addData(fitur);
  lapisanSorotanHalo.setStyle({
    fill: false,
    stroke: true,
    color: "#ffffff",
    weight: kecil ? 6.5 : 4.5,
    opacity: 0.96,
    lineJoin: "round",
    lineCap: "round",
  });

  lapisanSorotanArea.addData(fitur);
  lapisanSorotanArea.setStyle({
    fill: true,
    fillColor: WARNA.dki,
    fillOpacity: 1,
    stroke: true,
    color: kecil ? WARNA.dki : "#9a2406",
    weight: kecil ? 3.2 : 1.8,
    opacity: 1,
    lineJoin: "round",
    lineCap: "round",
  });
  lapisanSorotanArea.eachLayer((l) => {
    l.bindTooltip(isiHoverPeta(prov, i), { sticky: true, opacity: 1 });
    l.on({
      mouseover: () => l.setStyle({ color: WARNA.nasional, weight: kecil ? 3.4 : 2.6 }),
      mouseout: () => l.setStyle({ color: kecil ? WARNA.dki : "#9a2406", weight: kecil ? 3.2 : 1.8 }),
      click: (e) => {
        L.DomEvent.stopPropagation(e);
        l.closeTooltip();
        l.getElement?.()?.blur?.();
        bukaModalProvinsi(prov);
      },
    });
  });
}

function renderPeta(i) {
  const metrik = elemen("metrik-peta").value;
  const { batas, satuan, judul, ket } = KELAS_PETA[metrik];
  const tersaring = provinsiTersaring(i);
  const cocokIds = new Set(tersaring.map((p) => p.id));
  const sedangSaring = filterAktif();
  const sorotan = tentukanSorotanPeta(i, metrik, tersaring);
  idSorotanPetaAktif = sorotan ? sorotan.prov.id : null;

  elemen("judul-peta").textContent = judul;
  elemen("ket-peta").textContent = ket;
  elemen("cakupan-peta").textContent = sedangSaring
    ? (tersaring.length === 1 ? tersaring[0].nama : `${tersaring.length} dari 38 provinsi`)
    : "38 provinsi";
  elemen("bulan-peta").textContent = namaBulan(i);
  renderPanelSorotanPeta(sorotan, i, metrik);

  elemen("legenda-peta").innerHTML = RAMP.map((w, n) => {
    const teks = n === 0 ? `di bawah ${formatAngka(batas[0])}${satuan}`
      : n === batas.length ? `${formatAngka(batas[n - 1])}${satuan} ke atas`
      : `${formatAngka(batas[n - 1])} sampai ${formatAngka(batas[n])}${satuan}`;
    return `<li><i style="background:${w}"></i>${teks}</li>`;
  }).join("") + (sorotan ? `<li class="legenda-sorotan"><i aria-hidden="true"></i>${sorotan.legenda}</li>` : "");

  if (!peta) {
    peta = L.map("peta", {
      center: [-2, 118],
      zoom: 4,
      zoomControl: false,
      attributionControl: false,
      zoomSnap: 0,
      zoomDelta: 0.5,
      scrollWheelZoom: false,
      dragging: !L.Browser.mobile,
    });
    // Pane khusus di atas overlayPane (400) agar area sorotan tidak pernah tertutup provinsi tetangga
    paneSorotan = peta.createPane("sorotanPane");
    paneSorotan.style.zIndex = 460;
    paneSorotan.classList.add("leaflet-sorotan-pane");

    L.control.zoom({ position: "topright", zoomInTitle: "Perbesar peta", zoomOutTitle: "Perkecil peta" }).addTo(peta);
    lapisan = L.geoJSON(PETA, {
      style: { ...GAYA_DEFAULT, fillOpacity: 1 },
      onEachFeature: (_, bentuk) => {
        bentuk.bindTooltip("", { sticky: true, opacity: 1 });
        bentuk.on({
          mouseover: () => {
            const id = bentuk.feature.properties.id;
            if (id === idSorotanPetaAktif && lapisanSorotanArea) {
              lapisanSorotanArea.setStyle({ color: WARNA.nasional, weight: PROV_KECIL.has(id) ? 3.4 : 2.6 });
            } else {
              bentuk.setStyle(GAYA_HOVER).bringToFront();
            }
          },
          mouseout: () => {
            const id = bentuk.feature.properties.id;
            if (id === idSorotanPetaAktif && lapisanSorotanArea) {
              const kecil = PROV_KECIL.has(id);
              lapisanSorotanArea.setStyle({ color: kecil ? WARNA.dki : "#9a2406", weight: kecil ? 3.2 : 1.8 });
            } else {
              bentuk.setStyle(GAYA_DEFAULT);
            }
          },
          click: (e) => {
            L.DomEvent.stopPropagation(e);
            bentuk.closeTooltip();
            bentuk.getElement?.()?.blur?.();
            const p = cariProv(bentuk.feature.properties.id);
            if (p) bukaModalProvinsi(p);
          },
          focus: () => {
            const node = bentuk.getElement?.();
            if (!node?.matches(":focus-visible")) return;
            const id = bentuk.feature.properties.id;
            if (id === idSorotanPetaAktif && lapisanSorotanArea) {
              lapisanSorotanArea.setStyle({ color: WARNA.nasional, weight: PROV_KECIL.has(id) ? 3.4 : 2.6 });
            } else {
              bentuk.setStyle(GAYA_HOVER).bringToFront();
            }
          },
          blur: () => {
            const id = bentuk.feature.properties.id;
            if (id === idSorotanPetaAktif && lapisanSorotanArea) {
              const kecil = PROV_KECIL.has(id);
              lapisanSorotanArea.setStyle({ color: kecil ? WARNA.dki : "#9a2406", weight: kecil ? 3.2 : 1.8 });
            } else {
              bentuk.setStyle(GAYA_DEFAULT);
            }
          },
        });
      },
    }).addTo(peta);

    lapisanSorotanHalo = L.geoJSON(null, { pane: "sorotanPane", interactive: false }).addTo(peta);
    lapisanSorotanArea = L.geoJSON(null, { pane: "sorotanPane", interactive: true }).addTo(peta);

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
    const id = bentuk.feature.properties.id;
    const p = cariProv(id);
    const cocok = !sedangSaring || cocokIds.has(id);
    const isSorotan = id === idSorotanPetaAktif;
    bentuk.setStyle({
      fillColor: !terlihat.has("peta") ? RAMP[0] : isSorotan ? WARNA.dki : warnaChoropleth(p[metrik][i], metrik),
      fillOpacity: cocok ? 1 : 0.16,
      weight: GAYA_DEFAULT.weight,
      color: GAYA_DEFAULT.color,
    });
    bentuk.setTooltipContent(isiHoverPeta(p, i));
  });
  perbaruiLayerSorotan(idSorotanPetaAktif, i);
}

elemen("sorotan-peta").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-buka-sorotan]");
  if (!btn) return;
  const prov = cariProv(btn.dataset.bukaSorotan);
  if (prov) bukaModalProvinsi(prov);
});

// ===== Bar chart 10 provinsi (Skala stabil + morphing halus + Klik -> Pop-up!) =====
let metrikTop = "outstanding";
let dataBarAktif = [];

function renderBar(i) {
  const sumber = provinsiTersaring(i);
  const daftar = sumber.length ? sumber : DATA.provinsi;
  const isTwp = metrikTop === "twp90";
  const teratas = [...daftar].sort((a, b) => b[metrikTop][i] - a[metrikTop][i]).slice(0, 10);
  dataBarAktif = teratas;

  const periodeTeks = i === SETAHUN ? "rata-rata 2025" : namaBulan(i);
  elemen("judul-bar").textContent = isTwp
    ? "Provinsi mana yang kredit macetnya tertinggi?"
    : "Provinsi mana yang pinjamannya terbesar?";
  elemen("ket-bar").innerHTML = isTwp
    ? `TWP90 (%), ${teratas.length === 1 ? teratas[0].nama : `${teratas.length} provinsi teratas`}, <span class="periode">${periodeTeks}</span>`
    : `Outstanding (triliun rupiah), ${teratas.length === 1 ? teratas[0].nama : `${teratas.length} provinsi teratas`}, <span class="periode">${periodeTeks}</span>`;

  elemen("chart-bar").setAttribute("aria-label",
    `Grafik batang ${isTwp ? "TWP90" : "outstanding"} ${namaBulan(i)}. ` +
    teratas.map((p) => `${p.nama}: ${isTwp ? persen(p.twp90[i]) : triliun(p.outstanding[i])}`).join("; "));

  if (!terlihat.has("chart-bar")) return;
  if (!grafik.bar) {
    grafik.bar = new Chart("chart-bar", {
      type: "bar",
      data: { labels: [], datasets: [{ borderRadius: 6, barPercentage: 0.82, categoryPercentage: 0.9 }] },
      options: {
        indexAxis: "y",
        layout: { padding: { left: 4, right: 48 } },
        scales: { x: { display: false, min: 0 }, y: { ...sumbuPolos, ticks: { color: WARNA.nasional, autoSkip: false, font: { size: 12.5 } } } },
        onHover: (ev, els, chart) => {
          chart.canvas.style.cursor = els.length ? "pointer" : "default";
        },
        onClick: (ev, els) => {
          if (!els.length) return;
          const prov = dataBarAktif[els[0].index];
          if (prov) bukaModalProvinsi(prov);
        },
        plugins: {
          tooltip: {
            callbacks: {
              label: (t) => {
                const prov = dataBarAktif[t.dataIndex];
                if (!prov) return "";
                const idx = Number(filterBulan.value);
                return metrikTop === "twp90"
                  ? [` TWP90: ${persen(t.raw)}`, ` Outstanding: ${triliun(prov.outstanding[idx])}`]
                  : [` Outstanding: ${triliun(t.raw)}`, ` TWP90: ${persen(prov.twp90[idx])}`];
              },
              afterBody: () => ["Klik untuk buka detail wilayah"],
            },
          },
        },
      },
    });
  }

  // Skala tetap sepanjang 12 bulan untuk filter aktif agar batang bergeser halus tanpa loncatan sumbu
  const maks12 = Math.max(...daftar.flatMap((p) => p[metrikTop].slice(0, SETAHUN)), 1);
  const { data, options } = grafik.bar;
  data.labels = teratas.map((p) => p.nama);
  data.datasets[0].data = teratas.map((p) => p[metrikTop][i]);
  data.datasets[0].backgroundColor = teratas.map((p) => WARNA[kelompok(p)]);
  data.datasets[0].teks = (n) =>
    isTwp ? persen(teratas[n].twp90[i], 1) : formatAngka(teratas[n].outstanding[i] / 1000, 1);
  options.scales.x.max = isTwp
    ? Math.ceil(Math.max(maks12 * 1.12, 5))
    : Math.max(filterAktif() ? Math.ceil(maks12 * 1.15) : MAKS_OS_GLOBAL, 100);
  grafik.bar.update();
}

function siapkanKontrolBar() {
  const tombolTop = document.querySelectorAll("[data-top]");
  tombolTop.forEach((t) => t.addEventListener("click", () => {
    metrikTop = t.dataset.top;
    tombolTop.forEach((b) => b.setAttribute("aria-pressed", b === t));
    renderBar(Number(filterBulan.value));
  }));
}

// ===== Scatter plot (Gapminder-style gliding halus + sumbu Y stabil saat animasi!) =====
let anggotaScatter = [[], [], [], []];

function renderScatter(i) {
  const kelas = ["jawa", "luar", "dki"];
  const tersaring = provinsiTersaring(i);
  const sedangSaring = filterAktif() && tersaring.length > 0 && tersaring.length < DATA.provinsi.length;
  const cocokIds = new Set(tersaring.map((p) => p.id));
  const aktifDaftar = tersaring.length ? tersaring : DATA.provinsi;
  const latarDaftar = sedangSaring ? DATA.provinsi.filter((p) => !cocokIds.has(p.id)) : [];

  anggotaScatter = [...kelas.map((k) => aktifDaftar.filter((p) => kelompok(p) === k)), latarDaftar];

  elemen("cakupan-scatter").textContent = sedangSaring
    ? (tersaring.length === 1 ? tersaring[0].nama : `${tersaring.length} dari 38 provinsi`)
    : "38 provinsi";

  const r = korelasiLogLog(aktifDaftar.length >= 3 ? aktifDaftar : DATA.provinsi, i);
  elemen("korelasi-badge").textContent = r === null ? "r = -" : `r = ${formatAngka(r, 2)}`;

  elemen("chart-scatter").setAttribute("aria-label",
    `Diagram pencar outstanding terhadap TWP90 untuk ${aktifDaftar.length} provinsi, ${namaBulan(i)}. Angka tiap provinsi ada di tabel.`);

  if (!terlihat.has("chart-scatter")) return;
  if (!grafik.scatter) {
    const ds = kelas.map((k) => ({
      backgroundColor: WARNA[k],
      borderColor: "#fff",
      borderWidth: 1.5,
      pointStyle: k === "luar" ? "triangle" : "circle",
      radius: k === "dki" ? 9 : 7,
      hoverRadius: 10,
      hitRadius: 10,
      clip: false,
      order: 1,
    }));
    ds.push({
      backgroundColor: "rgba(17, 17, 20, 0.14)",
      borderColor: "transparent",
      borderWidth: 0,
      pointStyle: "circle",
      radius: 5,
      hoverRadius: 7,
      hitRadius: 6,
      clip: false,
      order: 2,
    });

    grafik.scatter = new Chart("chart-scatter", {
      type: "scatter",
      data: { datasets: ds },
      options: {
        layout: { padding: { top: 20 } },
        onHover: (ev, els, chart) => {
          chart.canvas.style.cursor = els.length ? "pointer" : "default";
        },
        onClick: (ev, els) => {
          if (!els.length) return;
          const prov = anggotaScatter[els[0].datasetIndex]?.[els[0].index];
          if (prov) bukaModalProvinsi(prov);
        },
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
            suggestedMax: 6,
            title: { display: true, text: "TWP90" },
            ticks: { precision: 0, maxTicksLimit: 8, callback: (n) => `${n}%` },
          },
        },
        plugins: {
          tooltip: {
            callbacks: {
              afterBody: () => ["Klik untuk buka detail wilayah"],
            },
          },
        },
      },
    });
  }

  // Selama animasi Eksplor Data berjalan, jaga sumbu Y stabil agar titik meluncur tenang tanpa lonjakan skala
  grafik.scatter.options.scales.y.max = sedangPutar ? MAKS_TWP_GLOBAL : undefined;
  grafik.scatter.$rataNasional = DATA.nasional.twp90[i];
  grafik.scatter.data.datasets.forEach((dataset, d) => {
    dataset.data = anggotaScatter[d].map((p) => ({ x: p.outstanding[i], y: p.twp90[i] }));
    if (d < 3) {
      dataset.teks = (n) => {
        const p = anggotaScatter[d][n];
        if (!p) return "";
        if (sedangSaring && aktifDaftar.length <= 6) return p.nama;
        return p.twp90[i] >= 4 ? p.nama : "";
      };
    } else {
      dataset.teks = () => "";
    }
  });
  grafik.scatter.options.plugins.tooltip.callbacks.label = (t) => {
    const p = anggotaScatter[t.datasetIndex]?.[t.dataIndex];
    if (!p) return "";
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

  const daftar = provinsiTersaring(i);
  elemen("jumlah-tabel").textContent = String(daftar.length);

  if (!daftar.length) {
    elemen("tabel").innerHTML = `<tr class="baris-kosong"><td colspan="4">Tidak ada provinsi yang cocok dengan pencarian atau filter.</td></tr>`;
    return;
  }

  const banding = (a, b) => (kolom === "nama" ? a.nama.localeCompare(b.nama, "id") : a[kolom][i] - b[kolom][i]);
  elemen("tabel").innerHTML = [...daftar]
    .sort((a, b) => (naik ? banding(a, b) : banding(b, a)))
    .map((p) => `<tr class="baris-prov" data-id="${p.id}" tabindex="0"><th scope="row">${p.nama}</th><td>${formatAngka(p.outstanding[i], 1)}</td><td>${formatAngka(Math.round(p.rekening[i]))}</td><td>${persen(p.twp90[i])}</td></tr>`)
    .join("");
}

// ===== Insight Utama Fleksibel (Dinamis 100% mengikuti bulan, metrik, dan filter!) =====
function renderInsight(i) {
  const wadah = elemen("daftar-insight");
  const tersaring = provinsiTersaring(i);
  const daftar = tersaring.length ? tersaring : DATA.provinsi;
  const totalNas = gabungan(DATA.provinsi, i);
  const jawa = gabungan(DATA.provinsi.filter((p) => p.wilayah === "Jawa"), i);
  const dki = cariProv(ID_DKI);

  let kartuInsight;
  if (filterAktif() && tersaring.length === 1) {
    const p = tersaring[0];
    const rankOs = [...DATA.provinsi].sort((a, b) => b.outstanding[i] - a.outstanding[i]).findIndex((x) => x.id === p.id) + 1;
    const rankTwp = [...DATA.provinsi].sort((a, b) => b.twp90[i] - a.twp90[i]).findIndex((x) => x.id === p.id) + 1;
    const porsiOs = (p.outstanding[i] / totalNas.outstanding) * 100;
    const porsiMacet = (((p.outstanding[i] * p.twp90[i]) / 100) / totalNas.macet) * 100;
    const ubahOs = ((p.outstanding[11] / p.outstanding[0]) - 1) * 100;
    const ubahTwp = p.twp90[11] - p.twp90[0];
    const selisihNas = p.twp90[i] - DATA.nasional.twp90[i];
    const puncakBulanIdx = p.twp90.slice(0, SETAHUN).reduce((best, val, idx, arr) => (val > arr[best] ? idx : best), 0);

    kartuInsight = [
      {
        tag: "Sorotan Provinsi",
        judul: `Posisi ${p.nama} pada ${namaBulan(i)}`,
        isi: `<strong>${p.nama}</strong> berada di peringkat <strong>#${rankOs}</strong> nasional untuk outstanding (${triliun(p.outstanding[i])}, porsi <strong>${persen(porsiOs, 2)}</strong>) dan peringkat <strong>#${rankTwp}</strong> untuk TWP90.`,
      },
      {
        tag: "Posisi Risiko",
        judul: `${selisihNas >= 0 ? "Di atas" : "Di bawah"} rata-rata TWP90 nasional`,
        isi: `TWP90 <strong>${p.nama}</strong> tercatat <strong>${persen(p.twp90[i])}</strong> (${formatAngka(Math.abs(selisihNas), 2)} poin ${selisihNas >= 0 ? "lebih tinggi" : "lebih rendah"} dari nasional ${persen(DATA.nasional.twp90[i])}), menyumbang <strong>${persen(porsiMacet, 2)}</strong> kredit macet nasional.`,
      },
      {
        tag: "Dinamika 2025",
        judul: i > 0 && i < SETAHUN ? `Perubahan dibanding ${namaBulan(i - 1, "short")}` : "Pertumbuhan outstanding sepanjang 2025",
        isi: i > 0 && i < SETAHUN
          ? `Dibanding ${namaBulan(i - 1)}, outstanding berubah <strong>${p.outstanding[i] >= p.outstanding[i - 1] ? "+" : ""}${formatAngka(((p.outstanding[i] / p.outstanding[i - 1]) - 1) * 100, 1)}%</strong> dan TWP90 bergeser <strong>${p.twp90[i] >= p.twp90[i - 1] ? "+" : ""}${formatAngka(p.twp90[i] - p.twp90[i - 1], 2)} poin</strong>.`
          : `Outstanding ${p.nama} tumbuh dari ${triliun(p.outstanding[0])} pada Januari menjadi ${triliun(p.outstanding[11])} pada Desember (<strong>${ubahOs >= 0 ? "+" : ""}${formatAngka(ubahOs, 1)}%</strong>).`,
      },
      {
        tag: "Puncak Risiko",
        judul: `TWP90 tertinggi terjadi pada ${namaBulan(puncakBulanIdx)}`,
        isi: `Sepanjang 2025, risiko macet ${p.nama} memuncak di <strong>${persen(p.twp90[puncakBulanIdx])}</strong> pada ${namaBulan(puncakBulanIdx)} dan berubah <strong>${ubahTwp >= 0 ? "+" : ""}${formatAngka(ubahTwp, 2)} poin</strong> dari Januari ke Desember.`,
      },
    ];
  } else {
    const maxTwp = [...daftar].sort((a, b) => b.twp90[i] - a.twp90[i])[0];
    const minTwp = [...daftar].sort((a, b) => a.twp90[i] - b.twp90[i])[0];
    const maxOs = [...daftar].sort((a, b) => b.outstanding[i] - a.outstanding[i])[0];
    const diAtasNas = daftar.filter((p) => p.twp90[i] > DATA.nasional.twp90[i]).length;
    const risikoTinggi = daftar.filter((p) => p.twp90[i] >= 4).length;
    const porsiJawaOs = (jawa.outstanding / totalNas.outstanding) * 100;
    const porsiDkiOs = (dki.outstanding[i] / totalNas.outstanding) * 100;
    const porsiDkiMacet = (((dki.outstanding[i] * dki.twp90[i]) / 100) / totalNas.macet) * 100;
    const gabAktif = gabungan(daftar, i);
    const konteks = filterAktif() ? `pada ${daftar.length} provinsi terfilter` : "secara nasional";

    // Kartu 1: Sorotan utama sesuai bulan/filter yang benar-benar sedang dilihat!
    let sorotan;
    if (filterAktif()) {
      sorotan = {
        tag: "Sorotan Filter",
        judul: `${daftar.length} provinsi terpilih memegang ${persen((gabAktif.outstanding / totalNas.outstanding) * 100, 1)} nasional`,
        isi: `Pada ${namaBulan(i)}, kelompok ini mencatat total outstanding <strong>${triliun(gabAktif.outstanding)}</strong> dengan TWP90 gabungan <strong>${persen(gabAktif.twp90)}</strong> (${formatAngka(Math.round(gabAktif.rekening))} rekening aktif).`,
      };
    } else if (i === 10 || i === 11) {
      sorotan = {
        tag: "Sorotan Akhir Tahun",
        judul: `Lonjakan tajam kredit macet di DKI Jakarta (${persen(dki.twp90[i])})`,
        isi: `Pada ${namaBulan(i)}, <strong>DKI Jakarta</strong> memegang ${persen(porsiDkiOs, 1)} pinjaman namun menyumbang <strong>${persen(porsiDkiMacet, 1)}</strong> kredit macet nasional, mendorong TWP90 nasional naik ke <strong>${persen(DATA.nasional.twp90[i])}</strong>.`,
      };
    } else if (i < 10) {
      sorotan = {
        tag: `Sorotan ${namaBulan(i, "short")} 2025`,
        judul: `TWP90 tertinggi dicatat ${maxTwp.nama} (${persen(maxTwp.twp90[i])})`,
        isi: `Pada ${namaBulan(i)}, <strong>${maxTwp.nama}</strong> menjadi titik risiko tertinggi dengan outstanding ${triliun(maxTwp.outstanding[i])}, sementara <strong>DKI Jakarta</strong> berada di ${persen(dki.twp90[i])} (${persen(porsiDkiMacet, 1)} porsi macet nasional).`,
      };
    } else {
      sorotan = {
        tag: "Sorotan Tahunan 2025",
        judul: "Kredit macet terkonsentrasi tidak proporsional di DKI Jakarta",
        isi: `Sepanjang 2025, <strong>DKI Jakarta</strong> memegang rata-rata <strong>${persen(porsiDkiOs, 1)}</strong> outstanding namun menyumbang <strong>${persen(porsiDkiMacet, 1)}</strong> pinjaman macet nasional, terutama akibat lonjakan pada November dan Desember.`,
      };
    }

    // Kartu 2: Skala vs Risiko
    const rVal = korelasiLogLog(daftar.length >= 3 ? daftar : DATA.provinsi, i);
    const skalaVsRisiko = maxOs.id === maxTwp.id
      ? {
          tag: "Skala & Risiko",
          judul: `${maxOs.nama} memimpin outstanding sekaligus TWP90`,
          isi: `${konteks.charAt(0).toUpperCase() + konteks.slice(1)}, <strong>${maxOs.nama}</strong> mencatat outstanding terbesar (<strong>${triliun(maxOs.outstanding[i])}</strong>) sekaligus TWP90 tertinggi (<strong>${persen(maxTwp.twp90[i])}</strong>).`,
        }
      : {
          tag: "Skala vs Risiko",
          judul: "Pinjaman terbesar tidak selalu berarti macet tertinggi",
          isi: `<strong>${maxOs.nama}</strong> mencatat pinjaman terbesar ${konteks} sebesar <strong>${triliun(maxOs.outstanding[i])}</strong> (TWP90 ${persen(maxOs.twp90[i])}), sedangkan TWP90 tertinggi dipegang <strong>${maxTwp.nama}</strong> (<strong>${persen(maxTwp.twp90[i])}</strong>${rVal !== null ? `, korelasi r = ${formatAngka(rVal, 2)}` : ""}).`,
        };

    // Kartu 3: Dinamika Perubahan (Bulanan vs Tahunan)
    let dinamika;
    if (i > 0 && i < SETAHUN) {
      const gabPrev = gabungan(daftar, i - 1);
      const dOs = ((gabAktif.outstanding / gabPrev.outstanding) - 1) * 100;
      const dTwp = gabAktif.twp90 - gabPrev.twp90;
      const lonjak = [...daftar].sort((a, b) => (b.twp90[i] - b.twp90[i - 1]) - (a.twp90[i] - a.twp90[i - 1]))[0];
      const deltaLonjak = lonjak.twp90[i] - lonjak.twp90[i - 1];
      dinamika = {
        tag: "Dinamika Bulanan",
        judul: `Perubahan ${namaBulan(i, "short")} dibanding ${namaBulan(i - 1, "short")}`,
        isi: `Outstanding berubah <strong>${dOs >= 0 ? "+" : ""}${formatAngka(dOs, 1)}%</strong> dan TWP90 bergeser <strong>${dTwp >= 0 ? "+" : ""}${formatAngka(dTwp, 2)} poin</strong>. Kenaikan TWP90 paling tajam bulan ini terjadi di <strong>${lonjak.nama}</strong> (${deltaLonjak >= 0 ? "+" : ""}${formatAngka(deltaLonjak, 2)} poin).`,
      };
    } else if (i === 0) {
      dinamika = {
        tag: "Posisi Awal Tahun",
        judul: "Basis awal penyaluran pinjaman Januari 2025",
        isi: `Pada awal tahun, total outstanding nasional berada di <strong>${triliun(DATA.nasional.outstanding[0])}</strong> dengan <strong>${formatAngka(DATA.nasional.rekening[0])}</strong> rekening aktif dan enam provinsi Pulau Jawa menghimpun <strong>${persen(porsiJawaOs, 1)}</strong> pinjaman.`,
      };
    } else {
      const tumbuhOs = ((DATA.nasional.outstanding[11] / DATA.nasional.outstanding[0]) - 1) * 100;
      dinamika = {
        tag: "Konsentrasi & Pertumbuhan",
        judul: `Pulau Jawa menghimpun ${persen(porsiJawaOs, 1)} pinjaman nasional`,
        isi: `Sepanjang Januari ke Desember 2025, outstanding nasional tumbuh <strong>+${formatAngka(tumbuhOs, 1)}%</strong> (menjadi ${triliun(DATA.nasional.outstanding[11])}), dengan 6 provinsi Pulau Jawa menguasai ${triliun(jawa.outstanding)} dibanding 32 provinsi Luar Jawa (${persen(100 - porsiJawaOs, 1)}).`,
      };
    }

    // Kartu 4: Sebaran Risiko & Rentang Ekstrem
    const sebaran = {
      tag: "Sebaran Risiko",
      judul: `${diAtasNas} provinsi berada di atas rata-rata nasional`,
      isi: `Dari ${daftar.length} provinsi yang ditampilkan, <strong>${risikoTinggi} provinsi</strong> masuk kategori risiko tinggi (≥ 4%). TWP90 terendah dicatat <strong>${minTwp.nama}</strong> (<strong>${persen(minTwp.twp90[i])}</strong>), terpaut ${formatAngka(maxTwp.twp90[i] - minTwp.twp90[i], 2)} poin dari titik tertinggi.`,
    };

    kartuInsight = [sorotan, skalaVsRisiko, dinamika, sebaran];
  }

  wadah.innerHTML = kartuInsight
    .map((it) => `<article class="item-insight"><span class="item-insight-tag">${it.tag}</span><h3>${it.judul}</h3><p>${it.isi}</p></article>`)
    .join("");
}

// ===== Pop-up Detail (Provinsi / Bulan / Kelompok Wilayah) =====
let provModalAktif = null;
let scrollTersimpan = 0;

function bukaKerangkaModal(resetScroll) {
  const latar = elemen("modal-latar");
  const isiModal = elemen("modal-isi");
  if (!latar.classList.contains("terbuka")) {
    scrollTersimpan = window.scrollY || document.documentElement.scrollTop || 0;
    const lebarScrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.classList.add("modal-aktif");
    document.body.classList.add("modal-aktif");
    document.body.style.top = `-${scrollTersimpan}px`;
    if (lebarScrollbar > 0) document.body.style.paddingRight = `${lebarScrollbar}px`;
    latar.hidden = false;
    if (isiModal) isiModal.scrollTop = 0;
    requestAnimationFrame(() => {
      if (isiModal) isiModal.scrollTop = 0;
      latar.classList.add("terbuka");
    });
  } else if (resetScroll && isiModal) {
    isiModal.scrollTop = 0;
  }
}

function gambarSvgWilayah(p, i) {
  if (typeof PETA === "undefined") return;
  const svg = elemen("modal-svg-wilayah");
  const feat = PETA.features.find((f) => f.properties.id === p.id);
  if (!svg || !feat) return;

  const metrikPeta = elemen("metrik-peta").value;
  const adalahSorotan = p.id === idSorotanPetaAktif;
  const warnaIsi = adalahSorotan ? WARNA.dki : warnaChoropleth(p[metrikPeta][i], metrikPeta);
  const warnaGaris = adalahSorotan ? "#9a2406" : "#6a5f94";

  const ns = "http://www.w3.org/2000/svg";
  while (svg.firstChild) svg.removeChild(svg.firstChild);

  let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
  const telusur = (coords) => {
    if (typeof coords[0] === "number") {
      if (coords[0] < minLon) minLon = coords[0];
      if (coords[0] > maxLon) maxLon = coords[0];
      if (coords[1] < minLat) minLat = coords[1];
      if (coords[1] > maxLat) maxLat = coords[1];
    } else {
      coords.forEach(telusur);
    }
  };
  telusur(feat.geometry.coordinates);

  const W = 360, H = 220, pad = 24;
  const lonSpan = Math.max(maxLon - minLon, 0.08);
  const latSpan = Math.max(maxLat - minLat, 0.08);
  const sc = Math.min((W - pad * 2) / lonSpan, (H - pad * 2) / latSpan);
  const offX = (W - lonSpan * sc) / 2;
  const offY = (H - latSpan * sc) / 2;
  const proj = ([lon, lat]) => [offX + (lon - minLon) * sc, H - (offY + (lat - minLat) * sc)];

  const polys = feat.geometry.type === "Polygon" ? [feat.geometry.coordinates] : feat.geometry.coordinates;
  let dStr = "";
  polys.forEach((poly) => {
    poly.forEach((ring) => {
      dStr += ring.map((pt, idx) => {
        const [x, y] = proj(pt);
        return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(" ") + " Z ";
    });
  });

  const shape = document.createElementNS(ns, "path");
  shape.setAttribute("d", dStr.trim());
  shape.setAttribute("fill", warnaIsi);
  shape.setAttribute("stroke", warnaGaris);
  shape.setAttribute("stroke-width", "1.6");
  shape.setAttribute("stroke-linejoin", "round");
  svg.appendChild(shape);
}

function bukaModalProvinsi(p) {
  const gantiProv = !provModalAktif || provModalAktif.id !== p.id;
  provModalAktif = p;
  const i = Number(filterBulan.value);

  elemen("modal-mode-provinsi").hidden = false;
  elemen("modal-mode-ringkasan").hidden = true;

  elemen("modal-judul").textContent = p.nama;
  elemen("modal-wilayah").textContent = p.wilayah;
  elemen("modal-kode").textContent = KODE_PROV[p.id] || p.nama.slice(0, 5).toUpperCase();

  const twp = p.twp90[i];
  const lRisiko = elemen("modal-risiko");
  lRisiko.className = "lencana-risiko " + (twp >= 4 ? "tinggi" : twp >= 2 ? "sedang" : "rendah");
  lRisiko.textContent = twp >= 4 ? "Risiko Tinggi (≥ 4%)" : twp >= 2 ? "Risiko Sedang (2–4%)" : "Risiko Rendah (< 2%)";

  const ubahOs = ((p.outstanding[11] / p.outstanding[0]) - 1) * 100;
  const ubahTwp = p.twp90[11] - p.twp90[0];
  const ubahRek = ((p.rekening[11] / p.rekening[0]) - 1) * 100;
  const estMacet = (p.outstanding[i] * twp) / 100;
  const porsiNas = (p.outstanding[i] / DATA.nasional.outstanding[i]) * 100;

  elemen("mkpi-os").textContent = p.outstanding[i] >= 1000 ? triliunRingkas(p.outstanding[i], 2) : miliarRingkas(p.outstanding[i], 1);
  elemen("mkpi-os-ubah").textContent = `${ubahOs >= 0 ? "Naik +" : "Turun "}${formatAngka(ubahOs, 1)}% (Jan ke Des)`;
  elemen("mkpi-twp").textContent = persen(twp, 2);
  elemen("mkpi-twp-ubah").textContent = `${ubahTwp >= 0 ? "+" : ""}${formatAngka(ubahTwp, 2)} poin (Jan ke Des)`;
  elemen("mkpi-rek").textContent = formatAngka(Math.round(p.rekening[i]));
  elemen("mkpi-rek-ubah").textContent = `${ubahRek >= 0 ? "Naik +" : "Turun "}${formatAngka(ubahRek, 1)}% (Jan ke Des)`;
  elemen("mkpi-macet").textContent = estMacet >= 1000 ? triliunRingkas(estMacet, 2) : miliarRingkas(estMacet, 1);

  const rankOs = [...DATA.provinsi].sort((a, b) => b.outstanding[i] - a.outstanding[i]).findIndex((x) => x.id === p.id) + 1;
  const rankTwp = [...DATA.provinsi].sort((a, b) => b.twp90[i] - a.twp90[i]).findIndex((x) => x.id === p.id) + 1;
  elemen("modal-rank-os").textContent = `#${rankOs} Nasional`;
  elemen("modal-rank-twp").textContent = `#${rankTwp} Nasional`;
  elemen("modal-porsi").textContent = persen(porsiNas, 2);

  elemen("modal-ringkasan").innerHTML =
    `<strong>Ringkasan ${p.nama}:</strong> Pada ${namaBulan(i)}, ${p.nama} berada di peringkat <strong>#${rankOs}</strong> nasional untuk outstanding (${persen(porsiNas, 2)} dari nasional) dan peringkat <strong>#${rankTwp}</strong> untuk TWP90. Sepanjang Januari sampai Desember 2025, TWP90 bergerak dari ${persen(p.twp90[0])} menjadi ${persen(p.twp90[11])}.`;

  gambarSvgWilayah(p, i);
  bukaKerangkaModal(gantiProv);

  if (adaChart) {
    const seriTwp = p.twp90.slice(0, SETAHUN);
    const seriOs = p.outstanding.slice(0, SETAHUN).map((v) => v / 1000);
    const radiusTitik = seriTwp.map((_, m) => (i < SETAHUN && m === i ? 6 : 3));

    if (!grafik.modal) {
      grafik.modal = new Chart("chart-modal", {
        type: "line",
        data: {
          labels: DATA.bulan.map((_, m) => namaBulan(m, "short")),
          datasets: [
            {
              label: "TWP90 (%)",
              data: seriTwp,
              borderColor: WARNA.dki,
              backgroundColor: "rgba(224, 74, 27, 0.1)",
              fill: true,
              borderWidth: 2.5,
              tension: 0.28,
              pointRadius: radiusTitik,
              yAxisID: "y",
            },
            {
              label: "Outstanding (Triliun Rp)",
              data: seriOs,
              borderColor: WARNA.jawa,
              backgroundColor: WARNA.jawa,
              borderWidth: 2.3,
              tension: 0.28,
              pointRadius: radiusTitik,
              yAxisID: "y1",
            },
          ],
        },
        options: {
          interaction: { mode: "index", intersect: false },
          scales: {
            x: sumbuPolos,
            y: { ...sumbuBergaris, beginAtZero: true, ticks: { maxTicksLimit: 5, callback: (v) => `${v}%` } },
            y1: { position: "right", border: { display: false }, grid: { display: false }, beginAtZero: true, ticks: { maxTicksLimit: 5, callback: (v) => `${formatAngka(v, 1)} T` } },
          },
          plugins: {
            legend: { display: true, position: "top", labels: { boxWidth: 10, usePointStyle: true } },
            tooltip: {
              callbacks: {
                title: ([t]) => namaBulan(t.dataIndex),
                label: (t) => t.datasetIndex === 0 ? ` TWP90: ${persen(t.raw, 2)}` : ` Outstanding: Rp${formatAngka(t.raw, 2)} T`,
              },
            },
          },
        },
      });
    } else {
      grafik.modal.data.datasets[0].data = seriTwp;
      grafik.modal.data.datasets[0].pointRadius = radiusTitik;
      grafik.modal.data.datasets[1].data = seriOs;
      grafik.modal.data.datasets[1].pointRadius = radiusTitik;
      grafik.modal.resize();
      grafik.modal.update();
    }
  }
}

function bukaModalBulan(bulanIdx) {
  provModalAktif = null;
  elemen("modal-mode-provinsi").hidden = true;
  elemen("modal-mode-ringkasan").hidden = false;

  const nas = gabungan(DATA.provinsi, bulanIdx);
  const jawa = gabungan(DATA.provinsi.filter((p) => p.wilayah === "Jawa"), bulanIdx);
  const luar = gabungan(DATA.provinsi.filter((p) => p.wilayah !== "Jawa"), bulanIdx);
  const dki = cariProv(ID_DKI);

  elemen("modal-wilayah").textContent = "Ringkasan Bulanan";
  const lRisiko = elemen("modal-risiko");
  lRisiko.className = "lencana-risiko";
  lRisiko.textContent = `TWP90 Nasional ${persen(nas.twp90)}`;
  elemen("modal-judul").textContent = namaBulan(bulanIdx);

  elemen("ringkasan-kpi-grid").innerHTML = [
    { label: "Nasional", nilai: persen(nas.twp90), sub: `${triliunRingkas(nas.outstanding, 1)} · ${formatAngka(Math.round(nas.rekening))} rek.` },
    { label: "DKI Jakarta", nilai: persen(dki.twp90[bulanIdx]), sub: `Outstanding ${triliunRingkas(dki.outstanding[bulanIdx], 2)}` },
    { label: "Pulau Jawa (6 prov.)", nilai: persen(jawa.twp90), sub: `Outstanding ${triliunRingkas(jawa.outstanding, 1)}` },
    { label: "Luar Jawa (32 prov.)", nilai: persen(luar.twp90), sub: `Outstanding ${triliunRingkas(luar.outstanding, 1)}` },
  ].map((k) => `<div class="mkpi"><span>${k.label}</span><strong>${k.nilai}</strong><small>${k.sub}</small></div>`).join("");

  const top5 = [...DATA.provinsi].sort((a, b) => b.twp90[bulanIdx] - a.twp90[bulanIdx]).slice(0, 5);
  elemen("ringkasan-daftar-judul").textContent = `5 Provinsi dengan TWP90 Tertinggi (${namaBulan(bulanIdx)})`;
  elemen("ringkasan-daftar").innerHTML = top5.map((p, idx) =>
    `<button type="button" class="ringkasan-baris" data-buka-prov="${p.id}"><strong>#${idx + 1} ${p.nama}</strong><span>TWP90 ${persen(p.twp90[bulanIdx])} · ${triliunRingkas(p.outstanding[bulanIdx], 1)}</span></button>`).join("");

  elemen("ringkasan-catatan").innerHTML =
    `Klik salah satu provinsi di atas untuk melihat visual wilayah dan tren 12 bulannya, atau terapkan <strong>${namaBulan(bulanIdx)}</strong> sebagai periode aktif di seluruh dashboard.`;
  elemen("ringkasan-aksi").innerHTML =
    `<button type="button" class="tombol-utama-modal" data-pilih-bulan="${bulanIdx}">Tampilkan ${namaBulan(bulanIdx)} di dashboard</button>`;

  bukaKerangkaModal(true);
}

function bukaModalKelompok(namaKelompok, daftarProv, bulanIdx) {
  provModalAktif = null;
  elemen("modal-mode-provinsi").hidden = true;
  elemen("modal-mode-ringkasan").hidden = false;

  const totalNas = gabungan(DATA.provinsi, bulanIdx);
  const g = gabungan(daftarProv, bulanIdx);
  const porsiOs = (g.outstanding / totalNas.outstanding) * 100;
  const porsiMacet = (g.macet / totalNas.macet) * 100;

  elemen("modal-wilayah").textContent = `${daftarProv.length} Provinsi`;
  const lRisiko = elemen("modal-risiko");
  lRisiko.className = "lencana-risiko";
  lRisiko.textContent = namaBulan(bulanIdx);
  elemen("modal-judul").textContent = namaKelompok;

  elemen("ringkasan-kpi-grid").innerHTML = [
    { label: "Porsi Pinjaman", nilai: persen(porsiOs, 1), sub: `Outstanding ${triliunRingkas(g.outstanding, 1)}` },
    { label: "Porsi Pinjaman Macet", nilai: persen(porsiMacet, 1), sub: `Est. macet ${g.macet >= 1000 ? triliunRingkas(g.macet, 2) : miliarRingkas(g.macet, 1)}` },
    { label: "TWP90 Gabungan", nilai: persen(g.twp90), sub: "Tertimbang outstanding" },
    { label: "Total Rekening Aktif", nilai: formatAngka(Math.round(g.rekening)), sub: `${daftarProv.length} provinsi` },
  ].map((k) => `<div class="mkpi"><span>${k.label}</span><strong>${k.nilai}</strong><small>${k.sub}</small></div>`).join("");

  const top5 = [...daftarProv].sort((a, b) => b.outstanding[bulanIdx] - a.outstanding[bulanIdx]).slice(0, 5);
  elemen("ringkasan-daftar-judul").textContent = `Provinsi Terbesar di ${namaKelompok}`;
  elemen("ringkasan-daftar").innerHTML = top5.map((p, idx) =>
    `<button type="button" class="ringkasan-baris" data-buka-prov="${p.id}"><strong>#${idx + 1} ${p.nama}</strong><span>${triliunRingkas(p.outstanding[bulanIdx], 1)} · TWP90 ${persen(p.twp90[bulanIdx])}</span></button>`).join("");

  elemen("ringkasan-catatan").innerHTML =
    `Pada ${namaBulan(bulanIdx)}, <strong>${namaKelompok}</strong> menyumbang <strong>${persen(porsiOs, 1)}</strong> outstanding dan <strong>${persen(porsiMacet, 1)}</strong> pinjaman macet nasional. Klik provinsi untuk membuka profil lengkapnya.`;
  elemen("ringkasan-aksi").innerHTML = "";

  bukaKerangkaModal(true);
}

function tutupModalProvinsi() {
  const latar = elemen("modal-latar");
  if (latar.hidden && !document.body.classList.contains("modal-aktif")) return;
  latar.classList.remove("terbuka");
  document.documentElement.classList.remove("modal-aktif");
  document.body.classList.remove("modal-aktif");
  document.body.style.top = "";
  document.body.style.paddingRight = "";
  window.scrollTo({ top: scrollTersimpan, behavior: "instant" });
  provModalAktif = null;
  setTimeout(() => {
    if (!latar.classList.contains("terbuka")) latar.hidden = true;
  }, 150);
}

elemen("modal-tutup").addEventListener("click", tutupModalProvinsi);
elemen("modal-latar").addEventListener("click", (e) => {
  if (e.target === elemen("modal-latar")) tutupModalProvinsi();
});

elemen("modal-mode-ringkasan").addEventListener("click", (e) => {
  const btnProv = e.target.closest("[data-buka-prov]");
  if (btnProv) {
    const p = cariProv(btnProv.dataset.bukaProv);
    if (p) bukaModalProvinsi(p);
    return;
  }
  const btnBulan = e.target.closest("[data-pilih-bulan]");
  if (btnBulan) {
    jeda();
    filterBulan.value = btnBulan.dataset.pilihBulan;
    tutupModalProvinsi();
    perbarui();
  }
});

// ===== Pencarian Cepat & Filter =====
const inputCari = elemen("cari-provinsi");
const tombolHapusCari = elemen("hapus-cari");
const kotakSaran = elemen("saran-cari");
const selectWilayah = elemen("filter-wilayah");
const selectProvinsi = elemen("filter-provinsi");
const selectRisiko = elemen("filter-risiko");
const tombolReset = elemen("reset-filter");
let hasilSaran = [];
let indeksSaranAktif = -1;

function isiOpsiProvinsi() {
  const sebelumnya = selectProvinsi.value;
  const daftar = [...provinsiMenurutWilayah()].sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  selectProvinsi.innerHTML = `<option value="semua">Semua provinsi (${daftar.length})</option>` +
    daftar.map((p) => `<option value="${p.id}">${p.nama}</option>`).join("");
  const masihAda = daftar.some((p) => p.id === sebelumnya);
  selectProvinsi.value = masihAda ? sebelumnya : "semua";
  filterState.provinsi = selectProvinsi.value;
}

function tutupSaran() {
  kotakSaran.hidden = true;
  inputCari.setAttribute("aria-expanded", "false");
  indeksSaranAktif = -1;
}

function pilihSaran(item) {
  if (!item) return;
  tutupSaran();
  if (item.tipe === "bulan") {
    jeda();
    filterBulan.value = item.idx;
    inputCari.value = "";
    filterState.cari = "";
    tombolHapusCari.hidden = true;
    perbarui();
    return;
  }
  if (item.tipe === "provinsi") {
    bukaModalProvinsi(item.prov);
  }
}

function renderSaran(qRaw) {
  const q = qRaw.trim().toLowerCase();
  if (!q) {
    tutupSaran();
    return;
  }
  const i = Number(filterBulan.value);
  const cocokBulan = KATA_BULAN
    .filter((b) => b.kunci.some((k) => k.startsWith(q) || q.includes(k)) || b.label.toLowerCase().includes(q))
    .slice(0, 2)
    .map((b) => ({ tipe: "bulan", idx: b.idx, label: b.label, meta: "Ganti periode" }));

  const cocokProv = DATA.provinsi
    .filter((p) => cocokCari(p, q))
    .sort((a, b) => b.outstanding[i] - a.outstanding[i])
    .slice(0, 6)
    .map((p) => ({
      tipe: "provinsi",
      prov: p,
      label: p.nama,
      meta: `TWP90 ${persen(p.twp90[i])} · Detail`,
    }));

  hasilSaran = [...cocokBulan, ...cocokProv];
  indeksSaranAktif = hasilSaran.length ? 0 : -1;

  if (!hasilSaran.length) {
    kotakSaran.innerHTML = `<div class="saran-kosong">Tidak ditemukan provinsi atau bulan "${qRaw.replace(/</g, "&lt;")}"</div>`;
  } else {
    kotakSaran.innerHTML = hasilSaran
      .map((it, idx) => `<button type="button" class="saran-item" role="option" data-idx="${idx}" aria-selected="${idx === 0}"><strong>${it.label}</strong><span>${it.meta}</span></button>`)
      .join("");
  }
  kotakSaran.hidden = false;
  inputCari.setAttribute("aria-expanded", "true");
}

function perbaruiStatusFilter(i) {
  const jml = provinsiTersaring(i).length;
  elemen("status-filter").textContent = filterAktif() ? `${jml} dari 38 provinsi` : "38 provinsi";
  tombolReset.hidden = !filterAktif();
}

inputCari.addEventListener("input", () => {
  filterState.cari = inputCari.value;
  tombolHapusCari.hidden = !inputCari.value;
  renderSaran(inputCari.value);
  perbarui();
});

inputCari.addEventListener("focus", () => {
  if (inputCari.value.trim()) renderSaran(inputCari.value);
});

inputCari.addEventListener("keydown", (e) => {
  if (kotakSaran.hidden || !hasilSaran.length) return;
  if (e.key === "ArrowDown") {
    e.preventDefault();
    indeksSaranAktif = (indeksSaranAktif + 1) % hasilSaran.length;
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    indeksSaranAktif = (indeksSaranAktif - 1 + hasilSaran.length) % hasilSaran.length;
  } else if (e.key === "Enter") {
    e.preventDefault();
    pilihSaran(hasilSaran[Math.max(0, indeksSaranAktif)]);
    return;
  } else if (e.key === "Escape") {
    tutupSaran();
    return;
  } else {
    return;
  }
  kotakSaran.querySelectorAll(".saran-item").forEach((el, idx) => {
    el.setAttribute("aria-selected", idx === indeksSaranAktif);
  });
});

kotakSaran.addEventListener("click", (e) => {
  const btn = e.target.closest(".saran-item");
  if (!btn) return;
  pilihSaran(hasilSaran[Number(btn.dataset.idx)]);
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".cari-bungkus")) tutupSaran();
});

tombolHapusCari.addEventListener("click", () => {
  inputCari.value = "";
  filterState.cari = "";
  tombolHapusCari.hidden = true;
  tutupSaran();
  perbarui();
  inputCari.focus();
});

selectWilayah.addEventListener("change", () => {
  filterState.wilayah = selectWilayah.value;
  isiOpsiProvinsi();
  perbarui();
});

selectProvinsi.addEventListener("change", () => {
  filterState.provinsi = selectProvinsi.value;
  perbarui();
});

selectRisiko.addEventListener("change", () => {
  filterState.risiko = selectRisiko.value;
  perbarui();
});

tombolReset.addEventListener("click", () => {
  filterState.wilayah = "semua";
  filterState.provinsi = "semua";
  filterState.risiko = "semua";
  filterState.cari = "";
  selectWilayah.value = "semua";
  selectProvinsi.value = "semua";
  isiOpsiProvinsi();
  selectRisiko.value = "semua";
  inputCari.value = "";
  tombolHapusCari.hidden = true;
  tutupSaran();
  perbarui();
});

// ===== Floating Circle FAB & Centered Pill Navbar (Tetap terbuka sampai klik X!) =====
const fabNav = elemen("fab-nav");
const dockNav = elemen("dock-nav");
const eksplorDock = elemen("eksplor-dock");
const dockItems = [...dockNav.querySelectorAll(".dock-item")];
const daftarBagian = dockItems.map((a) => ({ id: a.dataset.bagian, el: elemen(a.dataset.bagian), link: a })).filter((b) => b.el);
let kunciScrollSpy = null;
let timerKunciSpy = null;

function setAktifDock(id) {
  dockItems.forEach((a) => a.classList.toggle("aktif", a.dataset.bagian === id));
}

fabNav.addEventListener("click", () => {
  const buka = !dockNav.classList.contains("terbuka");
  dockNav.classList.toggle("terbuka", buka);
  eksplorDock.classList.toggle("di-atas-nav", buka);
  dockNav.setAttribute("aria-hidden", String(!buka));
  fabNav.setAttribute("aria-expanded", String(buka));
  fabNav.title = buka ? "Tutup navigasi cepat" : "Buka navigasi cepat";
});

dockItems.forEach((link) => {
  link.addEventListener("click", () => {
    const targetId = link.dataset.bagian;
    kunciScrollSpy = targetId;
    setAktifDock(targetId);
    clearTimeout(timerKunciSpy);
    timerKunciSpy = setTimeout(() => { kunciScrollSpy = null; }, 950);
  });
});

// Lepas kunci klik bila pengguna menggulir manual
const lepasKunciManual = () => {
  if (!kunciScrollSpy) return;
  clearTimeout(timerKunciSpy);
  kunciScrollSpy = null;
};
window.addEventListener("wheel", lepasKunciManual, { passive: true });
window.addEventListener("touchmove", lepasKunciManual, { passive: true });

let rafSpy = null;
window.addEventListener("scroll", () => {
  if (kunciScrollSpy || rafSpy) return;
  rafSpy = requestAnimationFrame(() => {
    rafSpy = null;
    if (kunciScrollSpy) return;
    const posisiY = window.scrollY + 150;
    let aktifId = daftarBagian[0]?.id;
    for (const b of daftarBagian) {
      if (b.el.offsetTop <= posisiY) aktifId = b.id;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
      aktifId = daftarBagian[daftarBagian.length - 1]?.id;
    }
    if (aktifId) setAktifDock(aktifId);
  });
}, { passive: true });

// ===== Filter Periode & Orkestrasi Utama =====
const filterBulan = elemen("filter-bulan");
filterBulan.add(new Option("Keseluruhan 2025", SETAHUN));
DATA.bulan.forEach((_, i) => filterBulan.add(new Option(namaBulan(i), i)));
isiOpsiProvinsi();

const adaChart = typeof Chart !== "undefined";
const adaPeta = typeof L !== "undefined";

function perbarui() {
  const i = Number(filterBulan.value);
  const periode = i === SETAHUN ? "rata-rata 2025" : namaBulan(i);
  document.querySelectorAll(".periode").forEach((el) => { el.textContent = periode; });
  perbaruiLabelEksplor(i);
  perbaruiStatusFilter(i);
  renderKartu(i);
  renderTabel(i);
  renderInsight(i);
  if (adaPeta) renderPeta(i);
  if (adaChart) {
    renderTren();
    renderPorsi(i);
    renderBar(i);
    renderScatter(i);
  }
  if (provModalAktif) bukaModalProvinsi(provModalAktif);
}

if (!adaChart || !adaPeta) {
  elemen("pesan").hidden = false;
  elemen("pesan").textContent = "Sebagian grafik gagal dimuat. Periksa koneksi internet, lalu muat ulang halaman. Tabel semua provinsi tetap bisa dibaca.";
}
if (adaChart) {
  aturChart();
  siapkanKontrolTren();
  siapkanKontrolBar();
}

document.querySelectorAll("[data-urut]").forEach((tombol) => tombol.addEventListener("click", () => {
  const kolom = tombol.dataset.urut;
  urutan = { kolom, naik: kolom === urutan.kolom ? !urutan.naik : kolom === "nama" };
  renderTabel(Number(filterBulan.value));
}));

elemen("tabel").addEventListener("click", (e) => {
  const baris = e.target.closest("tr.baris-prov");
  if (!baris) return;
  const prov = cariProv(baris.dataset.id);
  if (prov) bukaModalProvinsi(prov);
});

elemen("tabel").addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const baris = e.target.closest("tr.baris-prov");
  if (!baris) return;
  e.preventDefault();
  const prov = cariProv(baris.dataset.id);
  if (prov) bukaModalProvinsi(prov);
});

const areaGulir = document.querySelector(".gulir");
let sembunyikan;
areaGulir.addEventListener("scroll", () => {
  areaGulir.classList.add("digulir");
  clearTimeout(sembunyikan);
  sembunyikan = setTimeout(() => areaGulir.classList.remove("digulir"), 800);
});

// ===== Floating Glass Navbar: Eksplor Data (Jeda 2,75 dtk per bulan + Outline Progress Wait Timer + Kembali ke Filter Awal!) =====
const tombolPutar = elemen("putar");
const labelPeriodeEksplor = elemen("eksplor-periode-kini");
const svgBorderEksplor = elemen("eksplor-border-svg");
const trackBorderEksplor = elemen("eksplor-border-track");
const progresBorderEksplor = elemen("eksplor-border-progress");
const JEDA_BULAN_MS = 2750; // Tambahan jeda tenang ~1,3 detik per bulan agar nyaman dibaca
let sedangPutar = false;
let timerLangkah = null;
let rafProgresEksplor = null;
let periodeSebelumPutar = SETAHUN;

function ukuriOutlineEksplor() {
  if (!tombolPutar || !svgBorderEksplor || !trackBorderEksplor || !progresBorderEksplor) return;
  const r = tombolPutar.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const w = r.width;
  const h = r.height;
  const inset = 1.4;
  const rw = Math.max(w - inset * 2, 10);
  const rh = Math.max(h - inset * 2, 10);
  const rad = rh / 2;
  svgBorderEksplor.setAttribute("viewBox", `0 0 ${w.toFixed(1)} ${h.toFixed(1)}`);
  [trackBorderEksplor, progresBorderEksplor].forEach((rect) => {
    rect.setAttribute("x", String(inset));
    rect.setAttribute("y", String(inset));
    rect.setAttribute("width", rw.toFixed(1));
    rect.setAttribute("height", rh.toFixed(1));
    rect.setAttribute("rx", rad.toFixed(1));
    rect.setAttribute("ry", rad.toFixed(1));
  });
}

if (typeof ResizeObserver !== "undefined" && tombolPutar) {
  new ResizeObserver(() => ukuriOutlineEksplor()).observe(tombolPutar);
}
window.addEventListener("resize", ukuriOutlineEksplor);

function perbaruiLabelEksplor(i) {
  if (!labelPeriodeEksplor) return;
  labelPeriodeEksplor.textContent = i === SETAHUN ? "Keseluruhan 2025" : namaBulan(i);
  requestAnimationFrame(ukuriOutlineEksplor);
}

function jalankanAnimasiOutlineJeda(durasiMs) {
  cancelAnimationFrame(rafProgresEksplor);
  if (!progresBorderEksplor) return;
  if (tanpaAnimasi) {
    progresBorderEksplor.style.strokeDashoffset = "0";
    return;
  }
  const mulai = performance.now();
  const langkah = (kini) => {
    if (!sedangPutar) return;
    const p = Math.min((kini - mulai) / durasiMs, 1);
    progresBorderEksplor.style.strokeDashoffset = (100 * (1 - p)).toFixed(2);
    if (p < 1) rafProgresEksplor = requestAnimationFrame(langkah);
  };
  progresBorderEksplor.style.strokeDashoffset = "100";
  rafProgresEksplor = requestAnimationFrame(langkah);
}

function jeda(kembalikanPeriode = false) {
  const duluPutar = sedangPutar;
  sedangPutar = false;
  clearTimeout(timerLangkah);
  timerLangkah = null;
  cancelAnimationFrame(rafProgresEksplor);
  rafProgresEksplor = null;
  tombolPutar.classList.remove("aktif");
  tombolPutar.setAttribute("aria-pressed", "false");
  if (progresBorderEksplor) progresBorderEksplor.style.strokeDashoffset = "100";
  if (kembalikanPeriode) {
    filterBulan.value = periodeSebelumPutar;
    perbarui();
  } else if (duluPutar && grafik.scatter) {
    renderScatter(Number(filterBulan.value));
  }
}

function jalankanLangkahEksplor(bulanIdx) {
  if (!sedangPutar) return;
  filterBulan.value = bulanIdx;
  perbarui();
  jalankanAnimasiOutlineJeda(JEDA_BULAN_MS);
  timerLangkah = setTimeout(() => {
    if (!sedangPutar) return;
    if (bulanIdx < SETAHUN - 1) {
      jalankanLangkahEksplor(bulanIdx + 1);
    } else {
      // Selesai Desember -> kembali otomatis ke filter Periode yang disetting user sebelumnya!
      jeda(true);
    }
  }, JEDA_BULAN_MS);
}

tombolPutar.addEventListener("click", () => {
  if (sedangPutar) return jeda(false);
  periodeSebelumPutar = Number(filterBulan.value);
  sedangPutar = true;
  tombolPutar.classList.add("aktif");
  tombolPutar.setAttribute("aria-pressed", "true");
  ukuriOutlineEksplor();
  jalankanLangkahEksplor(0);
});

filterBulan.addEventListener("change", () => {
  jeda(false);
  perbarui();
});
elemen("metrik-peta").addEventListener("change", () => {
  if (adaPeta) renderPeta(Number(filterBulan.value));
  if (provModalAktif) gambarSvgWilayah(provModalAktif, Number(filterBulan.value));
});

perbarui();

// ===== Animasi saat digulir (CSS fade-in + Chart.js entrance) =====
const PENGGAMBAR = { "chart-tren": renderTren, "chart-porsi": renderPorsi, peta: renderPeta, "chart-bar": renderBar, "chart-scatter": renderScatter };

function tampilkan(id) {
  if (terlihat.has(id) || !(id === "peta" ? adaPeta : adaChart)) return;
  terlihat.add(id);
  PENGGAMBAR[id](Number(filterBulan.value));
}

const pengamatChart = new IntersectionObserver((daftar) => {
  daftar.filter((e) => e.isIntersecting).forEach((e, urutanMasuk) => {
    pengamatChart.unobserve(e.target);
    setTimeout(() => tampilkan(e.target.id), urutanMasuk * 300);
  });
}, { threshold: 0.18 });
Object.keys(PENGGAMBAR).forEach((id) => pengamatChart.observe(elemen(id)));

if (!tanpaAnimasi) {
  const kartuSemua = document.querySelectorAll(".kartu");
  kartuSemua.forEach((k) => k.classList.add("siap-muncul"));
  const pengamatKartu = new IntersectionObserver((daftar) => {
    daftar.filter((e) => e.isIntersecting).forEach((e, idx) => {
      pengamatKartu.unobserve(e.target);
      e.target.style.animationDelay = `${Math.min(idx * 65, 195)}ms`;
      e.target.classList.remove("siap-muncul");
      e.target.classList.add("muncul");
    });
  }, { threshold: 0.06 });
  kartuSemua.forEach((k) => pengamatKartu.observe(k));
}

// Tombol Escape menutup pop-up detail dan saran pencarian
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  tutupModalProvinsi();
  tutupSaran();
});

// Teks di kanvas digambar ulang setelah font selesai dimuat
document.fonts.ready.then(() => Object.values(grafik).forEach((g) => g.update("none")));
