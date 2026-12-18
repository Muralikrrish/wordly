// Painted world (Dec 2026): the home page shows the day's word with its memory picture,
// caption, pronunciation, the preview in full (daily words are picked to fit six lines on
// an iPhone) and "Read the story" right under it, in the picture's own colour.
const Painted = (() => {
  let pics = null, daily = null;
  // A list that fails to arrive (weak signal as the app opens) stays null, so the next screen
  // asks again. It used to be kept as an empty list, which showed the old Home until the app
  // was closed (owner's bug, 18 Dec 2026). Both lists are also kept on the phone by sw.js.
  const get = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
  const load = async () => {
    [pics, daily] = await Promise.all([pics ?? get("data/pics.json").catch(() => null),
      daily ?? get("data/daily.json").catch(() => null)]);
    return pics || {};
  };
  // Daily words (data/daily.json): day 0 is the start date, then one word a day in a fixed
  // order. dayId(1) is yesterday's word; null before the start date.
  const dayNo = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  function dayId(back = 0) {
    if (!daily || !daily.ids.length) return null;
    const n = dayNo() - dayNo(new Date(daily.start + "T00:00")) - back;
    return n < 0 ? null : daily.ids[n % daily.ids.length];
  }
  const pic = (word) => pics && pics[word.toLowerCase()];
  // How many days back this word was the word of the day (its latest turn), or null.
  function dayOf(id) {
    for (let b = 0; b < 8000; b++) { const x = dayId(b); if (x == null) return null; if (x === id) return b; }
    return null;
  }
  const svg = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IC = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    heart: '<path d="M12 20s-7-4.4-9.2-8.6C1.2 8.3 3 4.5 6.6 4.5c2.1 0 3.4 1.2 5.4 3.3 2-2.1 3.3-3.3 5.4-3.3 3.6 0 5.4 3.8 3.8 6.9C19 15.6 12 20 12 20z"/>',
    share: '<path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M7 11H5v10h14V11h-2"/>',
    down: '<path d="m6 9 6 6 6-6"/>', up: '<path d="M12 19V5m0 0-6 6m6-6 6 6"/>', dnar: '<path d="M12 5v14m0 0-6-6m6 6 6-6"/>', chev: '<path d="m9 6 6 6-6 6"/>',
    book: '<path d="M4 5.5c3-1 6-.5 8 1.5 2-2 5-2.5 8-1.5V18c-3-1-6-.5-8 1.5-2-2-5-2.5-8-1.5zM12 7v12.5"/>',
    home: '<path d="M4 11 12 4l8 7v8.5a1 1 0 0 1-1 1h-4.5V15h-5v5.5H5a1 1 0 0 1-1-1z"/>',
    explore: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    saved: '<path d="M4.5 4h3.5v16H4.5zM10 4h3.5v16H10z"/><path d="m15.6 5.2 3.3-.9 3.6 14.9-3.3.9z"/>',   // the Library: books on a shelf (13 Dec 2026)
    menu: '<path d="M4 7h16M4 12h11M4 17h16"/>',   // the side menu (the Library's old menu button's three lines)
  };
  const WAVE = '<svg viewBox="0 0 384 34" preserveAspectRatio="none"><path d="M0 10 C70 32 140 2 200 18 S330 34 384 6 V34 H0Z" style="fill:var(--pg0,#2B1B54)"/></svg>';

  // Bottom bar: Home · Game · Search (raised) · Review · Library ("Saved" became the Library, 13 Dec 2026;
  // its link keeps the class "saved": the word page swaps it for Save, and a saved word's heart flies into it).
  // Liquid glass with each page's name under its icon (user's pick, 12 Dec 2026). Game and Sky carry their counts.
  function counts() {
    let q = {}; try { q = Quiz.summarize(); } catch (e) {}
    return { game: q && q.ready && !q.dailyResult ? Math.max(0, (q.dailySize || 10) - (q.dailyAnswered || 0)) : 0,
             sky: Review.dueCount() };
  }
  function dock(on) {
    const n = counts(), dot = (k) => (k ? `<i>${k}</i>` : "");
    const a = (h, k, t, extra = "") => `<a href="${h}" aria-label="${t}" class="${k}${k === on ? " on" : ""}" data-press>${svg(IC[k], 2.1)}<b>${t}</b>${extra}</a>`;
    return `<nav class="dock5">${a("#/", "home", "Home")}${a("#/quiz", "bolt", "Game", dot(n.game))}` +
      `<a href="#/search/" aria-label="Search" class="srch${on === "search" ? " on" : ""}" data-press>${svg(IC.search, 2.3)}</a>` +
      `${a("#/review", "star", "Review", dot(n.sky))}${a("#/library", "saved", "Library")}</nav>`;
  }

  // (The search button's tap is handled in search.js: the Search screen is always in the page, and
  // the tap focuses its real box inside the touch itself, so iPhone opens the keyboard. 13 Dec 2026.)

  // The day's little calendar page beside the word: TODAY / weekday, the date, the month.
  function leaf(back) {
    const d = new Date(); d.setDate(d.getDate() - back);
    const f = (o) => d.toLocaleDateString("en-US", o);
    return `<div class="ph-leaf${back ? "" : " td"}" aria-label="${back ? f({ weekday: "long", month: "long", day: "numeric" }) : "Today"}">` +
      `<b>${back ? f({ weekday: "short" }).toUpperCase() : "TODAY"}</b><span>${d.getDate()}</span><i>${f({ month: "short" }).toUpperCase()}</i></div>`;
  }
  // One poster: the word's picture, caption, word, pronunciation, meaning and story button.
  // The button opens the word page at the TOP (full definition first, story card below it):
  // the user's choice, 12 Dec 2026; never jump straight to the story.
  // Every poster after today's carries a small tab at its top left, "Yesterday · word" in its own colour, which
  // shows above the bar when today's poster lifts or moves (user's pick B, 12 Dec 2026: no white pill behind the glass).
  function inkFor(c) {
    const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})/i.exec(String(c || ""));
    if (!m) return "#FFFFFF";
    const [r, g, b] = [m[1], m[2], m[3]].map((x) => parseInt(x, 16));
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.6 ? "#2B1B54" : "#FFFFFF";
  }
  // The strip under the clock (owner, 15 Dec 2026: no blur on top): the painting's own top colour (p[3]), and
  // behind the clock that colour deepened, or lightened by day, just enough for the clock to read clearly.
  // The clock is white unless the page asked iOS for a dark one (index.html: "default" by day).
  function strip(p) {
    const c = /^#[\da-f]{6}$/i.test(p[3] || "") ? p[3] : /^#[\da-f]{6}$/i.test(p[2] || "") ? p[2] : "#2B1B54";
    if (typeof Sky === "undefined" || !Sky.con) return [c, c];
    const m = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    const ink = m && m.getAttribute("content") === "default" ? "#000000" : "#FFFFFF", to = ink === "#000000" ? "#FFFFFF" : "#0E1030";
    // (a dark clock asks a little more: an older day's poster lies under the shadow of the day before it)
    let x = c;
    const need = ink === "#000000" ? 5.2 : 4.5;
    for (let k = 1; k <= 20 && Sky.con(x, ink) < need; k++) x = Sky.mixc(c, to, k / 20);
    return [c, x];
  }
  function poster(entry, seed, p, ex, back, idx, more) {
    const word = entry.word, story = ex && ex.stories && ex.stories[entry.id];
    const href = `#/word/${entry.id}?c=${seed}${back ? "" : "&w=1"}`, top = strip(p);
    // (.ph-glow: the strip under the clock, in the painting's own top colour)
    return `<section class="ph" style="z-index:${500 - idx};--pc:${p[2]};--ptop:${top[0]};--ptop1:${top[1]}" data-id="${entry.id}" data-back="${back}" data-href="${href}">
      <div class="ph-glow" aria-hidden="true"></div><div class="ph-lid" aria-hidden="true"></div>
      <a class="ph-pic" href="${href}"><img src="data/pics/${p[0]}.webp" alt=""${idx > 1 ? ' loading="lazy"' : ""}>${WAVE}</a>
      <div class="ph-cap"><span>${p[1]}</span></div>
      <i class="ph-sp"></i><div class="ph-wrow"><a class="ph-word" href="${href}">${esc(word)}</a>${leaf(back)}</div>
      <i class="ph-sp"></i><div class="ph-row"><span class="ph-sayslot"></span>
        <span class="ph-acts"><button class="ph-act heart${isSaved(entry.id) ? " on" : ""}" aria-label="Save">${svg(IC.heart)}</button>
        <button class="ph-act share" aria-label="Share">${svg(IC.share)}</button></span></div>
      <i class="ph-sp"></i><a class="ph-prev" href="${href}">${esc(entry.preview || "")}</a>
      <i class="ph-sp"></i><a class="ph-story" href="${href}" style="background:${p[2]};box-shadow:0 6px 18px ${p[2]}55" data-press="0.98">
        <span class="bk">${svg(IC.book)}</span><span>Read the story of ${esc(word.toLowerCase())}</span>${svg(IC.chev)}</a>
      <i class="ph-sp"></i>${idx > 0 ? `<div class="ph-tab" style="background:${p[2]};color:${inkFor(p[2])}" aria-hidden="true">${svg(IC.up, 2.4)}<span>${idx === 1 ? "Yesterday" : "Earlier"} \u00b7 <b>${esc(word)}</b></span></div>` : ""}
    </section>`;
  }

  // The pictures Home has shown stay decoded in memory, so coming back from a word page
  // shows them in the same frame instead of loading them again (user, 12 Dec 2026).
  let sayOwner = null;                        // the say-it button last tapped (only it moves while the word is said)
  const KEEP = new Map(), PIN = new Map();   // PIN: today's picture, never let go
  function keepPic(src) {
    if (KEEP.has(src)) { const im = KEEP.get(src); KEEP.delete(src); KEEP.set(src, im); return; }
    const im = new Image(); im.decoding = "async"; im.src = src; im.decode?.().catch(() => {});
    KEEP.set(src, im);
    while (KEEP.size > 10) KEEP.delete(KEEP.keys().next().value);
  }
  window.__keepPic = keepPic;
  // Saving a word with the heart (user, 12 Dec 2026: it needs real attention): the heart fills
  // and pops, a ring and a few sparks burst from it, and a little heart flies down into the
  // Saved tab, which bumps as it lands, so you see where the word went.
  function loved(btn) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = btn.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const col = getComputedStyle(btn).color, layer = document.createElement("div");
    layer.className = "lovefx"; document.body.appendChild(layer);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2, d = 26 + (i % 2) * 8, s = document.createElement("i");
      s.style.cssText = `left:${cx}px;top:${cy}px;background:${i % 2 ? "#FFC24B" : col}`;
      layer.appendChild(s);
      s.animate([{ transform: "translate(-50%,-50%) scale(.4)", opacity: 1 },
        { transform: `translate(calc(-50% + ${(Math.cos(a) * d).toFixed(1)}px), calc(-50% + ${(Math.sin(a) * d).toFixed(1)}px)) scale(1)`, opacity: 1, offset: 0.6 },
        { transform: `translate(calc(-50% + ${(Math.cos(a) * (d + 8)).toFixed(1)}px), calc(-50% + ${(Math.sin(a) * (d + 8)).toFixed(1)}px)) scale(.2)`, opacity: 0 }],
        { duration: 560, delay: 60, easing: "cubic-bezier(.2,.7,.3,1)", fill: "backwards" });
    }
    const tab = document.querySelector(".dock5 .saved");
    const done = () => setTimeout(() => layer.remove(), 700);
    if (!tab) return done();
    const t = tab.querySelector("svg").getBoundingClientRect(), tx = t.left + t.width / 2, ty = t.top + t.height / 2;
    const h = document.createElement("b");
    h.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22"><path fill="${col}" d="${IC.heart.match(/ d="([^"]+)"/)[1]}"/></svg>`;
    h.style.cssText = `left:${cx}px;top:${cy}px`;
    layer.appendChild(h);
    // a soft arc: up a little first, then down and across into the tab
    const pts = [], lift = Math.min(90, Math.abs(tx - cx) * 0.6 + 40);
    for (let k = 0; k <= 8; k++) {
      const u = k / 8, x = (1 - u) * (1 - u) * cx + 2 * u * (1 - u) * ((cx + tx) / 2) + u * u * tx,
        y = (1 - u) * (1 - u) * cy + 2 * u * (1 - u) * (Math.min(cy, ty) - lift) + u * u * ty;
      pts.push({ transform: `translate(calc(-50% + ${(x - cx).toFixed(1)}px), calc(-50% + ${(y - cy).toFixed(1)}px)) scale(${(1.1 - 0.45 * u).toFixed(3)})`, opacity: u > 0.9 ? 0 : 1 });
    }
    h.animate(pts, { duration: 760, delay: 140, easing: "cubic-bezier(.45,0,.35,1)", fill: "backwards" }).onfinish = () => {
      h.remove();
      tab.animate([{ transform: "scale(1)" }, { transform: "scale(1.22) translateY(-3px)", color: col }, { transform: "scale(1)" }],
        { duration: 420, easing: "cubic-bezier(.3,1.6,.5,1)" });
      done();
    };
  }
  // Home: today's poster, and swiping up goes back through the earlier days' words.
  async function home(view, entry, seed, p, ex, byId) {
    const today = dayNo(), days = [[entry, p, 0, seed]];
    for (let b = 1; b < 8000; b++) {
      const id = dayId(b); if (id == null) break;
      const e = byId(id), q = e && pic(e.word);
      if (q) days.push([e, q, b, (((today - b) % 10) + 10) % 10]);
    }
    const E = new Map(days.map((d) => [d[0].id, d[0]])), offs = [];
    // The side menu's button, back in the picture's top left corner (the owner's pick "Home menu D",
    // 14 Dec 2026): the bottom bar's glass, a little thicker so it reads on any painting; it stays put
    // while the posters slide. (It was the third round button beside the heart and share, idea B.)
    view.innerHTML = `<div class="pw-feed"></div><button class="pwmenu" aria-label="Menu" data-press="0.92">${svg(IC.menu, 2.3)}</button>${dock("home")}`;
    onTap(view.querySelector(".pwmenu"), () => Menu.open());
    // The colours of the hour under each picture (Design A, user's pick 12 Dec 2026): the page
    // carries the sky's colours down; dark text by day, white at night; the bottom bar to match.
    const P = typeof Sky !== "undefined" && Sky.hour ? Sky.hour() : null;
    if (P) {
      const lt = !P.dark, ink = P.ink, a = Sky.rgba;
      const V = { "--pg0": P.g[0], "--pg1": P.g[1], "--pg2": P.g[2], "--pink": ink,
        "--pmut": lt ? Sky.mixc(ink, P.g[1], 0.22) : "#EBD9EE", "--pcapb": lt ? P.acc : "#FFD36E",
        "--ppill": lt ? a(ink, 0.08) : "#ffffff1f", "--ppill2": lt ? a(ink, 0.16) : "#ffffff38", "--pheart": lt ? "#E0456A" : "#FF8A9E",
        "--pleafsh": lt ? a(ink, 0.28) : "#0007", "--pshadow": lt ? a(ink, 0.2) : "#0006",
        "--wlit": lt ? P.acc : "#FFD36E", "--wglow": lt ? a(P.acc, 0.35) : "rgba(255,200,80,.65)",
        ...Sky.glass(!lt, ink, P.acc),
        // (the menu button's thicker glass: milky white by day, a deep tinted glass at night)
        "--pmg1": lt ? "rgba(255,255,255,.84)" : "rgba(24,26,66,.62)", "--pmg2": lt ? "rgba(255,255,255,.64)" : "rgba(24,26,66,.46)" };
      for (const k in V) view.style.setProperty(k, V[k]);
      document.documentElement.style.setProperty("--pwhome", P.g[1]);
      view.classList.toggle("phn", !!P.dark);   // (night)
    }
    const feed = view.querySelector(".pw-feed");
    let shown = 0;
    const more = (k) => {
      const from = shown; shown = Math.min(days.length, shown + k);
      feed.insertAdjacentHTML("beforeend", days.slice(from, shown).map((d, i) =>
        poster(d[0], d[3], d[1], ex, d[2], from + i, from + i < days.length - 1)).join(""));
      for (const sec of [...feed.children].slice(from)) wire(sec, E.get(+sec.dataset.id), sec.dataset.href, offs);
      for (const d of days.slice(from, shown)) keepPic(`data/pics/${d[1][0]}.webp`);
    };
    more(3);
    view.querySelector(".dock5 .home").addEventListener("click", (ev) => {
      if (feed.scrollTop > 2) { ev.preventDefault(); feed.classList.add("back"); feed.scrollTo({ top: 0, behavior: "smooth" }); }
    });
    // The swipe pill waits behind the glass bar; it shows only while the pages move, so it is
    // never a blur behind the glass at rest.
    // Each later poster's "Yesterday" tab fades by where it is (owner, 16 Dec 2026: it lingered under the clock
    // after each swipe, when it faded only once the posters had stopped): gone before it reaches the strip under
    // the clock, back once it is below it. painted.css does this on the scroll timeline; this is the same fade by
    // hand where scroll timelines are missing.
    const TL = !!(window.CSS && CSS.supports && CSS.supports("animation-timeline: view()"));
    let satPx = null;
    const fadeTabs = () => {
      if (TL || !feed.firstElementChild) return;
      if (satPx == null) satPx = parseFloat(getComputedStyle(feed.firstElementChild).paddingTop) - 8;
      const t = feed.scrollTop, h = feed.clientHeight;
      for (const sec of feed.children) {
        const d = sec.offsetTop - t, tab = d > -h && d < h * 1.2 && sec.querySelector(".ph-tab");
        if (!tab) continue;
        const th = tab.offsetHeight || 1, y = d + tab.offsetTop;
        tab.style.opacity = Math.max(0, Math.min(1, (y - (satPx + 48 - th)) / th)).toFixed(3);
      }
    };
    fadeTabs();
    let still = 0, held = false;
    const settle = () => { clearTimeout(still); still = setTimeout(() => { if (!held) feed.classList.remove("moving"); }, 160); };
    feed.addEventListener("scroll", () => {
      if (shown < days.length && feed.scrollTop + feed.clientHeight * 2.5 > feed.scrollHeight) more(3);
      fadeTabs();
      feed.classList.add("moving"); settle();
    }, { passive: true });
    feed.addEventListener("touchstart", () => { held = true; }, { passive: true });
    for (const ev of ["touchend", "touchcancel"]) feed.addEventListener(ev, () => { held = false; settle(); }, { passive: true });
    // The pill between two words says which way you're going: swiping up, "Swipe up for earlier
    // words"; coming back down, "Swipe down for today's word" (user, 12 Dec 2026). The way is set
    // by the finger's first move and kept while the page glides and settles, so it never flickers.
    let y0 = null, last = feed.scrollTop, touching = false;
    const goingBack = (b) => feed.classList.toggle("back", b);
    feed.addEventListener("touchstart", () => { touching = true; y0 = feed.scrollTop; }, { passive: true });
    for (const ev of ["touchend", "touchcancel"]) feed.addEventListener(ev, () => { touching = false; }, { passive: true });
    feed.addEventListener("scroll", () => {
      const t = feed.scrollTop;
      if (touching && Math.abs(t - y0) > 4) goingBack(t < y0);
      else if (y0 == null && Math.abs(t - last) > 4) goingBack(t < last);   // mouse wheel or keys
      last = t;
    }, { passive: true });
    // Safari's bars take the page's own colour on Home.
    const tc = document.querySelector('meta[name="theme-color"]'), was = tc.getAttribute("content");
    // Under the clock: the page's own colour of the hour, the same as the band above the picture
    // (Design A, user's pick 12 Dec: no glow, no fade, the picture's top corners rounded).
    const top = P ? P.g[0] : days[0][1][2] || "#2B1B54";
    tc.setAttribute("content", top);
    view.dataset.top = top;                                   // (the router sets the bar from this after each page)
    document.documentElement.classList.add("painted-on");   // the space beside a centred page is the same purple
    const undo = view.cleanup;
    view.cleanup = () => {
      tc.setAttribute("content", was); document.documentElement.classList.remove("painted-on");
      offs.forEach((f) => f()); undo && undo();
    };
    // Coming back to Home, today's picture is there at once (user, 12 Dec 2026: it sometimes loaded for a
    // second): it is held in memory for good, and the page waits (briefly) until it is ready to show.
    const img0 = feed.querySelector(".ph-pic img");
    if (img0) {
      if (!PIN.has(img0.src)) { const im = new Image(); im.src = img0.src; im.decode?.().catch(() => {}); PIN.set(img0.src, im); }
      if (img0.decode && !(img0.complete && img0.naturalWidth)) await Promise.race([img0.decode().catch(() => {}), new Promise((r) => setTimeout(r, 600))]);
      else if (img0.decode) await Promise.race([img0.decode().catch(() => {}), new Promise((r) => setTimeout(r, 150))]);
    }
    // The first few visits, today's poster lifts a little to show the pill and yesterday's
    // picture, then settles back, so people learn they can swipe up.
    const seen = +(localStorage.getItem("wordly.peek") || 0);
    if (days.length > 1 && seen < 3) {
      localStorage.setItem("wordly.peek", seen + 1);
      setTimeout(() => {
        if (!feed.isConnected || feed.scrollTop > 2) return;
        const px = 150 * feed.firstElementChild.getBoundingClientRect().width / 402, lift = `translateY(${-px}px)`, stay = `translateY(${px}px)`;
        feed.classList.add("peek"); setTimeout(() => feed.classList.remove("peek"), 2000);
        const go = (el, tf) => el && el.animate([{ transform: "none" }, { transform: tf, offset: 0.4 }, { transform: tf, offset: 0.62 }, { transform: "none" }],
          { duration: 2000, easing: "cubic-bezier(.3,.7,.3,1)" });
        for (const sec of [...feed.children].slice(0, 2)) go(sec, lift);
        go(feed.firstElementChild.querySelector(".ph-lid"), stay);   // (today's strip stays under the clock while its poster lifts)
      }, 1400);
    }
  }

  function wire(sec, entry, href, offs) {
    const word = entry.word;
    // Long words shrink until they fit on one line.
    const w = sec.querySelector(".ph-word");
    w.innerHTML = [...word].map((ch) => (ch === " " ? " " : `<span class="lt">${ch.replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[m])}</span>`)).join("");
    // A very long word keeps shrinking below 28, in finer steps and with its letters a little less
    // tight, just until it fits (it was cut off at the edge before; 13 Dec 2026).
    const fitWord = () => {
      if (!w.isConnected || !w.clientWidth) return;
      let s = 50;
      w.style.fontSize = w.style.lineHeight = w.style.letterSpacing = "";
      while (w.scrollWidth > w.clientWidth && s > 28) {
        s -= 2; w.style.fontSize = `calc(var(--u) * ${s})`; w.style.lineHeight = `calc(var(--u) * ${Math.min(56, Math.round(s * 1.24))})`;   // (never taller than the row's 56)
      }
      while (w.scrollWidth > w.clientWidth && s > 8) {
        s -= 0.5; w.style.fontSize = `calc(var(--u) * ${s})`; w.style.letterSpacing = `calc(var(--u) * ${(-1.7 * s / 28).toFixed(2)})`;
      }
    };
    // "Read the story of …" stays on one line, getting a little smaller if it must; a very long word
    // may put the word on a second line, but never breaks it.
    const storyTx = sec.querySelector(".ph-story span:nth-child(2)");
    if (storyTx) storyTx.style.minWidth = "0";
    // Long meanings, idea A (owner's pick, 14 Dec 2026): on the few days a long meaning under a long caption
    // would not fit (10 of 52), the poster tightens a little instead of cutting the meaning: its lines and the
    // caption's sit 1.5 px closer and the small gaps above the meaning and the story button give up a few
    // pixels ("snug"); only if that is still not enough, a second, smaller step ("snug2"). Type size, the
    // whole picture and the story button's room above Search stay as on every other day. Only a meaning
    // longer than any today's would still give up its last lines, ending in "…".
    const prev = sec.querySelector(".ph-prev");
    const fitPrev = () => {
      if (!prev || !sec.isConnected || !sec.parentElement) return;
      prev.classList.remove("cut"); prev.style.webkitLineClamp = "";
      sec.classList.remove("snug", "snug2");
      const over = () => sec.offsetHeight - sec.parentElement.clientHeight;
      if (over() <= 0.5) return;
      sec.classList.add("snug");
      if (over() <= 0.5) return;
      sec.classList.add("snug2");
      const o = over();
      if (o <= 0.5) return;
      const lh = parseFloat(getComputedStyle(prev).lineHeight), n = Math.round(prev.offsetHeight / lh);
      prev.style.webkitLineClamp = String(Math.max(3, n - Math.ceil(o / lh))); prev.classList.add("cut");
    };
    const fitAll = () => { fitWord(); fitText(storyTx, { min: 12, wrap: true }); fitPrev(); };
    requestAnimationFrame(fitAll);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => requestAnimationFrame(fitAll));
    const heart = sec.querySelector(".heart");
    onTap(heart, () => {
      toggleSaved(entry.id);
      const on = isSaved(entry.id);
      heart.classList.toggle("on", on);
      heart.classList.remove("pop", "drop"); void heart.offsetWidth; heart.classList.add(on ? "pop" : "drop");
      if (navigator.vibrate) navigator.vibrate(on ? [8, 40, 12] : 6);
      if (on) loved(heart);
    });
    // Share shows the word's picture card first (Design A "post", user's pick 12 Dec 2026),
    // then the iPhone's share sheet sends the picture with a link to the word.
    onTap(sec.querySelector(".share"), () => Menu.shareWord(entry, 0, { back: +sec.dataset.back || 0 }));
    definition(entry.id).then((d) => {
      const pron = d && d[2], slot = sec.querySelector(".ph-sayslot");
      if (!pron || !slot) return;
      slot.innerHTML = `<button class="ph-say" aria-label="Hear the word">${Word.SPEAKER}<span class="sp">${Word.sayItHtml(pron)}</span></button>`;
      const b = slot.firstElementChild;
      // How to say it stays on one line beside the heart and share, a little smaller if it must;
      // only a very long one, still too wide at 11 px, may go on to a second line between syllables.
      const fitSay = () => {
        const sp = b.querySelector(".sp"), row = sec.querySelector(".ph-row"), acts = sec.querySelector(".ph-acts");
        if (!sp || !b.isConnected || !row.clientWidth) return;
        sp.style.fontSize = ""; b.style.whiteSpace = "nowrap";
        const room = row.clientWidth - acts.offsetWidth - 8;
        let fs = parseFloat(getComputedStyle(sp).fontSize);
        while (b.offsetWidth > room && fs > 11) sp.style.fontSize = (fs = Math.max(11, fs - 0.5)) + "px";
        if (b.offsetWidth > room) b.style.whiteSpace = "";
        fitPrev();   // (a say-it line on two lines makes the row taller)
      };
      requestAnimationFrame(fitSay);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => requestAnimationFrame(fitSay));
      onTap(b, () => { sayOwner = b; Word.speak(word, pron); });
      Word.prefetch(word, pron);
      // While the word is said, as on the word page (user, 12 Dec 2026): a ring ripples from the speaker,
      // the syllables pop in turn (the stressed one most) and the word's letters light up one after another.
      const S = Word.speech, sylls = [...b.querySelectorAll(".sp > b, .sp > span")], letters = [...w.querySelectorAll(".lt")];
      let singing = false;
      const sing = () => {
        if (!S.speaking || sayOwner !== b) { singing = false; w.classList.remove("sing"); b.classList.remove("sing"); return; }
        if (singing) return;
        singing = true;
        const D = Math.max(0.45, S.dur || 0.8) * 1000;
        const wts = sylls.map((x) => x.textContent.length + 1), W = wts.reduce((a, c) => a + c, 0) || 1;
        let at = 0;
        sylls.forEach((x, i) => { x.style.setProperty("--sd", (at / W) * D * 0.9 + "ms"); x.style.setProperty("--sl", Math.max(280, (wts[i] / W) * D * 1.5) + "ms"); at += wts[i]; });
        letters.forEach((x, i) => { x.style.setProperty("--wd", (i / Math.max(1, letters.length)) * D * 0.9 + "ms"); x.style.setProperty("--wl", Math.max(340, D * 0.5) + "ms"); });
        for (const el of [w, b]) { el.classList.remove("sing"); void el.offsetWidth; el.classList.add("sing"); }
      };
      const talk = () => { b.classList.toggle("talk", sayOwner === b && (S.preparing || S.speaking)); sing(); };
      S.listeners.add(talk);
      offs.push(() => S.listeners.delete(talk));
    }).catch(() => {});
  }
  return { load, pic, dayOf, home, dock, loved, todayId: () => dayId(0) };
})();
