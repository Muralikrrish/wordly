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
  // Nothing above or on the picture or sky: no back arrow (Home takes you back), no top row, no
  // raised button. Home's glass bar, snapped to the bottom edge, flat and labelled:
  // Home · Game · Font · Save · Share. Save keeps the word (Saved, filled); tapping Saved unsaves.
  // A word kept only in a named list opens the lists sheet instead. While reading down, the bar
  // tucks away out of sight (no reading line any more: user, 12 Dec 2026); it comes back when
  // scrolling up a little or at the end. Returns nothing (there is no top row).
  function wordBar(view, e, seed, headPron) {
    view.classList.add("wbar");
    const SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M7 11H5v10h14V11h-2"/></svg>';
    const BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 3.5h11v17L12 16.5l-5.5 4z"/></svg>';
    const box = document.createElement("div"); box.innerHTML = Painted.dock("");
    const nav = box.firstElementChild; nav.classList.add("snap", "wdock");
    nav.querySelector("a.srch").outerHTML = `<a href="#/settings/font" class="font" aria-label="Font" data-press><span class="aa"><span class="A">A</span><span class="a">a</span></span><b>Font</b></a>`;
    // No Sky (the daily review) on a word page, unless the word was opened from it: then Sky stays in its
    // usual place and takes you straight back to your review (user, 12 Dec 2026).
    const star = nav.querySelector("a.star");
    if (star && history.state && /^\/?review\b/.test(history.state.from || "")) star.addEventListener("click", (ev) => { ev.preventDefault(); history.back(); });
    else star?.remove();
    nav.querySelector("a.saved").outerHTML = `<a class="keep" role="button" aria-label="Save" data-press>${BOOK}<b>Save</b></a>`;
    nav.insertAdjacentHTML("beforeend", `<a class="share" role="button" aria-label="Share" data-press>${SHARE}<b>Share</b></a>`);
    nav.querySelectorAll("a i").forEach((x) => x.remove());   // no counters on a word page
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
    view.appendChild(nav);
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
      const t = document.querySelector(".tray2, .wdock a.keep");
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
    const rgb = cols.map((k) => Settings.isDark() ? BRIGHT[k] : PALETTE[k][0]);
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
  // The slim bar's little circle shows the page's own top: the painting, or for a word without one,
  // its landscape around the sun and the mountains (user, 12 Dec 2026: it was a plain colour).
  function miniScene(P) {
    const top = Math.max(60, Math.min(150, Math.round(P.sy - 50))), size = 345 - top;
    const x = Math.round(Math.max(0, Math.min(384 - size, P.sx - size / 2)));
    return `<svg viewBox="${x} ${top} ${size} ${size}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${Sky.head(P)}</svg>`;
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
    const seen = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { seen.disconnect(); joinPieces(box); } }, { rootMargin: "0px 0px -18% 0px" });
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
    const hink = pic ? ink : P.hInk, onWhite = hink.toUpperCase() === "#FFFFFF";
    const muted = lt ? Sky.mixc(ink, P.g[1], 0.3) : Sky.mixc("#FFFFFF", P.g[1], 0.26);
    const surf = lt ? "#FFFFFF" : Sky.mixc(P.g[1], "#FFFFFF", 0.08);
    const V = {
      "--pg0": P.g[0], "--pg1": P.g[1], "--pg2": P.g[2], "--psky0": P.sky[0], "--psky2": P.sky[2],
      "--phink": hink, "--phpill": onWhite ? "rgba(255,255,255,.18)" : pic ? a(ink, 0.08) : "rgba(255,255,255,.7)",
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
    await Promise.race([Promise.all([defP, exP, picP]), new Promise((r) => setTimeout(r, 1500))]);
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
    view.style.setProperty("--pc", pic ? pic[2] : "#A8446C");
    // room under the word for the mountains: the say-it pill sits just above the left peak, which grows with the
    // phone's width (111 of the scene's 384 above its foot; user, 12 Dec 2026: the mountain pierced the pronunciation)
    const TAIL = pic ? 16 : Math.round(Math.min(innerWidth, 640) * 0.2891 - 1);
    const BAR = typeof Painted !== "undefined" && Painted.dock;   // word page Design C2 (user's pick, 12 Dec 2026)
    // How to say it sits in the header when the word's file has arrived in time.
    const headPron = defNow && defNow[2] ? defNow[2] : null;
    if (headPron) pronOf.set(e.word.toLowerCase(), headPron);
    const pronH = headPron ? 59 : 0;                   // the pill sits as far under the word as on Home (28 px from the letters' foot)
    // The part of speech stays beside the say-it pill in italics, as on the user's approved page (12 Dec 2026);
    // the label row only carries "WORD OF THE DAY".
    const labelH = wotd ? 30 : 10;
    const label = wotd ? "WORD OF THE DAY" : "";
    view.innerHTML = `<div class="wp">
      <header class="wp-head sheen${headPron ? " hasp" : ""}${pic ? " haspic" : ""}" style="background:${gradient(seed)}">${pic
        ? `<div class="fold f-pic"><div class="pwpic"><img src="data/pics/${pic[0]}.webp" alt=""><svg viewBox="0 0 384 34" preserveAspectRatio="none" aria-hidden="true"><path d="M0 10 C70 32 140 2 200 18 S330 34 384 6 V34 H0Z" style="fill:var(--pg0)"/></svg></div><div class="pwcap"><span>${pic[1]}</span></div></div>`
        : `<div class="pw-hsky" aria-hidden="true"><svg viewBox="0 -400 384 745" preserveAspectRatio="xMidYMax slice">${Sky.head(P)}</svg></div>`}<div class="in">
        <div class="fold f-label" style="height:${labelH}px"><div class="label"><span>${esc(label)}</span></div></div>
        <div class="f-word"><span class="word" role="button" aria-label="Hear the word">${esc(e.word)}</span></div>
        <div class="fold f-pos" style="height:30px"><div class="pos">${pos(e.type)}</div></div>
        ${headPron ? `<div class="fold f-pron" style="height:${pronH}px"><div class="hpron"><span class="sayit onclr" role="button" aria-label="Hear the word">${SPEAKER}<span class="sp">${sayItHtml(headPron)}</span></span><span class="hpos">${pos(e.type)}</span><button class="hinfo" aria-label="How to say it"><svg viewBox="0 0 20 20" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="8.6"/><path d="M10 9v5.4" stroke-width="1.8" stroke-linecap="round"/><circle cx="10" cy="6.2" r="1.1" fill="currentColor" stroke="none"/></svg></button></div></div>` : ""}
        <div class="tail"></div></div>
        <div class="pw-mini"${BAR ? "" : ' aria-hidden="true"'}><span class="th"${pic ? ` style="background-image:url(data/pics/${pic[0]}.webp)"` : ""}>${pic ? "" : miniScene(P)}</span><div class="mw"><b>${esc(e.word)}</b><span>${headPron ? `<span class="sp">${sayItHtml(headPron)}</span> · ` : ""}${pos(e.type)}</span></div><span class="msp">${SPEAKER}</span></div></header>
      <div class="wp-body"><div class="top-space"></div><div class="body-in">${defNow ? "" : loadingBody(e)}</div></div></div>`;
    const head = view.querySelector(".wp-head");
    const body = view.querySelector(".wp-body");
    const wordEl = view.querySelector(".word");
    const fLabel = view.querySelector(".f-label"), fPos = view.querySelector(".f-pos"), tail = view.querySelector(".tail");
    const fPron = view.querySelector(".f-pron");
    const ROW = 0, wtop = BAR ? wordBar(view, e, seed, headPron) : null;    // no row above the picture (calm bar, 12 Dec 2026)
    wordEl.innerHTML = [...e.word].map((ch) => (ch === " " ? " " : `<span class="lt">${esc(ch)}</span>`)).join("");
    if (fPron) {
      const hs = fPron.querySelector(".sayit");
      hs.addEventListener("click", () => { speak(e.word); if (navigator.vibrate) navigator.vibrate(8); });
      // While the word is said (12 Dec 2026): the title's letters light up one after another in
      // step with the clip, the syllables in the pill pop in turn (the stressed one most), and a
      // ring ripples out from the speaker.
      const sylls = [...hs.querySelectorAll(".sp > b, .sp > span")];
      const letters = [...wordEl.querySelectorAll(".lt")];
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
        letters.forEach((x, i) => { x.style.setProperty("--wd", (i / Math.max(1, letters.length)) * D * 0.9 + "ms"); x.style.setProperty("--wl", Math.max(340, D * 0.5) + "ms"); });
        for (const el of [wordEl, hs]) { el.classList.remove("sing"); void el.offsetWidth; el.classList.add("sing"); }
      };
      const talk = () => { hs.classList.toggle("talk", speech.preparing || speech.speaking); sing(); };
      speech.listeners.add(talk);
      const prevClean = () => speech.listeners.delete(talk);
      view.addEventListener("wp-clean", prevClean, { once: true });
      fPron.querySelector(".hinfo").addEventListener("click", () => Menu.sayItSheet(e.word, headPron));
    }
    // A long word shrinks to fit one line (54 -> 30 px); a long say-it row tightens step by step.
    for (let fs = 54; fs > 30 && wordEl.scrollWidth > wordEl.clientWidth + 1; fs -= 2) wordEl.style.fontSize = fs + "px";
    const hp = view.querySelector(".wp-head .hpron");
    for (const k of ["t1", "t2", "t3"]) { if (!hp || hp.scrollWidth <= hp.clientWidth + 1) break; hp.classList.add(k); }
    const fullH = head.offsetHeight;
    body.style.paddingTop = fullH + "px";
    view.style.setProperty("--hh", fullH + "px");      // where the page's colours begin

    // Header entrance: spring(0.5, 150) — fades in while growing from 0.955.
    if (animate) {
      head.style.opacity = "0";
      new Spring(0, { damping: 0.5, stiffness: 150, onUpdate: (v) => {
        head.style.opacity = Math.min(1, Math.max(0, v));
        head.style.transform = `scale(${(0.955 + 0.045 * Math.min(1.3, Math.max(0, v))).toFixed(4)})`;
      } }).to(1).then(() => { head.style.transform = ""; });
    }

    // The fold: label + part-of-speech rows close, the word scales to 72%,
    // the bottom gap goes 18 → 8 — all exactly at the finger's pace.
    const fPic = view.querySelector(".f-pic"), picTop = fPic ? parseFloat(getComputedStyle(fPic).paddingTop) || 0 : 0;
    const picH = fPic ? fPic.offsetHeight - picTop : 0, picKids = fPic ? [...fPic.children].slice(1) : [];
    let dist = picH + labelH + 30 + pronH + 10 + (TAIL - 8);   // re-measured in measure(): the header's real fold
    const fWord = view.querySelector(".f-word"), mini = view.querySelector(".pw-mini"), inEl = head.querySelector(".in");
    mini.addEventListener("click", () => { speak(e.word); if (navigator.vibrate) navigator.vibrate(8); });
    let pop = 1, stripK = 0;
    // The big word glides into the slim bar (user, 12 Dec 2026): it shrinks to the bar's size and
    // moves to the bar word's place beside the round picture, so it never swaps for a second copy.
    // mv: where it ends (dx, dy) and how small (s), measured once with the header folded.
    let mv = { dx: 0, dy: 0, s: 0.72 };
    const shadowed = getComputedStyle(wordEl).textShadow !== "none";
    const fold = (force) => {
      const c = force != null ? force : Math.min(1, Math.max(0, scrollY / dist));
      fLabel.style.height = `${labelH * (1 - c)}px`;
      fPos.style.height = `${30 * (1 - c)}px`;
      if (fPron) { fPron.style.height = `${pronH * (1 - c)}px`; const k = fPron.firstElementChild; k.style.opacity = Math.max(0, 1 - 1.6 * c); }
      for (const f of [fLabel, fPos]) { const k = f.firstElementChild; k.style.opacity = 1 - c; k.style.transform = `translateY(${(-8 * c).toFixed(2)}px)`; }
      tail.style.height = `${TAIL - (TAIL - 8) * c}px`;  // painted sky: room under the word for the mountains, folding away
      if (fPic && BAR) { fPic.style.paddingTop = `${picTop - ROW * c}px`; fPic.style.height = `${picTop - ROW * c + picH * (1 - c)}px`; }
      else if (fPic) { fPic.style.height = `${picTop + picH * (1 - c)}px`; for (const k of picKids) k.style.transform = `translateY(${(-0.3 * picH * c).toFixed(1)}px)`; }
      wordEl.style.transform = `translate(${(mv.dx * c).toFixed(2)}px, ${(mv.dy * c).toFixed(2)}px) scale(${((1 - (1 - mv.s) * c) * pop).toFixed(4)})`;
      wordEl.style.color = c > 0 ? `color-mix(in srgb, var(--ink) ${Math.round(Math.min(1, Math.max(0, (c - 0.45) / 0.5)) * 100)}%, var(--phink))` : "";
      if (shadowed) wordEl.style.textShadow = c > 0.45 ? "none" : "";
      fWord.style.height = `${62 - 18 * c}px`;
      if (!fPic) inEl.style.paddingTop = `calc(var(--top) + ${(22 - 8 * c + (BAR ? ROW * (1 - c) : 0)).toFixed(2)}px)`;
      if (wtop) { const o = 1 - Math.min(1, Math.max(0, (c - 0.55) / 0.4) * 2); wtop.style.opacity = o.toFixed(3); wtop.style.pointerEvents = o > 0.5 ? "" : "none"; }
      mini.style.opacity = Math.min(1, Math.max(0, (c - 0.55) / 0.4)).toFixed(3);
      if (picEdge) {
        const k = Math.round(Math.min(1, Math.max(0, (c - 0.55) / 0.4)) * 20) / 20;
        if (k !== stripK) {
          stripK = k; view.dataset.top = k ? Sky.mixc(picEdge, P.g[0], k) : picEdge;
          if (view.isConnected) document.documentElement.style.setProperty("--strip", view.dataset.top);
        }
      }
      mini.style.pointerEvents = c > 0.9 ? "auto" : "none";
    };
    let foldQueued = false;            // one fold per frame, however many scroll events
    let trayMark = scrollY, trayShown = true;
    const trayEdge = () => {
      const y = scrollY, end = document.documentElement.scrollHeight - innerHeight - 24;
      let show = trayShown;
      if (y < 48 || y >= end) { show = true; trayMark = y; }
      else if (y - trayMark > 28) { show = false; trayMark = y; }
      else if (trayMark - y > 28) { show = true; trayMark = y; }
      else if ((!trayShown && y > trayMark) || (trayShown && y < trayMark)) trayMark = y;
      if (show !== trayShown) { trayShown = show; view.querySelector(".tray2")?.classList.toggle("away", !show); view.querySelector(".wdock")?.classList.toggle("rl", !show); }
    };
    const onScroll = () => { if (!foldQueued) { foldQueued = true; requestAnimationFrame(() => { foldQueued = false; fold(); trayEdge(); }); } };
    addEventListener("scroll", onScroll, { passive: true });
    // Room to scroll (user, 12 Dec 2026): a definition that already fits on the screen doesn't
    // scroll at all (the page's spare bottom space is dropped, so the header never half-folds),
    // and one that needs scrolling always has room for the header to fold all the way.
    const fitRoom = () => {
      const bin = view.querySelector(".body-in");
      if (!view.isConnected || !bin) return;
      const end = bin.getBoundingClientRect().bottom - body.getBoundingClientRect().top + (parseFloat(getComputedStyle(body).paddingBottom) || 0);
      const short = end <= innerHeight + 1;
      document.documentElement.classList.toggle("pw-short", short);
      const want = short ? "" : `calc(100vh + ${Math.ceil(dist)}px)`;
      if (body.style.minHeight !== want) body.style.minHeight = want;
    };
    const roomWatch = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => fitRoom()) : null;
    roomWatch?.observe(view.querySelector(".body-in"));
    const measure = () => {
      const mb = mini.querySelector(".mw b"), rg = document.createRange();
      rg.selectNodeContents(wordEl);
      // The fold distance is exactly how much the header shrinks, so the text under it moves at the
      // finger's pace and its first line stays just below the header (it used to slide ~20px under).
      fold(0); const h0 = head.offsetHeight;
      mv = { dx: 0, dy: 0, s: 1 }; fold(1);
      const h1 = head.offsetHeight;
      if (h0 - h1 > 20) dist = h0 - h1;
      wordEl.style.transform = "none";
      const w0 = rg.getBoundingClientRect().width, fs = parseFloat(getComputedStyle(wordEl).fontSize) || 54;
      const s = Math.min(23 / fs, (mb.parentElement.clientWidth || 240) / Math.max(1, w0));
      wordEl.style.transform = `scale(${s})`;
      const a = rg.getBoundingClientRect(), r2 = document.createRange(); r2.selectNodeContents(mb); const b = r2.getBoundingClientRect();
      mv = { dx: b.left - a.left, dy: (b.top + b.height / 2) - (a.top + a.height / 2), s };
      fold();
      fitRoom();
    };
    measure();
    document.fonts?.ready.then(() => { if (view.isConnected) measure(); });

    // Tap the word to hear it: a tick, and a springy pop from 0.9.
    wordEl.addEventListener("click", () => {
      speak(e.word);
      if (navigator.vibrate) navigator.vibrate(8);
      new Spring(0.9, { damping: 0.4, stiffness: 420, onUpdate: (v) => { pop = v; fold(); } }).to(1);
    });

    const t = BAR ? null : tray(e, () => history.back(), seed);
    if (t) view.appendChild(t);
    view.cleanup = () => { removeEventListener("scroll", onScroll); roomWatch?.disconnect(); document.documentElement.classList.remove("pw-short"); if (t) t.cleanup(); document.querySelector(".savednote")?.remove(); document.documentElement.classList.remove("pw-word"); document.documentElement.style.removeProperty("--pwg2"); view.dispatchEvent(new Event("wp-clean")); };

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
    bodyIn.innerHTML = `${pron && !headPron ? `<div class="sayit" role="button" aria-label="Hear the word">${SPEAKER}<span class="sp">${sayItHtml(pron)}</span></div>` : ""}${intro ? `<div class="dprose intro">${intro}</div><div style="height:${(Settings.paraGap() + 18).toFixed(1)}px"></div>` : ""}
      ${hasAfter ? `<div class="after">${story ? storyCard(story) : ""}${mixCard(mixes, id)}${inside ? insideCard(inside, e, seed, !animate) : familyCards(fams, id)}</div><div style="height:22px"></div>` : ""}
      <div class="secs">${sections.map(([h], i) => `<div class="sec2" data-i="${i}"><div class="shd" data-press="0.975"><span class="sico">${icon(sectionIcon(h))}</span>
        <span class="title">${esc(h)}</span><span class="chev">${CHEV}</span></div><div class="body"></div></div>`).join("")}</div>
      <div class="dfoot"><div class="orn"><i></i><b></b><i></i></div><br>
        <span class="holder"><span class="sring"></span><span class="bnc" style="display:inline-block"><span class="pill" data-press="0.95">${icon("ic_shuffle")}Surprise me</span></span></span></div>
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
      if (after) riseAt(after, last);
      bodyIn.querySelectorAll(".sec2").forEach((s, i) => riseAt(s, last + (i + 1) * LINE.stagger));
    }

    // Sections: tap to open (gliding up under the header) or close.
    bodyIn.querySelectorAll(".sec2").forEach((sec) => {
      const card = sec.querySelector(".shd");
      const openS = new Spring(0, { damping: 0.72, stiffness: 260, onUpdate: (v) => sec.style.setProperty("--open", v.toFixed(4)) });
      sec.openSpring = openS;
      card.addEventListener("click", () => toggle(sec, sections[Number(sec.dataset.i)][1]));
    });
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
      b.innerHTML = `<div class="dprose">${html}</div>`;
      // The word itself, picked out in gold in example sentences (lists of quotes, quotations)
      const stem = e.word.toLowerCase().slice(0, Math.max(4, e.word.length - 2)).replace(/[^a-z]/g, "");
      if (stem.length >= 3) {
        const re = new RegExp(`\\b(${stem}[a-z]*)`, "gi");
        for (const box of b.querySelectorAll("li, blockquote")) {
          const tw = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), nodes = [];
          while (tw.nextNode()) { re.lastIndex = 0; if (re.test(tw.currentNode.nodeValue)) nodes.push(tw.currentNode); }
          for (const n of nodes) { const sp = document.createElement("span"); sp.innerHTML = esc(n.nodeValue).replace(re, '<b class="hw">$1</b>'); n.replaceWith(...sp.childNodes); }
        }
      }
      const full = b.firstElementChild.offsetHeight;
      // Glide the card to 14 px under the (folded) header on the emphasized
      // curve: 300 + 0.4·travel ms, between 340 and 580.
      const collapsedHead = fullH - dist;
      const targetY = scrollY + sec.getBoundingClientRect().top - collapsedHead - 14;
      const foldLeft = Math.max(0, dist - scrollY);
      const travel = Math.abs(targetY - scrollY) + foldLeft;
      const glide = travel < 6 ? 0 : Math.min(580, Math.max(340, 300 + travel * 0.4));
      const unfold = Math.max(glide, 320);
      document.querySelector(".wp").style.minHeight = `${targetY + innerHeight + full}px`;
      // Safari's own smooth scroll (on the compositor) rather than a scripted one.
      if (glide) scrollTo({ top: targetY, behavior: "smooth" });
      // The section takes its full height at once; what's below slides down
      // from where it was and the text is uncovered from the top as it goes.
      b.style.height = "auto"; b.style.overflow = "";
      slideFollowers(sec, -full, unfold);
      b.firstElementChild.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: unfold, easing: EMPH });
      b.firstElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: unfold * 0.6 });
      revealLines(b.firstElementChild, Math.round(glide * 0.7));
    }

    // "Surprise me": shows after the text (1.3 s, 500 ms fade); a tap spins the
    // shuffle mark, ripples a ring out of the pill and bounces it, then opens a
    // random word 430 ms later.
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
        pill.style.background = `rgba(${acc},${0.13 + 0.12 * (1 - k)})`;
      }, done: () => { pill.style.background = ""; } });
      new Spring(0.9, { damping: 0.38, stiffness: 420, onUpdate: (v) => { bnc.style.transform = `scale(${v.toFixed(4)})`; } }).to(1);
      setTimeout(() => go("#/random"), 430);
    });
  }

  return { render, speak, prefetch, speech, SPEAKER, sayItHtml };
})();
