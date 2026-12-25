/* The slider at the right of a wide page, with a mouse (owner, 25 Dec 2026: "The slider starts from the top right of
   the screen, from the top of the image. come up with the best design for the slider").
   The browser's own bar stood in a pale strip of its own from the very top, cut the picture off at its right edge, and
   on a long list was a dot too small to catch. This one lies on the page itself:
   - it never moves from its place: from just under the picture to a little above the foot of the window;
   - it wears the hour's accent, slim while reading, wider under the mouse, and is never shorter than 56 px;
   - pressed anywhere on its way, the page glides there; pulled along a list, a card beside it says the word the page
     has come to, in that word's own colours (on other pages: the part of the page).
   It serves the page, Search and the note editor. Phones, tablets and small windows never run any of this. */
"use strict";

const Slide = (() => {
  const PC = matchMedia("(hover: hover) and (pointer: fine)"), CALM = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement, FOOT = 20, LEAST = 56;
  const on = () => PC.matches && typeof Wide !== "undefined" && Wide.on;
  let rail = null, thumb = null, tag = null, part = null, shown = null;    // part: what scrolls now ("page" or an element); shown: the page last measured
  let top = 0, room = 0, len = 0, max = 0, held = null, glide = 0, due = 0;

  // ---- what scrolls: the note editor over Search over the page ----
  function find() {
    const ned = document.querySelector("body > .ned .ned-sc"); if (ned) return ned;
    const s = document.querySelector("#srch .sx-scroll"); if (s && s.clientHeight > 100 && getComputedStyle(s.parentElement).visibility !== "hidden" && !s.parentElement.classList.contains("gone") && /^#\/search/.test(location.hash)) return s;
    return "page";
  }
  const at = () => (part === "page" ? scrollY : part.scrollTop);
  const put = (y) => { if (part === "page") scrollTo({ top: y, behavior: "instant" }); else part.scrollTop = y; };
  const page = () => document.querySelector("#app > .view:last-child");

  function build() {
    rail = document.createElement("div"); rail.className = "slide off"; rail.setAttribute("aria-hidden", "true"); rail.dataset.nodrag = "";
    rail.innerHTML = `<s></s><i></i><b></b>`;
    thumb = rail.querySelector("i"); tag = rail.querySelector("b");
    rail.addEventListener("pointerdown", grab); rail.addEventListener("pointermove", pull);
    for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) rail.addEventListener(k, drop);
    // (the wheel over it moves the layer it belongs to; over the page the browser sees to that)
    rail.addEventListener("wheel", (e) => { if (part !== "page" && !e.ctrlKey) part.scrollTop += e.deltaMode ? e.deltaY * 40 : e.deltaY; }, { passive: true });
  }

  // ---- its place and length ----
  // Under the picture as it stands at the top of the page (every page's picture has one of these names), under the
  // bars where a page has none, and never lower than the middle of the window.
  const SKY = ".wdsky, .whsky, .pw-band, .chero, .rvsky, .qsky, .xsky";
  function under() {
    let y = 84;
    if (part === "page") { const v = page(), s = v && v.querySelector(SKY); if (s) { const r = s.getBoundingClientRect(); if (r.top + scrollY < 90) y = r.bottom + scrollY + 6; } }
    else if (part.classList.contains("ned-sc")) y = part.getBoundingClientRect().top + 26;
    else { const pad = part.querySelector(".sx-pad"); if (pad) y = pad.offsetHeight + 6; }
    return Math.round(Math.min(Math.max(y, 60), innerHeight * 0.5));
  }
  function measure() {
    due = 0;
    if (!on()) { root.classList.remove("sliding-on"); if (rail) rail.classList.add("off"); return; }
    if (!rail) build();
    root.classList.add("sliding-on");
    const now = find(), v = now === "page" ? page() : now, host = now === "page" ? document.body : now.parentElement;
    const other = v !== shown;
    if (other && held) drop();
    part = now; shown = v;
    if (rail.parentElement !== host) host.appendChild(rail);
    const all = part === "page" ? root.scrollHeight : part.scrollHeight, see = part === "page" ? innerHeight : part.clientHeight;
    max = all - see;
    if (!v || max < 24) { rail.classList.add("off"); return; }
    if (!held) top = under();
    room = innerHeight - FOOT - top;
    if (!held) len = Math.round(Math.max(LEAST, Math.min(room * 0.72, room * see / all)));
    rail.style.top = `${top}px`; rail.style.height = `${room}px`; thumb.style.height = `${len}px`;
    paint(); place(); rail.classList.remove("off");
  }
  const again = () => { if (!due) due = requestAnimationFrame(measure); };
  let look = "";
  function paint() {
    const P = Sky.full(), key = P.acc + P.dark; if (key === look) return; look = key;
    rail.style.setProperty("--sla", P.acc); rail.style.setProperty("--slb", P.dark ? Sky.mixc(P.g ? P.gs[0] : "#1B1836", "#FFFFFF", 0.12) : "#FFFFFF");
    rail.classList.toggle("dk", !!P.dark);
  }
  let where = 0;
  function set(p) { where = Math.max(0, Math.min(room - len, p)); thumb.style.transform = `translate3d(0,${where.toFixed(1)}px,0)`; }
  function place() { if (!held && max > 0) set(Math.max(0, Math.min(1, at() / max)) * (room - len)); }

  // ---- pressed and pulled ----
  function grab(e) {
    if (e.button !== 0 || rail.classList.contains("off")) return;
    e.preventDefault(); e.stopPropagation();
    cancelAnimationFrame(glide); glide = 0;
    const y = e.clientY - top, hit = y >= where - 4 && y <= where + len + 4;
    held = { id: e.pointerId, off: hit ? y - where : len / 2, y, to: where, raf: 0, moved: false };
    try { rail.setPointerCapture(e.pointerId); } catch (_) { /* gone */ }
    root.classList.add("sliding"); rail.classList.add("held");
    if (!hit) run(Math.max(0, Math.min(room - len, y - held.off))); else say();
  }
  // Pressed beside it: it glides there, and the page with it.
  function run(to) {
    const from = where, t0 = performance.now(), D = CALM.matches ? 1 : 260;
    held.to = to;
    const step = (t) => {
      if (!held) return;
      const k = Math.min(1, Math.max(0, (t - t0) / D)), f = 1 - Math.pow(1 - k, 3);
      go(from + (held.to - from) * f);
      if (k < 1) glide = requestAnimationFrame(step); else { glide = 0; if (held.up) drop(); }
    };
    glide = requestAnimationFrame(step);
  }
  function pull(e) {
    if (!held || e.pointerId !== held.id) return;
    const y = e.clientY - top; held.y = y; held.to = Math.max(0, Math.min(room - len, y - held.off));
    if (!glide && !held.raf) held.raf = requestAnimationFrame(() => { if (!held) return; held.raf = 0; go(held.to); });
  }
  function go(p) {
    set(p);
    const m = room - len; put(m > 0 ? (where / m) * max : 0);
    say();
  }
  function drop(e) {
    if (!held || (e && e.pointerId !== held.id)) return;
    if (glide && e && e.type !== "pointercancel") { held.up = true; return; }      // (a short press: it arrives first)
    cancelAnimationFrame(glide); glide = 0;
    if (held.raf) { cancelAnimationFrame(held.raf); go(held.to); }
    held = null; root.classList.remove("sliding"); rail.classList.remove("held", "tell");
    again();
  }

  // ---- where the page has come to ----
  let asked = 0, said = "";
  function say() { if (!asked) asked = requestAnimationFrame(() => requestAnimationFrame(() => { asked = 0; if (held) tell(); })); }
  const CARD = ".lcard, .famcard, .ccard, .sxr", text = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
  function here() {
    const box = part === "page" ? page() : part; if (!box) return null;
    const r = box.getBoundingClientRect(), H = innerHeight;
    // a list: the card a little below the pinned bars
    if (box.querySelector(CARD)) {
      for (const y of [0.3, 0.34, 0.38, 0.44, 0.5, 0.58, 0.66]) for (const x of part === "page" ? [0.22, 0.4] : [0.5, 0.75]) {      // (Search: its results stand beside the best match, which stays where it is)
        const c = document.elementFromPoint(r.left + r.width * x, H * y)?.closest?.(CARD);
        if (c && box.contains(c) && !c.closest(".top")) return { t: text(c.querySelector(".w, b, h3")), c: c.style.getPropertyValue("--ca").trim() };
      }
      return at() < innerHeight ? null : undefined;           // (its cards are still being drawn: the last word stays)
    }
    // any other page: the last title above the middle of the window
    let last = null;
    for (const h of box.querySelectorAll(".shd .title, .wcard h3, h2, h3, .sltitle, .ned-doc h4")) { const q = h.getBoundingClientRect(); if (!q.height) continue; if (q.top > H * 0.5) { if (at() < max - 2) break; if (q.top > H - 40) break; } last = h; }
    return last ? { t: text(last), c: "" } : null;
  }
  function tell() {
    const h = here(); if (h === undefined) { setTimeout(() => { if (held) say(); }, 120); return; }
    if (!h || !h.t) { rail.classList.remove("tell"); return; }
    const k = h.t + h.c; if (k !== said) { said = k; tag.textContent = h.t; tag.style.setProperty("--slc", h.c && !rail.classList.contains("dk") ? h.c : ""); }
    tag.style.transform = `translate3d(0,${Math.max(0, Math.min(room - 44, where + len / 2 - 22)).toFixed(1)}px,0)`;
    rail.classList.add("tell");
  }

  // ---- kept in step with the page ----
  addEventListener("scroll", (e) => {
    if (!rail || !part) return;
    const t = e.target === document ? "page" : e.target;
    if (t === part) { place(); if (part !== "page" || !held) busy(); }
  }, { capture: true, passive: true });
  let bz = 0; function busy() { if (!bz) rail.classList.add("busy"); clearTimeout(bz); bz = setTimeout(() => { bz = 0; rail.classList.remove("busy"); }, 700); }
  function start() {
    const app = document.getElementById("app"), srch = () => document.getElementById("srch");
    const RO = "ResizeObserver" in window ? new ResizeObserver(again) : null;
    let sees = [];
    const watch = () => { if (!RO) return; const now = [app, ...document.querySelectorAll("#srch .sx-body, #srch .sx-pad, body > .ned .ned-paper")]; if (now.length === sees.length && now.every((x, i) => x === sees[i])) return; for (const x of sees) RO.unobserve(x); sees = now; for (const x of now) RO.observe(x); };
    // another page: it steps back while the page comes in, then stands at that page's place
    let soon = 0;
    const turned = () => { watch(); if (rail && (find() === "page" ? page() : find()) !== shown) rail.classList.add("off"); clearTimeout(soon); soon = setTimeout(measure, 240); setTimeout(again, 900); };
    const MO = new MutationObserver(turned), cls = new MutationObserver(turned);
    MO.observe(app, { childList: true });
    MO.observe(document.body, { childList: true });
    const s = srch(); if (s) cls.observe(s, { attributes: true, attributeFilter: ["class"] }); else setTimeout(() => { const q = srch(); if (q) cls.observe(q, { attributes: true, attributeFilter: ["class"] }); turned(); }, 2500);
    addEventListener("hashchange", turned); addEventListener("resize", again);
    for (const m of [PC]) if (m.addEventListener) m.addEventListener("change", again);
    setInterval(() => { if (rail && !document.hidden) paint(); }, 60000);
    turned();
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start); else start();
  return { again };
})();
