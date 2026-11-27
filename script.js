/* Pantauan Jadwal KA — Stasiun Jakarta Kota (JAKK) · GAPEKA 2026
 * Data jadwal ada di data.js (variabel JADWAL).
 *   - datang    : KA nomor ganjil, jam = jam datang di JAKK
 *   - berangkat : KA nomor genap,  jam = jam berangkat dari JAKK
 * Jadwal diurutkan 00:00–23:59. Kalau semua KA hari ini sudah lewat,
 * pantauan terdekat menunjuk KA pertama besok.
 */
(function () {
  "use strict";

  const STASIUN = {
    GMR: "Gambir", ML: "Malang", SMT: "Semarang Tawang",
    CP: "Cilacap", YK: "Yogyakarta", JR: "Jember", SLO: "Solo Balapan",
    SBI: "Surabaya Pasarturi", LPN: "Lempuyangan", BD: "Bandung", GRT: "Garut"
  };

  const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
    "Agustus", "September", "Oktober", "November", "Desember"];

  const CONFIG = {
    datang: {
      title: "Kereta Datang", pill: "DATANG", jam: "JAM DATANG",
      placeholder: "Cari nomor / nama KA datang", list: JADWAL.datang,
      gmrLabel: "GMR", link: (r) => `lanjut ${r.lanjut}`,
      words: { past: "Sudah datang", now: "Tiba di jalur", soon: "menit lagi", plan: "Akan datang" }
    },
    berangkat: {
      title: "Kereta Berangkat", pill: "BERANGKAT", jam: "JAM BERANGKAT",
      placeholder: "Cari nomor / nama KA berangkat", list: JADWAL.berangkat,
      gmrLabel: "GMR", link: (r) => `dari ${r.dari}`,
      words: { past: "Sudah berangkat", now: "Diberangkatkan", soon: "menit lagi", plan: "Akan berangkat" }
    }
  };

  // ---------- helpers ----------
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const toMin = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

  function nowSec() {
    const d = new Date();
    return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
  }

  function relasiNama(rel) {
    return rel.split("-").map((k) => STASIUN[k] || k).join(" – ");
  }

  function kaHtml(ka) {
    return /F$/i.test(ka) ? `${esc(ka.replace(/F$/i, ""))}<span class="badge-f">F</span>` : esc(ka);
  }

  for (const key of Object.keys(CONFIG)) {
    const c = CONFIG[key];
    c.rows = c.list
      .map((r) => ({ ...r, min: toMin(r.jam) }))
      .sort((a, b) => a.min - b.min || a.ka.localeCompare(b.ka));
  }

  // ---------- state ----------
  let tab = "datang";
  let query = "";
  let rendered = [];

  // ---------- clock ----------
  function tickClock() {
    const d = new Date();
    $("clock").textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    $("date").textContent = `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
  }

  // ---------- render ----------
  function matches(r, q) {
    if (!q) return true;
    const qq = q.replace(/^R/, "");
    return r.ka.toUpperCase().replace(/^R/, "").startsWith(qq) ||
      r.nama.toUpperCase().includes(q) || r.relasi.toUpperCase().includes(q);
  }

  function renderTable() {
    const c = CONFIG[tab];
    const q = query.trim().toUpperCase();
    const rows = c.rows.filter((r) => matches(r, q));

    const tbody = $("tbody");
    tbody.innerHTML = "";
    rendered = rows.map((r) => {
      const tr = document.createElement("tr");
      if (q) tr.classList.add("found");
      tr.innerHTML =
        `<td class="ka">${kaHtml(r.ka)}</td>` +
        `<td class="nama"><span class="nama-ka">${esc(r.nama)}</span>` +
        `<span class="sub"><span class="rel">${esc(r.relasi)}</span>${esc(relasiNama(r.relasi))}</span>` +
        `<span class="stam">${esc(r.stamformasi)} · ${esc(c.link(r))}</span></td>` +
        `<td class="jam">${esc(r.jam)}<small>${c.gmrLabel} ${esc(r.gmr)}</small></td>` +
        `<td class="st"></td>`;
      tbody.appendChild(tr);
      return { row: r, tr, stEl: tr.lastChild };
    });
    $("empty").hidden = rows.length > 0;
    updateStatus();
  }

  function updateStatus() {
    const c = CONFIG[tab];
    const now = nowSec();
    let nearest = null;

    for (const item of rendered) {
      const diff = item.row.min * 60 - now;
      const tr = item.tr;
      tr.classList.remove("past", "now", "soon", "nearest");
      let text;
      if (diff < -60) { tr.classList.add("past"); text = c.words.past; }
      else if (diff <= 60) { tr.classList.add("now"); text = c.words.now; }
      else if (diff <= 15 * 60) { tr.classList.add("soon"); text = `${Math.ceil(diff / 60)} ${c.words.soon}`; }
      else text = c.words.plan;
      item.stEl.textContent = text;
      if (!nearest && diff >= -60) nearest = { item, diff };
    }

    // Semua sudah lewat -> KA pertama besok
    if (!nearest && rendered.length) {
      const first = rendered[0];
      nearest = { item: first, diff: first.row.min * 60 + 24 * 3600 - now, besok: true };
    }

    if (nearest && !nearest.besok) nearest.item.tr.classList.add("nearest");
    updateNextCard(nearest);
  }

  function updateNextCard(n) {
    if (!n) {
      $("nextKa").textContent = "—";
      $("nextTime").textContent = "";
      $("nextCount").textContent = "Tidak ada jadwal";
      return;
    }
    const r = n.item.row;
    $("nextKa").textContent = `${r.ka} ${r.nama}`;
    $("nextTime").textContent = r.jam;
    if (n.diff <= 0) {
      $("nextCount").textContent = CONFIG[tab].words.now;
    } else {
      const h = Math.floor(n.diff / 3600);
      const m = Math.floor((n.diff % 3600) / 60);
      const s = n.diff % 60;
      $("nextCount").textContent = (n.besok ? "besok · " : "") + "dalam " +
        (h ? `${h} jam ` : "") + `${pad(m)}:${pad(s)} · ${r.relasi}`;
    }
  }

  function scrollToNearest() {
    const wrap = $("tableWrap");
    const target = wrap.querySelector("tr.found") || wrap.querySelector("tr.nearest");
    if (!target) { wrap.scrollTop = 0; return; }
    const head = wrap.querySelector("thead").offsetHeight;
    wrap.scrollTop = Math.max(0, target.offsetTop - head - 8);
  }

  function setTab(name) {
    if (!CONFIG[name]) name = "datang";
    tab = name;
    const c = CONFIG[tab];
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === tab));
    $("panelTitle").textContent = c.title;
    $("statusPill").textContent = c.pill;
    $("statusPill").classList.toggle("ber", tab === "berangkat");
    $("thJam").textContent = c.jam;
    $("searchInput").placeholder = c.placeholder;
    query = "";
    $("searchInput").value = "";
    renderTable();
    scrollToNearest();
  }

  // ---------- events ----------
  window.addEventListener("hashchange", () => setTab(location.hash.slice(1)));

  $("searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    query = $("searchInput").value;
    renderTable();
    scrollToNearest();
  });

  $("searchInput").addEventListener("input", (e) => {
    if (e.target.value === "") { query = ""; renderTable(); scrollToNearest(); }
  });

  $("refreshBtn").addEventListener("click", () => {
    query = "";
    $("searchInput").value = "";
    renderTable();
    scrollToNearest();
  });

  // ---------- start ----------
  tickClock();
  setTab(location.hash.slice(1) || "datang");

  let lastHour = new Date().getHours();
  setInterval(() => {
    tickClock();
    updateStatus();
    const h = new Date().getHours();
    if (h === 0 && lastHour === 23) { renderTable(); scrollToNearest(); } // ganti hari
    lastHour = h;
  }, 1000);
})();
