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
  const pic = (word) => { const k = word.toLowerCase(); return pics && Object.prototype.hasOwnProperty.call(pics, k) ? pics[k] : pics && undefined; };   // (own words only: "constructor" is a name every object carries)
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
  // (a day's words, the same on a poster and on a laptop's card: caption, word and leaf, say it, meaning, story)
  const words = (entry, p, href, back) => `<div class="ph-cap"><span>${p[1]}</span></div>
      <i class="ph-sp"></i><div class="ph-wrow"><a class="ph-word" href="${href}">${esc(entry.word)}</a>${leaf(back)}</div>
      <i class="ph-sp"></i><div class="ph-row"><span class="ph-sayslot"></span>
        <span class="ph-acts"><button class="ph-act heart${isSaved(entry.id) ? " on" : ""}" aria-label="Save">${svg(IC.heart)}</button>
        <button class="ph-act share" aria-label="Share">${svg(IC.share)}</button></span></div>
      <i class="ph-sp"></i><a class="ph-prev" href="${href}">${esc(entry.preview || "")}</a>
      <i class="ph-sp"></i><a class="ph-story" href="${href}" style="background:${p[2]};box-shadow:0 6px 18px ${p[2]}55" data-press="0.98">
        <span class="bk">${svg(IC.book)}</span><span>Read the story of ${esc(entry.word.toLowerCase())}</span>${svg(IC.chev)}</a>`;
  function poster(entry, seed, p, ex, back, idx, more) {
    const word = entry.word, story = ex && ex.stories && ex.stories[entry.id];
    const href = `#/word/${entry.id}?c=${seed}${back ? "" : "&w=1"}`, top = strip(p);
    // (.ph-glow: the strip under the clock, in the painting's own top colour)
    return `<section class="ph" style="z-index:${500 - idx};--pc:${p[2]};--ptop:${top[0]};--ptop1:${top[1]}" data-id="${entry.id}" data-back="${back}" data-href="${href}">
      <div class="ph-glow" aria-hidden="true"></div><div class="ph-lid" aria-hidden="true"></div>
      <a class="ph-pic" href="${href}"><img src="data/pics/${p[0]}.webp" alt=""${idx > 1 ? ' loading="lazy"' : ""}>${WAVE}</a>
      ${words(entry, p, href, back)}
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
    // (a laptop has the Library in the side menu: the heart flies there, and its little books bump as it lands)
    const side = typeof Wide !== "undefined" && Wide.desk && document.querySelector("#wside .saved svg");
    const tab = side || document.querySelector(".dock5 .saved");
    const done = () => setTimeout(() => layer.remove(), 700);
    if (!tab) return done();
    const t = (side || tab.querySelector("svg")).getBoundingClientRect(), tx = t.left + t.width / 2, ty = t.top + t.height / 2;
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
    const desk = typeof Wide !== "undefined" && Wide.on;   // (a laptop, a desktop, an iPad: deskHome, below)
    view.innerHTML = `${desk ? deskPage(days) : '<div class="pw-feed"></div>'}<button class="pwmenu" aria-label="Menu" data-press="0.92">${svg(IC.menu, 2.3)}</button>${dock("home")}`;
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
    if (desk) { deskHome(view, days, E, offs, today); homeBars(view, P ? P.g[0] : days[0][1][2] || "#2B1B54", offs); return ready(view.querySelector(".whp img")); }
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
    // Under the clock: the page's own colour of the hour, the same as the band above the picture
    // (Design A, user's pick 12 Dec: no glow, no fade, the picture's top corners rounded).
    homeBars(view, P ? P.g[0] : days[0][1][2] || "#2B1B54", offs);
    await ready(feed.querySelector(".ph-pic img"));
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

  // Safari's bars take the page's own colour on Home.
  function homeBars(view, top, offs) {
    const tc = document.querySelector('meta[name="theme-color"]'), was = tc.getAttribute("content");
    tc.setAttribute("content", top);
    view.dataset.top = top;                                   // (the router sets the bar from this after each page)
    document.documentElement.classList.add("painted-on");   // the space beside a centred page is the same purple
    const undo = view.cleanup;
    view.cleanup = () => {
      tc.setAttribute("content", was); document.documentElement.classList.remove("painted-on");
      offs.forEach((f) => f()); undo && undo();
    };
  }
  // Coming back to Home, today's picture is there at once (user, 12 Dec 2026: it sometimes loaded for a
  // second): it is held in memory for good, and the page waits (briefly) until it is ready to show.
  async function ready(img0) {
    if (!img0) return;
    if (!PIN.has(img0.src)) { const im = new Image(); im.src = img0.src; im.decode?.().catch(() => {}); PIN.set(img0.src, im); }
    if (img0.decode && !(img0.complete && img0.naturalWidth)) await Promise.race([img0.decode().catch(() => {}), new Promise((r) => setTimeout(r, 600))]);
    else if (img0.decode) await Promise.race([img0.decode().catch(() => {}), new Promise((r) => setTimeout(r, 150))]);
  }

  // ---- Home on a laptop, a desktop and an iPad (owner, 24 Dec 2026: "I dont like such a huge painted image"; the
  // pick: one calm card with a small painting, and under it today's challenge, the review and the streak) ----
  // The hour's sky runs across the top. The card's words are a poster's own parts (wire()), the sizes are in
  // wide-home.css: .whd the card (.whw words, .whf painting and caption), .whx the day's three, .whe the earlier days.
  const PAST = 14;   // so many earlier days at a time; more join as the row nears its end
  let rowAt = 0;     // where the row stood, for coming back from a word
  function pastCard([e, q, b, seed]) {
    const d = new Date(); d.setDate(d.getDate() - b);
    const day = b === 1 ? "Yesterday" : d.toLocaleDateString("en-US", b < 7 ? { weekday: "long" } : { month: "short", day: "numeric" });
    return `<a class="whc" href="#/word/${e.id}?c=${seed}"><img src="data/pics/${q[0]}.webp" alt="" width="768" height="576" loading="lazy"><b>${esc(e.word)}</b><small>${day}</small></a>`;
  }
  // Today's challenge, the words to review and the streak, with the reader's own numbers.
  function dayCards() {
    let q = {}, due = 0; try { q = Quiz.summarize(); due = Review.dueCount(); } catch (e) { /* the scripts are still loading */ }
    const r = q.dailyResult, size = q.dailySize || 10, n = q.dailyAnswered || 0, st = q.streak || 0, S = (k) => (k === 1 ? "" : "s");
    const game = r ? ["Challenge complete", "See your answers or practice more", "Open"] : n ? ["Today's challenge", `${n} of ${size} answered, carry on any time`, "Resume"] : ["Today's challenge", `Guess ${size} words from their meanings`, "Play"];
    const week = (q.week || Array(7).fill(false)).map((on, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return `<i class="${on ? "on" : ""}${i === 6 ? " td" : ""}">${d.toLocaleDateString("en-US", { weekday: "narrow" })}</i>`; }).join("");
    return `<section class="whx" aria-label="Your day">
      <a class="whg" href="#/quiz" data-go="${r ? "" : "play"}" data-press="0.985"><span class="whgs" aria-hidden="true"></span><span class="whi" style="--ic:#2E7FE0">${svg(IC.bolt)}</span><span class="whx-t"><b>${game[0]}</b><small>${game[1]}</small></span><em>${r ? "" : `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6l11-6.8z"/></svg>`}${game[2]}</em></a>
      <a class="whv" href="#/review" data-press="0.985"><span class="whi" style="--ic:#E09A1E">${svg(IC.star)}</span><span class="whx-t"><b>${due ? `${due} word${S(due)} to review` : "Nothing to review today"}</b><small>${due ? "Keep them fresh" : "Words you save come back here"}</small></span>${svg(IC.chev, 2.4)}</a>
      <a class="whs" href="#/progress" data-press="0.985"><span class="whi" style="--ic:${st ? "#F0662F" : "#8E86A8"}">${svg('<path d="M12 3c1 4 5 5.500 5 10.500a5 5 0 0 1-10 0c0-2 1-3 1.800-4 .5 1.500 1.200 2 2 2.200C10.500 8.500 10.500 5.500 12 3z"/>')}</span><span class="whx-t"><b>${st ? `${st} day streak` : "Start a streak today"}</b><span class="whk7">${week}</span></span></a>
    </section>`;
  }
  function deskPage(days) {
    const [entry, p, , seed] = days[0], href = `#/word/${entry.id}?c=${seed}&w=1`, date = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    return `<div class="wh"><div class="whsky" aria-hidden="true"></div>
      <section class="whd" data-id="${entry.id}" data-back="0" data-href="${href}" data-big="64" style="--pc:${p[2]}">
        <div class="whw"><small class="whk">Word of the day<u></u><span>${date}</span></small>
          <div class="ph-wrow"><a class="ph-word" href="${href}">${esc(entry.word)}</a></div>
          <div class="ph-row"><span class="ph-sayslot"></span><span class="ph-acts"><button class="ph-act heart${isSaved(entry.id) ? " on" : ""}" aria-label="Save">${svg(IC.heart)}</button><button class="ph-act share" aria-label="Share">${svg(IC.share)}</button></span></div>
          <a class="ph-prev" href="${href}">${esc(entry.preview || "")}</a>
          <a class="ph-story" href="${href}" style="background:${p[2]};box-shadow:0 6px 18px ${p[2]}55" data-press="0.98"><span class="bk">${svg(IC.book)}</span><span>Read the story of ${esc(entry.word.toLowerCase())}</span>${svg(IC.chev)}</a></div>
        <div class="whf"><a class="whp" href="${href}" aria-label="${esc(entry.word)}" data-press="0.985"><img src="data/pics/${p[0]}.webp" alt="" width="768" height="576"></a><div class="ph-cap"><span>${p[1]}</span></div></div>
      </section>
      ${dayCards()}
      ${days.length > 1 ? `<section class="whe" aria-label="Earlier days"><header><h2>Earlier days</h2><button class="whar" data-go="-1" aria-label="Later days">${svg('<path d="m15 6-6 6 6 6"/>', 2.4)}</button><button class="whar" data-go="1" aria-label="Earlier days">${svg(IC.chev, 2.4)}</button></header><div class="whr"></div></section>` : ""}</div>`;
  }
  function deskHome(view, days, E, offs, today) {
    const box = view.querySelector(".wh"), sky = box.querySelector(".whsky"), sec = box.querySelector(".whd"), row = box.querySelector(".whr");
    const F = Sky.full(), lt = !F.dark, a = Sky.rgba, night = Sky.mixc(F.gs[1], "#0A0B2C", 0.45);
    const V = { "--whcard": lt ? "#FFFFFF" : Sky.mixc(F.gs[1], "#FFFFFF", 0.07), "--whrim": lt ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.14)", "--whbg": `linear-gradient(${F.gs[0]} 0, ${F.gs[0]} 340px, ${F.gs[1]} 660px, ${F.gs[2]})`,
      "--whsh": lt ? `0 16px 40px ${a(F.fg, 0.14)}` : "0 16px 40px rgba(0,0,0,.38)", "--whc": lt ? "#FFFFFF" : Sky.mixc(F.gs[1], "#FFFFFF", 0.1), "--whtag": lt ? "rgba(255,255,255,.84)" : a(night, 0.78),
      "--whbtn": lt ? "#1D6FC4" : "#FFC24B", "--whbtnt": lt ? "#FFFFFF" : "#2B1B54", "--whdot": lt ? a(F.fg, 0.08) : "rgba(255,255,255,.12)", "--whacc": lt ? F.acc : "#FFC24B" };
    for (const k in V) view.style.setProperty(k, V[k]);
    wire(sec, E.get(+sec.dataset.id), sec.dataset.href, offs);
    keepPic(`data/pics/${days[0][1][0]}.webp`);
    // The landscape across the top, its hills behind the card's middle; the sun (or moon) and the balloon in the
    // margins beside the card, where there are any. Drawn again when the window changes.
    const pic = sec.querySelector(".whp"), strip = box.querySelector(".whgs");
    const land = () => {
      const w = box.clientWidth; if (!w) return;
      const h = Math.round(sec.offsetTop + Math.min(300, Math.max(210, sec.offsetHeight * 0.56))), m = (w - sec.offsetWidth) / 2, big = m > 130;
      Wide.draw(sky, F, h, { base: 30, k: 1.45, open: [m - 8, sec.offsetTop - 6, w - m + 8, h], sunx: big ? 1 - m * 0.48 / w : 1 - 8 / w, suny: big ? 0.3 : 10 / h, balloon: big, bx: m * 0.55 / w, by: 0.36, homes: big });
      if (strip.clientWidth) Wide.draw(strip, F, strip.parentNode.clientHeight - 16, { base: 14, k: 0.72, sunx: 0.76, suny: 0.32, balloon: false, homes: false, seed: 7 });
    };
    // Play starts the game at once, as the Game page's own button does.
    onTap(box.querySelector(".whg"), (e) => { if (box.querySelector(".whg").dataset.go && Quiz.play) { if (e && e.preventDefault) e.preventDefault(); Quiz.play("play"); } else location.hash = "#/quiz"; });
    let was = "", soon = 0;
    const fresh = () => { soon = 0; if (!box.isConnected) return; const s = box.clientWidth + "x" + box.clientHeight; if (s === was) return; was = s; sec._fit(); land(); if (row) names(); };
    const RO = "ResizeObserver" in window ? new ResizeObserver(() => { soon ||= requestAnimationFrame(fresh); }) : null;
    if (RO) { RO.observe(box); offs.push(() => RO.disconnect()); }
    // The earlier days.
    let shown = 1;
    const names = () => { for (const b of row.querySelectorAll("b")) fitText(b, { min: 10 }); };
    if (row) {
      const more = (n) => {
        const from = shown; shown = Math.min(days.length, shown + n);
        row.insertAdjacentHTML("beforeend", days.slice(from, shown).map(pastCard).join(""));
        requestAnimationFrame(names);
      };
      more(PAST);
      if (Motion.back && rowAt) { while (shown < days.length && row.scrollWidth < rowAt + row.clientWidth * 2) more(PAST); row.scrollLeft = rowAt; } else rowAt = 0;
      const step = () => { const [x, y] = row.children; return y ? y.offsetLeft - x.offsetLeft : row.clientWidth; };
      const fit = () => Math.max(1, Math.floor(row.clientWidth / step()));
      const ends = () => { const l = row.scrollLeft; row.parentNode.classList.toggle("at0", l < 4); row.parentNode.classList.toggle("at1", shown >= days.length && l > row.scrollWidth - row.clientWidth - 4); };
      let aim = null, rest = 0;   // (the card a click or the wheel is on its way to)
      const go = (n) => {
        const at = aim ?? Math.round(row.scrollLeft / step()); aim = Math.max(0, Math.min(days.length - 1 - fit(), at + n));
        while (shown < days.length && shown - 1 < aim + fit() * 2) more(PAST);
        row.scrollTo({ left: aim * step(), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      };
      row.addEventListener("scroll", () => {
        rowAt = row.scrollLeft; ends(); clearTimeout(rest); rest = setTimeout(() => { aim = null; }, 180);
        if (shown < days.length && row.scrollLeft + row.clientWidth * 2.5 > row.scrollWidth) more(PAST);
      }, { passive: true });
      for (const b of box.querySelectorAll(".whar")) b.addEventListener("click", () => go(+b.dataset.go * fit()));
      // The wheel over the row turns its days (the page itself has nothing to scroll).
      let turn = 0;
      row.addEventListener("wheel", (e) => {
        if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX) || document.documentElement.scrollHeight > innerHeight + 1) return;
        e.preventDefault(); turn += e.deltaMode ? e.deltaY * 33 : e.deltaY;
        if (Math.abs(turn) >= 60) { go(Math.sign(turn) * Math.max(1, Math.round(Math.abs(turn) / 100))); turn = 0; }
      }, { passive: false });
      requestAnimationFrame(ends);
    }
    fresh();
    // A laptop's window stays open for hours: with a new hour or a new day the page draws itself again (never under
    // a card or a sheet that is open over it).
    const h0 = F.h, tick = setInterval(() => {
      if (document.hidden || dayNo() === today && Sky.hour().h === h0) return;
      const r = pic.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (top && pic.contains(top)) dispatchEvent(new HashChangeEvent("hashchange"));
    }, 60000);
    offs.push(() => clearInterval(tick));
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
      const big = +sec.dataset.big || 50;   // (on a laptop and an iPad the word starts bigger)
      let s = big;
      w.style.fontSize = w.style.lineHeight = w.style.letterSpacing = "";
      while (w.scrollWidth > w.clientWidth && s > 28) {
        s -= 2; w.style.fontSize = `calc(var(--u) * ${s})`; w.style.lineHeight = `calc(var(--u) * ${Math.min(big * 1.12, Math.round(s * 1.24))})`;   // (never taller than the row's 56)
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
      if (sec.classList.contains("whd")) return;   // (a wide page's card grows with its words)
      sec.classList.remove("snug", "snug2");
      sec.style.removeProperty("--pz"); sec.style.removeProperty("--spm");
      const over = () => sec.offsetHeight - sec.parentElement.clientHeight;
      if (over() <= 0.5) return grow(over);
      sec.classList.add("snug");
      if (over() <= 0.5) return;
      sec.classList.add("snug2");
      const o = over();
      if (o <= 0.5) return;
      const lh = parseFloat(getComputedStyle(prev).lineHeight), n = Math.round(prev.offsetHeight / lh);
      prev.style.webkitLineClamp = String(Math.max(3, n - Math.ceil(o / lh))); prev.classList.add("cut");
    };
    // A short meaning on a tall phone left an empty patch under the story button (owner, 27 Dec 2026; their pick:
    // "bigger text", because it helps however small the patch is). The meaning's letters grow from 16, only
    // as far as it takes until the button stands about 20 above Search (GAP), as it does on days with a long meaning;
    // and never past 18 (owner: "so that the text doesnt get too big and jarring"); what that leaves is shared out between the parts. Android must match (PosterFitting.grow).
    const GAP = 22, LEAST = 16, STEP = 0.25, MOST = 18;
    const grow = (over) => {
      const story = sec.querySelector(".ph-story"), u = sec.offsetWidth / 402;
      if (!story || !u) return;
      // (Search's top stands 14 above the room the poster keeps for the bar)
      const pad = parseFloat(getComputedStyle(sec).paddingBottom);
      const gap = () => (sec.offsetHeight - pad - story.offsetTop - story.offsetHeight) / u + 14;
      if (gap() <= GAP) return;
      const set = (n) => sec.style.setProperty("--pz", String(16 + n * STEP)), N = (MOST - 16) / STEP;
      let lo = 0, hi = N;                                 // the smallest size that closes the gap (often even the biggest doesn't)
      set(N);
      if (gap() > GAP && over() <= 0.5) lo = N;
      while (lo < hi) { const m = (lo + hi) >> 1; set(m); if (gap() <= GAP || over() > 0.5) hi = m; else lo = m + 1; }
      set(lo);
      while (lo > 0 && (over() > 0.5 || gap() < LEAST)) set(--lo);      // (a word that moved to a new line took too much)
      const left = gap() - GAP;
      if (left > 0) sec.style.setProperty("--spm", String(14 + Math.min(10, left / 4)));
    };
    const fitAll = () => { fitWord(); fitText(storyTx, { min: 12, wrap: true }); fitPrev(); };
    sec._fit = () => { fitAll(); if (sec._say) sec._say(); };   // (again when a wide window changes its size)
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
      sec._say = fitSay;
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
  return { load, pic, dayOf, home, dock, counts, loved, todayId: () => dayId(0) };
})();
