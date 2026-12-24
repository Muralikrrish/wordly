/* Wordly on bigger screens (owner, 24 Dec 2026: "i want the web app to adapt accordingly when i open on different
   devices, like a laptop or an ipad or a desktop"; his pick: Design 1, the menu at the side).
     html.wdesk   a laptop, a desktop, an iPad held sideways (1000 px and wider): the side menu, wide pages
     html.wtab    an iPad held upright (700 to 999 px wide): the bottom bar stays, wide pages
     html.wd      either of the two
   Anything smaller is the phone, exactly as before (a phone held sideways is too low to count), and so is a small
   window on a computer (nav.css "On a computer"). All wide rules live in the wide*.css files, each under html.wd. */
const Wide = (() => {
  const DESK = matchMedia("(min-width: 1000px) and (min-height: 500px)"), TAB = matchMedia("(min-width: 700px) and (max-width: 999.98px) and (min-height: 600px)");
  const root = document.documentElement;
  const kind = () => (DESK.matches ? "desk" : TAB.matches ? "tab" : "");
  let mode = kind();
  const mark = () => { root.classList.toggle("wd", !!mode); root.classList.toggle("wdesk", mode === "desk"); root.classList.toggle("wtab", mode === "tab"); };
  mark();
  // Turned, or the window made much wider or narrower: the page draws itself again in its new shape.
  let again = 0;
  const changed = () => {
    const k = kind(); if (k === mode) return;
    mode = k; mark(); side();
    clearTimeout(again); again = setTimeout(() => { if (typeof route === "function" && !document.querySelector(".ned")) route(); }, 60);
  };
  for (const m of [DESK, TAB]) if (m.addEventListener) m.addEventListener("change", changed);

  // ---- one long landscape, as wide as the page ------------------------------------------------------------------
  /* The hour's sky, sun or moon, clouds, mountains, pines, houses and a balloon, for a box w x h px.
     o: ground  the colour of the front hill (the page's own top colour); base  px from the box's foot up to that hill;
        k  how big things are drawn (1.25); sunx, suny  where the sun sits (0 to 1); bx, by  the balloon; balloon, homes  false: none;
        clear  0 to 1: the left part of the width kept free of tall things and clouds, where a page puts its words;
        seed  another landscape; open  [x0, y0, x1, y1] in px: no cloud in there (a button, a card's edge) */
  let pid = 0;
  function pano(P, w, h, o = {}) {
    const { ground = P.g, base = 26, k = 1.25, sunx = 0.84, suny = 0.4, bx = 0.7, by = 0.42, balloon = true, homes = true, clear = 0, seed = 41, open = null } = o;
    const cw = w / k, ch = h / k, id = "wp" + (++pid), yb = ch - base / k, S = Sky;
    let sd = seed; const r = (a, b) => { sd = (sd * 16807) % 2147483647; return a + (sd / 2147483647) * (b - a); };
    const hill = (y, a, c, ph, kk) => {
      let d = `M0 ${(ch + 2).toFixed(1)} L0 ${(y - Math.sin(ph) * a - Math.sin(ph * 2) * a * 0.6).toFixed(1)}`;
      for (let x = 0; x <= cw + 8; x += 8) d += ` L${x} ${(y - Math.sin(x / kk + ph) * a - Math.sin(x / (kk * 2.7) + ph * 2) * a * 0.6).toFixed(1)}`;
      return `<path d="${d} L${(cw + 8).toFixed(1)} ${(ch + 2).toFixed(1)}Z" fill="${c}"/>`;
    };
    let s = `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">${P.sky.map((c, i) => `<stop offset="${[0, 0.34, 0.72, 1][i]}" stop-color="${c}"/>`).join("")}</linearGradient></defs><rect width="${cw + 2}" height="${ch + 2}" fill="url(#${id})"/>`;
    if (P.so > 0.05) { s += `<g opacity="${P.so}">`; for (let i = 0; i < cw / 7; i++) s += S.C(r(0, cw).toFixed(1), r(0, ch * 0.7).toFixed(1), r(0.5, 1.5).toFixed(1), "#fff", r(0.4, 1).toFixed(2)); s += "</g>"; }
    s += S.sun(P, cw * sunx, ch * suny, Math.min(0.72, ch / 260));
    const n = Math.max(2, Math.round(cw / 230));
    for (let i = 0; i < n; i++) { const x = cw * (i + 0.5) / n + r(-40, 40), y = ch * r(0.16, 0.42), z = r(0.42, 0.72), a = P.co * r(0.8, 1); const hit = open && (x + 48 * z) * k > open[0] && (x - 48 * z) * k < open[2] && (y + 17 * z) * k > open[1] && (y - 44 * z) * k < open[3]; if (x > cw * clear + 40 && !hit) s += S.cloud(x, y, z, a, P.cl); }
    const my = yb - 8, mh = Math.min(120, ch * 0.52), x0 = cw * clear;
    for (let x = clear ? x0 : -80; x < cw; x += r(150, 230)) s += S.mt(x, my, r(180, 240), mh * r(0.62, 1), P.m3, P.m4, P.sn);
    for (let x = clear ? x0 - 70 : 10; x < cw; x += r(150, 260)) s += S.mt(x, my, r(120, 160), mh * r(0.36, 0.6), P.m1, P.m2, P.sn);
    if (balloon) s += S.balloon(cw * bx, ch * by, Math.min(0.62, ch / 300));
    s += hill(yb - 24, 8, P.h1, 0.4, 80);
    for (let x = 6; x < cw; x += r(20, 52)) { const far = x < x0; s += S.pine(x, yb - (far ? 17 : 18) + r(-3, 5), far ? r(12, 20) : r(20, 38), P.pn); }
    if (homes) { s += S.house(cw * 0.7, yb - 4, 0.72, P.hw, P.hr) + S.pine(cw * 0.7 + 36, yb, 40, P.pn); if (cw > 700 && !clear) s += S.house(cw * 0.24, yb - 6, 0.6, P.hw, P.hr) + S.pine(cw * 0.24 - 28, yb - 2, 34, P.pn); }
    s += hill(yb, 8, ground, 2.2, 90);
    return `<svg viewBox="0 0 ${cw.toFixed(1)} ${ch.toFixed(1)}" width="${w}" height="${h}" preserveAspectRatio="xMidYMin slice" style="display:block" aria-hidden="true">${s}</svg>`;
  }
  // Draws that landscape in el, h px tall and as wide as el, and again whenever el's width changes.
  const seen = new WeakMap();
  const RO = "ResizeObserver" in window ? new ResizeObserver((es) => { for (const e of es) { const f = seen.get(e.target); if (!e.target.isConnected) RO.unobserve(e.target); else if (f) f(); } }) : null;
  function draw(el, P, h, o) {
    let w0 = 0;
    const go = () => { const w = Math.ceil(el.clientWidth || el.parentElement?.clientWidth || pageW()); if (!w || w === w0) return; w0 = w; el.innerHTML = pano(P, w, h, o); };
    el.style.height = h + "px"; seen.set(el, go); go();
    if (RO) RO.observe(el);
  }
  // The height of sky above a page's title: the same on every page, so nothing jumps from one to the next (lower on a low laptop).
  const hillH = () => Math.round(Math.min(178, Math.max(136, innerHeight * 0.2)));
  // The sky of such a page: no cloud behind the Back button at its left (--wgut in wide.css).
  const band = (el, P, top, o = {}) => { const w = pageW(), g = Math.max(mode === "desk" ? Math.min(88, Math.max(40, innerWidth * 0.042)) : 44, (w - Math.min(1400, Math.max(1180, innerWidth * 0.62))) / 2);
    draw(el, P, top + (o.hill || hillH()) + 26, { base: 26, k: 1.08, sunx: 0.86, suny: 0.42, bx: 0.74, open: [g - 24, 0, g + 150, top + 84], ...o }); };
  // The page's width: the window without the side menu.
  const pageW = () => { const a = document.getElementById("app"); return (a && a.clientWidth) || innerWidth; };

  // ---- the side menu ------------------------------------------------------------------------------------------
  const LINE = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    home: '<path d="M4 11 12 4l8 7v8.5a1 1 0 0 1-1 1h-4.5V15h-5v5.5H5a1 1 0 0 1-1-1z"/>', game: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    review: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    library: '<path d="M4.5 4h3.5v16H4.5zM10 4h3.5v16H10z"/><path d="m15.6 5.2 3.3-.9 3.6 14.9-3.3.9z"/>',
    notes: '<path d="M7 3.500h10.500a1.500 1.500 0 0 1 1.500 1.500v14a1.500 1.500 0 0 1-1.500 1.500H7A1.500 1.500 0 0 1 5.500 19V5A1.500 1.500 0 0 1 7 3.500zM9 8.500h6.500M9 12.500h6.500M9 16.500h3.500"/>',
    progress: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
    settings: '<circle cx="12" cy="12" r="3.200"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M5.600 18.400l1.800-1.800M16.600 7.400l1.800-1.800"/>',
    more: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 8v.1"/>',
  };
  const TOP = [["home", "Home", "#/"], ["game", "Game", "#/quiz"], ["review", "Review", "#/review"], ["library", "Library", "#/library"], ["notes", "My notes", "#/notes"], ["progress", "Your progress", "#/progress"]];
  const END = [["settings", "Settings", "#/settings"], ["more", "More", "#/more"]];
  const PLACE = { "": "home", quiz: "game", review: "review", library: "library", lists: "library", collection: "library", section: "library", families: "library", family: "library", notes: "notes", progress: "progress", plan: "progress", settings: "settings", more: "more", about: "more", privacy: "more", say: "more", search: "search" };
  let el = null;
  const row = ([k, t, h]) => `<a href="${h}" data-k="${k}" class="${k === "library" ? "saved" : ""}" data-press="0.98">${LINE(I[k], 2.1)}<span>${t}</span><em hidden></em></a>`;
  function side() {
    if (mode !== "desk") { if (el) { el.remove(); el = null; } return; }
    if (!document.body) return;
    if (!el) {
      el = document.createElement("aside"); el.id = "wside"; el.setAttribute("aria-label", "Menu");
      el.innerHTML = `<a class="wslogo" href="#/" aria-label="Wordly, Home"><img src="icon-512.png" alt="" width="36" height="36"><b>Wordly</b></a>
        <a class="wssr" href="#/search/" aria-label="Search" data-k="search">${LINE(I.search, 2.3)}<span>Find a word</span><kbd>/</kbd></a>
        <nav>${TOP.map(row).join("")}</nav><div class="wsrec" hidden><small>Recent</small><div></div></div><i class="wsgap"></i><nav>${END.map(row).join("")}</nav>`;
      document.body.insertBefore(el, document.getElementById("app"));
    }
    refresh();
  }
  // Its colours (the hour's), the open page, the counts and the last words looked up.
  let look = "";
  function refresh() {
    if (!el) return;
    const P = Sky.full(), lt = !P.dark, a = Sky.rgba, mix = Sky.mixc, key = P.gs.join() + P.fg + P.acc;
    if (key !== look || !el.style.length) {
      look = key;
      const V = { "--wsink": lt ? mix(P.fg, P.g, 0.12) : "#DDD8F2", "--wsmut": lt ? mix(P.fg, P.g, 0.3) : "#BDB5DE", "--wsacc": lt ? P.acc : "#FFC24B", "--wsbg0": lt ? mix(P.gs[0], "#FFFFFF", 0.8) : mix(P.gs[0], "#FFFFFF", 0.05), "--wsbg1": lt ? mix(P.gs[2], "#FFFFFF", 0.72) : mix(P.gs[2], "#FFFFFF", 0.04),
        "--wson": lt ? "#FFFFFF" : "rgba(255,255,255,.14)", "--wshov": lt ? a(P.fg, 0.05) : "rgba(255,255,255,.07)", "--wsline": lt ? a(P.fg, 0.08) : "rgba(255,255,255,.10)", "--wssh": lt ? a(P.fg, 0.1) : "rgba(0,0,0,.35)", "--wsbox": lt ? "#FFFFFF" : "rgba(255,255,255,.10)" };
      for (const k in V) el.style.setProperty(k, V[k]);
      root.style.setProperty("--wbar", lt ? a(P.fg, 0.24) : "rgba(255,255,255,.26)");
    }
    const p = location.hash.replace(/^#/, "").split("?")[0].split("/").filter(Boolean), on = PLACE[p[0] || ""] || "";
    el.querySelectorAll("[data-k]").forEach((x) => { const y = x.dataset.k === on; x.classList.toggle("on", y); if (y) x.setAttribute("aria-current", "page"); else x.removeAttribute("aria-current"); });
    let n = { game: 0, sky: 0 }; try { n = Painted.counts(); } catch (e) { /* the scripts are still loading */ } try { const q = Quiz.summarize(); n.game = q.dailyResult ? 0 : Math.max(0, (q.dailySize || 10) - (q.dailyAnswered || 0)); } catch (e) { /* (known before the game's words have come) */ }
    for (const [k, v] of [["game", n.game], ["review", n.sky]]) { const b = el.querySelector(`[data-k="${k}"] em`); b.hidden = !v; b.textContent = v || ""; }
    const box = el.querySelector(".wsrec"); let list = [];
    try { list = recent().map((r) => data.byId.get(r.id)).filter(Boolean).slice(0, 6); } catch (e) { /* no words yet */ }
    const sig = list.map((e) => e.id).join() + "|" + innerHeight;
    if (box.dataset.s !== sig) { box.dataset.s = sig; box.hidden = !list.length; box.lastElementChild.innerHTML = list.map((e) => `<a href="#/word/${e.id}">${e.word.replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[m])}</a>`).join("");
      const rows = box.lastElementChild; while (rows.lastElementChild && box.scrollHeight > box.clientHeight + 1) rows.lastElementChild.remove(); if (!rows.childElementCount) box.hidden = true; }
  }
  addEventListener("DOMContentLoaded", () => { side(); for (const t of [300, 1500, 4000]) setTimeout(refresh, t); });
  addEventListener("hashchange", () => { refresh(); setTimeout(refresh, 700); });
  let rs = 0; addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(refresh, 150); });
  addEventListener("focus", refresh); addEventListener("storage", refresh);
  document.addEventListener("click", () => setTimeout(refresh, 250), { passive: true });
  setInterval(refresh, 60000);
  // "/" (or Ctrl+K) opens Search from anywhere but a box you are typing in.
  addEventListener("keydown", (e) => {
    if (!mode || e.defaultPrevented || !(e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey || (e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey))) return;
    const t = e.target; if (t && t.closest && t.closest("input, textarea, select, [contenteditable=''], [contenteditable='true'], .ned, .qplay")) return;
    e.preventDefault();
    if (typeof Search !== "undefined") Search.open({ focus: true });
    if (!/^#\/search/.test(location.hash)) location.hash = "#/search/";
  });

  return { get on() { return !!mode; }, get desk() { return mode === "desk"; }, get tab() { return mode === "tab"; }, pano, draw, band, get hill() { return hillH(); }, pageW, refresh };
})();
