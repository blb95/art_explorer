/* Atlante della pittura — logica della pagina (JavaScript semplice, nessuna build). */
{
const D = window.ATLANTE;
const MV = Object.fromEntries(D.movements.map(m => [m.id, m]));
const PER = Object.fromEntries(D.periods.map(p => [p.id, p]));
const WORKS = D.artworks;
const BY_ID = Object.fromEntries(WORKS.map(w => [w.id, w]));
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const col = id => MV[id]?.colore || "#777";
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ROMAN = ["", "I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX","XXI"];
const secolo = y => ROMAN[Math.floor((y - 1) / 100) + 1] + " secolo";
const yrs = m => `${m.inizio}–${m.fine}`;

// influenze in uscita (chi è stato influenzato da m)
const OUT = {};
D.movements.forEach(m => m.influenze.forEach(src => (OUT[src] ||= []).push(m.id)));

$("#sottotitolo").textContent =
  `${WORKS.length} dipinti, ${D.movements.length} movimenti, dal ${Math.min(...D.movements.map(m => m.inizio))} al ${Math.max(...WORKS.map(w => w.anno))}`;

/* ---------- immagini e segnaposto ---------- */
function ph(w, small) {
  const why = w.protetta ? "Opera protetta da diritto d'autore: vedila su Wikipedia" : "Immagine non disponibile";
  return small
    ? `<span class="ph">${esc(w.titolo)}</span>`
    : `<span class="ph"><b>${esc(w.titolo)}</b><small>${esc(why)}</small></span>`;
}
function phCard(w) {
  const why = w.protetta ? "Protetta da diritto d'autore" : "Immagine non disponibile";
  return `<span class="ph"><b>${esc(MV[w.movimento].nome)}</b><small>${esc(why)}</small></span>`;
}
function pic(w, big, small, inCard) {
  const src = big ? w.imgGrande : w.img;
  if (!src) return inCard ? phCard(w) : ph(w, small);
  return `<img src="${esc(src)}" alt="${esc(w.titolo + ", " + w.artista)}" loading="lazy" decoding="async" data-ph="${small ? 1 : inCard ? 2 : 0}" data-id="${esc(w.id)}">`;
}
// se un'immagine non si carica (rete, anteprima senza accesso a Commons) mostra il segnaposto colorato
document.addEventListener("error", e => {
  const img = e.target;
  if (img.tagName !== "IMG" || !img.dataset.id) return;
  const w = BY_ID[img.dataset.id], k = img.dataset.ph;
  img.outerHTML = k === "2" ? phCard(w) : ph(w, k === "1");
}, true);

function card(w) {
  const m = MV[w.movimento];
  return `<button class="card" style="--c:${m.colore}" data-work="${esc(w.id)}">
    <div class="frame">${pic(w, false, false, true)}</div>
    <div class="meta"><h3>${esc(w.titolo)}</h3>
      <p>${esc(w.artista)} · ${esc(w.data)}</p>
      <p>${esc(w.museo)}${w.citta && w.citta !== "—" ? ", " + esc(w.citta) : ""}</p>
      <span class="tag"><i></i>${esc(m.nome)}</span></div></button>`;
}
const mvChip = id => `<button class="chip" style="--c:${col(id)}" data-mv="${esc(id)}"><i></i>${esc(MV[id].nome)}</button>`;

/* ---------- fiume del tempo ---------- */
const START = 1250, END = 1985, PAD = 24, TH = 62;
const ZOOMS = [3, 5, 8, 12, 18];
let zi = 1;
function drawRiver() {
  const ppy = ZOOMS[zi];
  const x = y => PAD + (y - START) * ppy;
  const W = x(END) + PAD;
  // posizioni delle miniature dentro ogni movimento, poi impacchettamento in corsie
  const blocks = D.movements.map(m => {
    const ws = WORKS.filter(w => w.movimento === m.id).sort((a, b) => a.anno - b.anno);
    let right = -Infinity;
    const thumbs = ws.map(w => { const l = Math.max(x(w.anno) - TH / 2, right + 6); right = l + TH; return { w, l }; });
    const left = Math.min(x(m.inizio), thumbs[0]?.l ?? Infinity);
    const end = Math.max(x(m.fine), right, x(m.inizio) + m.nome.length * 7.6);
    return { m, thumbs, left, end };
  }).sort((a, b) => a.m.inizio - b.m.inizio);
  const lanes = [];
  blocks.forEach(b => {
    let i = lanes.findIndex(r => r + 28 < b.left);
    if (i < 0) { i = lanes.length; lanes.push(0); }
    lanes[i] = b.end; b.lane = i;
  });
  const LH = 118, TOP = 82;
  let h = `<div class="axis" style="width:${W}px">`;
  D.periods.forEach(p => { h += `<div class="period" style="left:${x(p.inizio)}px;width:${(p.fine - p.inizio) * ppy}px">${esc(p.nome)}</div>`; });
  const step = ppy >= 12 ? 25 : ppy >= 5 ? 50 : 100;
  for (let y = Math.ceil(START / step) * step; y <= END; y += step) h += `<span class="tick" style="left:${x(y)}px">${y}</span>`;
  h += `</div>`;
  blocks.forEach(b => {
    const m = b.m, top = TOP + b.lane * LH;
    h += `<button class="mv-name" style="left:${x(m.inizio)}px;top:${top}px;color:${m.colore}" data-mv="${esc(m.id)}">${esc(m.nome)} <span style="font-weight:400;color:var(--mute)">${yrs(m)}</span></button>`;
    h += `<div class="mv" style="left:${x(m.inizio)}px;width:${(m.fine - m.inizio) * ppy}px;top:${top + 4}px;background:${m.colore}"></div>`;
    b.thumbs.forEach(({ w, l }) => {
      h += `<span class="dot" style="left:${x(w.anno)}px;top:${top + 8}px"></span>`;
      h += `<span class="stem" style="left:${x(w.anno)}px;top:${top + 12}px;height:6px"></span>`;
      h += `<button class="work" style="left:${l}px;top:${top + 20}px;--c:${m.colore}" data-work="${esc(w.id)}" title="${esc(`${w.titolo} — ${w.artista}, ${w.data}`)}">${pic(w, false, true)}</button>`;
    });
  });
  const river = $("#river");
  river.style.width = W + "px";
  river.style.height = TOP + lanes.length * LH + "px";
  river.innerHTML = h;
  $("#zoomLbl").textContent = `${ppy} px per anno`;
}
$("#jump").innerHTML = D.periods.map(p => `<button data-jump="${p.inizio}">${esc(p.nome)}</button>`).join("");
$("#jump").addEventListener("click", e => {
  const y = +e.target.closest("[data-jump]")?.dataset.jump; if (!y) return;
  $("#riverWrap").scrollTo({ left: PAD + (y - START) * ZOOMS[zi] - 12, behavior: "smooth" });
});
function rezoom(d) {
  const wrap = $("#riverWrap"), ppy = ZOOMS[zi];
  const centre = START + (wrap.scrollLeft + wrap.clientWidth / 2 - PAD) / ppy;
  zi = Math.max(0, Math.min(ZOOMS.length - 1, zi + d));
  drawRiver();
  wrap.style.scrollBehavior = "auto";
  wrap.scrollLeft = PAD + (centre - START) * ZOOMS[zi] - wrap.clientWidth / 2;
  wrap.style.scrollBehavior = "";
}
$("#zoomIn").addEventListener("click", () => rezoom(1));
$("#zoomOut").addEventListener("click", () => rezoom(-1));

/* ---------- galleria ---------- */
const F = { q: "", periodo: "", artista: "", ord: "anno", movs: new Set() };
$("#fPeriodo").innerHTML += D.periods.map(p => `<option value="${esc(p.id)}">${esc(p.nome)}</option>`).join("");
$("#fArtista").innerHTML += [...new Set(WORKS.map(w => w.artista))].sort((a, b) => a.localeCompare(b, "it")).map(a => `<option>${esc(a)}</option>`).join("");
function drawChips() {
  const list = D.movements.filter(m => !F.periodo || m.periodo === F.periodo);
  $("#chips").innerHTML = list.map(m => mvChip(m.id).replace("<button", `<button aria-pressed="${F.movs.has(m.id)}"`)).join("");
}
function filtered() {
  const q = F.q.trim().toLowerCase();
  const r = WORKS.filter(w =>
    (!F.periodo || MV[w.movimento].periodo === F.periodo) &&
    (!F.artista || w.artista === F.artista) &&
    (!F.movs.size || F.movs.has(w.movimento)) &&
    (!q || [w.titolo, w.artista, w.museo, w.citta, MV[w.movimento].nome].join(" ").toLowerCase().includes(q)));
  const k = F.ord;
  return r.sort((a, b) => k === "anno" ? a.anno - b.anno : a[k].localeCompare(b[k], "it"));
}
function drawGrid() {
  const r = filtered();
  $("#count").textContent = r.length === WORKS.length ? `${r.length} dipinti` : `${r.length} di ${WORKS.length} dipinti`;
  $("#grid").innerHTML = r.length ? r.map(card).join("") : `<p>Nessun dipinto con questi filtri.</p>`;
}
$("#q").addEventListener("input", e => { F.q = e.target.value; drawGrid(); });
$("#fPeriodo").addEventListener("change", e => {
  F.periodo = e.target.value;
  F.movs.forEach(id => { if (F.periodo && MV[id].periodo !== F.periodo) F.movs.delete(id); });
  drawChips(); drawGrid();
});
$("#fArtista").addEventListener("change", e => { F.artista = e.target.value; drawGrid(); });
$("#fOrd").addEventListener("change", e => { F.ord = e.target.value; drawGrid(); });
$("#chips").addEventListener("click", e => {
  const b = e.target.closest("[data-mv]"); if (!b) return;
  e.stopPropagation();
  F.movs.has(b.dataset.mv) ? F.movs.delete(b.dataset.mv) : F.movs.add(b.dataset.mv);
  drawChips(); drawGrid();
});
addEventListener("claude:export", e => e.detail.setRows("#grid", filtered().map(w => ({
  Titolo: w.titolo, Artista: w.artista, Data: w.data, Movimento: MV[w.movimento].nome,
  Periodo: PER[MV[w.movimento].periodo].nome, Museo: w.museo, Città: w.citta, Wikipedia: w.wiki || "" }))));

/* ---------- schede (dialog) ---------- */
const dlg = $("#dlg");
function show(html) {
  $("#dlgBody").innerHTML = html;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function openWork(id) {
  const w = BY_ID[id], m = MV[w.movimento], a = D.artists[w.artista] || {};
  const vita = a.nascita ? ` (${a.nascita}–${a.morte ?? ""}${a.nazionalita ? ", " + a.nazionalita : ""})` : "";
  const sameA = WORKS.filter(x => x.artista === w.artista && x.id !== id);
  const sameM = WORKS.filter(x => x.movimento === w.movimento && x.id !== id && x.artista !== w.artista);
  const links = [
    w.wiki && `<a href="${esc(w.wiki)}" target="_blank" rel="noopener">Wikipedia</a>`,
    w.wikiEn && w.wikiEn !== w.wiki && `<a href="${esc(w.wikiEn)}" target="_blank" rel="noopener">Wikipedia (EN)</a>`,
    w.commons && `<a href="${esc(w.commons)}" target="_blank" rel="noopener">Immagine su Commons</a>`,
  ].filter(Boolean).join("");
  show(`<div class="detail" style="--c:${m.colore}">
      <div class="big">${pic(w, true)}</div>
      <div class="info">
        <h2>${esc(w.titolo)}</h2>
        <p class="who">${esc(w.artista)}<span style="color:var(--mute)">${esc(vita)}</span></p>
        <dl class="facts">
          <dt>Data</dt><dd>${esc(w.data)}</dd>
          <dt>Movimento</dt><dd>${esc(m.nome)}</dd>
          <dt>Periodo</dt><dd>${esc(PER[m.periodo].nome)} · ${esc(secolo(w.anno))}</dd>
          <dt>Dove</dt><dd>${esc(w.museo)}${w.citta && w.citta !== "—" ? ", " + esc(w.citta) : ""}</dd>
        </dl>
        <div class="mvbox" style="--c:${m.colore}">${esc(m.descrizione)} <button data-mv="${esc(m.id)}">Scheda del movimento</button></div>
        <div class="links">${links}</div>
      </div></div>
    ${sameA.length ? `<h3 class="strip-h">Altre opere di ${esc(w.artista)}</h3><div class="strip">${sameA.map(card).join("")}</div>` : ""}
    ${sameM.length ? `<h3 class="strip-h">Nello stesso movimento</h3><div class="strip">${sameM.map(card).join("")}</div>` : ""}`);
}
function openMovement(id) {
  const m = MV[id];
  const ws = WORKS.filter(w => w.movimento === id);
  const artisti = [...new Set(ws.map(w => w.artista))];
  show(`<div class="mvhead" style="--c:${m.colore}">
      <h2 style="color:${m.colore}">${esc(m.nome)}</h2>
      <p class="yrs">${yrs(m)} · ${esc(PER[m.periodo].nome)}</p>
      <p>${esc(m.descrizione)}</p>
      <p style="color:var(--mute);font-size:15px">Artisti in questo atlante: ${esc(artisti.join(", "))}</p>
      ${m.influenze.length ? `<div class="rel"><span>Nasce da</span>${m.influenze.map(mvChip).join("")}</div>` : ""}
      ${OUT[id]?.length ? `<div class="rel"><span>Porta a</span>${OUT[id].map(mvChip).join("")}</div>` : ""}
      <p><button class="primary" data-gallery="${esc(id)}">Mostra in galleria</button></p>
    </div>
    <h3 class="strip-h">${ws.length} ${ws.length === 1 ? "opera" : "opere"}</h3>
    <div class="strip">${ws.map(card).join("")}</div>`);
}
$("#dlgClose").addEventListener("click", () => dlg.close());
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });

// click delegati: dipinti, movimenti, "mostra in galleria"
document.addEventListener("click", e => {
  const t = e.target.closest("[data-work],[data-mv],[data-gallery]");
  if (!t || t.closest("#chips")) return;
  if (t.dataset.work) openWork(t.dataset.work);
  else if (t.dataset.mv) openMovement(t.dataset.mv);
  else if (t.dataset.gallery) {
    dlg.close();
    F.movs = new Set([t.dataset.gallery]); F.periodo = ""; F.artista = ""; F.q = "";
    $("#fPeriodo").value = ""; $("#fArtista").value = ""; $("#q").value = "";
    drawChips(); drawGrid(); location.hash = "galleria";
  }
});

/* ---------- grafo delle influenze ---------- */
const svg = $("#graph");
function drawGraph() {
  const W = Math.max($("#graphWrap").clientWidth, 1000), BW = 158, BH = 42, L = 30, R = 30;
    // scala del tempo non lineare: più spazio agli ultimi secoli, dove i movimenti sono fitti
  const BP = [[1250, 0], [1500, .2], [1700, .36], [1850, .54], [1900, .72], [1975, 1]];
  const t = y => { for (let i = 1; i < BP.length; i++) if (y <= BP[i][0]) { const [a, fa] = BP[i - 1], [b, fb] = BP[i]; return fa + (y - a) / (b - a) * (fb - fa); } return 1; };
  const gx = y => L + t(y) * (W - L - R - BW);
  const nodes = [...D.movements].sort((a, b) => a.inizio - b.inizio);
  const lanes = [], pos = {};
  nodes.forEach(m => {
    const x = gx(m.inizio);
    let i = lanes.findIndex(r => r + 14 < x);
    if (i < 0) { i = lanes.length; lanes.push(0); }
    lanes[i] = x + BW; pos[m.id] = { x, y: 44 + i * (BH + 18) };
  });
  const H = 44 + lanes.length * (BH + 18) + 10;
  svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  let s = `<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" style="fill:var(--mute);stroke:none;opacity:1"/></marker></defs>`;
  for (const y of [1300, 1400, 1500, 1600, 1700, 1750, 1800, 1850, 1875, 1900, 1925, 1950]) s += `<line class="grid-l" x1="${gx(y)}" x2="${gx(y)}" y1="26" y2="${H}"/><text class="ax" x="${gx(y)}" y="18" text-anchor="middle">${y}</text>`;
  D.movements.forEach(m => m.influenze.forEach(src => {
    const a = pos[src], b = pos[m.id];
    let sx, sy;
    if (a.x + BW < b.x - 10) { sx = a.x + BW; sy = a.y + BH / 2; }
    else { sx = a.x + BW / 2; sy = b.y > a.y ? a.y + BH : a.y; }
    const ex = b.x, ey = b.y + BH / 2, dx = Math.max(40, (ex - sx) / 2);
    s += `<path data-s="${src}" data-t="${m.id}" marker-end="url(#arr)" d="M${sx},${sy} C${sx + dx},${sy} ${ex - dx},${ey} ${ex - 2},${ey}"/>`;
  }));
  nodes.forEach(m => {
    const p = pos[m.id];
    s += `<g class="node" data-mv="${m.id}" tabindex="0" role="button" aria-label="${esc(m.nome)}"><rect x="${p.x}" y="${p.y}" width="${BW}" height="${BH}" fill="${m.colore}"/>
      <text x="${p.x + 10}" y="${p.y + 18}">${esc(m.nome)}</text><text class="y" x="${p.x + 10}" y="${p.y + 33}">${yrs(m)}</text></g>`;
  });
  svg.innerHTML = s;
}
function focusNode(id) {
  if (!id) { svg.classList.remove("focus"); return; }
  svg.classList.add("focus");
  const on = new Set([id, ...MV[id].influenze, ...(OUT[id] || [])]);
  svg.querySelectorAll(".node").forEach(n => n.classList.toggle("on", on.has(n.dataset.mv)));
  svg.querySelectorAll("path[data-s]").forEach(p => p.classList.toggle("on", p.dataset.s === id || p.dataset.t === id));
}
svg.addEventListener("pointerover", e => focusNode(e.target.closest(".node")?.dataset.mv));
svg.addEventListener("pointerleave", () => focusNode(null));
svg.addEventListener("focusin", e => focusNode(e.target.closest(".node")?.dataset.mv));
svg.addEventListener("keydown", e => { const n = e.target.closest(".node"); if (n && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openMovement(n.dataset.mv); } });
const graphObs = new ResizeObserver(() => { if (!$("#v-influenze").hidden) drawGraph(); });
graphObs.observe($("#graphWrap"));

/* ---------- quiz ---------- */
const Q = { mode: "movimento", punti: 0, serie: 0, cur: null };
function nearest(list, key, val, n) {
  return list.slice().sort((a, b) => Math.abs(key(a) - val) - Math.abs(key(b) - val)).slice(0, n);
}
function newQuestion() {
  const pool = WORKS.filter(w => w.img || Q.mode !== "artista");
  const w = pool[Math.floor(Math.random() * pool.length)];
  let ok, opts, ask;
  if (Q.mode === "movimento") {
    ok = MV[w.movimento].nome; ask = "A quale movimento appartiene?";
    const near = nearest(D.movements.filter(m => m.id !== w.movimento), m => m.inizio, MV[w.movimento].inizio, 6);
    opts = [ok, ...shuffle(near).slice(0, 3).map(m => m.nome)];
  } else if (Q.mode === "artista") {
    ok = w.artista; ask = "Chi l'ha dipinto?";
    const others = [...new Set(WORKS.filter(x => x.artista !== ok && x.artista !== "Anonimo").map(x => x.artista))];
    const near = nearest(others, a => WORKS.find(x => x.artista === a).anno, w.anno, 8);
    opts = [ok, ...shuffle(near).slice(0, 3)];
  } else {
    const c = Math.floor((w.anno - 1) / 100) + 1;
    ok = secolo(w.anno); ask = "In che secolo è stato dipinto?";
    const cs = [c - 2, c - 1, c + 1, c + 2].filter(k => k >= 13 && k <= 20);
    opts = [ok, ...shuffle(cs).slice(0, 3).map(k => ROMAN[k] + " secolo")];
  }
  Q.cur = { w, ok };
  $("#quizArt").style.setProperty("--c", col(w.movimento));
  $("#quizArt").innerHTML = w.img ? pic(w, true) : `<span class="ph"><b>${esc(w.titolo)}</b><small>Immagine protetta da diritto d'autore</small></span>`;
  $("#quizQ").textContent = ask;
  $("#opts").innerHTML = shuffle(opts).map(o => `<button>${esc(o)}</button>`).join("");
  $("#quizFb").textContent = ""; $("#next").hidden = true;
}
$("#opts").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  const { w, ok } = Q.cur, right = b.textContent === ok;
  Q.punti += right ? 1 : 0; Q.serie = right ? Q.serie + 1 : 0;
  $("#opts").querySelectorAll("button").forEach(x => { x.disabled = true; if (x.textContent === ok) x.classList.add("ok"); });
  if (!right) b.classList.add("ko");
  $("#quizFb").innerHTML = `${right ? "<b>Esatto.</b>" : `<b>No, la risposta era ${esc(ok)}.</b>`} ${esc(w.titolo)}, ${esc(w.artista)}, ${esc(w.data)} (${esc(MV[w.movimento].nome)}). <button class="chip" data-work="${esc(w.id)}" style="--c:${col(w.movimento)}"><i></i>Scheda dell'opera</button>`;
  $("#score").textContent = `Punti ${Q.punti} · Serie ${Q.serie}`;
  $("#next").hidden = false; $("#next").focus();
});
$("#next").addEventListener("click", newQuestion);
document.querySelector(".seg").addEventListener("click", e => {
  const b = e.target.closest("[data-mode]"); if (!b) return;
  Q.mode = b.dataset.mode;
  document.querySelectorAll(".seg button").forEach(x => x.setAttribute("aria-pressed", x === b));
  newQuestion();
});

/* ---------- navigazione tra le viste (hash) ---------- */
const VIEWS = ["fiume", "galleria", "influenze", "quiz"];
const drawn = {};
function route() {
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "fiume";
  VIEWS.forEach(k => { $("#v-" + k).hidden = k !== v; });
  document.querySelectorAll(".tabs a").forEach(a => a.dataset.view === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  if (v === "fiume" && !drawn.fiume) { drawRiver(); drawn.fiume = 1; }
  if (v === "galleria" && !drawn.galleria) { drawChips(); drawGrid(); drawn.galleria = 1; }
  if (v === "influenze") drawGraph();
  if (v === "quiz" && !drawn.quiz) { newQuestion(); drawn.quiz = 1; }
}
addEventListener("hashchange", route);
route();
}
