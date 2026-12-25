/* Wordly web — the word page, recreated from the app (DetailScreen.kt,
   Markdown.kt, GlassTray.kt, Pronounce.kt, Stories.kt, MixUps.kt, Families.kt).
   Numbers are the app's: see the comments beside each piece. */
"use strict";

const Word = (() => {
  const { Spring, tween, ease, onFrame } = Motion;
  const overshoot = ease.overshoot(1.0);
  // The first screen's lines all start within maxStart, at ONE even pace: up
  // to `stagger` apart, closer when the screen holds more lines (a long entry
  // never bunches up at the bottom). Same rule as the app (Markdown.kt).
  const LINE = { stagger: 70, duration: 560, maxStart: 1500, rise: 14 };

  // ---- colours -------------------------------------------------------------
  const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  // The word's own colour, softened 42% towards white on the dark page (as is on the cream one).
  function accentOf(seed) {
    const [r, g, b] = rgbOf(PALETTE[((seed % 10) + 10) % 10][0]);
    const m = (c) => (Settings.isDark() ? Math.round(c + (255 - c) * 0.42) : c);
    return [m(r), m(g), m(b)];
  }

  // ---- the line-by-line reveal (Markdown.kt RevealingTextView) -------------
  // Each line of text fades up 14 px with a soft overshoot over 560 ms, one
  // line every 70 ms (start times capped at 1.2 s so long entries never crawl).
  // Table rows count as lines. Returns when the last line starts.
  const KEYS = Array.from({ length: 15 }, (_, i) => {
    const t = i / 14;
    return { opacity: t, transform: `translate3d(0, ${((1 - overshoot(t)) * LINE.rise).toFixed(2)}px, 0)` };
  });
  function revealLines(root, startDelay = 0) {
    // Each word goes in its own box so it can move, but the spaces stay
    // OUTSIDE the boxes: the text wraps exactly as plain text would, so the
    // page looks the same during and after the reveal (the boxes stay).
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement.closest("table") || !n.nodeValue.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    for (const t of texts) {
      const frag = document.createDocumentFragment();
      for (const tok of t.nodeValue.split(/(\s+)/)) {
        if (!tok) continue;
        if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(tok)); continue; }
        const s = document.createElement("span");
        s.className = "rv";
        s.textContent = tok;
        frag.appendChild(s);
      }
      t.replaceWith(frag);
    }
    glueTouching(root);
    // Group the pieces into the lines the reader sees. As in the app (where a
    // paragraph gap is itself an empty line of the text), moving on to a new
    // block — paragraph, heading, list, quote — adds one extra beat.
    const units = [...root.querySelectorAll(".rv, tr")];
    const blockOf = (u) => { let n = u; while (n.parentElement && n.parentElement !== root) n = n.parentElement; return n; };
    let line = -1, lastTop = null, lastBlock = null;
    const lineOf = [], tops = [];
    for (const u of units) {
      const top = Math.round(u.getBoundingClientRect().top);
      tops.push(top);
      const block = blockOf(u);
      if (lastBlock !== null && block !== lastBlock) line += 1;          // the gap line
      if (u.tagName === "TR" || lastTop === null || Math.abs(top - lastTop) > 3 || block !== lastBlock) line += 1;
      lastTop = top; lastBlock = block;
      lineOf.push(line);
    }
    const lines = line + 1;
    // Further down than this: off screen until long after the cascade ends.
    // Measured from the top of the text, not the screen — while the page
    // slides in (e.g. from the home cards) it can still be off screen itself.
    const rootTop = root.getBoundingClientRect().top;
    const below = rootTop + innerHeight + 240;
    // How many lines fit on the first screen (where the text starts, kept
    // sensible while a page slides in) → one even beat for all of them.
    const room = innerHeight - Math.min(Math.max(rootTop, 0), innerHeight / 2);
    let onScreen = 0;
    units.forEach((u, i) => { if (tops[i] - rootTop < room) onScreen = Math.max(onScreen, lineOf[i] + 1); });
    const beat = onScreen > 1 ? Math.min(LINE.stagger, LINE.maxStart / (onScreen - 1)) : LINE.stagger;
    const delayOf = (i) => startDelay + Math.min(lineOf[i] * beat, LINE.maxStart);
    units.forEach((u, i) => {
      if (tops[i] > below) return;
      u.animate(KEYS, { duration: LINE.duration, delay: delayOf(i), fill: "backwards" });
    });
    // What isn't a word — list bullets and numbers, a quote's bar, a divider —
    // stays hidden (class "rvh", see word.css) until the first line it belongs
    // to (for a divider: the line after it) starts to rise. Only the marks
    // themselves are hidden, never the element, so the words' own rise is
    // untouched (Safari mishandles words rising inside a fading parent).
    for (const el of root.querySelectorAll("li, blockquote, hr")) {
      const i = el.tagName === "HR"
        ? units.findIndex((u) => el.compareDocumentPosition(u) & Node.DOCUMENT_POSITION_FOLLOWING)
        : units.findIndex((u) => el.contains(u));
      if (i < 0 || tops[i] > below) continue;
      el.classList.add("rvh");
      setTimeout(() => el.classList.remove("rvh"), delayOf(i) + 60);
    }
    return startDelay + Math.min(Math.max(0, lines - 1) * beat, LINE.maxStart);
  }
  // Boxes that touch with no space between them, across a tag ("(" + <em>afer</em>, <b>it</b> + ".")
  // would let a line break between them, so a full stop or comma could start a line on its own.
  // Each such run of touching boxes is held together in one span that doesn't wrap; every box
  // inside still rises on its own (13 Dec 2026).
  function glueTouching(root) {
    const rvs = [...root.querySelectorAll(".rv")], chains = [];
    const blockOf = (n) => { let x = n.parentElement; while (x && x !== root && getComputedStyle(x).display.startsWith("inline")) x = x.parentElement; return x; };
    const r = document.createRange();
    for (let i = 0; i + 1 < rvs.length; i++) {
      const a = rvs[i], b = rvs[i + 1];
      r.setStartAfter(a); r.setEndBefore(b);
      if (r.toString() !== "" || r.cloneContents().querySelector("br, img") || blockOf(a) !== blockOf(b)) continue;
      const last = chains[chains.length - 1];
      if (last && last[last.length - 1] === a) last.push(b); else chains.push([a, b]);
    }
    for (const c of chains) {
      if (c.reduce((n, x) => n + x.textContent.length, 0) > 24) continue;   // a very long run may still need to wrap
      r.setStartBefore(c[0]); r.setEndAfter(c[c.length - 1]);
      const g = document.createElement("span");
      g.className = "rvg";
      g.appendChild(r.extractContents());
      r.insertNode(g);
    }
  }
  // One element rising like a line of text (cards that follow the text).
  function riseAt(el, delay) {
    el.animate(KEYS, { duration: LINE.duration, delay: Math.max(0, delay), fill: "backwards" });
  }

  // A section's icon from its heading (Markdown.kt sectionIcon).
  // The standard section names (definitions pass, Dec 2026) each have one fixed icon;
  // other (word-specific) titles fall back to the keyword guesses below.
  const SEC_ICON = {
    "breaking it down": "ic_col_book", "telling the meanings apart": "ic_col_venn", "how the meanings connect": "ic_col_venn",
    "what it looks like": "ic_col_bulb", "what it describes": "ic_col_badge", "examples": "ic_col_quote", "how to use it": "ic_col_exam",
    "common phrases": "ic_col_chat", "where it's used": "ic_col_people", "british and american english": "ic_col_globe",
    "tone and feeling": "ic_col_heart", "how strong it is": "ic_col_pulse", "similar words": "ic_col_notequal", "similar phrases": "ic_col_notequal",
    "opposites": "ic_col_scales", "what it doesn't mean": "ic_col_warning", "common mistakes": "ic_col_warning", "word family": "ic_col_root",
    "where it comes from": "ic_col_scroll", "remember it": "ic_col_head", "in short": "ic_col_star",
  };
  function sectionIcon(heading) {
    const h = heading.toLowerCase().replace(/[’]/g, "'").trim(), has = (...w) => w.some((x) => h.includes(x));
    if (SEC_ICON[h]) return SEC_ICON[h];
    if (/^meaning \d+\s*:/.test(h)) return "ic_col_book";
    if (has("not ", " not", "mistake", "trap", "avoid", "wrong", "misuse", "careful", "pitfall", "error")) return "ic_col_warning";
    if (has(" vs", "vs.", "versus", "difference", "differs", "differ from", "compare", "similar", "confus", "close in meaning", "synonym", "opposite", "antonym")) return "ic_col_notequal";
    if (has("example", "sentence", "in use", "in action", "in context", "real life", "quote")) return "ic_col_quote";
    if (has("origin", "story", "history", "etymolog", "comes from", "where the word", "root")) return "ic_col_scroll";
    if (has("phrase", "collocation", "partner", "expression", "combination", "pair")) return "ic_col_chat";
    if (has("picture", "imagine", "image", "visual", "analogy", "metaphor", "think of")) return "ic_col_bulb";
    if (has("tone", "feel", "connotation", "emotion", "mood", "intensity", "shade")) return "ic_col_heart";
    if (has("summary", "remember", "putting it", "key ", "takeaway", "stick", "memory", "in short", "quick")) return "ic_col_star";
    if (has("where", "used", "usage", "context", "field", "situation", "world")) return "ic_col_globe";
    if (has("people", "person", "who ")) return "ic_col_people";
    return "ic_col_book";
  }

  // ---- speech + the sound bars (Pronounce.kt EqualizerBars) ---------------
  const speech = { preparing: false, speaking: false, listeners: new Set(), dur: 0, t0: 0 };   // dur: the clip's length (s), t0: when it began
  function setSpeech(p, s) { speech.preparing = p; speech.speaking = s; speech.listeners.forEach((f) => f()); }
  // Wordly's own clips (data/say/, made from each word's pronunciation spelling).
  // The file name is worked out from the word + spelling (tools/pack_audio.py
  // webname), so a tap plays at once with nothing to look up first.
  const pronOf = new Map();          // word (lower case) → its spelling, as pages load
  // Names that differ only in capitals (Digest DY-jest / dy-JEST) would be one file on
  // Windows, so one of each pair gets a new name (tools/web_audio.py writes this list).
  const SAYFIX = /*SAYFIX*/{"digest__dy_JEST":"digest__dy_JEST_2","discharge__dis_CHARJ":"discharge__dis_CHARJ_2","ferment__fur_MENT":"ferment__fur_MENT_2","import__im_PORT":"import__im_PORT_2","imprint__im_PRINT":"imprint__im_PRINT_2","incense__in_SENS":"incense__in_SENS_2","inlay__in_LAY":"inlay__in_LAY_2","interdict__in_tur_DIKT":"interdict__in_tur_DIKT_3","intern__in_TURN":"intern__in_TURN_2","intrigue__in_TREEG":"intrigue__in_TREEG_2","override__oh_vur_RYD":"override__oh_vur_RYD_3","pervert__pur_VURT":"pervert__pur_VURT_2","preload__pree_LOHD":"preload__pree_LOHD_2","purport__pur_PORT":"purport__pur_PORT_2","rethink__ree_THINGK":"rethink__ree_THINGK_2","rewrite__ree_RYT":"rewrite__ree_RYT_2","survey__sur_VAY":"survey__sur_VAY_2","torment__tor_MENT":"torment__tor_MENT_2","transfer__trans_FUR":"transfer__trans_FUR_2","transport__trans_PORT":"transport__trans_PORT_2","underground__uhn_dur_GROWND":"underground__uhn_dur_GROWND_3","uplift__uhp_LIFT":"uplift__uhp_LIFT_2"}/*END SAYFIX*/;
  const sayFile = (word, pron) => {
    const n = word.toLowerCase().replace(/[^a-z0-9]+/g, "_") + "__" + pron.replace(/[^A-Za-z0-9]+/g, "_");
    return "data/say/" + (SAYFIX[n] || n) + ".mp3";
  };
  // Clips play through Web Audio, not an <audio> element: iPhone shows every
  // <audio> sound as "Now Playing" in the Dynamic Island / lock screen, but not
  // these. The session type "playback" keeps them audible with the silent switch
  // on (like the app, which plays on media volume). The context is made and
  // resumed inside the tap, as iPhone requires.
  // iPhone still lists a page under Now Playing while its audio context stays
  // open, so the context is closed a moment after each word ends (a new one is
  // made on the next tap; decoded sounds are kept and work in any context).
  let ctx = null, clip = null, tapN = 0, closeTimer = 0;
  function releaseCtx() {
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      if (clip || !ctx) return;
      const c = ctx; ctx = null;
      c.close().catch(() => {});
      try { if (navigator.mediaSession) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = "none"; } } catch (_) {}
    }, 400);
  }
  const buffers = new Map();         // file → decoded sound (last 30 kept)
  function audioCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (_) {}
    clearTimeout(closeTimer);
    if (!ctx || ctx.state === "closed") ctx = new AC();
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    return ctx;
  }
  // A word's sound fetched ahead (Home does it for each word as it comes), so a tap plays it at once.
  const raws = new Map();            // file → its bytes on the way
  function prefetch(word, pron) {
    pron = pron || pronOf.get(word.toLowerCase());
    if (!pron) return;
    const f = sayFile(word, pron);
    if (buffers.has(f) || raws.has(f)) return;
    const p = fetch(f).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("no clip"))));
    p.catch(() => raws.delete(f));
    raws.set(f, p);
    if (raws.size > 12) raws.delete(raws.keys().next().value);
  }
  async function loadClip(c, file) {
    if (buffers.has(file)) return buffers.get(file);
    const pre = raws.get(file); raws.delete(file);
    const raw = pre ? (await pre).slice(0) : await fetch(file).then((r) => { if (!r.ok) throw new Error("no clip"); return r.arrayBuffer(); });
    const buf = await new Promise((ok, no) => c.decodeAudioData(raw, ok, no));
    buffers.set(file, buf);
    if (buffers.size > 30) buffers.delete(buffers.keys().next().value);
    return buf;
  }
  function stopClip() { if (clip) { clip.onended = null; try { clip.stop(); } catch (_) {} clip = null; } }
  function speak(word, pron) {
    pron = pron || pronOf.get(word.toLowerCase());
    const n = ++tapN;
    stopClip();
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    const c = pron && audioCtx();
    if (c) {
      setSpeech(true, false);
      loadClip(c, sayFile(word, pron)).then((buf) => {
        if (n !== tapN || c.state === "closed") return;  // a newer tap took over
        const s = c.createBufferSource();
        s.buffer = buf; s.connect(c.destination);
        s.onended = () => { if (clip === s) { clip = null; setSpeech(false, false); releaseCtx(); } };
        clip = s; s.start();
        speech.dur = buf.duration; speech.t0 = performance.now();
        setSpeech(false, true);
      }).catch(() => { if (n === tapN) { releaseCtx(); voice(word); } });    // no clip → the device's voice
      return;
    }
    voice(word);
  }
  function voice(word) {
    if (!("speechSynthesis" in window)) { setSpeech(false, false); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(word);
    u.lang = "en-US";
    const v = speechSynthesis.getVoices().find((x) => x.lang === "en-US" && x.localService) ||
      speechSynthesis.getVoices().find((x) => x.lang && x.lang.startsWith("en"));
    if (v) u.voice = v;
    u.onstart = () => { speech.dur = 0.35 + 0.075 * word.length; speech.t0 = performance.now(); setSpeech(false, true); };
    u.onend = u.onerror = () => setSpeech(false, false);
    setSpeech(true, false);
    speechSynthesis.speak(u);
  }
  // The say-it line's speaker (Pronounce.kt SpeakerGlyph): a cone and two
  // sound waves that pulse in turn while the word is spoken.
  const SPEAKER = `<svg class="spk" viewBox="0 0 20 20" aria-hidden="true"><path d="M1.2 7.4H5.2L10 3.4V16.6L5.2 12.6H1.2Z" fill="currentColor"/>
    <path class="w1" d="M12.28 7.47A3.4 3.4 0 0 1 12.28 12.53" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
    <path class="w2" d="M14.42 5.09A6.6 6.6 0 0 1 14.42 14.91" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;
  // PEN-i-tuhns: the stressed (capital) syllable bold, the rest softer, the hyphens softest.
  const sayItHtml = (pron) => pron.split(/([-\s]+)/).filter(Boolean)
    .map((p) => (/^[-\s]+$/.test(p) || p === "or" ? `<i>${esc(p)}</i>` : /[A-Z]/.test(p) ? `<b>${esc(p)}</b>` : `<span>${esc(p)}</span>`)).join("");
  function equalizer(svg) {
    const bars = [...svg.querySelectorAll("rect")];
    const REST = [0.55, 0.9, 0.45, 0.72];
    const H = 22;
    const draw = (heights, alpha) => bars.forEach((b, i) => {
      const h = H * heights[i];
      b.setAttribute("y", ((H - h) / 2).toFixed(2));
      b.setAttribute("height", h.toFixed(2));
      b.setAttribute("opacity", alpha);
    });
    draw(REST, 1);
    let stop = null;
    const fos = ease.fastOutSlowIn;
    const update = () => {
      if (!speech.preparing && !speech.speaking) { stop && stop(); stop = null; draw(REST, 1); return; }
      if (stop) return;
      const t0 = performance.now();
      stop = onFrame((now) => {
        const t = now - t0;
        if (speech.speaking) {
          // Each bar 0.30 ↔ 1 over 360 + i·110 ms, reversing (FastOutSlowIn).
          draw(bars.map((_, i) => {
            const d = 360 + i * 110, k = (t / d) % 2, p = k < 1 ? k : 2 - k;
            return 0.30 + 0.70 * fos(p);
          }), 1);
        } else {
          // A loading wave: 900 ms, each bar a fifth of a turn behind.
          const w = (t % 900) / 900;
          draw(bars.map((_, i) => 0.32 + 0.55 * (0.5 + 0.5 * Math.sin((w - i * 0.2) * 2 * Math.PI))), 0.8);
        }
      });
    };
    speech.listeners.add(update);
    return () => speech.listeners.delete(update);
  }

  // ---- the glass tray (GlassTray.kt) ---------------------------------------
  const BACK = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19.2 12H4.8M10.8 5.76L4.56 12l6.24 6.24"/></svg>`;
  const EQ = `<svg width="22" height="22" viewBox="0 0 22 22">${[0, 1, 2, 3].map((i) => {
    const gap = 22 * 0.13, w = (22 - gap * 3) / 4;
    return `<rect x="${(i * (w + gap)).toFixed(2)}" width="${w.toFixed(2)}" rx="${(w / 2).toFixed(2)}" fill="currentColor"/>`;
  }).join("")}</svg>`;
  // The saved gold (a deeper amber on the light glass) and the tray's ink.
  const GOLD = "var(--saved)";
  const glassRgb = () => (Settings.isDark() ? ["255,203,107", "255,255,255"] : ["199,136,26", "38,40,46"]);

  function tray(entry, onBack, seed) {
    const el = document.createElement("div");
    el.className = "tray2";
    const saved = () => isSaved(entry.id);
    el.innerHTML = `<canvas class="fx"></canvas><div class="glass">
      <button class="slot" data-press="tray" data-k="back" aria-label="Back">${BACK}<b>Back</b></button>
      <button class="slot" data-press="tray" data-k="listen" aria-label="Hear the word">${EQ}</button>
      <button class="slot" data-press="tray" data-k="font" aria-label="Font settings"><span class="aa"><span class="A">A</span><span class="a">a</span></span><b>Text</b></button>
      <button class="slot" data-press="tray" data-k="mark" aria-label="Save word"><span class="mk">${saved() ? ICONS.ic_bookmark_filled : ICONS.ic_bookmark_outline}</span><b class="mkt">${saved() ? "Saved" : "Save"}</b></button>
      <button class="slot" data-press="tray" data-k="share" aria-label="Share this word"><span class="sh" style="display:block;width:21px;height:21px">${ICONS.ic_share}</span><b>Share</b></button>
    </div>`;
    const mk = el.querySelector(".mk");
    mk.style.cssText = `display:block;width:24px;height:24px;color:${saved() ? GOLD : "var(--tray-ink)"}`;
    el.querySelector(".sh svg").style.cssText = "width:21px;height:21px";
    mk.querySelector("svg").style.cssText = "width:24px;height:24px";
    const stopEq = equalizer(el.querySelector('[data-k="listen"] svg'));

    // Appears with spring(0.6, 300): rises 64 dp, grows from 0.82, fades in.
    new Spring(0, { damping: 0.6, stiffness: 300, onUpdate: (a) => {
      el.style.opacity = Math.min(1, Math.max(0, a));
      el.style.transform = `translateX(-50%) translate3d(0, ${((1 - a) * 64).toFixed(1)}px, 0) scale(${(0.82 + 0.18 * a).toFixed(4)})`;
    } }).to(1);

    // Effects layer: ripple rings and the save burst, drawn past the pill's edge.
    const canvas = el.querySelector(".fx");
    const ctx = canvas.getContext("2d");
    const fx = [];
    let fxStop = null;
    function paint() {
      const r = canvas.getBoundingClientRect();
      const d = devicePixelRatio || 1;
      if (canvas.width !== Math.round(r.width * d)) { canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, r.width, r.height);
      const now = performance.now();
      for (let i = fx.length - 1; i >= 0; i--) {
        const f = fx[i];
        const t = Math.min(1, (now - f.t0) / f.dur);
        if (t >= 1) { fx.splice(i, 1); continue; }
        f.draw(ctx, f.x - r.left, f.y - r.top, f.ease(t));
      }
      if (!fx.length) { fxStop && fxStop(); fxStop = null; ctx.clearRect(0, 0, r.width, r.height); }
    }
    function addFx(target, dur, easing, draw) {
      const b = target.getBoundingClientRect();
      fx.push({ x: b.left + b.width / 2, y: b.top + b.height / 2, t0: performance.now(), dur, ease: easing, draw });
      if (!fxStop) fxStop = onFrame(() => { paint(); });
    }
    // Tap ripple (480 ms, LinearOutSlowIn): a soft disc and a ring swelling out.
    const ripple = (c, x, y, t) => {
      const W = glassRgb()[1];
      const out = 1 - (1 - t) * (1 - t);
      c.fillStyle = `rgba(${W},${0.10 * (1 - t)})`;
      c.beginPath(); c.arc(x, y, 16 + 10 * out, 0, Math.PI * 2); c.fill();
      c.strokeStyle = `rgba(${W},${0.55 * (1 - t)})`;
      c.lineWidth = 1.6 * (1 - t) + 0.4;
      c.beginPath(); c.arc(x, y, 16 + 18 * out, 0, Math.PI * 2); c.stroke();
    };
    // Save splash (820 ms): a gold ring, then two rings of gold/white dots.
    const burst = (c, x, y, t) => {
      const [G, W] = glassRgb();
      const out = 1 - (1 - t) ** 3;
      const rt = Math.min(1, t / 0.7), rout = 1 - (1 - rt) * (1 - rt);
      c.strokeStyle = `rgba(${G},${(1 - rt) * 0.9})`;
      c.lineWidth = 3 * (1 - rt) + 0.5;
      c.beginPath(); c.arc(x, y, 12 + 22 * rout, 0, Math.PI * 2); c.stroke();
      const fade = t < 0.55 ? 1 : (1 - t) / 0.45;
      for (let i = 0; i < 16; i++) {
        const outer = i % 2 === 0;
        const a = ((i * 22.5) - 90 + (outer ? 0 : 11.25)) * Math.PI / 180;
        const reach = outer ? 40 : 27;
        const dd = 10 + (reach - 10) * out;
        const rr = (outer ? 4.2 : 3.0) * (1 - 0.55 * out);
        c.fillStyle = (i % 4 === 0 || i % 4 === 3) ? `rgba(${G},${fade})` : `rgba(${W},${fade})`;
        c.beginPath(); c.arc(x + Math.cos(a) * dd, y + Math.sin(a) * dd, rr, 0, Math.PI * 2); c.fill();
      }
    };

    // Each button: ripple + its own gesture (kicked to 1, spring(0.42, 380) back).
    function kick(apply) {
      const s = new Spring(1, { damping: 0.42, stiffness: 380, onUpdate: apply });
      apply(1);
      s.to(0);
    }
    el.querySelector(".glass").addEventListener("click", (ev) => {
      const b = ev.target.closest(".slot");
      if (!b) return;
      addFx(b, 480, ease.linearOutSlowIn, ripple);
      if (navigator.vibrate) navigator.vibrate(8);
      const k = b.dataset.k;
      if (k === "back") {
        const svg = b.querySelector("svg");
        kick((v) => { svg.style.transform = `translateX(${(-6 * v).toFixed(2)}px)`; });
        setTimeout(onBack, 170);
      } else if (k === "listen") {
        speak(entry.word);
      } else if (k === "font") {
        const A = b.querySelector(".A"), a = b.querySelector(".a");
        kick((v) => { A.style.transform = `scale(${(1 + 0.22 * v).toFixed(4)})`; a.style.transform = `translateY(${(-4 * Math.max(0, v)).toFixed(2)}px)`; });
        setTimeout(() => go("#/settings/font"), 170);
      } else if (k === "share") {
        const svg = b.querySelector(".sh");
        kick((v) => { svg.style.transform = `translate(${(2 * v).toFixed(2)}px, ${(-2 * v).toFixed(2)}px) rotate(${(-24 * v).toFixed(2)}deg)`; });
        setTimeout(() => Menu.shareWord(entry, seed), 200);
      } else if (k === "mark") {
        // A word already kept (Saved or any list) opens the "My lists" sheet;
        // otherwise the tap saves it, with the gold pop and the saved note.
        if (Lists.keptAnywhere(entry.id)) {
          Lists.saveSheet(entry, () => refreshMark());
          return;
        }
        const on = toggleSaved(entry.id);
        // Crossfade to the filled gold mark (200 ms) with a springy pop.
        mk.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 200 });
        mk.innerHTML = on ? ICONS.ic_bookmark_filled : ICONS.ic_bookmark_outline;
        mk.querySelector("svg").style.cssText = "width:24px;height:24px";
        mk.style.color = on ? GOLD : "var(--tray-ink)";
        el.querySelector(".mkt").textContent = on ? "Saved" : "Save";
        if (on) {
          new Spring(0.55, { damping: 0.36, stiffness: 520, onUpdate: (v) => { mk.style.transform = `scale(${v.toFixed(4)})`; } }).to(1);
          addFx(b, 820, ease.linearOutSlowIn, burst);
          savedNote(entry);
        }
      }
    });
    function refreshMark() {
      const on = Lists.keptAnywhere(entry.id);
      mk.innerHTML = on ? ICONS.ic_bookmark_filled : ICONS.ic_bookmark_outline;
      mk.querySelector("svg").style.cssText = "width:24px;height:24px";
      mk.style.color = on ? GOLD : "var(--tray-ink)";
      el.querySelector(".mkt").textContent = on ? "Saved" : "Save";
    }
    el.refreshMark = refreshMark;
    el.cleanup = () => stopEq();
    refreshMark();
    return el;
  }

  // ---- Save: "the word flies in" (user's pick, 12 Dec 2026) ---------------------------------
  // Save: the word lifts off the page in a chip of the hour's colour, is tossed in an arc (slow at
  // the top, quicker as it falls) with a little trail, and drops into Save, which squashes as it
  // catches it, pops, ripples, fills with the colour from the top, flicks a few sparks and flips its
  // label to Saved. Unsave: the bookmark gives a little shake and empties while the word rises out
  // as a faint outline and fades; the label flips back. Both resolve when the motion is over.
  const hourAccent = (el) => getComputedStyle(el).getPropertyValue("--gacc").trim() || "#FFC24B";
  function inkOn(c) {
    const t = document.createElement("i"); t.style.color = c; document.body.appendChild(t);
    const m = (getComputedStyle(t).color.match(/[\d.]+/g) || [255, 255, 255]).map(Number); t.remove();
    return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255 > 0.6 ? "#2B1B54" : "#FFFFFF";
  }
  function fillCopy(keep, acc) {          // a copy of the bookmark, filled, laid exactly over it
    const svg = keep.querySelector("svg"), ov = svg.cloneNode(true);
    ov.querySelectorAll("path").forEach((p) => { p.setAttribute("fill", acc); p.setAttribute("stroke", acc); p.style.fill = acc; });
    const r = svg.getBoundingClientRect();
    Object.assign(ov.style, { position: "absolute", left: svg.offsetLeft + "px", top: svg.offsetTop + "px", width: r.width + "px", height: r.height + "px", pointerEvents: "none" });
    keep.appendChild(ov);
    return ov;
  }
  function flipLabel(b, to, delay) {
    const from = b.textContent;
    b.style.display = "inline-grid";
    b.innerHTML = `<span style="grid-area:1/1">${esc(from)}</span><span style="grid-area:1/1">${esc(to)}</span>`;
    const [x, y] = b.children;
    x.animate([{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-8px)" }], { duration: 180, delay, fill: "both", easing: "ease-in" });
    y.animate([{ opacity: 0, transform: "translateY(9px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 300, delay: delay + 60, fill: "both", easing: "cubic-bezier(.3,1.5,.5,1)" });
  }
  function burst(cx, cy, acc, delay, n = 7) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i - (n - 1) / 2) * (Math.PI * 1.25 / (n - 1)), r = 22 + (i % 2) * 9, s = document.createElement("span"), z = i % 2 ? 4 : 6;
      s.style.cssText = `position:fixed;z-index:81;left:${cx - z / 2}px;top:${cy - z / 2}px;width:${z}px;height:${z}px;border-radius:50%;background:${acc};box-shadow:0 0 6px ${acc};pointer-events:none`;
      document.body.appendChild(s);
      s.animate([{ transform: "translate(0,0) scale(.3)", opacity: 0 }, { transform: `translate(${Math.cos(a) * r * 0.55}px,${Math.sin(a) * r * 0.55}px) scale(1.1)`, opacity: 1, offset: 0.35 },
        { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) scale(.2)`, opacity: 0 }], { duration: 440, delay, easing: "cubic-bezier(.2,.8,.3,1)", fill: "both" }).onfinish = () => s.remove();
    }
  }
  function flyIntoSave(view, keep, word) {
    const acc = hourAccent(keep), svg = keep.querySelector("svg"), b = keep.querySelector("b");
    const mini = view.querySelector(".pw-mini"), big = view.querySelector(".wp-head .word");
    const src = (mini && +getComputedStyle(mini).opacity > 0.5 ? mini.querySelector(".mw b") : big) || big;
    const fr = src.getBoundingClientRect(), to = svg.getBoundingClientRect();
    const chip = document.createElement("div");
    chip.className = "flychip"; chip.textContent = word;
    chip.style.background = acc; chip.style.color = inkOn(acc);
    chip.style.boxShadow = `0 0 0 4px color-mix(in srgb, ${acc} 32%, transparent), 0 10px 26px rgba(0,0,0,.28)`;
    document.body.appendChild(chip);
    const cw = chip.offsetWidth, ch = chip.offsetHeight;
    const x0 = fr.left + Math.min(fr.width, 240) / 2, y0 = fr.top + fr.height / 2 - 14;
    const x1 = to.left + to.width / 2, y1 = to.top + to.height / 2;
    const cx = x0 + (x1 - x0) * 0.8, cy = Math.min(y0, y1) - 90;     // the toss: up first, then down into Save
    const at = (u) => [(1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1];
    const pos = (x, y, s, o, off) => ({ transform: `translate(${(x - cw / 2).toFixed(1)}px,${(y - ch / 2).toFixed(1)}px) scale(${s.toFixed(3)})`, opacity: o, offset: off });
    const LIFT = 0.2, N = 12, kf = [pos(x0, y0 + 14, 0.88, 0, 0), pos(x0, y0, 1.06, 1, LIFT)];
    for (let i = 1; i <= N; i++) {
      const t = i / N, u = Math.pow(t, 1.45), [x, y] = at(u);       // slow at the top, quicker as it falls
      kf.push(pos(x, y, 1.06 - 0.9 * Math.pow(t, 1.2), i === N ? 0 : 1, LIFT + (1 - LIFT) * t));
    }
    const D = 760;
    chip.animate(kf, { duration: D, easing: "linear", fill: "both" }).onfinish = () => chip.remove();
    // a little trail of glowing dots behind the word
    for (let k = 1; k <= 3; k++) {
      const d = document.createElement("span"), z = 9 - k * 2;
      d.style.cssText = `position:fixed;z-index:79;left:0;top:0;width:${z}px;height:${z}px;border-radius:50%;background:${acc};box-shadow:0 0 8px ${acc};pointer-events:none;opacity:0`;
      document.body.appendChild(d);
      const tk = [];
      for (let i = 0; i <= N; i++) { const t = i / N, [x, y] = at(Math.pow(t, 1.45)); tk.push({ transform: `translate(${(x - z / 2).toFixed(1)}px,${(y - z / 2).toFixed(1)}px)`, opacity: i === 0 || i === N ? 0 : 0.75 - k * 0.18, offset: t }); }
      d.animate(tk, { duration: D * (1 - LIFT), delay: D * LIFT + k * 45, easing: "linear", fill: "both" }).onfinish = () => d.remove();
    }
    // the catch
    const C = D - 70;
    const ov = fillCopy(keep, acc);
    ov.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 240, delay: C + 20, easing: "cubic-bezier(.3,.7,.4,1)", fill: "both" });
    const squash = [{ transform: "scale(1)" }, { transform: "scaleX(1.18) scaleY(.8)", offset: 0.18 }, { transform: "scale(1.34)", offset: 0.5 }, { transform: "scale(.95)", offset: 0.78 }, { transform: "scale(1)" }];
    for (const x of [svg, ov]) { x.style.transformOrigin = "50% 60%"; x.animate(squash, { duration: 520, delay: C, easing: "ease-out" }); }
    const ring = document.createElement("span"), rz = 34;
    ring.style.cssText = `position:fixed;z-index:80;left:${x1 - rz / 2}px;top:${y1 - rz / 2}px;width:${rz}px;height:${rz}px;border-radius:50%;border:2px solid ${acc};pointer-events:none;opacity:0`;
    document.body.appendChild(ring);
    ring.animate([{ transform: "scale(.5)", opacity: 0.95 }, { transform: "scale(2.1)", opacity: 0 }], { duration: 560, delay: C + 30, easing: "cubic-bezier(.2,.7,.3,1)", fill: "both" }).onfinish = () => ring.remove();
    burst(x1, y1, acc, C + 60);
    flipLabel(b, "Saved", C + 40);
    setTimeout(() => { if (navigator.vibrate) navigator.vibrate([10, 40, 14]); }, C);
    return new Promise((res) => setTimeout(() => { ov.remove(); res(); }, C + 560));
  }
  function flyOutOfSave(keep, word) {
    const acc = hourAccent(keep), svg = keep.querySelector("svg"), b = keep.querySelector("b");
    keep.classList.remove("on");                        // the outline shows as the colour drains away
    const ov = fillCopy(keep, acc);
    ov.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(100% 0 0 0)" }], { duration: 340, delay: 60, easing: "cubic-bezier(.5,0,.6,1)", fill: "both" });
    const shake = [{ transform: "rotate(0)" }, { transform: "rotate(-11deg)", offset: 0.22 }, { transform: "rotate(9deg)", offset: 0.5 }, { transform: "rotate(-4deg)", offset: 0.76 }, { transform: "rotate(0)" }];
    for (const x of [svg, ov]) { x.style.transformOrigin = "50% 15%"; x.animate(shake, { duration: 500, easing: "ease-out" }); }
    const r = svg.getBoundingClientRect(), x1 = r.left + r.width / 2, y1 = r.top + r.height / 2;
    const ghost = document.createElement("div");
    ghost.className = "flychip ghost"; ghost.textContent = word; ghost.style.color = acc; ghost.style.borderColor = acc;
    document.body.appendChild(ghost);
    const cw = ghost.offsetWidth, ch = ghost.offsetHeight, P = (y, s, o, blur) => ({ transform: `translate(${(x1 - cw / 2).toFixed(1)}px,${(y - ch / 2).toFixed(1)}px) scale(${s})`, opacity: o, filter: `blur(${blur}px)` });
    ghost.animate([P(y1 - 6, 0.3, 0, 0), { ...P(y1 - 56, 0.75, 0.95, 0), offset: 0.35 }, P(y1 - 170, 0.9, 0, 3)], { duration: 680, delay: 40, easing: "cubic-bezier(.2,.6,.3,1)", fill: "both" }).onfinish = () => ghost.remove();
    flipLabel(b, "Save", 140);
    return new Promise((res) => setTimeout(() => { ov.remove(); res(); }, 720));
  }

  // ---- word page: the calm bar (user's pick, 12 Dec 2026) -----------------------------------
  // Nothing above or on the picture or sky: no top row, no raised button. Home's glass bar, snapped
  // to the bottom edge, flat and labelled: Back · Home · Game · Font · Save · Share ("Way home A",
  // 13 Dec 2026: Back says where it goes, Home is always beside it; nav.js Nav.dock).
  // Save keeps the word (Saved, filled); tapping Saved unsaves.
  // A word kept only in a named list opens the lists sheet instead. While reading down, the bar
  // tucks away out of sight (no reading line any more: user, 12 Dec 2026); it comes back when
  // scrolling up a little or at the end. Returns nothing (there is no top row).
  const wideOn = () => typeof Wide !== "undefined" && Wide.on;   // a laptop, a desktop, an iPad (wide.js)
  function wordBar(view, e, seed, headPron) {
    view.classList.add("wbar");
    const SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M7 11H5v10h14V11h-2"/></svg>';
    const BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 3.5h11v17L12 16.5l-5.5 4z"/></svg>';
    const box = document.createElement("div"); box.innerHTML = Painted.dock("");
    const desk = wideOn() && Wide.desk, nav = desk ? view.querySelector(".wdbi") : box.firstElementChild;
    if (desk) {
      // A laptop (owner, 24 Dec 2026: Design 1): the same buttons stand over the sky, the way back at the left, Font,
      // Save and Share at the right, and stay at the top as the page scrolls. Home and Game are in the side menu.
      nav.prepend(Nav.pill());
      nav.insertAdjacentHTML("beforeend", `<a href="#/settings/font" class="wdb font" aria-label="Font" data-press="0.96"><span class="aa"><span class="A">A</span><span class="a">a</span></span><b>Font</b></a>
        <a class="wdb keep" role="button" tabindex="0" aria-label="Save" data-press="0.96">${BOOK}<b>Save</b></a><a class="wdb share" role="button" tabindex="0" aria-label="Share" data-press="0.96">${SHARE}<b>Share</b></a>`);
      nav.addEventListener("keydown", (ev) => { const b = ev.target.closest(".keep, .share"); if (b && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); b.click(); } });
    } else {
      nav.classList.add("snap", "wdock");
      nav.querySelector("a.srch").outerHTML = `<a href="#/settings/font" class="font" aria-label="Font" data-press><span class="aa"><span class="A">A</span><span class="a">a</span></span><b>Font</b></a>`;
      // No Review button on a word page (Back, named after the place it leads to, takes you there).
      nav.querySelector("a.star")?.remove();
      nav.querySelector("a.saved").outerHTML = `<a class="keep" role="button" aria-label="Save" data-press>${BOOK}<b>Save</b></a>`;
      nav.insertAdjacentHTML("beforeend", `<a class="share" role="button" aria-label="Share" data-press>${SHARE}<b>Share</b></a>`);
      nav.querySelectorAll("a i").forEach((x) => x.remove());   // no counters on a word page
      if (typeof Nav !== "undefined") Nav.dock(nav);             // Back goes in first, before Home
    }
    const keep = nav.querySelector("a.keep"), share = nav.querySelector("a.share");
    const inSaved = () => saved().some((r) => r.id === e.id);
    const paint = () => {
      const on = Lists.keptAnywhere(e.id);
      keep.classList.toggle("on", on); keep.setAttribute("aria-label", on ? "Saved" : "Save");
      keep.querySelector("b").textContent = on ? "Saved" : "Save";
    };
    paint(); keep.refreshMark = paint;
    keep.addEventListener("click", (ev) => {
      ev.preventDefault();
      if (keep.dataset.busy) return;
      if (!inSaved() && Lists.keptAnywhere(e.id)) { if (navigator.vibrate) navigator.vibrate(8); Lists.saveSheet(e, paint); return; }
      const on = toggleSaved(e.id);
      if (navigator.vibrate) navigator.vibrate(8);
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        paint(); if (on) savedNote(e); else document.querySelector(".savednote")?.remove(); return;
      }
      keep.dataset.busy = "1";
      (on ? flyIntoSave(view, keep, e.word) : flyOutOfSave(keep, e.word)).then(() => { delete keep.dataset.busy; paint(); });
      if (on) setTimeout(() => { if (view.isConnected && inSaved()) savedNote(e); }, 1000);
      else document.querySelector(".savednote")?.remove();
    });
    share.addEventListener("click", (ev) => { ev.preventDefault(); if (navigator.vibrate) navigator.vibrate(8); Menu.shareWord(e, seed); });
    if (!desk) view.appendChild(nav);
    return null;
  }

  // "Saved · Add to list · View" above the tray for 4 s.
  let noteTimer = null;
  function savedNote(entry) {
    document.querySelector(".savednote")?.remove();
    const n = document.createElement("div");
    n.className = "savednote";
    n.innerHTML = `<span>Saved</span><a href="#/lists/saved" data-add>Add to list</a><a href="#/lists/saved">View</a>`;
    n.querySelector("[data-add]").addEventListener("click", (e) => {
      e.preventDefault();
      n.remove();
      const t = document.querySelector(".tray2, .wdock a.keep, .wdbar a.keep");
      Lists.saveSheet(entry, () => t && t.refreshMark && t.refreshMark());
    });
    document.body.appendChild(n);
    n.animate([{ opacity: 0, transform: "translateX(-50%) translateY(50%)" }, { opacity: 1, transform: "translateX(-50%) translateY(0)" }],
      { duration: 300, easing: "cubic-bezier(.4,0,.2,1)" });
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      const a = n.animate([{ opacity: 1, transform: "translateX(-50%) translateY(0)" }, { opacity: 0, transform: "translateX(-50%) translateY(50%)" }],
        { duration: 250, easing: "cubic-bezier(.4,0,.2,1)" });
      a.onfinish = () => n.remove();
    }, 4000);
  }

  // ---- the cards between the opening and the sections ----------------------
  // Story behind the word, design A (user's pick, 12 Dec 2026). A story may carry what the word
  // meant and what it means now: "story || then head | detail | when || now head | detail".
  function storyCard(story) {
    const [tx, then, now] = story.split(" || ");
    // each side: "head | detail | when", e.g. "Could not sin | a word for saints | 1530s"
    const chip = (k, v, cls) => { const [h, d, when] = v.split(" | "); return `<div class="c${cls}"><i>${k}${when ? " · " + esc(when) : ""}</i><b>${esc(h)}</b>${d ? `<span>${esc(d)}</span>` : ""}</div>`; };
    return `<div class="wcard sA"><div class="hd"><span class="disc">${icon("ic_col_scroll")}</span><span class="kk">STORY BEHIND THE WORD</span></div>
      <p class="tx">${esc(tx)}</p>${then && now ? `<div class="tn">${chip("THEN", then, "")}<svg class="ar" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>${chip("NOW", now, " now")}</div>` : ""}</div>`;
  }

  function mixCard(sets, id) {
    if (!sets.length) return "";
    return `<div class="wcard mix"><div class="hd"><span class="disc">${icon("ic_col_notequal")}</span><span class="kk">DON'T MIX IT UP</span></div>
      ${sets.map((s) => `<div class="set">${[...s.items].sort((a, b) => (a[0] === id ? -1 : b[0] === id ? 1 : 0)).map(([eid, meaning]) => {
        const o = data.byId.get(eid); if (!o) return "";
        const cur = eid === id;
        return `<${cur ? "div" : "a"} class="mrow ${cur ? "cur" : ""}" ${cur ? "" : `href="#/word/${eid}"`}><div class="top"><b>${esc(o.word)}</b><i>${pos(o.type)}</i>${cur ? "" : `<span class="go">›</span>`}</div>
          <div class="m">${esc(meaning)}</div></${cur ? "div" : "a"}>`; }).join("")}
        ${s.tip ? `<div class="tip">${esc(s.tip)}</div>` : ""}</div>`).join("")}</div>`;
  }
  function familyCards(fams, id) {
    return fams.map((f) => {
      const forms = String(f.forms || f.id).split("|").map((x) => x.trim().toLowerCase()).filter(Boolean);
      const withRoot = (w) => {
        const lw = w.toLowerCase();
        const part = forms.find((p) => lw.includes(p));
        if (!part) return esc(lw);
        const at = lw.indexOf(part);
        return esc(lw.slice(0, at)) + `<b>${esc(lw.slice(at, at + part.length))}</b>` + esc(lw.slice(at + part.length));
      };
      const sibs = f.items.filter((x) => x !== id).map((x) => data.byId.get(x)).filter(Boolean).slice(0, 4);
      return `<div class="wcard fam"><div class="hd"><span class="disc">${icon("ic_col_root")}</span><div><div class="kk">WORD FAMILY</div>
          <div class="root"><b>${esc(f.root)}</b>  ·  <i>${esc(f.meaning)}</i></div></div></div>
        <div class="blurb">${esc(f.blurb || "")}</div>
        ${sibs.length ? `<div class="sibs">${sibs.map((s) => `<a class="sib" data-press="0.92" href="#/word/${s.id}">${withRoot(s.word)}</a>`).join("")}</div>` : ""}
        <a class="all" href="#/family/${f.id}">See the whole family  →</a></div>`;
    }).join("");
  }

  // ---- "Inside the word": the word taken apart (Android: ui/InsideCard.kt) ----
  // The card, from the word's file (tools/build_web.py): t tiles [piece, meaning],
  // l the literal meaning, p paragraphs, r a row per piece: [tile, spelling,
  // meaning, [[entry id, "auto|graph|", line]], family id].
  // Each piece has its own colour: the page's, then three that stand well apart from it.
  const MATES = [[2, 4, 6], [7, 4, 8], [4, 0, 6], [1, 5, 8], [1, 7, 9], [8, 4, 1], [2, 8, 4], [1, 4, 9], [5, 1, 3], [2, 5, 1]];
  // …as the piece's letters: the full colour on the cream page, its bright twin on the dark one.
  const BRIGHT = ["#4FC3BB", "#6FA0F0", "#9A8BF5", "#CE7FD4", "#F0809F", "#F2896C", "#E8A44A", "#D3B13F", "#83C566", "#54C495"];
  function insideCard(c, e, seed, still) {
    seed = ((seed % 10) + 10) % 10;
    const n = c.t.length, cols = [seed, ...MATES[seed]].slice(0, n);
    // The page's own light or dark decides (in the painted world that is the sky of the hour, not the
    // Light/Dark setting: deep colours were showing on the navy night page, pale ones on the cream day page).
    const darkPage = typeof Sky !== "undefined" && Sky.hour ? Sky.hour().dark : Settings.isDark();
    const rgb = cols.map((k) => darkPage ? BRIGHT[k] : PALETTE[k][0]);
    const rich = (t) => esc(t).replace(/\{(\d):([^{}]+)\}/g, (_, k, x) => `<b class="pc" style="color:${rgb[k - 1]}">${x}</b>`)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, "<em>$1</em>");
    const small = (t) => esc(t).replace(/\*([^*]+)\*/g, "<u>$1</u>");
    const rows = c.r.map(([k, show, meaning, items, fam]) => `<div class="inlead"><span class="inpill" style="--c:${rgb[k]}">${esc(show)}</span><span>means <b style="color:${rgb[k]}">${esc(meaning)}</b> here too</span></div>
      <div class="inrow">${items.map(([id, parts, line]) => { const [a, b, z] = parts.split("|"); return `<a class="incard" data-press="0.96" href="#/word/${id}?c=${cols[k]}" style="--c:${rgb[k]}"><span class="inw">${esc(a)}<b>${esc(b)}</b>${esc(z || "")}</span><span class="inm">${small(line)}</span></a>`; }).join("")}
        ${fam ? `<a class="incard inall" data-press="0.96" href="#/family/${fam}" style="--c:${rgb[k]}"><span>See the whole family</span><span class="ar">→</span></a>` : ""}</div>`).join("");
    return `<div class="wcard inside${still ? " go still" : ""}" data-n="${n}" data-cols="${rgb.join("|")}"><div class="hd"><span class="disc">${icon("ic_col_root")}</span><span class="kk">INSIDE THE WORD</span></div>
      <div class="intiles n${n}">${c.t.map(([p, m], i) => `<div class="intile" style="--c:${rgb[i]};--i:${i}"><b>${esc(p)}</b><i></i><span>${esc(m)}</span></div>`).join("")}</div>
      <svg class="inlines" height="38" aria-hidden="true"></svg>
      <div class="inword"><div class="sheen" style="--c1:${rgb[0]};--c2:${rgb[n - 1]}"><b>${wordParts(e.word, c.t.map((x) => x[0]), rgb)}</b><span>${esc(c.l)}</span></div></div>
      <div class="intext">${c.p.map((p) => `<p>${rich(p)}</p>`).join("")}</div>${rows}</div>`;
  }
  // The word in the box as its pieces (auto + nom + ic), when the pieces are found in it in order,
  // so each piece can fly down from its tile and land in its own place; else the word whole.
  function wordParts(word, pieces, rgb = []) {
    const w = word.toLowerCase(), bare = (x) => x.toLowerCase().replace(/[^a-z]/g, "");
    if (!/^[a-z]+$/.test(w)) return esc(w);
    // each piece found in order in the word (auto·nom + ic): the letters between them stay plain
    let at = 0, out = "";
    for (const [i, p] of pieces.entries()) {
      const b = bare(p), k = b ? w.indexOf(b, at) : -1;
      if (k < 0) return esc(w);
      out += esc(w.slice(at, k)) + `<span class="inp" data-i="${i}"${rgb[i] ? ` style="--c:${rgb[i]}"` : ""}>${esc(b)}</span>`; at = k + b.length;
    }
    return out + esc(w.slice(at));
  }
  /* ---- The plain word header: the word on a calm lake ("Plain word header C", the user's pick, 13 Dec 2026) ----
     A word without its own painting rests low in the header, right above the definition, on a calm lake under a
     far shore of mountains and pines; the water deepens into the page's own colour. The scene is drawn around the
     words' real places once they are laid out (build: paintLake), in the sky layer's own pixels, so the fold
     carries it with the header exactly as before. The rules (the Android app copies them):
     - The shore runs 30 px above the capitals of the word's first line, and 18 px or more above the box of any
       other text (a WORD OF THE DAY label: its capitals less 4 px), so every word, the say-it pill and its (i)
       sit on the water.
     - Nothing crisp above top + 36 (iOS blurs that strip): the mountains' peaks and the sun's or moon's disc
       stay below top + 38, and the sky's stars, clouds and the rings round the sun or moon fade out above
       top + 58, gone by top + 28 (as Top edge B on the other painted pages).
     - The sun or moon stays high: its disc's top at top + 38 (and 12 px or more above the shore), across at
       the hour's own place, kept to the right half. The water hides whatever of its rings reaches below the
       shore, so it is never behind a word (the words are all on the water, 18 px or more below the shore).
     - The mountains part round it: one on the left, and one on the right moved just enough (either way) that its
       slopes stay 4 px clear of the disc (or none, if no place on screen would).
     - Its glints on the water, the ripples and the mountains' reflection keep clear of the words.
     - The words take whichever ink reads best on that water (white, or the page's dark ink). */
  let lakeUid = 0;
  const lakeWater = (P) => { const w0 = Sky.mixc(P.sky[1], P.sky[2], 0.35); return [w0, Sky.mixc(w0, P.g[0], 0.55)]; };
  function lakeInk(P) {                     // judged on the water just under the shore, where the words sit
    const dark = P.ink.toUpperCase() === "#FFFFFF" ? "#14305A" : P.ink, [w0, w1] = lakeWater(P), wc = Sky.mixc(w0, w1, 0.3);
    return Sky.con(wc, "#FFFFFF") >= Sky.con(wc, dark) ? "#FFFFFF" : dark;
  }
  const LAKE_K = 0.58, FADE0 = 20, FADE1 = 50, PEAK = 30;   // (the sky layer starts at top + 8: these are top + 28, + 58, + 38)
  // Where the sun or moon and the mountains go, for a sky layer W x H with its shore at ys.
  function lakePlan(P, W, H, ys) {
    const s = W / 384, rd = 38 * LAKE_K * s, foot = ys + 1;
    const sx = Math.min(W - 50 * s, Math.max(W * 0.6, P.sx * s));
    const sy = Math.min(PEAK + rd, ys - 12 - rd);
    const seg = (ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((sx - ax) * dx + (sy - ay) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(sx - ax - t * dx, sy - ay - t * dy); };
    const clear = (x0, w, h) => {            // the disc 4 px clear of the mountain x0..x0 + w, h tall
      const pk = x0 + w / 2, py = foot - h, half = w / 2;
      if (Math.abs(sx - pk) < half && sy > foot - h * (1 - Math.abs(sx - pk) / half) && sy < foot) return false;
      return Math.min(seg(x0, foot, pk, py), seg(pk, py, x0 + w, foot)) >= rd + 4;
    };
    const mts = [[-W * 0.08, W * 0.5, Math.min(84, ys - PEAK)]];
    const w2 = W * 0.62, h2 = Math.min(94, ys - PEAK - 4);
    for (let d = 0; d < W * 0.5; d += 4) {   // the nearest place to its own (W/2) where it leaves the disc clear
      const x0 = [W * 0.5 + d, W * 0.5 - d].find((x) => x >= W * 0.12 && x + w2 * 0.3 < W && clear(x, w2, h2));
      if (x0 != null) { mts.push([x0, w2, h2]); break; }
    }
    return { sun: [sx, sy], rd, mts };
  }
  // The lake scene's SVG, in the sky layer's own pixels: g = { W, H, ys, boxes (the words, {l, t, r, b}), plan }.
  function lakeScene(P, g, small) {
    const { W, H, ys, boxes } = g, { sun: [sx, sy], mts } = g.plan, s = W / 384, id = "lk" + (++lakeUid);
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
    const f1 = (v) => (+v).toFixed(1);
    const C = (x, y, r, f, o = 1) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${f}" opacity="${o}"/>`;
    const mt = (x, y, w, h, l, d, sn) => `<path d="M${f1(x)} ${f1(y)}L${f1(x + w * .5)} ${f1(y - h)}L${f1(x + w)} ${f1(y)}Z" fill="${l}"/><path d="M${f1(x + w * .5)} ${f1(y - h)}L${f1(x + w)} ${f1(y)}H${f1(x + w * .42)}L${f1(x + w * .56)} ${f1(y - h * .45)}L${f1(x + w * .47)} ${f1(y - h * .62)}Z" fill="${d}"/><path d="M${f1(x + w * .5)} ${f1(y - h)}L${f1(x + w * .375)} ${f1(y - h * .75)}l${f1(w * .05)} -${f1(h * .04)} l${f1(w * .04)} ${f1(h * .09)} l${f1(w * .055)} -${f1(h * .1)} l${f1(w * .045)} ${f1(h * .07)} l${f1(w * .06)} -${f1(h * .03)}Z" fill="${sn}"/>`;
    const pine = (x, y, h, c) => `<rect x="${f1(x - h * .04)}" y="${f1(y - 4)}" width="${f1(h * .08)}" height="${f1(h * .16)}" fill="#3a2440"/><path d="M${f1(x)} ${f1(y - h)}l${f1(h * .2)} ${f1(h * .38)}h-${f1(h * .09)}l${f1(h * .2)} ${f1(h * .34)}h-${f1(h * .1)}l${f1(h * .17)} ${f1(h * .28)}h-${f1(h * .76)}l${f1(h * .17)}-${f1(h * .28)}h-${f1(h * .1)}l${f1(h * .2)}-${f1(h * .34)}h-${f1(h * .09)}Z" fill="${c}"/>`;
    const cloud = (x, y, sc, o, f) => `<g transform="translate(${f1(x)},${f1(y)}) scale(${sc})" opacity="${o}" fill="${f}"><ellipse rx="46" ry="15"/><circle cx="-18" cy="-11" r="18"/><circle cx="9" cy="-18" r="24"/><circle cx="31" cy="-6" r="14"/></g>`;
    const star4 = (x, y, r) => `<path transform="translate(${f1(x)},${f1(y)}) scale(${r})" d="M0 -1C.12 -.2 .2 -.12 1 0C.2 .12 .12 .2 0 1C-.12 .2 -.2 .12 -1 0C-.2 -.12 -.12 -.2 0 -1Z" fill="#fff"/>`;
    const wave = (x0, x1, y, a, k, ph) => { let d = ""; for (let x = x0; x <= x1; x += 6) d += ` L${x} ${f1(y + Math.sin(x / k + ph) * a)}`; return d; };
    const away = (x, y, r) => boxes.every((b) => { const dx = Math.max(b.l - x, 0, x - b.r), dy = Math.max(b.t - y, 0, y - b.b); return dx * dx + dy * dy >= r * r; });
    const rd = 38 * LAKE_K * s, onSun = (x, y, r) => Math.hypot(x - sx, y - sy) < rd + r;
    const [w0, w1] = lakeWater(P), h = ys;
    // the sky, with the aurora at night (soft, so it may reach the top)
    let o = `<defs><linearGradient id="${id}s" x1="0" x2="0" y1="0" y2="1">${P.sky.map((c, i) => `<stop offset="${[0, .34, .7, 1][i]}" stop-color="${c}"/>`).join("")}</linearGradient>`
      + `<filter id="${id}b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="16"/></filter>`
      + `<linearGradient id="${id}e" x1="0" x2="0" y1="${FADE0}" y2="${FADE1}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>`
      + `<mask id="${id}em" maskUnits="userSpaceOnUse" x="-40" y="-200" width="${f1(W + 80)}" height="${f1(H + 400)}"><rect x="-40" y="-200" width="${f1(W + 80)}" height="${f1(H + 400)}" fill="url(#${id}e)"/></mask></defs>`
      + `<rect x="-20" y="-60" width="${f1(W + 40)}" height="${f1(ys + 64)}" fill="url(#${id}s)"/>`;
    if (P.ao > .02 && P.bl) o += `<g opacity="${(P.ao * .85).toFixed(2)}" filter="url(#${id}b)"><path d="M-30 ${f1(h * .42)}C${f1(W * .2)} ${f1(h * .1)} ${f1(W * .4)} ${f1(h * .55)} ${f1(W * .62)} ${f1(h * .2)}S${f1(W * .95)} ${f1(h * .05)} ${f1(W + 40)} ${f1(h * .25)}V${f1(h * .4)}C${f1(W * .8)} ${f1(h * .3)} ${f1(W * .6)} ${f1(h * .62)} ${f1(W * .4)} ${f1(h * .5)}S${f1(W * .1)} ${f1(h * .4)} -30 ${f1(h * .62)}Z" fill="${P.bl[0]}" opacity=".55"/>`
      + `<path d="M-30 ${f1(h * .2)}C${f1(W * .3)} ${f1(h * -.05)} ${f1(W * .5)} ${f1(h * .3)} ${f1(W + 40)} ${f1(h * .02)}V${f1(h * .14)}C${f1(W * .55)} ${f1(h * .4)} ${f1(W * .3)} ${f1(h * .1)} -30 ${f1(h * .34)}Z" fill="${P.bl[1]}" opacity=".5"/></g>`;
    // the sky's shapes, faded out in iOS's blurred strip: stars, three sparkles, the sun or moon in its rings, clouds
    let sk = "";
    sd = 77;
    if (P.so > .02) {
      let st = "";
      for (let i = 0; i < 70; i++) { const x = rr(0, W), y = rr(0, h - 8), r = rr(.6, 1.7), a = rr(.4, 1); if (away(x, y, 6) && !onSun(x, y, 2)) st += C(x, y, r, "#fff", a.toFixed(2)); }
      for (const [x, y, r] of [[.12, .5, 7], [.44, .36, 5.5], [.3, .72, 4.5]]) if (away(x * W, y * h, r + 8) && !onSun(x * W, y * h, r + 6)) st += star4(x * W, y * h, r);
      sk += `<g opacity="${P.so}">${st}</g>`;
    }
    sk += P.rings.slice(0, 4).map((c, i) => C(sx, sy, [122, 98, 76, 56][i] * LAKE_K * s, c, [.4, .6, .75, .9][i])).join("");
    if (P.co > .05) for (const [x, y, sc] of [[W * .24, 54, .4], [W * .47, 80, .3]]) if (!onSun(x, y, 60 * sc + 6) && away(x, y, 60 * sc + 6)) sk += cloud(x, y, sc, (P.co * .95).toFixed(2), P.cl);
    o += (small ? sk : `<g mask="url(#${id}em)">${sk}</g>`) + C(sx, sy, rd, P.rings[4]);   // the disc itself, whole (the bar's circle shows all of it whole)
    // the far mountains (their peaks below top + 38), parting round the sun
    const mtns = mts.map(([x, w, hh]) => mt(x, ys + 1, w, hh, P.m3, P.m4, P.sn)).join("");
    o += mtns;
    // the water: the sky's own colours mirrored, deepening into the page's
    o += `<defs><linearGradient id="${id}w" x1="0" x2="0" y1="${f1(ys)}" y2="${f1(H)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${Sky.mixc(P.sky[2], P.sky[3], .4)}"/><stop offset=".12" stop-color="${w0}"/><stop offset=".6" stop-color="${w1}"/><stop offset="1" stop-color="${P.g[0]}"/></linearGradient>`
      + `<linearGradient id="${id}f" x1="0" x2="0" y1="${f1(ys)}" y2="${f1(ys + 24)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`
      + `<mask id="${id}m" maskUnits="userSpaceOnUse" x="-10" y="${f1(ys)}" width="${f1(W + 20)}" height="26"><rect x="-10" y="${f1(ys)}" width="${f1(W + 20)}" height="26" fill="url(#${id}f)"/></mask></defs>`
      + `<rect x="-10" y="${f1(ys)}" width="${f1(W + 20)}" height="${f1(H - ys + 2)}" fill="url(#${id}w)"/>`;
    // the mountains mirrored at the shore, gone within a few pixels (always above the words)
    o += `<g mask="url(#${id}m)" opacity=".5"><g transform="translate(0 ${f1(2 * ys + 2)}) scale(1 -1)">${mtns}</g></g>`;
    // the far shore: a dark line of pines
    o += `<path d="M-10 ${f1(ys + 3)}${wave(-10, Math.ceil(W + 10), ys - 2, 2.5, 50, .5)} L${f1(W + 10)} ${f1(ys + 3)}Z" fill="${P.h1}"/>`;
    sd = 9; for (let x = 4; x < W; x += rr(16, 30)) o += pine(x, ys + rr(0, 2), rr(14, 26), P.pn);
    o += `<rect x="-10" y="${f1(ys + 2)}" width="${f1(W + 20)}" height="1.2" fill="${Sky.mixc(P.sky[3], "#FFFFFF", .4)}" opacity=".55"/>`;
    if (small) return o;
    // the sun's or moon's light on the water, only where no words are
    sd = 31;
    for (let y = ys + 7, i = 0; y < H - 14 && i < 9; y += rr(8, 12), i++) {
      const w = Math.max(5, 30 - i * 3 + rr(-8, 6)), x = sx + rr(-14, 14) - w / 2;
      if (boxes.every((b) => x + w < b.l - 26 || x > b.r + 30 || y < b.t - 10 || y > b.b + 10)) o += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="1.5" rx=".75" fill="${P.rings[4]}" opacity="${(.6 - i * .055).toFixed(2)}"/>`;
    }
    // soft ripples on the open water, and a pale band of reflected sky along the shore
    o += `<rect x="-10" y="${f1(ys + 3)}" width="${f1(W + 20)}" height="14" fill="${Sky.mixc(P.sky[3], "#FFFFFF", .25)}" opacity="${P.dark ? .16 : .22}"/>`;
    sd = 43;
    for (let i = 0; i < 26; i++) {
      const y = rr(ys + 6, H - 10), w = rr(16, 46), x = rr(-10, W - 10);
      if (boxes.every((b) => x + w < b.l - 8 || x > b.r + 8 || y < b.t - 6 || y > b.b + 6)) o += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="1.2" rx=".6" fill="#FFFFFF" opacity="${((P.dark ? .2 : .32) * (1 - (y - ys) / (H - ys) * .6)).toFixed(3)}"/>`;
    }
    return o;
  }
  // The slim bar's little circle shows the page's own top (user, 12 Dec 2026: it was a plain colour): the
  // painting, or for a word without one, the same lake round the sun or moon, its shore and a little water.
  function lakeMini(P, g) {
    const { W, H, ys } = g, [sx, sy] = g.plan.sun, top = Math.max(0, sy - g.plan.rd - 18), size = Math.min(H - top, ys + 26 - top);
    const x = Math.max(0, Math.min(W - size, sx - size / 2));
    return `<svg viewBox="${x.toFixed(1)} ${top.toFixed(1)} ${size.toFixed(1)} ${size.toFixed(1)}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${lakeScene(P, g, true)}</svg>`;
  }

  /* Long words A (the user's pick, 13 Dec 2026, as the game's tiles and the dock's Back): a long word's parts,
     from data/parts.json ("flocci nauci nihili pili fication"), fetched the first time a long word opens.
     partCuts gives the letter places where a part ends (a hyphen is one too); fitWord breaks only there. */
  let partsMap = null, partsLoad = null;
  const loadParts = () => partsLoad || (partsLoad = json("data/parts.json")
    .then((l) => { partsMap = new Map((l || []).map((x) => [x.replace(/ /g, ""), x.split(" ")])); })
    .catch(() => { partsMap = new Map(); }));
  function partCuts(word) {
    const chars = [...word], cuts = [];
    let at = 0;
    for (const piece of word.match(/[^-]+-?|-/g) || [word]) {
      const n = [...piece].length, core = piece.replace(/-$/, ""), ps = partsMap && partsMap.get(core.toLowerCase());
      if (ps && ps.join("") === core.toLowerCase()) { let k = at; for (const p of ps.slice(0, -1)) { k += [...p].length; cuts.push(k); } }
      at += n;
      if (piece.endsWith("-") && at < chars.length) cuts.push(at);
    }
    return cuts.filter((k) => k > 0 && k < chars.length);
  }

  // The pieces join to become the word (user, 12 Dec 2026): the lines draw down from the tiles, a
  // copy of each piece flies down its line and lands in its place in the word, which then glints.
  function joinPieces(box) {
    const tiles = [...box.querySelectorAll(".intile b")], word = box.querySelector(".inword > div"), parts = [...word.querySelectorAll(".inp")];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const textRect = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
    // where everything lands: the word box as it will be once it has popped in
    box.classList.add("inmeasure");
    const home = box.getBoundingClientRect(), wb = word.querySelector("b"), targets = parts.length ? parts.map(textRect) : null, whole = textRect(wb);
    const fsTo = parseFloat(getComputedStyle(wb).fontSize) || 23;
    box.classList.remove("inmeasure"); void box.offsetWidth;
    box.classList.add("go");
    if (still || !tiles.length) { parts.forEach((x) => x.classList.add("in")); return; }
    let landed = 0;
    tiles.forEach((t, i) => {
      const from = textRect(t), cs = getComputedStyle(t), k = fsTo / (parseFloat(cs.fontSize) || fsTo);
      const to = targets ? targets[i] : { left: whole.left + whole.width / 2 - (from.width * k) / 2, top: whole.top };
      if (!to) return;
      const g = document.createElement("b");
      g.className = "inghost"; g.textContent = t.textContent;
      g.style.cssText = `left:${from.left - home.left}px;top:${from.top - home.top}px;font:${cs.fontWeight} ${cs.fontSize}/${from.height}px ${cs.fontFamily};color:${cs.color}`;
      box.appendChild(g);
      const dx = to.left - from.left, dy = to.top - from.top;
      const a = g.animate([
        { transform: "none", opacity: 1, offset: 0 },
        { transform: `translate(${(dx * 0.25).toFixed(1)}px, ${(dy * 0.5).toFixed(1)}px) scale(${((1 + k) / 2).toFixed(3)})`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${k.toFixed(3)})`, opacity: targets ? 1 : 0, offset: 1 },
      ], { duration: 720, delay: 380 + i * 130, easing: "cubic-bezier(.45,0,.25,1)", fill: "backwards" });
      a.onfinish = () => {
        g.remove();
        parts[i]?.classList.add("in");
        if (++landed === tiles.length) { parts.forEach((x) => x.classList.add("in")); word.classList.remove("on"); void word.offsetWidth; word.classList.add("on"); }
      };
    });
  }
  // The lines from the tiles down to the word: drawn to fit the card's width,
  // and drawing themselves the first time the card is seen.
  function runInside(box) {
    const svg = box.querySelector(".inlines"), n = Number(box.dataset.n), cols = box.dataset.cols.split("|");
    // Every word on one line (user, 13 Dec 2026: long words spilled onto a second line). A little
    // card simply grows to fit its word (the user's pick); the big word box, already as wide as the
    // card allows, gets a smaller size until the word fits.
    const fitWords = () => box.querySelectorAll(".inword b").forEach((el) => {
      el.style.fontSize = "";
      if (!el.clientWidth) return;
      const base = parseFloat(getComputedStyle(el).fontSize);
      let size = base;
      while (size > base * 0.55 && el.scrollWidth > el.clientWidth + 0.5) el.style.fontSize = (size -= 0.5) + "px";
    });
    fitWords();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWords);
    const draw = () => {
      const w = svg.clientWidth, h = 38;
      if (!w) return;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      svg.innerHTML = cols.map((c, i) => {
        const x = ((i + 0.5) / n) * w, m = w / 2;
        return `<linearGradient id="ing${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="${h}"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${cols[0]}"/></linearGradient>
          <path pathLength="1" d="M${x} 1 C${x} ${h * 0.62} ${m + 0.01} ${h * 0.38} ${m + 0.01} ${h}" stroke="url(#ing${i})"/>`;
      }).join("");
    };
    draw();
    new ResizeObserver(draw).observe(svg);
    // Each coloured card glints once, when it first comes on the screen (as the home's cards do).
    const glint = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { glint.unobserve(x.target); x.target.classList.add("on"); } }), { threshold: 0.4 });
    box.querySelectorAll(".sheen").forEach((x) => glint.observe(x));
    if (box.classList.contains("go")) return;
    const seen = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { seen.disconnect(); joinPieces(box); } }, { rootMargin: wideOn() ? "0px" : "0px 0px -18% 0px" });
    seen.observe(box.querySelector(".inword"));
  }

  // ---- while a definition is on its way ------------------------------------
  // The word's letters ripple, jumble and slide back into place over soft
  // shimmering lines, with something curious to read (as in the app:
  // DefinitionLoading.kt). It waits a beat, so a quick load never flashes it.
  const FACTS = ["The dot over an “i” is called a tittle.", "“Goodbye” began as “God be with you”.",
    "“Bookkeeper” has three double letters in a row.", "Take away the last four letters of “queue” and it still sounds the same.",
    "“Alphabet” comes from the first two Greek letters, alpha and beta.", "“Muscle” comes from the Latin for “little mouse”.",
    "A sentence that uses every letter of the alphabet is called a pangram.", "“Dreamt” is one of the very few common words that end in “mt”.",
    "“Nickname” was once “an eke name”, meaning an extra name.", "“Rhythms” has no a, e, i, o or u.",
    "“E” is the letter English uses most.", "A word that reads the same backwards, like “level”, is a palindrome."];

  function loadingBody(e) {
    const parts = e.word.split(/[ -]/).map((p) => p.replace(/[^\p{L}]/gu, "")).filter((p) => p.length > 1 && p.length < 12);
    const word = (parts.sort((a, b) => b.length - a.length)[0] || "Wordly").toUpperCase();
    const n = word.length;
    const order = shuffleArr([...word].map((_, i) => i)), to = [];
    order.forEach((k, i) => { to[k] = order[(i + 1) % n]; });
    const tiles = [...word].map((c, i) => `<i style="--k:${to[i] - i};--n:${n};--lift:${(to[i] > i ? -1 : 1) * Math.min(20, 5 * Math.abs(to[i] - i) + 6)}px;--tilt:${i % 2 ? -9 : 9}deg"><b style="animation-delay:${(i * 0.0924).toFixed(3)}s">${esc(c)}</b></i>`).join("");
    return `<div class="dloadwrap">${e.preview ? `<div class="dprose intro"><p>${esc(e.preview)}</p></div><div style="height:34px"></div>` : `<div style="height:22px"></div>`}
      <div class="dload" role="status" aria-label="Loading the full definition"><div class="dltiles" style="--n:${n}">${tiles}</div>
      <div class="fact"></div><div class="bars"><u></u><u></u><u></u><u></u><u></u></div></div></div>`;
  }
  function shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /** Changes the line under the letters every few seconds; returns a stop. */
  function runLoading(box) {
    if (!box) return null;
    const el = box.querySelector(".fact"), facts = shuffleArr([...FACTS]);
    let n = 0, timer = 0;
    const show = (html) => {
      const first = !el.innerHTML;
      const put = () => { el.innerHTML = html; el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "ease-out" }); };
      if (first) put(); else el.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(-10px)" }], { duration: 220 }).onfinish = put;
    };
    const step = () => {
      if (!el.isConnected) return;
      if (navigator.onLine === false) { if (n !== -1) show("You're offline. The full definition will appear here as soon as you're connected."); n = -1; timer = setTimeout(step, 1500); return; }
      if (n <= 0) { show("Bringing you the full definition…"); n = 1; timer = setTimeout(step, 1600); return; }
      show(`<small>DID YOU KNOW?</small>${esc(facts[n++ % facts.length])}`); timer = setTimeout(step, 4600);
    };
    step();
    return () => clearTimeout(timer);
  }

  // ---- the page ------------------------------------------------------------
  const CHEV = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>`;
  let wpfSeq = 0;                    // each word page's own fold animations (see the fold in build)
  const DIE = `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="1.4" y="1.4" width="17.2" height="17.2" rx="4.6"/><g fill="currentColor" stroke="none"><circle cx="6" cy="6" r="1.7"/><circle cx="14" cy="6" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="6" cy="14" r="1.7"/><circle cx="14" cy="14" r="1.7"/></g></svg>`;

  /** Builds the page; done once it can be shown (a definition still on its way
      fills in afterwards, so the page never waits long to open). */
  function render(view, id, seed, opts) {
    return new Promise((ready, fail) => build(view, id, seed, opts, ready).then(ready, fail));
  }

  // The hour's colours on the word page (Sky.hour): page ground top/middle/bottom, ink, accent,
  // the word's colour over the sky, frosted glass cards by day and night, and the app's own theme
  // colours (ink, muted, surfaces, the bottom bar's glass) to match.
  function hourVars(view, P, pic) {
    const lt = !P.dark, ink = P.ink, three = (c) => Sky.rgba(c, 1).slice(5, -3), a = Sky.rgba;
    const hink = pic ? ink : lakeInk(P), onWhite = hink.toUpperCase() === "#FFFFFF";   // (the word on the lake: plain header C)
    const muted = lt ? Sky.mixc(ink, P.g[1], 0.3) : Sky.mixc("#FFFFFF", P.g[1], 0.26);
    const surf = lt ? "#FFFFFF" : Sky.mixc(P.g[1], "#FFFFFF", 0.08);
    const V = {
      "--pg0": P.g[0], "--pg1": P.g[1], "--pg2": P.g[2], "--psky0": P.sky[0], "--psky2": P.sky[2],
      "--phink": hink, "--phpill": pic ? (onWhite ? "rgba(255,255,255,.18)" : a(ink, 0.08)) : onWhite ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.62)",
      "--phlabel": onWhite ? "#FFC3D0" : P.acc, "--phshadow": onWhite ? "0 2px 14px rgba(0,0,0,.22)" : "none",
      "--pacc": P.acc, "--phl": lt ? P.acc : "#FFD36E", "--pcapb": lt ? P.acc : "#FFD36E",
      "--wlit": onWhite || !lt ? "#FFD36E" : P.acc, "--wglow": onWhite || !lt ? "rgba(255,200,80,.65)" : a(P.acc, 0.35),   // the word lighting up as it is said
      "--pcard": lt ? "rgba(255,255,255,.55)" : "rgba(255,255,255,.07)", "--pcardb": lt ? "rgba(255,255,255,.8)" : "rgba(255,255,255,.13)",
      "--pcardsh": lt ? `0 8px 24px ${a(ink, 0.06)}` : "none", "--pdisc": a(P.acc, lt ? 0.13 : 0.18),
      "--pmixb": lt ? "#FFFFFF" : P.g[1], "--phi": lt ? "#1A1024" : "#FFFFFF",
      "--bg": P.g[1], "--bg-rgb": three(P.g[1]), "--surface": surf, "--container": surf,
      "--ink": ink, "--ink-rgb": three(ink), "--muted": muted, "--muted-rgb": three(muted), "--faint": a(ink, 0.1),
      "--glass": lt ? "rgba(255,255,255,.86)" : a(Sky.mixc(P.g[2], "#FFFFFF", 0.12), 0.9),
      "--glass-edge": lt ? "rgba(255,255,255,.9)" : "rgba(255,255,255,.16)", "--glass-rim": lt ? a(ink, 0.08) : "rgba(255,255,255,.12)",
      "--glass-shadow": lt ? ".18" : ".5", "--tray-ink": lt ? ink : "#FFFFFF", "--saved": lt ? "#C7881A" : "#FFCB6B",
      ...Sky.glass(!lt, ink, P.acc),   // the bottom bar: the same liquid glass as Home's (user, 12 Dec 2026)
      "--acc": P.acc, "--acc-rgb": three(P.acc), "--acc08": a(P.acc, 0.08), "--acc16": a(P.acc, 0.16), "--acc18": a(P.acc, 0.18),
      "--acc22": a(P.acc, 0.22), "--acc30": a(P.acc, 0.3),
    };
    for (const k in V) view.style.setProperty(k, V[k]);
  }
  // A wide page (owner, 24 Dec 2026: Design 1): the word stands on the hour's sky itself, so it takes the sky's ink;
  // its pills, the buttons and the cards are frosted, in the page's own ink.
  function wideVars(view, P) {
    const lt = !P.dark, white = P.hInk.toUpperCase() === "#FFFFFF", a = Sky.rgba;
    const V = {
      "--phink": P.hInk, "--phshadow": white ? "0 2px 18px rgba(10,20,70,.4)" : "none", "--phlabel": white ? "#FFFFFF" : P.hInk, "--wlit": white ? "#FFD36E" : P.acc,
      "--phpill": lt ? "rgba(255,255,255,.93)" : a(Sky.mixc(P.g[0], "#FFFFFF", 0.07), 0.82), "--wpink": lt ? P.ink : "#FFFFFF", "--wplit": lt ? P.acc : "#FFD36E",
      "--wdbtn": lt ? "rgba(255,255,255,.93)" : a(Sky.mixc(P.g[0], "#FFFFFF", 0.07), 0.82), "--wdbth": lt ? "#FFFFFF" : Sky.mixc(P.g[0], "#FFFFFF", 0.2), "--wbarbg": a(P.g[0], 0.84),
      "--wdc": lt ? "rgba(255,255,255,.80)" : "rgba(255,255,255,.085)", "--wdch": lt ? "#FFFFFF" : "rgba(255,255,255,.15)", "--wdr": lt ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.16)",
      "--wds": lt ? `0 10px 30px ${a(P.ink, 0.1)}` : "0 12px 30px rgba(0,0,0,.28)", "--wdpic": lt ? "#FFFFFF" : Sky.mixc(P.g[1], "#FFFFFF", 0.12),
    };
    for (const k in V) view.style.setProperty(k, V[k]);
  }

  async function build(view, id, seed, { wotd = false, returning = false } = {}, ready) {
    const e = data.byId.get(id);
    if (!e) return notFound();
    seed = seed ?? randomSeed();
    const animate = !returning;
    // The app has every definition on the phone, so its page opens all at
    // once: header, text and tray together. Here the text may still be on its
    // way, so the page waits for it (up to 1.5 s on a slow connection) before
    // it starts opening; the old page stays until then.
    const defP = definition(id).catch(() => null);
    let defNow = null;
    defP.then((d) => { defNow = d; });
    const exP = extras().catch(() => null);
    const picP = typeof Painted !== "undefined" ? Painted.load().catch(() => null) : null;
    const partsP = !/\s/.test(e.word.trim()) && [...e.word].length > 12 ? loadParts() : null;   // a long word's parts (Long words A)
    await Promise.race([Promise.all([defP, exP, picP, partsP]), new Promise((r) => setTimeout(r, 1500))]);
    addRecent(id);
    if (!returning) Learn.logOpen(data.byId.get(id));
    const acc = accentOf(seed);
    const accHex = `rgb(${acc.join(",")})`;
    view.style.cssText += `;--acc:${accHex};--acc-rgb:${acc.join(",")};--acc08:rgba(${acc},.08);--acc16:rgba(${acc},.16);--acc18:rgba(${acc},.18);--acc22:rgba(${acc},.22);--acc30:rgba(${acc},.30)`;
    // The strip behind the iPhone's clock takes the header's own colour (its
    // top edge: the soft stop easing into the mid one), so the header reaches the top.
    // Painted world, the colours of the hour (Design A, user's pick 12 Dec 2026): the sky of the
    // hour over the word, or the word's own painted picture when it has one, and the page below
    // in the sky's colours all the way down.
    const P = Sky.hour(), pic = typeof Painted !== "undefined" && Painted.pic ? Painted.pic(e.word) : null;
    view.classList.add("pw"); view.classList.toggle("pw-lt", !P.dark); document.documentElement.classList.add("pw-word");
    document.documentElement.style.setProperty("--pwg2", P.g[2]);
    // Under the clock: a solid strip of the page's colour (12 Dec 2026); with a painted picture, the colour of the
    // picture's own top edge, so the picture seems to reach the top (user, 12 Dec 2026: the page's colour above
    // the picture looked jarring). It blends back into the page's colour as the slim bar takes over.
    const picEdge = pic && pic[3] ? pic[3] : null;
    view.dataset.top = picEdge || P.g[0];
    if (picEdge) view.style.setProperty("--ptop", picEdge);
    hourVars(view, P, !!pic);
    const WD = wideOn();                               // the wide page: a landscape across the top, two columns below (Design 1, 24 Dec 2026)
    if (WD) { view.classList.add("wdw"); view.dataset.top = P.sky[0]; wideVars(view, P); }
    view.style.setProperty("--pc", pic ? pic[2] : "#A8446C");
    // A word without a picture: the room the mountains had under the word (12 Dec 2026) now sits above it, for the
    // lake's sky and far shore (plain header C, word.css .plake); the header keeps its height, and its fold.
    const TAIL = pic ? 16 : Math.round(Sky.appW() * 0.2891 - 1);
    const BAR = typeof Painted !== "undefined" && Painted.dock;   // word page Design C2 (user's pick, 12 Dec 2026)
    // How to say it sits in the header when the word's file has arrived in time.
    const headPron = defNow && defNow[2] ? defNow[2] : null;
    if (headPron) pronOf.set(e.word.toLowerCase(), headPron);
    let pronH = headPron ? 59 : 0;                     // the pill sits as far under the word as on Home (28 px from the letters' foot); a row on two lines is taller (fitPron)
    // The part of speech stays beside the say-it pill in italics, as on the user's approved page (12 Dec 2026);
    // the label row only carries "WORD OF THE DAY".
    const labelH = wotd ? 30 : 10;
    const label = wotd ? "WORD OF THE DAY" : "";
    // .fpi / .hsi: the picture and the sky inside their folding frames, each with a veil (.fveil) in the
    // page's colour that the slim bar fades in with (see the fold below).
    const pronRow = headPron ? `<div class="fold f-pron" style="height:${pronH}px"><div class="hpron"><span class="sayit onclr" role="button" aria-label="Hear the word">${SPEAKER}<span class="sp">${sayItHtml(headPron)}</span></span><i class="hbr" aria-hidden="true"></i><span class="hpos">${pos(e.type)}</span><button class="hinfo" aria-label="How to say it"><svg viewBox="0 0 20 20" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="8.6"/><path d="M10 9v5.4" stroke-width="1.8" stroke-linecap="round"/><circle cx="10" cy="6.2" r="1.1" fill="currentColor" stroke="none"/></svg></button>${typeof Notes !== "undefined" ? `<button class="hnote${Notes.has(e) ? " has" : ""}" aria-label="Write a note"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>` : ""}</div></div>` : "";
    const miniBar = `<div class="pw-mini" data-press data-press-el=".msp"${BAR ? "" : ' aria-hidden="true"'}><span class="th"${pic ? ` style="background-image:url(data/pics/${pic[0]}.webp)"` : ""}></span><div class="mw"><b>${esc(e.word)}</b><span>${headPron ? `<span class="sp">${sayItHtml(headPron)}</span> · ` : ""}${pos(e.type)}</span></div><span class="msp">${SPEAKER}</span></div>`;
    // Wide: the painting is a card of its own at the head of the side column; the cards that follow the meaning stand under it.
    const picCard = WD && pic ? `<figure class="wdpic"><img src="data/pics/${pic[0]}.webp" alt="" width="400" height="300"><figcaption class="pwcap"><span>${pic[1]}</span></figcaption></figure>` : "";
    const wideBody = (main, side) => `<div class="wmain">${main}</div><aside class="waside">${picCard}${side}</aside>`;
    view.innerHTML = WD ? `<div class="wp">
      <header class="wp-head wdh${headPron ? " hasp" : ""}"><div class="wdsky" aria-hidden="true"></div><div class="in">
        ${wotd ? `<div class="wdlab">${esc(label)}</div>` : ""}
        <div class="f-word"><span class="word" role="button" tabindex="0" aria-label="Hear the word">${esc(e.word)}</span></div>
        <div class="f-pos"><div class="pos">${pos(e.type)}</div></div>
        ${pronRow}</div></header>
      <div class="wp-body"><div class="body-in${pic ? " withpic" : ""}">${defNow ? "" : wideBody(loadingBody(e), "")}</div></div></div>
      <div class="wdbar"><div class="wdbi">${miniBar}</div></div>` : `<div class="wp">
      <header class="wp-head sheen${headPron ? " hasp" : ""}${pic ? " haspic" : " plake"}" style="background:${gradient(seed)}">${pic
        ? `<div class="fold f-pic"><div class="fpi"><div class="pwpic"><img src="data/pics/${pic[0]}.webp" alt=""><svg viewBox="0 0 384 34" preserveAspectRatio="none" aria-hidden="true"><path d="M0 10 C70 32 140 2 200 18 S330 34 384 6 V34 H0Z" style="fill:var(--pg0)"/></svg></div><div class="pwcap"><span>${pic[1]}</span></div><i class="fveil"></i></div></div>`
        : `<div class="pw-hsky" aria-hidden="true"><div class="hsi"><svg preserveAspectRatio="xMidYMax slice"></svg><i class="fveil"></i></div></div>`}<div class="in">
        <div class="fold f-label" style="height:${labelH}px"><div class="label"><span>${esc(label)}</span></div></div>
        <div class="f-word"><span class="word" role="button" aria-label="Hear the word">${esc(e.word)}</span></div>
        <div class="fold f-pos" style="height:30px"><div class="pos">${pos(e.type)}</div></div>
        ${pronRow}
        <div class="tail"></div></div>
        ${miniBar}</header>
      <div class="wp-body"><div class="top-space"></div><div class="body-in">${defNow ? "" : loadingBody(e)}</div></div></div>${picEdge ? '<div class="pw-tveil" aria-hidden="true"></div>' : ""}`;
    const head = view.querySelector(".wp-head");
    const body = view.querySelector(".wp-body");
    const wordEl = view.querySelector(".word");
    const fLabel = view.querySelector(".f-label"), fPos = view.querySelector(".f-pos"), tail = view.querySelector(".tail");
    const fPron = view.querySelector(".f-pron");
    if (BAR) wordBar(view, e, seed, headPron);    // no row above the picture (calm bar, 12 Dec 2026)
    // The word in layers, one over the other (13 Dec 2026), so the fold only ever changes their opacity:
    // its soft shadow (.wly-a, gone once the word has folded half way), the word itself (.wly-b) and, if the
    // slim bar's ink differs from the colour over the sky, the word in that ink fading in (.wly-c).
    // .wpop takes the springy pop when it is tapped.
    const shadowed = getComputedStyle(wordEl).textShadow !== "none";
    const inkTurn = !WD && !pic && lakeInk(P).toLowerCase() !== P.ink.toLowerCase();
    const cuts = (WD || !pic) && !/\s/.test(e.word.trim()) && partsMap ? partCuts(e.word) : [];   // where a long word may break (Long words A; a painted page's word stays as it was)
    const lettersHtml = [...e.word].map((ch, i) => (ch === " " ? " " : `<span class="lt">${esc(ch)}</span>`)
      + (cuts.includes(i + 1) ? `<span class="wbk${ch === "-" ? " wh" : ""}" data-k="${i + 1}"></span>` : "")).join("");
    wordEl.innerHTML = `<span class="wpop">${shadowed ? `<span class="wly wly-a" aria-hidden="true">${lettersHtml}</span>` : ""}<span class="wly wly-b">${lettersHtml}</span>${inkTurn ? `<span class="wly wly-c" aria-hidden="true">${lettersHtml}</span>` : ""}</span>`;
    const wpop = wordEl.firstElementChild;
    if (fPron) {
      const hs = fPron.querySelector(".sayit");
      hs.addEventListener("click", () => { speak(e.word); if (navigator.vibrate) navigator.vibrate(8); });
      // While the word is said (12 Dec 2026): the title's letters light up one after another in
      // step with the clip, the syllables in the pill pop in turn (the stressed one most), and a
      // ring ripples out from the speaker.
      const sylls = [...hs.querySelectorAll(".sp > b, .sp > span")];
      const layers = [...wordEl.querySelectorAll(".wly")].map((l) => [...l.querySelectorAll(".lt")]);   // each layer's letters light up together
      let singing = false;
      const sing = () => {
        const on = speech.speaking && !singing;
        if (!speech.speaking) { singing = false; wordEl.classList.remove("sing"); hs.classList.remove("sing"); return; }
        if (!on) return;
        singing = true;
        const D = Math.max(0.45, speech.dur || 0.8) * 1000;
        const wts = sylls.map((x) => x.textContent.length + 1), W = wts.reduce((a, b) => a + b, 0) || 1;
        let at = 0;
        sylls.forEach((x, i) => { x.style.setProperty("--sd", (at / W) * D * 0.9 + "ms"); x.style.setProperty("--sl", Math.max(280, (wts[i] / W) * D * 1.5) + "ms"); at += wts[i]; });
        for (const letters of layers) letters.forEach((x, i) => { x.style.setProperty("--wd", (i / Math.max(1, letters.length)) * D * 0.9 + "ms"); x.style.setProperty("--wl", Math.max(340, D * 0.5) + "ms"); });
        for (const el of [wordEl, hs]) { el.classList.remove("sing"); void el.offsetWidth; el.classList.add("sing"); }
      };
      const talk = () => { hs.classList.toggle("talk", speech.preparing || speech.speaking); sing(); };
      speech.listeners.add(talk);
      const prevClean = () => speech.listeners.delete(talk);
      view.addEventListener("wp-clean", prevClean, { once: true });
      fPron.querySelector(".hinfo").addEventListener("click", () => Menu.sayItSheet(e.word, headPron));
    }
    // A long word stays on one line, never cut short: it shrinks from 54 px just enough to fit (user, 13 Dec
    // 2026). If that would take it under 70% (38 px), a word without a picture breaks between its parts instead (Long words A, the
    // user's pick, 13 Dec 2026, as on the game's tiles and the dock): only where data/parts.json parts it (or at
    // its own hyphen), never mid-part and never "...", into two lines (three if two would still need under 70%),
    // evenly, a small carry-on mark after each part that goes on (word.css .wbk). A word with no parts listed,
    // or still too wide on three lines at 70%, shrinks on its one line as before. A name of several words shrinks on its line only down to 70%,
    // then takes a second line (a third only if two lines would need it under 45%, never larger than that), always
    // between whole words, as in the Library and Search. Done again once the fonts are in (measure()),
    // before the fold is measured. A long say-it row tightens step by step, then its letters shrink to fit.
    let lines = 1;                           // how many lines the name takes (more than one: see .wwrap)
    const phrase = /\s/.test(e.word.trim());
    const fitWord = () => {
      wordEl.style.fontSize = wordEl.style.letterSpacing = wordEl.style.lineHeight = "";
      lines = 1; head.classList.remove("wwrap");
      const breaks = (ks) => { for (const b of wordEl.querySelectorAll(".wbk")) b.classList.toggle("on", ks.includes(+b.dataset.k)); };
      breaks([]);
      const room = wordEl.parentElement.clientWidth - (WD ? 0 : 48);          // inside the 24 px margins either side
      let lh = 0;
      const fits = () => wpop.offsetWidth <= room && (lines === 1 || wpop.offsetHeight <= lines * lh + 1);
      if (fits()) return;
      // The letters' tight spacing (and, on more lines, the line height) shrinks with them, so a smaller name keeps the same look.
      const cs = getComputedStyle(wordEl), base = parseFloat(cs.fontSize), ls = parseFloat(cs.letterSpacing) / base;
      const lhK = parseFloat(cs.lineHeight) / base || 1.15;
      const size = (px) => {
        wordEl.style.fontSize = px + "px"; if (ls) wordEl.style.letterSpacing = (ls * px).toFixed(2) + "px";
        if (lines > 1) wordEl.style.lineHeight = (lh = Math.round(px * lhK)) + "px";
      };
      const largest = (min, max) => {        // the largest size from min to max (half pixels) that fits
        let lo = Math.round(min * 2), hi = Math.round(max * 2);
        while (lo < hi) { const m = Math.ceil((lo + hi) / 2); size(m / 2); if (fits()) lo = m; else hi = m - 1; }
        size(lo / 2);
      };
      const top = base - 0.5, k70 = Math.round(base * 1.4) / 2;     // 70% of the full size (38 px from 54)
      if (!phrase) {
        size(k70); if (fits() || !cuts.length) return largest(8, top);
        // the most even split into n lines: each line's width from its letters' places (at 38 px; they all scale alike)
        const lt = [...wordEl.querySelectorAll(".wly-b .lt")], x0 = lt[0].getBoundingClientRect().left;
        const xs = lt.map((l) => l.getBoundingClientRect().left - x0).concat(lt[lt.length - 1].getBoundingClientRect().right - x0);
        const dash = 0.5 * k70, hy = (k) => [...e.word][k - 1] === "-";
        const widest = (ks) => Math.max(...[0, ...ks].map((a, i) => xs[i < ks.length ? ks[i] : xs.length - 1] - xs[a] + (i < ks.length && !hy(ks[i]) ? dash : 0)));
        for (const n of [2, 3]) {
          let best = null, bw = Infinity;
          const pick = (ks, from) => {
            if (ks.length === n - 1) { const w = widest(ks); if (w < bw) { bw = w; best = ks; } return; }
            for (const k of cuts) if (k > from) pick([...ks, k], k);
          };
          pick([], 0);
          if (!best) break;
          lines = n; head.classList.add("wwrap"); breaks(best);
          size(k70); if (fits()) return largest(k70, top);
        }
        lines = 1; head.classList.remove("wwrap"); breaks([]); wordEl.style.lineHeight = "";
        return largest(8, top);
      }
      size(k70); if (fits()) return largest(k70, top);
      head.classList.add("wwrap");
      const k45 = Math.round(base * 0.9) / 2;                     // 24.5 px from 54
      lines = 2; size(k45); if (fits()) return largest(k45, k70);
      lines = 3; largest(8, k45);
    };
    fitWord();
    const hp = view.querySelector(".wp-head .hpron"), hpSay = hp && hp.querySelector(".sayit");
    // The say-it row keeps all it has, the notes pen too, on every word (owner, 20 Dec 2026). A long row first
    // shrinks as one (the pill, the part of speech, the round buttons) just enough to fit, but never below 82%
    // (the pill's letters 14 px); past that it goes on two lines at full size: the pill, then the rest under it.
    const PS_MIN = 82;
    const fitPron = () => {
      if (!hp) return;
      const over = () => hp.scrollWidth > hp.clientWidth + 1;
      hp.classList.remove("tw", "tw2"); hp.style.removeProperty("--ps"); hpSay.style.fontSize = "";
      pronH = 59;
      if (over()) {
        hp.style.setProperty("--ps", PS_MIN / 100);
        if (!over()) {
          let lo = PS_MIN, hi = 100;           // the largest size, in percent, that fits
          while (lo < hi) { const m = Math.ceil((lo + hi) / 2); hp.style.setProperty("--ps", m / 100); if (over()) hi = m - 1; else lo = m; }
          hp.style.setProperty("--ps", lo / 100);
        } else {
          hp.style.removeProperty("--ps"); hp.classList.add("tw");
          pronH = 59 + 42;                     // the second line: the round buttons (34) and the gap above them
          if (over()) {                        // a pill too long even alone: its letters shrink just enough, to 13 px at the least,
            let lo = 26, hi = 34;              // (in half pixels: the largest size from 13 to 17 px that fits)
            hpSay.style.fontSize = "13px";
            if (!over()) {
              while (lo < hi) { const m = Math.ceil((lo + hi) / 2); hpSay.style.fontSize = m / 2 + "px"; if (over()) hi = m - 1; else lo = m; }
              hpSay.style.fontSize = lo / 2 + "px";
            } else {                           // and past that (the very longest words) the pill itself takes two lines, at 15 px
              const h1 = hpSay.offsetHeight;
              hpSay.style.fontSize = "15px"; hp.classList.add("tw2");
              pronH += Math.max(0, hpSay.offsetHeight - h1);
            }
          }
        }
      }
      if (fPron) fPron.style.height = `${pronH}px`;
    };
    fitPron();
    // ---- The fold (rebuilt 13 Dec 2026: steady on iPhone) -------------------------------------------
    // As the page scrolls, the top folds into the slim bar: the picture (or sky) is wiped away from the
    // bottom, the label, part-of-speech and say-it rows close, and the big word glides into the bar.
    // The header's layout never changes while it folds: everything moves by transform and fades by
    // opacity only, each in a straight line with the scroll, driven by the browser's own scroll timeline
    // (CSS scroll-driven animations, on the compositor in Safari 26.4+ and Chrome), so it moves in step
    // with the finger. Where that isn't supported, the same transforms are set once per frame here.
    // The header's own bottom edge rides up exactly with the text, so the first line never slides under it.
    const fPic = view.querySelector(".f-pic"), fpi = view.querySelector(".fpi");
    const picTop = fpi ? parseFloat(getComputedStyle(fpi).paddingTop) || 0 : 0;
    const picH = fPic ? fPic.offsetHeight - picTop : 0;
    const fWord = view.querySelector(".f-word"), mini = view.querySelector(".pw-mini"), inEl = head.querySelector(".in");
    const sky = view.querySelector(".pw-hsky"), skyIn = view.querySelector(".hsi"), tveil = view.querySelector(".pw-tveil");
    // The header open (c = 0) and fully folded (c = 1, used only to measure where everything ends up).
    let tail1 = 8;                     // the folded header's foot (measure() makes room for the bar's row below iOS's top band)
    const layout = (c) => {
      fLabel.style.height = `${labelH * (1 - c)}px`;
      fPos.style.height = `${30 * (1 - c)}px`;
      if (fPron) fPron.style.height = `${pronH * (1 - c)}px`;
      tail.style.height = `${TAIL - (TAIL - tail1) * c}px`;  // painted sky: room under the word for the mountains, folding away (to tail1: see EDGE)
      if (fPic) fPic.style.height = `${picTop + picH * (1 - c)}px`;
      const wh = lines > 1 ? Math.ceil(wpop.offsetHeight) : 62;     // a name on two or three lines: their height
      fWord.style.height = `${wh - (wh - 44) * c}px`;
      if (!fPic) inEl.style.paddingTop = `calc(var(--top) + ${22 - 8 * c}px)`;
    };
    if (!WD) layout(0);
    const fullH = head.offsetHeight;
    if (!WD) body.style.paddingTop = fullH + "px";
    view.style.setProperty("--hh", WD ? "0px" : fullH + "px");      // where the page's colours begin
    // Wide: nothing folds. The landscape scrolls away with the word, and the bar at the top takes the word and its
    // speaker once they have gone under it.
    const wbar = WD ? view.querySelector(".wdbar") : null, wsky = WD ? view.querySelector(".wdsky") : null;
    let bandH = 0, barFrom = 0, wsize = "";
    const wideFit = () => {
      fitWord(); fitPron(); fitBarTitle(); fitBarLine();
      const h = head.offsetHeight, rg = document.createRange(); rg.selectNodeContents(wordEl);
      // (a very long word or idiom reaches into the scenery: the balloon and the sun make room for it)
      const far = rg.getBoundingClientRect().right - head.getBoundingClientRect().left > head.clientWidth * (Wide.desk ? 0.56 : 0.6), k = h + "|" + far;
      if (h && k !== bandH) { bandH = k; view.style.setProperty("--bandh", h + "px"); Wide.draw(wsky, Sky.full(), h, { base: 34, sunx: Wide.desk ? 0.9 : far ? 0.93 : 0.84, suny: Wide.desk ? 0.4 : far ? 0.12 : 0.34, bx: Wide.desk ? (far ? 0.73 : 0.62) : 0.7, ...(far && !Wide.desk ? { balloon: false } : {}), clear: 0.5 }); }
      barFrom = Math.max(24, Math.round(wordEl.getBoundingClientRect().bottom + scrollY - wbar.offsetHeight));
      miniTap(0);
    };
    const wideWatch = WD && typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { const k = head.clientWidth + "|" + innerHeight; if (k === wsize || left) return; const first = !wsize; wsize = k; if (!first) wideFit(); }) : null;
    wideWatch?.observe(head);
    if (WD && animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) inEl.animate([{ opacity: 0, transform: "translate3d(0, 16px, 0)" }, { opacity: 1, transform: "none" }], { duration: 480, easing: "cubic-bezier(.2,.8,.25,1)" });

    // Header entrance: spring(0.5, 150) — fades in while growing from 0.955 (the `scale` property, so it
    // never fights the fold's transform).
    if (animate && !WD) {
      head.style.opacity = "0";
      const sp = new Spring(0, { damping: 0.5, stiffness: 150, onUpdate: (v) => {
        head.style.opacity = Math.min(1, Math.max(0, v));
        head.style.scale = (0.955 + 0.045 * Math.min(1.3, Math.max(0, v))).toFixed(4);
      } });
      // It ends the moment the page scrolls, so nothing but the fold ever moves the header while it scrolls.
      const done = () => { removeEventListener("scroll", done); sp.halt(); head.style.scale = ""; head.style.opacity = ""; };
      addEventListener("scroll", done, { passive: true });
      sp.to(1).then(done);
    }

    let dist = picH + labelH + 30 + pronH + 10 + (TAIL - 8);   // re-measured in measure(): how much the header folds
    mini.addEventListener("click", () => { speak(e.word); if (navigator.vibrate) navigator.vibrate(8); });
    // The big word glides into the slim bar (user, 12 Dec 2026): it shrinks to the bar's size and
    // moves to the bar word's place beside the round picture, so it never swaps for a second copy.
    // mv: where it ends (dx, dy) and how small (s), measured once with the header folded.
    // F: everything that moves, as [element, how far it has moved down at c = 1 (px), opacity stops [c, o]].
    // The slim bar and the veils over the picture or sky fade in from 55% to 95% of the fold.
    let F = [];
    const RAMP = [[0, 0], [0.55, 0], [0.95, 1], [1, 1]];
    const at = (stops, c) => {
      for (let i = 1; i < stops.length; i++) {
        const [c0, o0] = stops[i - 1], [c1, o1] = stops[i];
        if (c <= c1) return c1 > c0 ? o0 + (o1 - o0) * Math.max(0, c - c0) / (c1 - c0) : o1;
      }
      return stops[stops.length - 1][1];
    };
    const tf = (f, c) => `translateY(${(f.ty * c).toFixed(2)}px)`;
    const short = () => document.documentElement.classList.contains("pw-short");
    const cNow = () => (short() ? 0 : Math.min(1, Math.max(0, scrollY / dist)));
    // The same fold set by hand (where scroll timelines aren't supported, and while the page leaves).
    const paint = (c) => {
      for (const f of F) {
        if (f.ty != null || f.word) f.el.style.transform = tf(f, c);
        if (f.op) f.el.style.opacity = at(f.op, c).toFixed(3);
      }
    };
    // The fold on the browser's scroll timeline: one animation per moving part, over the first `dist`
    // px of scrolling, written with this page's own numbers (no variables, so Safari can run them off
    // the main thread). Short pages (html.pw-short) don't scroll, so nothing folds there.
    const TL = !WD && !window.__wpfJS && !!(window.CSS && CSS.supports && CSS.supports("animation-timeline: scroll()") && CSS.supports("animation-range: 0px 1px"));
    const tag = "wpf" + (++wpfSeq);
    view.classList.add(tag);
    head.dataset.fold = TL ? "timeline" : "script";
    const sheet = TL ? document.createElement("style") : null;
    if (sheet) view.appendChild(sheet);
    const writeCss = () => {
      const D = dist.toFixed(2);
      const css = F.map((f, k) => {
        const stops = [...new Set([0, 1, ...(f.op ? f.op.map((p) => p[0]) : [])])].sort((a, b) => a - b);
        const frames = stops.map((c) => `${+(c * 100).toFixed(3)}%{${f.ty != null || f.word ? `transform:${tf(f, c)};` : ""}${f.op ? `opacity:${at(f.op, c).toFixed(3)}` : ""}}`).join("");
        return `html:not(.pw-short) .${tag}.wpf-on [data-wf="${k}"]{animation-name:${tag}-${k};animation-timing-function:linear;animation-fill-mode:both;animation-duration:auto;animation-timeline:scroll(root block);animation-range:0px ${D}px}@keyframes ${tag}-${k}{${frames}}`;
      }).join("\n");
      sheet.textContent = `@supports (animation-timeline: scroll()) {\n${css}\n}`;
    };
    let miniOn = null;
    // (on the bar's children, so the bar itself, which the timeline fades, never changes style while scrolling)
    const miniTap = WD ? () => { const on = scrollY > barFrom; if (on !== miniOn) { miniOn = on; wbar.classList.toggle("on", on); } } : (c) => { const on = c > 0.9; if (on !== miniOn) { miniOn = on; for (const k of mini.children) k.style.pointerEvents = on ? "auto" : ""; } };
    let foldQueued = false;            // one fold per frame, however many scroll events
    let trayMark = null, trayShown = true;   // (marked at the first scroll: coming Back to a word read half way, the bar and its way back stay in view)
    const trayEdge = () => {
      const y = scrollY, end = document.documentElement.scrollHeight - innerHeight - 24;
      if (trayMark === null) trayMark = y;
      let show = trayShown;
      if (y < 48 || y >= end) { show = true; trayMark = y; }
      else if (y - trayMark > 28) { show = false; trayMark = y; }
      else if (trayMark - y > 28) { show = true; trayMark = y; }
      else if ((!trayShown && y > trayMark) || (trayShown && y < trayMark)) trayMark = y;
      if (show !== trayShown) { trayShown = show; view.querySelector(".tray2")?.classList.toggle("away", !show); view.querySelector(".wdock")?.classList.toggle("rl", !show); }
    };
    const onScroll = () => {
      if (!TL) paint(cNow());          // the script driver: the fold is a pure function of scrollY, painted in the scroll event itself
      if (!foldQueued) { foldQueued = true; requestAnimationFrame(() => { foldQueued = false; miniTap(cNow()); trayEdge(); }); }
    };
    addEventListener("scroll", onScroll, { passive: true });
    // Room to scroll (user, 12 Dec 2026): a definition that already fits on the screen doesn't
    // scroll at all (the page's spare bottom space is dropped, so the header never half-folds),
    // and one that needs scrolling always has room for the header to fold all the way.
    const fitRoom = () => {
      const bin = view.querySelector(".body-in");
      if (WD || !view.isConnected || !bin) return;
      const end = bin.getBoundingClientRect().bottom - body.getBoundingClientRect().top + (parseFloat(getComputedStyle(body).paddingBottom) || 0);
      const isShort = end <= innerHeight + 1 && scrollY <= 0;   // (never switched on mid-scroll)
      document.documentElement.classList.toggle("pw-short", isShort);
      const want = isShort ? "" : `calc(100vh + ${Math.ceil(dist)}px)`;
      if (body.style.minHeight !== want) body.style.minHeight = want;
    };
    const roomWatch = !WD && typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => fitRoom()) : null;
    roomWatch?.observe(view.querySelector(".body-in"));
    // Measures the fold once (and again when the fonts have come in): where each part is with the
    // header open and folded, so each can move in a straight line between the two.
    // The slim bar's say-it line under the word is never cut short with "…": it shrinks a little to
    // fit, and if it is still too long there it keeps just the part of speech (the say-it stays above).
    const barLine = mini.querySelector(".mw > span"), barFull = barLine && barLine.innerHTML;
    const fitBarLine = () => {
      if (!barLine) return;
      const over = () => barLine.scrollWidth > barLine.clientWidth + 1;
      barLine.innerHTML = barFull; barLine.style.fontSize = "";
      if (!over()) return;
      let lo = 24, hi = 28;                  // in half pixels: the largest size from 12 to 14 px that fits
      while (lo < hi) { const m = Math.ceil((lo + hi) / 2); barLine.style.fontSize = m / 2 + "px"; if (over()) hi = m - 1; else lo = m; }
      barLine.style.fontSize = lo / 2 + "px";
      if (over() && barLine.querySelector(".sp")) {
        barLine.querySelector(".sp").remove(); barLine.innerHTML = barLine.innerHTML.replace(/^\s*·\s*/, ""); barLine.style.fontSize = "";
      }
    };
    // The slim bar's title is always its own real text (13 Dec 2026: no longer the big word shrunk into
    // place by a scale transform; Safari draws such a layer from a picture of the big word and redraws it
    // at moments, so it can look soft and seem to jump between two sizes while scrolling slowly). Nothing
    // in the fold is ever scaled: the big word fades as its row closes and this copy comes in with the bar. Never cut
    // short: a single word on one line, a little smaller if need be; a saying on one line down to 16 px,
    // else on two balanced lines in place of the part of speech (16 down to 13 px, then to 11 px if it
    // must; three lines at 11 px only for the very longest), always between whole words.
    const barWord = mini.querySelector(".mw b"), BT = WD ? 21 : 23;      // (the bar title's full size)
    const fitBarTitle = () => {
      mini.classList.remove("mt2"); barWord.style.fontSize = barWord.style.lineHeight = "";
      let n = 1;                             // the lines it may take
      const over = () => barWord.scrollWidth > barWord.clientWidth + 1 || (n > 1 && barWord.offsetHeight > n * Math.round(parseFloat(barWord.style.fontSize) * 1.15) + 1);
      const size = (px) => { barWord.style.fontSize = px + "px"; if (n > 1) barWord.style.lineHeight = Math.round(px * 1.15) + "px"; };
      const largest = (min, max) => {        // the largest size from min to max (half pixels) that fits
        let lo = min * 2, hi = max * 2;
        while (lo < hi) { const m = Math.ceil((lo + hi) / 2); size(m / 2); if (over()) hi = m - 1; else lo = m; }
        size(lo / 2);
      };
      if (!over()) return;
      if (!phrase) return largest(8, BT);    // one word: one line, never broken
      size(16); if (!over()) return largest(16, BT);
      mini.classList.add("mt2"); n = 2;
      size(13); if (!over()) return largest(13, 16);
      size(11); if (!over()) return largest(11, 13);
      n = 3; size(11);
    };
    /* The lake round the words (plain header C: its rules are with lakeScene). It's painted with the layout, at
       rest, once the word is fitted (and again once the fonts are in), never while scrolling, so nothing jumps;
       the fold then carries it with the header. Each line of text counts from its capitals' top (less 4 px) to
       its letters' tails (Outfit: the glyph box is 1.26 of the font size, its baseline at 1.0 of it). */
    let lakeKey = "";
    const paintLake = () => {
      const svg = skyIn && skyIn.querySelector("svg");
      if (!svg) return;
      const R = skyIn.getBoundingClientRect(), W = skyIn.offsetWidth, H = skyIn.offsetHeight;
      if (!W || !H || !R.width) return;
      const k = R.width / W;
      const at = (l, t, r, b) => ({ l: (l - R.left) / k, t: (t - R.top) / k, r: (r - R.left) / k, b: (b - R.top) / k });
      const textLines = (el) => {
        const rg = document.createRange(); rg.selectNodeContents(el);
        const fs = parseFloat(getComputedStyle(el).fontSize) * k, out = [];
        for (const r of rg.getClientRects()) {
          if (r.width < 0.5 || r.height < 0.5) continue;
          const q = out.find((o) => Math.abs(o.top + o.bottom - r.top - r.bottom) < Math.min(o.bottom - o.top, r.height));
          if (q) { q.left = Math.min(q.left, r.left); q.right = Math.max(q.right, r.right); q.top = Math.min(q.top, r.top); q.bottom = Math.max(q.bottom, r.bottom); }
          else out.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
        }
        return out.map((o) => { const base = o.top + (o.bottom - o.top) / 1.26; return { ...at(o.left, base - 0.7 * fs - 4, o.right, base + 0.24 * fs), cap: (base - 0.7 * fs - R.top) / k }; });
      };
      const shows = (el) => el && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden";
      const word = textLines(wordEl.querySelector(".wly-b") || wordEl);
      if (!word.length) return;
      const boxes = [...word];
      for (const el of [head.querySelector(".label span"), fPos && fPos.querySelector(".pos")]) if (shows(el)) boxes.push(...textLines(el));
      for (const el of [head.querySelector(".sayit"), head.querySelector(".hpos"), head.querySelector(".hinfo")]) if (shows(el)) {
        const r = el.getBoundingClientRect(); boxes.push(at(r.left, r.top, r.right, r.bottom));
      }
      const ys = Math.round(Math.min(word[0].cap - 30, ...boxes.map((b) => b.t - 18)));
      const key = [W, H, ys, ...boxes.map((b) => [b.l, b.t, b.r, b.b].map(Math.round))].join();
      if (key === lakeKey) return;
      lakeKey = key;
      const g = { W, H, ys, boxes, plan: lakePlan(P, W, H, ys) };
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.innerHTML = lakeScene(P, g);
      svg.dataset.lake = [...g.plan.sun, g.plan.rd, ys].map((v) => v.toFixed(1)).join(" ");   // (the sun's centre and radius, the shore)
      const th = mini.querySelector(".th");
      if (th) th.innerHTML = lakeMini(P, g);   // the slim bar's circle shows the same lake
    };
    const measure = () => {
      if (WD) return wideFit();
      view.classList.remove("wpf-on");
      const sc = head.style.scale; head.style.scale = "none";      // measured as laid out, not mid-entrance
      const unset = () => { for (const f of F) { if (f.ty != null) f.el.style.transform = ""; if (f.op) f.el.style.opacity = ""; } };
      unset(); for (const f of F) delete f.el.dataset.wf;
      wpop.style.transform = "";
      fitWord(); fitPron(); fitBarTitle(); fitBarLine();
      const hr = () => head.getBoundingClientRect().top;
      const rel = (el) => { const r = el.getBoundingClientRect(), h = hr(); return { t: r.top - h, b: r.bottom - h }; };
      const boxes = [fPic, fLabel, fWord, fPos, fPron].filter((b) => b && b.getClientRects().length);
      layout(0); const h0 = head.offsetHeight, r0 = boxes.map(rel);
      /* The folded bar's row (the round picture, the title, its say-it line, the speaker) sits wholly below
         top + EDGE, on the bar's own solid page colour; the folded header grows to make that room, so the fold
         distance, and the first line under the header, stay exact. EDGE is 16 since 16 Dec 2026 (owner: the
         small strip under the clock on every page, the row level with every page's round buttons); it was 36
         under Top edge B, for the band iOS blurs, which a flat colour under the clock makes invisible. */
      const EDGE = 16;
      tail1 = 8; layout(1);
      const probe = document.createElement("div"); probe.style.cssText = "position:absolute;visibility:hidden;height:var(--top)";
      view.appendChild(probe); const topPx = probe.offsetHeight; probe.remove();
      const mb = mini.getBoundingClientRect().bottom;
      const topOf = (el, text) => { if (!text) return el.getBoundingClientRect().top; const rg = document.createRange(); rg.selectNodeContents(el); return rg.getBoundingClientRect().top; };
      const rowH = mb - Math.min(...[[mini.querySelector(".th")], [barWord, 1], [barLine, 1], [mini.querySelector(".msp")]]
        .filter(([el]) => el && el.getClientRects().length).map(([el, text]) => topOf(el, text)));   // (text by its glyphs' full height)
      const need = topPx + EDGE + Math.ceil(rowH) - head.offsetHeight;
      if (need > 0) { tail1 += need; layout(1); }
      const h1 = head.offsetHeight, r1 = boxes.map(rel);
      // The fold distance is exactly how much the header shrinks, so the text under it moves at the
      // finger's pace and its first line stays just below the header.
      if (h0 - h1 > 20) dist = h0 - h1;
      head.style.setProperty("--fh1", h1 + "px");               // the slim bar's height (its top sits on the safe area)
      layout(0);
      // The header rides up by `dist`; each part moves (relative to it) so that it sits where the old
      // shrinking header put it. A row that closes keeps its height but its frame slides up so its
      // bottom edge follows, while its content slides down inside it by as much: the row is wiped away
      // from the bottom just as before. The picture and the sky's rounded top stay where they are.
      F = [{ el: head, ty: -dist }];
      boxes.forEach((bx, i) => {
        const shrink = (r0[i].b - r0[i].t) - (r1[i].b - r1[i].t);
        F.push({ el: bx, ty: r1[i].b - r0[i].b + dist });
        const fades = bx === fLabel || bx === fPos ? [[0, 1], [1, 0]] : bx === fPron ? [[0, 1], [0.625, 0], [1, 0]]
          : bx === fWord ? [[0, 1], [0.7, 0], [1, 0]] : null;   // the name too: it fades as the bar's own copy comes in (never scaled: see fitBarTitle)
        const own = bx === fLabel || bx === fPos ? -8 : 0;           // the label and part of speech also lift 8 px as they fade
        F.push({ el: bx === fPic ? fpi : bx.firstElementChild, ty: shrink + own, op: fades });
      });
      if (sky) F.push({ el: sky, ty: dist }, { el: skyIn, ty: -dist });   // the sky's top stays; its scene rides up with the header's foot
      for (const v of head.querySelectorAll(".fveil")) F.push({ el: v, op: RAMP });
      F.push({ el: mini, op: RAMP });
      if (tveil) F.push({ el: tveil, op: RAMP });                    // under the clock: the picture's top colour turns into the bar's
      F.forEach((f, k) => { f.el.dataset.wf = k; });
      head.dataset.dist = dist.toFixed(2);
      paintLake();
      head.style.scale = sc;
      const c = cNow();
      if (TL) {                       // one driver only: the scroll timeline moves every part; nothing is left
        writeCss();                   // set by hand underneath it (their look at rest is the stylesheet's own)
        unset();
        view.classList.add("wpf-on");
      } else paint(c);
      miniTap(c);
      fitRoom();
    };
    let left = false;
    measure();
    // Measured again once the fonts are in, but never while the page moves: right away at the top, else as
    // soon as it has been still for 300 ms (so the same scroll position always shows the same frame).
    const whenStill = (fn) => {
      if (scrollY <= 0) return fn();
      let t = 0;
      const wait = () => { clearTimeout(t); t = setTimeout(() => { removeEventListener("scroll", wait); fn(); }, 300); };
      addEventListener("scroll", wait, { passive: true }); wait();
    };
    document.fonts?.ready.then(() => { if (view.isConnected && !left) whenStill(() => { if (view.isConnected && !left) measure(); }); });

    if (WD) wordEl.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); wordEl.click(); } });
    // Tap the word to hear it: a tick, and a springy pop from 0.9.
    wordEl.addEventListener("click", () => {
      speak(e.word);
      if (navigator.vibrate) navigator.vibrate(8);
      new Spring(0.9, { damping: 0.4, stiffness: 420, onUpdate: (v) => { wpop.style.transform = `scale(${v.toFixed(4)})`; } }).to(1).then(() => { wpop.style.transform = ""; });
    });

    let holdSide = null;                 // wide: the side column stays where it is as the page leaves (below)
    const t = BAR ? null : tray(e, () => history.back(), seed);
    if (t) view.appendChild(t);
    view.cleanup = () => {
      left = true;
      removeEventListener("scroll", onScroll); roomWatch?.disconnect(); wideWatch?.disconnect(); holdSide?.();
      // The page leaves as it was: its fold is held where it is (the next page resets the scroll).
      paint(cNow()); view.classList.remove("wpf-on");
      document.documentElement.classList.remove("pw-short");
      if (t) t.cleanup(); document.querySelector(".savednote")?.remove();
      // The page's colours stay behind it until it has gone, so nothing dark shows while the next
      // page gets ready (user, 13 Dec 2026: Surprise me turned the bottom of the screen black).
      const html = document.documentElement;
      const gone = () => {
        if (view.isConnected) { requestAnimationFrame(gone); return; }
        if (!document.querySelector("#app > .view.pw")) { html.classList.remove("pw-word"); html.style.removeProperty("--pwg2"); }
      };
      requestAnimationFrame(gone);
      view.dispatchEvent(new Event("wp-clean"));
    };

    const waited = !defNow;
    if (waited) ready();
    const stopFacts = waited ? runLoading(view.querySelector(".dload")) : null;
    let def = await defP;
    const bodyIn = view.querySelector(".body-in");
    // No connection, or it dropped: keep trying for as long as the page is open.
    for (let wait = 1500; !def && bodyIn && bodyIn.isConnected; wait = Math.min(wait * 2, 8000)) {
      await new Promise((r) => { const t = setTimeout(done, wait); function done() { clearTimeout(t); removeEventListener("online", done); r(); } addEventListener("online", done); });
      if (bodyIn.isConnected) def = await definition(id).catch(() => null);
    }
    stopFacts?.();
    if (!bodyIn || !bodyIn.isConnected || !def) return;
    if (waited) {
      await bodyIn.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" }).finished.catch(() => {});
      bodyIn.getAnimations().forEach((a) => a.cancel());
    }
    const [intro, sections, pron, inside] = def;
    if (pron) pronOf.set(e.word.toLowerCase(), pron);
    const ex = (await exP) || { stories: {}, mixups: [], families: [] };
    const story = ex.stories[id];
    const mixes = ex.mixups.filter((m) => m.items.some(([eid]) => eid === id));
    const fams = ex.families.filter((f) => f.items.includes(id));
    const hasAfter = story || mixes.length || fams.length || inside;
    const cards = `${story ? storyCard(story) : ""}${mixCard(mixes, id)}${inside ? insideCard(inside, e, seed, !animate) : familyCards(fams, id)}`, late = `${pron && !headPron ? `<div class="sayit" role="button" aria-label="Hear the word">${SPEAKER}<span class="sp">${sayItHtml(pron)}</span></div>` : ""}`;
    // A laptop, a word with no painting and no cards of its own: the side column would hold little but an empty My
    // notes, so the word's own summary ("In short", or how to remember it, or its examples) stands open there.
    const sideI = WD && Wide.desk && !pic && !hasAfter && sections.length > 3 ? [/^in (short|brief|a nutshell)$/i, /remember/i, /^examples?$/i, /core idea|takeaway|big picture|wisdom|sum(s|med)? (it )?up|summary|one (line|sentence)/i, /^(similar words|common phrases)$/i, /./]
      .map((re, n) => (n > 5 ? sections.findLastIndex : sections.findIndex).call(sections, ([h, html]) => re.test(h.trim()) && html.length < 1500 && !/<table/i.test(html))).find((i) => i >= 0) ?? -1 : -1;
    const sideSec = sideI < 0 ? "" : `<div class="sec2 open wdopen" data-i="${sideI}"><div class="wdoh"><span class="sico">${icon(sectionIcon(sections[sideI][0]))}</span><span class="title">${esc(sections[sideI][0])}</span></div><div class="body"></div></div>`;
    let gliding = [], colFit = null;     // (wide: what is moving as a section opens; and which column is held, see wideSide)
    let nth = -1;                        // (its place among the cards in the column)
    const secs = `<div class="secs">${sections.map(([h], i) => i === sideI ? "" : `<div class="sec2" data-i="${i}"${WD ? ` style="--i:${++nth};--j:${nth >> 1}"` : ""}><div class="shd" data-press="0.975"><span class="sico">${icon(sectionIcon(h))}</span>
        <span class="title">${esc(h).replace(/\b[A-Za-z]+(?:-[A-Za-z]+)+\b/g, (m) => (m.length <= 24 ? `<span style="white-space:nowrap">${m}</span>` : m))}</span><span class="chev">${CHEV}</span></div><div class="body"></div></div>`).join("")}</div>`;
    const foot0 = `<div class="dfoot"><div class="orn"><i></i><b></b><i></i></div><br>
        <span class="holder"><span class="sring"></span><span class="bnc" style="display:inline-block"><span class="pill" data-press="0.95"><span class="ico">${DIE}</span>Surprise me</span></span></span></div>`;
    bodyIn.innerHTML = WD ? wideBody(`${late}${intro ? `<div class="dprose intro">${intro}</div>` : ""}${secs}${foot0}`, `<div class="nslot"></div>${sideSec}${hasAfter ? `<div class="after">${cards}</div>` : ""}`)
      : `${late}${intro ? `<div class="dprose intro">${intro}</div><div style="height:${(Settings.paraGap() + 18).toFixed(1)}px"></div>` : ""}<div class="nslot"></div>
      ${hasAfter ? `<div class="after">${cards}</div><div style="height:22px"></div>` : ""}
      ${secs}
      ${foot0}
      <div class="wp-clear"></div>`;
    requestAnimationFrame(fitRoom);   // the real definition is in: does it still fit? (also watched by roomWatch)

    // How to say it: tap to hear; the waves pulse while the word is spoken.
    const say = bodyIn.querySelector(".sayit");
    if (say) {
      say.addEventListener("click", () => { speak(e.word); if (navigator.vibrate) navigator.vibrate(8); });
      const talk = () => say.classList.toggle("talk", speech.preparing || speech.speaking);
      speech.listeners.add(talk);
      const done = view.cleanup;
      view.cleanup = () => { speech.listeners.delete(talk); done(); };
      if (animate) say.animate([{ opacity: 0, transform: "translate3d(0, 8px, 0)" }, { opacity: 1, transform: "none" }],
        { duration: 420, delay: 60, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "backwards" });
    }

    if (inside) runInside(bodyIn.querySelector(".inside"));

    // The cascade: the opening's lines, then the cards, then each section card.
    if (animate) {
      const introEl = bodyIn.querySelector(".intro");
      const last = introEl ? revealLines(introEl, 0) : -LINE.stagger;
      const after = bodyIn.querySelector(".after");
      if (after && !WD) riseAt(after, last);
      bodyIn.querySelectorAll(WD ? ".sec2 .shd" : ".sec2").forEach((s, i) => riseAt(s, last + (i + 1) * LINE.stagger));
      if (WD) [...bodyIn.querySelectorAll(".waside > *")].forEach((s, i) => riseAt(s, i * 2 * LINE.stagger));   // the side column comes in with the first lines
    }
    if (sideI >= 0) proseIn(bodyIn.querySelector(".wdopen .body"), sections[sideI][1]);
    // My notes: highlights in the meaning and the notes card under it (notes.js, 18 Dec 2026). After the
    // reveal has put each word in its box, so the marks sit inside the boxes and nothing is copied.
    if (typeof Notes !== "undefined") Notes.mount(view, bodyIn, e, sections);

    // Sections: tap to open (gliding up under the header) or close.
    bodyIn.querySelectorAll(".secs > .sec2").forEach((sec) => {
      const card = sec.querySelector(".shd");
      const openS = new Spring(0, { damping: 0.72, stiffness: 260, onUpdate: (v) => sec.style.setProperty("--open", v.toFixed(4)) });
      sec.openSpring = openS;
      card.addEventListener("click", () => (WD ? wideToggle : toggle)(sec, sections[Number(sec.dataset.i)][1]));
      if (WD) {
        card.setAttribute("role", "button"); card.tabIndex = 0; card.setAttribute("aria-expanded", "false");
        card.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); card.click(); } });
      }
    });
    if (WD) wideSide();
    const EMPH = "cubic-bezier(0.2, 0, 0, 1)";          // ease.emphasized
    // Everything laid out after `sec` on the page (later sections, the footer):
    // drawn `from` px away from its new place, gliding back to it.
    function slideFollowers(sec, from, duration) {
      const els = [];
      for (let n = sec; n && n !== bodyIn; n = n.parentElement) {
        for (let s = n.nextElementSibling; s; s = s.nextElementSibling) els.push(s);
      }
      for (const el of els) {
        if (/absolute|fixed/.test(getComputedStyle(el).position)) continue;   // placed on its own: unaffected
        el.animate([{ transform: `translate3d(0, ${from}px, 0)` }, { transform: "translate3d(0, 0, 0)" }], { duration, easing: EMPH });
      }
    }
    function closeSilently(sec) {
      const b = sec.querySelector(".body");
      b.getAnimations().forEach((a) => a.cancel());
      b.style.height = "0px"; b.style.overflow = ""; b.innerHTML = "";
      sec.classList.remove("open");
      sec.openSpring.snap(0);
    }
    // While a section glides into place (a scripted smooth scroll) the fold is painted by hand, frame by frame,
    // and the scroll timeline takes over again once the page is still: on the iPhone a scripted scroll could leave
    // the timeline's header half folded (owner, 16 Dec 2026). `done` runs then, unless a finger moved the page.
    let glideRun = 0;
    function glideFold(ms, done) {
      const run = ++glideRun, t0 = performance.now();
      let touched = false, last = null, still = 0;
      const touch = () => { touched = true; };
      addEventListener("touchstart", touch, { passive: true }); addEventListener("wheel", touch, { passive: true });
      if (TL) { paint(cNow()); view.classList.remove("wpf-on"); }
      const step = (t) => {
        if (run !== glideRun || !view.isConnected) { removeEventListener("touchstart", touch); removeEventListener("wheel", touch); return; }
        const y = scrollY;
        if (TL) paint(cNow());
        still = y === last ? still + 1 : 0; last = y;
        if (t - t0 < ms + 60 || still < 6) { requestAnimationFrame(step); return; }
        removeEventListener("touchstart", touch); removeEventListener("wheel", touch);
        // Hand back to the scroll timeline without a blank frame: the timeline goes on first and the hand-painted
        // fold stays underneath it (an animation outranks inline styles) until the timeline has surely taken
        // hold, two frames later. Clearing first let Safari show the unfolded header for one frame while it
        // attached the timeline: a flash on every section opened (owner, 16 Dec 2026).
        if (TL) {
          view.classList.add("wpf-on");
          requestAnimationFrame(() => requestAnimationFrame(() => {
            if (run !== glideRun || !view.classList.contains("wpf-on")) return;
            for (const f of F) { if (f.ty != null) f.el.style.transform = ""; if (f.op) f.el.style.opacity = ""; }
          }));
        }
        miniTap(cNow());
        if (!touched && done) done();
      };
      requestAnimationFrame(step);
    }
    // A section's text, with the word itself picked out in gold in example sentences (lists of quotes, quotations)
    function proseIn(b, html) {
      b.innerHTML = `<div class="dprose">${html}</div>`;
      const stem = e.word.toLowerCase().slice(0, Math.max(4, e.word.length - 2)).replace(/[^a-z]/g, "");
      if (stem.length >= 3) {
        const re = new RegExp(`\\b(${stem}[a-z]*)`, "gi");
        for (const box of b.querySelectorAll("li, blockquote")) {
          const tw = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), nodes = [];
          while (tw.nextNode()) { re.lastIndex = 0; if (re.test(tw.currentNode.nodeValue)) nodes.push(tw.currentNode); }
          for (const n of nodes) { const sp = document.createElement("span"); sp.innerHTML = esc(n.nodeValue).replace(re, '<b class="hw">$1</b>'); n.replaceWith(...sp.childNodes); }
        }
      }
    }
    /* Wide (24 Dec 2026): the closed sections stand two to a row, and a section opens on a sheet of its own right under
       its row, as wide as the column, pointing at the card that opened it. So no card ever changes its place in the
       row: what comes after glides down, what was open folds away, and the card pressed stays where it is under the
       mouse (the page moves only as far as the text needs to be seen). Every part glides from where it was to where it
       is now, all on one curve: the page is laid out once, the rest is the browser's own animation. */
    function wideToggle(sec, html) {
      const was = bodyIn.querySelector(".secs > .sec2.open"), opening = sec !== was, card = sec.querySelector(".shd"), secsEl = bodyIn.querySelector(".secs");
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches, top = (el) => el.getBoundingClientRect().top;
      const parts = [head];
      const walk = (el) => { for (const c of el.children) {
        if (c.matches(".wmain, .secs, .sec2") || getComputedStyle(c).display === "contents") walk(c);
        else if (!c.matches(".body, .wdghost") && c.offsetHeight) parts.push(c);
      } };
      walk(bodyIn);
      const t0 = parts.map(top), at0 = top(card), oldCard = was && was.querySelector(".shd"), oldB = was && was.querySelector(".body"), oldH = oldB ? oldB.offsetHeight : 0;
      const sameRow = was && opening && Math.abs(top(oldCard) - at0) < 2;
      gliding.forEach((a) => a.cancel()); gliding = [];
      secsEl.querySelectorAll(".wdghost").forEach((g) => g.remove());
      let ghost = null;
      if (was) {
        if (!sameRow && !still && oldB.firstElementChild) { ghost = document.createElement("div"); ghost.className = "wdghost"; ghost.setAttribute("aria-hidden", "true"); ghost.append(...oldB.childNodes); ghost.style.setProperty("--tx", getComputedStyle(oldB).getPropertyValue("--tx")); }
        oldB.innerHTML = ""; was.classList.remove("open"); was.openSpring.to(0); oldCard.setAttribute("aria-expanded", "false");
      }
      const b = sec.querySelector(".body");
      if (opening) { sec.classList.add("open"); sec.openSpring.to(1); card.setAttribute("aria-expanded", "true"); proseIn(b, html); }
      // where the page should stand: the card pressed keeps its place, unless its text would be out of sight
      colFit?.();                           // (which column is the longer now)
      const lo = wbar.offsetHeight + 14, foot = Wide.desk ? 26 : 118, room = innerHeight - foot;
      let want = at0;
      if (opening) want = Math.min(want, Math.max(lo, room - (b.getBoundingClientRect().bottom - top(card))));
      if (want < lo) want = lo;
      for (let i = 0; i < 3 && Math.abs(top(card) - want) > 1; i++) scrollTo({ top: Math.max(0, Math.round(scrollY + top(card) - want)), behavior: "instant" });   // (again if a held column let go on the way)
      if (opening && typeof Notes !== "undefined") { if (!still) revealLines(b.firstElementChild, 60); Notes.paintSection(b.firstElementChild, sections[Number(sec.dataset.i)][0]); }   // its highlights
      if (still) return;
      const full = opening ? b.offsetHeight : 0, ms = Math.round(Math.min(540, 340 + Math.max(full, oldH) * 0.16)), o = { duration: ms, easing: EMPH };
      const t1 = parts.map(top), from = (el) => t0[parts.indexOf(el)] - t1[parts.indexOf(el)];      // (all measured before anything moves)
      if (ghost) { ghost.style.top = `${oldCard.offsetTop + oldCard.offsetHeight + parseFloat(getComputedStyle(secsEl).rowGap || 0)}px`; secsEl.appendChild(ghost); }
      parts.forEach((el, i) => {
        const t = t1[i], d = t0[i] - t;
        if (Math.abs(d) < 0.5 || (Math.max(t, t0[i]) + el.offsetHeight < -200) || Math.min(t, t0[i]) > innerHeight + 200) return;
        gliding.push(el.animate([{ translate: `0 ${d}px` }, { translate: "0 0" }], o));
      });
      if (opening) {
        const d = from(card), hid = sameRow ? Math.max(0, full - oldH) : full;
        gliding.push(b.animate([{ translate: `0 ${d}px`, clipPath: `inset(-14px -40px ${hid}px -40px)` }, { translate: "0 0", clipPath: "inset(-14px -40px -40px -40px)" }], o));
        gliding.push(b.animate([{ opacity: sameRow ? 0.3 : 0 }, { opacity: 1 }], { duration: ms * 0.6 }));
      }
      if (ghost) {                          // the sheet that was open folds away under its own card
        const d = from(oldCard);
        const a = ghost.animate([{ translate: `0 ${d}px`, clipPath: "inset(-14px -40px 0 -40px)" }, { translate: "0 0", clipPath: "inset(-14px -40px 100% -40px)" }], { ...o, fill: "forwards" });
        ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms * 0.45, fill: "forwards" });
        const g = ghost; a.onfinish = a.oncancel = () => g.remove();
        gliding.push(a);
      }
    }
    /* Wide: the two columns. On a laptop the shorter one stays in sight while the longer scrolls on beside it, so there
       is never an empty half: held under the bar when it fits the window, else held once its foot is in view. On an
       iPad held upright My notes stands under the painting when the meaning beside it is the taller of the two. */
    function wideSide() {
      const aside = bodyIn.querySelector(".waside"), cols = [bodyIn.querySelector(".wmain"), aside], intro = bodyIn.querySelector(".intro"), fig = bodyIn.querySelector(".wdpic"), slot = bodyIn.querySelector(".nslot");
      const fit = () => {
        if (!view.isConnected || left) return;
        if (Wide.desk) for (const c of cols) { const v = `${Math.round(Math.min(wbar.offsetHeight + (c === aside ? 16 : 6), innerHeight - c.offsetHeight - 24))}px`; if (c.style.getPropertyValue("--st") !== v) c.style.setProperty("--st", v); }
        else if (fig && intro && !bodyIn.querySelector(".wmain > .sayit")) { bodyIn.classList.remove("nleft"); const spare = intro.offsetHeight - fig.offsetHeight; bodyIn.classList.toggle("nleft", spare > 110); }
      };
      fit(); colFit = fit;
      const ro = typeof ResizeObserver !== "undefined" && Wide.desk ? new ResizeObserver(fit) : null;
      if (ro) cols.forEach((c) => ro.observe(c));
      addEventListener("resize", fit);
      document.fonts?.ready.then(fit);
      holdSide = () => {
        ro?.disconnect(); removeEventListener("resize", fit);
        if (!Wide.desk || !aside.isConnected) return;
        const at = cols.map((c) => c.getBoundingClientRect().top);        // (they stay exactly there as the page leaves)
        for (const c of cols) { c.style.position = "relative"; c.style.top = "0px"; }
        cols.forEach((c, i) => { c.style.top = `${at[i] - c.getBoundingClientRect().top}px`; });
      };
    }
    function toggle(sec, html) {
      const b = sec.querySelector(".body");
      if (sec.classList.contains("open")) {
        // Close: fold 300 ms (emphasized) and fade 200 ms.
        sec.classList.remove("open");
        sec.openSpring.to(0);
        const h = b.offsetHeight;
        const prose = b.firstElementChild;
        // The page takes its closed layout at once; what's below slides up into
        // place and the text is wiped away from the bottom — both on the
        // browser's animation engine, no layout work per frame.
        b.style.height = "0px"; b.style.overflow = "visible";
        slideFollowers(sec, h, 300);
        if (prose) {
          prose.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" });
          prose.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 100% 0)" }], { duration: 300, easing: EMPH, fill: "forwards" })
            .onfinish = () => { if (!sec.classList.contains("open")) { b.innerHTML = ""; b.style.overflow = ""; } };
        }
        return;
      }
      // Only one open at a time: others close at once, the view held still.
      bodyIn.querySelectorAll(".sec2.open").forEach((o) => {
        const above = o.getBoundingClientRect().top < sec.getBoundingClientRect().top;
        const h = o.querySelector(".body").offsetHeight;
        closeSilently(o);
        if (above) scrollTo(0, scrollY - h);
      });
      sec.classList.add("open");
      sec.openSpring.to(1);
      proseIn(b, html);
      const full = b.firstElementChild.offsetHeight;
      // Glide the card to 14 px under the (folded) header on the emphasized
      // curve: 300 + 0.4·travel ms, between 340 and 580. The folded header's height is taken as it is now
      // (measure() keeps it in --fh1), so the section's own header lands just under the slim bar, never under
      // it; and the page always folds all the way, so the big word is never left half faded (owner, 16 Dec
      // 2026: "it scrolls up way more so that the toggle header is not visible ... the title word header is
      // still in blurred state").
      const collapsedHead = parseFloat(head.style.getPropertyValue("--fh1")) || fullH - dist;
      const targetY = Math.max(dist, Math.round(scrollY + sec.getBoundingClientRect().top - collapsedHead - 14));
      const foldLeft = Math.max(0, dist - scrollY);
      const travel = Math.abs(targetY - scrollY) + foldLeft;
      const glide = travel < 6 ? 0 : Math.min(580, Math.max(340, 300 + travel * 0.4));
      const unfold = Math.max(glide, 320);
      view.querySelector(".wp").style.minHeight = `${targetY + innerHeight + full}px`;
      // Safari's own smooth scroll (on the compositor) rather than a scripted one; the fold follows it by
      // hand meanwhile, and the section is put right if anything stopped the glide short or carried it on.
      if (glide) { glideFold(glide, () => { const t = sec.querySelector(".shd").getBoundingClientRect().top; if (sec.classList.contains("open") && (t < collapsedHead + 4 || t > collapsedHead + 40)) { glideFold(420); scrollTo({ top: Math.max(dist, Math.round(scrollY + t - collapsedHead - 14)), behavior: "smooth" }); } }); scrollTo({ top: targetY, behavior: "smooth" }); }
      // The section takes its full height at once; what's below slides down
      // from where it was and the text is uncovered from the top as it goes.
      b.style.height = "auto"; b.style.overflow = "";
      slideFollowers(sec, -full, unfold);
      b.firstElementChild.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: unfold, easing: EMPH });
      b.firstElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: unfold * 0.6 });
      revealLines(b.firstElementChild, Math.round(glide * 0.7));
      if (typeof Notes !== "undefined") Notes.paintSection(b.firstElementChild, sections[Number(sec.dataset.i)][0]);   // its highlights
    }

    // "Surprise me" (the painted pages' warm button with a die, 13 Dec 2026): shows after the text
    // (1.3 s, 500 ms fade); a tap rolls the die, ripples a ring out of the button and bounces it, then
    // opens a random word 430 ms later.
    const foot = bodyIn.querySelector(".dfoot");
    if (animate) foot.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 1300, fill: "backwards" });
    const pill = foot.querySelector(".pill"), ring = foot.querySelector(".sring"), bnc = foot.querySelector(".bnc");
    let busy = false;
    pill.addEventListener("click", () => {
      if (busy) return;
      busy = true;
      if (navigator.vibrate) navigator.vibrate(8);
      const ic = pill.querySelector(".ico");
      tween({ duration: 620, easing: ease.emphasized, update: (k) => { ic.style.transform = `rotate(${(360 * k).toFixed(1)}deg)`; } });
      const w = pill.offsetWidth, h = pill.offsetHeight;
      tween({ duration: 560, easing: ease.linearOutSlowIn, update: (k) => {
        const grow = 18 * k;
        ring.style.opacity = k > 0.001 && k < 0.999 ? 1 - k : 0;
        ring.style.transform = `scale(${1 + 2 * grow / w}, ${1 + 2 * grow / h})`;
      } });
      new Spring(0.9, { damping: 0.38, stiffness: 420, onUpdate: (v) => { bnc.style.transform = `scale(${v.toFixed(4)})`; } }).to(1);
      setTimeout(() => go("#/random"), 430);
    });
  }

  return { render, speak, prefetch, speech, SPEAKER, sayItHtml, loadingBody, runLoading };
})();
