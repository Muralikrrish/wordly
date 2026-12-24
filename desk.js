/* Wordly web on a computer (owner, 15 Dec 2026: "my web app, when i open on pc, has different pages in
   different sizes and aspect ratio. mouse left pan doesnt work for scroll").
   With a mouse (and only then: phones and tablets never run any of this):
   - every page is the same phone-shaped column as Home (nav.css, "On a computer"), on a calm backdrop in
     the hour's own deep colour, set here (--desk) and kept with the hour;
   - pressing the left button and dragging moves the page as a finger does on a phone: the page up and
     down, a row of cards sideways, Home's days one by one (settling on a day, as a swipe does), with a
     gentle glide after a flick. A move over 6 px starts it, and the click that ends a drag opens nothing.
   Never started on fields, sliders, the Game's keys and tiles, or a part that moves by itself under the
   mouse (a sheet pulled down, a row swiped away, the riddle card). Text can still be selected: hold the
   button still for a moment first, or press inside text already selected. The mouse wheel is untouched. */
"use strict";

const Desk = (() => {
  const PC = matchMedia("(hover: hover) and (pointer: fine)");
  const on = () => PC.matches;
  // On a wide page (wide.js) the mouse works as on any site: the wheel scrolls and dragging over words selects them;
  // only the rows that go sideways still follow a drag.
  const wide = () => typeof Wide !== "undefined" && Wide.on;

  // ---- the backdrop beside the column: the hour's deep colour, a little deeper still ----
  function backdrop() {
    if (!on() || typeof Sky === "undefined") return;
    try {
      const P = Sky.full(), c = Sky.mixc(Sky.deep(P), "#06051A", P.dark ? 0.45 : 0.18);
      document.documentElement.style.setProperty("--desk", c);
    } catch (_) { /* the sky isn't ready yet */ }
  }
  backdrop();
  addEventListener("hashchange", () => setTimeout(backdrop, 0));
  addEventListener("focus", backdrop);
  addEventListener("storage", backdrop);   // (the sky locked or freed in Settings, in another tab)
  document.addEventListener("visibilitychange", () => { if (!document.hidden) backdrop(); });
  setInterval(backdrop, 5 * 60000);
  if (PC.addEventListener) PC.addEventListener("change", backdrop);

  // ---- drag to scroll ----
  const SKIP = "input, textarea, select, option, [contenteditable=''], [contenteditable='true'], canvas, [role=slider], .qkeys, .tiles, .qkb, [data-nodrag]";
  const SLOP = 6;
  const root = () => document.scrollingElement || document.documentElement;
  const held = (el) => getComputedStyle(el).overflowY === "hidden";
  const scrolls = (el, ax) => {
    if (el === root()) return ax === "y" && el.scrollHeight > innerHeight + 1 && !held(document.documentElement) && !held(document.body);
    const cs = getComputedStyle(el), o = ax === "y" ? cs.overflowY : cs.overflowX;
    return /(auto|scroll)/.test(o) && (ax === "y" ? el.scrollHeight > el.clientHeight + 1 : el.scrollWidth > el.clientWidth + 1);
  };
  // What a finger would move here, along one way: the nearest part that scrolls that way, then on outward
  // (a part with no more room hands the move on to the next, unless it keeps its scroll to itself:
  // overscroll-behavior contain), up to the page. Never through a part that keeps the finger to itself
  // (touch-action none: a sheet's backdrop, a card that swipes), and never past a layer over the page
  // (Search, a sheet, the side menu, a popup, the Game): the page behind it stays put. A bar or the word
  // page's header lets the page move under it, as on the iPhone.
  function chain(target, ax) {
    const out = [];
    if (ax === "y" && wide()) return out;
    for (let el = target; el && el.nodeType === 1; el = el.parentElement) {
      if (el === document.body || el === document.documentElement) break;
      const cs = getComputedStyle(el), ta = cs.touchAction;
      if (ta === "none" || (ax === "y" ? /^pan-x/.test(ta) && !/pan-y/.test(ta) : /^pan-y/.test(ta) && !/pan-x/.test(ta))) return out;
      if (scrolls(el, ax)) {
        out.push(el);
        if (/(contain|none)/.test(ax === "y" ? cs.overscrollBehaviorY : cs.overscrollBehaviorX)) return out;
      }
      if (cs.position === "fixed" && ((parseInt(cs.zIndex, 10) || 0) >= 40 || el.getBoundingClientRect().height >= innerHeight - 2)) return out;
    }
    if (ax === "y" && scrolls(root(), "y")) out.push(root());
    return out;
  }
  const pos = (el, ax) => (ax === "y" ? el.scrollTop : el.scrollLeft);
  const max = (el, ax) => (ax === "y" ? el.scrollHeight - (el === root() ? innerHeight : el.clientHeight) : el.scrollWidth - el.clientWidth);
  const put = (el, ax, v) => { if (ax === "y") el.scrollTop = v; else el.scrollLeft = v; };
  // Moves the chain by d px (content up = +): the innermost part with room takes it, as a finger does.
  function moveBy(list, ax, d) {
    for (const el of list) {
      const p = pos(el, ax), m = max(el, ax), to = Math.max(0, Math.min(m, p + d));
      if (Math.abs(to - p) >= 0.5) { put(el, ax, to); return el; }
    }
    return null;
  }

  // While the mouse holds a part, it follows the mouse exactly: no snapping, no smooth scrolling.
  const loosen = (el) => {
    if (el.dataset.dsk) return;
    const cs = getComputedStyle(el);
    el.dataset.dsk = cs.scrollSnapType && cs.scrollSnapType !== "none" ? "snap" : "1";
    if (el.dataset.dsk === "snap") el.style.scrollSnapType = "none";
    el.style.scrollBehavior = "auto";
  };
  const tighten = (el) => {
    if (!el.dataset.dsk) return;
    if (el.dataset.dsk === "snap") el.style.scrollSnapType = "";
    el.style.scrollBehavior = ""; delete el.dataset.dsk;
  };

  let g = null;        // the press: {x, y, t, target, id, drag, ax, list, from, last, pts}
  let glide = null;    // what is gliding after a flick or settling on a stop: {raf, list, timer}
  const stopGlide = () => {
    if (!glide) return;
    cancelAnimationFrame(glide.raf); clearTimeout(glide.timer);
    glide.list.forEach(tighten); glide = null;
  };

  addEventListener("pointerdown", (e) => {
    stopGlide();
    if (e.pointerType !== "mouse" || e.button !== 0 || !on() || e.defaultPrevented || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (!t || !t.closest || t.closest(SKIP)) return;
    // pressed inside text already selected: the selection is the reader's to change
    const s = getSelection();
    if (s && !s.isCollapsed && s.rangeCount && s.containsNode(t, true)) return;
    g = { x: e.clientX, y: e.clientY, t: e.timeStamp, target: t, id: e.pointerId, drag: false, pts: [] };
  });

  addEventListener("pointermove", (e) => {
    if (!g || e.pointerId !== g.id) return;
    if (!(e.buttons & 1)) return end(e);
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.drag) {
      if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return;
      // held still on text for a moment first: choosing words, as a long press does on a phone
      if (e.timeStamp - g.t > 350 && textUnder(g.target)) { g = null; return; }
      // which way it moves decides what moves: the page, or a row sideways
      let ax = Math.abs(dy) >= Math.abs(dx) ? "y" : "x", list = chain(g.target, ax);
      if (!list.length) {
        const other = ax === "y" ? "x" : "y", l2 = chain(g.target, other);
        if (l2.length && Math.abs(other === "y" ? dy : dx) >= SLOP) { ax = other; list = l2; }
      }
      if (!list.length) { g = null; return; }
      g.drag = true; g.ax = ax; g.list = list; g.last = ax === "y" ? g.y : g.x;
      g.from = list.map((el) => [el, pos(el, ax)]);
      list.forEach(loosen);
      document.documentElement.classList.add("dskdrag");
      try { g.target.setPointerCapture(e.pointerId); } catch (_) { /* gone */ }
    }
    const sel = getSelection(); if (sel && !sel.isCollapsed) sel.removeAllRanges();
    const c = g.ax === "y" ? e.clientY : e.clientX, d = g.last - c;
    g.last = c;
    if (d) moveBy(g.list, g.ax, d);
    g.pts.push([e.timeStamp, c]);
    while (g.pts.length > 2 && e.timeStamp - g.pts[0][0] > 100) g.pts.shift();
    e.preventDefault();
  }, { passive: false });

  function textUnder(el) {
    if (el.closest("a, button, [role=button], img, svg")) return false;
    return [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  }

  function end(e) {
    const d = g; g = null;
    if (!d || !d.drag) return;
    document.documentElement.classList.remove("dskdrag");
    try { d.target.releasePointerCapture(d.id); } catch (_) { /* gone */ }
    // the click that ends a drag isn't a tap
    const eat = (c) => { c.preventDefault(); c.stopPropagation(); };
    addEventListener("click", eat, { capture: true, once: true });
    setTimeout(() => removeEventListener("click", eat, { capture: true }), 60);
    // how fast it was moving as the button came up (px per ms, content up = +), 0 if it rested first
    const p = d.pts, a = p[0], b = p[p.length - 1], now = e && e.timeStamp > 0 ? e.timeStamp : performance.now();
    const v = p.length > 1 && now - b[0] < 80 ? -(b[1] - a[1]) / Math.max(1, b[0] - a[0]) : 0;
    // a part that snaps (Home's days, a row of cards) settles on the next stop the way it was going
    const sn = d.from.find(([el]) => el.dataset.dsk === "snap");
    if (sn) {
      const [el, start] = sn, to = snapTarget(el, d.ax, start, v);
      d.list.forEach((x) => { if (x !== el) tighten(x); });
      if (to == null || Math.abs(to - pos(el, d.ax)) < 1) { tighten(el); return; }
      return settle(el, d.ax, to);
    }
    if (Math.abs(v) > 0.12) return fling(d.list, d.ax, v);
    d.list.forEach(tighten);
  }
  addEventListener("pointerup", end);
  addEventListener("pointercancel", end);
  addEventListener("lostpointercapture", (e) => { if (g && g.drag && e.pointerId === g.id) end(e); });
  // a link or picture under the mouse would otherwise be dragged off by the browser
  addEventListener("dragstart", (e) => { if (g) e.preventDefault(); });
  addEventListener("selectstart", (e) => { if (g && g.drag) e.preventDefault(); });
  addEventListener("keydown", stopGlide);

  // The mouse wheel over Home's days: the browser settles a wheel turn on the nearest day, so a notch or
  // two (100 px each) sprang back and Home never moved. Here one turn of the wheel (a burst of notches)
  // moves one day on or back, as a swipe does; a long spin keeps going. Anywhere else the wheel is the
  // browser's own.
  let wheelLast = 0, wheelStep = 0;
  addEventListener("wheel", (e) => {
    const now = performance.now(), quiet = now - wheelLast > 250;
    wheelLast = now;
    const el = on() && !e.ctrlKey && Math.abs(e.deltaY) > Math.abs(e.deltaX) ? snapper(e.target) : null;
    if (!el) { stopGlide(); return; }
    const dir = Math.sign(e.deltaY), from = pos(el, "y");
    const to = snapTarget(el, "y", from, dir * 9);   // (as a flick that way: the next stop on, or here if none)
    if (to == null || Math.abs(to - from) < 1) return;   // the first or last day: nothing to do
    e.preventDefault();
    if (!quiet && now - wheelStep < 800) return;          // the same turn of the wheel: one day per turn
    wheelStep = now;
    stopGlide(); loosen(el); settle(el, "y", to);
  }, { passive: false });
  // The nearest part under the mouse that snaps up and down, firmly (Home's days).
  function snapper(t) {
    for (let el = t; el && el.nodeType === 1 && el !== document.body; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) return /y|block|both/.test(cs.scrollSnapType) && /mandatory/.test(cs.scrollSnapType) ? el : null;
    }
    return null;
  }

  // The stops of a snapping part (where its children start), and the one to settle on: the next one on
  // from where the drag began if it went a fifth of the way or was flicked, else back where it was.
  function snapTarget(el, ax, start, v) {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    const pad = parseFloat(ax === "y" ? cs.scrollPaddingTop : cs.scrollPaddingLeft) || 0, m = max(el, ax);
    const stops = [...el.children].filter((c) => { const s = getComputedStyle(c).scrollSnapAlign; return s && s !== "none"; })
      .map((c) => { const b = c.getBoundingClientRect(); return Math.max(0, Math.min(m, Math.round((ax === "y" ? b.top - r.top : b.left - r.left) + pos(el, ax) - pad))); });
    if (!stops.length) return null;
    const now = pos(el, ax), size = ax === "y" ? el.clientHeight : el.clientWidth;
    const near = (x) => stops.reduce((best, s) => (Math.abs(s - x) < Math.abs(best - x) ? s : best), stops[0]);
    const from = near(start), moved = now - from;
    if (Math.abs(moved) < size / 5 && Math.abs(v) < 0.35) return from;
    const dir = Math.abs(v) >= 0.35 ? Math.sign(v) : Math.sign(moved);
    const ahead = stops.filter((s) => (dir > 0 ? s > from + 1 : s < from - 1));
    if (!ahead.length) return from;
    return dir > 0 ? Math.min(...ahead) : Math.max(...ahead);
  }

  // Glides a snapping part onto its stop (ease out, about a third of a second), then lets it snap again.
  function settle(el, ax, to) {
    const from = pos(el, ax), t0 = performance.now(), dur = Math.min(420, 220 + Math.abs(to - from) * 0.25);
    glide = { list: [el], raf: 0, timer: 0 };
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      put(el, ax, from + (to - from) * e);
      if (k < 1) glide.raf = requestAnimationFrame(step);
      else { const gl = glide; glide = null; tighten(el); if (gl) put(el, ax, to); }
    };
    glide.raf = requestAnimationFrame(step);
  }

  // A gentle glide after a flick, slowing to a stop.
  function fling(list, ax, v) {
    let last = performance.now();
    glide = { list, raf: 0, timer: 0 };
    const step = (now) => {
      const dt = Math.min(32, now - last); last = now;
      v *= Math.pow(0.996, dt);
      if (Math.abs(v) < 0.02 || !moveBy(list, ax, v * dt)) { const gl = glide; glide = null; if (gl) list.forEach(tighten); return; }
      glide.raf = requestAnimationFrame(step);
    };
    glide.raf = requestAnimationFrame(step);
  }

  return { on };
})();
