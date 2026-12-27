/* Wordly web — search, recreated from the app (SearchScreen.kt, Common.kt
   WordRow/EmptyState, text/Spelling.kt). Search lives on the home screen, as
   in the app: the hero folds away while the bar is in use, recent words show
   as chips when it is empty, results replace the home cards. */
"use strict";

const Search = (() => {
  const { Spring, tween, ease } = Motion;
  // A bigger screen (a laptop, a desktop, an iPad; wide.js, 24 Dec 2026): this screen fills the page beside the side menu.
  const big = () => typeof Wide !== "undefined" && Wide.on;

  // ---- "Did you mean" (text/Spelling.kt, line for line) -------------------
  const spellingForm = (s) => s.trim().toLowerCase().normalize("NFD").replace(/\p{M}+/gu, "").replace(/\s+/g, " ");
  let forms = null;
  function editDistance(a, b, limit) {
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    const n = a.length, m = b.length;
    let prev2 = new Array(m + 1).fill(0), prev = Array.from({ length: m + 1 }, (_, j) => j), cur = new Array(m + 1).fill(0);
    for (let i = 1; i <= n; i++) {
      cur[0] = i;
      let rowMin = cur[0];
      for (let j = 1; j <= m; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur[j] = v;
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > limit) return limit + 1;
      const t = prev2; prev2 = prev; prev = cur; cur = t;
    }
    return Math.min(prev[m], limit + 1);
  }
  function closestWords(query, max = 5) {
    forms ??= data.index.map((e) => spellingForm(e.word));
    const q = spellingForm(query);
    if (q.length < 3) return [];
    const limit = q.length <= 5 ? 1 : q.length <= 8 ? 2 : 3;
    const distance = new Map(), rank = new Map();
    for (const w of forms) {
      if (w.length < q.length - limit || distance.get(w) === 0) continue;
      let d = editDistance(q, w, limit);
      let r = d;
      // A word still being typed: compare with the word's own start.
      if (w.length > q.length) {
        for (let len = Math.max(1, q.length - 1); len <= Math.min(w.length - 1, q.length + limit); len++) {
          const p = editDistance(q, w.slice(0, len), limit);
          if (p < d) d = p;
          if (p + 0.5 < r) r = p + 0.5;
        }
      }
      if (d > limit) continue;
      if (w[0] !== q[0]) r += 0.3;
      r += Math.abs(w.length - q.length) * 0.01;
      if (d < (distance.get(w) ?? Infinity)) distance.set(w, d);
      if (r < (rank.get(w) ?? Infinity)) rank.set(w, r);
    }
    if (!distance.size) return [];
    const best = Math.min(...distance.values());
    const chosen = [...distance.keys()].filter((w) => distance.get(w) <= best + 1)
      .sort((a, b) => rank.get(a) - rank.get(b) || (a < b ? -1 : a > b ? 1 : 0)).slice(0, max);
    const order = new Map(chosen.map((w, i) => [w, i]));
    // Every entry of the chosen words (e.g. "humble" the adjective AND the verb).
    const idx = [];
    forms.forEach((f, i) => { if (order.has(f)) idx.push(i); });
    idx.sort((a, b) => order.get(forms[a]) - order.get(forms[b]));
    return idx.map((i) => data.index[i]);
  }

  // ---- icons -----------------------------------------------------------------
  const LENS = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>`;
  const BACK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19.2 12H4.8M10.8 5.76L4.56 12l6.24 6.24"/></svg>`;
  const CLEAR = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>`;
  const HISTORY = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>`;
  const CHEVRON = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>`;

  function box(q = "") {
    return `<div class="s3"><label class="sbar">
        <button class="lead" type="button" aria-label="Search"><span class="halo"></span><span class="lens">${LENS}</span><span class="back">${BACK}</span></button>
        <input id="q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Search a word or an idiom" value="${esc(q)}">
        <button class="clr" type="button" aria-label="Clear">${CLEAR}</button>
      </label></div>
      <div class="chips-wrap"><div class="chips-in"></div></div>
      <div class="results"></div>`;
  }

  // A row of results ("Did you mean" too): the typed letters stand out.
  // `deco` (the painted Search page): { art, top } — a postcard with its painting, the top match larger.
  /* One line for every word name (owner, 13 Dec 2026): a word too long for its line stays on one line in a
     slightly smaller size, never broken inside and never cut short with "…". Each item is the word's element
     (one line, overflow hidden) and its tries in order: the smallest size allowed, and what changes first to
     make room (the type steps aside or below, the tag goes). Only a long saying (a name of several words)
     may then go on to a second or third line, breaking between whole words, at the size that fits.
     Reads and writes are batched, so a long list costs a few layouts, not one per row. */
  function fitWords(items) {
    let todo = items.filter((it) => it && it.el && it.el.isConnected && it.el.clientWidth > 0);
    const over = (el) => el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight + 1;
    todo.forEach((it) => { it.k = 0; });
    while (todo.length) {
      todo = todo.filter((it) => over(it.el));
      if (!todo.length) return;
      todo.forEach((it) => {
        const el = it.el, r = el.scrollWidth > el.clientWidth ? el.clientWidth / el.scrollWidth : Math.sqrt(el.clientHeight / el.scrollHeight);
        it.max ??= parseFloat(getComputedStyle(el).fontSize);
        it.min = it.tries[it.k].min;
        it.size = Math.max(it.min, Math.floor(it.max * r * 2) / 2);
      });
      todo.forEach((it) => { it.el.style.fontSize = it.size + "px"; });
      for (let n = 0; n < 80; n++) {           // then down in half pixels, just enough
        const still = todo.filter((it) => it.size > it.min && over(it.el));
        if (!still.length) break;
        still.forEach((it) => { it.size = Math.max(it.min, it.size - 0.5); it.el.style.fontSize = it.size + "px"; });
      }
      todo = todo.filter((it) => it.k + 1 < it.tries.length && over(it.el));
      todo.forEach((it) => { it.k++; if (it.tries[it.k].make) it.tries[it.k].make(); it.el.style.fontSize = ""; });
    }
  }
  const phrase = (el) => /\s/.test(el.textContent.trim());
  // a try that lets a long saying use up to `lines` lines (between whole words)
  const wrapTry = (el, lines, min, also) => ({ min, make: () => { el.classList.add("fitw"); el.style.setProperty("--fl", lines); if (also) also(); } });
  // when the fonts were still arriving while a list was measured, measure again once they are in
  const afterFonts = (fn) => { if (document.fonts && document.fonts.status === "loading") document.fonts.ready.then(fn); };
  // A result row's word line (Search's cards and the home bar's rows): word and type side by side; the type
  // goes before the word gets small; a saying may take two lines (its card's meaning then shows one line
  // less), three at most.
  function fitRows(box) {
    fitWords([...box.querySelectorAll(".sxw, .sxwl")].map((line) => {
      const w = line.querySelector(".w"), t = line.querySelector(".t"), card = line.closest(".rrow"), top = !!card && card.classList.contains("top");
      if (!w) return null;
      const tries = [{ min: top ? 16 : 14 }, { min: top ? 14 : 13, make: () => { if (t) t.style.display = "none"; } }];
      if (phrase(w)) tries.push(wrapTry(w, 2, 12, () => card && card.classList.add("n2")), wrapTry(w, 3, 5, () => card && card.classList.replace("n2", "n3")));
      else tries.push({ min: 5 });
      return { el: w, tries };
    }));
  }

  function resultRow(e, q, deco) {
    let word = esc(e.word);
    const at = q ? e.word.toLowerCase().indexOf(q.trim().toLowerCase()) : -1;
    if (at >= 0) {
      const n = q.trim().length;
      word = `<span class="dim">${esc(e.word.slice(0, at))}<b>${esc(e.word.slice(at, at + n))}</b>${esc(e.word.slice(at + n))}</span>`;
    }
    if (deco) return `<div class="rrow${deco.top ? " top" : ""}"><a class="rlink" data-press="0.97" href="#/word/${e.id}">${deco.art}<div class="wrow">${deco.top ? `<div class="xk">Top match</div>` : ""}<div class="sxwl"><span class="w">${word}</span><span class="t">${pos(e.type)}</span></div>${deco.top ? `<span class="xsay" data-i="${e.id}"></span>` : ""}
      <div class="g"><i class="xsp"></i>${esc(e.preview || "")}</div></div></a><div class="rdiv"></div></div>`;
    return `<div class="rrow"><a class="rlink" data-press="0.97" href="#/word/${e.id}"><div class="wrow"><div class="sxwl"><span class="w">${word}</span><span class="t">${pos(e.type)}</span></div>
      <div class="g">${esc(e.preview || "")}</div></div></a><div class="rdiv"></div></div>`;
  }

  // The friendly empty screen (Common.kt EmptyState): rises in on
  // spring(0.75, 180); the icon floats ±3 px on a 2.6 s breath.
  function emptyState(title, message, top = 36) {
    return `<div class="empty2" style="padding-top:${top}px"><span class="disc"><span class="float">${LENS}</span></span>
      <div class="t">${esc(title)}</div><div class="m">${msgLines(message)}</div></div>`;
  }

  // ---- how to say it, and the big card (shared by the home search and the Search screen) ----
  // How to say it (the top match and the big card): it lives in the word's own file.
  let sayOwner = null, sayWatched = false;
  function watchSay() {
    if (sayWatched) return;
    sayWatched = true;
    Word.speech.listeners.add(() => { if (sayOwner && sayOwner.isConnected) sayOwner.classList.toggle("talk", Word.speech.preparing || Word.speech.speaking); });
  }
  function fillSay(slot, e) {
    if (!slot || !e) return;
    watchSay();
    const put = (pron) => {
      if (!pron || !slot.isConnected) return;
      slot.innerHTML = `<span class="sayit" role="button" aria-label="Hear ${esc(e.word)}">${Word.SPEAKER}<span class="sp">${Word.sayItHtml(pron)}</span></span>`;
      const b = slot.firstElementChild;
      b.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); sayOwner = b; Word.speak(e.word, pron); });
      // how to say it: one line too, a little smaller if it must be; only a respelling too long even then
      // (the longest words) goes on to a second line, between its syllables
      fitWords([{ el: b, tries: [{ min: 10 }, { min: 10, make: () => b.classList.add("sx-wrap") }] }]);
    };
    if (data.pron[e.id]) put(data.pron[e.id]); else definition(e.id).then((d) => put(d && d[2])).catch(() => {});
  }
  // The big card: rises from the bottom with the whole preview; swipe it down (or tap outside) to go back.
  // `host` is the page it opens on (its colours come from P, the page's hour). Other pages open it too
  // (Search.peek: the game's answer card, 16 Dec 2026); there it brings its own colours (.xpk.solo), and
  // `open` (optional) goes to the word instead of the plain link.
  const ARROW = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
  let pk = null;
  const onPeekKey = (ev) => { if (ev.key === "Escape") closePeek(); };
  function openPeek(host, P, e, open) {
    if (!P || pk || !host.isConnected) return;
    const lt = !P.dark, p = typeof Painted !== "undefined" && Painted.pic(e.word);
    const wrap = document.createElement("div");
    const solo = !host.closest("#srch, .view.pws");
    wrap.className = solo ? "xpk solo" : "xpk";
    wrap.style.cssText = `--xdim:${lt ? Sky.rgba(P.fg, 0.30) : "rgba(6,4,24,.55)"};--xhd:${lt ? Sky.rgba(P.fg, 0.18) : "rgba(255,255,255,.25)"};--xsg:${lt ? Sky.mixc(P.fg, P.g, 0.15) : "#E4DDF7"}`
      + (solo ? `;--xcard:${lt ? "#FFFFFF" : Sky.mixc(P.gs[1], "#FFFFFF", 0.08)};--xfg:${lt ? P.fg : "#FFFFFF"};--xacc:${lt ? P.acc : "#FFC24B"};--xcoralink:${lt ? "#FFFFFF" : "#2B1B54"};--xchip:${lt ? Sky.rgba(P.fg, 0.06) : "rgba(255,255,255,.10)"}` : "");
    wrap.innerHTML = `<div class="xdim"></div><div class="xsheet" role="dialog" aria-modal="true" aria-label="${esc(e.word)}"><i class="xhd"></i>
      <div class="xart${p ? " pic" : ""}">${p ? `<img src="data/pics/${p[0]}.webp" alt="">` : `<svg viewBox="0 116 384 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${Sky.scene(P)}</svg>`}</div>
      <div class="xsb">${p && p[1] ? `<div class="xcap"><span>${p[1]}</span></div>` : ""}<div class="xsw"><span class="w">${esc(e.word)}</span><span class="t">${pos(e.type)}</span></div><span class="xsay"></span>
      <div class="xsg">${esc(e.preview || "")}</div>
      <a class="xgo" data-press="0.97" href="#/word/${e.id}">Open the word ${ARROW}</a></div></div>`;
    host.append(wrap);
    pk = wrap;
    fitPeek(wrap);
    fillSay(wrap.querySelector(".xsay"), e);
    const sh = wrap.querySelector(".xsheet"), dim = wrap.querySelector(".xdim");
    const H = () => sh.offsetHeight;
    // 0 = up, 1 = tucked away below the screen
    // (a bigger screen: a card in the middle, wide-search.css, that lifts and fades in; wrap._d = how far a finger has pulled it)
    wrap._d = 0;
    const place = wrap._place = big() ? (v) => { const k = Math.max(0, Math.min(1, 1 - v)); wrap._v = v;
      sh.style.transform = `translateY(${(v * 60 + wrap._d).toFixed(1)}px) scale(${(0.95 + 0.05 * k).toFixed(4)})`; sh.style.opacity = dim.style.opacity = String(k); } : (v) => { wrap._v = v; sh.style.transform = `translateY(${(Math.max(-0.04, v) * H()).toFixed(1)}px)`; dim.style.opacity = String(Math.max(0, Math.min(1, 1 - v))); };
    const sp = wrap._sp = new Spring(1, { damping: 0.9, stiffness: 300, onUpdate: place });
    place(1);
    sp.to(0);
    addEventListener("keydown", onPeekKey);
    dim.addEventListener("click", () => closePeek());
    wrap.querySelector(".xgo").addEventListener("click", (ev) => {
      ev.preventDefault();
      Review.addId(e.id);
      closePeek(false, () => (open ? open() : go(`#/word/${e.id}`)));
    });
    // Swipe down: the card follows the finger (a little give upward); let go past 90 px (or with a flick)
    // and it tucks away. The shared swipe of every sheet (Settings.swipeClose): pointer events alone
    // snapped back on the iPhone whenever the drag started on the word or its meaning.
    let v0 = 0;
    Settings.swipeClose(sh, () => closePeek(), big() ? {
      start: () => { sp.halt(); wrap._v = 0; },
      move: (dy) => { wrap._d = dy < 0 ? dy / 4 : dy; place(0); },
      back: () => { const d = wrap._d; tween({ duration: 240, easing: ease.fastOutSlowIn, update: (k) => { wrap._d = d * (1 - k); place(0); } }); },
    } : {
      handle: ".xhd",
      start: () => { sp.halt(); v0 = wrap._v || 0; },
      move: (dy) => { let v = v0 + dy / H(); if (v < 0) v /= 4; place(v); },
      back: () => { sp.value = wrap._v; sp.velocity = 0; sp.to(0); },
    });
  }
  // the big card's word: one line beside its type; then the type moves under it; a saying may take three lines
  function fitPeek(wrap) {
    const line = wrap.querySelector(".xsw"), w = line && line.querySelector(".w");
    if (!w) return;
    const tries = [{ min: 22 }, { min: 20, make: () => line.classList.add("stack") }];
    tries.push(phrase(w) ? wrapTry(w, 3, 18) : { min: 5 });
    if (phrase(w)) tries.push({ min: 5 });
    fitWords([{ el: w, tries }]);
  }
  function closePeek(instant, after) {
    const wrap = pk;
    if (!wrap) { if (after) after(); return; }
    pk = null;
    removeEventListener("keydown", onPeekKey);
    wrap._sp && wrap._sp.halt();
    if (instant) { wrap.remove(); if (after) after(); return; }
    wrap.style.pointerEvents = "none";
    const sh = wrap.querySelector(".xsheet"), dim = wrap.querySelector(".xdim"), from = wrap._v || 0, h = sh.offsetHeight;
    tween({ duration: 240, easing: ease.fastOutSlowIn, update: (k) => {
      const v = from + (1 - from) * k;
      if (big()) return wrap._place(v);
      sh.style.transform = `translateY(${(v * h).toFixed(1)}px)`; dim.style.opacity = String(Math.max(0, 1 - v));
    }, done: () => { wrap.remove(); if (after) after(); } });
  }

  /* Wires the search bar inside a home view. `hero` folds away while the bar
     is in use; `body` (the home cards) hides while there are results. */
  function attach(view, { hero, body, query = "", focus = false }) {
    const input = view.querySelector("#q");
    const lead = view.querySelector(".lead"), lens = lead.querySelector(".lens"), back = lead.querySelector(".back"), halo = lead.querySelector(".halo");
    const clr = view.querySelector(".clr");
    const chipsWrap = view.querySelector(".chips-wrap"), chipsIn = view.querySelector(".chips-in");
    const out = view.querySelector(".results");
    let focused = false;
    let pushed = false;

    /* The painted Search page (user's Design 2 + the big card, 12 Dec 2026): each result is a little postcard,
       a stretch of the hour's landscape (or the word's own picture, whole) beside it, each card a different
       stretch, a little before or after now; the top match is larger, with how to say it. A preview too long
       for its two lines ends in a round arrow at its "…" (Gist) that lifts the postcard into a big card. */
    const painted = view.classList.contains("pws") && typeof Sky !== "undefined";
    const SLICES = [[0, 120, 347, 0], [130, 120, 347, 0], [250, 120, 347, 0], [60, 120, 340, 1], [190, 120, 333, 0], [10, 120, 340, 1], [140, 120, 347, 1], [264, 120, 340, 0]];
    const NEAR = [-1.5, 1.5, -0.75, 0.75, -2, 2, 0, 1];
    const nearP = (k) => { const P = view._pwP, H = P.h + 0.5, o = NEAR[k % 8];
      for (const f of [1, 0.5, 0]) { const Pk = Sky.full((H + o * f + 24) % 24); if (Pk.dark === P.dark) return Pk; } return P; };
    let scenes = null;   // each painting drawn once, as a picture the rows share
    function art(e, i, top) {
      const p = typeof Painted !== "undefined" && Painted.pic(e.word);
      if (p) return `<span class="xpic"><img src="data/pics/${p[0]}.webp" alt="" loading="lazy" decoding="async"></span>`;
      if (!scenes) scenes = SLICES.map((_, k) => URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 350" width="384" height="350">${Sky.scene(nearP(k))}</svg>`], { type: "image/svg+xml" })));
      const k = i % 8, [x, w, yb, m] = SLICES[k], h = w * (top ? 1.1 : 1.05), img = `<image href="${scenes[k]}" width="384" height="350"/>`;
      return `<span class="xpt"><svg viewBox="${x} ${yb - h} ${w} ${h}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${m ? `<g transform="translate(384 0) scale(-1 1)">${img}</g>` : img}</svg></span>`;
    }
    const row = (e, q, i, top) => resultRow(e, q, painted && view._pwP ? { art: art(e, i, top), top } : null);
    if (painted) watchSay();
    const sayTop = () => { const s = out.querySelector(".rrow.top .xsay"); if (s) fillSay(s, data.byId.get(Number(s.dataset.i))); };
    // The big card (shared with the Search screen below).
    function peek(a) {
      const e = data.byId.get(Number(a.getAttribute("href").split("/").pop()));
      if (!e || pk) return;
      if (navigator.vibrate) navigator.vibrate(8);
      if (document.activeElement === input) { input.blur(); setTimeout(() => openPeek(view, view._pwP, e), 230); }   // the keyboard goes first
      else openPeek(view, view._pwP, e);
    }
    if (painted) view.onGistTap = (g) => { const a = g && g.closest("a.rlink"); if (a) peek(a); };

    // Lens ⇄ back arrow: spring(0.68, 420) — the lens spins away and shrinks,
    // the arrow spins in and grows.
    const morph = new Spring(0, { damping: 0.68, stiffness: 420, onUpdate: (p) => {
      lens.style.opacity = Math.min(1, Math.max(0, 1 - p * 1.4));
      lens.style.transform = `rotate(${-90 * p}deg) scale(${1 - 0.5 * Math.min(1, Math.max(0, p))})`;
      back.style.opacity = Math.min(1, Math.max(0, (p - 0.15) / 0.85));
      back.style.transform = `rotate(${90 * (1 - p)}deg) scale(${0.5 + 0.5 * p})`;
    } });
    morph.snap(0);
    // The tap circle: grows in under the finger (spring 0.85, 700), then fades.
    const haloS = new Spring(0, { damping: 0.85, stiffness: 700, onUpdate: (a) => {
      halo.style.opacity = (0.13 * a).toFixed(3);
      halo.style.transform = `scale(${0.72 + 0.28 * a})`;
    } });
    haloS.snap(0);
    lead.addEventListener("pointerdown", () => haloS.to(1));
    const haloOff = () => haloS.to(0);
    lead.addEventListener("pointerup", haloOff); lead.addEventListener("pointercancel", haloOff); lead.addEventListener("pointerleave", haloOff);

    // ✕: springs in with the first letter (0.55, 520 from 0.4); out 180 ms.
    let clrShown = false;
    const clrS = new Spring(0, { damping: 0.55, stiffness: 520, onUpdate: (v) => {
      clr.style.transform = `scale(${(0.4 + 0.6 * v).toFixed(4)}) rotate(${clr.spin || 0}deg)`;
    } });
    function showClear(on) {
      if (on === clrShown) return;
      clrShown = on;
      clr.style.pointerEvents = on ? "auto" : "none";
      if (on) {
        clr.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, fill: "forwards" });
        clrS.snap(0); clrS.to(1);
      } else {
        clr.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" });
        tween({ duration: 180, update: (k) => { clr.style.transform = `scale(${(1 - 0.6 * k).toFixed(4)})`; } });
      }
    }
    clr.style.opacity = "0";
    clr.style.pointerEvents = "none";

    // The hero folds while the bar is in use: 360 ms FastOutSlowIn, fading in
    // 200 ms; it returns in 360 ms, fading back over 360 ms.
    let heroOpen = true;
    // The hero's natural height (its content minus the 26 dp pull-up).
    const heroH = () => hero.firstElementChild.nextElementSibling.offsetHeight - 26;
    // Everything after `el` on this screen, drawn `from` px away from its new
    // place and gliding back (browser animation engine: no layout per frame).
    const FOSI = "cubic-bezier(0.4, 0, 0.2, 1)";
    function slideAfter(el, from, duration) {
      for (let n = el; n && n !== view; n = n.parentElement) {
        for (let s = n.nextElementSibling; s; s = s.nextElementSibling) {
          if (/absolute|fixed/.test(getComputedStyle(s).position)) continue;   // placed on its own: unaffected
          s.animate([{ transform: `translate3d(0, ${from}px, 0)` }, { transform: "translate3d(0, 0, 0)" }], { duration, easing: FOSI });
        }
      }
    }
    function setHero(open) {
      if (open === heroOpen) return;
      heroOpen = open;
      const from = hero.offsetHeight;
      // The hero takes its new height at once; the bar and all below glide there.
      hero.style.height = open ? "" : "0px";
      hero.style.overflow = open ? "" : "visible";
      const to = hero.offsetHeight;
      slideAfter(hero, from - to, 360);
      const a = hero.animate([{ opacity: open ? 0 : 1 }, { opacity: open ? 1 : 0 }], { duration: open ? 360 : 200, fill: "forwards" });
      if (!open) a.onfinish = () => { if (!heroOpen) hero.style.overflow = "hidden"; };
    }

    // Recent chips: under the bar while it is focused and empty (expand 300 /
    // shrink 220). Each chip rises in, 30 + 35·i ms apart (from the 13th on,
    // together), up to four lines.
    let chipsOpen = false;
    function setChips(open) {
      const rec = recent().map((r) => data.byId.get(r.id)).filter(Boolean).slice(0, 24);
      open = open && rec.length > 0;
      if (open === chipsOpen) return;
      chipsOpen = open;
      if (open) {
        chipsIn.innerHTML = `<div class="rhead"><span>RECENT SEARCHES</span><a class="seeall" data-press="0.92" href="#/lists/recent">See all<span class="chev">${CHEVRON}</span></a></div>
          <div class="chipflow">${rec.map((e) => `<a class="rchip" data-press="0.94" href="#/word/${e.id}"><span class="clock">${HISTORY}</span>${esc(e.word)}</a>`).join("")}</div>`;
        // Keep to four lines.
        const flow = chipsIn.querySelector(".chipflow");
        const tops = [...new Set([...flow.children].map((c) => c.offsetTop))].sort((a, b) => a - b);
        if (tops.length > 4) [...flow.children].forEach((c) => { if (c.offsetTop > tops[3]) c.remove(); });
        [...flow.children].forEach((c, i) => c.animate(
          [{ opacity: 0, transform: "translateY(22px)" }, { opacity: 1, transform: "translateY(0)" }],
          { duration: 520, delay: 30 + Math.min(i, 12) * 35, easing: "cubic-bezier(.4,0,.2,1)", fill: "backwards" }));
        chipsWrap.getAnimations().forEach((a) => a.cancel());
        chipsWrap.style.overflow = "";
        const h = chipsIn.offsetHeight;
        chipsWrap.style.height = "auto";                    // full height at once…
        slideAfter(chipsWrap, -h, 300);                     // …the results glide down to make room
        chipsWrap.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
        const see = chipsIn.querySelector(".seeall .chev");
        const nudge = new Spring(0, { damping: 0.5, stiffness: 600, onUpdate: (v) => { see.style.transform = `translateX(${(3 * v).toFixed(2)}px)`; } });
        see.parentElement.addEventListener("pointerdown", () => nudge.to(1));
        see.parentElement.addEventListener("pointerup", () => nudge.to(0));
        see.parentElement.addEventListener("pointerleave", () => nudge.to(0));
      } else {
        const h = chipsWrap.offsetHeight;
        chipsWrap.style.height = "0px"; chipsWrap.style.overflow = "visible";   // fades where it was
        slideAfter(chipsWrap, h, 220);
        chipsWrap.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }).onfinish = () => {
          if (!chipsOpen) { chipsWrap.style.overflow = ""; chipsWrap.getAnimations().forEach((a) => a.cancel()); }
        };
      }
    }
    chipsWrap.style.height = "0px";

    // The query whose results are on screen. Leaving the bar (a mouse press on a
    // result blurs it first) must not rebuild the same rows: the row under the
    // pointer would be replaced before the click lands, so a click on PC only
    // worked the second time.
    let drawnQ = null;
    function render(force) {
      const q = input.value;
      const active = focused || q.trim().length > 0;
      morph.to(active ? 1 : 0);
      setHero(!active);
      showClear(q.length > 0);
      setChips(focused && !q.trim());
      if (!q.trim()) {
        drawnQ = null;
        closePeek(true);
        // While the bar is in use with nothing typed, the home cards step aside
        // for the search panel (SearchScreen.kt SearchPanel); leaving brings
        // home back at the top, as the app opens.
        if (focused) {
          body.hidden = true;
          if (!out.querySelector(".spanel")) { out.innerHTML = panel(); risePanel(); }
        } else {
          const wasPanel = !!out.querySelector(".spanel");
          out.innerHTML = ""; body.hidden = false;
          if (wasPanel) scrollTo({ top: 0, behavior: "smooth" });
        }
        return;
      }
      body.hidden = true;
      if (!force && q === drawnQ) return;          // same query, rows already drawn
      drawnQ = q;
      closePeek(true);
      // Quick (WordNet) words arrive in small files while typing: draw again
      // once this query's file is in. Until then, an empty result waits.
      const qn = q.trim().toLowerCase();
      const waiting = !Quick.ready(qn);
      Quick.prepare(qn).then((fresh) => { if (fresh && input.value === q) render(true); });
      const found = search(q);
      if (!found.length && waiting) { out.innerHTML = ""; return; }
      if (found.length) { out.innerHTML = found.map((e, i) => row(e, q, i, i === 0)).join("") + `<div style="height:24px"></div>`; fitRows(out); sayTop(); return; }
      nothing(q);
    }
    // The search panel: Surprise me, rising in (entrance(): 520 ms, 22 px).
    function panel() {
      return `<div class="spanel">
        <button class="ssurp" data-press="0.94">${ICONS.ic_shuffle}Surprise me with a word</button></div>`;
    }
    function risePanel() {
      const parts = [...out.querySelectorAll(".ssurp")];
      const delays = [140];
      parts.forEach((el, i) => el.animate([{ opacity: 0, transform: "translateY(22px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 520, delay: delays[Math.min(i, delays.length - 1)], easing: "cubic-bezier(.4,0,.2,1)", fill: "backwards" }));
    }
    // Taps in the panel must not take the focus from the bar (that would close it first).
    out.addEventListener("pointerdown", (e) => { if (e.target.closest(".ssurp")) e.preventDefault(); });
    out.addEventListener("click", (e) => {
      if (e.target.closest(".ssurp")) {
        if (navigator.vibrate) navigator.vibrate(8);
        input.blur();
        setTimeout(() => go("#/random"), 200);
      }
    });
    // Rows that arrive after the search (suggestions) rise in,
    // 40 + 45·i ms apart (entrance(): 520 ms, 22 px).
    function rise(root) {
      root.querySelectorAll(".rrow").forEach((r, i) => r.animate(
        [{ opacity: 0, transform: "translateY(22px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 520, delay: 40 + i * 45, easing: "cubic-bezier(.4,0,.2,1)", fill: "backwards" }));
    }
    // Nothing by name: near spellings, else "No matches".
    function nothing(q) {
      const near = closestWords(q);
      if (near.length) {
        out.innerHTML = `<div class="dym"><div class="nx">No exact match for “${esc(q.trim())}”.</div><div class="k">DID YOU MEAN</div></div>` +
          near.map((e, i) => row(e, null, i, false)).join("") + `<div style="height:24px"></div>`;
        fitRows(out);
        rise(out);
        return;
      }
      out.innerHTML = emptyState("No matches", `Nothing found for “${q.trim()}”.\nCheck the spelling, or try just the first few letters.`);
      const e = out.querySelector(".empty2");
      new Spring(0, { damping: 0.75, stiffness: 180, onUpdate: (v) => {
        e.style.opacity = Math.min(1, Math.max(0, v)); e.style.transform = `translateY(${((1 - v) * 24).toFixed(1)}px)`;
      } }).to(1);
    }

    // Searching takes a step in history, so the phone's Back (or an iPhone's
    // swipe) clears it — exactly what Back does in the app.
    function enterSearch() {
      if (!pushed) { history.pushState({ ...(history.state || {}), s: 1 }, ""); pushed = true; }
    }
    function leave() {
      input.value = "";
      input.blur();
      focused = false;
      render();
    }
    // Only a real Back on this same page clears the search. Chrome also fires
    // popstate when a link changes the address (#/ → #/word/…); clearing then
    // showed home for a moment while the word was still loading (2026-11-24).
    const here = location.hash;
    const onPop = () => {
      if (location.hash !== here) return;
      if (pushed && !(history.state && history.state.s)) { pushed = false; leave(); }
    };
    addEventListener("popstate", onPop);

    input.addEventListener("focus", () => { focused = true; enterSearch(); render(); });
    input.addEventListener("blur", () => { focused = false; setTimeout(render, 0); });
    input.addEventListener("input", render);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); });

    // The lead button: the lens starts a search; the back arrow darts left
    // (90 ms, then spring 0.5/520) and leaves the search 110 ms later.
    lead.addEventListener("click", () => {
      halo.animate([{ opacity: 0.13 }, { opacity: 0 }], { duration: 380, easing: "cubic-bezier(.4,0,.2,1)" });
      if (morph.target === 1) {
        if (navigator.vibrate) navigator.vibrate(8);
        const s = new Spring(0, { damping: 0.5, stiffness: 520, onUpdate: (v) => { lead.style.transform = `translateX(${(-5 * v).toFixed(2)}px)`; } });
        tween({ duration: 90, easing: ease.fastOutSlowIn, update: (k) => { lead.style.transform = `translateX(${(-5 * k).toFixed(2)}px)`; },
          done: () => { s.snap(1); s.to(0); } });
        setTimeout(() => { if (pushed) history.back(); else leave(); }, 110);
      } else {
        input.focus();
      }
    });
    // ✕ clears the text (keyboard stays), with a quarter spin.
    clr.addEventListener("pointerdown", (e) => e.preventDefault());
    clr.addEventListener("click", () => {
      if (navigator.vibrate) navigator.vibrate(8);
      tween({ duration: 300, easing: ease.fastOutSlowIn, update: (k) => { clr.spin = 90 * k; } });
      input.value = "";
      input.focus();
      render();
    });

    // Opening a word from the lists: put the keyboard away first.
    // A word picked from the results (or a recent chip) comes back in the daily review.
    out.addEventListener("click", (e) => {
      const a = !e.target.closest(".sayit") && e.target.closest("a.rlink, a.rchip");
      if (a) Review.addId(Number(a.getAttribute("href").split("/").pop()));
    }, true);
    chipsIn.addEventListener("click", (e) => {
      const a = e.target.closest("a.rchip");
      if (a) Review.addId(Number(a.getAttribute("href").split("/").pop()));
    }, true);
    out.addEventListener("click", (e) => {
      const a = e.target.closest("a.rlink");
      if (!a || document.activeElement !== input) return;
      e.preventDefault();
      input.blur();
      setTimeout(() => go(a.getAttribute("href")), 200);
    });

    view.cleanupSearch = () => {
      removeEventListener("popstate", onPop);
      closePeek(true);
      if (scenes) scenes.forEach((u) => URL.revokeObjectURL(u));
    };
    if (query) { input.value = query; enterSearch(); render(); }
    // (The Search screen has its own always-there box, below; a box drawn on a page can only be focused
    // without the iPhone keyboard, so it is only focused where there is no touch keyboard.)
    if (focus && !matchMedia("(hover: none)").matches) input.focus({ preventScroll: true });
  }

  /* =========================================================================
     The Search screen (owner's pick, 13 Dec 2026): Search E's page, the glass bar floating on the
     painted sky of the hour, recent searches as a list with their pictures, and with the keyboard
     down a little riddle and curious words to try; while typing, Search F's cards (no pictures,
     three lines of meaning). Mock-ups: .lexicon-build/designs/dec13/search_e.html + search_f.html.

     The screen is ONE layer that is always in the page (#srch, hidden at rest), so its search box
     already exists before the search button is touched. iPhone opens the keyboard only for a focus
     made inside the touch itself: the tap on a search button shows the layer and focuses the real
     box right there, in the touchend handler, and only then changes the address to #/search/. The
     router's search page (page()) never draws the box again; it only keeps the layer open.
     ========================================================================= */
  const SV = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    fill: '<path d="M17 17 7 7m0 0v8m0-8h8"/>',
    heart: '<path d="M12 20s-7-4.4-9.2-8.6C1.2 8.3 3 4.5 6.6 4.5c2.1 0 3.4 1.2 5.4 3.3 2-2.1 3.3-3.3 5.4-3.3 3.6 0 5.4 3.8 3.8 6.9C19 15.6 12 20 12 20z"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.8.6 1.1 1.4 1.1 2.2h5c0-.8.3-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
    sparkle: '<path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7z" fill="currentColor" stroke="none"/>',
  };
  const DIE = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="1.4" y="1.4" width="17.2" height="17.2" rx="4.6"/><g fill="currentColor" stroke="none"><circle cx="6" cy="6" r="1.7"/><circle cx="14" cy="6" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="6" cy="14" r="1.7"/><circle cx="14" cy="14" r="1.7"/></g></svg>`;
  // the word types in colour, one colour a row (as the search postcards): by day, at night
  const TYPEC = [["#7B5BD8", "#B5A6FF"], ["#2E9F6B", "#7BE0A0"], ["#2E7FE0", "#8CCBFF"], ["#C2335A", "#FF8FB1"], ["#B5651D", "#FFD36E"]];
  const tcol = (i) => TYPEC[i % 5][S.P && S.P.dark ? 1 : 0];
  const ordinal = (n) => n + ((n % 100 >= 11 && n % 100 <= 13) ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
  // a recent word's tag: "3rd look" up to "9th look", then "10+ looks" (owner, 20 Dec 2026: big numbers looked odd)
  const lookTag = (n) => (n >= 10 ? "10+ looks" : `${ordinal(n)} look`);
  const dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
  function seeded(list, seed) {           // the same order all day (mulberry32)
    let t = seed >>> 0;
    const r = () => { t += 0x6D2B79F5; let x = Math.imul(t ^ (t >>> 15), 1 | t); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  const L = document.createElement("div");
  L.id = "srch";
  L.className = "view pws sxl rest gone sx-down";
  L.setAttribute("aria-hidden", "true");
  L.innerHTML = `<div class="sx-scroll"><div class="sx-band" aria-hidden="true"></div><div class="sx-pad"></div>
      <div class="sx-body"><section class="sx-rec"></section><section class="sx-more"><div class="sx-rid"></div><div class="sx-cur"></div></section><div class="sx-res"></div></div>
      <div class="sx-end"></div></div>
    <div class="sx-top"><label class="sbar sx-bar"><span class="sx-disc">${SV(IC.search, 2.5)}</span>
      <input id="sxq" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Find a word or idiom" aria-label="Find a word or idiom" tabindex="-1">
      <button class="sx-die" type="button" aria-label="Surprise me with a word" tabindex="-1">${DIE}</button>
      <button class="sx-clr" type="button" aria-label="Clear" tabindex="-1">${SV(IC.x, 2.6)}</button></label>
      <button class="sx-x" type="button" aria-label="Close the keyboard" tabindex="-1">${SV(IC.x, 2.4)}</button></div>
    <div class="sx-dock"></div>`;
  document.body.appendChild(L);
  const $ = (s) => L.querySelector(s);
  const input = $("#sxq"), scroller = $(".sx-scroll"), bandEl = $(".sx-band"), body = $(".sx-body");
  const rec = $(".sx-rec"), rid = $(".sx-rid"), cur = $(".sx-cur"), res = $(".sx-res"), dockEl = $(".sx-dock");
  // Scrolled: the sky's fade stays under the clock (--sy), and once the words reach the strip under the clock,
  // the page's color fades in there, so no words pass under the clock.
  scroller.addEventListener("scroll", () => {
    const y = scroller.scrollTop; bandEl.style.setProperty("--sy", Math.max(0, y) + "px");
    if (big()) return edge();
    L.classList.toggle("sx-up", body.getBoundingClientRect().top < (S.rt ?? 0) + 16);
  }, { passive: true });
  const S = { open: false, focused: false, P: null, mode: "down", drawnQ: null, pushed: false, closeWatch: null, scenes: [], recentWords: [] };
  const isSearchHash = () => /^#\/search\/?$/.test(location.hash);
  const touchKeyboard = () => matchMedia("(hover: none)").matches;
  const FOSI = "cubic-bezier(0.4, 0, 0.2, 1)";

  // ---- the hour's colours, the sky, the bar --------------------------------------------------
  // Where the painted hill sits (px under the clock strip) and where the page's words start, per state:
  // the mock-up's numbers, 6 px lower because the sky starts under the strip, as on every painted page.
  // (16 Dec 2026: inside the layer --top is the safe area again, search2.css, as on every painted page: the
  // bar and everything under it start right under the small strip under the clock.)
  const HILL = { open: 182, down: 174, typing: 82 }, HMAX = 182;
  // A bigger screen: the bar sits in the middle of a long landscape, which slides up while typing (24 Dec 2026).
  const WHILL = () => (Wide.desk ? { open: 208, down: 208, typing: 122 } : { open: 236, down: 236, typing: 146 });
  const hillAt = (m) => (big() ? WHILL()[m] - WHILL().open : HILL[m] - HMAX);
  const kindNow = () => (big() ? (Wide.desk ? "desk" : "tab") : "");
  function topInset(real) {
    const probe = document.createElement("div"); probe.style.cssText = "position:absolute;visibility:hidden;height:var(--top)";
    (real ? document.body : L).append(probe); const t = probe.offsetHeight; probe.remove(); return t;
  }
  function paint() {
    const P = Sky.full(), lt = !P.dark, a = Sky.rgba;
    S.P = P; S.rt = topInset(true); S.kind = kindNow();
    const V = {
      "--sxg0": P.gs[0], "--sxg1": P.gs[1], "--sxg2": P.gs[2],
      "--xfg": lt ? P.fg : "#FFFFFF", "--xmut": lt ? Sky.mixc(P.fg, P.g, 0.3) : "#CFC8EA", "--xacc": lt ? P.acc : "#FFC24B",
      "--xglass": lt ? "linear-gradient(165deg, rgba(255,255,255,.92), rgba(255,255,255,.74))" : `linear-gradient(165deg, ${Sky.mixc(P.gs[1], "#FFFFFF", 0.16)}, ${Sky.mixc(P.gs[1], "#FFFFFF", 0.06)})`,
      "--xrim": lt ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.30)", "--xring": lt ? a(P.fg, 0.10) : "rgba(255,255,255,.14)", "--xsh2": lt ? a(P.fg, 0.12) : "rgba(0,0,0,.30)",
      "--xchip": lt ? a(P.fg, 0.06) : "rgba(255,255,255,.10)", "--xcoral": lt ? "#E0604A" : "#FFC24B", "--xcoralink": lt ? "#FFFFFF" : "#2B1B54",
      "--xcard": lt ? "#FFFFFF" : Sky.mixc(P.gs[1], "#FFFFFF", 0.08),
      // the glass bar (Search A): clear glass on the sky, a bright rim, the gold halo while typing
      "--sxbar": lt ? "linear-gradient(165deg, rgba(255,255,255,.90), rgba(255,255,255,.70))" : "linear-gradient(165deg, rgba(255,255,255,.24), rgba(255,255,255,.10))",
      "--sxbarhi": lt ? "#FFFFFF" : "rgba(255,255,255,.45)", "--sxbarlo": lt ? "rgba(255,255,255,.5)" : "rgba(255,255,255,.12)",
      "--sxbarrim": lt ? "rgba(255,255,255,.7)" : "rgba(255,255,255,.25)", "--sxbarsh": lt ? a(P.fg, 0.16) : "rgba(0,0,0,.35)",
      "--sxhalo": lt ? "rgba(255,194,75,.75)" : "rgba(255,194,75,.55)", "--sxph": lt ? a(P.fg, 0.55) : "rgba(255,255,255,.66)",
      "--sxin": lt ? a(P.fg, 0.07) : "rgba(255,255,255,.14)", "--sxclr": lt ? a(P.fg, 0.09) : "rgba(255,255,255,.16)", "--sxcaret": lt ? "#E0604A" : "#FFC24B",
      "--sxdiv": lt ? a(P.fg, 0.08) : "rgba(255,255,255,.10)", "--sxheart": lt ? "rgba(255,194,75,.25)" : "rgba(255,194,75,.18)", "--sxheartink": lt ? "#B5651D" : "#FFC24B",
      "--sxgold": lt ? "#C2641A" : "#FFC24B", "--sxtile": lt ? a(P.fg, 0.06) : "rgba(255,255,255,.10)", "--sxtilering": lt ? a(P.fg, 0.14) : "rgba(255,255,255,.18)",
      "--sxdot": lt ? a(P.fg, 0.2) : "rgba(255,255,255,.3)", "--sxchipbg": lt ? "#FFFFFF" : "rgba(255,255,255,.12)",
      "--sxchipsh": lt ? `0 3px 10px ${a(P.fg, 0.1)}` : "inset 0 0 0 1px rgba(255,255,255,.16)",
      ...Sky.glass(!lt, P.fg, P.acc),
    };
    for (const k in V) L.style.setProperty(k, V[k]);
    L.classList.toggle("sx-dark", !lt);
    // under the clock: a solid strip of the page's colour (as on every painted page)
    document.documentElement.style.setProperty("--strip", P.gs[0]);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", P.gs[0]);
    drawBand(P);
    dockEl.innerHTML = typeof Painted !== "undefined" ? Painted.dock("search") : "";
  }
  // The scene of the hour drawn once for the tallest sky; the states slide it up or down. As in the
  // mock-up: the balloon moves where the page leaves it room (and floats away while typing), the cloud
  // and the big stars under the clock move lower, and at night the moon steps aside for the bar.
  // A plain copy of the sky runs up behind the clock; the scene over it melts in just under the strip
  // (.sx-sc's mask, which stays put while the scene slides).
  const slide = (y) => bandEl.querySelectorAll("svg").forEach((v) => { v.style.transform = `translateY(${y}px)`; });
  function drawBand(P) {
    if (big()) {
      const hill = topInset() + WHILL().open, w = scroller.clientWidth || L.clientWidth;
      for (const k in WHILL()) L.style.setProperty("--sxh-" + k, topInset() + WHILL()[k] + "px");
      bandEl.style.height = hill + 40 + "px";
      bandEl.innerHTML = Wide.pano(P, w, hill + 40, { base: 40, seed: 2027, k: 1.2, sunx: w < 1100 ? 0.7 : 0.86, suny: 0.36, bx: 0.13, by: 0.5 });
      slide(hillAt(S.mode));
      return;
    }
    const W = L.clientWidth || Math.min(innerWidth, 640), s = W / 384, hy = topInset() + HMAX, H = hy + 70;
    let sc = Sky.scene(P.icon === "moon" ? { ...P, sx: -400 } : P);
    sc = sc.replace('<g transform="translate(92,196) scale(0.72)">', '<g class="sx-bln" transform="translate(58,282) scale(0.44)">')
      .split("translate(52,178) scale(0.62)").join("translate(30,250) scale(0.5)")
      .split("translate(48,150) scale(8)").join("translate(214,250) scale(5)")
      .split("translate(300,136) scale(6)").join("translate(366,256) scale(4)");
    bandEl.style.height = H + "px";
    const vb = `viewBox="0 ${(330 - hy / s).toFixed(1)} 384 ${(H / s).toFixed(1)}" preserveAspectRatio="xMidYMin slice"`, sky = Sky.edged(P, "", 330 - hy / s, s, topInset(true));
    bandEl.innerHTML = `<svg ${vb}>${sky}</svg><div class="sx-sc"><svg ${vb}>${sc}</svg></div>`;
    slide(hillAt(S.mode));
  }
  // A stretch of the hour's landscape, for a recent word that has no memory picture yet (as the
  // mock-up's cards: each row its own stretch, painted a little before or after now).
  const CUTS = [[150, 234, 347, 0], [0, 234, 347, 0], [150, 234, 347, 1], [60, 270, 340, 0], [120, 200, 333, 0], [0, 234, 347, 1]];
  function nearP(k) {
    const P = S.P, H = P.h + 0.5, o = [-1.5, 1.5, -0.75, 0.75, -2, 2, 0, 1][k % 8];
    for (const f of [1, 0.5, 0]) { const Pk = Sky.full((H + o * f + 24) % 24); if (Pk.dark === P.dark) return Pk; }
    return P;
  }
  function land(k, ratio) {
    const j = k % CUTS.length;
    S.scenes[j] ??= URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 400" width="384" height="400">${Sky.scene(nearP(j))}</svg>`], { type: "image/svg+xml" }));
    const [x, w, yb, m] = CUTS[j], h = w * ratio, img = `<image href="${S.scenes[j]}" width="384" height="400"/>`;
    return `<svg viewBox="${x} ${(yb - h).toFixed(1)} ${w} ${h.toFixed(1)}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${m ? `<g transform="translate(384 0) scale(-1 1)">${img}</g>` : img}</svg>`;
  }

  // (a bigger screen's cards are larger: a whole little landscape, its balloon and house never cut off)
  // [how much of it, sun x, sun y, balloon x (0: none), balloon y, a house, turned around, ground]
  const SCENES = [[300, 0.24, 0.34, 0.72, 0.4, 1, 0, 18], [205, 0.7, 0.42, 0, 0, 0, 0, 26], [360, 0.82, 0.26, 0.34, 0.34, 0, 1, 34], [225, 0.2, 0.3, 0, 0, 1, 1, 22], [260, 0.5, 0.4, 0.2, 0.32, 1, 0, 30], [410, 0.3, 0.3, 0.62, 0.5, 1, 1, 20], [215, 0.78, 0.3, 0.3, 0.36, 0, 0, 20]];
  function scenic(k, w, h) {
    const [z, sunx, suny, bx, by, homes, turn, base] = SCENES[k % 7], s = Wide.pano(nearP(k % 8), w, h, { seed: 97 + (k % 997) * 131, base: base * w / z / 1.2, k: w / z, sunx, suny, bx, by, balloon: bx > 0, homes: !!homes });
    return turn ? s.replace('style="display:block"', 'style="display:block;transform:scaleX(-1)"') : s;
  }

  // ---- the states: open (keyboard up, nothing typed), typing, down (keyboard away) -----------
  // (a bigger screen: nothing passes beside the bar either, and the bar moves up. Measured from the layout, not from
  // where the cards are on the screen: they may still be gliding)
  function edge() { L.classList.toggle("sx-up", body.offsetTop - scroller.scrollTop < (S.rt ?? 0) + (S.mode === "typing" ? 112 : 156)); }
  function setMode(m) {
    if (m === S.mode) return;
    const y0 = S.open ? body.getBoundingClientRect().top : 0;
    L.classList.remove("sx-" + S.mode);
    L.classList.add("sx-" + m);
    const from = S.mode;
    S.mode = m;
    pick(null);
    slide(hillAt(m));
    if (big()) edge();
    if (!S.open) return;
    // everything under the bar glides to its new place (the browser's animation engine, no layout per frame)
    const dy = y0 - body.getBoundingClientRect().top;
    if (Math.abs(dy) > 0.5) body.animate([{ transform: `translate3d(0,${dy}px,0)` }, { transform: "none" }], { duration: 360, easing: FOSI });
    // what arrives rises in: back from typing, the recent words, the riddle and the curious words (with the
    // keyboard up or down they are all there, so going between those two moves nothing in or out)
    const rise = (els, d0 = 60) => els.forEach((el, i) => el && el.offsetParent && el.animate([{ opacity: 0, transform: "translate3d(0,18px,0)" }, { opacity: 1, transform: "none" }],
      { duration: 420, delay: d0 + i * 60, easing: FOSI, fill: "backwards" }));
    if (from === "typing") rise([rec, rid, cur], m === "open" ? 20 : 60);
  }
  function render(force) {
    const q = input.value, has = q.trim().length > 0;
    L.classList.toggle("sx-focus", S.focused);
    L.classList.toggle("sx-text", q.length > 0);
    L.classList.toggle("sx-xon", S.focused || q.length > 0);
    setMode(has ? "typing" : S.focused ? "open" : "down");
    if (!has) { if (big() && S.topQ != null) scroller.scrollTop = 0; S.drawnQ = S.topQ = null; closePeek(true); if (res.firstChild) res.innerHTML = ""; return; }
    if (!force && q === S.drawnQ) return;          // same query, cards already drawn
    S.drawnQ = q;
    closePeek(true);
    if (!data.index) return;
    // Quick (WordNet) words arrive in small files while typing: draw again once this query's file is in.
    const qn = q.trim().toLowerCase();
    const waiting = !Quick.ready(qn);
    Quick.prepare(qn).then((fresh) => { if (fresh && S.open && input.value === q) render(true); });
    const found = search(q);
    if (!big() || q !== S.topQ) scroller.scrollTop = 0;   // (a bigger screen: only for new words, so coming back finds the list where it was)
    S.topQ = q;
    if (!found.length && waiting) { res.innerHTML = ""; return; }
    if (found.length) { res.innerHTML = big() ? wideResults(found, q) : found.map((e, i) => card(e, q, i)).join(""); fitRows(res); if (big()) sayWide(found[0]); afterFonts(() => S.open && input.value === q && render(true)); return; }
    nothing(q);
  }
  // Search F's card: the word with the typed letters in coral (gold at night), its type in colour, three
  // lines of its meaning; a meaning cut short ends in the round arrow that lifts it into the big card.
  function card(e, q, i, near) {
    let w = esc(e.word);
    const t = q ? q.trim().toLowerCase() : "", at = t ? e.word.toLowerCase().indexOf(t) : -1;
    if (at >= 0) w = `${esc(e.word.slice(0, at))}<b>${esc(e.word.slice(at, at + t.length))}</b>${esc(e.word.slice(at + t.length))}`;
    const top = i === 0 && !near;
    return `<div class="rrow sxr${top ? " top" : ""}"><a class="rlink" data-press="0.98" href="#/word/${e.id}"><div class="wrow">${top ? `<div class="xk">Top match</div>` : ""}<div class="sxw"><span class="w">${w}</span><span class="t" style="color:${tcol(i)}">${pos(e.type)}</span></div><div class="g">${esc(e.preview || "")}</div></div></a></div>`;
  }
  /* A bigger screen: the best match is a large card at the left (its painting whole, how to say it, its full
     meaning) and the others stand beside it in columns; on an upright iPad it lies above them. */
  const picOf = (e) => (typeof Painted !== "undefined" ? Painted.pic(e.word) : null);
  const picHtml = (e, k, ratio = 0.75) => { const p = picOf(e); return `<span class="sx-pic${p ? " pic" : ""}">${p ? `<img src="data/pics/${p[0]}.webp" alt="" decoding="async">` : picsIn() ? scenic(k, 320, 320 * ratio) : ""}</span>`; };
  function wideResults(found, q) {
    const e = found[0], top = card(e, q, 0)
      .replace('<div class="wrow">', () => `${picHtml(e, e.id, Wide.tab || found.length === 1 ? 0.75 : 0.5)}<div class="wrow">`)
      .replace('<div class="g">', () => `<span class="xsay${/\s/.test(e.word.trim()) || e.id >= 1e7 ? "" : " w1"}"></span><div class="wg">`)
      .replace("</div></div></a>", () => `</div><span class="wgo">Open the word ${ARROW}</span></div></a>`);
    res.classList.toggle("solo", found.length === 1);
    return top + (found.length > 1 ? `<div class="wres${found.length < 5 ? " few" : ""}">${found.slice(1).map((x, i) => card(x, q, i + 1)).join("")}</div>` : "");
  }
  // (how to say it is in the word's own file: fetched once the typing rests, not at every letter)
  function sayWide(e) {
    clearTimeout(S.sayT);
    S.sayT = setTimeout(() => { const s = res.querySelector(".top .xsay"); if (S.open && s && e) fillSay(s, e); }, data.pron[e.id] ? 0 : 260);
  }
  function nothing(q) {
    const near = closestWords(q);
    if (near.length && big()) {
      res.classList.remove("solo");
      res.innerHTML = `<div class="sx-dym"><span>No exact match for “${esc(q.trim())}”.</span><b>Did you mean</b></div><div class="wres">${near.map((e, i) => card(e, null, i, true)).join("")}</div>`;
      fitRows(res);
      return;
    }
    if (near.length) {
      res.innerHTML = `<div class="sx-dym"><span>No exact match for “${esc(q.trim())}”.</span><b>Did you mean</b></div>` + near.map((e, i) => card(e, null, i, true)).join("");
      fitRows(res);
      res.querySelectorAll(".rrow").forEach((r, i) => r.animate([{ opacity: 0, transform: "translateY(22px)" }, { opacity: 1, transform: "none" }],
        { duration: 520, delay: 40 + i * 45, easing: FOSI, fill: "backwards" }));
      return;
    }
    res.innerHTML = emptyState("No matches", `Nothing found for “${q.trim()}”.\nCheck the spelling, or try just the first few letters.`, 30);
    const e = res.querySelector(".empty2");
    new Spring(0, { damping: 0.75, stiffness: 180, onUpdate: (v) => { e.style.opacity = Math.min(1, Math.max(0, v)); e.style.transform = `translateY(${((1 - v) * 24).toFixed(1)}px)`; } }).to(1);
  }

  // ---- recent searches: picture, word, type, one line of meaning; fill-in arrow or heart --------
  // How many times each word was looked up ("looks" in this device's storage, beside "recent"):
  // a look counts again only after half an hour, so going back and forth to a word is one look.
  function noteLook(id) {
    const m = store.get("looks", {}), now = Date.now(), r = recent().find((x) => x.id === id);
    const [n, last] = m[id] || [r ? 1 : 0, r ? r.ts : 0];
    if (n > 0 && now - last < 30 * 60000) return;
    m[id] = [n + 1, now];
    const keys = Object.keys(m);
    if (keys.length > 400) keys.sort((a, b) => m[a][1] - m[b][1]).slice(0, keys.length - 400).forEach((k) => delete m[k]);
    store.set("looks", m);
  }
  // (Painted.pic gives null until the pictures list has loaded; a word without a picture gives undefined)
  const picsIn = () => typeof Painted === "undefined" || Painted.pic("\u0000") !== null;
  const keptAny = (id) => (typeof Lists !== "undefined" && Lists.keptAnywhere ? Lists.keptAnywhere(id) : isSaved(id));
  // A bigger screen: the recent words are postcards in a grid, as many as fill whole rows (one row on a laptop, two where the screen is tall).
  function recentRoom() {
    const n = Math.max(3, Math.min(6, Math.floor((rec.clientWidth + 18) / 196))), have = recent().length;
    rec.style.setProperty("--n", n);
    return have >= 2 * n && innerHeight > 1000 ? 2 * n : n;
  }
  function drawRecents() {
    const list = recent().map((r) => data.byId.get(r.id)).filter(Boolean).slice(0, big() ? recentRoom() : 3), looks = store.get("looks", {});
    S.recentWords = list.map((e) => e.word.toLowerCase());
    L.classList.toggle("sx-norec", !list.length);
    if (!list.length) { rec.innerHTML = ""; return; }
    rec.innerHTML = `<div class="sx-head"><h2>Recent searches</h2><a class="sx-see" data-press="0.94" href="#/lists/recent">See all${SV(IC.chev, 2.6)}</a></div>
      <div class="sx-card sx-list">${list.map((e, i) => {
        const n = (looks[e.id] || [1])[0], hot = n >= 3, love = hot || big(), p = typeof Painted !== "undefined" && Painted.pic(e.word);
        return `<div class="sx-row" data-id="${e.id}"><a class="sx-rl" data-press="0.98" href="#/word/${e.id}"><span class="sx-pic">${p ? `<img src="data/pics/${p[0]}.webp" alt="" decoding="async">` : picsIn() ? (big() ? scenic(i, 260, 195) : land(i, 0.75)) : ""}</span>
          <span class="sx-tx"><span class="sx-l1"><b>${esc(e.word)}</b><i style="color:${tcol(i)}">${pos(e.type)}</i>${hot ? `<em>${lookTag(n)}</em>` : ""}</span><span class="sx-l2">${esc(e.preview || "")}</span></span></a>
          ${love ? `<button class="sx-heart${keptAny(e.id) ? " on" : ""}" type="button" aria-label="${keptAny(e.id) ? "Saved" : "Save"} ${esc(e.word)}">${SV(IC.heart, 2.2)}</button>`
            : `<button class="sx-fill" type="button" aria-label="Put ${esc(e.word)} in the search box">${SV(IC.fill, 2.3)}</button>`}</div>`;
      }).join("")}</div>`;
    fitRecents();
    afterFonts(() => S.open && drawRecents());
  }
  // A recent word's line: word, type, tag. The type goes first, then the tag, before the word gets small;
  // a saying may then take up to three lines (the row's meaning line makes way), still never cut short.
  function fitRecents() {
    fitWords([...rec.querySelectorAll(".sx-row")].map((row) => {
      const b = row.querySelector(".sx-l1 b"), t = row.querySelector(".sx-l1 i"), tag = row.querySelector(".sx-l1 em");
      const tries = [{ min: 13 }, { min: 13, make: () => { t.style.display = "none"; } }];
      if (tag) tries.push({ min: 11, make: () => { tag.style.display = "none"; } });
      if (phrase(b)) tries.push(wrapTry(b, 3, 10, () => row.classList.add("sx-wrap")), { min: 5 });
      else tries.push({ min: 5 });
      return { el: b, tries };
    }));
  }
  function paintHeart(btn, id) {
    const on = keptAny(id), w = data.byId.get(id)?.word || "";
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-label", `${on ? "Saved" : "Save"} ${w}`);
  }
  // The heart saves the word the way the word page does: into Saved, with the heart's pop and burst;
  // a word already kept in one of your lists opens the My lists sheet instead.
  function heart(btn) {
    const id = Number(btn.closest(".sx-row").dataset.id), e = data.byId.get(id);
    if (!e) return;
    if (!isSaved(id) && keptAny(id)) { if (navigator.vibrate) navigator.vibrate(8); Lists.saveSheet(e, () => paintHeart(btn, id)); return; }
    const on = toggleSaved(id);
    paintHeart(btn, id);
    btn.classList.remove("pop", "drop"); void btn.offsetWidth; btn.classList.add(on ? "pop" : "drop");
    if (navigator.vibrate) navigator.vibrate(on ? [8, 40, 12] : 6);
    if (on && !S.focused && typeof Painted !== "undefined" && Painted.loved) Painted.loved(btn);
  }

  // ---- a little riddle: a word's clue from the game, its letters as tiles -----------------------
  // Words from the game's clues that are GRE words or have a memory picture, 5 to 9 letters, whose
  // clue never gives the word away; four a day, swiped through; never one whose answer is on screen
  // in the recent searches.
  let poolP = null;
  function askOf(clue, type) {
    const c = clue.trim().replace(/[.\s]+$/, ""), lc = c[0].toLowerCase() + c.slice(1), t = String(type).split(" ")[0];
    if (t === "n" && /^(a|an|the|something|someone|somebody|one|any|anything|people|those)\b/i.test(c)) return `What do you call ${lc}?`;
    if (t === "adj" && /^(someone|something|somebody|a person|people|things)\b/i.test(c)) return `Which word describes ${lc}?`;
    return `Which word means ${lc}?`;
  }
  function riddlePool() {
    return (poolP ??= Promise.all([Quiz.loadBank(), typeof Painted !== "undefined" ? Painted.load().catch(() => null) : null]).then(([bank]) => {
      const out = [], seen = new Set();
      for (const q of bank) {
        const w = q.word, lw = w.toLowerCase();
        if (!/^[A-Za-z]{5,9}$/.test(w) || seen.has(lw) || /\bsex/i.test(q.clue)) continue;
        const pic = typeof Painted !== "undefined" && Painted.pic(w);
        if (q.level < 2 && !pic) continue;
        if (q.clue.toLowerCase().includes(lw.slice(0, Math.max(4, w.length - 3)))) continue;
        const ask = askOf(q.clue, q.type);
        if (ask.length > 72) continue;
        seen.add(lw);
        out.push({ id: q.eid, word: w, ask });
      }
      return out;
    }).catch(() => (poolP = null, [])));
  }
  const R = { day: -1, set: [], at: 0, shown: {} };
  function drawRiddle() {
    if (!rid.firstChild) rid.innerHTML = `<div class="sx-card sx-rcard sx-wait"></div>`;   // its room is kept while the clues load
    riddlePool().then((pool) => {
      if (!S.open) return;
      const day = dayNo(), skip = new Set(S.recentWords);
      const set = seeded(pool, day * 7919 + 13).filter((r) => !skip.has(r.word.toLowerCase())).slice(0, 4);
      const same = R.day === day && set.map((r) => r.id).join() === R.set.map((r) => r.id).join();
      if (!same) { if (R.day !== day) R.shown = {}; R.day = day; R.set = set; R.at = Math.min(R.at, Math.max(0, set.length - 1)); }
      paintRiddle();
    });
  }
  function paintRiddle() {
    const r = R.set[R.at];
    if (!r) { rid.innerHTML = ""; return; }
    const n = Math.min(r.word.length, R.shown[r.id] || 1), done = n >= r.word.length;
    // (a bigger screen: arrows beside the dots, for a mouse)
    const nx = (d, t) => (big() && R.set.length > 1 ? `<button class="sx-rn" type="button" data-d="${d}" aria-label="${t}">${SV(d < 0 ? '<path d="m15 6-6 6 6 6"/>' : IC.chev, 2.4)}</button>` : "");
    rid.innerHTML = `<div class="sx-card sx-rcard" data-id="${r.id}">
      <div class="sx-rh"><span class="sx-rk">${SV(IC.bulb, 2.4)}A little riddle</span>${nx(-1, "The riddle before")}<span class="sx-dots" aria-hidden="true">${R.set.map((_, i) => `<i${i === R.at ? ' class="on"' : ""}></i>`).join("")}</span>${nx(1, "Another riddle")}</div>
      <div class="sx-q">${esc(r.ask)}</div>
      <div class="sx-rrow"><span class="sx-tiles" role="button" aria-label="Show one more letter"${r.word.length > 9 ? ` style="--tf:${Math.max(7, Math.floor(135 / r.word.length))}px"` : ""}>${[...r.word.toUpperCase()].map((c, i) => `<span${i < n ? ' class="on"' : ""}>${i < n ? c : ""}</span>`).join("")}</span>
        ${done ? `<a class="sx-show" data-press="0.94" href="#/word/${r.id}">Open</a>` : `<button class="sx-show" type="button" data-press="0.94">Show me</button>`}</div></div>`;
  }
  // a tap on the tiles shows one more letter; Show me shows them all, one after another
  function reveal(all) {
    const r = R.set[R.at];
    if (!r) return;
    const from = Math.min(r.word.length, R.shown[r.id] || 1), to = all ? r.word.length : Math.min(r.word.length, from + 1);
    if (to <= from) return;
    R.shown[r.id] = to;
    if (navigator.vibrate) navigator.vibrate(6);
    paintRiddle();
    rid.querySelectorAll(".sx-tiles span").forEach((t, i) => {
      if (i >= from && i < to) t.animate([{ transform: "scale(.5)", opacity: 0 }, { transform: "scale(1.15)", opacity: 1, offset: 0.6 }, { transform: "scale(1)" }],
        { duration: 380, delay: (i - from) * 70, easing: "cubic-bezier(.3,1.4,.5,1)", fill: "backwards" });
    });
  }
  // swipe the riddle sideways for another one
  function swipeRiddle(dir) {
    if (R.set.length < 2) return;
    const c = rid.querySelector(".sx-rcard"), W = c ? c.offsetWidth : 360;
    const go2 = () => {
      R.at = (R.at + dir + R.set.length) % R.set.length;
      paintRiddle();
      const n = rid.querySelector(".sx-rcard");
      n && n.animate([{ transform: `translate3d(${dir * W * 0.35}px,0,0)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, easing: FOSI });
    };
    if (!c) return go2();
    c.animate([{ transform: c.style.transform || "none", opacity: 1 }, { transform: `translate3d(${-dir * W * 0.5}px,0,0)`, opacity: 0 }], { duration: 160, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }).onfinish = go2;
  }

  // ---- curious words to try: painted words, three a day, as many as fit on one line --------------
  function drawCurious() {
    const head = `<div class="sx-ck">Curious words to try</div>`;
    if (typeof Painted === "undefined") return;
    Painted.load().then((pics) => {
      if (!S.open || !pics) return;
      const skip = new Set(S.recentWords), today = Painted.todayId && Painted.todayId();
      const words = seeded(Object.keys(pics).sort(), dayNo() * 31 + 7).map((w) => (data.byNorm.get(w) || [])[0])
        .filter((e) => e && e.id !== today && !skip.has(e.word.toLowerCase()) && e.word.length <= 11);
      if (big()) {   // (a bigger screen has room for their paintings, whole)
        cur.innerHTML = `<div class="sx-head"><h2>Curious words to try</h2></div><div class="sx-ccs">${words.slice(0, 3).map((e, i) => `<a class="sx-cc" data-press="0.98" href="#/word/${e.id}">${picHtml(e, i)}<span class="sx-tx"><b>${esc(e.word)}</b><i style="color:${tcol(i)}">${pos(e.type)}</i></span></a>`).join("")}</div>`;
        afterFonts(() => cur.querySelectorAll(".sx-tx b").forEach((b) => fitText(b, { min: 12 })));
        cur.querySelectorAll(".sx-tx b").forEach((b) => fitText(b, { min: 12 }));
        return;
      }
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.font = "600 15px Outfit";
      let room = (L.clientWidth || innerWidth) - 28;
      const pick = [];
      for (const e of words) {
        const wd = ctx.measureText(e.word).width + 51 + 0.2 * e.word.length + (pick.length ? 8 : 0);
        if (wd <= room) { pick.push(e); room -= wd; }
        if (pick.length === 3 || room < 90) break;
      }
      const DOT = ["#FF8FB1", "#FFC24B", "#7BE0A0"];
      cur.innerHTML = pick.length ? head + `<div class="sx-chips">${pick.map((e, i) => `<a class="sx-chip" data-press="0.95" href="#/word/${e.id}"><i style="background:${DOT[i]}">${SV(IC.sparkle, 0)}</i>${esc(e.word)}</a>`).join("")}</div>` : "";
    }).catch(() => {});
  }

  // ---- opening and closing the layer -------------------------------------------------------------
  /* Shows the screen. Called straight from the tap on a search button (focus: true, inside touchend), and
     by the router's search page. The box itself is never drawn again, so a focus made by the tap stays. */
  function openLayer(o = {}) {
    if (S.closeWatch) { S.closeWatch(); S.closeWatch = null; }
    const was = S.open;
    if (!was) {
      S.open = true;
      if (o.fresh) input.value = "";
      L.classList.remove("rest", "gone");
      L.setAttribute("aria-hidden", "false");
      L.querySelectorAll(".sx-top [tabindex]").forEach((el) => el.removeAttribute("tabindex"));
      document.documentElement.classList.add("sx-on");
      S.drawnQ = null;
      try { paint(); } catch (err) { console.error(err); }
      if (data.index) {
        drawRecents(); drawRiddle(); drawCurious();
        if (!picsIn()) Painted.load().then(() => { if (S.open) drawRecents(); }).catch(() => {});
      }
      scroller.scrollTop = 0;
    }
    if (o.query != null && o.query !== input.value) input.value = o.query;
    if (o.focus) {
      input.focus({ preventScroll: true });
      S.focused = document.activeElement === input;
      holdStill();
    }
    render(!was);
  }
  function hideLayer() {
    S.open = false; S.closeWatch = null; S.pushed = false;
    closePeek(true);
    if (document.activeElement === input) input.blur();
    L.classList.add("rest");
    L.setAttribute("aria-hidden", "true");
    L.querySelectorAll(".sx-top input, .sx-top button").forEach((el) => el.setAttribute("tabindex", "-1"));
    document.documentElement.classList.remove("sx-on");
    setTimeout(() => {          // once it has faded: let go of what it drew (the typed words stay)
      if (S.open) return;
      L.classList.add("gone");  // (the bar keeps its frosted glass until then: dropping it as the fade began made the bar pop clear)
      for (const el of [bandEl, rec, rid, cur, res, dockEl]) el.innerHTML = "";
      S.drawnQ = null;
      S.scenes.forEach((u) => u && URL.revokeObjectURL(u)); S.scenes = [];
    }, 400);
  }
  // Leaving the Search page: the screen stays over the old page until the next one has drawn, then fades.
  function leaveRoute() {
    if (!S.open) return;
    S.keep = { q: input.value, y: scroller.scrollTop };
    if (document.activeElement === input) input.blur();
    const app = document.getElementById("app");
    let done = false, mo2 = null;
    const stop = () => { done = true; mo.disconnect(); mo2 && mo2.disconnect(); clearTimeout(t); };
    const finish = () => { if (done) return; stop(); requestAnimationFrame(() => { if (S.closeWatch === stop) hideLayer(); }); };
    const t = setTimeout(finish, 2500);
    const watchView = (v) => { if (v.childElementCount) return finish(); mo2 = new MutationObserver(() => { if (v.childElementCount) finish(); }); mo2.observe(v, { childList: true }); };
    const mo = new MutationObserver((ms) => {
      for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && n.classList.contains("view")) { mo.disconnect(); watchView(n); return; }
    });
    mo.observe(app, { childList: true });
    S.closeWatch = stop;
  }
  // The router's search page: under the screen, a plain page in the hour's colour (its colour also sets
  // the strip under the clock). A search link with words in it (#/search/<words>) shows their results.
  function page(view, q = "") {
    const P = Sky.full();
    view.classList.add("sxhost");
    view.dataset.top = P.gs[0];
    view.style.background = P.gs[0];
    if (!S.open || S.closeWatch) {
      openLayer({ query: q || null, focus: !S.open && (!q || big()) && !touchKeyboard() });
      if (big() && S.keep && S.keep.q === input.value) scroller.scrollTop = S.keep.y;
    }
    else if (q && q !== input.value) { input.value = q; render(); }
    // the window crossed from one size to another (wide.js draws the page again): so does this screen
    if (S.kind !== kindNow()) { paint(); rid.innerHTML = cur.innerHTML = ""; drawRecents(); drawRiddle(); drawCurious(); render(true); }
    S.pushed = !!(history.state && history.state.s);
    view.cleanupSearch = leaveRoute;
  }
  // iPhone may still slide the page up as the keyboard opens: for a moment, keep it where it was, so the
  // bar stays on the sky under the clock.
  function holdStill() {
    const vv = window.visualViewport, until = performance.now() + 1500;
    const back = () => {
      if (performance.now() > until || document.activeElement !== input) {
        removeEventListener("scroll", back);
        if (vv) { vv.removeEventListener("resize", back); vv.removeEventListener("scroll", back); }
        return;
      }
      if (scrollY !== 0 || (vv && vv.offsetTop !== 0)) scrollTo(0, 0);
    };
    addEventListener("scroll", back, { passive: true });
    if (vv) { vv.addEventListener("resize", back); vv.addEventListener("scroll", back); }
    setTimeout(back, 120); setTimeout(back, 350); setTimeout(back, 700);
  }

  // ---- the search buttons (the dock's, and any plain link to #/search/) ------------------------
  /* The tap is handled in its own touchend (capture, not passive): it shows the screen and focuses the real
     box right there, which is what lets iPhone open the keyboard; preventDefault stops the late click and
     stopPropagation keeps the app's quick-tap handler from opening the link a second time. Only then does
     the address change; the router's search page finds the screen already open and leaves the box alone.
     A mouse or keyboard uses the click. */
  const SEL = 'a.srch, a[href="#/search/"], a[href="#/search"]';
  let tap0 = null, launched = 0;
  function launch() {
    launched = performance.now();
    openLayer({ focus: true, fresh: !S.open });
    if (!isSearchHash()) location.hash = "#/search/";
  }
  document.addEventListener("touchstart", (ev) => {
    const a = ev.touches.length === 1 && ev.target.closest && ev.target.closest(SEL);
    tap0 = a ? { a, x: ev.touches[0].clientX, y: ev.touches[0].clientY, at: performance.now() } : null;
  }, { capture: true, passive: true });
  document.addEventListener("touchmove", (ev) => {
    if (tap0 && Math.hypot(ev.touches[0].clientX - tap0.x, ev.touches[0].clientY - tap0.y) > 12) tap0 = null;
  }, { capture: true, passive: true });
  document.addEventListener("touchcancel", () => { tap0 = null; }, true);
  document.addEventListener("touchend", (ev) => {
    const t = tap0; tap0 = null;
    if (!t || !t.a.isConnected || performance.now() - t.at > 800) return;
    if (typeof shareSettling === "function" && shareSettling()) return;
    ev.preventDefault();
    ev.stopPropagation();
    launch();
  }, { capture: true, passive: false });
  document.addEventListener("click", (ev) => {
    const a = ev.target.closest && ev.target.closest(SEL);
    if (!a || ev.defaultPrevented) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (performance.now() - launched < 800) return;   // (the click a touch may still send)
    launch();
  }, true);

  // ---- the screen's own taps ----------------------------------------------------------------------
  // Typing takes a step in history (on the Search page), so the phone's Back clears the words first.
  function typed() {
    if (input.value && !S.pushed && isSearchHash()) { history.pushState({ ...(history.state || {}), s: 1 }, ""); S.pushed = true; }
    render();
  }
  input.addEventListener("focus", () => { S.focused = true; if (S.open) render(); kbRoom(); });
  input.addEventListener("blur", () => { S.focused = false; setTimeout(() => S.open && render(), 0); kbRoom(); });
  input.addEventListener("input", typed);
  // How much of the screen the keyboard covers (the part of the layer under it), kept as room under the
  // last words so that, keyboard up, the page still scrolls all the way to the curious words.
  const vv = window.visualViewport;
  function kbRoom() {
    const k = vv && S.focused ? Math.max(0, Math.round(L.getBoundingClientRect().bottom - (vv.offsetTop + vv.height))) : 0;
    L.style.setProperty("--sxkb", k + "px");
  }
  if (vv) vv.addEventListener("resize", kbRoom);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !big()) { e.preventDefault(); input.blur(); } });
  /* A keyboard on a bigger screen (24 Dec 2026): the arrows walk over the cards on screen (the results, or the recent
     and curious words) and Enter opens the marked one, or the best match when none is marked. Esc clears the words
     first, then leaves Search. Any letter typed goes to the box, wherever the last click was. */
  let sel = null;
  function pick(a) {
    if (sel) sel.classList.remove("sx-sel");
    sel = a || null;
    if (!sel) return;
    sel.classList.add("sx-sel");
    const r = sel.getBoundingClientRect(), top = 116, foot = innerHeight - 24;
    const by = r.top < top ? r.top - top : r.bottom > foot ? Math.min(r.bottom - foot, r.top - top) : 0;
    if (by) scroller.scrollBy({ top: by, behavior: "smooth" });
  }
  function step(key) {
    const typing = S.mode === "typing", list = [...L.querySelectorAll(typing ? ".sx-res a.rlink" : ".sx-rec a.sx-rl, .sx-cur a.sx-cc")].filter((a) => a.offsetParent);
    if (!list.length) return false;
    if (!sel || !sel.isConnected) { if (key !== "ArrowDown") return false; pick(list[0]); return true; }
    const top = typing && res.querySelector(".top a.rlink"), rest = list.filter((a) => a !== top), ahead = key === "ArrowDown" || key === "ArrowRight";
    if (sel === top) { if (!ahead) pick(null); else if (rest[0]) pick(rest[0]); return true; }
    // the nearest card that way: straight on first, then the least to the side
    const at = (a) => { const r = a.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = at(sel), up = key === "ArrowUp" || key === "ArrowDown", sign = ahead ? 1 : -1;
    let best = null, cost = Infinity;
    for (const a of rest) {
      if (a === sel) continue;
      const [ax, ay] = at(a), on = sign * (up ? ay - y : ax - x), off = Math.abs(up ? ax - x : ay - y);
      if (on < 12 || (!up && off > 60)) continue;
      const c = on + off * 2; if (c < cost) { cost = c; best = a; }
    }
    if (best) pick(best); else if (!ahead && top) pick(top);
    return true;
  }
  document.addEventListener("keydown", (e) => {
    if (!S.open || !big() || pk || e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || document.querySelector(".sheetover, .pover")) return;
    const k = e.key, t = e.target, inBox = t === input;
    if (!inBox && t.closest && t.closest("input, textarea, select, #wside")) return;
    if (/^Arrow/.test(k)) { if (step(k)) e.preventDefault(); return; }
    if (k === "Enter") {
      if (!inBox && t.closest && t.closest("a, button")) return;          // (a button reached with Tab does its own work)
      const a = sel && sel.isConnected ? sel : touchKeyboard() ? null : res.querySelector("a.rlink");
      e.preventDefault();
      if (a) a.click(); else input.blur();
    } else if (k === "Escape") {
      e.preventDefault();
      if (!input.value) return void appBack();
      if (S.pushed) history.back(); else leave();
      setTimeout(() => S.open && !touchKeyboard() && input.focus({ preventScroll: true }), 80);
    } else if (!inBox && k.length === 1 && k !== " " && k !== "/") input.focus({ preventScroll: true });
  });
  function leave() { input.value = ""; input.blur(); S.focused = false; render(); }
  addEventListener("popstate", () => {
    if (!S.open || !isSearchHash()) return;
    if (S.pushed && !(history.state && history.state.s)) { S.pushed = false; leave(); }
  });
  // the round close button: the keyboard goes and the typed words with it (the screen stays, keyboard down)
  const xBtn = $(".sx-x"), clrBtn = $(".sx-clr"), dieBtn = $(".sx-die");
  for (const b of [xBtn, clrBtn]) b.addEventListener("pointerdown", (e) => e.preventDefault());
  xBtn.addEventListener("click", () => { if (navigator.vibrate) navigator.vibrate(8); if (S.pushed) history.back(); else leave(); });
  // ✕ in the bar clears the words (the keyboard stays, or comes)
  clrBtn.addEventListener("click", () => {
    if (navigator.vibrate) navigator.vibrate(8);
    clrBtn.animate([{ transform: "rotate(0)" }, { transform: "rotate(90deg)" }], { duration: 300, easing: FOSI });
    input.value = "";
    input.focus({ preventScroll: true });
    render();
  });
  // the die: a surprise word
  dieBtn.addEventListener("click", () => {
    if (navigator.vibrate) navigator.vibrate(8);
    const wasUp = document.activeElement === input;
    input.blur();
    setTimeout(() => go("#/random"), wasUp ? 200 : 0);
  });
  // Opening a word from the screen: the keyboard goes first. A word picked from the results or the recent
  // searches comes back in the daily review.
  L.addEventListener("click", (e) => {
    const t = e.target;
    const fill = t.closest(".sx-fill");
    if (fill) {
      e.preventDefault(); e.stopPropagation();
      const w = data.byId.get(Number(fill.closest(".sx-row").dataset.id));
      if (w) { input.value = w.word; input.focus({ preventScroll: true }); typed(); }
      return;
    }
    const rn = t.closest(".sx-rn");
    if (rn) { swipeRiddle(Number(rn.dataset.d)); return; }
    const h = t.closest(".sx-heart");
    if (h) { e.preventDefault(); e.stopPropagation(); heart(h); return; }
    const show = t.closest("button.sx-show");
    if (show) { reveal(true); return; }
    if (t.closest(".sx-tiles")) { reveal(false); return; }
    const a = t.closest("a[href^='#/word/']");
    if (!a) return;
    if (a.matches(".rlink, .sx-rl")) Review.addId(Number(a.getAttribute("href").split("/").pop()));
    if (document.activeElement === input) {
      e.preventDefault();
      input.blur();
      setTimeout(() => go(a.getAttribute("href")), 200);
    }
  });
  // (buttons in the lists keep the keyboard where it is)
  L.addEventListener("pointerdown", (e) => { if (e.target.closest(".sx-fill, .sx-heart")) e.preventDefault(); });
  // a tap on the page outside the bar puts the keyboard away (and shows the riddle and curious words)
  let p0 = null;
  scroller.addEventListener("pointerdown", (e) => { p0 = { x: e.clientX, y: e.clientY }; });
  scroller.addEventListener("pointerup", (e) => {
    const d = p0; p0 = null;
    if (!d || !S.focused || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return;
    if (e.target.closest("a, button, [role='button'], input")) return;
    input.blur();
  });
  // the riddle card follows a sideways swipe; let go past a little way and the next riddle comes
  let sw = null;
  rid.addEventListener("pointerdown", (e) => {
    const c = e.target.closest(".sx-rcard");
    if (!c || e.button || e.target.closest(".sx-show, .sx-rn")) return;
    sw = { c, x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, on: false };
  });
  rid.addEventListener("pointermove", (e) => {
    if (!sw) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (!sw.on) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; }
      if (Math.abs(dx) < 10) return;
      sw.on = true;
      try { sw.c.setPointerCapture(e.pointerId); } catch (_) { /* fine */ }
    }
    sw.dx = dx;
    sw.c.style.transform = `translate3d(${dx * 0.9}px,0,0) rotate(${dx * 0.012}deg)`;
  });
  const swEnd = () => {
    const s = sw; sw = null;
    if (!s || !s.on) return;
    const fast = Math.abs(s.dx) / Math.max(1, performance.now() - s.t) > 0.5;
    if (Math.abs(s.dx) > 60 || (fast && Math.abs(s.dx) > 24)) swipeRiddle(s.dx < 0 ? 1 : -1);
    else s.c.animate([{ transform: s.c.style.transform }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.3,1.3,.5,1)" }).onfinish = () => { s.c.style.transform = ""; };
    // a swipe is never also a tap on the tiles
    const eat = (c) => { c.preventDefault(); c.stopPropagation(); };
    addEventListener("click", eat, { capture: true, once: true });
    setTimeout(() => removeEventListener("click", eat, { capture: true }), 60);
  };
  rid.addEventListener("pointerup", swEnd);
  rid.addEventListener("pointercancel", () => { if (sw && sw.on) swEnd(); else sw = null; });
  // the round arrow at the end of a long meaning lifts the card into the big card
  L.onGistTap = (g) => {
    const a = g && g.closest("a.rlink");
    const e = a && data.byId.get(Number(a.getAttribute("href").split("/").pop()));
    if (!e || pk) return;
    if (navigator.vibrate) navigator.vibrate(8);
    if (document.activeElement === input) { input.blur(); setTimeout(() => openPeek(L, S.P, e), 230); }   // the keyboard goes first
    else openPeek(L, S.P, e);
  };
  let lastW = innerWidth;
  addEventListener("resize", () => {
    if (!S.open || !S.P) return;
    drawBand(S.P);
    if (innerWidth !== lastW) { lastW = innerWidth; drawRecents(); if (input.value.trim()) render(true); }
  });
  // (the type's italic is measured beside the words: have it in before the screen first opens)
  if (document.fonts) document.fonts.load('italic 400 14px "Outfit SX"').catch(() => {});

  return { box, attach, closestWords, spellingForm, page, open: openLayer, look: noteLook, layer: () => L, peek: openPeek, unpeek: closePeek };
})();
