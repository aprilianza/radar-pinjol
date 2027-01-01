/* ==========================================================================
   Radar Pinjol | Visualisasi Spasial & Analitik LPBBTI OJK 2025
   Sumber: Statistik LPBBTI OJK Desember 2025 (12 Tabel Terintegrasi)
   ========================================================================== */

(() => {
  "use strict";

  // ===== Format & Helper =====
  const fmt = (n, dec = 0) =>
    Number(n).toLocaleString("id-ID", {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    });

  const SETAHUN = DATA.bulan.length; // 12 = Keseluruhan 2025 (Rata-rata 12 bulan)
  const ANIM_SEQ = [SETAHUN, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const ID_DKI = "31";
  const tanpaAnimasi = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (id) => document.getElementById(id);

  const namaBulan = (i, style = "long") => {
    if (i === SETAHUN) return style === "short" ? "Keseluruhan 2025" : "Keseluruhan 2025";
    return new Date(2025, i, 1).toLocaleDateString(
      "id-ID",
      style === "long" ? { month: "long", year: "numeric" } : { month: style }
    );
  };

  const triliun = (miliar, dec = 1) => `Rp${fmt(miliar / 1000, dec)} T`;
  const triliunFull = (miliar, dec = 1) => `Rp${fmt(miliar / 1000, dec)} triliun`;
  const miliarFmt = (miliar, dec = 1) => `Rp${fmt(miliar, dec)} M`;
  const persen = (n, dec = 2) => `${fmt(n, dec)}%`;

  const WARNA = {
    nasional: "#064e3b",
    jawa: "#059669",
    luar: "#d97706",
    dki: "#dc2626",
    grid: "#e5efe8",
    slate: "#5a7668",
  };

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

  const BULAN_KEYWORDS = [
    { keys: ["keseluruhan", "semua", "rata", "tahunan"], idx: SETAHUN },
    { keys: ["januari", "jan"], idx: 0 },
    { keys: ["februari", "feb"], idx: 1 },
    { keys: ["maret", "mar"], idx: 2 },
    { keys: ["april", "apr"], idx: 3 },
    { keys: ["mei"], idx: 4 },
    { keys: ["juni", "jun"], idx: 5 },
    { keys: ["juli", "jul"], idx: 6 },
    { keys: ["agustus", "agu", "ags"], idx: 7 },
    { keys: ["september", "sep"], idx: 8 },
    { keys: ["oktober", "okt"], idx: 9 },
    { keys: ["november", "nov"], idx: 10 },
    { keys: ["desember", "des"], idx: 11 },
  ];

  const cariProv = (id) => DATA.provinsi.find((p) => p.id === id);

  const kelompok = (p) =>
    p.id === ID_DKI ? "dki" : p.wilayah === "Jawa" ? "jawa" : "luar";

  const sum = (a) => a.reduce((t, v) => t + v, 0);

  function avg(arr) {
    const valid = arr.filter((v) => v !== null && v !== undefined && !Number.isNaN(v));
    return valid.length ? sum(valid) / valid.length : 0;
  }

  function ambilNilai(arr, i) {
    return i === SETAHUN ? avg(arr.slice(0, SETAHUN)) : arr[i];
  }

  function gabungan(list, i) {
    const outstanding = list.reduce((s, p) => s + p.outstanding[i], 0);
    const penyaluran = list.reduce((s, p) => s + p.penyaluran[i], 0);
    const rekening = list.reduce((s, p) => s + p.rekening[i], 0);
    const macet = list.reduce((s, p) => s + (p.outstanding[i] * p.twp90[i]) / 100, 0);
    return {
      outstanding,
      penyaluran,
      rekening,
      macet,
      twp90: outstanding > 0 ? (macet / outstanding) * 100 : 0,
    };
  }

  function movingAverage(arr, win = 3) {
    return arr.map((_, idx) => {
      if (idx < win - 1) return null;
      let total = 0;
      for (let k = idx - win + 1; k <= idx; k++) total += arr[k];
      return total / win;
    });
  }

  function pearsonLogLog(provs, i) {
    const pts = provs
      .filter((p) => p.outstanding[i] > 0 && p.twp90[i] > 0)
      .map((p) => [Math.log10(p.outstanding[i]), Math.log10(p.twp90[i])]);
    const n = pts.length;
    if (n < 3) return 0;
    const mx = pts.reduce((s, [x]) => s + x, 0) / n;
    const my = pts.reduce((s, [, y]) => s + y, 0) / n;
    let num = 0, dx = 0, dy = 0;
    pts.forEach(([x, y]) => {
      num += (x - mx) * (y - my);
      dx += (x - mx) ** 2;
      dy += (y - my) ** 2;
    });
    return dx && dy ? num / Math.sqrt(dx * dy) : 0;
  }

  // ===== Precompute index 12 (Keseluruhan 2025 / Rata-rata 12 bulan) =====
  {
    const nas = DATA.nasional;
    const wTwp = sum(nas.twp90.map((v, idx) => v * nas.outstanding[idx])) / sum(nas.outstanding);
    nas.outstanding.push(sum(nas.outstanding) / SETAHUN);
    nas.rekening.push(sum(nas.rekening) / SETAHUN);
    nas.twp90.push(wTwp);
    nas.tkb90.push(100 - wTwp);
    nas.penyaluran.push(sum(nas.penyaluran) / SETAHUN);
    nas.penyaluranProduktif.push(sum(nas.penyaluranProduktif) / SETAHUN);
    nas.porsiProduktif.push(avg(nas.porsiProduktif));
    nas.kerjasamaLJK.push(sum(nas.kerjasamaLJK) / SETAHUN);
    nas.akumulasi.push(nas.akumulasi[SETAHUN - 1]);
    nas.roa.push(avg(nas.roa));
    nas.roe.push(avg(nas.roe));
    nas.bopo.push(avg(nas.bopo));
  }
  DATA.provinsi.forEach((p) => {
    const wTwp = sum(p.twp90.map((v, idx) => v * p.outstanding[idx])) / sum(p.outstanding);
    p.outstanding.push(sum(p.outstanding) / SETAHUN);
    p.rekening.push(sum(p.rekening) / SETAHUN);
    p.penyaluran.push(sum(p.penyaluran) / SETAHUN);
    p.twp90.push(wTwp);
  });

  // ===== Global Dashboard State =====
  const state = {
    bulan: SETAHUN,
    wilayah: "semua",
    risiko: "semua",
    cari: "",
    metrikTren: "twp90",
    tampilMA3: false,
    metrikTop: "outstanding",
    bubbleMode: false,
    tabDeep: "demografi",
    builtDeepTab: null, // Enables smooth in-place Chart.js updates without destroy flicker!
    urut: { kolom: "outstanding", naik: false },
    provinsiAktif: null,
    heroSeqPos: 0, // Independent hero animation index (0..12 -> Keseluruhan 2025, Jan..Des)
  };

  function cocokRisiko(p, i) {
    const t = p.twp90[i];
    if (state.risiko === "tinggi") return t >= 4;
    if (state.risiko === "sedang") return t >= 2 && t < 4;
    if (state.risiko === "rendah") return t < 2;
    return true;
  }

  function provinsiWilayahDanRisiko(i = state.bulan) {
    let list = DATA.provinsi;
    if (state.wilayah === "jawa") list = list.filter((p) => p.wilayah === "Jawa");
    else if (state.wilayah === "luar") list = list.filter((p) => p.wilayah !== "Jawa");
    else if (state.wilayah === "tanpa-dki") list = list.filter((p) => p.id !== ID_DKI);
    return list.filter((p) => cocokRisiko(p, i));
  }

  function cocokCari(p, q) {
    if (!q) return true;
    const namaMatch = p.nama.toLowerCase().includes(q);
    const kodeMatch = (KODE_PROV[p.id] || "").toLowerCase().includes(q);
    if (namaMatch || kodeMatch) return true;
    // Exact region keyword matching so "jawa" does NOT falsely match "Luar Jawa"
    if (q === "jawa" || q === "pulau jawa") return p.wilayah === "Jawa";
    if (q === "luar" || q === "luar jawa") return p.wilayah === "Luar Jawa";
    return false;
  }

  function provinsiTersaring(i = state.bulan) {
    const base = provinsiWilayahDanRisiko(i);
    const q = state.cari.trim().toLowerCase();
    if (!q) return base;
    return base
      .filter((p) => cocokCari(p, q))
      .sort((a, b) => {
        const aDirect = a.nama.toLowerCase().includes(q) || (KODE_PROV[a.id] || "").toLowerCase().includes(q) ? 0 : 1;
        const bDirect = b.nama.toLowerCase().includes(q) || (KODE_PROV[b.id] || "").toLowerCase().includes(q) ? 0 : 1;
        return aDirect - bDirect || b.outstanding[i] - a.outstanding[i];
      });
  }

  // ===== INDEPENDENT BIG FRAMELESS HERO INDONESIA RADAR MAP + FLOATING HOTSPOT CALLOUT =====
  const HERO_RAMP = ["#d1fae5", "#6ee7b7", "#fde047", "#fb923c", "#dc2626"];
  const HERO_BATAS = [1, 2, 3, 5];
  const heroColor = (twp) => HERO_RAMP[HERO_BATAS.filter((b) => twp >= b).length];
  const HERO_W = 1120;
  const HERO_H = 430;
  const heroPaths = new Map();
  const heroCentroids = new Map();
  let heroPulseGroup = null;
  let heroTopProvId = ID_DKI;

  function buildHeroIndonesiaSVG() {
    if (typeof PETA === "undefined") return;
    const svg = el("hero-indonesia-svg");
    const ns = "http://www.w3.org/2000/svg";

    let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
    const walk = (coords) => {
      if (typeof coords[0] === "number") {
        if (coords[0] < minLon) minLon = coords[0];
        if (coords[0] > maxLon) maxLon = coords[0];
        if (coords[1] < minLat) minLat = coords[1];
        if (coords[1] > maxLat) maxLat = coords[1];
      } else {
        coords.forEach(walk);
      }
    };
    PETA.features.forEach((f) => walk(f.geometry.coordinates));

    const padX = 16, padTop = 62, padBottom = 16;
    const sc = Math.min((HERO_W - padX * 2) / (maxLon - minLon), (HERO_H - padTop - padBottom) / (maxLat - minLat));
    const offX = (HERO_W - (maxLon - minLon) * sc) / 2;
    const mapH = (maxLat - minLat) * sc;
    const offYBottom = padBottom + Math.max(0, (HERO_H - padTop - padBottom - mapH) / 2);
    const proj = ([lon, lat]) => [offX + (lon - minLon) * sc, HERO_H - (offYBottom + (lat - minLat) * sc)];

    const ringToD = (ring) =>
      ring
        .map((pt, idx) => {
          const [x, y] = proj(pt);
          return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ") + " Z";

    const tooltip = el("hero-map-tooltip");
    const canvasWrap = el("hero-svg-canvas");

    PETA.features.forEach((feat) => {
      const id = feat.properties.id;
      const geom = feat.geometry;
      const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
      let dStr = "";
      let sumX = 0, sumY = 0, cnt = 0;

      polys.forEach((poly) => {
        poly.forEach((ring, rIdx) => {
          dStr += ringToD(ring) + " ";
          if (rIdx === 0) {
            ring.forEach((pt) => {
              const [x, y] = proj(pt);
              sumX += x;
              sumY += y;
              cnt += 1;
            });
          }
        });
      });

      const pathEl = document.createElementNS(ns, "path");
      pathEl.setAttribute("d", dStr.trim());
      pathEl.setAttribute("class", "indo-prov");
      pathEl.dataset.pid = id;

      pathEl.addEventListener("mousemove", (ev) => {
        const prov = DATA.provinsi.find((p) => p.id === id);
        if (!prov) return;
        const mIdx = ANIM_SEQ[state.heroSeqPos];
        tooltip.hidden = false;
        tooltip.innerHTML =
          `<strong>${prov.nama}</strong> (${namaBulan(mIdx)})<br>` +
          `TWP90: <strong>${persen(prov.twp90[mIdx], 2)}</strong> · Outstanding: ${triliun(prov.outstanding[mIdx], 1)}<br>` +
          `<span style="color:#bef264;font-size:11px">Klik untuk lihat detail wilayah</span>`;
        const rect = canvasWrap.getBoundingClientRect();
        const tx = Math.min(rect.width - 210, Math.max(10, ev.clientX - rect.left + 14));
        const ty = Math.max(10, ev.clientY - rect.top - 58);
        tooltip.style.left = `${tx}px`;
        tooltip.style.top = `${ty}px`;
      });
      pathEl.addEventListener("mouseleave", () => {
        tooltip.hidden = true;
      });
      pathEl.addEventListener("click", () => {
        const prov = DATA.provinsi.find((p) => p.id === id);
        if (prov) openProvinceModal(prov);
      });

      svg.appendChild(pathEl);
      heroPaths.set(id, pathEl);

      if (id === ID_DKI) {
        heroCentroids.set(id, proj([106.83, -6.2]));
      } else if (cnt > 0) {
        heroCentroids.set(id, [sumX / cnt, sumY / cnt]);
      }
    });

    // Smooth gliding hotspot radar beacon
    heroPulseGroup = document.createElementNS(ns, "g");
    heroPulseGroup.style.transition = "transform 0.85s cubic-bezier(0.22, 1, 0.36, 1)";
    const ring = document.createElementNS(ns, "circle");
    ring.setAttribute("r", "12");
    ring.setAttribute("class", "radar-ring-pulse");
    const core = document.createElementNS(ns, "circle");
    core.setAttribute("r", "5.8");
    core.setAttribute("fill", "#dc2626");
    core.setAttribute("stroke", "#ffffff");
    core.setAttribute("stroke-width", "2.2");
    core.style.pointerEvents = "none";
    heroPulseGroup.appendChild(ring);
    heroPulseGroup.appendChild(core);
    svg.appendChild(heroPulseGroup);

    el("hero-hotspot-float").addEventListener("click", () => {
      const prov = DATA.provinsi.find((p) => p.id === heroTopProvId);
      if (prov) openProvinceModal(prov);
    });
    window.addEventListener("resize", () => positionHeroHotspot(heroTopProvId));
  }

  function positionHeroHotspot(provId) {
    const pos = heroCentroids.get(provId);
    const svg = el("hero-indonesia-svg");
    const wrap = el("hero-svg-canvas");
    const callout = el("hero-hotspot-float");
    if (!pos || !svg || !wrap || !callout) return;

    const svgRect = svg.getBoundingClientRect();
    const wrapRect = wrap.getBoundingClientRect();
    if (!svgRect.width || !svgRect.height) return;

    const scale = Math.min(svgRect.width / HERO_W, svgRect.height / HERO_H);
    const renderedW = HERO_W * scale;
    const renderedH = HERO_H * scale;
    const originX = (svgRect.left - wrapRect.left) + (svgRect.width - renderedW) / 2;
    const originY = (svgRect.top - wrapRect.top) + (svgRect.height - renderedH) / 2;

    const px = originX + pos[0] * scale;
    const py = originY + pos[1] * scale;

    callout.style.left = `${px.toFixed(1)}px`;
    callout.style.top = `${py.toFixed(1)}px`;

    callout.classList.remove("anchor-left-bottom", "anchor-top-right", "anchor-right", "anchor-left");
    if (provId === ID_DKI) callout.classList.add("anchor-left-bottom");
    else if (provId === "52") callout.classList.add("anchor-top-right");
    else if (provId === "65" || pos[1] < HERO_H * 0.42) callout.classList.add("anchor-right");
    else callout.classList.add(pos[0] > HERO_W * 0.65 ? "anchor-left" : "anchor-right");
  }

  function updateHeroIndependentFrame(seqPos) {
    if (!heroPaths.size) return;
    const mIdx = ANIM_SEQ[seqPos];
    DATA.provinsi.forEach((p) => {
      const node = heroPaths.get(p.id);
      if (node) node.style.fill = heroColor(p.twp90[mIdx]);
    });

    const topRisk = [...DATA.provinsi].sort((a, b) => b.twp90[mIdx] - a.twp90[mIdx])[0];
    heroTopProvId = topRisk.id;
    el("hero-map-period").textContent = namaBulan(mIdx);
    el("hero-auto-twp").textContent = persen(DATA.nasional.twp90[mIdx], 2);
    el("hero-auto-os").textContent = triliun(DATA.nasional.outstanding[mIdx], 1);
    el("hero-auto-tkb").textContent = persen(DATA.nasional.tkb90[mIdx], 2);
    el("hero-spot-top").textContent = `${topRisk.nama} · ${persen(topRisk.twp90[mIdx], 2)}`;
    el("hero-spot-sub").textContent = `Outstanding ${triliun(topRisk.outstanding[mIdx], 1)} · Klik detail`;

    el("hero-step-counter").textContent = `${seqPos + 1} / ${ANIM_SEQ.length}`;
    el("hero-auto-bar-fill").style.width = `${((seqPos + 1) / ANIM_SEQ.length) * 100}%`;

    const pos = heroCentroids.get(topRisk.id);
    if (pos && heroPulseGroup) {
      heroPulseGroup.setAttribute("transform", `translate(${pos[0].toFixed(1)}, ${pos[1].toFixed(1)})`);
    }
    positionHeroHotspot(topRisk.id);
  }

  function startIndependentHeroAnimation() {
    updateHeroIndependentFrame(0);
    requestAnimationFrame(() => positionHeroHotspot(heroTopProvId));
    if (tanpaAnimasi) return;
    setInterval(() => {
      state.heroSeqPos = (state.heroSeqPos + 1) % ANIM_SEQ.length;
      updateHeroIndependentFrame(state.heroSeqPos);
    }, 2400);
  }

  // ===== SMOOTH KPI COUNT-UP =====
  const kpiPrev = { outstanding: 0, rekening: 0, twp90: 0, penyaluran: 0 };
  let kpiRaf;

  function renderKPIs(i) {
    const nas = DATA.nasional;
    const osNow = nas.outstanding[i];
    const rekNow = nas.rekening[i];
    const twpNow = nas.twp90[i];
    const penNow = nas.penyaluran[i];
    const akumNow = nas.akumulasi[i];
    const macetNow = (osNow * twpNow) / 100;

    const dOs = ((osNow / nas.outstanding[0]) - 1) * 100;
    const dRek = ((rekNow / nas.rekening[0]) - 1) * 100;
    const dTwp = twpNow - nas.twp90[0];

    if (i === SETAHUN) {
      el("ubah-outstanding").textContent = "Rata-rata posisi 12 bulan 2025";
      el("ubah-rekening").textContent = "Rata-rata rekening penerima bulanan";
      el("ubah-twp90").textContent = `Rata-rata tertimbang · Est. macet ${triliun(macetNow)}`;
      el("ubah-penyaluran").textContent = `Akumulasi historis ${triliun(akumNow)}`;
    } else if (i === 0) {
      el("ubah-outstanding").textContent = "Bulan dasar pembanding (Januari 2025)";
      el("ubah-rekening").textContent = "Bulan dasar pembanding (Januari 2025)";
      el("ubah-twp90").textContent = `Est. pinjaman macet ${triliun(macetNow)}`;
      el("ubah-penyaluran").textContent = `Akumulasi historis ${triliun(akumNow)}`;
    } else {
      el("ubah-outstanding").textContent = `${dOs >= 0 ? "Naik +" : "Turun "}${fmt(dOs, 1)}% dari Januari`;
      el("ubah-rekening").textContent = `${dRek >= 0 ? "Naik +" : "Turun "}${fmt(dRek, 1)}% dari Januari`;
      el("ubah-twp90").textContent = `${dTwp >= 0 ? "+" : ""}${fmt(dTwp, 2)} poin persen · Est. ${triliun(macetNow)}`;
      el("ubah-penyaluran").textContent = `Akumulasi historis ${triliun(akumNow)}`;
    }

    const targets = { outstanding: osNow, rekening: rekNow, twp90: twpNow, penyaluran: penNow };
    const starts = { ...kpiPrev };
    cancelAnimationFrame(kpiRaf);
    const t0 = performance.now();
    const dur = tanpaAnimasi ? 0 : 680;

    const tick = (now) => {
      const p = dur === 0 ? 1 : Math.min((now - t0) / dur, 1);
      const ease = 1 - (1 - p) ** 3;
      const curOs = starts.outstanding + (targets.outstanding - starts.outstanding) * ease;
      const curRek = starts.rekening + (targets.rekening - starts.rekening) * ease;
      const curTwp = starts.twp90 + (targets.twp90 - starts.twp90) * ease;
      const curPen = starts.penyaluran + (targets.penyaluran - starts.penyaluran) * ease;

      el("angka-outstanding").textContent = triliun(curOs, 1);
      el("angka-rekening").textContent = fmt(Math.round(curRek));
      el("angka-twp90").textContent = persen(curTwp, 2);
      el("angka-penyaluran").textContent = triliun(curPen, 1);

      if (p < 1) kpiRaf = requestAnimationFrame(tick);
      else Object.assign(kpiPrev, targets);
    };
    tick(t0);
  }

  // ===== CHART.JS GLOBAL CONFIG =====
  const charts = {};
  const adaChart = typeof Chart !== "undefined";
  const adaPeta = typeof L !== "undefined";

  const directLabelPlugin = {
    id: "directLabelPlugin",
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      ctx.save();
      ctx.font = `700 12px ${Chart.defaults.font.family}`;
      ctx.textBaseline = "middle";
      chart.data.datasets.forEach((ds, d) => {
        if (!ds.directLabel || !chart.isDatasetVisible(d)) return;
        chart.getDatasetMeta(d).data.forEach((pt, idx) => {
          const text = ds.directLabel(idx);
          if (!text) return;
          ctx.fillStyle = ds.directLabelColor || "#0c2017";
          const w = ctx.measureText(text).width;
          const xRight = pt.x + 8;
          const fits = xRight + w <= chart.width - 4;
          ctx.fillText(text, fits ? xRight : pt.x - 8 - w, fits ? pt.y : pt.y - 10);
        });
      });
      ctx.restore();
    },
  };

  const refLinePlugin = {
    id: "refLinePlugin",
    afterDatasetsDraw(chart) {
      const refY = chart.options.plugins?.refLine?.y;
      if (refY === undefined || refY === null) return;
      const yScale = chart.scales.y;
      const xScale = chart.scales.x;
      if (!yScale || !xScale) return;
      const py = yScale.getPixelForValue(refY);
      if (py < yScale.top || py > yScale.bottom) return;

      const { ctx } = chart;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(6, 78, 59, 0.55)";
      ctx.lineWidth = 1.4;
      ctx.moveTo(xScale.left, py);
      ctx.lineTo(xScale.right, py);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = "#064e3b";
      ctx.font = `700 11.5px ${Chart.defaults.font.family}`;
      ctx.textAlign = "left";
      ctx.fillText(`Rata-rata Nasional ${persen(refY, 2)}`, xScale.left + 8, py - 8);
      ctx.restore();
    },
  };

  const donutCenterPlugin = {
    id: "donutCenterPlugin",
    beforeDatasetsDraw(chart) {
      const cfg = chart.options.plugins?.donutCenter;
      if (!cfg || !chart.chartArea) return;
      const { ctx, chartArea } = chart;
      const cx = (chartArea.left + chartArea.right) / 2;
      const cy = (chartArea.top + chartArea.bottom) / 2;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#0c2017";
      ctx.font = `800 19px ${Chart.defaults.font.family}`;
      ctx.fillText(cfg.value, cx, cy - 8);
      ctx.fillStyle = "#5a7668";
      ctx.font = `700 10.5px ${Chart.defaults.font.family}`;
      ctx.fillText(cfg.label, cx, cy + 12);
      ctx.restore();
    },
  };

  function setupChartDefaults() {
    Chart.register(directLabelPlugin, refLinePlugin, donutCenterPlugin);
    Chart.defaults.font.family = '"Plus Jakarta Sans", system-ui, sans-serif';
    Chart.defaults.font.size = 12.5;
    Chart.defaults.font.weight = 500;
    Chart.defaults.color = WARNA.slate;
    Chart.defaults.maintainAspectRatio = false;
    if (tanpaAnimasi) {
      Chart.defaults.animation = false;
    } else if (Chart.defaults.animation && typeof Chart.defaults.animation === "object") {
      Chart.defaults.animation.duration = 700;
      Chart.defaults.animation.easing = "easeInOutQuart";
    }
    Chart.defaults.plugins.legend.display = false;
    Object.assign(Chart.defaults.plugins.tooltip, {
      backgroundColor: "#0c2017",
      borderColor: "rgba(190, 242, 100, 0.35)",
      borderWidth: 1,
      titleColor: "#bef264",
      bodyColor: "#f0fdf4",
      padding: 11,
      cornerRadius: 10,
      boxPadding: 5,
      usePointStyle: true,
    });
  }

  // ===== 01. LINE CHART TREN + MA3 =====
  const SERI_TREN = [
    { nama: "Nasional", kelas: "nasional", nilai: (m) => gabungan(DATA.provinsi, m) },
    { nama: "Jawa (termasuk DKI)", kelas: "jawa", nilai: (m) => gabungan(DATA.provinsi.filter((p) => p.wilayah === "Jawa"), m) },
    { nama: "Luar Jawa", kelas: "luar", nilai: (m) => gabungan(DATA.provinsi.filter((p) => p.wilayah !== "Jawa"), m) },
    { nama: "DKI Jakarta", kelas: "dki", nilai: (m) => gabungan(DATA.provinsi.filter((p) => p.id === ID_DKI), m) },
  ];

  function renderTren() {
    if (!adaChart) return;
    const metrik = state.metrikTren;
    const isTwp = metrik === "twp90";
    const fmtVal = (v) => (isTwp ? persen(v, 2) : triliun(v, 1));
    const vals = SERI_TREN.map((s) => DATA.bulan.map((_, m) => s.nilai(m)[metrik]));
    const ma3 = movingAverage(vals[0], 3);

    const titles = {
      twp90: ["Bagaimana kredit macet berubah sepanjang 2025?", "TWP90 (%), nasional dan per wilayah, Januari sampai Desember 2025"],
      outstanding: ["Bagaimana outstanding tumbuh sepanjang 2025?", "Outstanding (triliun rupiah), nasional dan per wilayah, Januari sampai Desember 2025"],
      penyaluran: ["Bagaimana penyaluran bulanan bergerak sepanjang 2025?", "Penyaluran pinjaman baru per bulan (triliun rupiah), Januari sampai Desember 2025"],
    };
    el("judul-tren").textContent = titles[metrik][0];
    el("ket-tren").textContent = titles[metrik][1];

    if (!charts.tren) {
      const datasets = SERI_TREN.map((s) => ({
        label: s.nama,
        borderColor: WARNA[s.kelas],
        backgroundColor: WARNA[s.kelas],
        borderWidth: s.kelas === "dki" ? 3.2 : s.kelas === "nasional" ? 2.8 : 2.2,
        tension: 0.3,
        fill: false,
        pointBorderColor: "#ffffff",
        pointBorderWidth: 2,
        pointHoverRadius: 6,
      }));
      datasets.push({
        label: "MA3 Nasional (Smoothing)",
        borderColor: "#84cc16",
        backgroundColor: "#84cc16",
        borderWidth: 2.3,
        borderDash: [6, 5],
        tension: 0.35,
        pointRadius: 0,
        hidden: !state.tampilMA3,
      });

      charts.tren = new Chart("chart-tren", {
        type: "line",
        data: { labels: DATA.bulan.map((_, m) => namaBulan(m, "short")), datasets },
        options: {
          interaction: { mode: "index", intersect: false },
          scales: {
            x: { border: { display: false }, grid: { display: false } },
            y: { border: { display: false }, grid: { color: WARNA.grid }, beginAtZero: true, ticks: { maxTicksLimit: 6 } },
          },
          plugins: { tooltip: { callbacks: { title: ([t]) => namaBulan(t.dataIndex) } } },
        },
      });
    }

    const ch = charts.tren;
    const radii = DATA.bulan.map((_, m) => (state.bulan === SETAHUN ? 3.5 : m === state.bulan ? 6.8 : 2.5));
    SERI_TREN.forEach((_, idx) => {
      ch.data.datasets[idx].data = vals[idx];
      ch.data.datasets[idx].pointRadius = radii;
    });
    ch.data.datasets[4].data = ma3;
    ch.data.datasets[4].hidden = !state.tampilMA3;
    ch.options.scales.y.ticks.callback = (v) => (isTwp ? `${v}%` : `Rp${fmt(v / 1000, 0)} T`);
    ch.options.plugins.tooltip.callbacks.label = (t) =>
      t.raw === null ? null : ` ${t.dataset.label}: ${fmtVal(t.raw)}`;
    ch.update();
  }

  function setupTrenControls() {
    el("legenda-tren").innerHTML = SERI_TREN.map(
      (s, idx) =>
        `<button type="button" data-seri="${idx}" aria-pressed="true"><i class="dot-${s.kelas}"></i>${s.nama}</button>`
    ).join("");

    el("legenda-tren").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn || !charts.tren) return;
      const show = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", show);
      charts.tren.setDatasetVisibility(Number(btn.dataset.seri), show);
      charts.tren.update();
    });

    document.querySelectorAll("[data-metrik]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.metrikTren = btn.dataset.metrik;
        document.querySelectorAll("[data-metrik]").forEach((b) => b.setAttribute("aria-pressed", b === btn));
        renderTren();
      });
    });

    el("toggle-ma3").addEventListener("click", (e) => {
      state.tampilMA3 = !state.tampilMA3;
      e.currentTarget.setAttribute("aria-pressed", state.tampilMA3);
      renderTren();
    });
  }

  // ===== 02. STACKED BAR PORSI =====
  const PORSI_CAT = [
    { nama: "DKI Jakarta", kelas: "dki", text: "#ffffff" },
    { nama: "Jawa lainnya", kelas: "jawa", text: "#ffffff" },
    { nama: "Luar Jawa", kelas: "luar", text: "#1c1917" },
  ];

  function renderPorsi(i) {
    if (!adaChart) return;
    const total = gabungan(DATA.provinsi, i);
    const dataVals = PORSI_CAT.map((k) => {
      const g = gabungan(DATA.provinsi.filter((p) => kelompok(p) === k.kelas), i);
      return [(g.outstanding / total.outstanding) * 100, (g.macet / total.macet) * 100];
    });
    const [dkiPinj, dkiMacet] = dataVals[0];
    const [luarPinj, luarMacet] = dataVals[2];

    el("ket-porsi").innerHTML =
      `<strong>${namaBulan(i)}:</strong> DKI Jakarta memegang <strong>${persen(dkiPinj, 1)}</strong> pinjaman, tetapi menyumbang <strong>${persen(dkiMacet, 1)}</strong> kredit macet. Luar Jawa memegang ${persen(luarPinj, 1)} pinjaman dengan porsi macet ${persen(luarMacet, 1)}.`;

    if (!charts.porsi) {
      const stackLabelPlugin = {
        id: "stackLabelPlugin",
        afterDatasetsDraw(chart) {
          const { ctx } = chart;
          ctx.save();
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          chart.data.datasets.forEach((ds, d) => {
            chart.getDatasetMeta(d).data.forEach((bar, idx) => {
              const h = bar.base - bar.y;
              if (h < 22) return;
              const mid = (bar.y + bar.base) / 2;
              ctx.fillStyle = ds.labelColor;
              if (h < 44) {
                ctx.font = `700 11.5px ${Chart.defaults.font.family}`;
                ctx.fillText(`${ds.label} ${persen(ds.data[idx], 1)}`, bar.x, mid);
              } else {
                ctx.font = `800 16.5px ${Chart.defaults.font.family}`;
                ctx.fillText(persen(ds.data[idx], 1), bar.x, mid - 8);
                ctx.font = `600 12px ${Chart.defaults.font.family}`;
                ctx.fillText(ds.label, bar.x, mid + 11);
              }
            });
          });
          ctx.restore();
        },
      };

      charts.porsi = new Chart("chart-porsi", {
        type: "bar",
        data: {
          labels: ["Porsi Pinjaman", "Porsi Kredit Macet"],
          datasets: PORSI_CAT.map((k) => ({
            label: k.nama,
            backgroundColor: WARNA[k.kelas],
            labelColor: k.text,
            borderColor: "#ffffff",
            borderWidth: 2,
            borderRadius: 10,
            borderSkipped: false,
            categoryPercentage: 0.88,
            barPercentage: 0.9,
          })),
        },
        options: {
          scales: {
            x: { border: { display: false }, grid: { display: false }, stacked: true },
            y: { display: false, stacked: true, max: 100 },
          },
          plugins: { tooltip: { callbacks: { label: (t) => ` ${t.dataset.label}: ${persen(t.raw, 1)}` } } },
        },
        plugins: [stackLabelPlugin],
      });
    }

    charts.porsi.data.datasets.forEach((ds, idx) => {
      ds.data = dataVals[idx];
    });
    charts.porsi.update();
  }

  // ===== 03. LEAFLET CHOROPLETH MAP =====
  const MAP_CONFIG = {
    twp90: {
      batas: [1, 2, 3, 5],
      satuan: "%",
      judul: "Di mana kredit macet paling tinggi?",
      ket: "TWP90 (%)",
      ramp: ["#d1fae5", "#6ee7b7", "#fde047", "#fb923c", "#dc2626"],
    },
    outstanding: {
      batas: [100, 500, 1500, 5000],
      satuan: " M",
      judul: "Di mana outstanding pinjaman terbesar?",
      ket: "Outstanding (miliar Rp)",
      ramp: ["#ecfdf5", "#a7f3d0", "#34d399", "#059669", "#064e3b"],
    },
    penyaluran: {
      batas: [50, 200, 600, 2000],
      satuan: " M",
      judul: "Di mana penyaluran pinjaman bulanan terbesar?",
      ket: "Penyaluran bulanan (miliar Rp)",
      ramp: ["#f0fdfa", "#99f6e4", "#2dd4bf", "#0d9488", "#115e59"],
    },
  };

  let peta, lapisanPeta, markerDki;

  function renderPeta(i) {
    if (!adaPeta || typeof PETA === "undefined") return;
    const metrik = el("metrik-peta").value;
    const cfg = MAP_CONFIG[metrik];

    el("judul-peta").textContent = cfg.judul;
    el("ket-peta").textContent = cfg.ket;
    el("bulan-peta").textContent = namaBulan(i);
    el("legenda-peta").innerHTML = cfg.ramp
      .map((color, idx) => {
        const txt =
          idx === 0
            ? `< ${fmt(cfg.batas[0])}${cfg.satuan}`
            : idx === cfg.batas.length
            ? `≥ ${fmt(cfg.batas[idx - 1])}${cfg.satuan}`
            : `${fmt(cfg.batas[idx - 1])} sampai ${fmt(cfg.batas[idx])}${cfg.satuan}`;
        return `<li><i style="background:${color}"></i>${txt}</li>`;
      })
      .join("");

    if (!peta) {
      peta = L.map("peta", {
        center: [-2.2, 118],
        zoom: 4,
        zoomControl: false,
        zoomSnap: 0.25,
        scrollWheelZoom: false,
      });
      L.control.zoom({ position: "topright", zoomInTitle: "Perbesar", zoomOutTitle: "Perkecil" }).addTo(peta);

      lapisanPeta = L.geoJSON(PETA, {
        style: { weight: 0.9, color: "#4d7463", fillOpacity: 0.95 },
        onEachFeature: (feature, layer) => {
          layer.bindTooltip("", { sticky: true, opacity: 1 });
          layer.on({
            mouseover: () => layer.setStyle({ weight: 2.3, color: "#0c2017" }).bringToFront(),
            mouseout: () => applyPetaStyles(state.bulan),
            click: () => {
              const p = cariProv(feature.properties.id);
              if (p) openProvinceModal(p);
            },
          });
        },
      }).addTo(peta);

      markerDki = L.circleMarker([-6.2, 106.83], {
        radius: 8,
        weight: 2.6,
        color: "#dc2626",
        fillColor: "#dc2626",
        fillOpacity: 0.22,
        interactive: true,
      })
        .bindTooltip("", { permanent: true, opacity: 1, direction: "bottom", offset: [0, 14], className: "penanda" })
        .on("click", () => {
          const dki = cariProv(ID_DKI);
          if (dki) openProvinceModal(dki);
        })
        .addTo(peta);

      const fit = () => peta.fitBounds(lapisanPeta.getBounds(), { padding: [8, 8], animate: false });
      fit();
      peta.on("resize", fit);
    }

    function applyPetaStyles(mIdx) {
      const m = el("metrik-peta").value;
      const c = MAP_CONFIG[m];
      const clr = (v) => c.ramp[c.batas.filter((b) => v >= b).length];
      const allowed = new Set(provinsiWilayahDanRisiko(mIdx).map((p) => p.id));
      const q = state.cari.trim().toLowerCase();

      lapisanPeta.eachLayer((layer) => {
        const p = cariProv(layer.feature.properties.id);
        if (!p) return;
        const inFilter = allowed.has(p.id);
        const isMatch = q && cocokCari(p, q);
        layer.setStyle({
          fillColor: inFilter ? clr(p[m][mIdx]) : "#e5ece8",
          fillOpacity: q ? (isMatch && inFilter ? 0.98 : 0.25) : inFilter ? 0.95 : 0.42,
          weight: isMatch ? 2.6 : 0.9,
          color: isMatch ? "#0c2017" : "#4d7463",
        });
        if (isMatch) layer.bringToFront();
      });
    }

    lapisanPeta.eachLayer((layer) => {
      const p = cariProv(layer.feature.properties.id);
      if (!p) return;
      layer.setTooltipContent(
        `<strong>${p.nama}</strong> (${p.wilayah})<br>` +
        `TWP90: <strong>${persen(p.twp90[i], 2)}</strong><br>` +
        `Outstanding: <strong>${triliun(p.outstanding[i], 2)}</strong><br>` +
        `Rekening aktif: ${fmt(Math.round(p.rekening[i]))}<br>` +
        `<span style="font-size:11px;color:#059669">Klik untuk membuka pop up detail wilayah</span>`
      );
    });
    applyPetaStyles(i);

    const dki = cariProv(ID_DKI);
    const allowed = new Set(provinsiWilayahDanRisiko(i).map((p) => p.id));
    markerDki.setStyle({ opacity: allowed.has(ID_DKI) ? 1 : 0.25, fillOpacity: allowed.has(ID_DKI) ? 0.22 : 0.05 });
    const dkiTag =
      metrik === "twp90"
        ? `DKI ${persen(dki.twp90[i], 2)}`
        : metrik === "outstanding"
        ? `DKI ${triliun(dki.outstanding[i], 1)}`
        : `DKI ${triliun(dki.penyaluran[i], 2)}`;
    markerDki.setTooltipContent(dkiTag);
  }

  // ===== 04. HORIZONTAL BAR TOP 10 =====
  function renderTopBar(i) {
    if (!adaChart) return;
    const isTwp = state.metrikTop === "twp90";
    const list = provinsiTersaring(i);
    const top10 = [...list].sort((a, b) => b[state.metrikTop][i] - a[state.metrikTop][i]).slice(0, 10);

    el("judul-bar").textContent = isTwp ? "10 Provinsi TWP90 Tertinggi" : "10 Provinsi Pinjaman Terbesar";
    el("ket-bar").innerHTML = `${isTwp ? "TWP90 (%)" : "Outstanding (triliun Rp)"}, <span class="periode">${namaBulan(i)}</span>`;

    if (!top10.length) {
      el("foot-bar").textContent = "Tidak ada provinsi yang memenuhi kombinasi filter wilayah dan risiko saat ini.";
    } else if (isTwp) {
      const above = list.filter((p) => p.twp90[i] > DATA.nasional.twp90[i]).length;
      el("foot-bar").textContent = `Sebanyak ${above} dari ${list.length} provinsi terfilter berada di atas TWP90 nasional (${persen(DATA.nasional.twp90[i], 2)}).`;
    } else {
      const totAll = sum(list.map((p) => p.outstanding[i]));
      const top5Sum = sum(top10.slice(0, 5).map((p) => p.outstanding[i]));
      el("foot-bar").textContent = `Lima provinsi teratas memegang ${persen((top5Sum / (totAll || 1)) * 100, 1)} dari total outstanding provinsi terfilter.`;
    }

    if (!charts.bar) {
      charts.bar = new Chart("chart-bar", {
        type: "bar",
        data: { labels: [], datasets: [{ borderRadius: 7, barPercentage: 0.78, categoryPercentage: 0.88 }] },
        options: {
          indexAxis: "y",
          layout: { padding: { left: 4, right: 56 } },
          onClick: (_, elems) => {
            if (!elems.length) return;
            const prov = charts.bar.$rows?.[elems[0].index];
            if (prov) openProvinceModal(prov);
          },
          scales: {
            x: { display: false, beginAtZero: true },
            y: {
              border: { display: false },
              grid: { display: false },
              afterFit(scale) {
                scale.width = Math.max(scale.width, 134);
              },
              ticks: { color: "#0c2017", autoSkip: false, padding: 6, font: { weight: 600, size: 12 } },
            },
          },
          plugins: {
            tooltip: {
              callbacks: {
                label: (t) => {
                  const p = charts.bar.$rows[t.dataIndex];
                  return [
                    ` Outstanding: ${triliun(p.outstanding[state.bulan], 2)}`,
                    ` TWP90: ${persen(p.twp90[state.bulan], 2)}`,
                    ` Rekening aktif: ${fmt(Math.round(p.rekening[state.bulan]))}`,
                  ];
                },
              },
            },
          },
        },
      });
    }

    charts.bar.$rows = top10;
    charts.bar.data.labels = top10.map((p) => p.nama);
    charts.bar.data.datasets[0].data = top10.map((p) => p[state.metrikTop][i]);
    charts.bar.data.datasets[0].backgroundColor = top10.map((p) => WARNA[kelompok(p)]);
    charts.bar.data.datasets[0].directLabel = (idx) =>
      isTwp ? persen(top10[idx].twp90[i], 2) : `${fmt(top10[idx].outstanding[i] / 1000, 1)} T`;
    const maxVal = top10.length ? Math.max(...top10.map((p) => p[state.metrikTop][i])) : 10;
    charts.bar.options.scales.x.max = isTwp
      ? Math.max(5, Math.ceil(maxVal * 1.15))
      : Math.max(2000, Math.ceil((maxVal * 1.15) / 1000) * 1000);
    charts.bar.update();
  }

  // ===== 05. SCATTER / BUBBLE PLOT =====
  function renderScatter(i) {
    if (!adaChart) return;
    const list = provinsiWilayahDanRisiko(i);
    const groups = ["jawa", "luar", "dki"];
    const members = groups.map((g) => list.filter((p) => kelompok(p) === g));
    const rVal = pearsonLogLog(list, i);
    el("corr-badge").textContent = `r = ${fmt(rVal, 2)}`;

    const maxRek = Math.max(...DATA.provinsi.map((p) => p.rekening[i]), 1);
    const ptRadius = (p, g) =>
      state.bubbleMode ? 4.5 + Math.sqrt(p.rekening[i] / maxRek) * 16 : g === "dki" ? 9 : 6.5;

    if (!charts.scatter) {
      charts.scatter = new Chart("chart-scatter", {
        type: "scatter",
        data: {
          datasets: groups.map((g) => ({
            label: g === "dki" ? "DKI Jakarta" : g === "jawa" ? "Jawa lainnya" : "Luar Jawa",
            backgroundColor:
              g === "dki" ? "rgba(220,38,38,0.88)" : g === "jawa" ? "rgba(5,150,105,0.85)" : "rgba(217,119,6,0.85)",
            borderColor: "#ffffff",
            borderWidth: 1.6,
            pointStyle: g === "luar" ? "triangle" : "circle",
            hoverRadius: 11,
            clip: false,
          })),
        },
        options: {
          layout: { padding: { top: 18, right: 16 } },
          onClick: (_, elems) => {
            if (!elems.length) return;
            const { datasetIndex, index } = elems[0];
            const p = charts.scatter.$members?.[datasetIndex]?.[index];
            if (p) openProvinceModal(p);
          },
          scales: {
            x: {
              type: "logarithmic",
              min: 1,
              max: 100000,
              border: { display: false },
              grid: { color: "#eef4f0" },
              title: { display: true, text: "Outstanding (miliar Rp, skala logaritmik)", font: { weight: 700, size: 12 } },
              ticks: {
                maxRotation: 0,
                minRotation: 0,
                callback: (n) => (Number.isInteger(Math.log10(n)) ? fmt(n) : ""),
              },
            },
            y: {
              min: 0,
              border: { display: false },
              grid: { color: WARNA.grid },
              title: { display: true, text: "TWP90 (%)", font: { weight: 700, size: 12 } },
              ticks: { callback: (n) => `${n}%` },
            },
          },
          plugins: {
            refLine: { y: DATA.nasional.twp90[i] },
            tooltip: {
              callbacks: {
                label: (t) => {
                  const p = charts.scatter.$members[t.datasetIndex][t.dataIndex];
                  return [
                    ` ${p.nama} (${p.wilayah})`,
                    ` Outstanding: ${triliun(p.outstanding[state.bulan], 2)}`,
                    ` TWP90: ${persen(p.twp90[state.bulan], 2)}`,
                    ` Rekening aktif: ${fmt(Math.round(p.rekening[state.bulan]))}`,
                  ];
                },
              },
            },
          },
        },
      });
    }

    charts.scatter.$members = members;
    charts.scatter.options.plugins.refLine.y = DATA.nasional.twp90[i];
    charts.scatter.data.datasets.forEach((ds, dIdx) => {
      const g = groups[dIdx];
      ds.data = members[dIdx].map((p) => ({ x: p.outstanding[i], y: p.twp90[i] }));
      ds.pointRadius = members[dIdx].map((p) => ptRadius(p, g));
      ds.directLabel = (idx) => {
        const p = members[dIdx][idx];
        const q = state.cari.trim().toLowerCase();
        if (q && cocokCari(p, q)) return p.nama;
        if (p.twp90[i] >= 3.8 || p.id === "32") return p.nama;
        return "";
      };
    });
    charts.scatter.update();
  }

  // ===== 06. MATRIKS PERUBAHAN TWP90 (HEATMAP) =====
  function renderHeatmap(i) {
    const list = provinsiTersaring(i);
    if (!list.length) {
      el("heatmap-summary").textContent = "Tidak ada provinsi yang cocok dengan filter atau pencarian aktif.";
      el("heatmap-grid").innerHTML = "";
      return;
    }

    const deltas = list.map((p) => ({ prov: p, delta: p.twp90[11] - p.twp90[0] })).sort((a, b) => b.delta - a.delta);
    const naik = deltas.filter((d) => d.delta > 0).length;
    const turun = deltas.length - naik;
    el("heatmap-summary").textContent = `${naik} provinsi naik · ${turun} provinsi turun (Jan ke Des 2025)`;

    const tileStyle = (d) => {
      if (d >= 2.0) return "background:#dc2626;color:#ffffff";
      if (d >= 0.5) return "background:#fb923c;color:#431407";
      if (d > 0.05) return "background:#fed7aa;color:#7c2d12";
      if (d >= -0.05) return "background:#e5efe8;color:#1e3a2c";
      if (d >= -0.5) return "background:#a7f3d0;color:#064e3b";
      return "background:#059669;color:#ffffff";
    };

    el("heatmap-grid").innerHTML = deltas
      .map(({ prov, delta }) => {
        const sign = delta > 0 ? "+" : "";
        return `<button type="button" class="hm-tile" role="listitem" data-pid="${prov.id}" style="${tileStyle(delta)}" title="${prov.nama}: Jan ${persen(prov.twp90[0])} ke Des ${persen(prov.twp90[11])} (${sign}${fmt(delta, 2)} poin persen)">
          <span class="hm-code">${KODE_PROV[prov.id] || prov.nama.slice(0, 5)}</span>
          <span class="hm-val">${sign}${fmt(delta, 2)}</span>
        </button>`;
      })
      .join("");
  }

  // ===== 09. INSIGHT DARI DATA (HIGHLIGHT TEMUAN UNIK OJK SEBELUM KONTEKS) =====
  function renderMainInsights(i) {
    const list = provinsiWilayahDanRisiko(i);
    const per = namaBulan(i);
    const dki = cariProv(ID_DKI);
    const totNas = gabungan(DATA.provinsi, i);
    const dkiOsPct = (dki.outstanding[i] / (totNas.outstanding || 1)) * 100;
    const dkiMacet = (dki.outstanding[i] * dki.twp90[i]) / 100;
    const dkiMacetPct = (dkiMacet / (totNas.macet || 1)) * 100;

    const sortedOs = [...(list.length ? list : DATA.provinsi)].sort((a, b) => b.outstanding[i] - a.outstanding[i]);
    const sortedTwp = [...(list.length ? list : DATA.provinsi)].sort((a, b) => b.twp90[i] - a.twp90[i]);
    const lowTwp = sortedTwp[sortedTwp.length - 1];
    const aboveNas = (list.length ? list : DATA.provinsi).filter((p) => p.twp90[i] > DATA.nasional.twp90[i]);
    const rVal = pearsonLogLog(list.length ? list : DATA.provinsi, i);

    const bankCats = DATA.lender.kategori;
    const bankVals = bankCats.map((c) => ambilNilai(c.outstanding, i));
    const bankTot = sum(bankVals);
    const bankShare = ((bankVals[0] + bankVals[4]) / (bankTot || 1)) * 100;
    const indShare = (bankVals[3] / (bankTot || 1)) * 100;

    const umur = DATA.demografi.umur;
    const gender = DATA.demografi.gender;
    const share1934 = (ambilNilai(umur[1].rekening, i) / (ambilNilai(gender[0].rekening, i) + ambilNilai(gender[1].rekening, i))) * 100;
    const rasio54 = (ambilNilai(umur[3].macet, i) / (ambilNilai(umur[3].outstanding, i) || 1)) * 100;

    const rows = [
      `<strong>Konsentrasi Kredit Macet Ekstrem:</strong> Pada <strong>${per}</strong>, DKI Jakarta hanya memegang <strong>${persen(dkiOsPct, 1)}</strong> outstanding nasional (${triliun(dki.outstanding[i], 1)}), namun menyumbang <strong>${persen(dkiMacetPct, 1)}</strong> dari seluruh kredit macet (&gt;90 hari) Indonesia dengan TWP90 mencapai <strong>${persen(dki.twp90[i], 2)}</strong> (melonjak dari 2,87% pada Januari ke 11,58% pada Desember 2025).`,
      `<strong>Paradoks Volume vs Risiko:</strong> <strong>${sortedOs[0].nama}</strong> mencatat outstanding terbesar pada ${per} sebesar <strong>${triliunFull(sortedOs[0].outstanding[i], 1)}</strong> (${fmt(Math.round(sortedOs[0].rekening[i]))} rekening aktif), namun TWP90-nya tetap lebih moderat (${persen(sortedOs[0].twp90[i], 2)}) dibanding <strong>${sortedTwp[0].nama}</strong> yang mencatat TWP90 tertinggi (<strong>${persen(sortedTwp[0].twp90[i], 2)}</strong>), sedangkan terendah berada di <strong>${lowTwp.nama}</strong> (${persen(lowTwp.twp90[i], 2)}).`,
      `<strong>Pola Sebaran Spasial:</strong> Sebanyak <strong>${aboveNas.length} dari ${(list.length ? list : DATA.provinsi).length} provinsi</strong> melampaui TWP90 nasional (${persen(DATA.nasional.twp90[i], 2)}), dengan korelasi logaritmik <strong>r = ${fmt(rVal, 2)}</strong> antara besarnya pinjaman dan TWP90. Skala pinjaman besar cenderung berkaitan dengan risiko lebih tinggi, namun tidak selalu berlaku merata di setiap provinsi.`,
      `<strong>Siapa Peminjam dan Pemodal Pinjol:</strong> Usia muda <strong>19 sampai 34 tahun</strong> mendominasi <strong>${persen(share1934, 1)}</strong> rekening aktif, tetapi rasio macet tertinggi justru tercatat pada usia <strong>&gt;54 tahun (${persen(rasio54, 2)})</strong>. Di sisi pendanaan, <strong>${persen(bankShare, 1)}</strong> dana pinjol ternyata disokong <strong>Perbankan Domestik</strong>, sedangkan pemberi pinjaman individu dalam negeri hanya <strong>${persen(indShare, 1)}</strong>.`,
      `<strong>Pergeseran Konsumtif &amp; Anomali Akhir Tahun:</strong> Porsi penyaluran ke sektor produktif menyusut dari <strong>26,55%</strong> (Januari) menjadi <strong>17,96%</strong> (Desember 2025), menandakan lebih dari 82% penyaluran baru bersifat konsumtif. Menjelang akhir tahun, lonjakan macet tajam terjadi pada segmen <strong>Badan Usaha</strong> (<strong>Rp2,03 T</strong> dari hanya 1.285 rekening) dan <strong>7 penyelenggara Syariah</strong> (TWP90 <strong>75,36%</strong>).`,
    ];

    el("main-insights").innerHTML = rows
      .map(
        (html) => `<li class="insight-showcase-item">
          <span class="insight-dot-accent" aria-hidden="true"></span>
          <div class="insight-body">${html}</div>
        </li>`
      )
      .join("");
  }

  // ===== 07. PROFIL LANJUTAN DATABASE OJK (SMOOTH IN-PLACE UPDATES!) =====
  function destroyDeepCharts() {
    if (charts.deepLeft) { charts.deepLeft.destroy(); charts.deepLeft = null; }
    if (charts.deepRight) { charts.deepRight.destroy(); charts.deepRight = null; }
    state.builtDeepTab = null;
  }

  function renderDeepDive(i) {
    if (!adaChart) return;
    const tab = state.tabDeep;
    const per = namaBulan(i);
    const needRebuild = state.builtDeepTab !== tab;
    if (needRebuild) destroyDeepCharts();

    if (tab === "demografi") {
      const umur = DATA.demografi.umur;
      const gender = DATA.demografi.gender;
      const osU = umur.map((u) => ambilNilai(u.outstanding, i));
      const macetU = umur.map((u) => ambilNilai(u.macet, i));
      const rasioU = osU.map((o, idx) => (o > 0 ? (macetU[idx] / o) * 100 : 0));
      const osG = gender.map((g) => ambilNilai(g.outstanding, i));
      const macetG = gender.map((g) => ambilNilai(g.macet, i));
      const totG = osG[0] + osG[1];
      const share1934 =
        (ambilNilai(umur[1].rekening, i) / (ambilNilai(gender[0].rekening, i) + ambilNilai(gender[1].rekening, i))) * 100;

      el("deep-kpi-row").innerHTML = `
        <div class="deep-kpi"><span>DOMINASI USIA 19 SAMPAI 34 TAHUN</span><strong>${persen(share1934, 1)}</strong><small>${fmt(Math.round(ambilNilai(umur[1].rekening, i)))} rekening · ${triliun(osU[1], 1)}</small></div>
        <div class="deep-kpi"><span>PORSI OUTSTANDING PEREMPUAN</span><strong>${persen((osG[1] / totG) * 100, 1)}</strong><small>${triliun(osG[1], 1)} dibanding Laki-laki ${triliun(osG[0], 1)}</small></div>
        <div class="deep-kpi"><span>RASIO MACET TERTINGGI PER USIA</span><strong>${persen(rasioU[3], 2)}</strong><small class="warn-txt">Usia &gt;54 tahun (Laki-laki ${persen((macetG[0] / osG[0]) * 100, 2)} vs Perempuan ${persen((macetG[1] / osG[1]) * 100, 2)})</small></div>
      `;

      el("deep-left-title").textContent = "Outstanding dan Rasio Macet Menurut Usia";
      el("deep-left-sub").textContent = `Pinjaman perseorangan per kelompok umur, ${per} (Tabel 11 OJK)`;
      el("deep-right-title").textContent = "Komposisi Peminjam Menurut Gender";
      el("deep-right-sub").textContent = `Perbandingan nilai outstanding perseorangan, ${per} (Tabel 11 OJK)`;

      if (needRebuild) {
        charts.deepLeft = new Chart("chart-deep-left", {
          type: "bar",
          data: {
            labels: umur.map((u) => u.label),
            datasets: [
              { label: "Outstanding (Triliun Rp)", data: osU.map((v) => v / 1000), backgroundColor: "#059669", borderRadius: 8, yAxisID: "y" },
              { label: "Rasio Macet >90h (%)", data: rasioU, type: "line", borderColor: "#dc2626", backgroundColor: "#dc2626", borderWidth: 2.6, pointRadius: 5, tension: 0.25, yAxisID: "y1" },
            ],
          },
          options: {
            scales: {
              x: { border: { display: false }, grid: { display: false } },
              y: { border: { display: false }, grid: { color: WARNA.grid }, beginAtZero: true, title: { display: true, text: "Triliun Rp" } },
              y1: { position: "right", border: { display: false }, grid: { display: false }, beginAtZero: true, ticks: { callback: (v) => `${v}%` }, title: { display: true, text: "Macet (%)" } },
            },
            plugins: {
              legend: { display: true, position: "top", labels: { boxWidth: 10, usePointStyle: true } },
              tooltip: { callbacks: { label: (t) => t.datasetIndex === 0 ? ` Outstanding: Rp${fmt(t.raw, 2)} T` : ` Rasio Macet >90h: ${persen(t.raw, 2)}` } },
            },
          },
        });

        charts.deepRight = new Chart("chart-deep-right", {
          type: "doughnut",
          data: {
            labels: ["Perempuan", "Laki-laki"],
            datasets: [{ data: [osG[1] / 1000, osG[0] / 1000], backgroundColor: ["#059669", "#064e3b"], borderColor: "#ffffff", borderWidth: 3, hoverOffset: 7 }],
          },
          options: {
            cutout: "66%",
            plugins: {
              legend: { display: true, position: "bottom", labels: { usePointStyle: true, padding: 14 } },
              donutCenter: { value: `Rp${fmt(totG / 1000, 1)} T`, label: "PERSEORANGAN" },
              tooltip: {
                callbacks: {
                  label: (t) => {
                    const m = state.bulan;
                    const oG = DATA.demografi.gender.map((g) => ambilNilai(g.outstanding, m));
                    const mcG = DATA.demografi.gender.map((g) => ambilNilai(g.macet, m));
                    const idx = t.dataIndex === 0 ? 1 : 0;
                    return [` ${t.label}: Rp${fmt(t.raw, 2)} T (${persen((oG[idx] / (oG[0] + oG[1])) * 100, 1)})`, ` Pinjaman macet: ${miliarFmt(mcG[idx], 1)} (${persen((mcG[idx] / oG[idx]) * 100, 2)})`];
                  },
                },
              },
            },
          },
        });
      } else {
        charts.deepLeft.data.datasets[0].data = osU.map((v) => v / 1000);
        charts.deepLeft.data.datasets[1].data = rasioU;
        charts.deepLeft.update();

        charts.deepRight.data.datasets[0].data = [osG[1] / 1000, osG[0] / 1000];
        charts.deepRight.options.plugins.donutCenter.value = `Rp${fmt(totG / 1000, 1)} T`;
        charts.deepRight.update();
      }

      el("deep-takeaway").innerHTML =
        `<strong>Ringkasan Demografi:</strong> Kelompok usia muda <strong>19 sampai 34 tahun</strong> mendominasi hampir 60% rekening peminjam aktif (${triliun(osU[1], 1)}). Peminjam perempuan memegang nilai pinjaman lebih besar (${persen((osG[1] / totG) * 100, 1)}), namun rasio kredit macet lebih tinggi pada laki-laki dan kelompok usia di atas 54 tahun.`;
    }

    else if (tab === "lender") {
      const cats = DATA.lender.kategori;
      const vals = cats.map((c) => ambilNilai(c.outstanding, i));
      const tot = sum(vals);
      const bankShare = ((vals[0] + vals[4]) / tot) * 100;
      const indShare = (vals[3] / tot) * 100;
      const ljkNow = DATA.nasional.kerjasamaLJK[i];

      el("deep-kpi-row").innerHTML = `
        <div class="deep-kpi"><span>PORSI LENDER PERBANKAN DN</span><strong>${persen(bankShare, 1)}</strong><small>${triliun(vals[0] + vals[4], 1)} (Bank Umum, BPD, dan BPR)</small></div>
        <div class="deep-kpi"><span>PORSI LENDER INDIVIDU DN</span><strong>${persen(indShare, 1)}</strong><small>${triliun(vals[3], 2)} dari ${fmt(Math.round(ambilNilai(cats[3].entitas, i)))} rekening</small></div>
        <div class="deep-kpi"><span>PENYALURAN KERJASAMA LJK</span><strong>${triliun(ljkNow, 2)}/bln</strong><small>${persen((ljkNow / DATA.nasional.penyaluran[i]) * 100, 1)} dari penyaluran bulanan</small></div>
      `;

      el("deep-left-title").textContent = "Komposisi Pemberi Pinjaman (Lender)";
      el("deep-left-sub").textContent = `Distribusi sumber pendanaan outstanding, ${per} (Tabel 12 OJK)`;
      el("deep-right-title").textContent = "Tren Sumber Dana Bank vs Perorangan (2025)";
      el("deep-right-sub").textContent = "Posisi outstanding lender sepanjang 2025 (Tabel 12 OJK)";

      if (needRebuild) {
        charts.deepLeft = new Chart("chart-deep-left", {
          type: "doughnut",
          data: {
            labels: cats.map((c) => c.label),
            datasets: [{ data: vals.map((v) => v / 1000), backgroundColor: ["#064e3b", "#059669", "#0d9488", "#d97706", "#84cc16", "#94a3b8"], borderColor: "#ffffff", borderWidth: 2.5, hoverOffset: 7 }],
          },
          options: {
            cutout: "64%",
            plugins: {
              legend: { display: true, position: "right", labels: { boxWidth: 10, usePointStyle: true, font: { size: 11.5 } } },
              donutCenter: { value: `Rp${fmt(tot / 1000, 1)} T`, label: "TOTAL LENDER" },
              tooltip: {
                callbacks: {
                  label: (t) => {
                    const curVals = DATA.lender.kategori.map((c) => ambilNilai(c.outstanding, state.bulan));
                    return ` ${t.label}: Rp${fmt(t.raw, 2)} T (${persen((curVals[t.dataIndex] / sum(curVals)) * 100, 1)})`;
                  },
                },
              },
            },
          },
        });

        charts.deepRight = new Chart("chart-deep-right", {
          type: "line",
          data: {
            labels: DATA.bulan.map((_, m) => namaBulan(m, "short")),
            datasets: [
              { label: "Bank Umum DN", data: cats[0].outstanding.map((v) => v / 1000), borderColor: "#064e3b", backgroundColor: "rgba(6,78,59,0.1)", fill: true, tension: 0.3, borderWidth: 2.5 },
              { label: "Badan Hukum DN", data: cats[1].outstanding.map((v) => v / 1000), borderColor: "#059669", tension: 0.3, borderWidth: 2.2 },
              { label: "Luar Negeri", data: cats[2].outstanding.map((v) => v / 1000), borderColor: "#0d9488", tension: 0.3, borderWidth: 2.2 },
              { label: "Perorangan DN", data: cats[3].outstanding.map((v) => v / 1000), borderColor: "#d97706", tension: 0.3, borderWidth: 2.2, borderDash: [5, 4] },
            ],
          },
          options: {
            interaction: { mode: "index", intersect: false },
            scales: {
              x: { border: { display: false }, grid: { display: false } },
              y: { border: { display: false }, grid: { color: WARNA.grid }, beginAtZero: true, ticks: { callback: (v) => `Rp${v} T` } },
            },
            plugins: {
              legend: { display: true, position: "top", labels: { boxWidth: 10, usePointStyle: true } },
              tooltip: { callbacks: { label: (t) => ` ${t.dataset.label}: Rp${fmt(t.raw, 2)} T` } },
            },
          },
        });
      } else {
        charts.deepLeft.data.datasets[0].data = vals.map((v) => v / 1000);
        charts.deepLeft.options.plugins.donutCenter.value = `Rp${fmt(tot / 1000, 1)} T`;
        charts.deepLeft.update();
      }

      el("deep-takeaway").innerHTML =
        `<strong>Ringkasan Sumber Dana:</strong> Mayoritas dana pinjaman online Indonesia bukan lagi berasal dari investor individu, melainkan dari institusi perbankan domestik (<strong>${persen(bankShare, 1)}</strong>), sementara lender perorangan dalam negeri hanya menyumbang <strong>${persen(indShare, 1)}</strong>.`;
    }

    else if (tab === "sektor") {
      const secs = DATA.sektor;
      const isAvg = i === SETAHUN;
      const secVals = secs.map((s) => (isAvg ? s.total2025 / 1000 : s.bulanan[i]));
      const porsiProdNow = DATA.nasional.porsiProduktif[i];
      const umkmNow = ambilNilai(DATA.kualitas.segmen.umkmOs, i);
      const nonUmkmNow = ambilNilai(DATA.kualitas.segmen.nonUmkmOs, i);
      const umkmShare = (umkmNow / (umkmNow + nonUmkmNow)) * 100;

      el("deep-kpi-row").innerHTML = `
        <div class="deep-kpi"><span>PORSI PENYALURAN PRODUKTIF</span><strong>${persen(porsiProdNow, 2)}</strong><small class="warn-txt">Turun dari 26,55% (Jan) menjadi 17,96% (Des 2025)</small></div>
        <div class="deep-kpi"><span>SEKTOR PRODUKTIF TERBESAR 2025</span><strong>Rp42,8 T</strong><small>Perdagangan Besar &amp; Eceran (57,6% produktif)</small></div>
        <div class="deep-kpi"><span>PORSI OUTSTANDING UMKM</span><strong>${persen(umkmShare, 1)} UMKM</strong><small>${triliun(umkmNow, 1)} UMKM · ${triliun(nonUmkmNow, 1)} Non-UMKM</small></div>
      `;

      el("deep-left-title").textContent = isAvg ? "Total Penyaluran Sektor Produktif 2025 (Triliun Rp)" : `Penyaluran Sektor Produktif, ${per} (Miliar Rp)`;
      el("deep-left-sub").textContent = "7 sektor produktif terbesar dan 14 sektor lainnya (Tabel 7 OJK)";
      el("deep-right-title").textContent = "Tren Porsi Sektor Produktif dan UMKM (2025)";
      el("deep-right-sub").textContent = "Perbandingan porsi penyaluran produktif vs outstanding UMKM (Tabel 7 & 10)";

      if (needRebuild) {
        charts.deepLeft = new Chart("chart-deep-left", {
          type: "bar",
          data: {
            labels: secs.map((s) => s.nama),
            datasets: [{ data: secVals, backgroundColor: secs.map((_, idx) => idx === 0 ? "#064e3b" : idx < 3 ? "#059669" : "#34d399"), borderRadius: 6, barPercentage: 0.78 }],
          },
          options: {
            indexAxis: "y",
            scales: {
              x: { border: { display: false }, grid: { color: WARNA.grid }, beginAtZero: true, ticks: { callback: (v) => state.bulan === SETAHUN ? `${v} T` : `${fmt(v)} M` } },
              y: { border: { display: false }, grid: { display: false }, ticks: { font: { size: 11.5, weight: 600 }, color: "#0c2017" } },
            },
            plugins: { tooltip: { callbacks: { label: (t) => state.bulan === SETAHUN ? ` Total 2025: Rp${fmt(t.raw, 2)} T` : ` ${namaBulan(state.bulan)}: Rp${fmt(t.raw, 1)} M` } } },
          },
        });

        charts.deepRight = new Chart("chart-deep-right", {
          type: "line",
          data: {
            labels: DATA.bulan.map((_, m) => namaBulan(m, "short")),
            datasets: [
              { label: "Porsi Produktif (%)", data: DATA.nasional.porsiProduktif.slice(0, SETAHUN), borderColor: "#d97706", backgroundColor: "rgba(217,119,6,0.1)", fill: true, tension: 0.3, borderWidth: 2.6, yAxisID: "y" },
              { label: "Outstanding Non-UMKM (T)", data: DATA.kualitas.segmen.nonUmkmOs.map((v) => v / 1000), borderColor: "#064e3b", tension: 0.3, borderWidth: 2.2, yAxisID: "y1" },
              { label: "Outstanding UMKM (T)", data: DATA.kualitas.segmen.umkmOs.map((v) => v / 1000), borderColor: "#10b981", tension: 0.3, borderWidth: 2.2, yAxisID: "y1" },
            ],
          },
          options: {
            interaction: { mode: "index", intersect: false },
            scales: {
              x: { border: { display: false }, grid: { display: false } },
              y: { border: { display: false }, grid: { color: WARNA.grid }, min: 0, max: 35, ticks: { callback: (v) => `${v}%` }, title: { display: true, text: "Porsi Produktif" } },
              y1: { position: "right", border: { display: false }, grid: { display: false }, beginAtZero: true, ticks: { callback: (v) => `${v} T` }, title: { display: true, text: "Outstanding (T)" } },
            },
            plugins: {
              legend: { display: true, position: "top", labels: { boxWidth: 10, usePointStyle: true } },
              tooltip: { callbacks: { label: (t) => t.datasetIndex === 0 ? ` Porsi Produktif: ${persen(t.raw, 2)}` : ` ${t.dataset.label}: Rp${fmt(t.raw, 1)} T` } },
            },
          },
        });
      } else {
        charts.deepLeft.data.datasets[0].data = secVals;
        charts.deepLeft.update();
      }

      el("deep-takeaway").innerHTML =
        `<strong>Ringkasan Sektor Produktif:</strong> Porsi pinjaman baru untuk sektor produktif turun dari <strong>26,55%</strong> di Januari menjadi <strong>17,96%</strong> di Desember 2025, yang berarti lebih dari 82% penyaluran akhir tahun bersifat konsumtif. Sektor <strong>Perdagangan Besar &amp; Eceran</strong> tetap mendominasi pinjaman produktif.`;
    }

    else {
      const kol = DATA.kualitas.kolektibilitas;
      const kolVals = kol.map((k) => ambilNilai(k.outstanding, i));
      const syrTwp = ambilNilai(DATA.industri.syariah.twp90, i);
      const syrOs = ambilNilai(DATA.industri.syariah.outstanding, i);
      const buMacetDes = DATA.kualitas.segmen.badanUsahaMacet[11];

      el("deep-kpi-row").innerHTML = `
        <div class="deep-kpi"><span>RASIO KINERJA INDUSTRI (${per.toUpperCase()})</span><strong>ROA ${persen(DATA.nasional.roa[i], 1)} · ROE ${persen(DATA.nasional.roe[i], 1)}</strong><small>BOPO ${persen(DATA.nasional.bopo[i], 1)} · Ekuitas Industri Rp7,13 T</small></div>
        <div class="deep-kpi"><span>MACET BADAN USAHA (DES 2025)</span><strong>${triliun(buMacetDes, 2)}</strong><small class="warn-txt">Naik 4 kali dari Jan (Rp501 M) pada ${fmt(DATA.kualitas.segmen.badanUsahaMacetRekDes)} rekening</small></div>
        <div class="deep-kpi"><span>LPBBTI SYARIAH (7 PENYELENGGARA)</span><strong>TWP90 ${persen(syrTwp, 2)}</strong><small class="warn-txt">Outstanding ${triliun(syrOs, 2)} · Lonjakan tajam akhir 2025</small></div>
      `;

      el("deep-left-title").textContent = `Distribusi 5 Kolektibilitas Kredit (${per})`;
      el("deep-left-sub").textContent = "Outstanding berdasarkan tingkat kelancaran bayar (Tabel 10 OJK)";
      el("deep-right-title").textContent = "Lonjakan Macet (>90h): Perseorangan vs Badan Usaha & Syariah";
      el("deep-right-sub").textContent = "Nilai macet (triliun Rp) dan TWP90 Syariah (%) sepanjang 2025";

      if (needRebuild) {
        charts.deepLeft = new Chart("chart-deep-left", {
          type: "bar",
          data: {
            labels: kol.map((k) => k.label),
            datasets: [{ data: kolVals.map((v) => v / 1000), backgroundColor: ["#059669", "#34d399", "#fbbf24", "#f97316", "#dc2626"], borderRadius: 7 }],
          },
          options: {
            indexAxis: "y",
            scales: {
              x: { border: { display: false }, grid: { color: WARNA.grid }, beginAtZero: true, ticks: { callback: (v) => `Rp${v} T` } },
              y: { border: { display: false }, grid: { display: false }, ticks: { font: { size: 11.5, weight: 600 }, color: "#0c2017" } },
            },
            plugins: { tooltip: { callbacks: { label: (t) => ` Outstanding: Rp${fmt(t.raw, 2)} T (${fmt(Math.round(ambilNilai(kol[t.dataIndex].rekening, state.bulan)))} rekening)` } } },
          },
        });

        charts.deepRight = new Chart("chart-deep-right", {
          type: "line",
          data: {
            labels: DATA.bulan.map((_, m) => namaBulan(m, "short")),
            datasets: [
              { label: "Macet Perseorangan (T)", data: DATA.kualitas.segmen.perseoranganMacet.map((v) => (v === null ? null : v / 1000)), borderColor: "#059669", borderWidth: 2.4, tension: 0.25, spanGaps: true, yAxisID: "y" },
              { label: "Macet Badan Usaha (T)", data: DATA.kualitas.segmen.badanUsahaMacet.map((v) => (v === null ? null : v / 1000)), borderColor: "#dc2626", backgroundColor: "rgba(220,38,38,0.08)", fill: true, borderWidth: 2.8, tension: 0.25, spanGaps: true, yAxisID: "y" },
              { label: "TWP90 LPBBTI Syariah (%)", data: DATA.industri.syariah.twp90, borderColor: "#d97706", borderDash: [5, 4], borderWidth: 2.4, tension: 0.25, yAxisID: "y1" },
            ],
          },
          options: {
            interaction: { mode: "index", intersect: false },
            scales: {
              x: { border: { display: false }, grid: { display: false } },
              y: { border: { display: false }, grid: { color: WARNA.grid }, beginAtZero: true, suggestedMax: 2.6, ticks: { maxTicksLimit: 5, callback: (v) => `Rp${v} T` }, title: { display: true, text: "Nilai Macet (T)" } },
              y1: { position: "right", border: { display: false }, grid: { display: false }, beginAtZero: true, max: 90, ticks: { maxTicksLimit: 5, callback: (v) => `${v}%` }, title: { display: true, text: "TWP90 Syariah" } },
            },
            plugins: {
              legend: { display: true, position: "top", labels: { boxWidth: 9, padding: 12, usePointStyle: true, font: { size: 11 } } },
              tooltip: { callbacks: { label: (t) => t.raw === null ? null : t.datasetIndex === 2 ? ` TWP90 Syariah: ${persen(t.raw, 2)}` : ` ${t.dataset.label}: Rp${fmt(t.raw, 2)} T` } },
            },
          },
        });
      } else {
        charts.deepLeft.data.datasets[0].data = kolVals.map((v) => v / 1000);
        charts.deepLeft.update();
      }

      el("deep-takeaway").innerHTML =
        `<strong>Ringkasan Kualitas Kredit:</strong> Pada akhir 2025, pinjaman macet segmen <strong>Badan Usaha</strong> melonjak dari Rp788,8 M (Okt) menjadi <strong>Rp2,03 T (Des)</strong> pada 1.285 rekening, dan segmen <strong>LPBBTI Syariah</strong> (7 penyelenggara) mencapai TWP90 <strong>75,36%</strong>. Data statistik OJK tidak merinci penyebab operasional per perusahaan.`;
    }

    state.builtDeepTab = tab;
  }

  // ===== 08. TABEL PROVINSI & EXPORT CSV =====
  function renderTabel(i) {
    const { kolom, naik } = state.urut;
    const rows = provinsiTersaring(i);
    el("table-count").textContent = rows.length;

    document.querySelectorAll("[data-urut]").forEach((btn) => {
      const th = btn.closest("th");
      if (btn.dataset.urut === kolom) th.setAttribute("aria-sort", naik ? "ascending" : "descending");
      else th.removeAttribute("aria-sort");
    });

    const getVal = (p) => (kolom === "akumulasiDes" ? p.akumulasiDes : p[kolom][i]);
    const cmp = (a, b) => (kolom === "nama" ? a.nama.localeCompare(b.nama, "id") : getVal(a) - getVal(b));
    const sorted = [...rows].sort((a, b) => (naik ? cmp(a, b) : cmp(b, a)));

    if (!sorted.length) {
      el("tabel").innerHTML = `<tr><td colspan="7" style="text-align:center;padding:28px;color:#5a7668">Tidak ada provinsi yang cocok dengan filter aktif.</td></tr>`;
      return;
    }

    const riskClass = (twp) => (twp >= 4 ? "risk-high" : twp >= 2 ? "risk-mid" : "risk-low");
    const regTag = (p) => {
      const k = kelompok(p);
      return k === "dki" ? `<span class="region-tag tag-dki">DKI Jakarta</span>`
        : k === "jawa" ? `<span class="region-tag tag-jawa">Jawa</span>`
        : `<span class="region-tag tag-luar">Luar Jawa</span>`;
    };

    el("tabel").innerHTML = sorted
      .map(
        (p) => `<tr data-pid="${p.id}" title="Klik untuk membuka pop up detail ${p.nama}">
          <th scope="row">${p.nama}</th>
          <td>${regTag(p)}</td>
          <td class="num">${fmt(p.outstanding[i], 1)}</td>
          <td class="num">${fmt(Math.round(p.rekening[i]))}</td>
          <td class="num"><span class="risk-badge ${riskClass(p.twp90[i])}">${persen(p.twp90[i], 2)}</span></td>
          <td class="num">${fmt(p.penyaluran[i], 1)}</td>
          <td class="num">${fmt(p.akumulasiDes / 1000, 2)}</td>
        </tr>`
      )
      .join("");
  }

  function exportCSV() {
    const i = state.bulan;
    const rows = provinsiTersaring(i);
    const header = ["Provinsi", "Wilayah", "Periode", "Outstanding_MiliarRp", "Rekening_Aktif", "TWP90_Persen", "Penyaluran_Bulanan_MiliarRp", "Akumulasi_Des2025_MiliarRp"];
    const lines = [header.join(",")].concat(
      rows.map((p) =>
        [`"${p.nama}"`, `"${p.wilayah}"`, `"${namaBulan(i)}"`, p.outstanding[i].toFixed(2), Math.round(p.rekening[i]), p.twp90[i].toFixed(2), p.penyaluran[i].toFixed(2), p.akumulasiDes.toFixed(2)].join(",")
      )
    );
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `radar-pinjol-ojk-2025-${i === SETAHUN ? "keseluruhan" : DATA.bulan[i]}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // ===== POIN 2: CENTERED MODAL + FLOATING SELECTED PROVINCE SILHOUETTE =====
  function renderFloatingProvinceSVG(p, i) {
    const svg = el("modal-province-svg");
    if (!svg || typeof PETA === "undefined") return;
    const feat = PETA.features.find((f) => f.properties.id === p.id);
    if (!feat) return;

    // Risk-aware emerald/amber/crimson gradient fill for the floating province
    const twp = p.twp90[i];
    const [cTop, cBot, strokeCol] =
      twp >= 4
        ? ["#f87171", "#b91c1c", "#7f1d1d"]
        : twp >= 2
        ? ["#34d399", "#047857", "#064e3b"]
        : ["#6ee7b7", "#059669", "#065f46"];

    // If same province is already rendered, update colors in-place so levitation never resets
    if (svg.dataset.pid === p.id) {
      const s1 = svg.querySelector("#provFloatStop1");
      const s2 = svg.querySelector("#provFloatStop2");
      const path = svg.querySelector("path");
      if (s1 && s2 && path) {
        s1.setAttribute("stop-color", cTop);
        s2.setAttribute("stop-color", cBot);
        path.setAttribute("stroke", strokeCol);
        return;
      }
    }

    svg.dataset.pid = p.id;
    const ns = "http://www.w3.org/2000/svg";
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
    const walk = (coords) => {
      if (typeof coords[0] === "number") {
        if (coords[0] < minLon) minLon = coords[0];
        if (coords[0] > maxLon) maxLon = coords[0];
        if (coords[1] < minLat) minLat = coords[1];
        if (coords[1] > maxLat) maxLat = coords[1];
      } else {
        coords.forEach(walk);
      }
    };
    walk(feat.geometry.coordinates);

    const W = 360, H = 300, pad = 42;
    const lonSpan = Math.max(maxLon - minLon, 0.08);
    const latSpan = Math.max(maxLat - minLat, 0.08);
    const sc = Math.min((W - pad * 2) / lonSpan, (H - pad * 2) / latSpan);
    const offX = (W - lonSpan * sc) / 2;
    const offY = (H - latSpan * sc) / 2;
    const proj = ([lon, lat]) => [offX + (lon - minLon) * sc, H - (offY + (lat - minLat) * sc)];

    const defs = document.createElementNS(ns, "defs");
    const grad = document.createElementNS(ns, "linearGradient");
    grad.setAttribute("id", "provFloatGrad");
    grad.setAttribute("x1", "0");
    grad.setAttribute("y1", "0");
    grad.setAttribute("x2", "1");
    grad.setAttribute("y2", "1");
    const s1 = document.createElementNS(ns, "stop");
    s1.setAttribute("id", "provFloatStop1");
    s1.setAttribute("offset", "0%");
    s1.setAttribute("stop-color", cTop);
    const s2 = document.createElementNS(ns, "stop");
    s2.setAttribute("id", "provFloatStop2");
    s2.setAttribute("offset", "100%");
    s2.setAttribute("stop-color", cBot);
    grad.appendChild(s1);
    grad.appendChild(s2);
    defs.appendChild(grad);
    svg.appendChild(defs);

    const geom = feat.geometry;
    const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
    let dStr = "";
    polys.forEach((poly) => {
      poly.forEach((ring) => {
        dStr +=
          ring
            .map((pt, idx) => {
              const [x, y] = proj(pt);
              return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(" ") + " Z ";
      });
    });

    const shape = document.createElementNS(ns, "path");
    shape.setAttribute("d", dStr.trim());
    shape.setAttribute("fill", "url(#provFloatGrad)");
    shape.setAttribute("stroke", strokeCol);
    shape.setAttribute("stroke-width", "1.6");
    shape.setAttribute("stroke-linejoin", "round");
    svg.appendChild(shape);
  }

  let savedModalScrollY = 0;

  function openProvinceModal(p) {
    state.provinsiAktif = p;
    const i = state.bulan;
    const backdrop = el("modal-backdrop");

    el("modal-title").textContent = p.nama;
    el("modal-region").textContent = p.wilayah;
    el("territory-code").textContent = KODE_PROV[p.id] || p.nama.slice(0, 5).toUpperCase();

    const twp = p.twp90[i];
    const rPill = el("modal-risk");
    rPill.className = "modal-risk-pill " + (twp >= 4 ? "high" : twp >= 2 ? "mid" : "low");
    rPill.textContent = twp >= 4 ? "Risiko Tinggi (≥4%)" : twp >= 2 ? "Risiko Sedang (2% sampai 4%)" : "Risiko Rendah (<2%)";

    const osDelta = ((p.outstanding[11] / p.outstanding[0]) - 1) * 100;
    const twpDelta = p.twp90[11] - p.twp90[0];
    const estMacet = (p.outstanding[i] * twp) / 100;
    const shareNas = (p.outstanding[i] / DATA.nasional.outstanding[i]) * 100;

    el("mkpi-os").textContent = p.outstanding[i] >= 1000 ? triliun(p.outstanding[i], 2) : miliarFmt(p.outstanding[i], 1);
    el("mkpi-os-delta").textContent = `${osDelta >= 0 ? "Naik +" : "Turun "}${fmt(osDelta, 1)}% sepanjang 2025`;
    el("mkpi-twp").textContent = persen(twp, 2);
    el("mkpi-twp-delta").textContent = `${twpDelta >= 0 ? "+" : ""}${fmt(twpDelta, 2)} poin persen (Jan ke Des)`;
    el("mkpi-rek").textContent = fmt(Math.round(p.rekening[i]));
    el("mkpi-macet").textContent = `Est. pinjaman macet ${estMacet >= 1000 ? triliun(estMacet, 2) : miliarFmt(estMacet, 1)}`;
    el("mkpi-penyaluran").textContent = p.penyaluran[i] >= 1000 ? `${triliun(p.penyaluran[i], 2)}/bln` : `${miliarFmt(p.penyaluran[i], 1)}/bln`;
    el("mkpi-akumulasi").textContent = `Akumulasi ${triliun(p.akumulasiDes, 2)}`;

    const rankOs = [...DATA.provinsi].sort((a, b) => b.outstanding[i] - a.outstanding[i]).findIndex((x) => x.id === p.id) + 1;
    const rankTwp = [...DATA.provinsi].sort((a, b) => b.twp90[i] - a.twp90[i]).findIndex((x) => x.id === p.id) + 1;

    el("tchip-rank-os").textContent = `#${rankOs} Nasional`;
    el("tchip-rank-twp").textContent = `#${rankTwp} Nasional`;
    el("tchip-share").textContent = persen(shareNas, 2);

    el("modal-insight").innerHTML =
      `<strong>Profil ${p.nama}:</strong> Pada ${namaBulan(i)}, ${p.nama} berada di peringkat <strong>#${rankOs}</strong> nasional untuk skala outstanding (${persen(shareNas, 2)} dari nasional) dan peringkat <strong>#${rankTwp}</strong> untuk TWP90. Dari Januari ke Desember 2025, TWP90 berubah dari ${persen(p.twp90[0], 2)} menjadi ${persen(p.twp90[11], 2)}.`;

    renderFloatingProvinceSVG(p, i);

    if (!backdrop.classList.contains("open")) {
      savedModalScrollY = window.scrollY || document.documentElement.scrollTop || 0;
      const sbW = window.innerWidth - document.documentElement.clientWidth;
      document.documentElement.classList.add("modal-open");
      document.body.classList.add("modal-open");
      document.body.style.top = `-${savedModalScrollY}px`;
      if (sbW > 0) {
        document.body.style.paddingRight = `${sbW}px`;
        const hb = document.querySelector(".headbar");
        if (hb) hb.style.paddingRight = `${sbW}px`;
      }
      backdrop.hidden = false;
      requestAnimationFrame(() => backdrop.classList.add("open"));
    }

    if (adaChart) {
      const twpSeries = p.twp90.slice(0, SETAHUN);
      const osSeries = p.outstanding.slice(0, SETAHUN).map((v) => v / 1000);
      const radiiTwp = twpSeries.map((_, m) => (i < SETAHUN && m === i ? 6 : 3));
      const radiiOs = osSeries.map((_, m) => (i < SETAHUN && m === i ? 6 : 3));

      if (!charts.modal) {
        charts.modal = new Chart("chart-modal", {
          type: "line",
          data: {
            labels: DATA.bulan.map((_, m) => namaBulan(m, "short")),
            datasets: [
              { label: "TWP90 (%)", data: twpSeries, borderColor: "#dc2626", backgroundColor: "rgba(220,38,38,0.1)", fill: true, borderWidth: 2.5, tension: 0.28, pointRadius: radiiTwp, yAxisID: "y" },
              { label: "Outstanding (Triliun Rp)", data: osSeries, borderColor: "#059669", borderWidth: 2.3, tension: 0.28, pointRadius: radiiOs, yAxisID: "y1" },
            ],
          },
          options: {
            interaction: { mode: "index", intersect: false },
            scales: {
              x: { border: { display: false }, grid: { display: false } },
              y: { border: { display: false }, grid: { color: WARNA.grid }, beginAtZero: true, ticks: { callback: (v) => `${v}%` } },
              y1: { position: "right", border: { display: false }, grid: { display: false }, beginAtZero: true, ticks: { callback: (v) => `${fmt(v, 1)} T` } },
            },
            plugins: {
              legend: { display: true, position: "top", labels: { boxWidth: 10, usePointStyle: true } },
              tooltip: { callbacks: { label: (t) => t.datasetIndex === 0 ? ` TWP90: ${persen(t.raw, 2)}` : ` Outstanding: Rp${fmt(t.raw, 2)} T` } },
            },
          },
        });
      } else {
        charts.modal.data.datasets[0].data = twpSeries;
        charts.modal.data.datasets[0].pointRadius = radiiTwp;
        charts.modal.data.datasets[1].data = osSeries;
        charts.modal.data.datasets[1].pointRadius = radiiOs;
        charts.modal.resize();
        charts.modal.update();
      }
    }
  }

  function closeProvinceModal() {
    const backdrop = el("modal-backdrop");
    const wasOpen = backdrop.classList.contains("open") || document.body.classList.contains("modal-open");
    backdrop.classList.remove("open");
    document.documentElement.classList.remove("modal-open");
    document.body.classList.remove("modal-open");
    document.body.style.top = "";
    document.body.style.paddingRight = "";
    const hb = document.querySelector(".headbar");
    if (hb) hb.style.paddingRight = "";
    if (wasOpen) {
      window.scrollTo({ top: savedModalScrollY, behavior: "instant" });
    }
    setTimeout(() => {
      if (!backdrop.classList.contains("open")) backdrop.hidden = true;
    }, 220);
    state.provinsiAktif = null;
  }

  // ===== HIGHLIGHTED MONTH PILLS & POIN 5 LIQUID-SMOOTH HEADBAR ANIMATION =====
  function buildMonthPills() {
    const wrap = el("month-pills");
    wrap.innerHTML = ANIM_SEQ.map((m) => {
      const lbl = m === SETAHUN ? "Keseluruhan 2025" : namaBulan(m, "short");
      return `<button type="button" class="month-pill" data-month="${m}" aria-pressed="${m === state.bulan}">${lbl}</button>`;
    }).join("");

    wrap.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-month]");
      if (!btn) return;
      state.bulan = Number(btn.dataset.month);
      if (globalPlaying) animStepStart = performance.now();
      renderAll();
    });
  }

  // ===== SVG PERIMETER PROGRESS RING FOR HEADBAR CAPSULE (Poin 1) =====
  function syncCapsuleBorderSVG() {
    const cap = el("anim-capsule");
    const svg = el("anim-border-svg");
    const track = el("anim-border-track");
    const prog = el("anim-border-progress");
    if (!cap || !svg || !track || !prog) return;
    const w = Math.max(20, cap.offsetWidth);
    const h = Math.max(20, cap.offsetHeight);
    const inset = 1.5;
    const rw = w - inset * 2;
    const rh = h - inset * 2;
    const rx = rh / 2;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    [track, prog].forEach((r) => {
      r.setAttribute("x", String(inset));
      r.setAttribute("y", String(inset));
      r.setAttribute("width", String(rw));
      r.setAttribute("height", String(rh));
      r.setAttribute("rx", String(rx));
      r.setAttribute("ry", String(rx));
    });
  }

  function setCapsuleProgress(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    const prog = el("anim-border-progress");
    const cap = el("anim-capsule");
    if (prog) prog.style.strokeDashoffset = (100 - clamped).toFixed(2);
    if (cap) cap.classList.toggle("has-progress", clamped > 0.2);
  }

  function syncActivePeriodUI(i) {
    const label = namaBulan(i);
    document.querySelectorAll(".periode").forEach((n) => {
      n.textContent = label;
    });
    el("filter-bulan").value = String(i);
    el("headbar-month-select").value = String(i);
    if (el("headbar-month-label")) el("headbar-month-label").textContent = label;
    document.querySelectorAll("#headbar-month-menu .headbar-month-opt").forEach((opt) => {
      opt.setAttribute("aria-selected", String(Number(opt.dataset.month) === i));
    });
    el("hl-period-text").textContent = label;

    document.querySelectorAll("#month-pills .month-pill").forEach((btn) => {
      btn.setAttribute("aria-pressed", Number(btn.dataset.month) === i);
    });

    if (!globalPlaying) {
      const seqPos = ANIM_SEQ.indexOf(i);
      const pct = seqPos >= 0 ? (seqPos / (ANIM_SEQ.length - 1)) * 100 : 0;
      setCapsuleProgress(pct);
    }
  }

  // Liquid-smooth rAF-driven Full-Dashboard Exploration (Poin 1 & Poin 5)
  const STEP_MS = 2250;
  let globalPlaying = false;
  let animRafId = null;
  let animStepStart = 0;

  function setGlobalPlayUI(playing) {
    el("anim-capsule").classList.toggle("playing", playing);
    el("btn-anim-toggle").setAttribute("aria-pressed", playing);
    el("anim-btn-text").textContent = playing ? "Jeda Eksplorasi" : "Eksplor Seluruh Data";
    requestAnimationFrame(syncCapsuleBorderSVG);
  }

  function stopGlobalPlay() {
    globalPlaying = false;
    if (animRafId) {
      cancelAnimationFrame(animRafId);
      animRafId = null;
    }
    setGlobalPlayUI(false);
    syncActivePeriodUI(state.bulan);
  }

  function animLoop(now) {
    if (!globalPlaying) return;
    const elapsed = now - animStepStart;
    const seqPos = Math.max(0, ANIM_SEQ.indexOf(state.bulan));
    const stepFrac = Math.min(elapsed / STEP_MS, 1);
    const totalPct = ((seqPos + stepFrac) / ANIM_SEQ.length) * 100;
    setCapsuleProgress(totalPct);

    if (elapsed >= STEP_MS) {
      const nextPos = (seqPos + 1) % ANIM_SEQ.length;
      state.bulan = ANIM_SEQ[nextPos];
      animStepStart = now;
      renderAll();
    }
    animRafId = requestAnimationFrame(animLoop);
  }

  function toggleGlobalPlay() {
    if (globalPlaying) {
      stopGlobalPlay();
      return;
    }
    globalPlaying = true;
    setGlobalPlayUI(true);
    animStepStart = performance.now();
    // If sitting on Desember, begin fresh from Keseluruhan 2025
    if (state.bulan === 11) {
      state.bulan = SETAHUN;
      renderAll();
    }
    animRafId = requestAnimationFrame(animLoop);
  }

  // ===== MASTER RENDER =====
  function renderAll() {
    const i = state.bulan;
    syncActivePeriodUI(i);
    renderKPIs(i);
    renderTren();
    renderPorsi(i);
    renderPeta(i);
    renderTopBar(i);
    renderScatter(i);
    renderHeatmap(i);
    renderDeepDive(i);
    renderTabel(i);
    renderMainInsights(i);

    if (state.provinsiAktif) openProvinceModal(state.provinsiAktif);
  }

  // ===== PERSISTENT CENTERED EXPANDED NAVBAR (ONLY CLOSES ON "X", LOCKS CLICKED ITEM UNTIL MANUAL SCROLL!) =====
  function setupFloatingNavbar() {
    const fab = el("float-fab");
    const dock = el("float-pill-dock");
    const items = [...dock.querySelectorAll(".dock-item")];
    let navLockedByClick = false;

    const setActiveNav = (sectionId) => {
      items.forEach((a) => a.classList.toggle("active", a.dataset.section === sectionId));
    };

    const setOpen = (open) => {
      fab.classList.toggle("expanded", open);
      dock.classList.toggle("expanded", open);
      fab.setAttribute("aria-expanded", String(open));
      dock.setAttribute("aria-hidden", String(!open));
      fab.title = open ? "Tutup Navigasi" : "Buka Navigasi & Filter Data";
    };

    const releaseNavLock = () => {
      navLockedByClick = false;
    };

    fab.addEventListener("click", (e) => {
      e.stopPropagation();
      setOpen(!dock.classList.contains("expanded"));
    });

    items.forEach((link) => {
      link.addEventListener("click", () => {
        navLockedByClick = true;
        setActiveNav(link.dataset.section);
        // Keep navbar persistently open until user clicks "X" on #float-fab
      });
    });

    // Release click-lock only when the user scrolls manually (wheel / touch / scrollbar / scroll keys)
    window.addEventListener("wheel", releaseNavLock, { passive: true });
    window.addEventListener("touchmove", releaseNavLock, { passive: true });
    window.addEventListener("pointerdown", (e) => {
      if (e.clientX >= document.documentElement.clientWidth) releaseNavLock();
    }, { passive: true });
    window.addEventListener("keydown", (e) => {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) {
        releaseNavLock();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeProvinceModal();
      }
    });

    if ("IntersectionObserver" in window) {
      const sections = items.map((a) => document.getElementById(a.dataset.section)).filter(Boolean);
      const spy = new IntersectionObserver(
        (entries) => {
          if (navLockedByClick) return;
          const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (!vis.length) return;
          setActiveNav(vis[0].target.id);
        },
        { rootMargin: "-18% 0px -64% 0px", threshold: 0.01 }
      );
      sections.forEach((s) => spy.observe(s));
    }
  }

  // ===== INITIALIZATION =====
  function init() {
    if (!adaChart || !adaPeta) {
      el("pesan").hidden = false;
      el("pesan").textContent = "Sebagian pustaka grafik gagal dimuat. Periksa koneksi internet Anda; tabel provinsi tetap tersedia.";
    }
    if (adaChart) {
      setupChartDefaults();
      setupTrenControls();
    }

    // Independent Frameless Hero Map (Poin 6)
    buildHeroIndonesiaSVG();
    startIndependentHeroAnimation();

    // Populate BOTH period dropdowns (Headbar + Filter Panel)
    const selHead = el("headbar-month-select");
    const selFilter = el("filter-bulan");
    selHead.add(new Option("Keseluruhan 2025", String(SETAHUN)));
    selFilter.add(new Option("Keseluruhan 2025 (Rata-rata)", String(SETAHUN)));
    for (let m = 0; m < SETAHUN; m++) {
      selHead.add(new Option(namaBulan(m), String(m)));
      selFilter.add(new Option(namaBulan(m), String(m)));
    }
    selHead.value = String(state.bulan);
    selFilter.value = String(state.bulan);

    buildMonthPills();

    // Build sleek custom headbar pill dropdown (zero native select quirks / double arrows)
    const mBtn = el("headbar-month-btn");
    const mMenu = el("headbar-month-menu");
    const mWrap = el("headbar-month-wrap");
    if (mBtn && mMenu) {
      mMenu.innerHTML = ANIM_SEQ.map((m) => {
        const lbl = namaBulan(m);
        return `<button type="button" class="headbar-month-opt" role="option" data-month="${m}" aria-selected="${m === state.bulan}">${lbl}</button>`;
      }).join("");

      const closeHeadMenu = () => {
        mMenu.hidden = true;
        mBtn.setAttribute("aria-expanded", "false");
      };

      mBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = mMenu.hidden;
        mMenu.hidden = !willOpen;
        mBtn.setAttribute("aria-expanded", String(willOpen));
      });

      mMenu.addEventListener("click", (e) => {
        const opt = e.target.closest("[data-month]");
        if (!opt) return;
        state.bulan = Number(opt.dataset.month);
        if (globalPlaying) animStepStart = performance.now();
        closeHeadMenu();
        renderAll();
      });

      document.addEventListener("click", (e) => {
        if (!mMenu.hidden && !mWrap.contains(e.target)) closeHeadMenu();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeHeadMenu();
      });
    }

    // Poin 5: Headbar button & month select (changing month KEEPS animation running smoothly!)
    el("btn-anim-toggle").addEventListener("click", toggleGlobalPlay);
    selHead.addEventListener("change", () => {
      state.bulan = Number(selHead.value);
      if (globalPlaying) animStepStart = performance.now();
      renderAll();
    });

    selFilter.addEventListener("change", () => {
      state.bulan = Number(selFilter.value);
      if (globalPlaying) animStepStart = performance.now();
      renderAll();
    });

    el("filter-wilayah").addEventListener("change", (e) => {
      state.wilayah = e.target.value;
      renderAll();
    });

    el("filter-risiko").addEventListener("change", (e) => {
      state.risiko = e.target.value;
      renderAll();
    });

    // POIN 5: TRULY FUNCTIONAL LIVE SEARCH (INSTANT POPOVER + KEYBOARD + CROSS-FILTER)
    const searchInput = el("cari-data");
    const searchPop = el("search-popover");
    const searchFb = el("search-feedback");
    const clearBtn = el("btn-clear-search");
    let focusedIdx = -1;

    const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const highlightMatch = (text, q) => {
      if (!q) return escapeHtml(text);
      const low = text.toLowerCase();
      const idx = low.indexOf(q.toLowerCase());
      if (idx < 0) return escapeHtml(text);
      return `${escapeHtml(text.slice(0, idx))}<mark>${escapeHtml(text.slice(idx, idx + q.length))}</mark>${escapeHtml(text.slice(idx + q.length))}`;
    };

    function closeSearchPopover() {
      searchPop.hidden = true;
      searchInput.setAttribute("aria-expanded", "false");
      focusedIdx = -1;
    }

    function applySearchCrossFilter() {
      renderPeta(state.bulan);
      renderTopBar(state.bulan);
      renderScatter(state.bulan);
      renderHeatmap(state.bulan);
      renderTabel(state.bulan);
    }

    function clearSearch(rerender = true) {
      state.cari = "";
      searchInput.value = "";
      clearBtn.hidden = true;
      searchFb.hidden = true;
      closeSearchPopover();
      if (rerender) applySearchCrossFilter();
    }

    function renderSearchPopover(raw) {
      const q = raw.trim().toLowerCase();
      clearBtn.hidden = !q;

      if (!q) {
        state.cari = "";
        searchFb.hidden = true;
        closeSearchPopover();
        applySearchCrossFilter();
        return;
      }

      const monthHits = BULAN_KEYWORDS.filter((bk) =>
        bk.keys.some((k) => k.includes(q) || (q.length >= 2 && k.startsWith(q))) ||
        namaBulan(bk.idx).toLowerCase().includes(q)
      );

      const baseProv = provinsiWilayahDanRisiko(state.bulan);
      const provHits = baseProv
        .filter((p) => cocokCari(p, q))
        .sort((a, b) => {
          const aDirect = a.nama.toLowerCase().includes(q) || (KODE_PROV[a.id] || "").toLowerCase().includes(q) ? 0 : 1;
          const bDirect = b.nama.toLowerCase().includes(q) || (KODE_PROV[b.id] || "").toLowerCase().includes(q) ? 0 : 1;
          return aDirect - bDirect || b.outstanding[state.bulan] - a.outstanding[state.bulan];
        });

      // Only apply province cross-filter when matching provinces exist (or no month hit)
      state.cari = !provHits.length && monthHits.length ? "" : raw.trim();
      applySearchCrossFilter();

      // Build rich instant popover HTML
      let html = "";
      if (monthHits.length) {
        html += `<div class="sp-group-title">Periode Cocok (${monthHits.length})</div><div class="sp-month-list">`;
        monthHits.slice(0, 6).forEach((mh) => {
          html += `<button type="button" class="sp-month-chip" data-sp-month="${mh.idx}" role="option">${namaBulan(mh.idx)}</button>`;
        });
        html += `</div>`;
      }

      if (provHits.length) {
        const i = state.bulan;
        html += `<div class="sp-group-title">Provinsi Cocok (${provHits.length} ditemukan · klik untuk buka detail)</div>`;
        provHits.slice(0, 8).forEach((p) => {
          const twp = p.twp90[i];
          const rCls = twp >= 4 ? "risk-high" : twp >= 2 ? "risk-mid" : "risk-low";
          const osTxt = p.outstanding[i] >= 1000 ? triliun(p.outstanding[i], 2) : miliarFmt(p.outstanding[i], 1);
          html += `<button type="button" class="sp-item" data-sp-pid="${p.id}" role="option">
            <span class="sp-item-left">
              <span class="sp-item-name">${highlightMatch(p.nama, raw.trim())}</span>
              <span class="sp-item-meta">${p.wilayah} · ${KODE_PROV[p.id] || ""} · ${fmt(Math.round(p.rekening[i]))} rek.</span>
            </span>
            <span class="sp-item-right">
              <span class="sp-item-os">${osTxt}</span>
              <span class="risk-badge ${rCls}">${persen(twp, 2)}</span>
              <span class="sp-item-cta">Detail →</span>
            </span>
          </button>`;
        });
        html += `<button type="button" class="sp-footer-btn" data-sp-jump="spasial">Terapkan filter "${escapeHtml(raw.trim())}" &amp; lihat di Peta, Grafik, Tabel ↓</button>`;
      }

      if (!monthHits.length && !provHits.length) {
        html = `<div class="sp-empty">Tidak ditemukan provinsi atau bulan untuk "<strong>${escapeHtml(raw.trim())}</strong>". Coba ketik nama provinsi (mis. Jawa, DKI, Bali) atau bulan (mis. Nov, Des).</div>`;
      }

      searchPop.innerHTML = html;
      searchPop.hidden = false;
      searchInput.setAttribute("aria-expanded", "true");
      focusedIdx = -1;

      searchFb.hidden = false;
      if (provHits.length) {
        searchFb.innerHTML = `<span>Filter aktif: <strong>${provHits.length} provinsi</strong></span><button type="button" class="search-jump-link" id="btn-jump-results">Lihat di Peta &amp; Tabel ↓</button>`;
        el("btn-jump-results")?.addEventListener("click", () => {
          closeSearchPopover();
          el("spasial")?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      } else if (monthHits.length) {
        searchFb.textContent = `Ditemukan ${monthHits.length} periode cocok, klik pilihan di atas`;
      } else {
        searchFb.textContent = "Tidak ada provinsi atau bulan yang cocok";
      }
    }

    searchInput.addEventListener("input", (e) => renderSearchPopover(e.target.value));
    searchInput.addEventListener("focus", () => {
      if (searchInput.value.trim()) renderSearchPopover(searchInput.value);
    });

    searchInput.addEventListener("keydown", (e) => {
      const options = [...searchPop.querySelectorAll("[role='option']")];
      if (e.key === "ArrowDown" && options.length) {
        e.preventDefault();
        focusedIdx = (focusedIdx + 1) % options.length;
        options.forEach((o, idx) => o.classList.toggle("focused", idx === focusedIdx));
        options[focusedIdx].scrollIntoView({ block: "nearest" });
      } else if (e.key === "ArrowUp" && options.length) {
        e.preventDefault();
        focusedIdx = (focusedIdx - 1 + options.length) % options.length;
        options.forEach((o, idx) => o.classList.toggle("focused", idx === focusedIdx));
        options[focusedIdx].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        if (!searchPop.hidden && options.length) {
          e.preventDefault();
          (options[focusedIdx >= 0 ? focusedIdx : 0]).click();
        }
      } else if (e.key === "Escape") {
        closeSearchPopover();
      }
    });

    searchPop.addEventListener("click", (e) => {
      const mBtn = e.target.closest("[data-sp-month]");
      if (mBtn) {
        state.bulan = Number(mBtn.dataset.spMonth);
        if (globalPlaying) animStepStart = performance.now();
        clearSearch(false);
        searchFb.hidden = false;
        searchFb.textContent = `Periode berpindah ke: ${namaBulan(state.bulan)}`;
        renderAll();
        return;
      }

      const pBtn = e.target.closest("[data-sp-pid]");
      if (pBtn) {
        const prov = DATA.provinsi.find((x) => x.id === pBtn.dataset.spPid);
        closeSearchPopover();
        if (prov) openProvinceModal(prov);
        return;
      }

      const jBtn = e.target.closest("[data-sp-jump]");
      if (jBtn) {
        closeSearchPopover();
        el(jBtn.dataset.spJump)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });

    clearBtn.addEventListener("click", () => {
      clearSearch(true);
      searchInput.focus();
    });

    document.addEventListener("click", (e) => {
      if (!el("search-combobox").contains(e.target)) closeSearchPopover();
    });

    // Reset all filters
    el("btn-reset-filter").addEventListener("click", () => {
      stopGlobalPlay();
      state.bulan = SETAHUN;
      state.wilayah = "semua";
      state.risiko = "semua";
      clearSearch(false);
      el("filter-wilayah").value = "semua";
      el("filter-risiko").value = "semua";
      renderAll();
    });

    el("metrik-peta").addEventListener("change", () => renderPeta(state.bulan));

    document.querySelectorAll("[data-top]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.metrikTop = btn.dataset.top;
        document.querySelectorAll("[data-top]").forEach((b) => b.setAttribute("aria-pressed", b === btn));
        renderTopBar(state.bulan);
      });
    });

    el("toggle-bubble").addEventListener("click", (e) => {
      state.bubbleMode = !state.bubbleMode;
      e.currentTarget.setAttribute("aria-pressed", state.bubbleMode);
      renderScatter(state.bulan);
    });

    el("heatmap-grid").addEventListener("click", (e) => {
      const tile = e.target.closest(".hm-tile");
      if (!tile) return;
      const p = DATA.provinsi.find((x) => x.id === tile.dataset.pid);
      if (p) openProvinceModal(p);
    });

    document.querySelectorAll(".deep-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.tabDeep = tab.dataset.tab;
        document.querySelectorAll(".deep-tab").forEach((t) => {
          const active = t === tab;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", active);
        });
        renderDeepDive(state.bulan);
      });
    });

    document.querySelectorAll("[data-urut]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.urut;
        state.urut = { kolom: k, naik: k === state.urut.kolom ? !state.urut.naik : k === "nama" };
        renderTabel(state.bulan);
      });
    });

    el("tabel").addEventListener("click", (e) => {
      const tr = e.target.closest("tr[data-pid]");
      if (!tr) return;
      const p = DATA.provinsi.find((x) => x.id === tr.dataset.pid);
      if (p) openProvinceModal(p);
    });

    el("btn-export-csv").addEventListener("click", exportCSV);

    // Centered Modal close events
    el("modal-close").addEventListener("click", closeProvinceModal);
    el("modal-backdrop").addEventListener("click", (e) => {
      if (e.target === el("modal-backdrop")) closeProvinceModal();
    });

    setupFloatingNavbar();

    // Keep SVG outline progress bar tightly fitted to capsule on load & resize
    syncCapsuleBorderSVG();
    if ("ResizeObserver" in window && el("anim-capsule")) {
      new ResizeObserver(syncCapsuleBorderSVG).observe(el("anim-capsule"));
    }
    window.addEventListener("resize", syncCapsuleBorderSVG);

    const reveals = document.querySelectorAll(".reveal");
    if (!tanpaAnimasi && "IntersectionObserver" in window) {
      const revObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((ent) => {
            if (ent.isIntersecting) {
              ent.target.classList.add("visible");
              revObs.unobserve(ent.target);
            }
          });
        },
        { rootMargin: "120px 0px 120px 0px", threshold: 0.01 }
      );
      reveals.forEach((r) => revObs.observe(r));
    } else {
      reveals.forEach((r) => r.classList.add("visible"));
    }

    renderAll();
    document.fonts?.ready?.then(() => {
      Object.values(charts).forEach((c) => c && c.update("none"));
    });
  }

  init();
})();
