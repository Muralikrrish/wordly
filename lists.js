/* Wordly web — collections, word families and My lists, recreated from the
   app (Collections.kt, Families.kt, WordListScreens.kt, WordLists.kt,
   ExitPrompt.kt). Numbers beside each piece are the app's. */
"use strict";

const Lists = (() => {
  const { Spring, tween, ease } = Motion;
  const overshoot = ease.overshoot(1.0);
  const RISE = Array.from({ length: 15 }, (_, i) => {
    const t = i / 14;
    return { opacity: t, transform: `translate3d(0, ${((1 - overshoot(t)) * 14).toFixed(2)}px, 0)` };
  });
  const rise = (el, delay) => el.animate(RISE, { duration: 560, delay: Math.max(0, delay), fill: "backwards" });
  const ADD = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>`;
  const EDIT = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>`;
  const MORE = `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>`;
  const CHECK = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>`;
  const BACKARROW = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>`;
  const SEARCH = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>`;
  const CLOSE = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>`;

  // The plain top bar of a sub-page (Common.kt SubScreen): back + title.
  const subBar = (title, actions = "") => `<div class="subbar"><button class="icon-btn" data-back aria-label="Back">${BACKARROW}</button>
    <h1>${esc(title)}</h1>${actions}</div>`;
  function wireBack(view) { view.querySelectorAll("[data-back]").forEach((b) => (b.onclick = () => history.back())); }

  // ---- this device's lists -------------------------------------------------
  const L = {
    lists: () => store.get("lists", []),                 // [{id, name, created}]
    items: () => store.get("listItems", {}),             // {listId: [{id, ts}]}
    save(lists, items) { if (lists) store.set("lists", lists); if (items) store.set("listItems", items); },
    in(listId, id) { return (L.items()[listId] || []).some((r) => r.id === id); },
    count(listId) { return (L.items()[listId] || []).length; },
    holding(id) { const it = L.items(); return L.lists().filter((l) => (it[l.id] || []).some((r) => r.id === id)).map((l) => l.id); },
    toggle(listId, id) {
      const it = L.items(); const arr = it[listId] || [];
      const has = arr.some((r) => r.id === id);
      it[listId] = has ? arr.filter((r) => r.id !== id) : [{ id, ts: Date.now() }, ...arr];
      if (!has) Review.addId(id);
      L.save(null, it); return !has;
    },
    create(name, withId) {
      const lists = L.lists(); const id = lists.reduce((m, l) => Math.max(m, l.id), 0) + 1;
      lists.push({ id, name: name.trim(), created: Date.now() }); L.save(lists);
      if (withId != null) L.toggle(id, withId);
      return id;
    },
    rename(id, name) { L.save(L.lists().map((l) => (l.id === id ? { ...l, name: name.trim() } : l))); },
    remove(id) { const it = L.items(); delete it[id]; L.save(L.lists().filter((l) => l.id !== id), it); },
  };
  const LIST_NAME_MAX = 40;
  function nameProblem(name, except = null) {
    const n = name.trim();
    if (!n) return "Give your list a name";
    if (n.length > LIST_NAME_MAX) return `Keep it under ${LIST_NAME_MAX} letters`;
    if (n.toLowerCase() === "saved words" || L.lists().some((l) => l.id !== except && l.name.toLowerCase() === n.toLowerCase()))
      return `You already have a list called “${n}”`;
    return null;
  }
  // A list's colour (WordLists.kt listColor): Saved words = the accent; a list
  // = its palette hue's soft stop; the Wishlist a fixed hue.
  const SAVED = 0, WISH = -2, NOTES = -3;   // NOTES: every word note (notes.js, 18 Dec 2026)
  const noteCount = () => (typeof Notes !== "undefined" ? Notes.count() : 0);
  const listColor = (id) => (id === SAVED ? getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#93C2D8" : PALETTE[((id === WISH ? 5 : id === NOTES ? 6 : id * 3) % 10 + 10) % 10][0]);
  const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const onFill = (hex) => (lum(hex) > 0.45 ? "#14171C" : "#fff");
  const wordCount = (n) => (n === 1 ? "1 word" : `${n} words`);

  /* A long list in pieces of PIECE rows (24 Dec 2026, owner: "do the same choppiness check on web app too"). With all
     1,006 words of the GRE list on the page, opening it, scrolling it and coming back to it each stood still while every
     card was laid out once more. Now only the pieces near the screen hold their cards; the others stand empty, just as
     tall as they were (or, not seen yet, as tall as their cards are likely to be).
       n, row(i)  how many rows, and one row's html        wire(piece)  called once a piece holds its rows
       key        what the heights are kept under, so coming back finds the very same place (the list and its order)
       at         where the page is about to be scrolled to (coming back)
       stay       or: where it is, for a list drawn again under the reader's eyes; it is there again afterwards
     On a bigger screen (24 Dec 2026) the cards stand side by side, row by row (wide-lists.css): a piece then ends only
     where a row ends, whether two or three stand in it (head(i): a letter stands over row i, and starts a new row). */
  const PIECE = 16, tall = new Map();
  const NEAR = 2400, FAR = 6000;            // px beyond the screen: filled this near, emptied again this far
  const ANCHORS = typeof CSS !== "undefined" && CSS.supports && CSS.supports("overflow-anchor", "auto");   // (the browser keeps the place itself)
  const usual = [150, 260];                 // a card's height with short and with full previews, as last seen
  const wide = () => typeof Wide !== "undefined" && Wide.on;
  // How far down the first card stands under the pinned bars: the slim bar and the sort row (taller there).
  const barsOf = (sortw) => (wide() ? 65 + sortw.offsetHeight : 112);
  const mouse = () => matchMedia("(hover: hover) and (pointer: fine)").matches;
  function longList(out, { n, row, key, wire = null, at = 0, stay = null, head = null }) {
    out.longList && out.longList.stop();
    const pieces = [], byEl = new Map(), cuts = [];       // cuts: each piece's first row
    if (wide()) { for (let i = 0, c = -1; i < n; i++) { c = head && head(i) ? 0 : c + 1; if (!i || (c % 6 === 0 && i - cuts[cuts.length - 1] >= PIECE)) cuts.push(i); } }
    else for (let i = 0; i < n; i += PIECE) cuts.push(i);
    let H, live = true, width = innerWidth;
    if (stay !== null) at = stay;
    const kept = () => {                    // the heights for this list, its previews (short or full) and the page's width
      const k = `${key}|${out.classList.contains("full") ? 1 : 0}|${innerWidth}`;
      H = tall.get(k);
      if (!H) {
        H = Object.assign([], { likely: [] });
        // drawn again in place (a word removed, or put back): the pieces are as tall as they just were
        const end = k.slice(key.length), was = stay === null ? null : [...tall.keys()].filter((o) => o.split("|")[0] === key.split("|")[0] && o.endsWith(end)).pop();
        if (was) { const o = tall.get(was); for (let i = 0; i < (wide() ? cuts.length - 1 : Math.floor(n / PIECE)); i++) if (o[i] || o.likely[i]) H.likely[i] = o[i] || o.likely[i]; }
      }
      tall.delete(k); tall.set(k, H);
      if (tall.size > 12) tall.delete(tall.keys().next().value);
    };
    const count = (p) => (cuts[p.i + 1] ?? n) - cuts[p.i];
    const guess = () => {
      let h = 0, c = 0;
      for (const p of pieces) if (H[p.i]) { h += H[p.i]; c += count(p); }
      const m = out.classList.contains("full") ? 1 : 0;
      return c ? (usual[m] = h / c) : usual[m];
    };
    // (a guess once used is kept as well: the place the reader left the list at was measured with it)
    const tallOf = (p, each) => H[p.i] || H.likely[p.i] || each * count(p);
    const stand = (p, h) => { if (!H[p.i]) H.likely[p.i] = h; p.el.style.height = `${h}px`; };
    const sizes = "ResizeObserver" in window ? new ResizeObserver((es) => es.forEach((x) => {
      const p = byEl.get(x.target), h = x.borderBoxSize && x.borderBoxSize[0] ? x.borderBoxSize[0].blockSize : x.target.offsetHeight;
      if (p && p.on && h > 0) H[p.i] = h;
    })) : null;
    function fill(p) {
      if (p.on) return;
      p.on = true;
      const from = cuts[p.i], a = [];
      for (let i = from; i < from + count(p); i++) a.push(row(i));
      p.el.innerHTML = a.join("");
      p.el.style.height = "";
      wire && wire(p.el);
      sizes && sizes.observe(p.el);
    }
    function clear(p, seen) {
      const h = H[p.i] || seen;
      // (kept as it is: the first pieces, for a tap on the clock; one with a preview left open)
      if (!p.on || p.i < 2 || !h || p.el.querySelector(".gopen, .talk") || p.el.contains(document.activeElement)) return;
      p.on = false;
      sizes && sizes.unobserve(p.el);
      p.el.style.height = `${h}px`;
      p.el.textContent = "";
    }
    const near = new IntersectionObserver((es) => {
      if (!out.isConnected) return stop();
      for (const x of es) {
        const p = byEl.get(x.target);
        if (!x.isIntersecting || p.on) continue;
        const above = x.boundingClientRect.bottom < 0 && !H[p.i] && !ANCHORS;    // a guess, above the screen: what is being read stays where it is
        const was = above ? p.el.getBoundingClientRect().height : 0;
        fill(p);
        if (above) { const d = p.el.getBoundingClientRect().height - was; if (Math.abs(d) > .5) scrollBy(0, d); }
      }
    }, { rootMargin: `${NEAR}px 0px` });
    const far = new IntersectionObserver((es) => {
      if (!out.isConnected) return stop();
      for (const x of es) if (!x.isIntersecting) clear(byEl.get(x.target), x.boundingClientRect.height);
    }, { rootMargin: `${FAR}px 0px` });
    function stop() {
      if (!live) return;
      live = false; near.disconnect(); far.disconnect(); sizes && sizes.disconnect();
      removeEventListener("resize", turned);
    }
    const turned = () => { if (!out.isConnected) stop(); else if (width !== innerWidth) { width = innerWidth; again(); } };
    const read = () => pieces.forEach((p) => { if (p.on) { const h = p.el.getBoundingClientRect().height; if (h) H[p.i] = h; } });
    // Full previews turned on or off, or the phone turned: the empty pieces take their new height
    function again() {
      kept();
      read();
      const each = guess();
      for (const p of pieces) if (!p.on) stand(p, tallOf(p, each));
    }
    kept();
    const box = document.createDocumentFragment();
    for (let i = 0; i < cuts.length; i++) {
      const el = document.createElement("div"), p = { i, el, on: false };
      el.className = "lpiece"; pieces.push(p); byEl.set(el, p); box.appendChild(el);
    }
    const each0 = guess(), room = innerHeight;
    for (const p of pieces) p.el.style.height = `${tallOf(p, each0)}px`;
    out.replaceChildren(box);
    // The ones on the screen (or where it is about to be) at once, before anything is drawn. With a height above that
    // place not known yet, every piece down to it is filled, so the place is exact.
    const start = out.getBoundingClientRect().top + scrollY;
    for (const p of pieces) { if (start + cuts[p.i] * each0 > at + room * 1.6) break; if (!H[p.i] && !H.likely[p.i]) fill(p); }
    read();
    const each = guess();
    let y = start;
    for (const p of pieces) {
      const h = tallOf(p, each);
      if (y < at + room * 1.6 && y + h > at - room * .6) fill(p);
      else if (!p.on) stand(p, h);
      y += h;
    }
    if (stay !== null && Math.abs(scrollY - stay) > 1) scrollTo(0, stay);
    pieces.forEach((p) => { near.observe(p.el); far.observe(p.el); });
    addEventListener("resize", turned);
    // The page is being left: only the pieces on the screen are needed while it fades away
    function rest() {
      stop();
      const off = [];
      for (const p of pieces) if (p.on) { const r = p.el.getBoundingClientRect(); if (r.height) H[p.i] = r.height; if (r.bottom < -80 || r.top > innerHeight + 80) off.push([p, r.height]); }
      for (const [p, h] of off) { p.on = false; p.el.style.height = `${h}px`; p.el.textContent = ""; }
    }
    out.longList = { stop, again, rest };
    return out.longList;
  }
  // A list's order as one number, for `key`.
  const orderOf = (ids) => { let h = 7; for (const x of ids) h = (h * 31 + (typeof x === "number" ? x : [...String(x)].reduce((a, c) => (a * 33 + c.charCodeAt(0)) | 0, 5))) | 0; return h; };
  // Where this page is about to be scrolled to: the place it was left at when it is come back to.
  const placeOf = (returning) => (returning && typeof scrolls !== "undefined" ? scrolls.get(location.hash.replace(/^#/, "").split("?")[0] || "/") || 0 : 0);
  /* Full previews on or off (`change`): the card at the top of the screen stays there. (Safari does not see to that
     itself; the cards above it grew or shrank and the page slid away.) */
  function keepPlace(out, under, change) {
    // (side by side the browser may hold on to the wrong card: the first whole one on the screen is held by hand)
    if (wide()) {
      const at = [...out.querySelectorAll(".lcard")].find((x) => x.getBoundingClientRect().top > under - 4), y = at && at.getBoundingClientRect().top;
      out.style.overflowAnchor = "none";
      change();
      if (at && out.getBoundingClientRect().top < under) { const d = at.getBoundingClientRect().top - y; if (Math.abs(d) > .5) scrollBy(0, d); }
      setTimeout(() => { out.style.overflowAnchor = ""; }, 120);
      return;
    }
    const c = ANCHORS || out.getBoundingClientRect().top >= under ? null : [...out.querySelectorAll(".lcard")].find((x) => x.getBoundingClientRect().bottom > under);
    const was = c && c.getBoundingClientRect().top;
    change();
    if (c) { const d = c.getBoundingClientRect().top - was; if (Math.abs(d) > .5) scrollBy(0, d); }
  }

  // ---- collection pages ------------------------------------------------------
  const DIE = (size) => `<svg viewBox="0 0 20 20" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="1.4" y="1.4" width="17.2" height="17.2" rx="4.6"/><g fill="currentColor" stroke="none"><circle cx="6" cy="6" r="1.7"/><circle cx="14" cy="6" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="6" cy="14" r="1.7"/><circle cx="14" cy="14" r="1.7"/></g></svg>`;
  let sortChoice = "Shuffle";
  // Each list's shuffled order (word ids), kept while the reader dips into a
  // word and comes back — a new shuffle only on opening the list afresh or on
  // tapping Shuffle (as in the app).
  const shuffles = new Map();

  // The word on its card, the family's root picked out in bold on a word family's page.
  function rootHtml(e, root) {
    let w = esc(e.word);
    if (root) {
      const at = e.word.toLowerCase().indexOf(root);
      if (at >= 0) w = `<span class="dim">${esc(e.word.slice(0, at))}<b>${esc(e.word.slice(at, at + root.length))}</b>${esc(e.word.slice(at + root.length))}</span>`;
    }
    return w;
  }
  // Words already opened: every word page opened counts (Learn keeps them as "explored"), and the recent ones.
  const seenKey = (e) => e.word.toLowerCase() + "|" + e.type;
  function seenSet() {
    const s = new Set(Object.keys(store.get("explored", null) || {}));
    for (const r of [...recent(), ...saved()]) { const e = data.byId.get(r.id); if (e) s.add(seenKey(e)); }
    return s;
  }
  // The word types' colours on the pictures to start with (as Search's postcards).
  const TYPEC = [["#7B5BD8", "#B5A6FF"], ["#2E9F6B", "#7BE0A0"], ["#2E7FE0", "#8CCBFF"], ["#C2335A", "#FF8FB1"], ["#B5651D", "#FFD36E"]];

  /* The painted top shared by a collection's page, a section's page and Word families: the scene
     drawn big with a soft painted lower edge, a round glass back button over it, then the label,
     the name and its line. Scrolled, it folds into a slim bar with a little round copy of the scene. */
  function paintedTop(view, { art, label, title, blurb, die = false }) {
    const r = Sky.paint(view, 0, "pwl", { band: false });   // the hour's page colours (the top is the scene's own)
    view.classList.add("pwcol");
    const night = r.dark, { svg, IC } = Library;
    Library.dress(view, r.P);
    const html = `<div class="ctopbar"><div class="cslim" aria-hidden="true"><span class="cmini">${Library.colArt(art, night)}</span><b data-fit="0.55">${esc(title)}</b></div>
        <button class="lbglass cback" data-back aria-label="Back" data-press="0.92">${svg(IC.back, 2.3)}</button>${die ? `<button class="cdie" aria-label="Surprise me" data-press="0.92">${Library.DIE(19)}</button>` : ""}</div>
      <div class="chero" aria-hidden="true" style="background:${Library.skyTop(art, night)}${wide() ? `;--cband:${Library.bandH()}px` : ""}"><div class="chart">${wide() ? "" : Library.colArt(art, night, "xMidYMax slice", true)}</div>
        <svg class="cwave" viewBox="0 0 402 40" preserveAspectRatio="none"><path d="M0 18 C60 34 120 6 196 20 S330 34 402 12 V40 H0Z"/></svg></div>
      <div class="cinfo"><div class="clab">${esc(String(label).toUpperCase())}</div><h1 class="cname" data-fit="0.6">${esc(title)}</h1>${blurb ? `<p class="ctag">${esc(blurb)}</p>` : ""}</div>`;
    return { P: r.P, night, html };
  }
  // Folds the top once the name has gone under the bar (and puts the page's colour under the clock);
  // `also` runs on every scroll frame too.
  function wireTop(view, art, night, also) {
    // (a bigger screen: the scene as wide as the page, at its own size, Library.bandArt; what the page does stands beside its name)
    if (wide()) {
      const c = view.querySelector(".cinfo"), b = view.querySelector(".cbtns, .fsearch"), h = document.createElement("div");
      Library.bandArt(view.querySelector(".chart"), art, night, view._pwP.g);
      h.className = "wchd"; c.before(h); h.append(c); if (b) h.append(b);
    }
    const top = Library.probeTop(), name = view.querySelector(".cname"), pgTop = view.dataset.top, skyTop = Library.skyTop(art, night);
    view.dataset.top = skyTop;   // under the clock: the scene's sky while the painted top shows
    let queued = false;
    const fold = () => {
      queued = false;
      if (!view.isConnected || !name) return;
      // (the slim bar is the safe area + 65 tall; a bigger screen: as soon as the name's small label would slip under the Back button)
      const f = wide() ? (view.querySelector(".clab") || name).getBoundingClientRect().top < top + 70 : name.getBoundingClientRect().bottom < top + 69;
      if (f !== view.classList.contains("cfold")) {
        view.classList.toggle("cfold", f);
        view.dataset.top = f ? pgTop : skyTop;
        if (view === document.querySelector("#app > .view:last-child")) Settings.topColor();
      }
      also && also();
    };
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(fold); } };
    addEventListener("scroll", onScroll, { passive: true });
    const prev = view.cleanup;
    view.cleanup = () => { removeEventListener("scroll", onScroll); prev && prev(); };
    setTimeout(fold, 0); setTimeout(fold, 350);
  }

  /* A collection's page (Collection page 3, the user's pick 13 Dec 2026; mock-up dec13/colpage_3.html):
     the collection's own painted scene fills the top with a soft painted edge, then its label, name
     and line, the big "Surprise me" (a word not opened yet) and "Play these" (a game round with its
     words), "Start with these" (its words with a memory picture, each picture whole), then all its
     words on the My lists cards (speaker, Full previews, Shuffle / A to Z / Z to A) with a small gold
     "Seen" tick on words already opened. Scrolled, the top folds into a slim bar with a little round
     copy of the scene, and the sort row stays pinned under it. Word families share it. */
  async function collection(view, c, { family = null, returning = false }) {
    const list = c.items.map((i) => data.byId.get(i)).filter(Boolean).sort((a, b) => a.norm.localeCompare(b.norm) || a.type.localeCompare(b.type));
    const forms = family ? String(family.forms || family.id).split("|").map((x) => x.trim().toLowerCase()).filter(Boolean) : [];
    const rootIn = (w) => forms.find((f) => w.toLowerCase().includes(f));
    let sort = c.keepOrder ? "AZ" : (returning ? sortChoice : "Shuffle");
    const shufKey = c.id || c.title;
    let shuffled = returning && shuffles.has(shufKey)
      ? shuffles.get(shufKey).map((id) => data.byId.get(id)).filter(Boolean) : null;
    await Painted.load().catch(() => {});
    const art = Library.artFor(c), { svg, IC } = Library, D = Library.DIE;
    const { night, html: topHtml } = paintedTop(view, { art, label: c.group, title: c.title, blurb: c.blurb, die: true });
    const seen = seenSet();
    // Start with these: its words with a memory picture, the ones not opened yet first, in a new mix each day.
    const day = Math.floor(Date.now() / 86400000), mixOf = (e) => ((e.id * 2654435761 + day * 40503) >>> 0) % 1000003;
    const pics = list.filter((e) => Painted.pic(e.word)).sort((a, b) => seen.has(seenKey(a)) - seen.has(seenKey(b)) || mixOf(a) - mixOf(b)).slice(0, 12);
    const sortable = !c.keepOrder && list.length > 1;
    const full = store.get("fullPreviews", false);
    view.insertAdjacentHTML("beforeend", `
      ${topHtml}
      <div class="cbtns"><button class="csurp" data-press="0.96">${D(20)}<span>Surprise me</span></button><button class="cplay" data-press="0.96">${svg(IC.star, 2.2)}<span>Play these</span></button></div>
      ${pics.length ? `<div class="cst"><h2>Start with these</h2><p>Words with a picture to remember them by</p></div>
        <div class="cpics">${pics.map((e, i) => `<a class="cpic" data-press="0.96" href="#/word/${e.id}"><span class="cpim" style="background:${Painted.pic(e.word)[2] || "transparent"}"><img src="data/pics/${Painted.pic(e.word)[0]}.webp" alt="" loading="lazy"></span><b data-fit="0.75" data-grow=".cpic">${esc(e.word)}</b><i style="color:${TYPEC[i % 5][night ? 1 : 0]}">${esc(pos(e.type))}</i></a>`).join("")}</div>` : ""}
      <h2 class="call">All the words</h2>
      <div class="csortw"><div class="lsortrow">${sortable ? `<div class="seg">${[["Shuffle", "Shuffle"], ["AZ", "A to Z"], ["ZA", "Z to A"]].map(([k, t]) => `<button data-s="${k}">${k === "Shuffle" ? `<span class="die">${D(15)}</span>` : ""}${t}</button>`).join("")}</div>` : '<span class="cfill"></span>'}<button class="lfull${full ? " on" : ""}" data-press="0.93" aria-pressed="${full}">${LINES}Full previews</button></div></div>
      <div class="clist srows${full ? " full" : ""}"></div><div style="height:48px"></div>`);
    wireBack(view);
    if (!returning) [".cinfo", ".cbtns", ".cst", ".cpics", ".call", ".csortw"].forEach((s, i) => { const el = view.querySelector(s); if (el) rise(el, 40 + i * 60); });
    // "Surprise me": one of its words, one not opened yet if there is one.
    const surprise = () => {
      const fresh = list.filter((e) => !seen.has(seenKey(e)));
      const pool = fresh.length ? fresh : list;
      if (pool.length) go(`#/word/${pool[Math.floor(Math.random() * pool.length)].id}`);
    };
    view.querySelector(".csurp").onclick = surprise;
    view.querySelector(".cdie").onclick = surprise;
    // "Play these": a round of the game with this collection's words (the game itself when too few of them have clues).
    const ids = list.map((e) => e.id), cplay = view.querySelector(".cplay");
    cplay.onclick = () => (Quiz.playSet ? Quiz.playSet(ids, c.title) : go("#/quiz"));
    // too few of its words in the game (idioms, say): the button opens the game itself, and says so
    if (Quiz.playable) setTimeout(() => cplay.isConnected && Quiz.playable(ids).then((n) => { if (n < 3 && cplay.isConnected) cplay.querySelector("span").textContent = "Play the game"; }).catch(() => {}), 500);
    const out = view.querySelector(".clist"), sortw = view.querySelector(".csortw");
    let first = true;
    function render(animate) {
      const stay = scrollY;
      let rows = sort === "AZ" ? list : sort === "ZA" ? [...list].reverse() : (shuffled ??= (() => {
        const s = [...list].sort(() => Math.random() - 0.5);
        shuffles.set(shufKey, s.map((e) => e.id));
        return s;
      })());
      if (c.keepOrder) rows = c.items.map((i) => data.byId.get(i)).filter(Boolean);
      const lettered = !c.keepOrder && rows.length >= 40 && sort !== "Shuffle";
      const tick = `<span class="cseen">${svg(IC.check, 3)}Seen</span>`;
      const letterOf = (e) => { const ch = e.word.normalize("NFD")[0]; return /\p{L}/u.test(ch) ? ch.toUpperCase() : "#"; };
      const order = rows.map((e) => e.id), colours = Cards.seeds(order);
      const newLetter = lettered ? (i) => !i || letterOf(rows[i - 1]) !== letterOf(rows[i]) : null;
      longList(out, {
        n: rows.length, key: `${shufKey}|${sort}|${orderOf(order)}`, head: newLetter, ...(first ? { at: placeOf(returning) } : { stay }),
        row(i) {
          const e = rows[i];
          const head = lettered && newLetter(i) ? `<div class="lhead">${esc(letterOf(e))}</div>` : "";
          const card = Cards.html(e, colours.get(e.id), rootHtml(e, family ? rootIn(e.word) : null));
          return `${head}<div class="crow2">${seen.has(seenKey(e)) ? card.replace(/(<span class="t">[^<]*<\/span>)/, `$1${tick}`) : card}</div>`;
        },
      });
      first = false;
      view.querySelectorAll(".seg button").forEach((p) => p.classList.toggle("on", p.dataset.s === sort));
      // A fresh list rises in, row by row (70 ms apart, starts capped at 1.2 s).
      if (animate) [...out.querySelectorAll(".lhead, .crow2")].slice(0, 40).forEach((r, i) => rise(r, Math.min((i + 1) * 70, 1200)));
    }
    view.querySelectorAll(".seg button").forEach((p) => p.addEventListener("click", () => {
      const s = p.dataset.s;
      if (s === "Shuffle") {
        // Every Shuffle tap answers: the die rolls a turn (520 ms), the pill bounces.
        const die = p.querySelector(".die");
        tween({ duration: 520, update: (k) => { die.style.transform = `rotate(${360 * k}deg)`; } });
        new Spring(0.88, { damping: 0.4, stiffness: 500, onUpdate: (v) => { p.style.transform = `scale(${v.toFixed(4)})`; } }).to(1);
        shuffled = null;
      } else if (s === sort) return;
      sort = s; sortChoice = s;
      // back to the first word, just under the pinned sort row
      const y = out.getBoundingClientRect().top + scrollY - (top + barsOf(sortw));
      if (scrollY > y) scrollTo(0, y);
      render(true);
    }));
    // Full previews (as on My lists, and remembered with it): the cards in view open or close smoothly.
    view.querySelector(".lfull").onclick = (ev) => {
      const b = ev.currentTarget, on = !b.classList.contains("on");
      if (navigator.vibrate) navigator.vibrate(8);
      const seenG = [...out.querySelectorAll(".lcard .wrow .g")].filter((g) => { const q = g.getBoundingClientRect(); return q.bottom > 0 && q.top < innerHeight; });
      const before = seenG.map((g) => g.offsetHeight);
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
      keepPlace(out, top + barsOf(sortw), () => { out.classList.toggle("full", on); out.longList.again(); });
      store.set("fullPreviews", on);
      seenG.forEach((g, i) => { const h = g.offsetHeight; if (h !== before[i]) g.animate([{ height: before[i] + "px", overflow: "hidden" }, { height: h + "px", overflow: "hidden" }], { duration: 340, easing: "cubic-bezier(.22,1,.36,1)" }); });
    };
    // Scrolled: the top folds into the slim bar; the sort row pins under it (sticky) with a soft edge.
    const top = Library.probeTop();
    wireTop(view, art, night, () => sortw.classList.toggle("pin", sortw.getBoundingClientRect().top <= top + 65.5));
    render(!returning);
  }

  async function collectionPage(view, id, opts) {
    const cols = await collections();
    const i = cols.findIndex((x) => x.id === id);
    if (i < 0) return notFound();
    const c = cols[i];
    return collection(view, c, { seed: colSeed(c.id, i), icon: colIcon(c.id), ...opts });
  }

  // A section's page (CollectionGroupScreen): its collections as cards.
  async function sectionPage(view, group) {
    const cols = (await collections()).filter((c) => c.group === group);
    const [blurb] = SECTION[group] || [""];
    const rows = [];
    /* On a bigger screen the cards fill their rows evenly, so no card is left alone in a corner: seven stand as four and
       three. Each card carries how much of a row (60 parts) it takes with 3, 4 and 5 to a row (wide-lists.css picks). */
    if (wide()) {
      const spans = [3, 4, 5].map((k) => { const n = cols.length, r = Math.ceil(n / k), out = []; for (let i = 0; i < r; i++) { const m = Math.floor(n / r) + (i < n % r ? 1 : 0); for (let j = 0; j < m; j++) out.push(60 / m); } return out; });
      cols.forEach((c, i) => rows.push(collectionCard(c, i).replace("<a ", "<a data-r ").replace('style="', `style="--s3:${spans[0][i]};--s4:${spans[1][i]};--s5:${spans[2][i]};`)));
    }
    else for (let i = 0; i < cols.length; i += 2) {
      const pair = cols.slice(i, i + 2);
      rows.push(`<div class="crow" data-r>${pair.map((c, j) => collectionCard(c, i + j)).join("")}${pair.length === 1 ? "<span></span>" : ""}</div>`);
    }
    // painted like the collection pages (13 Dec 2026): the section's own scene on top, then its collections
    const art = Library.artFor({ id: "", group });
    const { night, html } = paintedTop(view, { art, label: "Word collections", title: group, blurb });
    view.insertAdjacentHTML("beforeend", `${html}<div class="cgrid csec${wide() && cols.length < 9 ? " few" : ""}">${rows.join("")}</div><div style="height:40px"></div>`);
    wireBack(view);
    view.querySelectorAll("[data-r]").forEach((el) => tracker.add(el));
    wireTop(view, art, night);
  }

  // ---- word families (Families.kt) ------------------------------------------
  const famSeed = (fams, id) => ((Math.max(0, fams.findIndex((f) => f.id === id)) * 3) % 10);
  let famQuery = "";
  async function familiesPage(view) {
    const { families } = await extras();
    const { night, html } = paintedTop(view, { art: "families", label: "Word collections", title: "Word families", blurb: "One root unlocks a family of words" });
    view.insertAdjacentHTML("beforeend", `${html}
      <div class="fsearch"><span class="ico">${SEARCH}</span><input id="fq" placeholder="Search a root" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="${esc(famQuery)}"><button class="fclr" aria-label="Clear search">${CLOSE}</button></div>
      <div class="famlist"></div><div style="height:32px"></div>`);
    wireBack(view);
    wireTop(view, "families", night);
    const input = view.querySelector("#fq"), list = view.querySelector(".famlist"), clr = view.querySelector(".fclr");
    function render(first) {
      const q = famQuery.trim().toLowerCase().replace(/^-/, "");
      const shown = q ? families.filter((f) => String(f.forms || f.id).split("|").some((x) => x.trim().toLowerCase().includes(q))) : families;
      clr.style.visibility = famQuery ? "visible" : "hidden";
      let html = q ? "" : `<div class="pintro" data-r style="padding-top:8px">Learn one Greek or Latin root and you can work out a whole family of words. Pick a root to meet its family.</div>`;
      if (q && !shown.length) html += `<div class="pintro" style="padding-top:18px">No root matches “${esc(famQuery.trim())}”. Try the start of a root, like spect, phil or chron.</div>`;
      const themes = [...new Set(shown.map((f) => f.theme))];
      for (const t of themes) {
        html += `<div class="glabel" data-r style="padding:18px 22px 9px">${esc(t)}</div>`;
        const fs = shown.filter((f) => f.theme === t);
        const famCard = (f) => `<a class="famcard" data-press href="#/family/${f.id}" style="background:${gradient(famSeed(families, f.id))}">
            <b>${esc(f.root)}</b><i>${esc(f.meaning)}</i><span class="sp"></span><small>${esc(String(f.examples || "").split("|").map((x) => x.trim().toLowerCase()).filter(Boolean).join(" · "))}</small></a>`;
        if (wide()) { html += `<div class="wfam">${fs.map((f) => famCard(f).replace("<a ", "<a data-r ")).join("")}</div>`; continue; }
        for (let i = 0; i < fs.length; i += 2) {
          html += `<div class="crow" data-r style="padding:0 20px">${fs.slice(i, i + 2).map(famCard).join("")}${fs.length - i === 1 ? "<span></span>" : ""}</div>`;
        }
      }
      list.innerHTML = html;
      if (first) list.querySelectorAll("[data-r]").forEach((el) => tracker.add(el));
    }
    input.addEventListener("input", () => { famQuery = input.value; render(false); });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); });
    clr.onclick = () => { famQuery = ""; input.value = ""; render(false); };
    render(true);
  }
  async function familyPage(view, id, opts) {
    const { families } = await extras();
    const f = families.find((x) => x.id === id);
    if (!f) return notFound();
    return collection(view, { id: "fam_" + f.id, title: f.root, blurb: f.blurb || f.meaning, group: `Word family · ${f.origin}`, keepOrder: false, items: f.items },
      { seed: famSeed(families, f.id), icon: "ic_col_root", family: f, ...opts });
  }

  // Escape puts away what stands over the page, topmost first (a computer's keyboard, 24 Dec 2026).
  function onEscape(o, close) {
    if (!wide()) return;
    const f = (e) => {
      if (!o.isConnected) return removeEventListener("keydown", f, true);
      if (e.key !== "Escape" || [...document.querySelectorAll(".pover, .sheetover, .dmenu")].pop() !== o) return;
      e.preventDefault(); e.stopPropagation(); removeEventListener("keydown", f, true); close();
    };
    addEventListener("keydown", f, true);
  }
  // ---- prompts (ExitPrompt.kt ConfirmPrompt, WordLists.kt name card) ---------
  // A card that springs up (0.72, 320) over the dimmed, softly blurred page.
  function prompt({ icon: ic, mark = false, title, message, field = null, initial = "", stay, goLabel, danger = false, onGo }) {
    const o = document.createElement("div");
    o.className = "pover";
    o.innerHTML = `<div class="pcard" role="dialog" aria-label="${esc(title)}">
      ${mark ? `<span class="pmark"><span class="pmd">${LOGO}</span></span>` : ic ? `<span class="pdisc">${ic}</span>` : ""}<div class="pt">${esc(title)}</div><div class="pm">${msgLines(message)}</div>
      ${field ? `<input class="pfield" maxlength="${LIST_NAME_MAX + 5}" placeholder="e.g. Words for my essay" value="${esc(initial)}" autocapitalize="sentences" enterkeyhint="done"><div class="perr"></div>` : ""}
      <div class="pbtns"><button class="pbtn" data-press="0.94" data-a="stay">${esc(stay)}</button><button class="pbtn on ${danger ? "danger" : ""}" data-press="0.94" data-a="go">${esc(goLabel)}</button></div></div>`;
    Settings.skin(o);   // the hour's colours (painted world, 13 Dec 2026)
    document.body.appendChild(o);
    const card = o.querySelector(".pcard");
    const prog = new Spring(0, { damping: 0.72, stiffness: 320, onUpdate: (t) => {
      o.style.setProperty("--dim", (0.45 * Math.min(1, Math.max(0, t))).toFixed(3));
      card.style.opacity = Math.min(1, Math.max(0, t));
      card.style.transform = `translateY(${((1 - t) * 28).toFixed(1)}px) scale(${(0.86 + 0.14 * t).toFixed(4)})`;
    } });
    prog.snap(0); prog.to(1);
    const input = o.querySelector(".pfield"), err = o.querySelector(".perr");
    let tried = false;
    const close = () => { tween({ duration: 180, update: (k) => prog.onUpdate(1 - k), done: () => o.remove() }); };
    onEscape(o, close);
    const check = () => {
      if (!input) return true;
      const p = field(input.value);
      const show = (tried || input.value.trim()) ? p : null;
      err.textContent = show || ""; err.classList.toggle("on", !!show);
      return !p;
    };
    const submit = () => { tried = true; if (check()) { close(); onGo(input ? input.value : null); } };
    o.addEventListener("click", (e) => { if (e.target === o) close(); });
    o.querySelector('[data-a="stay"]').onclick = close;
    o.querySelector('[data-a="go"]').onclick = submit;
    if (input) {
      input.addEventListener("input", check);
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
      setTimeout(() => input.focus(), 60);
    }
  }
  const askNewList = (withId, after) => prompt({ icon: ADD, title: "New list", message: "Name it after a topic, a book, an exam, or anything you like.",
    field: (n) => nameProblem(n), stay: "Cancel", goLabel: "Create", onGo: (n) => { const id = L.create(n, withId); after && after(id); } });

  // ---- My lists (WordListScreens.kt SavedScreen) ----------------------------
  let listId = SAVED;
  let newestFirst = null;   // read on first use (store is defined by app.js)
  let lastRemoved = null;   // {row, source, index, stamp}

  function rowsOf(id) {
    if (newestFirst === null) newestFirst = store.get("savedNewestFirst", true);
    const src = id === SAVED ? saved() : (L.items()[id] || []);
    const rows = src.map((r) => ({ ...r, e: data.byId.get(r.id) })).filter((r) => r.e);
    return newestFirst ? rows.sort((a, b) => b.ts - a.ts) : rows.sort((a, b) => a.e.word.toLowerCase().localeCompare(b.e.word.toLowerCase()));
  }
  function removeRow(source, id) {
    if (source === SAVED) {
      const all = saved(); const index = all.findIndex((r) => r.id === id);
      lastRemoved = { row: all[index], source, index, stamp: Date.now() };
      store.set("saved", all.filter((r) => r.id !== id));
    } else if (source === "recent") {
      const all = recent(); const index = all.findIndex((r) => r.id === id);
      lastRemoved = { row: all[index], source, index, stamp: Date.now() };
      store.set("recent", all.filter((r) => r.id !== id));
    } else {
      const it = L.items(); const all = it[source] || []; const index = all.findIndex((r) => r.id === id);
      lastRemoved = { row: all[index], source, index, stamp: Date.now() };
      it[source] = all.filter((r) => r.id !== id); L.save(null, it);
    }
  }
  function undo() {
    const r = lastRemoved; if (!r) return;
    lastRemoved = null;
    const put = (arr) => { arr.splice(Math.min(r.index, arr.length), 0, r.row); return arr; };
    if (r.source === SAVED) store.set("saved", put(saved()));
    else if (r.source === "recent") store.set("recent", put(recent()));
    else { const it = L.items(); it[r.source] = put(it[r.source] || []); L.save(null, it); }
  }

  // Swipe a row left to show a round red Remove button (as in iPhone's Messages,
  // same as the app's SwipeRevealRow). The swipe itself never removes: only a tap
  // on the button does (Undo for 4.5 s). One row open at a time; a tap anywhere
  // or a scroll closes it.
  const REVEAL = 84;
  let openRow = null, swallowClick = false;
  const closeOpen = () => { if (openRow) { const r = openRow; openRow = null; r.close(); } };
  window.addEventListener("scroll", closeOpen, { passive: true, capture: true });
  window.addEventListener("hashchange", () => { openRow = null; });
  function swipeable(rowEl, onRemove) {
    const fg = rowEl.querySelector(".sfg"), btn = rowEl.querySelector(".sbtn");
    let x0 = 0, y0 = 0, base = 0, dx = 0, dragging = false, decided = false, moved = false, lastX = 0, lastT = 0, vel = 0, busy = false;
    const set = (x) => {
      dx = x; fg.style.transform = x ? `translateX(${x}px)` : "";
      const p = Math.min(1, -x / REVEAL);
      btn.style.opacity = p; btn.style.transform = `scale(${0.6 + 0.4 * p})`;
    };
    const settle = (to, done) => { const from = dx; tween({ duration: 220, easing: ease.fastOutSlowIn, update: (k) => set(from + (to - from) * k), done }); };
    const me = { close: () => settle(0) };
    fg.addEventListener("pointerdown", (e) => {
      if (busy) return;
      swallowClick = !!openRow;            // the tap that closes an open row does nothing else
      if (openRow && openRow !== me) closeOpen();
      x0 = lastX = e.clientX; y0 = e.clientY; lastT = e.timeStamp; base = dx; vel = 0;
      dragging = true; decided = false; moved = false;
    });
    fg.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const mx = e.clientX - x0, my = e.clientY - y0;
      if (!decided) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        decided = true;
        if (Math.abs(my) > Math.abs(mx) || (mx > 0 && base === 0)) { dragging = false; return; }
        moved = true; fg.setPointerCapture(e.pointerId);
      }
      const dt = e.timeStamp - lastT;
      if (dt > 0) vel = (e.clientX - lastX) / dt;
      lastX = e.clientX; lastT = e.timeStamp;
      set(Math.max(-REVEAL * 1.3, Math.min(0, base + mx)));
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      if (!moved) return;
      const open = vel < -0.6 || (vel <= 0.6 && dx < -REVEAL / 2);
      settle(open ? -REVEAL : 0);
      if (open) openRow = me; else if (openRow === me) openRow = null;
    };
    fg.addEventListener("pointerup", end); fg.addEventListener("pointercancel", end);
    fg.addEventListener("click", (e) => {
      if (moved || swallowClick || openRow) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (!moved) closeOpen();
        moved = false; swallowClick = false;
      }
    }, true);
    const x = rowEl.querySelector(".wrm");
    if (x) x.onclick = (e) => { e.preventDefault(); if (busy) return; busy = true; openRow = null; takeOut(rowEl, onRemove); };
    btn.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      if (busy || openRow !== me) return;
      busy = true; openRow = null;
      if (wide()) return takeOut(rowEl, onRemove);
      settle(-rowEl.offsetWidth, () => {
        const h = rowEl.offsetHeight;
        tween({ duration: 220, easing: ease.fastOutSlowIn, update: (k) => { rowEl.style.height = `${h * (1 - k)}px`; }, done: onRemove });
      });
    });
  }
  const colours = new Map();      // the words' card colours, kept while the app is open
  // (with a mouse there is nothing to swipe: a round button beside the speaker shows as the mouse comes over the card)
  const swipeRow = (e) => `<div class="srow" data-id="${e.id}"><div class="sbg"><button class="sbtn" aria-label="Remove ${esc(e.word)}">${ICONS.ic_trash}</button></div>
    <div class="sfg">${Cards.html(e, colours.get(e.id))}</div>${wide() && mouse() ? `<button class="wrm" title="Remove from this list" aria-label="Remove ${esc(e.word)} from this list">${ICONS.ic_trash}</button>` : ""}</div>`;
  const removeHint = () => (wide() && mouse() ? "Point at a word to remove it" : "Swipe a word to the left to remove it");
  /* A card taken out of a grid (a bigger screen): it fades where it stands, then the cards after it glide into their
     new places. `redraw` takes the word out and draws the list again. */
  function takeOut(rowEl, redraw) {
    const box = rowEl.closest(".view"), at = new Map(), seen = (q) => q.bottom > -200 && q.top < innerHeight + 200;
    rowEl.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.94 }], { duration: 170, easing: "ease-in", fill: "forwards" }).onfinish = () => {
      box.querySelectorAll(".srow").forEach((r) => { const q = r.getBoundingClientRect(); if (r !== rowEl && seen(q)) at.set(r.dataset.id, q); });
      redraw();
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      box.querySelectorAll(".srow").forEach((r) => {
        const q = r.getBoundingClientRect(), was = at.get(r.dataset.id);
        if (!seen(q)) return;
        if (!was) r.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
        else if (Math.abs(was.left - q.left) + Math.abs(was.top - q.top) > 1) r.animate([{ translate: `${was.left - q.left}px ${was.top - q.top}px` }, { translate: "0 0" }], { duration: 380, easing: "cubic-bezier(.22,1,.36,1)" });
      });
    };
  }

  // The Undo pill: slides up from the bottom; a bar counts down 4.5 s.
  function undoPill(host, word, onUndo) {
    host.querySelector(".undo")?.remove();
    const u = document.createElement("div");
    u.className = "undo";
    u.innerHTML = `<span>“${esc(word)}” removed</span><button>Undo</button><i class="cd"></i>`;
    host.appendChild(u);
    u.animate([{ transform: "translate(-50%, 100%)", opacity: 0 }, { transform: "translate(-50%, 0)", opacity: 1 }], { duration: 300, easing: "cubic-bezier(.4,0,.2,1)" });
    const bar = u.querySelector(".cd");
    const t = tween({ duration: 4500, update: (k) => { bar.style.transform = `scaleX(${1 - k})`; }, done: () => leave() });
    function leave() { const a = u.animate([{ transform: "translate(-50%, 0)", opacity: 1 }, { transform: "translate(-50%, 100%)", opacity: 0 }], { duration: 250, easing: "cubic-bezier(.4,0,.2,1)" }); a.onfinish = () => u.remove(); }
    u.querySelector("button").onclick = () => { t.cancel(); u.remove(); onUndo(); };
  }

  // My lists and Recent on a bigger screen: a calmer height for their sky, so the words start in the first screen.
  // (called before the painting, for the band, and after it, for the title's place)
  function wideSky(view) {
    if (!wide()) return;
    view._wide = {}; view.style.setProperty("--hill", Wide.hill + "px");
    // (coming back near the end of a short list: the title takes its place only after the scroll is put back, app.js, so the page is long enough at once)
    const y = placeOf(Motion.back);
    if (y) { view.style.minHeight = `${y + innerHeight}px`; setTimeout(() => { view.style.minHeight = ""; }, 700); }
  }
  const LINES = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 10h16M4 14h16M4 18h10"/></svg>`;
  function listsPage(view, tab) {
    if (tab === "recent") return recentPage(view);
    if (tab === "wishlist") listId = WISH;
    else if (tab === "notes") listId = NOTES;
    else if (tab && /^\d+$/.test(tab)) listId = Number(tab);
    else if (tab === "saved") listId = SAVED;
    const own = L.lists().find((l) => l.id === listId);
    view.innerHTML = `<div class="lglow"></div>${subBar("My lists", `<span class="lmenu-slot">${own ? `<button class="icon-btn" id="lmenu" aria-label="List options">${MORE}</button>` : ""}</span>`)}
      <p class="lsub">Words you saved and lists you made</p><div class="lchips"></div><div class="lpage"></div>`;
    // painted world: the colour cards under the sky — a big sky, the title and a friendly line just under the hill (user's Design A, 12 Dec 2026)
    if (typeof Sky !== "undefined") {
      wideSky(view); Sky.paint(view, 47, "pwl"); wideSky(view);   // the hill 236 px down (330 - 47 - 47); it was 196 (hill 87)
      const P = view._pwP;
      if (P) view.style.setProperty("--lsub", P.dark ? "#CFC8EA" : Sky.mixc(P.fg, P.g, 0.32));
    }
    wireBack(view); view._pin = null;
    const chips = view.querySelector(".lchips"), page = view.querySelector(".lpage");
    const order = () => [SAVED, NOTES, ...(wishlist().length ? [WISH] : []), ...L.lists().map((l) => l.id)];
    function chip(id, label, count, icon) {
      const col = listColor(id), sel = id === listId;
      return `<button class="lchip ${sel ? "on" : ""}" data-l="${id}" data-press="0.93" style="--c:${col};--on:${onFill(col)}">
        ${icon ? `<span class="ci">${icon}</span>` : `<i class="dot"></i>`}<span class="ln">${esc(label)}</span><span class="lc">${count}</span></button>`;
    }
    function drawChips() {
      chips.innerHTML = chip(SAVED, "Saved words", saved().length, ICONS.ic_bookmark_outline) +
        chip(NOTES, "My notes", noteCount(), '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>') +
        (wishlist().length ? chip(WISH, "Wishlist", wishlist().length) : "") +
        L.lists().map((l) => chip(l.id, l.name, L.count(l.id))).join("") +
        `<button class="lnew" data-press="0.93"><span class="ci">${ADD}</span>New list</button>`;
      chips.querySelectorAll(".lchip").forEach((b) => (b.onclick = () => select(Number(b.dataset.l))));
      chips.querySelector(".lnew").onclick = () => askNewList(null, (id) => { listId = id; listsPage(view, String(id)); });
      const on = chips.querySelector(".lchip.on");
      if (on) on.scrollIntoView({ inline: "center", block: "nearest" });
    }
    let firstPlace = placeOf(Motion.back);      // (coming back to it: the cards where the reader left off are there at once)
    /* On a laptop the sort row stands at the end of the lists' own row while there is room for both. With more lists it
       goes back under them, and they stand in as many rows as they need (a mouse cannot swipe along a row). */
    function oneRow() {
      if (!wide()) return;
      const so = Wide.desk && page.querySelector(".lsortrow:first-child"), sum = (el, gap) => [...el.children].reduce((s, x) => s + x.offsetWidth + gap, -gap);
      const w = so ? sum(so, 12) + 16 : 0, room = view.clientWidth - 2 * parseFloat(getComputedStyle(chips).paddingLeft) - w;
      view.style.setProperty("--sow", `${w}px`); view.classList.toggle("onerow", !!so && sum(chips, 10) <= room);
    }
    function drawPage() {
      if (newestFirst === null) newestFirst = store.get("savedNewestFirst", true);
      if (listId === WISH) { drawWish(); return oneRow(); }
      if (listId === NOTES) { Notes.drawList(page); return oneRow(); }
      const rows = rowsOf(listId), stay = scrollY;
      const name = listId === SAVED ? "Saved words" : (own ? own.name : "");
      if (!rows.length) {
        page.innerHTML = Search_empty(listId === SAVED ? "No saved words yet" : `Nothing in “${name}” yet`,
          listId === SAVED ? "Tap the bookmark on any word to keep it here for later." : `Open any word, tap its bookmark and pick “${name}” to add it here.`);
        return oneRow();
      }
      Cards.seeds(rows.map((r) => r.e.id), colours);
      const full = store.get("fullPreviews", false);
      page.innerHTML = `<div class="lsortrow"><div class="seg"><button data-n="1" class="${newestFirst ? "on" : ""}">${newestFirst ? `<span class="ck">${CHECK}</span>` : ""}Newest</button><button data-n="0" class="${newestFirst ? "" : "on"}">${newestFirst ? "" : `<span class="ck">${CHECK}</span>`}Alphabetical</button></div><button class="lfull${full ? " on" : ""}" data-press="0.93" aria-pressed="${full}">${LINES}Full previews</button></div>
        <div class="srows${full ? " full" : ""}"></div><div class="shint">${removeHint()}</div><div style="height:96px"></div>`;
      oneRow();
      page.querySelectorAll(".seg button").forEach((b) => (b.onclick = () => { newestFirst = b.dataset.n === "1"; store.set("savedNewestFirst", newestFirst); drawPage(); }));
      // Full previews (user's pick, 12 Dec 2026): every card shows its whole preview, to read straight through
      // a list; tapped again, the short cards. Remembered. The cards in view open (or close) smoothly.
      page.querySelector(".lfull").onclick = (ev) => {
        const b = ev.currentTarget, srows = page.querySelector(".srows"), on = !b.classList.contains("on");
        if (navigator.vibrate) navigator.vibrate(8);
        const seen = [...srows.querySelectorAll(".lcard .wrow .g")].filter((g) => { const r = g.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
        const before = seen.map((g) => g.offsetHeight);
        b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
        keepPlace(srows, page.querySelector(".lsortrow").getBoundingClientRect().bottom, () => { srows.classList.toggle("full", on); srows.longList.again(); });
        store.set("fullPreviews", on);
        seen.forEach((g, i) => {
          const h = g.offsetHeight;
          if (h !== before[i]) g.animate([{ height: before[i] + "px", overflow: "hidden" }, { height: h + "px", overflow: "hidden" }], { duration: 340, easing: "cubic-bezier(.22,1,.36,1)" });
        });
      };
      const order = rows.map((r) => r.e.id), src = listId;
      longList(page.querySelector(".srows"), {
        n: rows.length, row: (i) => swipeRow(rows[i].e), key: `list${src}|${orderOf(order)}`, ...(firstPlace === null ? { stay } : { at: firstPlace }),
        wire: (piece) => piece.querySelectorAll(".srow").forEach((r) => swipeable(r, () => {
          const e = data.byId.get(Number(r.dataset.id));
          removeRow(src, e.id);
          drawChips(); drawPage();
          undoPill(view, e.word, () => { undo(); drawChips(); drawPage(); });
        })),
      });
      firstPlace = null;
      if (wide() && view._pin) view._pin();     // (drawn again part-way down: the new sort row is pinned as the old one was)
    }
    function drawWish() {
      const w = wishlist();
      page.innerHTML = `<div class="wishtop"><span>Words you'd like Wordly to have.</span><button class="copyall">Copy all</button></div>
        ${w.map((r) => `<div class="wishrow"><span class="ww">${esc(r.word)}</span><span class="wd">${new Date(r.ts).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
          <button class="wx" data-w="${esc(r.word)}" aria-label="Remove ${esc(r.word)}">✕</button></div>`).join("")}<div style="height:96px"></div>`;
      page.querySelector(".copyall").onclick = (e) => { navigator.clipboard?.writeText(w.map((r) => r.word).join("\n")); e.target.textContent = `Copied ${w.length} words`; };
      page.querySelectorAll(".wx").forEach((b) => (b.onclick = () => { toggleWish(b.dataset.w); if (!wishlist().length) listId = SAVED; drawChips(); drawPage(); }));
    }
    // Switching lists slides the words across (320 ms, a fifth of the width),
    // in the direction of the chip that was picked.
    function select(id) {
      if (id === listId) return;
      const ord = order(); const forward = ord.indexOf(id) >= ord.indexOf(listId);
      listId = id;
      history.replaceState(history.state, "", `#/lists/${id === WISH ? "wishlist" : id === NOTES ? "notes" : id === SAVED ? "saved" : id}`);
      const w = page.offsetWidth / 5 * (forward ? 1 : -1);
      const old = page.cloneNode(true);
      old.className = "lpage lold";
      page.parentNode.insertBefore(old, page);
      old.style.top = `${page.offsetTop}px`;
      old.animate([{ transform: "translateX(0)", opacity: 1 }, { transform: `translateX(${-w}px)`, opacity: 0 }], { duration: 320, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = () => old.remove();
      old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" });
      drawChips(); drawPage();
      const menu = view.querySelector(".lmenu-slot");
      const ownNow = L.lists().find((l) => l.id === listId);
      menu.innerHTML = ownNow ? `<button class="icon-btn" id="lmenu" aria-label="List options">${MORE}</button>` : "";
      wireMenu();
      page.animate([{ transform: `translateX(${w}px)`, opacity: 0 }, { transform: "translateX(0)", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.4,0,.2,1)" });
      // The chosen chip pops (spring 0.5, 500 from 0.96).
      const c = chips.querySelector(".lchip.on");
      new Spring(0.96, { damping: 0.5, stiffness: 500, onUpdate: (v) => { c.style.transform = `scale(${v.toFixed(4)})`; } }).to(1);
    }
    function wireMenu() {
      const btn = view.querySelector("#lmenu");
      if (!btn) return;
      btn.onclick = () => {
        const l = L.lists().find((x) => x.id === listId);
        const m = document.createElement("div");
        m.className = "dmenu";
        m.innerHTML = `<button data-a="rename"><span class="mi">${EDIT}</span>Rename “${esc(l.name)}”</button><button data-a="delete" class="del"><span class="mi">${ICONS.ic_trash}</span>Delete list</button>`;
        Settings.skin(m);
        document.body.appendChild(m);
        if (wide()) { const q = btn.getBoundingClientRect(); m.style.top = `${q.bottom + 6}px`; m.style.right = `${Math.max(12, document.documentElement.clientWidth - q.right)}px`; onEscape(m, () => m.remove()); }
        m.animate([{ opacity: 0, transform: "scale(.9)" }, { opacity: 1, transform: "scale(1)" }], { duration: 160, easing: "cubic-bezier(.4,0,.2,1)" });
        const off = (e) => { if (!m.contains(e.target)) { m.remove(); removeEventListener("pointerdown", off, true); } };
        setTimeout(() => addEventListener("pointerdown", off, true), 0);
        m.querySelector('[data-a="rename"]').onclick = () => { m.remove(); prompt({ icon: EDIT, title: "Rename list", message: "Give this list a new name.", field: (n) => (n.trim() === l.name ? null : nameProblem(n, l.id)), initial: l.name, stay: "Cancel", goLabel: "Save", onGo: (n) => { L.rename(l.id, n); drawChips(); } }); };
        m.querySelector('[data-a="delete"]').onclick = () => { m.remove(); prompt({ title: `Delete “${l.name}”?`, message: "Only the list will be removed.\nIts words stay in the dictionary and in your other lists.", stay: "Keep", goLabel: "Delete", danger: true, onGo: () => { L.remove(l.id); listId = SAVED; listsPage(view, "saved"); } }); };
      };
    }
    drawChips(); drawPage(); wireMenu();
    // The ribbon stays put (the user, 13 Dec 2026): scrolled, the title folds into the slim bar as
    // before, and the lists row and the sort and Full previews row pin right under it (sticky, so
    // nothing jumps), on the page's own colour with a soft edge once words scroll beneath them.
    let queued = false;
    const pin = () => {
      queued = false;
      const sb = view.querySelector(".subbar");
      if (!sb || !view.isConnected) return;
      const lim = sb.getBoundingClientRect().bottom;
      view.style.setProperty("--lsbh", `${Math.round(lim)}px`);
      view.style.setProperty("--lchh", `${chips.offsetHeight}px`);
      const c = chips.getBoundingClientRect().top <= lim + 0.5;
      const so = page.querySelector(".lsortrow");
      // (on a laptop the sort row stands in the lists' own row, wide-lists.css: it is pinned when they are)
      const row1 = wide() && !!so && so.getBoundingClientRect().top < chips.getBoundingClientRect().bottom - 20;
      const s = row1 || (wide() && !c) ? c : !!so && so.getBoundingClientRect().top <= chips.getBoundingClientRect().bottom + 0.5;
      // (at rest the sort row already sits right under the chips, so "pinned" alone is not enough for
      // the soft edge: it shows only once the words below have actually slid under the row; 14 Dec 2026)
      const nx = so && so.nextElementSibling, under = !!nx && nx.getBoundingClientRect().top < so.getBoundingClientRect().bottom - 0.5;
      const cunder = chips.nextElementSibling && page.firstElementChild ? page.getBoundingClientRect().top < chips.getBoundingClientRect().bottom - 0.5 : false;
      chips.classList.toggle("pin", c); chips.classList.toggle("edge", c && !s && cunder);
      if (so) { so.classList.toggle("pin", s); so.classList.toggle("edge", s && under); }
    };
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(pin); } };
    view._pinOff && view._pinOff();        // (the page redraws itself after a new list or a delete)
    view._pin = pin;
    addEventListener("scroll", onScroll, { passive: true });
    const onSize = () => { oneRow(); onScroll(); };
    if (wide()) addEventListener("resize", onSize);
    view._pinOff = () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onSize); };
    if (!view._pinChained) { const prevClean = view.cleanup; view.cleanup = () => { view._pinOff && view._pinOff(); prevClean && prevClean(); }; view._pinChained = true; }
    setTimeout(pin, 0); setTimeout(pin, 350);
  }
  // The friendly empty screen with the bookmark.
  function Search_empty(title, message) {
    return `<div class="empty2" style="padding-top:48px"><span class="disc"><span class="float">${ICONS.ic_bookmark_outline}</span></span>
      <div class="t">${esc(title)}</div><div class="m">${msgLines(message)}</div><a class="eact" data-press="0.94" href="#/word/${wordOfTheDay().entry.id}?c=${wordOfTheDay().seed}&w=1">Explore today's word</a></div>`;
  }

  // ---- Recent (grouped Today / Yesterday / Earlier) --------------------------
  function recentPage(view) {
    const rows = recent().map((r) => ({ ...r, e: data.byId.get(r.id) })).filter((r) => r.e);
    view.innerHTML = `<div class="lglow"></div>${subBar("Recent")}<div class="lpage"></div>`;
    // painted like My lists (the hour's sky, the big title just under the hill; 14 Dec 2026), as on Android
    if (typeof Sky !== "undefined") { wideSky(view); Sky.paint(view, 47, "pwl"); wideSky(view); }
    wireBack(view);
    const page = view.querySelector(".lpage");
    if (!rows.length) {
      page.innerHTML = Search_empty("No recent words yet", "Words you look up will appear here, so you can find them again.").replace("padding-top:48px", "padding-top:72px");
      return;
    }
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const label = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); const n = Math.round((today - d) / 86400000); return n === 0 ? "Today" : n === 1 ? "Yesterday" : "Earlier"; };
    let html = "", last = null;
    Cards.seeds(rows.map((r) => r.e.id), colours);
    for (const r of rows) { const l = label(r.ts); if (l !== last) { html += `<div class="dlabel">${l}</div>`; last = l; } html += swipeRow(r.e); }
    page.innerHTML = `<div class="srows${wide() ? " wflat" : ""}">${html}</div><div class="shint">${removeHint()}</div><div style="height:96px"></div>`;
    page.querySelectorAll(".srow").forEach((r) => swipeable(r, () => {
      const e = data.byId.get(Number(r.dataset.id));
      const y = scrollY;
      removeRow("recent", e.id);
      recentPage(view);
      if (wide()) scrollTo(0, y);
      undoPill(view, e.word, () => { undo(); recentPage(view); });
    }));
  }

  // ---- the word's "My lists" sheet (WordLists.kt SaveToListSheet) ------------
  function saveSheet(entry, onChange) {
    const o = document.createElement("div");
    o.className = "sheetover";
    const rowsHtml = () => {
      const lists = L.lists();
      const row = (id, name, count, checked, iconHtml) => { const col = listColor(id);
        return `<button class="shrow" data-l="${id}"><span class="lb" style="background:${col}2e;color:${col}">${iconHtml || esc(name.trim().slice(0, 1).toUpperCase())}</span>
          <span class="nm"><b>${esc(name)}</b><small>${wordCount(count)}</small></span>
          <span class="ckd" style="--c:${col};--on:${onFill(col)}" data-on="${checked ? 1 : 0}"><i class="fillc"></i><span class="tick">${CHECK}</span></span></button>`; };
      return row(SAVED, "Saved words", saved().length, isSaved(entry.id), ICONS.ic_bookmark_outline) +
        lists.map((l) => row(l.id, l.name, L.count(l.id), L.in(l.id, entry.id))).join("") +
        `<div class="newwrap"><button class="shnew"><span class="nb">${ADD}</span>New list</button></div>`;
    };
    o.innerHTML = `<div class="sheet"><i class="grab"></i><div class="sht">My lists</div><div class="shlist">${rowsHtml()}</div>
      <div class="shbtns"><button class="pbtn" data-press="0.94" data-a="see">See lists</button><button class="pbtn on" data-press="0.94" data-a="done">Done</button></div></div>`;
    Settings.skin(o);
    document.body.appendChild(o);
    const sheet = o.querySelector(".sheet");
    // (the scrim's 32% stays on the overlay itself, so the swipe down can thin it)
    const fadeIn = o.animate([{ background: "rgba(0,0,0,0)" }, { background: "rgba(0,0,0,.32)" }], { duration: 250 });
    const dim = (k) => { if (fadeIn.playState === "running") fadeIn.cancel(); o.style.background = `rgba(0,0,0,${(0.32 * k).toFixed(3)})`; };
    o.style.background = "rgba(0,0,0,.32)";
    if (wide()) sheet.animate([{ opacity: 0, transform: "translateY(26px) scale(.95)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.22,1,.36,1)" });
    else sheet.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], { duration: 350, easing: "cubic-bezier(.2,0,0,1)" });
    const ticks = (root) => root.querySelectorAll(".ckd").forEach((c) => {
      // The tick: fills with the list's colour, the check springs in (0.45, 520).
      const s = new Spring(Number(c.dataset.on), { damping: 0.45, stiffness: 520, onUpdate: (p) => {
        c.querySelector(".fillc").style.transform = `scale(${Math.min(1, Math.max(0, p)).toFixed(4)})`;
        const t = c.querySelector(".tick"); t.style.transform = `scale(${Math.max(0, p).toFixed(4)})`; t.style.opacity = Math.min(1, Math.max(0, p));
      } });
      s.snap(Number(c.dataset.on));
      c.spring = s;
    });
    function wire() {
      const list = o.querySelector(".shlist");
      ticks(list);
      list.querySelectorAll(".shrow").forEach((b) => (b.onclick = () => {
        if (navigator.vibrate) navigator.vibrate(8);
        const id = Number(b.dataset.l);
        const on = id === SAVED ? toggleSaved(entry.id) : L.toggle(id, entry.id);
        const c = b.querySelector(".ckd");
        c.spring.to(on ? 1 : 0);
        b.querySelector("small").textContent = wordCount(id === SAVED ? saved().length : L.count(id));
        onChange && onChange();
      }));
      list.querySelector(".shnew").onclick = () => {
        const wrap = list.querySelector(".newwrap");
        wrap.innerHTML = `<div class="inl"><input class="pfield" maxlength="${LIST_NAME_MAX + 5}" placeholder="e.g. Words for my essay" autocapitalize="sentences" enterkeyhint="done"><div class="perr"></div>
          <div class="pbtns"><button class="pbtn" data-a="cancel">Cancel</button><button class="pbtn on" data-a="create">Create</button></div></div>`;
        o.querySelector(".shbtns").style.display = "none";
        const input = wrap.querySelector("input"), err = wrap.querySelector(".perr");
        let tried = false;
        const check = () => { const p = nameProblem(input.value); const show = (tried || input.value.trim()) ? p : null; err.textContent = show || ""; err.classList.toggle("on", !!show); return !p; };
        const create = () => { tried = true; if (!check()) return; L.create(input.value, entry.id); list.innerHTML = rowsHtml(); o.querySelector(".shbtns").style.display = ""; wire(); onChange && onChange(); };
        input.addEventListener("input", check);
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") create(); });
        wrap.querySelector('[data-a="cancel"]').onclick = () => { list.innerHTML = rowsHtml(); o.querySelector(".shbtns").style.display = ""; wire(); };
        wrap.querySelector('[data-a="create"]').onclick = create;
        wrap.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
        setTimeout(() => input.focus(), 50);
      };
    }
    wire();
    let closing = false;
    const close = (then) => {
      if (closing) return; closing = true;
      o.style.pointerEvents = "none";
      // (from wherever a swipe down left it)
      const from = getComputedStyle(sheet).transform;
      if (wide()) sheet.animate([{ opacity: 1, transform: from }, { opacity: 0, transform: from === "none" ? "translateY(18px) scale(.97)" : `${from} translateY(60px)` }], { duration: 200, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
      else sheet.animate([{ transform: from === "none" ? "translateY(0)" : from }, { transform: "translateY(100%)" }], { duration: 250, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
      o.animate([{ background: getComputedStyle(o).backgroundColor }, { background: "rgba(0,0,0,0)" }], { duration: 250, fill: "forwards" }).onfinish = () => { o.remove(); then && then(); };
    };
    o.addEventListener("click", (e) => { if (e.target === o) close(); });
    onEscape(o, close);
    // Swipe it down to close it, the same as every sheet (Settings.swipeClose).
    Settings.swipeClose(sheet, close, { dim });
    o.querySelector('[data-a="done"]').onclick = () => close();
    o.querySelector('[data-a="see"]').onclick = () => {
      const target = isSaved(entry.id) ? SAVED : (L.holding(entry.id)[0] ?? SAVED);
      close(() => go(`#/lists/${target === SAVED ? "saved" : target}`));
    };
  }
  const keptAnywhere = (id) => isSaved(id) || L.holding(id).length > 0;

  return { collectionPage, sectionPage, familiesPage, familyPage, listsPage, saveSheet, keptAnywhere, prompt, askNewList, L,
    // for the My notes page (notes.js), dressed as a collection's page
    longList, orderOf, placeOf, keepPlace, wide, barsOf,
    paintedTop, wireTop, rise, LINES, SEARCH, CLOSE, wireBack };
})();
