/* Wordly web — Settings, recreated from the app (ui/SettingsScreen.kt,
   FontSettingsScreen.kt, LayoutSettingsScreen.kt, SpacingScale.kt,
   FontChoice.kt, Theme.kt, Palette.kt). The reader's typeface, text size and
   spacing, margins, light/dark and the five colour themes, kept on this
   device and applied to every page through CSS variables. */
"use strict";

const Settings = (() => {
  // ---- the reading typefaces (FontChoice): name, file, serif, Normal size /
  // line / paragraph, a real italic, and the face's natural line height
  // ((hhea ascent − descent) / units per em, read from the font files). ----
  const FONTS = [
    // Literata's own italic as an everyday face, and the default since 18 Dec 2026 (owner: "I like the
    // font in the questions in A little riddle", which is Literata Italic at 18 px).
    ["LITERATA_ITALIC", "Literata Italic", "literata_it", true, 18, 1.00, 0.4, true, 1.485],
    ["LITERATA", "Literata", "literata", true, 17.5, 1.00, 0.4, true, 1.485],
    ["MERRIWEATHER", "Merriweather", "merriweather", true, 16.5, 1.25, 0.4, true, 1.257],
    ["OUTFIT", "Outfit", "outfit", false, 19, 1.15, 0.5, false, 1.26],
    ["FRAUNCES", "Fraunces", "fraunces", true, 17, 1.15, 0.5, true, 1.233],
    ["LORA", "Lora", "lora", true, 18, 1.125, 0.5, true, 1.28],
    ["PLAYFAIR", "Playfair Display", "playfair", true, 18.5, 1.125, 0.5, true, 1.333],
    ["INTER", "Inter", "inter", false, 16.5, 1.25, 0.5, true, 1.21],
    ["DM_SANS", "DM Sans", "dm_sans", false, 17.5, 1.10, 0.5, true, 1.302],
    ["POPPINS", "Poppins", "poppins", false, 16.5, 1.10, 0.5, true, 1.4],
    ["MANROPE", "Manrope", "manrope", false, 17, 1.15, 0.5, false, 1.366],
    ["ALEGREYA", "Alegreya", "alegreya", true, 19, 1.05, 0.5, true, 1.361],
    ["PLUS_JAKARTA", "Plus Jakarta Sans", "jakarta", false, 16.5, 1.20, 0.5, true, 1.26],
    ["HANKEN", "Hanken Grotesk", "hanken", false, 19, 1.10, 0.5, true, 1.303],
  ].map(([id, name, file, serif, size, line, para, italic, lh]) => ({ id, name, file, serif, size, line, para, italic, lh,
    family: `'RF-${file}', ${serif ? "Georgia, serif" : "system-ui, sans-serif"}`,
    sizeSteps: [size - 2, size - 1, size, size + 1, size + 2],
    lineSteps: [line - 0.1, line - 0.05, line, line + 0.05, line + 0.1],
    paraSteps: [para - 0.2, para - 0.1, para, para + 0.1, para + 0.2] }));
  const fontOf = (id) => FONTS.find((f) => f.id === id) || FONTS[0];
  const STEP_NAMES = ["Extra small", "Small", "Normal", "Large", "Extra large"];
  const WORD = [0, 0.5, 1.0, 1.5, 2.0], LETTER = [0, 0.01, 0.02, 0.03, 0.04], MARGIN = [12, 16, 20, 24, 28];
  const nearestIndex = (v, steps) => steps.reduce((b, s, i) => (Math.abs(s - v) < Math.abs(steps[b] - v) ? i : b), 0);

  // Each face's four weights, loaded only when first used.
  (() => {
    // Literata Italic: the italic file is its everyday face, and emphasis turns upright, as in any
    // italic book. There is no bold italic file, so bold words are the italic drawn heavier.
    const faces = (f) => f.file === "literata_it" ? [["literata_italic", 400, "normal"], ["literata_regular", 400, "italic"]]
      : [["regular", 400, "normal"], ...(f.italic ? [["italic", 400, "italic"]] : []), ["semibold", 600, "normal"], ["bold", 700, "normal"]]
        .map(([w, weight, style]) => [`${f.file}_${w}`, weight, style]);
    const css = FONTS.map((f) => faces(f)
      .map(([file, weight, style]) => `@font-face{font-family:"RF-${f.file}";src:url(fonts/${file}.ttf);font-weight:${weight};font-style:${style};font-display:block}`).join("")).join("");
    // Tamil letters in every face are Mukta Malar (owner's pick, 20 Dec 2026). Each family gets a twin face that
    // covers only the Tamil block, so a Tamil word inside any font (a note in Lora, a heading in Outfit) is drawn
    // in Mukta Malar, and the file loads only when Tamil is on the page. "Wordly Tamil" is the same font by name,
    // for stacks that end in Georgia or system-ui. Mukta has no italic: italic Tamil stays upright, as in print.
    // A twin must match a real face's weight and style EXACTLY: a Tamil-only face at a new weight or style would
    // win the font match there and push the English letters out to the next font in the stack.
    const TA = "U+0B80-0BFF,U+200C-200D,U+25CC";
    // A touch smaller and a touch heavier than the English beside it (owner, 20 Dec 2026): everyday text takes Mukta's
    // Medium, and every Tamil letter is drawn at 90% (94%, then 92%, until the owner asked for a tiny bit smaller, 20 and 24 Dec 2026).
    const taFile = (w) => (w >= 700 ? "bold" : w >= 500 ? "semibold" : "medium");
    const ta = (family, weight, style) => `@font-face{font-family:"${family}";src:url(fonts/mukta_malar_${taFile(weight)}_2.woff) format("woff");font-weight:${weight};font-style:${style};unicode-range:${TA};size-adjust:90%;font-display:swap}`;
    const taCss = FONTS.map((f) => faces(f).map(([, weight, style]) => ta(`RF-${f.file}`, weight, style)).join("")).join("")
      // the fixed faces in style.css, as declared there
      + [["Outfit", 400, "normal"], ["Outfit", 600, "normal"], ["Outfit", 700, "normal"],
        ["Inter", 400, "normal"], ["Inter", 500, "normal"], ["Inter", 600, "normal"], ["Inter", 400, "italic"],
        ["Literata", 400, "normal"], ["Literata", 400, "italic"], ["Literata", 600, "normal"], ["Literata", 700, "normal"],
        ...[400, 500, 600, 700].map((w) => ["Wordly Tamil", w, "normal"])].map(([fam, w, s]) => ta(fam, w, s)).join("");
    // "Wordly Slant": the face of every English word in a note (owner, 23 Dec 2026: "always use that slanting font …
    // for all english words in the notes, including example sentences"). It is Literata Italic for everyday words AND
    // for italics, so *starred* words lean too (in the reading face emphasis turns upright). Tamil in it is Mukta
    // Malar as everywhere; it has no Tamil italic on purpose, so italic Tamil falls to "Wordly Tamil" and leans.
    const slant = ["normal", "italic"].map((s) => `@font-face{font-family:"Wordly Slant";src:url(fonts/literata_italic.ttf);font-weight:400;font-style:${s};font-display:block}`).join("") + ta("Wordly Slant", 400, "normal");
    const st = document.createElement("style"); st.textContent = css + taCss + slant; document.head.appendChild(st);
  })();

  // ---- the app's own colours for the few parts that aren't painted (sheets have Settings.skin) ----
  // The five colour themes and the Dark theme are gone (13 Dec 2026, "Dark theme - C, let the sky
  // decide"): the sky decides light or dark, and these are the old default Ocean's colours.
  const BASE = { accentLight: "#23617F", accentDark: "#93C2D8", bgLight: "#F3F0E8", bgDark: "#13171B", varLight: "#E6E3DA", varDark: "#222A30", contLight: "#ECE8DF", contDark: "#1B2227" };
  // The card gradients: the jewel tones on dark, re-toned for the cream paper.
  const DARK_PALETTE = [["#24706D", "#1D605E", "#144643"], ["#315CA5", "#254988", "#1B3667"], ["#5546A5", "#423689", "#302767"], ["#844189", "#6B3271", "#4E2453"], ["#A13B59", "#872F49", "#652337"], ["#A64830", "#8D3A29", "#6A2B1E"], ["#975C14", "#824F11", "#623B0D"], ["#816513", "#705711", "#54410C"], ["#3D6E2C", "#325E24", "#25461B"], ["#257252", "#1D5C43", "#144531"]];
  const LIGHT_PALETTE = [["#2B837F", "#22706E", "#18524F"], ["#3A6BC0", "#2C559F", "#203F78"], ["#6352C0", "#4D3FA0", "#382E78"], ["#9A4CA0", "#7D3B84", "#5B2A61"], ["#BC4568", "#9E3756", "#762941"], ["#C25438", "#A44430", "#7C3324"], ["#B06C18", "#985D14", "#724510"], ["#977617", "#836614", "#624C0F"], ["#488134", "#3B6E2B", "#2C5220"], ["#2C8560", "#226C4E", "#18513A"]];
  const WM_DARK = ["#6CC0B7", "#5CC3D0", "#72B5E0", "#7FA3EA", "#8E95E6", "#A99BEA", "#A08CDC", "#C28ACF", "#D986BF", "#E596AE", "#E19A8A", "#EBB08F", "#DDAA73", "#D7BE6E", "#B9C877", "#86C9A0", "#5FC0A0"];
  const WM_LIGHT = ["#2E8A82", "#2B8A9C", "#2F7FB0", "#3A6FC0", "#5559B8", "#6A5CC0", "#7654B0", "#8E4F9E", "#A04A8C", "#B0587E", "#B8594A", "#B8683F", "#B07633", "#9C8126", "#6E8A2E", "#3C8F62", "#2A8B72"];
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",");

  // ---- the saved settings ------------------------------------------------------
  const KEY = "settings";
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  let s = Object.assign({ font: "LITERATA_ITALIC", perFont: {}, word: 0, letter: 0, margin: 16 }, read());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ } };
  // Literata Italic became the default (18 Dec 2026). Readers still on the old default Literata, who
  // never picked a typeface themselves (s.fontPick marks a pick), move to it, keeping their size and
  // spacing steps (Large stays Large).
  if (!s.fontPick && s.font === "LITERATA") {
    const old = s.perFont.LITERATA || {}, from = fontOf("LITERATA"), to = fontOf("LITERATA_ITALIC"), keep = {};
    for (const k of ["size", "line", "para"]) if (old[k] != null) keep[k] = to[k + "Steps"][nearestIndex(old[k], from[k + "Steps"])];
    s.font = "LITERATA_ITALIC";
    if (!s.perFont.LITERATA_ITALIC) s.perFont.LITERATA_ITALIC = keep;
    save();
  }
  // "Night sky when my iPhone is dark" (s.night) is OFF unless the person turned it on themselves (owner, 16 Dec
  // 2026): s.nightPick marks a choice made with the switch (or the old Theme set to Dark on purpose); without one,
  // the switch is off, whatever an earlier version filled in for them (it used to start on).
  {
    let dirty = false;
    if ("mode" in s || "theme" in s) {
      if (s.mode === "DARK" && !s.nightPick) { s.night = true; s.nightPick = true; }
      delete s.mode; delete s.theme; dirty = true;
    }
    if ((!s.nightPick && s.night !== false) || typeof s.night !== "boolean") { s.night = !!s.nightPick && s.night === true; dirty = true; }
    if (dirty) save();
  }
  const font = () => fontOf(s.font);
  const perFont = (k) => { const f = font(), v = (s.perFont[f.id] || {})[k]; const steps = f[k + "Steps"]; return v == null ? f[k] : steps[nearestIndex(v, steps)]; };
  const reading = () => ({ font: font(), size: perFont("size"), line: perFont("line"), para: perFont("para"), word: s.word, letter: s.letter, margin: s.margin });
  const media = matchMedia("(prefers-color-scheme: dark)");
  // The night sky right now because the iPhone is in Dark Mode (and the switch is on)?
  const nightNow = () => s.night && media.matches;
  // Light or dark is the sky's to decide: dark at sunset and night (or with the night sky held), light
  // by day. Asked often (a list asks for every card), so worked out at most once a second.
  let dk = { at: 0, v: false };
  const isDark = () => {
    const n = Date.now();
    if (n - dk.at > 1000) dk = { at: n, v: typeof Sky !== "undefined" ? Sky.full().dark : media.matches };
    return dk.v;
  };

  function apply() {
    dk.at = 0;
    const dark = isDark(), r = reading(), root = document.documentElement.style;
    const c = dark
      ? { bg: BASE.bgDark, surface: BASE.contDark, container: BASE.varDark, ink: "#ECE8DF", muted: "#B3ADA2", accent: BASE.accentDark, onAccent: BASE.bgDark, outline: "#57534B",
        right: "#74C99E", wrong: "#EB8F86", err: "#F2B8B5", onErr: "#601410" }
      : { bg: BASE.bgLight, surface: BASE.contLight, container: BASE.varLight, ink: "#1C1B18", muted: "#57534B", accent: BASE.accentLight, onAccent: "#FFFFFF", outline: "#C9C3B6",
        right: "#2E8659", wrong: "#B4473F", err: "#B3261E", onErr: "#FFFFFF" };
    const vars = {
      "--bg": c.bg, "--surface": c.surface, "--container": c.container, "--ink": c.ink, "--muted": c.muted, "--accent": c.accent, "--on-accent": c.onAccent,
      "--outline": c.outline, "--right": c.right, "--wrong": c.wrong, "--err": c.err, "--on-err": c.onErr,
      "--ink-rgb": rgb(c.ink), "--accent-rgb": rgb(c.accent), "--muted-rgb": rgb(c.muted), "--bg-rgb": rgb(c.bg), "--right-rgb": rgb(c.right), "--wrong-rgb": rgb(c.wrong),
      // The tray's glass: smoky with white icons on dark, warm milk with dark icons on cream.
      "--glass": dark ? "rgba(35,38,47,.26)" : "rgba(255,252,246,.44)", "--glass-edge": dark ? "rgba(255,255,255,.16)" : "rgba(28,27,24,.08)",
      "--glass-rim": dark ? "rgba(255,255,255,.30)" : "rgba(255,255,255,.95)",
      "--glass-shadow": dark ? ".45" : ".16", "--tray-ink": dark ? "#fff" : "#26282E", "--saved": dark ? "#FFCB6B" : "#C7881A",
      // The name in the logo's own four colours (teal, blue, violet, pink), held still.
      "--wm": dark ? "linear-gradient(100deg, #5FD6C4, #6A97F2, #AD84F4, #F07AA6)" : "linear-gradient(100deg, #1C968C, #2B62D6, #7448D4, #D0457E)",
      "--read-font": r.font.family, "--read-size": `calc(${r.size}px * var(--wz, 1))`, "--read-lh": `calc(${(r.font.lh * r.line).toFixed(4)} * var(--wlh, 1))`, "--read-para": `calc(${(r.size * r.para).toFixed(2)}px * var(--wz, 1))`,   // (--wz, --wlh: a bigger screen sits further away, wide.css; none on a phone)
      "--read-word": `${r.word}px`, "--read-letter": `${r.letter}em`, "--read-margin": `${r.margin}px`,
      // A section card's title: one size step below the text (FontChoice steps).
      "--read-title": `calc(${r.font.sizeSteps[Math.max(0, nearestIndex(r.size, r.font.sizeSteps) - 1)]}px * var(--wz, 1))`,
    };
    for (const [k, v] of Object.entries(vars)) root.setProperty(k, v);
    wasDark = dark;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    topColor();
    if (typeof PALETTE !== "undefined") PALETTE.splice(0, 10, ...(dark ? DARK_PALETTE : LIGHT_PALETTE).map((x) => [...x]));
  }
  // The colour behind the iPhone's status bar (and Safari's top bar): the page's
  // own top colour — a word's header — else the paper.
  function topColor() {
    const v = document.querySelector("#app > .view:last-child");
    const c = (v && v.dataset.top) || getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", c);
    document.documentElement.style.setProperty("--strip", c);
  }
  // A theme change crossfades every colour, like the app's 350 ms Crossfade.
  function retheme() {
    const html = document.documentElement;
    html.classList.add("theming");
    apply();
    clearTimeout(retheme.t);
    retheme.t = setTimeout(() => html.classList.remove("theming"), 420);
  }
  // The iPhone going into or out of Dark Mode: with the switch on, the sky turns to night (or back)
  // at once, the page on screen drawn again in it. And when the hour itself turns the sky dark or
  // light, the few unpainted parts follow within a minute.
  let wasNight = nightNow(), wasDark = null;   // (wasDark: set by apply; the sky can't be asked before Settings exists)
  function skyChanged() {
    retheme(); wasDark = isDark();
    if (document.querySelector("#app > .view")) dispatchEvent(new HashChangeEvent("hashchange"));
  }
  media.addEventListener("change", () => { const n = nightNow(); if (n !== wasNight) { wasNight = n; skyChanged(); } });
  setInterval(() => { dk.at = 0; if (isDark() !== wasDark) { wasDark = isDark(); retheme(); } }, 60000);
  // Coming back to the app after it slept in the background (the owner opened it in the morning and
  // still found last night's dark blue, 14 Dec 2026): if the hour's sky moved on while the app was
  // away, the page on screen is drawn again at once in the new hour's colours, as Android does on resume.
  let awayKey = null;
  const skyKey = () => (typeof Sky !== "undefined" ? `${skyMode()}:${Sky.hour().h}` : "");
  const back = () => {
    if (awayKey === null) return;
    const was = awayKey; awayKey = null; dk.at = 0;
    if (skyKey() !== was) { wasNight = nightNow(); skyChanged(); }
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden) awayKey = skyKey(); else back(); });
  addEventListener("pagehide", () => { awayKey = skyKey(); });
  addEventListener("pageshow", (e) => { if (e.persisted) back(); });
  const paraGap = () => { const r = reading(); return r.size * r.para; };

  // ---- shared pieces -------------------------------------------------------------
  const BACKARROW = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>`;
  const CHEVRON = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z"/></svg>`;
  const CHECK = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>`;
  const DROP = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z"/></svg>`;
  const REFRESH = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>`;
  const subBar = (title) => `<div class="subbar"><button class="icon-btn" data-back aria-label="Back">${BACKARROW}</button><h1>${esc(title)}</h1></div>`;
  const wireBack = (view) => view.querySelectorAll("[data-back]").forEach((b) => (b.onclick = () => appBack()));   // (Home if nothing is behind)
  const entrance = (el, delay = 0) => el && !Motion.back && el.animate(   // (not on coming back: Motion.back)
    [{ opacity: 0, transform: "translate3d(0,22px,0)" }, { opacity: 1, transform: "none" }],
    { duration: 520, delay, easing: "cubic-bezier(.4,0,.2,1)", fill: "backwards" });
  const sectionLabel = (t) => `<div class="slabel">${esc(t)}</div>`;
  const vibrate = () => navigator.vibrate && navigator.vibrate(8);

  // A settings row as its own soft card (SettingsItem): a gradient icon tile,
  // title and subtitle, a chevron. It rises in on its beat; under the finger
  // the card dips 2.5%, brightens a touch and the chevron nudges forward.
  function tileHtml({ title, subtitle, icon, seed, act }) {
    const [a, b] = PALETTE[seed];
    return `<button class="sitem" data-act="${act}"><span class="stile2" style="background:linear-gradient(135deg, ${a}, ${b})">${icon}</span>
      <span class="stx"><b>${esc(title)}</b>${subtitle ? `<small>${esc(subtitle)}</small>` : ""}</span><span class="schev">${CHEVRON}</span></button>`;
  }
  function wireTiles(root, onAct) {
    root.querySelectorAll(".sitem").forEach((el, i) => {
      entrance(el, 40 + i * 55);
      const chev = el.querySelector(".schev");
      const sp = new Motion.Spring(0, { damping: 0.6, stiffness: 700, onUpdate: (p) => {
        el.style.setProperty("--press", p.toFixed(3));
        chev.style.transform = `translateX(${(3 * p).toFixed(2)}px)`;
        chev.style.opacity = (0.55 + 0.35 * p).toFixed(3);
      } });
      sp.snap(0);
      el.addEventListener("pointerdown", () => sp.to(1));
      for (const ev of ["pointerup", "pointercancel", "pointerleave"]) el.addEventListener(ev, () => sp.to(0));
      el.onclick = () => onAct(el.dataset.act);
    });
  }

  // ---- Painted world pages and sheets (the rest of the app, 13 Dec 2026) -------------------
  // A page: the hour's sky on top (shift as Sky.paint: how much of the scene is cut from its
  // top, so a smaller shift is a bigger sky), its title under the hill, white cards below
  // (frosted at night). acc: the page's own [day, night] colour, else the hour's accent.
  const hexRgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join(",");
  // On a bigger screen (wide.js, 24 Dec 2026) these pages share one height of sky, so nothing jumps from one to the
  // next, and each has its own stretch of the long landscape. (Your first week, Your progress and Your words set their own.)
  const wide = () => typeof Wide !== "undefined" && Wide.on;
  const WSKY = { pwset: { seed: 41 }, pwfont: { seed: 977, bx: 0.6 }, pwlay: { seed: 3301, bx: 0.52, sunx: 0.78 }, pwabout: { seed: 512, bx: 0.66 }, pwpriv: { seed: 7177, bx: 0.56 }, pwsay: { seed: 233, bx: 0.62 },
    pwnfv: { seed: 88, hill: () => Math.round(innerHeight * 0.46), k: 1.6 }, pwlook: { seed: 1409, hill: () => Math.round(innerHeight * 0.62), k: 1.9 } };
  function painted(view, shift, cls, acc) {
    if (typeof Sky === "undefined") return null;
    const fresh = !view.classList.contains("pwp"), w = wide() && WSKY[cls];
    if (w) { const o = view._wide = { ...w, ...(view._wide || {}) }; o.hill = typeof o.hill === "function" ? o.hill() : o.hill || Wide.hill; }
    const r = Sky.paint(view, shift, "pwx");
    if (w) view.style.setProperty("--hill", view._wide.hill + "px");
    if (cls) view.classList.add(cls);
    if (!fresh) return r;
    const P = r.P, lt = !P.dark, ink = lt ? P.fg : "#FFFFFF";
    const a = acc ? acc[lt ? 0 : 1] : P.acc;
    const mut = lt ? Sky.mixc(ink, P.g, 0.3) : "#CBB6D6";
    const V = { "--accent": a, "--accent-rgb": hexRgb(a), "--on-accent": Sky.con("#FFFFFF", a) >= 2.8 ? "#FFFFFF" : "#2B1B54",
      "--pk": a, "--muted": mut, "--muted-rgb": hexRgb(mut),
      "--pcard": lt ? "#FFFFFF" : "rgba(255,255,255,.08)", "--psurf": lt ? "#FFFFFF" : Sky.mixc(P.gs[1], "#FFFFFF", 0.08),
      "--pcsh": lt ? `0 4px 14px ${Sky.rgba(P.fg, 0.07)}` : "inset 0 0 0 1px rgba(255,255,255,.07)",
      "--pline": lt ? Sky.rgba(P.fg, 0.08) : "rgba(255,255,255,.10)", "--pchip": lt ? Sky.rgba(P.fg, 0.06) : "rgba(255,255,255,.10)" };
    for (const k in V) view.style.setProperty(k, V[k]);
    return r;
  }
  // A sheet, prompt or little menu: the hour's colours instead of the old paper (white by day,
  // the hour's own deep colour at night), so it belongs to the painted page under it.
  function skin(el) {
    if (typeof Sky === "undefined" || !el) return el;
    const P = Sky.full(), lt = !P.dark, ink = lt ? P.fg : "#FFFFFF", a = P.acc;
    const mut = lt ? Sky.mixc(ink, P.g, 0.3) : "#CBB6D6", surf = lt ? "#FFFFFF" : Sky.mixc(P.gs[1], "#FFFFFF", 0.08);
    const V = { "--surface": surf, "--bg": lt ? Sky.mixc(P.gs[0], "#FFFFFF", 0.4) : Sky.mixc(P.gs[1], "#FFFFFF", 0.14), "--ink": ink, "--ink-rgb": hexRgb(ink),
      "--muted": mut, "--muted-rgb": hexRgb(mut), "--accent": a, "--accent-rgb": hexRgb(a), "--on-accent": Sky.con("#FFFFFF", a) >= 2.8 ? "#FFFFFF" : "#2B1B54",
      "--container": lt ? Sky.rgba(P.fg, 0.06) : "rgba(255,255,255,.10)", "--pline": lt ? Sky.rgba(P.fg, 0.08) : "rgba(255,255,255,.10)",
      "--err": lt ? "#C2335A" : "#FF8FB1", "--on-err": lt ? "#FFFFFF" : "#2B1B54", "--pshadow": lt ? Sky.rgba(P.fg, 0.22) : "rgba(0,0,0,.5)" };
    for (const k in V) el.style.setProperty(k, V[k]);
    el.classList.add("pwsh", lt ? "pwsh-l" : "pwsh-d");
    return el;
  }

  // A bottom sheet (ModalBottomSheet): the grab bar, rises from below over a 32% scrim.
  // On a bigger screen the same sheet is a card in the middle (wide-set.css): it fades and lifts in, and a round
  // close button, Esc or a click outside puts it away (24 Dec 2026).
  const XMARK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>`;
  const CARD_IN = [{ opacity: 0, transform: "translateY(28px) scale(.965)" }, { opacity: 1, transform: "none" }], CARD_OUT = { opacity: 0, transform: "translateY(18px) scale(.975)" };
  function sheet(html, { onClose } = {}) {
    const o = document.createElement("div"), big = wide();
    o.className = "sheetover";
    o.innerHTML = `<div class="sheet tall"><i class="grab"></i>${html}</div>`;
    if (big) o.firstChild.insertAdjacentHTML("beforeend", `<button class="shx" type="button" aria-label="Close">${XMARK}</button>`);
    skin(o);
    document.body.appendChild(o);
    const sh = o.querySelector(".sheet");
    // The scrim's 32% is kept on the overlay itself (the fade in runs over it), so a swipe can thin it.
    const fadeIn = o.animate([{ background: "rgba(0,0,0,0)" }, { background: "rgba(0,0,0,.32)" }], { duration: 250 });
    const dim = (k) => { if (fadeIn.playState === "running") fadeIn.cancel(); o.style.background = `rgba(0,0,0,${(0.32 * k).toFixed(3)})`; };
    o.style.background = "rgba(0,0,0,.32)";
    if (big) sh.animate(CARD_IN, { duration: 320, easing: "cubic-bezier(.2,.9,.25,1)" });
    else sh.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], { duration: 350, easing: "cubic-bezier(.2,0,0,1)" });
    let closing = false;
    const close = (then) => {
      if (closing) return; closing = true;
      o.style.pointerEvents = "none";     // (a touch while it slides away goes to the page)
      if (big) sh.animate([{ opacity: 1, transform: getComputedStyle(sh).transform }, CARD_OUT], { duration: 200, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
      else sh.animate([{ transform: getComputedStyle(sh).transform === "none" ? "translateY(0)" : getComputedStyle(sh).transform }, { transform: "translateY(100%)" }], { duration: 250, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
      o.animate([{ background: getComputedStyle(o).backgroundColor }, { background: "rgba(0,0,0,0)" }], { duration: 250, fill: "forwards" }).onfinish = () => { o.remove(); onClose && onClose(); then && then(); };
    };
    o.addEventListener("click", (e) => { if (e.target === o) close(); });
    // Leaving the page (Back) takes the sheet away with it.
    const onHash = () => { removeEventListener("hashchange", onHash); if (o.isConnected) { o.remove(); onClose && onClose(); } };
    addEventListener("hashchange", onHash);
    // Swipe the sheet down to close it.
    swipeClose(sh, close, { dim });
    if (big) {
      const was = document.activeElement;
      sh.setAttribute("role", "dialog"); sh.setAttribute("aria-modal", "true"); sh.tabIndex = -1; sh.focus({ preventScroll: true });
      o.querySelector(".shx").onclick = () => close();
      const onKey = (e) => {
        if (!o.isConnected) { removeEventListener("keydown", onKey, true); return; }
        if (e.key !== "Escape") return;
        e.preventDefault(); e.stopPropagation(); removeEventListener("keydown", onKey, true);
        close(() => was && was.isConnected && was.focus && was.focus({ preventScroll: true }));
      };
      addEventListener("keydown", onKey, true);
    }
    return { el: o, sheet: sh, close };
  }

  // ---- swipe a bottom sheet down to put it away (every sheet in the app, 13 Dec 2026) ----------
  // The old drag listened to pointer events only, and on the iPhone it never got going: Safari
  // reads a moving finger as a scroll, cancels the pointer a few pixels in (pointercancel) and
  // scrolls the page behind the sheet instead. Now a finger is followed with touch events (the
  // move listener isn't passive, so it can keep the page still) and a mouse or pen with pointer
  // events. The sheet follows the finger 1:1 and the scrim thins with it; let go past 90 px (a
  // third of a short sheet) or flick it down and it closes with its own animation, else it
  // springs back.
  // Where a drag can start: the grab bar or the sheet's top 44 px, any time; anywhere else when
  // what's under the finger is scrolled to its top and the finger moves down. A list scrolled
  // part-way down scrolls as usual, up or down. Text fields never start one.
  //   sh: the sheet; close(): closes it with its own animation; opts:
  //   dim(k)      thins the scrim (1 open, 0 gone) while the plain sheet is dragged
  //   handle      a selector that always drags too (default: the grab bar)
  //   start(), move(dy), back()   for a sheet that places itself (dy may be below 0)
  //   only        a selector: a drag starts only inside it (the notes editor: its top bar)
  //   vertical    a drag must set off downwards (a row inside that scrolls sideways keeps its swipe)
  const NOSWIPE = "input, textarea, select, [contenteditable], [data-noswipe]";
  function swipeClose(sh, close, opts = {}) {
    const H = () => sh.offsetHeight || 1;
    let off = 0, base = 0, settle = null, g = null, gone = false;
    const put = (d) => {
      off = Math.max(0, d);
      sh.style.transform = off > 0.5 ? `translateY(${off.toFixed(1)}px)` : "";
      if (opts.dim) opts.dim(Math.max(0, 1 - off / H()));
    };
    const move = opts.move || ((dy) => put(base + dy));
    const back = opts.back || (() => {
      const from = off;
      settle = Motion.tween({ duration: 240, easing: Motion.ease.emphasized, update: (e) => put(from * (1 - e)), done: () => { settle = null; put(0); } });
    });
    const startDrag = () => {
      for (const a of sh.getAnimations()) if (a.playState === "running") a.cancel();   // grabbed while still rising
      base = 0;
      if (opts.start) opts.start();
      else { if (settle) settle.cancel(); settle = null; base = off; }
    };
    // What scrolls under the finger, if it has more to show.
    const scroller = (el) => {
      for (; el && el !== sh && el.nodeType === 1; el = el.parentElement) {
        if (/(auto|scroll)/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1) return el;
      }
      return null;
    };
    const stamp = (e) => (e.timeStamp > 0 ? e.timeStamp : performance.now());   // when the finger moved, not when we heard
    const begin = (x, y, target, ts) => {
      if (gone || !sh.isConnected || !target.closest || target.closest(NOSWIPE)) return null;
      if (opts.only && !target.closest(opts.only)) return null;
      const head = y - sh.getBoundingClientRect().top < 44 || !!target.closest(opts.handle || ".grab");
      const sc = head ? null : scroller(target);
      if (sc && sc.scrollTop > 0) return null;          // a list part-way down: it scrolls
      return { x0: x, y0: y, sc, drag: false, dy: 0, pts: [[ts, y]] };
    };
    // Is the gesture the sheet's? Over a list at its top, only a move down is; anywhere else, any move.
    const decide = (dx, dy) => {
      if (g.drag) return true;
      if ((g.sc || opts.vertical) && !(dy > 0 && dy >= Math.abs(dx))) { g = null; return false; }
      g.drag = true; startDrag();
      return true;
    };
    const track = (y, dy, t) => {
      g.dy = dy; g.pts.push([t, y]);
      while (g.pts.length > 2 && t - g.pts[0][0] > 100) g.pts.shift();
      move(dy);
    };
    const finish = (cancelled, now) => {
      const d = g; g = null;
      if (!d || !d.drag) return;
      const p = d.pts, a = p[0], b = p[p.length - 1];
      const vel = p.length > 1 && now - b[0] < 80 ? (b[1] - a[1]) / Math.max(1, b[0] - a[0]) : 0;   // px per ms, down is + (0 if it rested before letting go)
      const pulled = base + d.dy;
      if (!cancelled && ((pulled > Math.min(90, H() / 3) && vel > -0.3) || (pulled > 12 && vel > 0.5))) { gone = true; close(); }
      else back();
    };
    // A finger (the iPhone).
    sh.addEventListener("touchstart", (e) => {
      if (e.touches.length > 1) { if (g && g.drag) finish(true, stamp(e)); g = null; return; }
      const t = e.changedTouches[0];
      g = begin(t.clientX, t.clientY, e.target, stamp(e));
      if (g) g.id = t.identifier;
    }, { passive: true });
    sh.addEventListener("touchmove", (e) => {
      if (!g || g.id == null) return;
      const t = Array.from(e.touches).find((x) => x.identifier === g.id);
      if (!t) return;
      const dx = t.clientX - g.x0, dy = t.clientY - g.y0;
      if (!g.drag && (!dx && !dy)) return;
      if (!g.drag && !e.cancelable) { g = null; return; }    // the browser is already scrolling
      if (!decide(dx, dy)) return;
      e.preventDefault();                                   // the page (and any list) stays still
      track(t.clientY, dy, stamp(e));
    }, { passive: false });
    const lift = (e) => { if (g && g.id != null && !Array.from(e.touches).some((x) => x.identifier === g.id)) finish(e.type === "touchcancel", stamp(e)); };
    sh.addEventListener("touchend", lift);
    sh.addEventListener("touchcancel", lift);
    // A mouse, or a pen where there are no touch events.
    let sel = null;
    const pmove = (e) => {
      if (!g) return pend();
      const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
      if (!g.drag && Math.abs(dx) < 4 && Math.abs(dy) < 4) return;   // still a click
      if (!decide(dx, dy)) return pend();
      if (sel == null) { sel = document.body.style.userSelect; document.body.style.userSelect = "none"; getSelection().removeAllRanges(); }
      track(e.clientY, dy, stamp(e));
    };
    const pup = (e) => {
      const dragged = !!(g && g.drag);
      finish(e.type === "pointercancel", stamp(e)); pend();
      if (dragged) {   // the click that ends a drag (on a row, or the scrim) isn't a tap
        const eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
        addEventListener("click", eat, true); setTimeout(() => removeEventListener("click", eat, true), 0);
      }
    };
    const pend = () => {
      removeEventListener("pointermove", pmove); removeEventListener("pointerup", pup); removeEventListener("pointercancel", pup);
      if (sel != null) { document.body.style.userSelect = sel; sel = null; }
    };
    sh.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch" || (e.pointerType === "pen" && "ontouchstart" in window) || e.button !== 0) return;
      if (wide() && e.pointerType === "mouse") return;     // (a bigger screen: the mouse selects words in the card; it closes with its button, Esc or a click outside)
      g = begin(e.clientX, e.clientY, e.target, stamp(e));
      if (g) { addEventListener("pointermove", pmove); addEventListener("pointerup", pup); addEventListener("pointercancel", pup); }
    });
    sh.addEventListener("dragstart", (e) => e.preventDefault());   // a picture in the sheet isn't dragged off
  }

  // ---- the stepped slider (SteppedSlider) ----------------------------------------
  // Five named steps on a slim track: the filled part runs to a white knob that
  // springs from step to step (0.72, 420), swells while held (0.6, 600); the
  // step's name slides in its chip; tap to jump, or drag with a tick per step.
  const KNOB = 11, TRACK = 12;
  function glyph(kind, more) {
    const c = "currentColor";
    if (kind === "size") return `<span class="gA" style="font-size:${more ? 21 : 13}px">A</span>`;
    if (kind === "letter") return `<span class="gA" style="font-size:13px;letter-spacing:${more ? 3 : -0.5}px">ab</span>`;
    const line = (y, x0 = 0, x1 = 22) => `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`;
    let g = "";
    if (kind === "line") { const gap = more ? 7 : 3.5; for (let k = -1; k <= 1; k++) g += line(11 + k * gap, 3, 19); }
    else if (kind === "para") { const inner = 3, block = more ? 8 : 4, top = 11 - (inner * 2 + block) / 2;
      g = line(top, 2, 20) + line(top + inner, 2, 15) + line(top + inner + block, 2, 20) + line(top + inner * 2 + block, 2, 15); }
    else if (kind === "word") { const gap = more ? 7 : 2.5, w = (22 - gap) / 2 - 1, x0 = (22 - (w * 2 + gap)) / 2;
      g = `<line x1="${x0}" y1="11" x2="${x0 + w}" y2="11" stroke="${c}" stroke-width="3" stroke-linecap="round"/><line x1="${x0 + w + gap}" y1="11" x2="${x0 + 2 * w + gap}" y2="11" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`; }
    else if (kind === "margin") { const inset = more ? 6 : 3; g = `<rect x="3" y="1" width="16" height="20" rx="2.5" fill="none" stroke="${c}" stroke-width="1.5"/>`;
      for (let k = -1; k <= 1; k++) g += line(11 + k * 4, 3 + inset, 19 - inset); }
    return `<svg width="22" height="22" viewBox="0 0 22 22">${g}</svg>`;
  }
  function slider(host, { title, steps, value, kind, onChange }) {
    let index = nearestIndex(value, steps);
    host.innerHTML = `<div class="slrow"><span class="sltitle">${esc(title)}</span><span class="chip2"><span class="chipin">${STEP_NAMES[index]}</span></span></div>
      <div class="sltrack"><span class="glyph">${glyph(kind, false)}</span><canvas aria-label="${esc(title)}" role="slider"></canvas><span class="glyph">${glyph(kind, true)}</span></div>`;
    const cv = host.querySelector("canvas"), chip = host.querySelector(".chip2");
    cv.setAttribute("aria-valuetext", STEP_NAMES[index]);
    const n = steps.length;
    let hold = 0, dragging = false;
    const colors = () => { const cs = getComputedStyle(cv); return { accent: cs.getPropertyValue("--accent").trim(), onAccent: cs.getPropertyValue("--on-accent").trim(), ink: cs.getPropertyValue("--ink-rgb").trim() }; };
    function draw(p) {
      const dpr = devicePixelRatio || 1, W = cv.clientWidth, H = 24;
      if (!W) return;
      if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = H * dpr; }
      const c = cv.getContext("2d"), col = colors();
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      const cy = H / 2, half = TRACK / 2, span = W - 2 * KNOB, x = KNOB + p * span;
      const rr = (x0, w) => { c.beginPath(); c.roundRect ? c.roundRect(x0, cy - half, w, half * 2, half) : c.rect(x0, cy - half, w, half * 2); c.fill(); };
      c.fillStyle = `rgba(${col.ink},.10)`; rr(0, W);
      const g = c.createLinearGradient(0, 0, Math.max(1, x), 0);
      g.addColorStop(0, col.accent + "8C"); g.addColorStop(1, col.accent);
      c.fillStyle = col.accent.length === 7 ? g : col.accent; rr(0, x + half);
      for (let k = 0; k < n; k++) {
        const cx = KNOB + (span * k) / (n - 1);
        c.fillStyle = cx <= x ? (col.onAccent.length === 7 ? col.onAccent + "99" : col.onAccent) : `rgba(${col.ink},.30)`;
        c.beginPath(); c.arc(cx, cy, 1.8, 0, Math.PI * 2); c.fill();
      }
      const kr = KNOB - 1 + 1.5 * hold;
      c.fillStyle = "rgba(0,0,0,.22)"; c.beginPath(); c.arc(x, cy + 1.2, kr + 0.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(x, cy, kr, 0, Math.PI * 2); c.fill();
      c.fillStyle = col.accent; c.beginPath(); c.arc(x, cy, kr * (0.3 + 0.08 * hold), 0, Math.PI * 2); c.fill();
    }
    const pos = new Motion.Spring(index / (n - 1), { damping: 0.72, stiffness: 420, onUpdate: (v) => draw(v) });
    const held = new Motion.Spring(0, { damping: 0.6, stiffness: 600, onUpdate: (v) => { hold = v; draw(pos.value); } });
    pos.snap(index / (n - 1));
    requestAnimationFrame(() => draw(pos.value));
    function setChip(i, up) {
      const old = chip.querySelector(".chipin"), nu = document.createElement("span");
      nu.className = "chipin"; nu.textContent = STEP_NAMES[i];
      chip.appendChild(nu);
      old.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: `translateY(${up ? -100 : 100}%)`, opacity: 0 }], { duration: 180, fill: "forwards", easing: "cubic-bezier(.4,0,.2,1)" }).finished.then(() => old.remove());
      nu.animate([{ transform: `translateY(${up ? 100 : -100}%)`, opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], { duration: 220, easing: "cubic-bezier(.4,0,.2,1)" });
      cv.setAttribute("aria-valuetext", STEP_NAMES[i]);
    }
    function pickIndex(i) {
      if (i === index) return;
      const up = i > index;
      index = i; vibrate(); setChip(i, up); onChange(steps[i]);
    }
    const frac = (x) => { const r = cv.getBoundingClientRect(); return Math.min(1, Math.max(0, (x - r.left - KNOB) / (r.width - 2 * KNOB))); };
    let downX = null;
    cv.addEventListener("pointerdown", (e) => { downX = e.clientX; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", (e) => {
      if (downX == null) return;
      if (!dragging && Math.abs(e.clientX - downX) > 6) { dragging = true; held.to(1); }
      if (dragging) { const f = frac(e.clientX); pos.snap(f); pickIndex(Math.round(f * (n - 1))); }
    });
    const end = (e) => {
      if (downX == null) return;
      if (!dragging && e.type === "pointerup") pickIndex(Math.round(frac(e.clientX) * (n - 1)));
      downX = null; dragging = false; held.to(0);
      pos.to(index / (n - 1));
    };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
    return { set(v) { const i = nearestIndex(v, steps); if (i !== index) { setChip(i, i > index); index = i; } pos.to(i / (n - 1)); }, redraw: () => draw(pos.value) };
  }

  // ---- Settings (SettingsScreen) --------------------------------------------------
  // ---- Sky (painted world, approved mock-up 12 Dec 2026; chosen on the Layout page since 13 Dec 2026) ----
  // The painted pages' sky follows the time of day, or stays at one time if chosen; with the switch
  // on, it is the night sky while the iPhone is in Dark Mode.
  const SKIES = [["auto", "Every hour", "Follow the time of day, with a new sky every hour"], ["M", "Morning", "Always morning, soft peach and lilac"],
    ["D", "Afternoon", "Always afternoon, bright blue with the sun up high"], ["S", "Sunset", "Always sunset, glowing orange over purple hills"], ["N", "Night", "Always night, with stars, the moon and northern lights"]];
  const skyPick = () => (["M", "D", "S", "N"].includes(s.sky) ? s.sky : "auto");
  // The sky the pages wear right now (Sky.hour asks for it): the chosen one, or night while the iPhone is dark.
  const skyMode = () => (nightNow() ? "N" : skyPick());
  // Settings' own preview (13 Dec 2026, "the bottom of the page feels too empty"): today's word as
  // its page will look, under the hour's sky, in the reader's own typeface, size, spacing and margins.
  const SKYNAME = { auto: "Sky of the hour", M: "Morning sky", D: "Afternoon sky", S: "Sunset sky", N: "Night sky" };
  function previewCard(view) {
    if (typeof Sky === "undefined" || typeof wordOfTheDay === "undefined") return "";
    let w; try { w = wordOfTheDay(); } catch { return ""; }
    if (!w || !w.entry) return "";
    const H = Sky.hour(), lt = !H.dark, surf = lt ? "#FFFFFF" : Sky.mixc(H.g[1], "#FFFFFF", 0.08), r = reading();
    view.style.setProperty("--spvbg", surf);
    const sky = `<svg viewBox="0 222 384 116" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${Sky.head({ ...H, g: [surf] })}</svg>`;
    const chips = [r.font.name, `${STEP_NAMES[nearestIndex(r.size, r.font.sizeSteps)]} text`, SKYNAME[skyMode()]];
    return `<div class="sglabel spvl">Your word page</div>
      <a class="spv" data-press="0.98" href="#/word/${w.entry.id}?c=${w.seed}&w=1"><span class="spv-sky">${sky}</span>
        <span class="spv-in"><span class="spv-w"><b>${esc(w.entry.word)}</b><i>${esc(typeof pos === "function" ? pos(w.entry.type) : w.entry.type)}</i></span>
        ${w.entry.preview ? `<span class="spv-tx">${esc(w.entry.preview)}</span>` : ""}
        <span class="spv-ch">${chips.map((c) => `<span>${esc(c)}</span>`).join("")}</span></span></a>`;
  }
  /* A bigger screen (24 Dec 2026): Settings, Font and Layout share one large preview that stays in view: today's word as
     its page will look, the hour's landscape on top, its painting whole, its meaning in the reader's own typeface, size,
     spacing and margins. All of it follows the CSS variables, so a slider shows at once; the chips name the choices. */
  const wpvChips = (view) => {
    const c = view.querySelector(".wpv-ch"), r = reading(); if (!c) return;
    c.innerHTML = [r.font.name, `${STEP_NAMES[nearestIndex(r.size, r.font.sizeSteps)]} text`, SKYNAME[skyMode()]].map((x) => `<span>${esc(x)}</span>`).join("");
  };
  function widePreview(view, paras) {
    const box = view.querySelector(".wpv");
    if (!box || typeof Sky === "undefined" || typeof wordOfTheDay === "undefined") return;
    const P = Sky.full(), surf = P.dark ? Sky.mixc(P.gs[1], "#FFFFFF", 0.08) : "#FFFFFF";
    box.style.setProperty("--spvbg", surf);
    let shown = "";
    const fill = () => {
      let w; try { w = wordOfTheDay(); } catch { return; }
      if (!w || !w.entry) return;
      const e = w.entry, p = typeof Painted !== "undefined" && Painted.pic(e.word), key = `${e.id}|${p ? p[0] : ""}`;
      if (key === shown) return;
      shown = key;
      if (box.tagName === "A") box.href = `#/word/${e.id}?c=${w.seed}&w=1`;
      box.innerHTML = `<div class="wpv-sky" aria-hidden="true"></div><div class="wpv-in"><div class="wpv-w"><b>${esc(e.word)}</b><i>${esc(pos(e.type))}</i></div>
        <div class="dprose wpv-tx">${p ? `<img class="wpv-pic" src="data/pics/${p[0]}.webp" alt="" width="400" height="300">` : ""}<div class="wpv-d"><p>${esc(e.preview || "")}</p></div></div><div class="wpv-ch"></div></div>`;
      Wide.draw(box.firstChild, P, 104, { ground: surf, base: 16, k: 0.78, seed: 19, sunx: 0.86, suny: 0.42, bx: 0.66, by: 0.4 });
      wpvChips(view);
      const b = box.querySelector(".wpv-w b"), fit = () => fitText(b, { min: 16, wrap: true });
      const tx = box.querySelector(".wpv-tx"), ro = new ResizeObserver(() => tx.parentNode.classList.toggle("cut", tx.scrollHeight > tx.clientHeight + 4));
      ro.observe(tx); ro.observe(tx.querySelector(".wpv-d"));
      fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
      // the word's own first paragraphs, bold words and italics included
      definition(e.id).then((d) => {
        const to = box.querySelector(".wpv-d"); if (!d || !d[0] || !to || shown !== key) return;
        const ps = [...new DOMParser().parseFromString(`<div>${d[0]}</div>`, "text/html").body.firstChild.children].filter((x) => x.tagName === "P").slice(0, paras);
        if (ps.length) to.innerHTML = ps.map((x) => x.outerHTML).join("");
      }).catch(() => {});
    };
    fill();
    if (typeof Painted !== "undefined") Painted.load().then(() => box.isConnected && fill()).catch(() => {});
  }
  // Settings on a bigger screen: the two rows at the left, each showing what it holds now, the preview at the right.
  function settingsWide(view) {
    const f = font(), r = reading();
    view.innerHTML = subBar("Settings") + `<div class="wset"><section class="wa"><div class="slabel">Look and feel</div><div class="sgroup">
      ${tileHtml({ title: "Font", subtitle: "Typeface, text size, and spacing", seed: 2, act: "font", icon: `<span class="fmark" style="font-family:${f.family}">Aa</span>` })}
      ${tileHtml({ title: "Layout", subtitle: "Sky and reading margins", seed: 4, act: "layout", icon: `<span class="ico" style="width:22px;height:22px">${ICONS.ic_palette}</span>` })}</div></section>
      <section class="wb"><div class="slabel">Your word page</div><a class="wpv" data-press="0.99" href="#/"></a></section></div>`;
    painted(view, 104, "pwset");
    view.querySelector('[data-act="font"]').insertAdjacentHTML("beforeend", `<span class="wpk wpk-f"><b style="font-family:${f.family}">${esc(f.name)}</b><small>${STEP_NAMES[nearestIndex(r.size, f.sizeSteps)]} text</small></span>`);
    view.querySelector('[data-act="layout"]').insertAdjacentHTML("beforeend", `<span class="wpk wpk-s">${SKIES.map(([k, n]) => `<i class="${skyPick() === k ? "on" : ""}">${skyPic(k)}<small>${n}</small></i>`).join("")}</span>`);
    widePreview(view, 2);
    entrance(view.querySelector(".wb"), 160);
    wireBack(view);
    wireTiles(view, (a) => go(`#/settings/${a}`));
  }
  function settingsPage(view) {
    if (wide()) return settingsWide(view);
    view.innerHTML = subBar("Settings") + `<div class="sgroup" style="margin-top:12px">
      ${tileHtml({ title: "Font", subtitle: "Typeface, text size, and spacing", seed: 2, act: "font", icon: `<span class="fmark" style="font-family:${font().family}">Aa</span>` })}
      ${tileHtml({ title: "Layout", subtitle: "Sky and reading margins", seed: 4, act: "layout", icon: `<span class="ico" style="width:22px;height:22px">${ICONS.ic_palette}</span>` })}</div>${previewCard(view)}<div style="height:36px"></div>`;
    painted(view, 104, "pwset");   // a bigger sky than before (was 150: "a slightly bigger image on top", 13 Dec 2026)
    entrance(view.querySelector(".spvl"), 220); entrance(view.querySelector(".spv"), 260);
    // Opened straight (a link, a reload), Settings comes before Home has loaded the list of daily
    // words, so the card showed some other word than today's; once the list is in, it shows today's.
    // a long word stays whole on its line, a little smaller (13 Dec 2026)
    const fitPv = () => { const b = view.querySelector(".spv-w b"); if (b) { b.style.maxWidth = "100%"; fitText(b, { min: 10, wrap: true }); } };
    fitPv();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPv);
    const t0 = performance.now();
    if (typeof Painted !== "undefined" && Painted.todayId() == null) Painted.load().then(() => {
      const old = view.querySelector(".spv");
      if (!old || !old.isConnected || Painted.todayId() == null) return;
      const t = document.createElement("div"); t.innerHTML = previewCard(view);
      const nw = t.querySelector(".spv"); if (!nw) return;
      old.replaceWith(nw); fitPv();
      const ago = performance.now() - t0; if (ago < 600) entrance(nw, Math.max(0, 260 - ago));   // it rises in as before
    }).catch(() => {});
    wireBack(view);
    wireTiles(view, (a) => go(`#/settings/${a}`));
  }

  // ---- Font (FontSettingsScreen) ---------------------------------------------------
  const SAMPLE = "<p>The <strong>quick</strong> brown fox jumps over the <em>lazy</em> dog, showing bold and italics.</p><p>A second paragraph shows the paragraph gap at your chosen setting.</p>";
  // A bigger screen (24 Dec 2026): every typeface in view, each in its own letters, with the size and spacing under them;
  // the preview stays beside them (on an upright iPad, between the size and the spacing, as on the phone).
  const faceBtn = (f) => `<button class="wface" data-f="${f.id}" style="font-family:${f.family}"><span>${esc(f.name)}</span><i>${CHECK}</i></button>`;
  const fontWide = () => `<div class="wset wfont"><section class="wa">${sectionLabel("Typeface")}<div class="pwc wfaces"><div><small>Serif</small>${FONTS.filter((f) => f.serif).map(faceBtn).join("")}</div><div><small>Sans serif</small>${FONTS.filter((f) => !f.serif).map(faceBtn).join("")}</div></div>
      ${sectionLabel("Text size")}<div class="pwc"><div data-s="size"></div></div></section>
      <section class="wb">${sectionLabel("Preview")}<div class="wpv"></div></section>
      <section class="wc">${sectionLabel("Spacing")}<div class="pwc"><div data-s="line"></div><i class="pwhr"></i><div data-s="para"></div><i class="pwhr"></i><div data-s="word"></div><i class="pwhr"></i><div data-s="letter"></div></div>
      <div class="rwrap"><button class="restore" data-press="0.95"><span class="rico">${REFRESH}</span><span class="rlab"><span>Restore default font settings</span></span></button></div></section></div>`;
  function fontPage(view) {
    const big = wide();
    // Painted world (13 Dec 2026): each part on its own white card under the sky, in Font's coral.
    view.innerHTML = subBar("Font") + (big ? fontWide() : `<div class="spage">
      ${sectionLabel("Typeface")}<button class="tfpick pwc"><span class="tfdisc"><span>Aa</span></span><span class="tfmid"><b></b><small></small></span><span class="tfdrop">${DROP}</span></button>
      ${sectionLabel("Text size")}<div class="pwc"><div data-s="size"></div></div>
      ${sectionLabel("Preview")}<div class="fprev pwc"><div class="dprose">${SAMPLE}</div></div>
      ${sectionLabel("Spacing")}<div class="pwc"><div data-s="line"></div><i class="pwhr"></i><div data-s="para"></div><i class="pwhr"></i>
      <div data-s="word"></div><i class="pwhr"></i><div data-s="letter"></div></div><div style="height:26px"></div>
      <div class="rwrap"><button class="restore" data-press="0.95"><span class="rico">${REFRESH}</span><span class="rlab"><span>Restore default font settings</span></span></button></div>
      <div style="height:40px"></div></div>`);
    painted(view, 150, "pwfont", ["#E8644E", "#FF9C86"]);
    wireBack(view);
    const pickBtn = view.querySelector(".tfpick");
    const paintPick = () => {
      const f = font();
      if (big) { view.querySelectorAll(".wface").forEach((b) => { const on = b.dataset.f === f.id; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); }); wpvChips(view); return; }
      pickBtn.querySelector(".tfdisc span").style.fontFamily = f.family;
      const b = pickBtn.querySelector("b"); b.textContent = f.name; b.style.fontFamily = f.family;
      pickBtn.querySelector("small").textContent = f.serif ? "Serif" : "Sans serif";
    };
    paintPick();
    const sliders = {};
    const perFontSet = (k, v) => { (s.perFont[font().id] ??= {})[k] = v; save(); apply(); if (big) wpvChips(view); };
    const mk = (k, title, kind, steps, value, set) => (sliders[k] = slider(view.querySelector(`[data-s="${k}"]`), { title, kind, steps, value, onChange: set }));
    const build = () => {
      const f = font(), r = reading();
      mk("size", "Size", "size", f.sizeSteps, r.size, (v) => perFontSet("size", v));
      mk("line", "Line spacing", "line", f.lineSteps, r.line, (v) => perFontSet("line", v));
      mk("para", "Paragraph spacing", "para", f.paraSteps, r.para, (v) => perFontSet("para", v));
      mk("word", "Word spacing", "word", WORD, s.word, (v) => { s.word = v; save(); apply(); });
      mk("letter", "Letter spacing", "letter", LETTER, s.letter, (v) => { s.letter = v; save(); apply(); });
    };
    build();
    // The preview card speaks with the page's own text (margins aside).
    if (big) {
      widePreview(view, 3);
      view.querySelectorAll(".wa, .wb, .wc").forEach((x, i) => entrance(x, 40 + i * 60));
      view.querySelectorAll(".wface").forEach((b) => (b.onclick = () => { if (b.dataset.f === s.font) return; s.font = b.dataset.f; s.fontPick = true; save(); apply(); vibrate(); paintPick(); build(); }));
    } else {
      view.querySelector(".fprev .dprose").style.padding = "0";
      pickBtn.onclick = () => typefaceSheet(() => { paintPick(); build(); });
    }
    // Restore: a light tick, the arrow spins back a full turn (650 ms) while the
    // sliders glide home; the label turns to "Restored" with a check, then back.
    const rb = view.querySelector(".restore");
    let busy = false;
    rb.onclick = () => {
      vibrate();
      s.perFont[font().id] = {}; s.word = 0; s.letter = 0; save(); apply();
      const r = reading();
      sliders.size.set(r.size); sliders.line.set(r.line); sliders.para.set(r.para); sliders.word.set(0); sliders.letter.set(0);
      if (big) wpvChips(view);
      if (busy) return; busy = true;
      const ic = rb.querySelector(".rico svg");
      ic.animate([{ transform: "scaleX(-1) rotate(0deg)" }, { transform: "scaleX(-1) rotate(-360deg)" }], { duration: 650, easing: "cubic-bezier(.4,0,.2,1)" });
      const swap = (label, icon) => {
        const lab = rb.querySelector(".rlab"), old = lab.firstElementChild, nu = document.createElement("span");
        nu.textContent = label; lab.appendChild(nu);
        old.animate([{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-50%)" }], { duration: 160, fill: "forwards" }).finished.then(() => old.remove());
        nu.animate([{ opacity: 0, transform: "translateY(50%)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 220 });
        const ri = rb.querySelector(".rico");
        ri.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
        ri.innerHTML = icon;
      };
      setTimeout(() => swap("Restored", CHECK), 0);
      setTimeout(() => { swap("Restore default font settings", REFRESH); busy = false; }, 650 + 1300);
    };
  }
  // The typeface picker: serif faces, then sans serif, each row in its own face.
  function typefaceSheet(after) {
    const row = (f) => `<button class="tfrow ${f.id === s.font ? "on" : ""}" data-f="${f.id}"><span class="tfx"><b style="font-family:${f.family}">${esc(f.name)}</b>
      <small style="font-family:${f.family}">The quick brown fox jumps over the lazy dog</small></span>${f.id === s.font ? `<span class="tfck">${CHECK}</span>` : ""}</button>`;
    const { el, close } = sheet(`<div class="sht2">Reading typeface</div><div class="tflist">
      <div class="tfg">SERIF</div>${FONTS.filter((f) => f.serif).map(row).join("")}
      <div class="tfg">SANS SERIF</div>${FONTS.filter((f) => !f.serif).map(row).join("")}<div style="height:24px"></div></div>`);
    el.querySelectorAll(".tfrow").forEach((b) => (b.onclick = () => { s.font = b.dataset.f; s.fontPick = true; save(); apply(); vibrate(); close(); after && after(); }));
  }

  // ---- Layout (LayoutSettingsScreen; the home of the sky since 13 Dec 2026) ---------------------
  // "Dark theme - C, let the sky decide" (user's pick, 13 Dec 2026): Theme and Color are gone. The
  // skies as pictures (Every hour, or one sky all day), the switch for the night sky while the iPhone
  // is dark, then the margins and their preview as before. Each part on its own card under the sky,
  // in Layout's blue.
  const SKYH = { M: 8, D: 13, S: 18, N: 22 };
  const SKYVB = { M: "60 150 180 190", D: "200 130 180 190", S: "130 150 180 190", N: "60 110 200 220" };
  // (a bigger screen's Settings row shows the skies too)
  const skyPic = (k) => { const m = (h, vb) => `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${Sky.scene(Sky.full(h))}</svg>`;
    return k === "auto" ? `<span class="skfour">${["M", "D", "S", "N"].map((x) => `<i>${m(SKYH[x], "120 150 140 190")}</i>`).join("")}</span>` : m(SKYH[k], SKYVB[k]); };
  function layoutPage(view) {
    const big = wide();
    const mini = (h, vb) => typeof Sky === "undefined" ? "" : `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${Sky.scene(Sky.full(h))}</svg>`;
    const pic = (k) => k === "auto" ? `<span class="skfour">${["M", "D", "S", "N"].map((x) => `<i>${mini(SKYH[x], "120 150 140 190")}</i>`).join("")}</span>` : mini(SKYH[k], SKYVB[k]);
    const card = ([k, name, about]) => `<button class="skc${k === "auto" ? " wide" : ""}${skyPick() === k ? " on" : ""}" data-k="${k}" aria-label="${about}" aria-pressed="${skyPick() === k}">
      <span class="skp">${pic(k)}<i class="skck">${CHECK}</i></span><span class="skn">${name}</span></button>`;
    const C = Object.fromEntries(SKIES.map((x) => [x[0], card(x)]));
    const why = () => (big ? (nightNow() ? "Showing now, because this device is in Dark Mode" : "Follows Dark Mode on this device") : nightNow() ? "Showing now, because your iPhone is in Dark Mode" : "Follows Dark Mode in your iPhone settings");
    // (a bigger screen, 24 Dec 2026: the choices at the left, the preview in view beside them)
    view.innerHTML = subBar("Layout") + (big ? `<div class="wset wlay"><section class="wa">${sectionLabel("Sky")}<div class="pwc skbox"><div class="skgrid">${C.auto}${C.M}</div><div class="skgrid">${C.D}${C.S}${C.N}</div>
        <button class="sknight" role="switch" aria-checked="${!!s.night}"><span class="skx"><b>Night sky when this device is dark</b><small>${why()}</small></span><span class="sktrack"><i></i></span></button></div>
      ${sectionLabel("Margins")}<div class="pwc"><div data-s="margin"></div></div></section>
      <section class="wb">${sectionLabel("Preview")}<div class="wpv"></div></section></div>` : `<div class="spage">
      ${sectionLabel("Sky")}<div class="pwc skbox"><div class="skgrid">${C.auto}${C.M}</div><div class="skgrid">${C.D}${C.S}${C.N}</div>
        <button class="sknight" role="switch" aria-checked="${!!s.night}"><span class="skx"><b>Night sky when my iPhone is dark</b><small>${why()}</small></span><span class="sktrack"><i></i></span></button></div>
      ${sectionLabel("Margins")}<div class="pwc"><div data-s="margin"></div></div>
      ${sectionLabel("Preview")}<div class="mprev pwc"><p style="font-family:${font().family}">This is how a definition sits inside its margins. Narrower margins fit more text per line; wider margins read like a book.</p></div>
      <div style="height:40px"></div></div>`);
    painted(view, 150, "pwlay", ["#2E7FE0", "#8CCBFF"]);
    wireBack(view);
    if (big) widePreview(view, 3);
    // A new sky: the page (and the app's own colours) drawn again in it, where you were.
    const redraw = () => {
      const y = scrollY;
      view.cleanup && view.cleanup(); view.cleanup = null; view.className = "view"; delete view.dataset.pwk;
      retheme(); layoutPage(view); scrollTo(0, y); topColor();
      window.__miniTitle && window.__miniTitle();
    };
    view.querySelectorAll(".skc").forEach((b) => (b.onclick = () => {
      if (skyPick() === b.dataset.k) return;
      s.sky = b.dataset.k; save(); vibrate(); redraw();
    }));
    const sw = view.querySelector(".sknight");
    sw.onclick = () => {
      const before = nightNow();
      s.night = !s.night; s.nightPick = true; save(); vibrate();
      sw.setAttribute("aria-checked", String(s.night)); sw.querySelector("small").textContent = why();
      wasNight = nightNow();
      if (wasNight !== before) setTimeout(() => view.isConnected && redraw(), 280);   // the knob slides over, then the sky changes
    };
    const prev = big ? { style: {} } : view.querySelector(".mprev p");   // (a bigger screen's preview follows --read-margin itself)
    prev.style.padding = `0 ${s.margin}px`;
    const margin = slider(view.querySelector('[data-s="margin"]'), { title: "Reading margins", kind: "margin", steps: MARGIN, value: s.margin,
      onChange: (v) => { s.margin = v; save(); apply(); prev.style.padding = `0 ${v}px`; } });
  }

  return { skyMode, apply, topColor, isDark, reading, paraGap, font, fontOf, FONTS, settingsPage, fontPage, layoutPage, sheet, swipeClose, tileHtml, wireTiles, subBar, wireBack, entrance, painted, skin };
})();
