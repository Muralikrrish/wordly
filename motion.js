/* Wordly web — the app's motion, recreated. Every number here comes from the
   Android app (ui/Anim.kt, Sheen.kt, HomeBackground.kt, Common.kt Wordmark,
   MainActivity splash + page transitions), so the web moves the same way:
   real springs (Compose dampingRatio/stiffness, mass 1), the shared vertical
   reveal, the press dip, the sheen, the flowing wordmark and the drifting
   home icons. All motion runs on transform/opacity only, so it stays smooth. */
"use strict";

// Every in-app Back (tray arrow, bar arrows, quiz…) goes through history.back();
// noting when lets the router tell it from iPhone's own swipe-back, which has
// already animated the page in by itself (see app.js route).
{
  const back = history.back.bind(history);
  history.back = () => { window.__appBackAt = performance.now(); back(); };
}

const Motion = (() => {
  const dpr = () => 1; // CSS px already equal the app's dp on phones

  // ---- easing curves ----------------------------------------------------
  const bezier = (x1, y1, x2, y2) => {
    // Cubic-bezier easing (same maths as Android PathInterpolator).
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t;
    const sy = (t) => ((ay * t + by) * t + cy) * t;
    const dsx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) {
        const e = sx(t) - x;
        if (Math.abs(e) < 1e-6) break;
        const d = dsx(t);
        if (Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      return sy(t);
    };
  };
  const ease = {
    linear: (t) => t,
    fastOutSlowIn: bezier(0.4, 0, 0.2, 1),
    linearOutSlowIn: bezier(0, 0, 0.2, 1),
    emphasized: bezier(0.2, 0, 0, 1),          // EmphasizedEasing / SectionGlideEasing
    splash: bezier(0.22, 0, 0, 1),             // the splash exit's PathInterpolator
    // Android OvershootInterpolator(tension)
    overshoot: (tension = 1) => (t) => { t -= 1; return t * t * ((tension + 1) * t + tension) + 1; },
  };

  // ---- one shared frame loop -------------------------------------------
  const jobs = new Set();
  let running = false;
  function loop(now) {
    for (const job of [...jobs]) if (job(now) === false) jobs.delete(job);
    if (jobs.size) requestAnimationFrame(loop); else running = false;
  }
  function onFrame(job) {
    jobs.add(job);
    if (!running) { running = true; requestAnimationFrame(loop); }
    return () => jobs.delete(job);
  }

  // A timed animation: calls update(easedProgress) every frame for `duration` ms.
  function tween({ duration, delay = 0, easing = ease.linear, update, done }) {
    let start = null, cancelled = false;
    const stop = onFrame((now) => {
      if (cancelled) return false;
      if (start === null) start = now + delay;
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      if (now >= start) update(easing(t), t);
      if (t >= 1) { done && done(); return false; }
    });
    return { cancel() { cancelled = true; stop(); } };
  }

  // A spring (Compose's spring(): dampingRatio, stiffness, mass 1). Keeps its
  // velocity when retargeted, like Animatable, so presses feel continuous.
  class Spring {
    constructor(value, { damping = 1, stiffness = 1500, onUpdate } = {}) {
      this.value = value; this.velocity = 0; this.target = value;
      this.damping = damping; this.stiffness = stiffness; this.onUpdate = onUpdate;
      this.stop = null;
    }
    snap(v) { this.halt(); this.value = this.target = v; this.velocity = 0; this.onUpdate && this.onUpdate(v); return this; }
    halt() { if (this.stop) { this.stop(); this.stop = null; } }
    to(target, opts = {}) {
      if (opts.damping) this.damping = opts.damping;
      if (opts.stiffness) this.stiffness = opts.stiffness;
      this.target = target;
      this.halt();
      let last = null;
      return new Promise((resolve) => {
        this.stop = onFrame((now) => {
          const dt = last === null ? 1 / 60 : Math.min(0.064, (now - last) / 1000);
          last = now;
          // Integrate in small sub-steps (semi-implicit Euler) for stability.
          const steps = Math.ceil(dt / 0.004);
          const h = dt / steps;
          const w0 = Math.sqrt(this.stiffness);
          for (let i = 0; i < steps; i++) {
            const x = this.value - this.target;
            const a = -this.stiffness * x - 2 * this.damping * w0 * this.velocity;
            this.velocity += a * h;
            this.value += this.velocity * h;
          }
          const settled = Math.abs(this.value - this.target) < 0.0005 && Math.abs(this.velocity) < 0.005;
          if (settled) { this.value = this.target; this.velocity = 0; }
          this.onUpdate && this.onUpdate(this.value);
          if (settled) { this.stop = null; resolve(); return false; }
        });
      });
    }
  }

  // ---- THE shared vertical reveal (Anim.kt) ------------------------------
  const REVEAL = { stagger: 70, duration: 560, rise: 14 };
  const overshoot1 = ease.overshoot(1.0);
  function revealStyle(el, t) {
    el.style.opacity = Math.min(1, Math.max(0, t));
    el.style.transform = `translate3d(0, ${((1 - overshoot1(t)) * REVEAL.rise).toFixed(2)}px, 0)`;
  }
  // Run by the browser's own animation engine (Web Animations), not a
  // per-frame script: on iPhone it keeps going smoothly while the page is busy.
  const REVEAL_KEYS = Array.from({ length: 15 }, (_, i) => {
    const t = i / 14;
    return { opacity: t, transform: `translate3d(0, ${((1 - overshoot1(t)) * REVEAL.rise).toFixed(2)}px, 0)` };
  });
  function revealNow(el, delay = 0, duration = REVEAL.duration) {
    el.style.opacity = ""; el.style.transform = "";
    const a = el.animate(REVEAL_KEYS, { duration, delay, fill: "backwards" });
    return a.finished.then(() => {}, () => {});
  }

  // Scroll direction, shared by every tracker: "scrolling down" means the page
  // moved towards its end within the last 120 ms.
  let lastY = 0, downAt = 0;
  addEventListener("scroll", () => {
    const y = scrollY;
    if (y > lastY) downAt = performance.now();
    lastY = y;
  }, { passive: true });
  const scrollingDown = () => performance.now() - downAt < 120;
  // Put a page back where the reader left it, without that jump counting as
  // "scrolling down" (which would make its rows rise in again on returning).
  function restoreScroll(y) { lastY = y; downAt = 0; scrollTo(0, y); lastY = scrollY; }

  /* Decides when items rise in (RevealTracker): everything on screen when the
     page first opens (a cascade from `openedAt`), then — after that — each item
     that comes in from below while the reader scrolls DOWN, in the quick form.
     Items seen again while scrolling up, or on returning to a page, just show. */
  class RevealTracker {
    constructor({ firstDelay = 0, returning = false } = {}) {
      this.openedAt = 0;          // 0 = not opened yet: items wait
      this.firstDelay = firstDelay;
      this.returning = returning;
      this.lastStart = 0;
      this.waiting = [];
      this.io = new IntersectionObserver((entries) => {
        for (const e of entries) if (e.isIntersecting) { this.io.unobserve(e.target); this.place(e.target); }
      }, { rootMargin: "0px 0px -2% 0px" });
    }
    open(at = performance.now()) {
      this.openedAt = at;
      const w = this.waiting; this.waiting = [];
      w.forEach((fn) => fn());
    }
    wantsReveal() {
      const now = performance.now();
      if (this.returning) return scrollingDown() && now - this.openedAt > 0;
      return this.openedAt === 0 || now - this.openedAt < 900 || scrollingDown();
    }
    claim() {
      const now = performance.now();
      const inOpening = now - this.openedAt < 900;
      const quick = !inOpening || this.returning;
      const stagger = quick ? 30 : REVEAL.stagger;
      const first = quick ? 0 : this.firstDelay;
      const cap = quick ? 150 : 560;
      const earliest = Math.max(now, inOpening ? this.openedAt + first : now);
      const start = Math.min(Math.max(earliest, this.lastStart + stagger), earliest + cap);
      this.lastStart = start;
      return start - now;
    }
    add(el) {
      if (!el) return el;
      el.style.opacity = "0";
      this.io.observe(el);
      return el;
    }
    place(el) {
      if (!this.wantsReveal()) { el.style.opacity = ""; el.style.transform = ""; return; }
      const go = () => revealNow(el, Math.max(0, this.claim()));
      if (this.openedAt === 0) { revealStyle(el, 0); this.waiting.push(go); } else go();
    }
    dispose() { this.io.disconnect(); }
  }

  // ---- press feedback (pressScale), for everything you can tap ------------------------
  // (owner, 13 Dec 2026: "no click animation or response for most of the buttons ... it feels static").
  // One helper for the whole app: under the finger a button, link, card or row dips (about 0.94 for
  // small controls, less for big cards and rows) and springs back in about 200 ms when let go. Round
  // glass buttons also dim a little; cards, rows and big pills take a soft tint; the dock's buttons
  // glow under the finger (the tint and glow are drawn by nav.css from the class tp-on). It uses the
  // separate `scale` property and opacity on the animation engine, so it never fights an element's own
  // transform or transitions, and costs scrolling nothing. A finger that moves more than 8 px, or that
  // lands while a list is still gliding, is scrolling, not tapping: nothing presses. A tap quicker than
  // the short wait still gets the whole dip and spring. data-press="0.92" sets an element's own depth.
  //
  // Instant and the same everywhere (owner, 16 Dec 2026: "some buttons still feel static to the touch"):
  //  - Where nothing can scroll under the finger (a bar, the dock, a sheet's buttons, a page that fits the
  //    screen, the game's keys) the dip starts the moment the finger lands, as an iPhone button does;
  //    the short wait stays only where a finger may be starting to scroll a list.
  //  - Every pressed element wears the class tp-down while held, and the CSS draws its pressed look from
  //    it (no :active: iPhone Safari applies :active late or not at all on a quick tap). The round back
  //    buttons, the speaker discs and the old cards dipped only through :active, so they felt dead.
  //  - data-press-el=".x": the tap anywhere on the element presses its child .x (the word's slim bar
  //    presses its speaker).
  const TAPPABLE = 'a[href], button, [role="button"], [data-press], summary, label[for]';
  const NOPRESS = 'input, textarea, select, [contenteditable="true"], [data-nopress], [disabled], [aria-disabled="true"], .gmore';
  const DEPTH = [[".lcs:not(.q)", 0.88], [".qkeys button", 0.92]];   // (as deep as these went before)
  const kinds = new WeakMap();
  const scrolls = (n, cs) => (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1) || (/(auto|scroll)/.test(cs.overflowX) && n.scrollWidth > n.clientWidth + 1);
  // Can anything scroll under a finger on `el`? Not when a fixed or sticky bar (or [data-press-now]) holds it
  // before any scroller does, nor on a page that fits the screen.
  function stillUnder(el) {
    for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      if (n.hasAttribute("data-press-now")) return true;
      const cs = getComputedStyle(n);
      if (cs.position === "fixed" || cs.position === "sticky") return true;
      if (n !== el && scrolls(n, cs)) return false;
    }
    return document.documentElement.scrollHeight <= innerHeight + 1;
  }
  function pressKind(el) {
    let k = kinds.get(el);
    if (k) return k;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect(), w = r.width, h = r.height;
    const own = el.dataset.press, depth = own === "tray" ? 0.82 : Number(own) || (DEPTH.find(([s]) => el.matches(s)) || [])[1] || 0;
    const inDock = !!(el.parentElement && el.parentElement.classList.contains("dock5"));
    const round = w <= 64 && h <= 64 && Math.abs(w - h) <= 4 && parseFloat(cs.borderTopLeftRadius) >= w / 2 - 2;
    const after = getComputedStyle(el, "::after").content;
    if (cs.display === "inline") k = { scale: 1, dim: 0.55 };                         // a link inside a sentence
    else if (inDock) k = { scale: depth || 0.92, glow: true };
    else if (round) k = { scale: depth || 0.92, dim: 0.78 };                            // round glass buttons
    else {
      const big = w > 300 || h > 120, mid = w > 140 || h > 80;
      k = { scale: depth || (big ? 0.98 : mid ? 0.96 : 0.94),
        tint: mid && cs.position !== "static" && (after === "none" || after === "normal") && el.tagName !== "IMG" };
    }
    k.now = stillUnder(el);
    kinds.set(el, k);
    return k;
  }
  let press = null;
  const glided = new WeakMap();                               // when each scroller (or the page) last moved
  addEventListener("scroll", (e) => {
    const box = e.target === document ? document.documentElement : e.target;
    if (!(box instanceof Element)) return;
    glided.set(box, performance.now());
    if (press && box.contains(press.el)) letGo(false);
  }, { capture: true, passive: true });
  const gliding = (el) => { const now = performance.now(); for (let n = el; n; n = n.parentElement) if (now - (glided.get(n) || -1e9) < 100) return true; return false; };
  function dip(p) {
    if (p.down) return;
    const el = p.el, k = p.k, frames = [{}, {}];
    if (k.scale !== 1) { frames[0].scale = "1"; frames[1].scale = String(k.scale); }
    if (k.dim) { frames[0].opacity = getComputedStyle(el).opacity; frames[1].opacity = String(k.dim * frames[0].opacity); }
    p.down = el.animate(frames, { duration: 90, easing: "cubic-bezier(.2,0,0,1)", fill: "forwards" });
    p.at = performance.now();
    el.classList.add("tp-down");
    if (k.tint) tintLayer(el);
    if (k.tint || k.glow) el.classList.add("tp-on");
  }
  // The tint's layer is made without any fade, and may fade only from two frames later (tp-ready): iPhone
  // Safari faded a brand-new tint layer in from fully opaque, so the first press of every card or row
  // flashed a solid block of its ink colour (white at night) for a moment (16 Dec 2026).
  function tintLayer(el) {
    if (el.classList.contains("tp-tint")) return;
    el.classList.add("tp-tint");
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("tp-ready")));
  }
  function letGo(tapped) {
    const p = press; press = null;
    if (!p) return;
    clearTimeout(p.timer);
    if (!p.down && !tapped) return;
    if (!p.down) dip(p);                                        // a quick tap: the whole dip, then the spring
    const el = p.el, wait = Math.max(0, 70 - (performance.now() - p.at));
    setTimeout(() => {
      const from = {}, to = {};
      if (p.k.scale !== 1) { from.scale = String(p.k.scale); to.scale = "1"; }
      if (p.k.dim) { const o = getComputedStyle(el).opacity; from.opacity = o; to.opacity = String(o / p.k.dim); }
      el.classList.remove("tp-on", "tp-down");
      const back = el.animate([from, to], { duration: 200, easing: "cubic-bezier(.3,1.45,.5,1)" });   // a little spring past and back
      p.down.cancel();
      back.onfinish = back.oncancel = () => back.cancel();
    }, wait);
  }
  // (iPhone Safari also needs a touch listener on the document before it draws any :active at all)
  document.addEventListener("touchstart", () => {}, { passive: true });
  addEventListener("pointerdown", (e) => {
    if (press) letGo(false);
    if (e.button || !e.isPrimary) return;
    const hit = e.target.closest && e.target.closest(TAPPABLE);
    if (!hit || e.target.closest(NOPRESS) || gliding(hit)) return;
    const el = (hit.dataset.pressEl && hit.querySelector(hit.dataset.pressEl)) || hit;
    const k = pressKind(el);
    const p = press = { el, k, x: e.clientX, y: e.clientY, down: null, at: 0, timer: 0 };
    // At once where nothing can scroll under the finger; elsewhere a moment's wait, so a finger that is
    // starting to scroll a list doesn't flash the row it landed on.
    if (k.tint) tintLayer(el);                           // (its layer ready, unlit, before the dip)
    if (k.now || e.pointerType === "mouse") dip(p);
    else p.timer = setTimeout(() => { if (press === p) dip(p); }, 45);
  }, { capture: true, passive: true });
  addEventListener("pointermove", (e) => { if (press && e.isPrimary && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) letGo(false); }, { capture: true, passive: true });
  addEventListener("pointerup", (e) => { if (press && e.isPrimary) letGo(true); }, { capture: true, passive: true });
  addEventListener("pointercancel", () => { if (press) letGo(false); }, { capture: true, passive: true });

  // ---- the wordmark's shared clock ---------------------------------------
  // One clock for every flowing wordmark (17 s per turn), so they all flow in
  // step and none restarts when it reappears: each starts mid-flow.
  const FLOW_MS = 17000;
  function syncFlow(el) {
    el.style.animationDelay = `${-(performance.timeOrigin + performance.now()) % FLOW_MS}ms`;
    return el;
  }

  // ---- page transitions (MainActivity AnimatedContent) -------------------
  // `kind`: "toWord" (the old page fades out in 200 ms), "fromWord" (home grows from 0.98 while the
  // word shrinks to 0.92, fades and slides down), else the old page fades out in 180 ms.
  //
  // No flash between pages (owner, 16 Dec 2026: "when i click on back arrow button on top, it also has
  // some screen flash"). What used to show for a frame or two, and what stops it now:
  //  - The old page is frozen where it is (freeze) BEFORE anything of the next page is built or its
  //    colours set, with its own backdrop and its own copy of the strip under the clock. Before, the
  //    strip (body::before, above every page) took the next page's colour and fade at once, over the old
  //    page: a light or dark band under the clock on every Back from a collection.
  //  - The next page is built underneath, in its own layer (isolation), never on top: Home waited for its
  //    picture with its posters (z 500) already drawn over the old page, which then came back for its fade.
  //  - The new page is drawn whole under the old one, which fades out on top. Before, both were half
  //    see-through at once, so the colour behind both showed through mid-way: a pale or dark dip.
  //  - A page that shrinks away (leaving a word) moves piece by piece, so its fixed parts (the bar, the
  //    header) move with it; a scale on the whole page made them jump off screen at once.
  const vswap = (on) => document.documentElement.classList.toggle("vswap", on);
  function freeze(oldNode, { hide = false } = {}) {
    if (!oldNode || oldNode.dataset.leaving) return;
    oldNode.dataset.leaving = "1";
    // (a long list lets go of the cards nobody sees: they would all be laid out once more, lists.js longList)
    for (const l of new Set([...oldNode.querySelectorAll(".lpiece")].map((x) => x.parentNode))) l.longList && l.longList.rest();
    const y = scrollY, h = innerHeight, r = oldNode.getBoundingClientRect(), s = oldNode.style;
    const body = document.body, bcs = getComputedStyle(body), sb = getComputedStyle(body, "::before");
    const clear = (c) => !c || c === "transparent" || /rgba\(.*,\s*0\)$/.test(c);
    // its own copy of the strip under the clock, as it is now (the real one goes under it, below)
    if (!hide && sb.content !== "none" && +sb.opacity > 0.01 && (!clear(sb.backgroundColor) || sb.backgroundImage !== "none")) {
      const st = document.createElement("div");
      st.className = "vstrip"; st.setAttribute("aria-hidden", "true");
      st.style.cssText = `position:absolute;left:${-r.left}px;width:${innerWidth}px;top:${y}px;height:${sb.height};background-color:${sb.backgroundColor};` +
        `background-image:${sb.backgroundImage};opacity:${sb.opacity};box-shadow:${sb.boxShadow};z-index:2147483000;pointer-events:none`;
      oldNode.appendChild(st);
    }
    // Keep the old screen exactly where and as wide as it was (on a wide window the page is a centred
    // column), tall enough to cover the screen, on the colour that was behind it.
    s.position = "fixed"; s.top = `${-y}px`; s.left = `${r.left}px`; s.width = `${r.width}px`; s.margin = "0";
    s.minHeight = `${y + h}px`; s.zIndex = "30"; s.pointerEvents = "none";
    const own = getComputedStyle(oldNode);
    if (clear(own.backgroundColor) && own.backgroundImage === "none" && !clear(bcs.backgroundColor)) s.backgroundColor = bcs.backgroundColor;
    if (hide) s.visibility = "hidden";       // (iPhone's swipe back has already shown the next page)
    vswap(true);
    // never left on screen if the next page never comes
    oldNode._leaveSafety = setTimeout(() => { if (oldNode.isConnected) { oldNode.remove(); settle(); } }, 4000);
  }
  function settle(newNode) {
    if (newNode) newNode.style.isolation = "";
    if (!document.querySelector("#app > .view[data-leaving]")) {
      vswap(false);
      for (const v of document.querySelectorAll("#app > .view")) v.style.isolation = "";
    }
  }
  // The pieces of a page that can each take a share of a whole-screen scale: its fixed parts, and each
  // branch with no fixed part inside (fixed parts sit at most two levels down in every page).
  function pieces(root) {
    const fixed = new Set(), holds = new Set();
    for (const c of root.children) {
      if (getComputedStyle(c).position === "fixed") fixed.add(c);
      for (const g of c.children) if (getComputedStyle(g).position === "fixed") { fixed.add(g); holds.add(c); }
    }
    // (a branch holding a fixed part goes piece by piece; a scale on it would make its fixed part jump)
    const out = [];
    const walk = (el) => { for (const c of el.children) { if (/^(STYLE|SCRIPT)$/.test(c.tagName)) continue; if (holds.has(c)) walk(c); else out.push(c); } };
    walk(root);
    return out;
  }
  // Scale `els` by k about the middle of the screen and slide them dy, each with the separate scale and
  // translate properties (so their own transforms and animations carry on underneath).
  function screenScale(els, from, to, opts) {
    const S = [innerWidth / 2, innerHeight / 2], at = (k, dy, O) => ({ scale: String(k), translate: `${((1 - k) * (S[0] - O[0])).toFixed(2)}px ${((1 - k) * (S[1] - O[1]) + dy).toFixed(2)}px` });
    return els.map((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) return null;
      let tx = 0, ty = 0;
      try { const m = new DOMMatrixReadOnly(getComputedStyle(el).transform); tx = m.e; ty = m.f; } catch (e) {}
      const O = [r.left + r.width / 2 - tx, r.top + r.height / 2 - ty];
      return el.animate([at(from[0], from[1], O), at(to[0], to[1], O)], opts);
    }).filter(Boolean);
  }
  function transition(oldNode, newNode, kind) {
    const anims = [];
    const finish = () => {
      if (oldNode && oldNode.isConnected) oldNode.remove();
      if (oldNode) clearTimeout(oldNode._leaveSafety);
      settle(newNode);
    };
    // Safety net: whatever happens to the frames (a throttled or hidden page),
    // the old screen is gone and the new one fully shown shortly after.
    setTimeout(() => {
      finish();
      newNode.style.opacity = ""; newNode.style.transform = "";
      // the entrance runs on the animation engine: never leave it half-way
      // (a frozen or hidden page would otherwise keep the screen invisible)
      [...newNode.getAnimations(), ...anims].forEach((a) => { if (a.playState !== "finished") a.finish(); });
    }, 600);
    newNode.style.isolation = "isolate";
    if (!oldNode) { settle(newNode); return; }
    freeze(oldNode);
    const h = innerHeight;
    // The old screen leaves on the browser's animation engine (off the main thread), on top of the new one.
    if (kind === "fromWord") {
      anims.push(...screenScale(pieces(oldNode), [1, 0], [0.92, h / 12], { duration: 340, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" }));
      oldNode.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" }).onfinish = finish;
      // home grows into place about the middle of the screen, under the word as it goes
      anims.push(...screenScale(pieces(newNode), [0.98, 0], [1, 0], { duration: 340, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }));
    } else {
      oldNode.animate([{ opacity: 1 }, { opacity: 0 }], { duration: kind === "toWord" ? 200 : 180, fill: "forwards" }).onfinish = finish;
    }
  }

  // ---- splash exit (MainActivity) ----------------------------------------
  // The splash mark glides up toward the home logo (−32% of the screen),
  // shrinks to half and fades late, while the splash itself fades: 650 ms on
  // PathInterpolator(.22, 0, 0, 1). Resolves when the home should start rising.
  // The opening ("Sunrise", owner's pick 27 Dec 2026; opening.js draws it): the W has written itself in front of the
  // hour's sun or moon; once it has and the first page is ready, the sun itself opens onto Home, always a calm circle
  // (owner, 13 Dec 2026: only the circle). Android must match.
  function liftSplash() {
    const splash = document.getElementById("splash");
    if (!splash) return Promise.resolve();
    const icon = splash.querySelector(".splash-icon");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      splash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).onfinish = () => { splash.remove(); if (typeof Opening !== "undefined") Opening.done(); };
      return Promise.resolve();
    }
    // wait for the pen to finish, and for a moment to read the greeting and the name (never much longer, e.g. if the page opened in the background)
    const pen = icon ? [...icon.querySelectorAll("path")].flatMap((p) => (p.getAnimations ? p.getAnimations() : [])) : [];
    const read = Math.max(0, 1200 - (performance.now() - (typeof Opening === "undefined" ? 0 : Opening.since)));
    Promise.all([Promise.race([Promise.all(pen.map((x) => x.finished)), new Promise((r) => setTimeout(r, 900))]).catch(() => {}), new Promise((r) => setTimeout(r, read))]).then(() => openWindow(splash, icon));
    return Promise.resolve();
  }
  // The sun opens: its bright middle grows into a round window onto Home, with a soft glowing rim. The scene is cut
  // open (a clip on its finished picture, so nothing in it is painted anew), the middle fades from cream to Home.
  function openWindow(splash, icon) {
    const o = (typeof Opening !== "undefined" && Opening.at) || { x: innerWidth / 2, y: innerHeight / 2, r: 0 };
    if (typeof Opening !== "undefined") Opening.done();
    const W = splash.clientWidth || innerWidth, H = splash.clientHeight || innerHeight, cx = o.x, cy = o.y, r0 = o.r;
    const reach = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.04;
    const rim = (w, c) => `<circle cx="${cx}" cy="${cy}" r="${r0}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
    splash.insertAdjacentHTML("beforeend", `<svg class="win" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" style="opacity:0">${rim(16, "rgba(255,236,190,.16)")}${rim(8, "rgba(255,236,190,.28)")}${rim(2.2, "rgba(255,255,255,.9)")}</svg>`);
    const scene = splash.querySelector(".op-scene"), disc = splash.querySelector(".op-disc"), sun = splash.querySelector(".op-sun"), words = [...splash.querySelectorAll(".op-name, .op-hi")];
    const win = splash.querySelector(".win"), rings = [...win.querySelectorAll("circle")];
    splash.style.background = "none";
    // the entrances are over; a heartbeat (home.css, slow starts only) comes to rest from wherever it is, and its light goes
    for (const el of [sun, icon, ...words]) if (el) {
      const m = getComputedStyle(el).transform;
      el.style.animation = "none";
      if (m && m !== "none" && m !== "matrix(1, 0, 0, 1, 0, 0)" && el.animate) el.animate([{ transform: m }, { transform: "none" }], { duration: 200, easing: "ease-out" });
    }
    for (const el of splash.querySelectorAll(".op-wave")) { const o = getComputedStyle(el), k = { transform: o.transform, opacity: o.opacity }; el.style.animation = "none"; if (+k.opacity && el.animate) el.animate([k, { transform: k.transform, opacity: 0 }], { duration: 160 }); }
    const feed = document.querySelector("#app > .view:last-child .pw-feed");
    if (feed) feed.style.transformOrigin = `${cx}px ${cy}px`;
    const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), out = (x) => 1 - Math.pow(1 - x, 3);
    const D = 740;
    const at = (t) => {
      const f = io(t), R = r0 + (reach - r0) * f, r = Math.max(0, R - 4 * (1 - f)), q = r.toFixed(1), d = (2 * r).toFixed(1);   // (the cut stays just inside the sun's middle, so Home never peeks out round it)
      if (scene) scene.style.clipPath = scene.style.webkitClipPath = `path(evenodd, "M0 0H${W}V${H}H0Z M${(cx - r).toFixed(1)} ${cy}a${q} ${q} 0 1 0 ${d} 0a${q} ${q} 0 1 0 -${d} 0Z")`;
      if (disc) { disc.style.opacity = String(Math.max(0, 1 - t * 3.2)); disc.style.transform = `scale(${(R / (r0 || 1)).toFixed(4)})`; }
      if (sun) sun.style.transform = `scale(${(1 + 0.9 * f).toFixed(4)})`;                    // its rings spread before the window
      rings.forEach((c) => c.setAttribute("r", q));
      win.style.opacity = String(Math.min(1, t * 6) * (1 - f));
      const g = out(Math.min(1, (t * D) / 300));                                              // the W fades and grows, the name and the greeting fade
      if (icon) { icon.style.opacity = String(1 - g); icon.style.transform = `scale(${(1 + 0.4 * g).toFixed(4)})`; }
      for (const x of words) x.style.opacity = String(1 - g);
      if (feed) feed.style.transform = `scale(${(1.04 - 0.04 * f).toFixed(4)})`;              // Home grows into place
    };
    const open = () => tween({ duration: D, update: (_, t) => at(t), done: () => { if (feed) { feed.style.transform = ""; feed.style.transformOrigin = ""; } splash.remove(); } });
    // Home is drawn for the first time as the window goes in over it, and on a slow phone that ate the circle's first
    // steps (owner, 23 Dec 2026: "the circle animation is still a bit choppy"). So the window sits there first, under
    // the sun's middle, and opens once four pictures in a row came easily (or after .7 s at the latest).
    at(0);
    const since = performance.now(); let last = 0, easy = 0;
    requestAnimationFrame(function calm(now) {
      easy = last && now - last < 40 ? easy + 1 : 0; last = now;
      if (easy >= 4 || now - since > 700) open(); else requestAnimationFrame(calm);
    });
  }

  // back: true while the router builds a page the reader is coming back to (its cards do not rise in again)
  return { back: false, ease, tween, Spring, onFrame, REVEAL, revealNow, revealStyle, RevealTracker, syncFlow, transition, freeze, settle, liftSplash, bezier, restoreScroll };
})();
