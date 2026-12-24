/* Wordly web — the way back ("Way home A: Back and Home, side by side", the user's pick, 13 Dec 2026).
   The iPhone home screen app has no browser Back button, so the word page brings its own. Every word
   page's dock is the same six buttons: Back · Home · Game · Font · Save · Share.
   - Back is always first and says where it goes, by that place's own name (Search, Review, Benevolent,
     a list's name...). When it would lead Home it says just "Back", so "Home" never shows twice. A tap
     steps back one place (history.back(), so that place comes back just as you left it: Review on the
     same card, a word at the card you tapped). Opened straight from a link, with nothing behind it,
     Back leads Home (and says "Back").
   - Home is always right beside it: Home in one tap from anywhere. Nothing turns into something else
     and there is nothing to press and hold.
   - Surprise me words take each other's place in history (app.js go/swapTo), so after any number of
     Surprise me taps Back leads to where you were before the first one, and is named after it.
   The router keeps each page's "came from" address in history.state.fh (app.js route).
   Android port: Back = popBackStack(); its label is the title of the entry behind, or "Back" when that
   entry is Home. With nothing behind, Back opens Home in place of this page. Home = pop back to Home
   when Home is the entry right behind, else open Home. A random word opened from a random word
   replaces it (navigate with popUpTo(current) { inclusive = true }). */
"use strict";

const Nav = (() => {
  const ARROW = '<svg class="nba" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5.5M11.5 6l-6 6 6 6"/></svg>';
  const SLOT = 60;               // each dock button's width in --u (nav.css .wd6): all six fit a 384 px phone
  const fromHash = () => { const st = history.state; return st && typeof st.fh === "string" && st.fh ? st.fh : null; };
  const isHome = (h) => !h.replace(/^#/, "").split("?")[0].split("/").filter(Boolean).length;
  const dec = (x) => { try { return decodeURIComponent(x); } catch (_) { return x; } };

  // The place an address names, as its own page calls it (null for Home).
  async function label(h) {
    const p = h.replace(/^#/, "").split("?")[0].split("/").filter(Boolean).map(dec);
    switch (p[0]) {
      case undefined: return null;
      case "word": {
        const id = Number(p[1]);
        let e = data.byId && data.byId.get(id);
        if (!e && typeof Quick !== "undefined" && Quick.isQuick(id)) e = await Quick.entry(id).catch(() => null);
        return e ? e.word : "Back";
      }
      case "search": return "Search";
      case "look": return "Look up";
      case "library": return "Library";
      case "lists": {
        const t = p[1] || "saved";
        if (t === "recent") return "Recent";
        if (t === "wishlist") return "Wishlist";
        if (t === "notes") return "My notes";
        if (/^\d+$/.test(t)) { const l = Lists.L.lists().find((x) => x.id === Number(t)); return l ? l.name : "My lists"; }
        return "Saved words";
      }
      case "collection": { const c = (await collections()).find((x) => x.id === p[1]); return c ? c.title : "Collection"; }
      case "section": return p[1] || "Collections";
      case "families": return "Word families";
      case "family": { const f = (await extras()).families.find((x) => x.id === p[1]); return f ? f.root : "Word family"; }
      case "review": return "Review";
      case "notes": return "My notes";
      case "quiz": return p[1] === "words" ? "Your words" : "Game";
      case "progress": return "Your progress";
      case "plan": return "Your first week";
      case "settings": return p[1] === "font" ? "Font" : p[1] === "layout" ? "Layout" : "Settings";
      case "more": return "More";
      case "about": return "About";
      case "privacy": return "Privacy";
      case "say": return "Pronunciation";
      default: return "Back";
    }
  }

  /* A long word's parts, as the game's letter tiles break it ("Long words A", the user's pick, 13 Dec
     2026; quiz.js partsOf/splitWord, same rules): data/parts.json ("flocci nauci nihili pili fication",
     fetched the first time a long word needs it), or else the syllable break nearest the middle. Kept in
     the word's own capitals; a hyphen is a break too. */
  let partsMap = null, partsP = null;
  const loadParts = () => partsP || (partsP = json("data/parts.json")
    .then((l) => { partsMap = new Map((l || []).map((x) => [x.replace(/ /g, ""), x.split(" ")])); })
    .catch(() => { partsMap = new Map(); }));
  function splitWord(w) {
    if (w.length <= 11) return [w];
    const isV = (c) => "aeiouy".includes(c), pair = ["ch", "sh", "th", "ph", "wh", "gh", "ck", "qu", "ng"];
    const mid = w.length / 2;
    let best = -1;
    for (let p = 3; p <= w.length - 3; p++) {
      const a = w[p - 1], b = w[p], c = w[p + 1] || "", z = w[p - 2] || "";
      const ok = (isV(a) && !isV(b) && isV(c)) || (!isV(a) && !isV(b) && !pair.includes(a + b) && isV(z) && isV(c));
      if (ok && (best < 0 || Math.abs(p - mid) < Math.abs(best - mid))) best = p;
    }
    if (best < 0) best = Math.round(mid);
    return [...splitWord(w.slice(0, best)), ...splitWord(w.slice(best))];
  }
  function partsOf(word) {
    const out = [];
    for (const piece of word.match(/[^-]+-?|-/g) || [word]) {
      const core = piece.replace(/-$/, ""), low = core.toLowerCase(), ps = (partsMap && partsMap.get(low)) || splitWord(low);
      let i = 0;
      const cut = ps.join("") === low ? ps.map((p) => core.slice(i, (i += p.length))) : [core];
      if (piece.endsWith("-")) cut[cut.length - 1] += "-";
      out.push(...cut);
    }
    return out;
  }

  /* The name, always big enough to read (never under 7 px), never cut, never "...". On one line if it
     fits there at 8.5 px or more: the slot first widens a little for it, into the room the other five
     leave in the bar (they keep their size), then its type steps down just enough. Otherwise two lines,
     or three: a phrase (a list name, an idiom) breaks between whole words; one long word only between
     its parts, with the game tiles' small mark at the end of a line it carries on from. If even three
     lines would need type under 7 px, the name gives way to a plain "Back" (the full name is still read
     out: "Back to ..."). */
  const FLOOR = 7, ONE = 8.5, MARK = '<span class="nbm"></span>';
  function fit(a, nav, name) {
    const b = a.querySelector(".nbl");
    if (!b || !a.isConnected) return;
    b.style.cssText = ""; b.classList.remove("nbml"); b.textContent = String(name).trim(); a.style.removeProperty("--nbup");
    // --u, read from a dock label's size (10.5 units)
    const u = parseFloat(getComputedStyle(nav.querySelector("a.bolt b") || b).fontSize) / 10.5 || 1;
    // the widest the Back slot may grow: the bar's width less the five other buttons and a little air
    const cs = getComputedStyle(nav);
    let left = nav.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 4 * u;
    for (const x of nav.children) if (x !== a && x.tagName === "A") left -= x.offsetWidth;
    const slot0 = SLOT * u, widest = Math.max(slot0, Math.min(98 * u, left));
    const base = 10.5 * u, side = 5 * u, tall = 25 * u, text = String(name).trim();
    const floor4 = (x) => Math.floor(x * 4) / 4;
    const width = (slot) => a.style.setProperty("--nbw", Math.max(slot0, Math.min(widest, Math.ceil(slot))) + "px");
    const w = b.scrollWidth;
    width(w + 2 * side);
    const room = widest - 2 * side;
    if (w <= room) return;
    let size = floor4(base * room / w);
    if (size >= ONE) {
      b.style.fontSize = size + "px";
      while (b.scrollWidth > room + 0.5 && size > ONE) b.style.fontSize = (size -= 0.25) + "px";
      if (b.scrollWidth <= room + 0.5) return;
    }
    // two lines, then three: the pieces (words, or a word's parts) shared out as evenly as they go
    const phrase = /\s/.test(text);
    const bits = phrase ? text.split(/\s+/).map((t) => ({ t, glue: " ", mark: false }))
      : partsOf(text).map((t) => ({ t, glue: "", mark: !t.endsWith("-") }));
    const k = bits.length;
    b.style.cssText = `font-size:${base}px`;
    const probe = (html) => { b.innerHTML = `<span style="white-space:nowrap">${html}</span>`; return b.firstChild.getBoundingClientRect().width; };
    const tw = bits.map((x) => probe(esc(x.t))), space = probe("a a") - probe("aa"), mw = probe(MARK);
    const lineW = (i, j) => { let s = 0; for (let x = i; x <= j; x++) s += tw[x] + (x > i && bits[x].glue ? space : 0); return s + (j < k - 1 && bits[j].mark ? mw : 0); };
    const cutsInto = (n) => {           // every way to cut the pieces into n lines
      const out = [], walk = (from, left, acc) => {
        if (left === 1) { out.push([...acc, [from, k - 1]]); return; }
        for (let j = from; j <= k - left; j++) walk(j + 1, left - 1, [...acc, [from, j]]);
      };
      if (k >= n) walk(0, n, []);
      return out;
    };
    const show = (lines, s) => {
      b.classList.add("nbml"); b.style.cssText = `font-size:${s}px`;
      b.innerHTML = lines.map(([i, j]) => `<span class="nbln">${bits.slice(i, j + 1).map((x, n) => (n && x.glue ? " " : "") + esc(x.t)).join("")}${j < k - 1 && bits[j].mark ? MARK : ""}</span>`).join("");
    };
    const plans = [];
    for (const n of [2, 3]) {
      let best = null;
      for (const lines of cutsInto(n)) {
        const most = Math.max(...lines.map(([i, j]) => lineW(i, j)));
        if (!best || most < best.most) best = { lines, most };
      }
      if (best) plans.push({ ...best, s: Math.min(base, floor4(base * room / best.most), floor4(tall / (n * 1.08))) });
    }
    // the bigger type wins (two lines when it's much the same)
    plans.sort((p, q) => (Math.abs(p.s - q.s) <= 0.25 ? p.lines.length - q.lines.length : q.s - p.s));
    for (const p of plans) {
      let s = p.s;
      if (s < FLOOR) continue;
      show(p.lines, s);
      while (b.scrollWidth > room + 0.5 && s > FLOOR) b.style.fontSize = (s -= 0.25) + "px";
      if (b.scrollWidth > room + 0.5) continue;
      width(b.scrollWidth + 2 * side);
      // the first line stays in line with the other labels and the rest hangs below, down to the edge
      // of the phone's home bar; only what's left lifts the arrow a little
      a.style.setProperty("--nbup", Math.max(0, b.offsetHeight - 20 * u).toFixed(1) + "px");
      return;
    }
    b.style.cssText = ""; b.classList.remove("nbml"); b.textContent = "Back";
    width(b.scrollWidth + 2 * side);
  }


  // On a word page (word.js wordBar): the Back button goes in first, right before Home.
  function dock(nav) {
    const home = nav.querySelector("a.home");
    if (!home || nav.querySelector("a.back")) return;
    const h = fromHash(), toHome = !h || isHome(h);
    nav.classList.add("wd6");
    // a button, not a link: no address of its own for other taps to catch (Search's button would open a
    // fresh search on "#/search/"), and nothing for a long press to offer
    const a = document.createElement("a");
    a.className = "back"; a.setAttribute("role", "button"); a.tabIndex = 0; a.dataset.press = "";
    a.setAttribute("aria-label", toHome ? "Back to Home" : "Back");
    a.innerHTML = `<span class="nbi"><span class="nbp"></span>${ARROW}</span><span class="nbt"><b class="nbl">${toHome ? "Back" : ""}</b></span>`;
    home.before(a);
    wireBack(a, h);
    wireHome(home);
    if (toHome) return;
    // the place's name (a collection's or family's title may have to be fetched first: the name fades in
    // if it comes late; it is there from the start when the page comes back)
    const t0 = performance.now();
    label(h).then(async (name) => {
      name = name || "Back";
      if (/^\S{11,}$/.test(name.trim())) await loadParts();     // a long word may need its parts
      const b = a.querySelector(".nbl");
      a.setAttribute("aria-label", `Back to ${name}`);
      b.textContent = name;
      const refit = () => { if (a.isConnected) fit(a, nav, name); };
      if (nav.isConnected) refit(); else requestAnimationFrame(refit);
      if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(refit);
      // a new phone width (turning the phone): sized again
      if ("ResizeObserver" in window) {
        let w0 = 0;
        const ro = new ResizeObserver(() => {
          if (!nav.isConnected) { ro.disconnect(); return; }
          if (nav.clientWidth && nav.clientWidth !== w0) { const first = !w0; w0 = nav.clientWidth; if (!first) refit(); }
        });
        ro.observe(nav);
      }
      if (performance.now() - t0 > 120) b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
    }).catch(() => { const b = a.querySelector(".nbl"); if (b && !b.textContent) b.textContent = "Back"; });
  }

  // On a laptop the way back stands at the word page's top left, over the sky, as a pill with the place's name
  // (owner, 24 Dec 2026: Design 1; Home and Game are in the side menu there). It steps back as the dock's does.
  function pill() {
    const h = fromHash(), toHome = !h || isHome(h), a = document.createElement("a");
    a.className = "wdb back"; a.setAttribute("role", "button"); a.tabIndex = 0; a.dataset.press = "0.96";
    a.setAttribute("aria-label", toHome ? "Back to Home" : "Back");
    a.innerHTML = `${ARROW}<b>Back</b>`;
    wireBack(a, h);
    if (!toHome) label(h).then((name) => { if (name) { a.querySelector("b").textContent = name; a.title = `Back to ${name}`; a.setAttribute("aria-label", a.title); } }).catch(() => {});
    return a;
  }

  // Back: one step back, or Home (in this page's place) when nothing is behind it.
  function wireBack(a, h) {
    const toSearch = !!h && /^#\/search(?:[/?]|$)/.test(h);
    a.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); a.click(); } });
    a.addEventListener("contextmenu", (e) => e.preventDefault());
    // Back to Search brings the keyboard up again, like the dock's Search button: iPhone opens it only for
    // a focus made inside the touch itself, so the search screen is shown and its box focused right here
    // (the words typed before are still in it), and only then does the page go back.
    const go = () => {
      if (navigator.vibrate) navigator.vibrate(8);
      if (!h) { swapTo("#/"); return; }
      if (toSearch && typeof Search !== "undefined") Search.open({ focus: true });
      history.back();
    };
    let t0 = null;
    a.addEventListener("touchstart", (e) => { t0 = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, at: performance.now() } : null; }, { passive: true });
    a.addEventListener("touchmove", (e) => { if (t0 && Math.hypot(e.touches[0].clientX - t0.x, e.touches[0].clientY - t0.y) > 10) t0 = null; }, { passive: true });
    a.addEventListener("touchcancel", () => { t0 = null; }, { passive: true });
    a.addEventListener("touchend", (e) => {
      const t = t0; t0 = null;
      if (!t || performance.now() - t.at > 800) return;
      e.preventDefault(); e.stopPropagation();          // no late click, and the app's quick tap leaves it to us
      go();
    }, { passive: false });
    a.addEventListener("click", (e) => { e.preventDefault(); go(); });
  }

  // Home: when Home is the place right behind, it steps back to it (Home comes back as it was, and the
  // trail doesn't grow Home, word, Home, word...); with nothing behind, Home takes this page's place;
  // otherwise the link opens Home as a new step (so the phone's own Back still comes back here).
  function wireHome(home) {
    home.addEventListener("click", (e) => {
      const h = fromHash();
      if (h && !isHome(h)) return;
      e.preventDefault();
      if (navigator.vibrate) navigator.vibrate(8);
      if (h) history.back(); else swapTo("#/");
    });
  }

  return { dock, label, pill };
})();
