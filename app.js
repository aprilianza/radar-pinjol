// Posisi bulan i: 0 = Januari, 11 = Desember

const formatAngka = (n, desimal = 0) =>
  n.toLocaleString("id-ID", { minimumFractionDigits: desimal, maximumFractionDigits: desimal });

const namaBulan = (i) =>
  new Date(2025, i).toLocaleDateString("id-ID", { month: "long", year: "numeric" });

// ===== Kartu angka =====
function renderKartu(i) {
}

// ===== Line chart tren =====
function renderTren() {
}

// ===== Peta provinsi =====
// Metrik terpilih: document.getElementById("metrik-peta").value
function renderPeta(i) {
}

// ===== Bar chart 10 provinsi =====
// Dipanggil ulang tiap ganti bulan: perbarui chart yang sudah ada, jangan membuat yang baru
function renderBar(i) {
}

// ===== Scatter plot =====
function renderScatter(i) {
}

// ===== Filter =====
const filterBulan = document.getElementById("filter-bulan");
DATA.bulan.forEach((_, i) => filterBulan.add(new Option(namaBulan(i), i)));
filterBulan.value = DATA.bulan.length - 1;

function perbarui() {
  const i = Number(filterBulan.value);
  renderKartu(i);
  renderPeta(i);
  renderBar(i);
  renderScatter(i);
}

filterBulan.addEventListener("change", perbarui);
document.getElementById("metrik-peta").addEventListener("change", () => renderPeta(Number(filterBulan.value)));

renderTren();
perbarui();
