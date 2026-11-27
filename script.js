/* Pantauan Jadwal KA — Stasiun Jakarta Kota (JAKK) · GAPEKA 2026
 * Dua bagian:
 *   - KRL           : data-krl.js  (JADWAL_KRL)
 *   - KA Jarak Jauh : data-kajj.js (JADWAL_KAJJ)
 * Datang = KA nomor ganjil, Berangkat = KA nomor genap. Jam = jam di JAKK.
 * Alamat halaman: #krl-datang, #krl-berangkat, #kajj-datang, #kajj-berangkat
 */
(function () {
  "use strict";

  // ---------- nama stasiun ----------
  const NAMA_KRL = {
    BOO: "Bogor", DP: "Depok", NMO: "Nambo", MRI: "Manggarai", TPK: "Tanjung Priok",
    BKS: "Bekasi", CKR: "Cikarang", "CKR/BKS": "Cikarang/Bekasi", STABLING: "Stabling"
  };
  const NAMA_KAJJ = {
    GMR: "Gambir", ML: "Malang", SMT: "Semarang Tawang", CP: "Cilacap", YK: "Yogyakarta",
    JR: "Jember", SLO: "Solo Balapan", SBI: "Surabaya Pasarturi", LPN: "Lempuyangan",
    BD: "Bandung", GRT: "Garut"
  };

  const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
    "Agustus", "September", "Oktober", "November", "Desember"];

  const WORDS = {
    datang: { title: "Kereta Datang", pill: "DATANG", jam: "JAM DATANG",
      past: "Sudah datang", now: "Tiba di jalur", plan: "Akan datang" },
    berangkat: { title: "Kereta Berangkat", pill: "BERANGKAT", jam: "JAM BERANGKAT",
      past: "Sudah berangkat", now: "Diberangkatkan", plan: "Akan berangkat" }
  };

  // ---------- helpers ----------
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const toMin = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
  const kaHtml = (ka) => /F$/i.test(ka)
    ? `${esc(ka.replace(/F$/i, ""))}<span class="badge-f">F</span>` : esc(ka);
  const krlGroup = (rel) => (rel === "BKS" || rel === "CKR" ? "CKR/BKS" : rel);
  const kajjRelasi = (rel) => rel.split("-").map((k) => NAMA_KAJJ[k] || k).join(" – ");

  // ---------- konfigurasi tiap bagian ----------
  const MODES = {
    krl: {
      label: "KRL",
      dayStart: 3 * 60, // hari operasional KRL dimulai 03:00
      data: JADWAL_KRL,
      infoHead: "RELASI",
      chips: true,
      group: (r) => krlGroup(r.relasi || r.tujuan),
      search: (r, q) => r.ka.toUpperCase().includes(q),
      cell: (r, tab) => {
        const rel = r.relasi || r.tujuan;
        const pair = tab === "datang" ? `lanjut ${r.lanjut || "—"}` : `dari ${r.dari || "—"}`;
        return `<span class="rel rel-${esc(rel)}">${esc(rel)}</span> ` +
          `<span class="sub-inline">${esc(NAMA_KRL[rel] || rel)}</span>` +
          `<span class="stam">${esc(pair)}</span>`;
      },
      jamSub: () => "",
      nextInfo: (r) => NAMA_KRL[r.relasi || r.tujuan] || r.relasi || r.tujuan
    },
    kajj: {
      label: "KA Jarak Jauh",
      dayStart: 0,
      data: JADWAL_KAJJ,
      infoHead: "NAMA KA / RELASI",
      chips: false,
      search: (r, q) => {
        const qq = q.replace(/^R/, "");
        return r.ka.toUpperCase().replace(/^R/, "").startsWith(qq) ||
          r.nama.toUpperCase().includes(q) || r.relasi.toUpperCase().includes(q);
      },
      cell: (r, tab) => {
        const pair = tab === "datang" ? `lanjut ${r.lanjut}` : `dari ${r.dari}`;
        return `<span class="nama-ka">${esc(r.nama)}</span>` +
          `<span class="sub"><span class="rel">${esc(r.relasi)}</span>${esc(kajjRelasi(r.relasi))}</span>` +
          `<span class="stam">${esc(r.stamformasi)} · ${esc(pair)}</span>`;
      },
      jamSub: (r) => `<small>GMR ${esc(r.gmr)}</small>`,
      nextInfo: (r) => `${r.nama} · ${r.relasi}`
    }
  };

  // Siapkan & urutkan data
  for (const m of Object.values(MODES)) {
    m.rows = {};
    for (const tab of ["datang", "berangkat"]) {
      m.rows[tab] = m.data[tab]
        .map((r) => {
          let min = toMin(r.jam);
          if (min < m.dayStart) min += 1440;
          return { ...r, min };
        })
        .sort((a, b) => a.min - b.min || a.ka.localeCompare(b.ka));
    }
  }

  // ---------- state ----------
  let mode = "krl";
  let tab = "datang";
  let query = "";
  let filterGroup = "Semua";
  let rendered = [];

  const M = () => MODES[mode];

  function nowSec() {
    const d = new Date();
    let s = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
    if (s < M().dayStart * 60) s += 86400;
    return s;
  }

  // ---------- logo ----------
  const logo = $("logoImg");
  const logoFail = () => { logo.hidden = true; $("logoFallback").hidden = false; };
  logo.addEventListener("error", logoFail);
  if (logo.complete && logo.naturalWidth === 0) logoFail();

  // ---------- clock ----------
  function tickClock() {
    const d = new Date();
    $("clock").textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    $("date").textContent = `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
  }

  // ---------- render ----------
  function renderChips() {
    const box = $("chips");
    if (!M().chips) { box.hidden = true; box.innerHTML = ""; return; }
    box.hidden = false;
    const ORDER = ["BOO", "DP", "NMO", "MRI", "TPK", "CKR/BKS", "STABLING"];
    const present = new Set(M().rows[tab].map(M().group));
    const groups = ["Semua", ...ORDER.filter((g) => present.has(g)),
      ...[...present].filter((g) => !ORDER.includes(g))];
    if (!groups.includes(filterGroup)) filterGroup = "Semua";
    box.innerHTML = groups.map((g) =>
      `<button type="button" class="chip${g === filterGroup ? " active" : ""}" data-g="${esc(g)}">` +
      `${g === "Semua" ? "Semua" : esc(g + (NAMA_KRL[g] ? " · " + NAMA_KRL[g] : ""))}</button>`).join("");
  }

  function renderTable() {
    const m = M();
    const q = query.trim().toUpperCase();
    const rows = m.rows[tab].filter((r) =>
      (!m.chips || filterGroup === "Semua" || m.group(r) === filterGroup) &&
      (!q || m.search(r, q)));

    const tbody = $("tbody");
    tbody.innerHTML = "";
    rendered = rows.map((r) => {
      const tr = document.createElement("tr");
      if (q) tr.classList.add("found");
      tr.innerHTML =
        `<td class="ka">${kaHtml(r.ka)}</td>` +
        `<td class="nama">${m.cell(r, tab)}</td>` +
        `<td class="jam">${esc(r.jam)}${m.jamSub(r)}</td>` +
        `<td class="st"></td>`;
      tbody.appendChild(tr);
      return { row: r, tr, stEl: tr.lastChild };
    });
    $("empty").hidden = rows.length > 0;
    updateStatus();
  }

  function updateStatus() {
    const w = WORDS[tab];
    const now = nowSec();
    let nearest = null;

    for (const item of rendered) {
      const diff = item.row.min * 60 - now;
      const tr = item.tr;
      tr.classList.remove("past", "now", "soon", "nearest");
      let text;
      if (diff < -60) { tr.classList.add("past"); text = w.past; }
      else if (diff <= 60) { tr.classList.add("now"); text = w.now; }
      else if (diff <= 15 * 60) { tr.classList.add("soon"); text = `${Math.ceil(diff / 60)} menit lagi`; }
      else text = w.plan;
      item.stEl.textContent = text;
      if (!nearest && diff >= -60) nearest = { item, diff };
    }

    if (!nearest && rendered.length) {
      const first = rendered[0];
      nearest = { item: first, diff: first.row.min * 60 + 86400 - now, besok: true };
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
    $("nextKa").textContent = "KA " + r.ka;
    $("nextTime").textContent = r.jam;
    if (n.diff <= 0) {
      $("nextCount").textContent = WORDS[tab].now + " · " + M().nextInfo(r);
    } else {
      const h = Math.floor(n.diff / 3600);
      const mm = Math.floor((n.diff % 3600) / 60);
      const s = n.diff % 60;
      $("nextCount").textContent = (n.besok ? "besok · " : "") + "dalam " +
        (h ? `${h} jam ` : "") + `${pad(mm)}:${pad(s)} · ${M().nextInfo(r)}`;
    }
  }

  function scrollToNearest() {
    const wrap = $("tableWrap");
    const target = wrap.querySelector("tr.found") || wrap.querySelector("tr.nearest");
    if (!target) { wrap.scrollTop = 0; return; }
    const head = wrap.querySelector("thead").offsetHeight;
    wrap.scrollTop = Math.max(0, target.offsetTop - head - 8);
  }

  // ---------- navigasi ----------
  function readHash() {
    const h = location.hash.slice(1).toLowerCase();
    const [a, b] = h.split("-");
    if (MODES[a]) return { mode: a, tab: b === "berangkat" ? "berangkat" : "datang" };
    if (h === "datang" || h === "berangkat") return { mode: "krl", tab: h };
    return { mode: "krl", tab: "datang" };
  }

  function apply() {
    const st = readHash();
    if (st.mode !== mode) filterGroup = "Semua";
    mode = st.mode;
    tab = st.tab;
    const w = WORDS[tab];

    document.querySelectorAll(".mode").forEach((el) => {
      el.classList.toggle("active", el.dataset.mode === mode);
      el.href = `#${el.dataset.mode}-${tab}`;
    });
    document.querySelectorAll(".tab").forEach((el) => {
      el.classList.toggle("active", el.dataset.tab === tab);
      el.href = `#${mode}-${el.dataset.tab}`;
    });

    $("panelTitle").textContent = `${w.title} · ${M().label}`;
    $("statusPill").textContent = w.pill;
    $("statusPill").classList.toggle("ber", tab === "berangkat");
    $("thJam").textContent = w.jam;
    $("thInfo").textContent = M().infoHead;
    $("searchInput").placeholder = mode === "krl"
      ? `Cari nomor KRL ${tab}` : `Cari nomor / nama KA ${tab}`;
    query = "";
    $("searchInput").value = "";
    renderChips();
    renderTable();
    scrollToNearest();
  }

  // ---------- events ----------
  window.addEventListener("hashchange", apply);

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
    filterGroup = "Semua";
    renderChips();
    renderTable();
    scrollToNearest();
  });

  $("chips").addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    filterGroup = b.dataset.g;
    renderChips();
    renderTable();
    scrollToNearest();
  });

  // ---------- start ----------
  tickClock();
  apply();

  let lastMin = new Date().getHours() * 60 + new Date().getMinutes();
  setInterval(() => {
    tickClock();
    updateStatus();
    // Lewat batas hari operasional (00:00 / 03:00) -> render ulang
    const d = new Date();
    const cur = d.getHours() * 60 + d.getMinutes();
    if (cur !== lastMin && (cur === 0 || cur === M().dayStart)) { renderTable(); scrollToNearest(); }
    lastMin = cur;
  }, 1000);
})();
