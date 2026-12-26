/* Wordly web — word notes (owner's picks, 18 Dec 2026: "Notes card with Editor 2").
   - Highlight any words in a word's meaning (the opening or an open section), in one of five colours,
     and give the highlight a note; or write journal notes about the word. All of them live in ONE
     "My notes" card under the meaning (All / Highlights / Journal, newest first). A number after each
     highlight jumps to its note; tapping a highlight opens it.
   - Editor 2, "Wordly paper": the note on a white card under the word, the tools always showing above
     the keyboard; "Body" opens the sheet with text style, text colour, highlight and Add (table,
     checklist, link a word, today's date, divider, quote, voice note, web link).
   - Every note is also in My lists, "My notes", with search.
   Kept on this device (localStorage "notes"; voice notes in IndexedDB), keyed by the word AND its type,
   since entry numbers shift whenever words are added. Any script works (Tamil too: owner, 18 Dec 2026).
   Signing in with Google keeps a private copy in the cloud and on every phone (notesync.js, 19 Dec 2026).
   iPhone fixes (owner, 19 Dec 2026): the editor follows the keyboard (it fills just the screen above it),
   the style sheet sends the keyboard away, and on touch screens a long press picks words with our own
   handles and bar (iPhone's Copy / Look Up menu covered the bar).
   Owner, 20 Dec 2026: the card folds like the word's sections (closed at first), notes are written in
   the reader's own typeface, size and spacing (Settings), pasted text comes in as plain paragraphs, a
   style is set paragraph by paragraph, Mono gave way to the Settings typefaces, and every card and sheet
   swipes down to close.
   Owner, 23 Dec 2026: format symbols (**bold**, ## heading, - bullet, → example …) become real formatting:
   in pasted text, in what was typed once the note is done, and in every note already saved (notemd.js);
   and Delete note moved from the note's foot to the top bar, with Undo.
   The Android app has the same feature (ui/notes/). */
"use strict";

const Notes = (() => {
  const KEY = "notes";
  // five highlight colours: the marker, the dot and tag ink, and the marker at night
  const COLORS = ["y", "g", "p", "b", "v"];
  const DOT = { y: "#F2A93B", g: "#3FA56B", p: "#E0607E", b: "#3B82D6", v: "#7C5CE0", j: "#C8505E" };
  const HL = { y: "#FFE07A", g: "#B8EBC9", p: "#FFC4D6", b: "#BFDDFF", v: "#DCCBFF" };
  const INKS = ["#3A2350", "#C8505E", "#E08A1E", "#2F9E63", "#2F78D8", "#7C5CE0"];
  const sv = (d, s = 20, w = 2) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    book: '<path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9.5 8h5"/><path d="M9.5 12H16"/><path d="M9.5 16H14"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    check: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/>',
    table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M12 3v18"/>',
    word: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="m8 13 4-7 4 7"/><path d="M9.1 11h5.7"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    bul: '<path d="M9 6h11"/><path d="M9 12h11"/><path d="M9 18h11"/><circle cx="4" cy="6" r="1.2" fill="currentColor"/><circle cx="4" cy="12" r="1.2" fill="currentColor"/><circle cx="4" cy="18" r="1.2" fill="currentColor"/>',
    num: '<path d="M10 6h11"/><path d="M10 12h11"/><path d="M10 18h11"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>',
    quote: '<path d="M4 4v16"/><path d="M9 7h11"/><path d="M9 12h11"/><path d="M9 17h7"/>',
    outd: '<path d="M21 6H11"/><path d="M21 12H11"/><path d="M21 18H11"/><path d="m7 8-4 4 4 4"/>',
    ind: '<path d="M21 6H11"/><path d="M21 12H11"/><path d="M21 18H11"/><path d="m3 8 4 4-4 4"/>',
    marker: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
    minus: '<path d="M5 12h14"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>',
    play: '<path d="M7 4v16l13-8Z" fill="currentColor"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  };
  // every English word in a note is in the slanting face (settings.js "Wordly Slant"; owner, 23 Dec 2026)
  const SLANT = "'Wordly Slant', 'Wordly Tamil', Georgia, serif";
  const PEN = sv(I.pen, 19, 1.9);
  const tick = (ms = 8) => { if (navigator.vibrate) navigator.vibrate(ms); };
  const escH = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---- the store ------------------------------------------------------------------------------
  // A note: { id, key ("Word|type"), word, type, kind "h" (highlight) | "j" (journal), color, where
  // ("intro" or the section's title), quote, pre, post (the words around it, to find it again),
  // html, created, updated }
  let cache = null, asked = false;
  const subs = new Set();
  const load = () => cache || (cache = tidy((() => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v && v.notes) ? v.notes : []; } catch { return []; } })()));
  // Notes kept with their format symbols (saved before 23 Dec 2026, or come down from the cloud that way) get the
  // real formatting. Their dates stay as they are, so the lists keep their order; the words as they were are kept
  // once in "notes-raw", and the cloud's copy is brought up to date.
  function tidy(list) {
    if (typeof NoteMd === "undefined") return list;
    const raw = {}, done = [];
    for (const n of list) {
      if (isDef(n)) continue;                    // (a definition is kept formatted, and only its beginning is here)
      let h = null; try { h = NoteMd.fix(n.html); if (h != null) h = clean(h); } catch { h = null; }
      if (h != null && h !== n.html) { raw[n.id] = n.html; n.html = h; done.push(n); }
    }
    if (!done.length) return list;
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: 1, notes: list.filter((n) => !isDef(n)) }));
      localStorage.setItem("notes-raw", JSON.stringify(Object.assign(raw, JSON.parse(localStorage.getItem("notes-raw") || "{}"))));
    } catch { /* full or private */ }
    setTimeout(() => done.forEach((n) => synced(n)), 0);
    return list;
  }
  // Long definitions (ids "d-…") stand among the notes with only their beginning; the rest is notedefs.js's (25 Dec 2026)
  const isDef = (n) => typeof NoteDefs !== "undefined" && NoteDefs.isDef(n);
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, notes: cache.filter((n) => !isDef(n)) })); } catch { /* full or private */ }
    // ask Safari to keep this site's storage (notes are the reader's own writing)
    if (!asked && navigator.storage && navigator.storage.persist) { asked = true; navigator.storage.persist().catch(() => {}); }
    subs.forEach((f) => f());
  }
  // definitions' beginnings from this device or the cloud: [add] new or changed ones, [gone] deleted ones
  function defs(add, gone = []) {
    const list = load(), at = new Map(list.map((n, i) => [n.id, i])), out = new Set(gone);
    for (const r of add) { const i = at.get(r.id); if (i === undefined) { at.set(r.id, list.length); list.push(r); } else Object.assign(list[i], r); }
    if (out.size) cache = list.filter((n) => !out.has(n.id));
    subs.forEach((f) => f());
    if (!ed && live() && [...add.map((r) => r.key), ...(out.size ? [cur.key] : [])].includes(cur.key)) repaint();
  }
  // a definition written or changed here: the lists are told, its text is kept and sent on
  function saveDef(n, html) {
    n.updated = Date.now(); if (!load().includes(n)) load().push(n);
    NoteDefs.put(n, html).then(() => synced(n));
    subs.forEach((f) => f());
  }
  const keyOf = (e) => `${e.word}|${e.type || ""}`;
  const forKey = (k) => load().filter((n) => n.key === k);
  const newId = () => "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // every change is also handed to the cloud copy (notesync.js), which sends it on when signed in
  const synced = (n, gone) => { if (typeof NoteSync !== "undefined") NoteSync.touch(n, gone); };
  function add(n) { load().push(n); persist(); synced(n); return n; }
  function save(n) { n.updated = Date.now(); if (!load().includes(n)) load().push(n); persist(); synced(n); }
  // (its voice notes go once it can't be brought back any more: undoPill)
  function remove(n) {
    cache = load().filter((x) => x.id !== n.id);
    if (isDef(n)) { NoteDefs.drop(n.id).then(() => synced(n, true)); subs.forEach((f) => f()); return; }
    persist(); synced(n, true);
  }
  // highlights of a word, numbered in the order they were made
  const numbered = (k) => forKey(k).filter((n) => n.kind === "h").sort((a, b) => a.created - b.created).map((n, i) => Object.assign(n, { num: i + 1 }));
  const entryOf = (n) => {   // the word's entry now (numbers move as words are added)
    const ws = (typeof data !== "undefined" && data.byNorm && data.byNorm.get(n.word.toLowerCase())) || [];
    return ws.find((e) => (e.type || "") === (n.type || "")) || ws[0] || null;
  };

  // ---- dates ------------------------------------------------------------------------------------
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function day(ms) { const d = new Date(ms), now = new Date(); return `${d.getDate()} ${MON[d.getMonth()]}${d.getFullYear() !== now.getFullYear() ? ` ${d.getFullYear()}` : ""}`; }
  const longDay = (d = new Date()) => `${d.getDate()} ${MONTH[d.getMonth()]} ${d.getFullYear()}`;

  // ---- clean html: only what the editor makes (the notes will sync one day) -----------------------
  const OK = new Set(["P", "DIV", "BR", "B", "STRONG", "I", "EM", "U", "S", "STRIKE", "DEL", "H1", "H2", "H3", "BLOCKQUOTE", "PRE", "CODE", "UL", "OL", "LI",
    "TABLE", "TBODY", "THEAD", "TR", "TD", "TH", "HR", "A", "SPAN", "FONT", "MARK", "SUB", "SUP"]);
  // the typefaces a note may use: the Settings ones (as "RF-<file>") and "RF-default", the reader's own
  const faceOf = (v) => {
    const f = String(v || "").split(",")[0].replace(/['"]/g, "").trim();
    if (f === "RF-default") return f;
    return typeof Settings !== "undefined" && Settings.FONTS.some((x) => `RF-${x.file}` === f) ? f : "";
  };
  const BLOCK = /^(P|DIV|H1|H2|H3|BLOCKQUOTE|PRE|UL|OL|TABLE|HR)$/;
  // A paragraph with Tamil in it gets a touch more room between its lines and under it (owner, 20 Dec 2026):
  // Tamil letters are tall, with marks above and below, so at the meaning's spacing they read tight. Only for
  // showing (clean() drops the class): the deck's cards and the editor, which marks them again as you type.
  const TAM = /[\u0B80-\u0BFF]/;
  function markTa(root) {
    root.querySelectorAll("p, div, li, blockquote").forEach((b) => {
      const leaf = ![...b.children].some((c) => BLOCK.test(c.tagName) || c.tagName === "LI");
      const on = leaf && TAM.test(b.textContent);
      if (b.classList.contains("nta") !== on) b.classList.toggle("nta", on);
    });
    // italic Tamil leans in a note (*stars* mean italics: owner, 23 Dec 2026); the reading faces draw it upright
    root.querySelectorAll("i, em").forEach((b) => { const on = TAM.test(b.textContent); if (b.classList.contains("nta") !== on) b.classList.toggle("nta", on); });
  }
  function clean(html) {
    const src = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html").body.firstChild, out = document.createElement("div");
    (function walk(from, to) {
      for (const n of from.childNodes) {
        if (n.nodeType === 3) { to.appendChild(document.createTextNode(n.data)); continue; }
        if (n.nodeType !== 1) continue;
        if (!OK.has(n.tagName)) { if (!/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|IMG|VIDEO|AUDIO|SVG|MATH|TEMPLATE)$/.test(n.tagName)) walk(n, to); continue; }
        const cls = (n.getAttribute("class") || "").split(/\s+/).filter((x) => /^n[a-z0-9-]*$/.test(x) && x !== "nta").join(" ");   // (nta is only for showing: markTa)
        // a typeface set as a style (Safari does that at times) is kept the one way, <font face>
        const face = n.tagName === "FONT" ? faceOf(n.getAttribute("face")) : n.tagName === "SPAN" && !cls ? faceOf(n.style && n.style.fontFamily) : "";
        const c = document.createElement(face ? "FONT" : n.tagName);
        if (face) c.setAttribute("face", face);
        if (cls) c.setAttribute("class", cls);
        const st = [];
        const col = n.style && n.style.color, bg = n.style && n.style.backgroundColor;
        if (col) st.push(`color:${col}`);
        if (bg) st.push(`background-color:${bg}`);
        if (st.length) c.setAttribute("style", st.join(";"));
        if (n.tagName === "FONT" && n.getAttribute("color")) c.setAttribute("color", n.getAttribute("color"));
        if (n.tagName === "OL" && /^[1-9]\d?$/.test(n.getAttribute("start") || "") && n.getAttribute("start") !== "1") c.setAttribute("start", n.getAttribute("start"));   // (2. after a paragraph)
        if (n.tagName === "LI" && n.dataset.done) c.dataset.done = n.dataset.done === "1" ? "1" : "0";
        if (n.tagName === "A") {
          const h = n.getAttribute("href") || "";
          if (/^#\/word\/\d+$/.test(h) || /^https?:\/\//i.test(h)) c.setAttribute("href", h);
          if (n.dataset.w) c.dataset.w = n.dataset.w;
          if (cls.includes("nwl")) c.setAttribute("contenteditable", "false");
        }
        if (n.tagName === "SPAN" && cls.includes("nvo")) { c.dataset.v = (n.dataset.v || "").replace(/[^a-z0-9]/gi, ""); c.dataset.t = (n.dataset.t || "").replace(/[^0-9:]/g, ""); c.setAttribute("contenteditable", "false"); }
        if (/^(SPAN|FONT)$/.test(c.tagName) && !c.attributes.length) { walk(n, to); continue; }   // (nothing left to say)
        to.appendChild(c);
        walk(n, c);
      }
    })(src, out);
    // Every line is a paragraph, so each has the same gap under it: loose words at the top level (the first
    // line typed into an empty note) go into one, and blank paragraphs between them go (the gap is enough;
    // pasted text came with a blank line after every paragraph, owner 20 Dec 2026).
    let run = null;
    for (const x of [...out.childNodes]) {
      if (x.nodeType === 1 && BLOCK.test(x.tagName)) { run = null; continue; }
      if (x.nodeType === 3 && !x.data.trim() && !run) { x.remove(); continue; }
      if (!run) { run = document.createElement("p"); out.insertBefore(run, x); }
      run.appendChild(x);
    }
    for (const x of [...out.children]) if (/^(P|DIV)$/.test(x.tagName) && !x.textContent.trim() && !x.querySelector("a, .nvo, hr, table, li")) x.remove();
    return out.innerHTML.replace(/^(<br>|<p><br><\/p>|<div><br><\/div>|\s)+|(<br>|<p><br><\/p>|<div><br><\/div>|\s)+$/g, "");
  }
  function plain(html) {
    // a title or heading ends with a dot, so "Where I met it" and the line under it don't run together
    const d = new DOMParser().parseFromString(`<div>${String(html).replace(/<\/h\d[^>]*>/gi, "$& · \u0001").replace(/<(\/p|\/div|br|\/li|\/tr|\/blockquote)[^>]*>/gi, "$& ")}</div>`, "text/html");
    return d.body.textContent.replace(/\s+/g, " ").replace(/ · \u0001\s*$/, "").replace(/\u0001/g, "").trim();
  }
  // What is read from a note is remembered until the note changes (My notes asks for it again and again)
  const known = new WeakMap();
  const memo = (n) => { let m = known.get(n); if (!m || m.html !== n.html) known.set(n, (m = { html: n.html })); return m; };
  const said = (n) => { const m = memo(n); return m.say != null ? m.say : (m.say = plain(n.html).toLowerCase()); };
  // a link that is a wordly word, updated to the word's entry number now
  function relink(root) {
    root.querySelectorAll("a.nwl[data-w]").forEach((a) => {
      const [w, t] = a.dataset.w.split("|"); const e = entryOf({ word: w, type: t || "" });
      if (e) a.setAttribute("href", `#/word/${e.id}`);
    });
    root.querySelectorAll("a[href^='http']").forEach((a) => { a.target = "_blank"; a.rel = "noopener"; });
    root.querySelectorAll("span.nvo").forEach((s) => { s.innerHTML = `<i>${sv(I.play, 13)}</i>Voice note${s.dataset.t ? ` · ${s.dataset.t}` : ""}`; });
  }

  // ---- voice notes (IndexedDB, this device) --------------------------------------------------------
  let dbP = null;
  const db = () => dbP || (dbP = new Promise((ok, no) => { const r = indexedDB.open("wordly-notes", 1); r.onupgradeneeded = () => r.result.createObjectStore("voice"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
  const voicePut = (id, blob) => db().then((d) => new Promise((ok) => { const t = d.transaction("voice", "readwrite"); t.objectStore("voice").put(blob, id); t.oncomplete = ok; }));
  const voiceGet = (id) => db().then((d) => new Promise((ok) => { const r = d.transaction("voice").objectStore("voice").get(id); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); }));
  const voiceDel = (id) => db().then((d) => d.transaction("voice", "readwrite").objectStore("voice").delete(id)).catch(() => {});
  const voiceIds = (html) => [...String(html).matchAll(/data-v="([a-z0-9]+)"/gi)].map((m) => m[1]);
  let playing = null;
  async function playVoice(el) {
    if (playing) { playing.a.pause(); playing.el.classList.remove("on"); const same = playing.el === el; playing = null; if (same) return; }
    const blob = await voiceGet(el.dataset.v);
    if (!blob) { el.classList.add("gone"); return; }
    const a = new Audio(URL.createObjectURL(blob)); playing = { a, el };
    el.classList.add("on"); a.onended = () => { el.classList.remove("on"); playing = null; };
    a.play().catch(() => { el.classList.remove("on"); playing = null; });
  }

  // ---- the word page --------------------------------------------------------------------------------
  const wideOn = () => typeof Wide !== "undefined" && Wide.on;    // a laptop, a desktop, an iPad (wide.js, 24 Dec 2026)
  let cur = null;   // { view, body, e, key, sections, tab }
  function mount(view, body, e, sections) {
    clearPick();
    cur = { view, body, e, key: keyOf(e), sections, focus: null };
    if (typeof NoteDefs !== "undefined") NoteDefs.ready(forKey(cur.key));      // (their whole texts, so a tap opens them at once)
    const intro = body.querySelector(".dprose.intro");
    if (intro) paintIn(intro, "intro");
    const so = body.querySelector(".wdopen .body > .dprose");      // (wide: the summary standing open at the side, word.js)
    if (so) paintIn(so, sections[Number(so.closest(".sec2").dataset.i)][0]);
    card();
    pen();
    if (TOUCH) wirePick(view);
    // opened from My notes (#/word/<id>?n=<note>): the page glides to the deck with that note in front, once
    // (coming back to this page later keeps its own place)
    const want = new URLSearchParams(location.hash.split("?")[1] || "").get("n");
    if (want && !(history.state && history.state.nj)) {
      history.replaceState({ ...(history.state || {}), nj: 1 }, "");
      setTimeout(() => { if (live() && cur.e === e) jumpTo(want); }, 700);
    }
  }
  const live = () => cur && cur.view.isConnected;
  function paintSection(prose, title) { if (live() && cur.view.contains(prose)) paintIn(prose, title); }
  function repaint() {
    if (!live()) return;
    clearPick();
    const intro = cur.body.querySelector(".dprose.intro");
    if (intro) paintIn(intro, "intro");
    cur.body.querySelectorAll(".sec2.open .body > .dprose").forEach((p) => paintIn(p, cur.sections[Number(p.closest(".sec2").dataset.i)][0]));
    card(); pen();
  }
  // The pen by the "how to say it" button (drawn with the header, so the row fits it): a new journal
  // note; a dot on it when the word has notes.
  function pen() {
    const b = cur.view.querySelector(".hnote");
    if (!b) return;
    if (!b.wired) { b.wired = true; b.addEventListener("click", () => { tick(); edit(null); }); }
    b.classList.toggle("has", forKey(cur.key).length > 0);
  }
  // highlights: found again by their words (and the words around them), drawn as marks with a number
  function textNodes(root) {
    const nodes = []; let s = 0;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest(".nbadge") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    for (let n = w.nextNode(); n; n = w.nextNode()) { nodes.push({ n, s }); s += n.data.length; }
    return { nodes, text: nodes.map((x) => x.n.data).join("") };
  }
  function unpaint(root) {
    root.querySelectorAll(".nbadge").forEach((b) => b.remove());
    root.querySelectorAll("mark.nhl").forEach((m) => m.replaceWith(...m.childNodes));
  }
  function locate(text, n) {
    let best = -1, score = -1;
    for (let i = text.indexOf(n.quote); i >= 0; i = text.indexOf(n.quote, i + 1)) {
      let sc = 0;
      for (let k = 1; k <= n.pre.length && i - k >= 0 && text[i - k] === n.pre[n.pre.length - k]; k++) sc++;
      for (let k = 0; k < n.post.length && text[i + n.quote.length + k] === n.post[k]; k++) sc++;
      if (sc > score) { score = sc; best = i; }
    }
    return best;
  }
  const BLOCKY = /^(UL|OL|TABLE|TBODY|THEAD|TR)$/;
  function wrap(nodes, a, b, color, id) {
    const marks = [];
    for (const x of nodes) {
      const s = x.s, e = s + x.n.data.length;
      if (e <= a || s >= b || BLOCKY.test(x.n.parentNode.nodeName)) continue;
      let mid = x.n; const from = Math.max(a, s) - s, to = Math.min(b, e) - s;
      if (from > 0) mid = mid.splitText(from);
      if (to - from < mid.data.length) mid.splitText(to - from);
      const m = document.createElement("mark"); m.className = `nhl c-${color}`; m.dataset.n = id; m.dataset.press = "";
      mid.replaceWith(m); m.appendChild(mid); marks.push(m);
    }
    return marks;
  }
  function paintIn(root, where) {
    if (pick && pick.box === root) clearPick();
    unpaint(root);
    for (const n of numbered(cur.key).filter((x) => x.where === where)) {
      const { nodes, text } = textNodes(root);
      const i = locate(text, n);
      if (i < 0) continue;
      const ms = wrap(nodes, i, i + n.quote.length, n.color, n.id);
      if (!ms.length) continue;
      const b = document.createElement("span"); b.className = `nbadge c-${n.color}`; b.dataset.n = n.id; b.textContent = n.num; b.dataset.press = "0.86";
      b.setAttribute("role", "button"); b.setAttribute("aria-label", `Highlight ${n.num}: see its note`);
      ms[ms.length - 1].after(b);
    }
  }
  // tapping a highlight opens its note; its number shows the note in the card
  document.addEventListener("click", (ev) => {
    if (!live()) return;
    if (performance.now() - letGo < 400) return;       // that tap only let picked words go
    const b = ev.target.closest(".nbadge");
    if (b && cur.view.contains(b)) { ev.preventDefault(); tick(); return jumpTo(b.dataset.n); }
    const m = ev.target.closest("mark.nhl");
    if (m && cur.view.contains(m) && getSelection().isCollapsed) { const n = load().find((x) => x.id === m.dataset.n); if (n) { tick(); edit(n); } }
  });
  // a highlight's number in the meaning: the page glides to the deck, the deck slides to that note, it glows
  function jumpTo(id) {
    const card = cur.view.querySelector(".ncard"); if (!card) return;
    const en = card.querySelector(`.xd[data-n="${id}"]`); if (!en) return;
    const y = scrollY + card.getBoundingClientRect().top - innerHeight * 0.3;
    // (a laptop: the card stands beside the meaning and is mostly in sight already; then the page keeps still)
    const cb = card.getBoundingClientRect(), seen = wideOn() && cb.top >= 60 && cb.bottom <= innerHeight - (Wide.desk ? 10 : 110);
    if (!seen) scrollTo({ top: y, behavior: "smooth" });
    slideTo(card, en, true);
    // the ring comes once the page and the deck have stopped gliding (never mid-scroll), at most 1.2 s later
    en.classList.remove("flash");
    const t0 = performance.now(); let last = "", calm = 0;
    const settle = () => {
      if (!en.isConnected) return;
      const b = en.getBoundingClientRect(), k = `${Math.round(b.left)},${Math.round(b.top)}`;
      calm = k === last ? calm + 1 : 0; last = k;
      if (calm >= 4 || performance.now() - t0 > 1200) { void en.offsetWidth; en.classList.add("flash"); return; }
      requestAnimationFrame(settle);
    };
    requestAnimationFrame(settle);
  }

  // selecting words in the meaning: five colours, or Add note
  let bar = null, pending = null, selT = 0, hold = false, selBox = null;
  function containerOf(node) {
    const el = node.nodeType === 1 ? node : node.parentElement; if (!el || !cur.view.contains(el)) return null;
    const intro = el.closest(".dprose.intro"); if (intro) return { el: intro, where: "intro" };
    const p = el.closest(".sec2.open .body > .dprose"); if (p) return { el: p, where: cur.sections[Number(p.closest(".sec2").dataset.i)][0] };
    return null;
  }
  function idx(nodes, node, off) {
    if (node.nodeType === 3) { const x = nodes.find((y) => y.n === node); if (x) return x.s + off; }
    const r = document.createRange(); r.setStart(node, off);
    let i = 0;
    for (const x of nodes) { if (r.comparePoint(x.n, x.n.data.length) <= 0) i = x.s + x.n.data.length; else break; }
    return i;
  }
  document.addEventListener("selectionchange", () => {
    clearTimeout(selT);
    selT = setTimeout(() => {
      if (hold || pick) return;
      const s = getSelection();
      if (!live() || !s.rangeCount || s.isCollapsed || document.querySelector(".ned")) return hideBar();
      const r = s.getRangeAt(0), box = containerOf(r.commonAncestorContainer);
      if (!box) return hideBar();
      const { nodes, text } = textNodes(box.el);
      let a = idx(nodes, r.startContainer, r.startOffset), b = idx(nodes, r.endContainer, r.endOffset);
      while (a < b && /\s/.test(text[a])) a++;
      while (b > a && /\s/.test(text[b - 1])) b--;
      if (b - a < 2) return hideBar();
      pending = { where: box.where, quote: text.slice(a, b), pre: text.slice(Math.max(0, a - 32), a), post: text.slice(b, b + 32) };
      selBox = box.el;
      showBar(r);
    }, 140);
  });
  function showBar(r) {
    if (!bar) {
      bar = document.createElement("div"); bar.className = "nbar";
      bar.innerHTML = COLORS.map((c, i) => `<button class="c c-${c}${i ? "" : " on"}" data-c="${c}" aria-label="Highlight"></button>`).join("") + `<i class="sep"></i><button class="an">${sv(I.pen, 16)}Add note</button>`;
      document.body.appendChild(bar);
      bar.addEventListener("pointerdown", (ev) => { hold = true; ev.preventDefault(); });
      bar.addEventListener("click", (ev) => {
        const c = ev.target.closest("button"); hold = false;
        if (!c || !pending || !live()) return hideBar();
        tick(10);
        const n = add({ id: newId(), key: cur.key, word: cur.e.word, type: cur.e.type || "", kind: "h", color: c.dataset.c || "y", ...pending, html: "", created: Date.now(), updated: Date.now() });
        pending = null; clearPick(); getSelection().removeAllRanges(); hideBar(); repaint();
        // Safari keeps painting the old blue selection on the word boxes until the paragraph is laid out
        // afresh: hide it and show it again in the same moment (nothing shows), and keep the scroll where it was.
        if (selBox && selBox.isConnected) { const y = scrollY; selBox.style.display = "none"; void selBox.offsetHeight; selBox.style.display = ""; if (scrollY !== y) scrollTo(0, y); }
        if (c.classList.contains("an")) edit(n);
      });
      addEventListener("scroll", () => { if (bar && bar.classList.contains("show")) place(); }, { passive: true });
    }
    place(r); bar.classList.add("show");
  }
  function place(r) {
    let rs;
    if (pick) rs = pickLines().map((q) => { const br = pick.box.getBoundingClientRect(); return { left: q.l + br.left, right: q.r + br.left, top: q.t + br.top, bottom: q.b + br.top }; });
    else { const s = getSelection(); r = r || (s.rangeCount ? s.getRangeAt(0) : null); if (!r) return hideBar(); rs = [...r.getClientRects()].filter((x) => x.width > 0); }
    if (!rs.length) return;
    const f = rs[0], l = rs[rs.length - 1], w = bar.offsetWidth || 300, h = bar.offsetHeight || 48;
    const gap = pick ? 28 : 16;          // (clear of the handles' round ends)
    let top = l.bottom + gap, up = false;
    // (a bigger screen: within the page, clear of the side menu; a laptop has no bar at its foot to keep clear of)
    const wd = wideOn(), side = wd ? document.getElementById("app").getBoundingClientRect().left : 0, wide = wd ? document.documentElement.clientWidth : innerWidth;
    if (top + h > innerHeight - (wd && Wide.desk ? 20 : 96)) { top = f.top - h - gap; up = true; if (wd && top < 74) { top = Math.min(innerHeight - h - 20, Math.max(74, l.bottom + gap)); up = top < f.top; } }
    const ends = wd ? rs : [f, l];         // (wide lines: the middle of all the words picked)
    const cx = (Math.min(...ends.map((x) => x.left)) + Math.max(...ends.map((x) => x.right))) / 2, left = Math.max(side + 10, Math.min(wide - w - 10, cx - w / 2));
    bar.style.left = `${left}px`; bar.style.top = `${top}px`;
    bar.classList.toggle("up", up); bar.style.setProperty("--ax", `${Math.max(18, Math.min(w - 18, cx - left))}px`);
  }
  function hideBar() { if (bar) bar.classList.remove("show"); }

  // ---- touch screens: our own word picking ---------------------------------------------------------
  // iPhone put its own menu (Copy, Look Up, Translate) over the bar on every long press (owner, 19 Dec
  // 2026), and a page can't turn that menu off while its text is selectable. So on touch screens the
  // meaning isn't selectable: a long press picks the word under the finger (keep the finger down and
  // slide to take more), two handles stretch it word by word, and the bar shows under it.
  const TOUCH = matchMedia("(hover: none) and (pointer: coarse)").matches;
  if (TOUCH) document.documentElement.classList.add("ntouch");
  let pick = null, press = null, letGo = 0;
  const WORD = /[\p{L}\p{N}\p{M}]+(?:['’\-.][\p{L}\p{N}\p{M}]+)*/gu;
  function wordsIn(box) {
    const { nodes, text } = textNodes(box), br = box.getBoundingClientRect(), words = [];
    for (const m of text.matchAll(WORD)) {
      const rects = [];
      for (const q of rangeOf(nodes, m.index, m.index + m[0].length).getClientRects()) if (q.width > 0.5) rects.push({ l: q.left - br.left, t: q.top - br.top, r: q.right - br.left, b: q.bottom - br.top });
      if (rects.length) words.push({ a: m.index, b: m.index + m[0].length, rects });
    }
    return { nodes, text, words };
  }
  function rangeOf(nodes, a, b) {
    const r = document.createRange();
    const at = (i, end) => { for (const x of nodes) { const e = x.s + x.n.data.length; if (end ? i <= e : i < e) return [x.n, Math.max(0, i - x.s)]; } const z = nodes[nodes.length - 1]; return [z.n, z.n.data.length]; };
    const [sn, so] = at(a, false), [en, eo] = at(b, true);
    r.setStart(sn, so); r.setEnd(en, eo); return r;
  }
  // the word nearest a point on the screen (on its own line first); a long press must land on one
  function wordAt(W, box, x, y, strict) {
    const br = box.getBoundingClientRect(), bx = x - br.left, by = y - br.top;
    let best = -1, bd = Infinity;
    W.words.forEach((w, k) => {
      for (const q of w.rects) {
        const dx = bx < q.l ? q.l - bx : bx > q.r ? bx - q.r : 0, dy = by < q.t ? q.t - by : by > q.b ? by - q.b : 0;
        const d = dy * 3 + dx; if (d < bd) { bd = d; best = k; }
      }
    });
    return strict && bd > 16 ? -1 : best;
  }
  // the picked words as one band per line (from the text alone, so whole paragraphs don't fill in)
  function pickLines() {
    const { box, W } = pick, a = W.words[pick.k0].a, b = W.words[pick.k1].b, br = box.getBoundingClientRect(), out = [];
    for (const x of W.nodes) {
      const s = x.s, e = s + x.n.data.length; if (e <= a || s >= b) continue;
      const r = document.createRange(); r.setStart(x.n, Math.max(a, s) - s); r.setEnd(x.n, Math.min(b, e) - s);
      for (const q of r.getClientRects()) if (q.width > 0.5) out.push({ l: q.left - br.left, t: q.top - br.top, r: q.right - br.left, b: q.bottom - br.top });
    }
    out.sort((p, q) => p.t - q.t || p.l - q.l);
    const lines = [];
    for (const q of out) {
      const L = lines[lines.length - 1];
      if (L && Math.abs((q.t + q.b) - (L.t + L.b)) / 2 < Math.max(4, (L.b - L.t) / 3)) { L.l = Math.min(L.l, q.l); L.r = Math.max(L.r, q.r); L.t = Math.min(L.t, q.t); L.b = Math.max(L.b, q.b); }
      else lines.push({ ...q });
    }
    return lines;
  }
  function drawPick() {
    const { box } = pick;
    if (!pick.layer) {
      box.classList.add("npbox");
      pick.layer = document.createElement("div"); pick.layer.className = "npl in"; box.appendChild(pick.layer);
      setTimeout(() => pick && pick.layer && pick.layer.classList.remove("in"), 220);
      pick.hs = ["s", "e"].map((w) => {
        const h = document.createElement("b"); h.className = `nph ${w}`; h.setAttribute("aria-hidden", "true"); box.appendChild(h);
        h.addEventListener("touchstart", (ev) => grab(ev, w), { passive: false });
        h.addEventListener("touchmove", (ev) => { ev.preventDefault(); drag(ev.touches[0]); }, { passive: false });
        h.addEventListener("touchend", (ev) => { ev.preventDefault(); letDrag(); }, { passive: false });
        h.addEventListener("touchcancel", letDrag);
        return h;
      });
    }
    const ls = pickLines(); if (!ls.length) return;
    pick.layer.innerHTML = ls.map((q) => `<i style="left:${(q.l - 1).toFixed(1)}px;top:${q.t.toFixed(1)}px;width:${(q.r - q.l + 2).toFixed(1)}px;height:${(q.b - q.t).toFixed(1)}px"></i>`).join("");
    const f = ls[0], l = ls[ls.length - 1], [hs, he] = pick.hs;
    Object.assign(hs.style, { left: `${f.l}px`, top: `${f.t}px`, height: `${f.b - f.t}px` });
    Object.assign(he.style, { left: `${l.r}px`, top: `${l.t}px`, height: `${l.b - l.t}px` });
  }
  function clearPick() {
    if (!pick) return;
    const p = pick; pick = null;
    if (p.layer) p.layer.remove(); (p.hs || []).forEach((h) => h.remove()); p.box.classList.remove("npbox");
    hideBar();
  }
  // the bar for the picked words (the same note fields as a selection)
  function offer() {
    if (!pick) return;
    const { W } = pick, a = W.words[pick.k0].a, b = W.words[pick.k1].b;
    if (b - a < 2) return hideBar();
    pending = { where: pick.where, quote: W.text.slice(a, b), pre: W.text.slice(Math.max(0, a - 32), a), post: W.text.slice(b, b + 32) };
    selBox = null; showBar();
  }
  // a handle: the finger sits a little off the line, so the words follow the handle, not the fingertip
  let dragging = null, asF = 0;
  function grab(ev, which) {
    ev.preventDefault(); ev.stopPropagation(); if (!pick) return;
    const t = ev.touches[0], h = ev.currentTarget.getBoundingClientRect();
    dragging = { which, dy: (h.top + h.bottom) / 2 - t.clientY, x: t.clientX, y: t.clientY };
    ev.currentTarget.classList.add("on"); hideBar();
  }
  function drag(t) {
    if (!pick || !dragging) return;
    dragging.x = t.clientX; dragging.y = t.clientY;
    const k = wordAt(pick.W, pick.box, t.clientX, t.clientY + dragging.dy, false); if (k < 0) return;
    if (dragging.which === "s") pick.k0 = Math.min(k, pick.k1); else pick.k1 = Math.max(k, pick.k0);
    drawPick(); edge();
  }
  function letDrag() {
    if (!dragging) return; dragging = null; cancelAnimationFrame(asF);
    if (pick) { pick.hs.forEach((h) => h.classList.remove("on")); offer(); }
  }
  // near the top or bottom of the screen, the page scrolls on while a handle (or the finger) is held there
  function edge() {
    cancelAnimationFrame(asF);
    const y = dragging ? dragging.y : press && press.on ? press.y : null; if (y == null) return;
    const top = 120, bot = innerHeight - 110, v = y < top ? -Math.min(12, (top - y) / 5) : y > bot ? Math.min(12, (y - bot) / 5) : 0;
    if (!v) return;
    asF = requestAnimationFrame(() => {
      const y0 = scrollY; scrollBy(0, v); if (scrollY === y0) return;
      if (dragging) drag({ clientX: dragging.x, clientY: dragging.y }); else if (press && press.on) stretch(press.x, press.y);
    });
  }
  function stretch(x, y) {     // the finger still down after the long press: more words, either way
    if (!pick) return;
    const k = wordAt(pick.W, pick.box, x, y, false); if (k < 0) return;
    pick.k0 = Math.min(press.k, k); pick.k1 = Math.max(press.k, k); drawPick(); edge();
  }
  function wirePick(view) {
    if (view.__npick) return; view.__npick = true;
    view.addEventListener("touchstart", (ev) => {
      press = null;
      if (!live() || ev.touches.length !== 1 || ed || ev.target.closest(".nph, .nbadge, button")) return;
      const c = containerOf(ev.target); if (!c) return;
      const t = ev.touches[0];
      press = { x: t.clientX, y: t.clientY, c, on: false };
      press.timer = setTimeout(() => {
        if (!press || !live()) return;
        const W = wordsIn(c.el), k = wordAt(W, c.el, press.x, press.y, true);
        if (k < 0) { press = null; return; }
        clearPick();
        pick = { box: c.el, where: c.where, W, k0: k, k1: k };
        press.on = true; press.k = k; drawPick(); tick(10);
      }, 450);
    }, { passive: true });
    // (not passive: once a long press has picked a word, the finger's slide takes more words instead of scrolling)
    view.addEventListener("touchmove", (ev) => {
      if (!press) return;
      const t = ev.touches[0];
      if (!press.on) { if (Math.hypot(t.clientX - press.x, t.clientY - press.y) > 9) { clearTimeout(press.timer); press = null; } return; }
      if (ev.cancelable) ev.preventDefault();
      press.x = t.clientX; press.y = t.clientY; stretch(t.clientX, t.clientY);
    }, { passive: false });
    const up = (ev) => {
      if (!press) return;
      clearTimeout(press.timer); cancelAnimationFrame(asF);
      const was = press.on; press = null;
      if (was) { if (ev.cancelable) ev.preventDefault(); ev.stopPropagation(); offer(); }   // (no tap on a link under it)
    };
    view.addEventListener("touchend", up, { passive: false });
    view.addEventListener("touchcancel", up);
  }
  if (TOUCH) {
    // any other touch lets the picked words go (the bar and the handles keep them)
    document.addEventListener("touchstart", (ev) => {
      if (!pick || dragging || ev.target.closest(".nbar, .nph")) return;
      if (press && press.on) return;
      clearPick(); letGo = performance.now();
    }, { passive: true, capture: true });
    addEventListener("resize", () => { if (pick && !dragging) clearPick(); });
  }

  // ---- the card -------------------------------------------------------------------------------------
  function card() {
    let el = cur.body.querySelector(".ncard");
    if (!el) {
      el = document.createElement("div"); el.className = "ncard";
      const slot = cur.body.querySelector(".nslot");
      if (slot) slot.appendChild(el); else cur.body.prepend(el);
      el.addEventListener("click", onCard);
    }
    drawCard(el);
  }
  // The card is a deck (owner's pick C, 20 Dec 2026): under the My notes row the notes sit side by side as
  // small cards in their own colour, newest first, that the finger swipes through; a "+ New note" card ends
  // the row and dots under it show where you are. Each card fills the row (one per swipe). Every card is the same height, so long notes never make
  // the page long: a note's end fades out, and a tap opens the whole note.
  const notesOf = () => forKey(cur.key).sort((a, b) => b.created - a.created);
  function deckCard(n) {
    const c = n.kind === "h" ? n.color : "j";
    const tag = n.kind === "h" ? `<i class="tag">Highlight ${n.num}</i>` : `<i class="tag">Journal</i>`;
    const body = n.html ? `<div class="tx nrich">${n.html}</div>` : n.kind === "h" ? "" : `<div class="tx empty">Empty note</div>`;
    // (.xd is the swipe's still slot; its .xc is the card you see, and the one that dips under the finger: a card
    //  that shrank itself moved the row's snap point, the row slid 5 px and the press let go at once)
    return `<div class="xd c-${c}" data-n="${n.id}" data-press="0.97" data-press-el=".xc" role="listitem"><div class="xc"><div class="dd">${day(n.created)} ${tag}</div>
      <div class="xb">${n.kind === "h" ? `<div class="qq">“${escH(n.quote)}”</div>` : ""}${body}</div></div></div>`;
  }
  // A long note's card holds only its start: laying out every word of every note made the word page stutter as it
  // opened (owner, 23 Dec 2026). The rest waits here, and comes in whole if the card has room for more after all
  // (a taller card, smaller letters, a turned phone).
  const waiting = new WeakMap();
  function shorten(tx) {
    if (tx.textContent.length < 1300) return;
    const kids = [...tx.childNodes]; let len = 0, first = false, i = 0;
    for (; i < kids.length; i++) {
      const k = kids[i], t = k.textContent;
      if (k.nodeType !== 1 || !BLOCK.test(k.tagName)) return;                // (loose words: left whole)
      len += t.length; if (t.trim() && !/^H\d$/.test(k.tagName)) first = true;
      if (first && len >= 900) break;                                        // (its whole first paragraph, always)
    }
    if (i >= kids.length - 1) return;
    const rest = document.createDocumentFragment(); rest.append(...kids.slice(i + 1));
    waiting.set(tx, rest); room.observe(tx);
  }
  const dress = (tx) => { relink(tx); markTa(tx); tx.querySelectorAll(".nvo").forEach((v) => (v.dataset.press = "0.94")); };   // (a voice note's chip presses, not its card)
  function fill(tx) {
    const rest = waiting.get(tx); if (!rest) return;
    if (tx.getBoundingClientRect().bottom >= tx.closest(".xb").getBoundingClientRect().bottom + 60) return;
    waiting.delete(tx); room.unobserve(tx); tx.append(rest); dress(tx);
  }
  const room = new ResizeObserver((es) => es.forEach(({ target: tx }) => (tx.isConnected ? fill(tx) : room.unobserve(tx))));
  function drawCard(el) {
    numbered(cur.key);
    const all = notesOf();
    const h = all.filter((n) => n.kind === "h").length, j = all.length - h;
    if (!all.length) {
      el.className = "ncard nempty";
      el.innerHTML = `<div class="nhd" data-press="0.975"><span class="ic">${sv(I.book, 18)}</span><span class="tt">My notes<small>${wideOn() ? "Select words in the meaning to highlight them, or write a note of your own" : "Highlight words above, or write your own"}</small></span><button class="add">+ Add</button></div>`;
      return;
    }
    // the deck keeps its place when it is drawn again (a note saved, a sync): the same note stays in front
    const old = el.querySelector(".xrow");
    const front = cur.focus || (old && old.scrollLeft > 4 ? frontId(old) : null);
    el.className = "ncard ndeck";
    const sub = [h ? `${h} highlight${h > 1 ? "s" : ""}` : "", j ? `${j} journal note${j > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ");
    el.innerHTML = `<div class="nhd"><span class="ic">${sv(I.book, 18)}</span><span class="tt">My notes<small>${sub}</small></span>
      ${wideOn() && all.length > 1 ? `<span class="xnav"><button data-go="-1" aria-label="The note before">${sv(I.back, 17, 2.4)}</button><button data-go="1" aria-label="The next note">${sv(I.back, 17, 2.4)}</button></span>` : ""}<button class="add" aria-label="Write a note">+ Add</button></div>
      <div class="xrow" role="list" aria-label="Your notes">${all.map(deckCard).join("")}<div class="xd xnew" data-press="0.97" data-press-el=".xc" role="button"><div class="xc">${sv(I.plus, 20, 2.4)}<span>New note</span><small>Write anything about ${escH(cur.e.word)}</small></div></div></div>
      ${all.length > 1 ? `<div class="xdots" aria-hidden="true">${all.map(() => "<i></i>").join("")}</div>` : ""}`;
    el.querySelectorAll(".nrich").forEach((tx) => { shorten(tx); dress(tx); });
    const row = el.querySelector(".xrow");
    // Every card shows at least its note's whole first paragraph, however many lines (owner, 20 Dec 2026): the deck
    // grows as tall as the longest first paragraph needs (the cards stay one height, "+ New note" too); what comes
    // after it still fades out at the foot, and a tap opens the whole note.
    const fit1 = () => {
      const cards = [...row.querySelectorAll(".xd")];
      cards.forEach((c) => (c.style.height = ""));
      const base = cards[0] ? cards[0].getBoundingClientRect().height : 0;
      let need = 0;
      for (const c of row.querySelectorAll(".xd[data-n]")) {
        const xb = c.querySelector(".xb"), tx = xb && xb.querySelector(".tx.nrich");
        if (!tx || !tx.textContent.trim()) continue;
        // its first paragraph: the first block with words in it (a title above it comes too); a note written as one
        // run of text, with no blocks, is all one paragraph
        let end = tx;
        const kids = [...tx.childNodes].filter((k) => k.nodeType === 1 ? k.tagName !== "BR" : k.nodeValue.trim());
        if (kids.length && kids[0].nodeType === 1 && /^(P|DIV|BLOCKQUOTE|UL|OL|H1|H2|H3|PRE)$/.test(kids[0].tagName)) {
          for (const b of kids) {
            if (b.nodeType !== 1 || !b.textContent.trim()) continue;
            end = b; if (!/^(H1|H2|H3)$/.test(b.tagName)) break;
          }
          if (/^(UL|OL)$/.test(end.tagName) && end.querySelector("li")) end = end.querySelector("li");
        }
        const top = c.getBoundingClientRect().top, eb = end.getBoundingClientRect().bottom;
        const more = waiting.has(tx) || tx.getBoundingClientRect().bottom > eb + 1 || tx.scrollHeight > tx.clientHeight + 1;
        need = Math.max(need, Math.ceil(eb - top + (more ? 46 : 12)));       // (46: under it, the fade's room)
      }
      if (need > base + 1) cards.forEach((c) => (c.style.height = need + "px"));
      row.querySelectorAll(".tx.nrich").forEach(fill);
      row.querySelectorAll(".xb").forEach((b) => b.classList.toggle("ovf", b.scrollHeight > b.clientHeight + 2));
    };
    fit1();
    if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => { if (el.isConnected) fit1(); });
    // "+ New note" is the next swipe, never beside the note in front (owner, 20 Dec 2026): it fades in as it slides
    // into view, full once it is half way in
    const nw = row.querySelector(".xnew");
    const fadeNew = () => {
      const r = row.getBoundingClientRect(), b = nw.getBoundingClientRect();
      const f = Math.max(0, Math.min(b.right, r.right) - Math.max(b.left, r.left)) / (b.width || 1);
      const o = Math.max(0, Math.min(1, (f - .05) / .45));
      nw.style.opacity = o.toFixed(3); nw.style.pointerEvents = o < .5 ? "none" : "";
    };
    fadeNew(); requestAnimationFrame(fadeNew);
    row.addEventListener("scroll", () => { dots(el); fadeNew(); }, { passive: true });
    const f = front && row.querySelector(`.xd[data-n="${front}"]`);
    if (f) slideTo(el, f, false);
    dots(el, true);
    // (the note just written comes back in front, quite still: no pop, owner 20 Dec 2026 "the notes card jiggles")
    cur.focus = null;
  }
  // the note whose card is in front (at the row's left edge)
  function frontId(row) {
    const cs = row.querySelectorAll(".xd[data-n]"); let best = null, d = 1e9;
    const x = row.getBoundingClientRect().left + 12;
    cs.forEach((c) => { const k = Math.abs(c.getBoundingClientRect().left - x); if (k < d) { d = k; best = c.dataset.n; } });
    return best;
  }
  function slideTo(el, card, smooth) {
    const row = el.querySelector(".xrow"); if (!row) return;
    const left = Math.max(0, Math.min(row.scrollWidth - row.clientWidth, card.offsetLeft - 12));
    if (smooth) row.scrollTo({ left, behavior: "smooth" }); else row.scrollLeft = left;
  }
  // the dots: one per note, the one in front is a longer pill. Past seven notes only a window of seven shows,
  // its end dots smaller, so a long deck still reads as "more this way".
  function dots(el, now) {
    const row = el.querySelector(".xrow"), d = el.querySelector(".xdots"); if (!row || !d) return;
    const cs = row.querySelectorAll(".xd[data-n]"), n = cs.length; if (n < 2) return;
    const step = cs[1].offsetLeft - cs[0].offsetLeft || 1;
    let i = Math.round(row.scrollLeft / step);
    if (row.scrollLeft >= row.scrollWidth - row.clientWidth - 2) i = n - 1;
    i = Math.max(0, Math.min(n - 1, i));
    if (d.dataset.i === String(i)) return;
    if (now) d.classList.add("now");
    d.dataset.i = i;
    const W = 7, s0 = n <= W ? 0 : Math.max(0, Math.min(n - W, i - 3)), s1 = s0 + Math.min(n, W) - 1;
    const go = el.querySelectorAll(".xnav button"); if (go.length) go[0].disabled = i <= 0;
    [...d.children].forEach((x, k) => {
      x.className = k === i ? "on" : k < s0 || k > s1 ? "gone" : (k === s0 && s0 > 0) || (k === s1 && s1 < n - 1) ? "sm" : "";
    });
    if (now) requestAnimationFrame(() => d.classList.remove("now"));
  }
  function onCard(ev) {
    const el = ev.currentTarget;
    if (ev.target.closest(".add")) { tick(); return edit(null); }
    const go = ev.target.closest(".xnav button");             // a mouse's way through the deck (wide screens)
    if (go) {
      const cs = [...el.querySelectorAll(".xd")], row = el.querySelector(".xrow"), step = cs[1].offsetLeft - cs[0].offsetLeft || 1;
      const to = cs[Math.max(0, Math.min(cs.length - 1, Math.round(row.scrollLeft / step) + Number(go.dataset.go)))];
      tick(6); if (to) slideTo(el, to, true); return;
    }
    if (ev.target.closest(".nhd")) { if (el.classList.contains("nempty")) { tick(6); edit(null); } return; }
    if (ev.target.closest(".xnew")) { tick(); return edit(null); }
    if (ev.target.closest("a")) return;                      // a linked word or a web link: follow it
    const v = ev.target.closest(".nvo"); if (v) { ev.preventDefault(); return playVoice(v); }
    const en = ev.target.closest(".xd[data-n]"); if (!en) return;
    const n = load().find((x) => x.id === en.dataset.n); if (!n) return;
    const li = ev.target.closest(".nchk > li");
    if (li && ev.clientX - li.getBoundingClientRect().left < 30) {   // a checklist's circle: tick it here
      const i = [...en.querySelectorAll(".nchk > li")].indexOf(li);
      li.dataset.done = li.dataset.done === "1" ? "0" : "1"; tick(6);
      // (in the note as it is kept: the card may hold only its start)
      const tickIn = (html) => {
        const all = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html").body.firstChild, it = all.querySelectorAll(".nchk > li")[i];
        if (!it) return;
        it.dataset.done = li.dataset.done;
        if (isDef(n)) saveDef(n, clean(all.innerHTML)); else { n.html = clean(all.innerHTML); save(n); }
      };
      if (isDef(n)) NoteDefs.text(n).then((t) => t != null && tickIn(t)); else tickIn(n.html);
      return;
    }
    tick(); edit(n);
  }

  // ---- Editor 2, "Wordly paper" ---------------------------------------------------------------------
  let ed = null, opening = null;
  // the open note takes the word page's colours at this hour (its background and its ink), so it looks as its card does
  // there (owner, 25 Dec 2026)
  function pageHue(el) {
    const v = [...document.querySelectorAll("#app > .view")].reverse().find((x) => x.style.getPropertyValue("--phink") && x.style.getPropertyValue("--pg0"));
    document.documentElement.style.setProperty("--nedbg", v ? v.style.getPropertyValue("--pg1") : "");
    if (!v) return;
    for (const k of ["--pg0", "--pg1", "--pg2", "--phink"]) el.style.setProperty(k, v.style.getPropertyValue(k));
    el.classList.add("hue");
  }
  // A long definition's whole text, before the editor opens. Here already (nearly always): at once. Still in the cloud:
  // the paper comes up with the word's letters at play and a fact to read, and the writing takes their place (owner, 25 Dec 2026).
  function openDef(n) {
    if (opening) return;
    const e = cur.e, page = cur, me = opening = { on: true };
    let paper = null;
    const shut = () => {
      if (!paper) return; const p = paper; paper = null; p.stop && p.stop(); document.documentElement.classList.remove("ned-open");
      p.el.animate(wideOn() ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: "none" }, { transform: "translate3d(0, 100%, 0)" }], { duration: 300, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }).onfinish = () => p.el.remove();
    };
    const leave = () => { if (opening === me) opening = null; me.on = false; shut(); };
    const wait = setTimeout(() => {
      if (!me.on || cur !== page || !live()) return leave();
      const el = document.createElement("div");
      el.className = "ned nedwait"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", `Note on ${e.word}`);
      el.innerHTML = `<div class="ned-top"><button class="ned-bk" aria-label="Close">${sv(I.back, 22, 2.4)}</button><span class="ned-w"><b>${escH(e.word)}</b><small>Journal · ${day(n.created)}</small></span></div><div class="ned-sc"><div class="ned-paper">${Word.loadingBody({ word: e.word })}</div></div>`;
      pageHue(el); document.body.appendChild(el); document.documentElement.classList.add("ned-open");
      el.animate(wideOn() ? [{ opacity: 0, transform: "translate3d(0, 34px, 0)" }, { opacity: 1, transform: "none" }] : [{ transform: "translate3d(0, 100%, 0)" }, { transform: "none" }], { duration: wideOn() ? 300 : 420, easing: "cubic-bezier(.2, 0, 0, 1)" });
      el.querySelector(".ned-bk").onclick = () => { tick(6); leave(); };
      paper = { el, stop: Word.runLoading(el.querySelector(".dload")) };
      addEventListener("hashchange", leave, { once: true });
    }, 90);
    NoteDefs.need(n, () => me.on && cur === page && live()).then((t) => {
      clearTimeout(wait);
      if (!me.on || t == null || cur !== page || !live()) return leave();
      opening = null; me.on = false;
      const now = load().find((x) => x.id === n.id), p = paper; if (!now) return shut();
      removeEventListener("hashchange", leave);
      if (p) { paper = null; p.stop && p.stop(); }
      edit(now, t, !!p);
      if (p) setTimeout(() => p.el.remove(), 280);                         // (the same paper, now with its writing)
    }, () => { clearTimeout(wait); leave(); });
  }
  function edit(n, given, still) {
    if (ed || !live()) return;
    hideBar();
    if (n && isDef(n) && given == null) { given = NoteDefs.whole(n); if (given == null) return openDef(n); }
    let kept = n ? (given != null ? given : n.html) : "";                  // (the note's whole writing, as last kept)
    const e = cur.e, isNew = !n;
    if (!n) n = { id: newId(), key: cur.key, word: e.word, type: e.type || "", kind: "j", html: "", created: Date.now(), updated: Date.now() };
    const num = n.kind === "h" ? (numbered(cur.key).find((x) => x.id === n.id) || {}).num : 0;
    const pic = typeof Painted !== "undefined" && Painted.pic ? Painted.pic(e.word) : null;
    const sub = n.kind === "h" ? `Highlight · ${day(n.created)}` : `${isNew ? "New note" : "Journal"} · ${day(n.created)}`;
    const el = document.createElement("div");
    el.className = "ned"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", `Note on ${e.word}`);
    el.innerHTML = `<div class="ned-top"><button class="ned-bk" aria-label="Done">${sv(I.back, 22, 2.4)}</button>
        <span class="ned-th"${pic ? ` style="background-image:url(data/pics/${pic[0]}.webp)"` : ""}>${pic ? "" : escH(e.word.slice(0, 1))}</span>
        <span class="ned-w"><b>${escH(e.word)}</b><small>${sub}</small></span><button class="ned-del" aria-label="${n.kind === "h" ? "Remove highlight" : "Delete note"}">${sv(I.trash, 20, 1.9)}</button><button class="ned-done">Done</button></div>
      <div class="ned-sc"><div class="ned-paper c-${n.kind === "h" ? n.color : "j"}">
        ${n.kind === "h" ? `<div class="ned-q c-${n.color}"><span class="qbar"></span><div><div class="k">Highlight ${num}</div><div class="s">“${escH(n.quote)}”</div></div></div>` : ""}
        <div class="ned-doc nrich" contenteditable="true" spellcheck="true" data-ph="${n.kind === "h" ? "Add a note to this highlight" : `Write anything about ${escH(e.word)}`}">${kept}</div></div>
        <div class="ned-pad"></div></div>
      <div class="ned-fb"><div class="r"><button class="b sel" data-p="style" aria-label="Text style"><span class="sl">Body</span>${sv(I.down, 16)}</button><i class="sp"></i>
          <button class="b" data-x="bold" style="font-weight:700">B</button><button class="b" data-x="italic" style="font-style:italic">I</button>
          <button class="b" data-x="underline" style="text-decoration:underline">U</button><button class="b" data-x="strikeThrough" style="text-decoration:line-through">S</button><i class="sp"></i>
          <button class="b" data-p="ink" aria-label="Text color"><span class="cdot"></span></button><button class="b" data-p="hl" aria-label="Highlight">${sv(I.marker, 20)}</button></div>
        <div class="r"><button class="b" data-x="insertUnorderedList" aria-label="Bullets">${sv(I.bul, 21)}</button><button class="b" data-x="insertOrderedList" aria-label="Numbers">${sv(I.num, 21)}</button>
          <button class="b" data-a="check" aria-label="Checklist">${sv(I.check, 21)}</button><button class="b" data-a="quote" aria-label="Quote">${sv(I.quote, 21)}</button>
          <button class="b" data-p="add" aria-label="Add">${sv(I.plus, 22, 2.2)}</button><button class="b" data-a="wordlink" aria-label="Link a word">${sv(I.word, 20)}</button>
          <button class="b" data-x="outdent" aria-label="Outdent">${sv(I.outd, 20)}</button><button class="b" data-x="indent" aria-label="Indent">${sv(I.ind, 20)}</button>
          <button class="b" data-x="undo" aria-label="Undo">${sv(I.undo, 20)}</button></div></div>`;
    pageHue(el);
    document.body.appendChild(el);
    document.documentElement.classList.add("ned-open");
    const doc = el.querySelector(".ned-doc"), fb = el.querySelector(".ned-fb"), sc = el.querySelector(".ned-sc");
    relink(doc);
    // a long word gets smaller letters, so it shows whole beside the bin and Done
    // (a long phrase takes two lines)
    const wb = el.querySelector(".ned-w b"), wr = document.createRange(); wr.selectNodeContents(wb);
    const over = () => wr.getBoundingClientRect().width > wb.getBoundingClientRect().width;
    for (let f = 20; f >= 14 && over(); f--) wb.style.fontSize = `${f}px`;
    if (over()) wb.classList.add("two");
    ed = { el, n, doc, isNew, saved: null, sheet: null, sy: scrollY, get kept() { return kept; }, keep(h) { kept = h; if (isDef(n)) saveDef(n, h); else { n.html = h; save(n); } } };
    const me = ed;
    // A new note starts with the keyboard up. iPhone shows the keyboard only inside the tap, but the
    // writing is still sliding up from below the screen then, and iPhone scrolled the whole page up to
    // find it, hiding the writing above the screen (owner, 19 Dec 2026). So a hidden field near the top
    // takes the keyboard now, and the writing takes it over once it has slid into place.
    const writeNow = isNew || (n.kind === "h" && !n.html);
    if (writeNow) {
      const px = document.createElement("input");
      px.className = "ned-px"; px.tabIndex = -1; px.setAttribute("aria-hidden", "true"); px.autocomplete = "off";
      document.body.appendChild(px); px.focus({ preventScroll: true }); ed.px = px;
    }
    // (a bigger screen: the sheet of paper lifts into place, it doesn't travel up the whole window)
    el.animate(still ? [{ opacity: 0 }, { opacity: 1 }] : wideOn() ? [{ opacity: 0, transform: "translate3d(0, 34px, 0)" }, { opacity: 1, transform: "none" }] : [{ transform: "translate3d(0, 100%, 0)" }, { transform: "none" }], { duration: still ? 260 : wideOn() ? 300 : 420, easing: "cubic-bezier(.2, 0, 0, 1)" }).onfinish = () => {
      if (!ed || ed.el !== el || !ed.px) return;
      const px = ed.px; ed.px = null;
      if (document.activeElement === px) { doc.focus({ preventScroll: true }); caretEnd(doc); }
      px.remove(); fit();
    };
    try { history.pushState({ ned: 1 }, ""); ed.pushed = true; } catch { /* fine */ }
    // like every sheet, it goes when pulled down by its top bar
    if (typeof Settings !== "undefined" && Settings.swipeClose) Settings.swipeClose(el, () => close(), { only: ".ned-top", vertical: true });

    let t = 0;
    const store = () => {
      const html = clean(doc.innerHTML);
      if (html === kept) return;
      if (n.kind === "j" && !plain(html) && !voiceIds(html).length) { kept = html; if (!isDef(n)) n.html = html; if (load().includes(n)) remove(n); return; }
      me.keep(html);
    };
    // Each new line is a paragraph (<p>), and the first line typed into an empty note becomes one too, so
    // every line has the same gap under it, the one the meaning uses.
    document.execCommand("defaultParagraphSeparator", false, "p");
    // The slanting face and the reader's size and spacing, as plain values: given as CSS variables, Safari copied them onto the words of
    // every line made into a list (spans with font-family: var(...)).
    if (typeof Settings !== "undefined" && Settings.reading) {
      const rd = Settings.reading();
      const wz = wideOn() ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--wz")) || 1 : 1;     // (letters as big as the page's own: wide.css)
      const LH = Math.min(rd.font.lh * rd.line, 1.45).toFixed(4);   // (letters and lines as on the note's card, notes.css; owner, 25 Dec 2026)
      Object.assign(doc.style, { fontFamily: SLANT, fontSize: `${+(rd.size * wz * (wideOn() ? .92 : .94)).toFixed(2)}px`, lineHeight: LH });
      doc.style.setProperty("--nlh", LH);   // (Tamil paragraphs: a touch more, notes.css .nta)
      if (rd.letter) doc.style.letterSpacing = `${rd.letter}em`;
      if (rd.word) doc.style.wordSpacing = `${rd.word}px`;
    }
    // (a new note with nothing in it yet has nothing to delete: its bin comes in with the first word)
    const bin = el.querySelector(".ned-del");
    const blank = () => { const b = !doc.textContent.trim() && !doc.querySelector("li, table, hr, .nvo, .nwl"); doc.classList.toggle("blank", b); bin.classList.toggle("off", b && n.kind === "j"); };
    const para = () => {
      const s = getSelection(); if (!s.rangeCount || !s.isCollapsed) return;
      let x = s.anchorNode; if (!x || x === doc || !doc.contains(x)) return;
      while (x.parentNode !== doc) x = x.parentNode;
      if (x.nodeType === 3 ? x.data.trim() : x.nodeType === 1 && !BLOCK.test(x.nodeName)) document.execCommand("formatBlock", false, "p");
    };
    markTa(doc);
    doc.addEventListener("input", (ev) => { if (!ev.isComposing) para(); markTa(doc); blank(); clearTimeout(t); t = setTimeout(store, 350); fit(); reveal(); });
    doc.addEventListener("compositionend", () => setTimeout(para, 0));
    blank();
    // Pasted text comes in plain, a paragraph for each line, with no blank lines between (they made big
    // gaps, owner 20 Dec 2026); its own fonts and colours are left behind. Format symbols in it (**bold**,
    // ## heading, - bullet, → example …) come in as the real thing (owner, 23 Dec 2026; notemd.js).
    doc.addEventListener("paste", (ev) => {
      ev.preventDefault();
      const t0 = ((ev.clipboardData || window.clipboardData).getData("text/plain") || "").replace(/\r\n?/g, "\n");
      const lines = t0.split("\n").map((x) => x.replace(/[ \t\u00a0]+/g, " ").trim()).filter(Boolean);
      if (!lines.length) return;
      if (pasteMarks(t0, lines.length)) return;
      // into an empty note, or loose words at the top: a paragraph first, so the first line gets one too
      if (!doc.firstChild) { doc.innerHTML = "<p><br></p>"; const r = document.createRange(); r.setStart(doc.firstChild, 0); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      else para();
      document.execCommand("insertText", false, lines.join("\n"));
    });
    doc.addEventListener("click", (ev) => {
      const li = ev.target.closest(".nchk > li");
      if (li && ev.clientX - li.getBoundingClientRect().left < 30) { ev.preventDefault(); li.dataset.done = li.dataset.done === "1" ? "0" : "1"; tick(6); store(); return; }
      const v = ev.target.closest(".nvo"); if (v) { ev.preventDefault(); return playVoice(v); }
      const a = ev.target.closest("a.nwl"); if (a) { ev.preventDefault(); close(() => { location.hash = a.getAttribute("href"); }); }
    });
    // the tools: a press keeps the writing's place (and the keyboard up)
    fb.addEventListener("pointerdown", (ev) => { if (ev.target.closest("button")) ev.preventDefault(); keep(); });
    fb.addEventListener("click", (ev) => {
      if (ev.target.closest(".ned-pop")) { const k = ev.target.closest("[data-b], [data-f], [data-c], [data-h], [data-go]"); if (k) popPick(k); return; }
      const b = ev.target.closest("button"); if (!b) return;
      tick(6);
      if (b.dataset.p) return openPop(b, b.dataset.p);
      closePop();
      if (b.dataset.x) { restore(); document.execCommand(b.dataset.x, false, null); }
      else act(b.dataset.a);
      after();
    });
    // a tap anywhere else closes the card (and goes on writing); not while a voice note is recording
    el.addEventListener("pointerdown", (ev) => { if (ed && ed.pop && !ev.target.closest(".ned-pop, .ned-fb") && !(ed.pop.rec && ed.pop.rec.on)) closePop(); }, true);
    const after = () => { store(); state(); };
    function state() {
      for (const b of fb.querySelectorAll("[data-x]")) if (/bold|italic|underline|strikeThrough/.test(b.dataset.x)) b.classList.toggle("on", document.queryCommandState(b.dataset.x));
      const blk = blockTag();
      fb.querySelector(".sl").textContent = { h1: "Heading", h2: "Subheading", blockquote: "Quote" }[blk] || "Body";
    }
    document.addEventListener("selectionchange", ed.onsel = () => { if (ed && document.activeElement === doc) state(); });
    // The editor always fills just the part of the screen above the keyboard (Safari's visual viewport),
    // so the page under it never shows and the tools sit right on the keyboard. iPhone slides the whole
    // screen up when the keyboard opens over a lower line; following that slide keeps the top in place.
    const vv = window.visualViewport;
    function fit() {
      if (!ed || ed.el !== el) return;
      const vh = innerHeight, h = vv ? Math.round(vv.height) : vh, top = vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;
      el.style.top = `${top}px`; el.style.height = `${h}px`;
      el.style.setProperty("--below", `${Math.max(0, vh - h)}px`);      // from the editor's foot to the screen's
      el.classList.toggle("kb", vh - h > 80);
      el.classList.toggle("typing", document.activeElement === doc || !!ed.sheet);
    }
    let fr = 0;
    const refit = () => { fit(); cancelAnimationFrame(fr); fr = requestAnimationFrame(reveal); };
    ed.fit = refit;
    if (vv) { vv.addEventListener("resize", refit); vv.addEventListener("scroll", refit); }
    doc.addEventListener("focus", () => { fit(); setTimeout(refit, 350); });
    // the keyboard put away (iPhone's tick): the tools go, and their card with them
    doc.addEventListener("blur", () => setTimeout(() => { fit(); if (ed && ed.el === el && document.activeElement !== doc && ed.pop && !(ed.pop.rec && ed.pop.rec.on)) closePop(true); }, 60));
    fit();
    // keep the caret in sight: under the top bar and above the tools
    function reveal() {
      if (!ed || ed.el !== el || document.activeElement !== doc) return;
      const s = getSelection(); if (!s.rangeCount || !doc.contains(s.focusNode)) return;
      const r = caretBox(s); if (!r) return;
      const L = el.getBoundingClientRect(), y0 = r.top - L.top, y1 = r.bottom - L.top;
      const lo = sc.offsetTop + 10, hi = wideOn() ? el.clientHeight - 28 : (el.classList.contains("typing") ? fb.offsetTop + (ed.pop ? ed.pop.offsetTop : 0) : el.clientHeight) - 14;
      const by = y1 > hi ? y1 - hi : y0 < lo ? y0 - lo : 0;
      if (by) sc.scrollTop += by;          // at once (a smooth scroll started on every key fell behind the typing)
    }

    // The bin sits in the top bar, in sight however long the note is (owner, 23 Dec 2026: at the note's foot it was
    // a long way down). One tap: the note goes, and an Undo pill brings it back.
    bin.onclick = () => { clearTimeout(t); store(); tick(14); const was = load().includes(n); if (was) { n.back = kept; remove(n); } n.gone = true; close(); if (was) undoPill(n); };
    // a keyboard's Esc puts away what is open: a tool's card, a picker, then the note itself
    // (heard on the whole page: a note only being read holds no cursor, so the key would not reach it)
    if (wideOn()) document.addEventListener("keydown", function esc(ev) {
      if (!ed || ed.el !== el || !el.isConnected) return document.removeEventListener("keydown", esc, true);
      if (ev.key !== "Escape" || ev.isComposing) return;
      ev.preventDefault(); ev.stopPropagation();
      if (ed.pop) return closePop(); const dim = ed.sheet && el.querySelector(".ned-dim"); if (dim) return dim.click();
      document.removeEventListener("keydown", esc, true); close();
    }, true);
    el.querySelector(".ned-done").onclick = () => close();
    el.querySelector(".ned-bk").onclick = () => close();
    ed.store = store; ed.fb = fb; ed.after = after; ed.reveal = reveal;
  }
  // Pasted text with format symbols goes in as real formatting. True when it did (plain text goes in the plain way).
  function pasteMarks(text, count) {
    if (typeof NoteMd === "undefined") return false;
    const html = NoteMd.fromText(text); if (html == null) return false;
    const doc = ed.doc, s = getSelection(); if (!s.rangeCount || !doc.contains(s.anchorNode)) return false;
    if (!s.isCollapsed) document.execCommand("delete");
    const box = document.createElement("div"); box.innerHTML = html;
    const top = () => { let x = s.anchorNode; while (x && x !== doc && x.parentNode !== doc) x = x.parentNode; return x === doc ? null : x; };
    let at = top();
    // a few words into the middle of a line: just the words, bold and all
    if (count === 1 && box.children.length === 1 && box.firstChild.tagName === "P" && at && at.textContent.trim()) {
      document.execCommand("insertHTML", false, `${/^ /.test(text) ? "&nbsp;" : ""}${box.firstChild.innerHTML}${/ $/.test(text) ? "&nbsp;" : ""}`); return true;
    }
    // Whole lines: they go in as blocks of their own after the line the caret is in (an empty line gives way to
    // them). Put in through the editor's own insertHTML, so Undo takes them out again.
    if (at && at.textContent.trim()) {
      if (/^(UL|OL|TABLE)$/.test(at.nodeName)) { const p = document.createElement("p"); p.appendChild(document.createElement("br")); at.after(p); const c = document.createRange(); c.setStart(p, 0); s.removeAllRanges(); s.addRange(c); }
      else document.execCommand("insertParagraph");
      at = top();
    }
    document.execCommand("insertHTML", false, html);
    return true;
  }
  // "Note deleted · Undo": the lists' own pill (a bar counts down), over whatever page is showing
  let pill = null;
  function undoPill(n) {
    if (pill) pill.end();
    const u = document.createElement("div"); u.className = "undo nundo"; u.setAttribute("role", "status");
    u.innerHTML = `<span>${n.kind === "h" ? "Highlight removed" : "Note deleted"}</span><button>Undo</button><i class="cd"></i>`;
    document.body.appendChild(u);
    u.animate([{ transform: "translate(-50%, 160%)", opacity: 0 }, { transform: "translate(-50%, 0)", opacity: 1 }], { duration: 320, delay: 180, easing: "cubic-bezier(.2,0,0,1)", fill: "backwards" });
    u.querySelector(".cd").animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: 6000, delay: 180, fill: "forwards" });
    const out = () => { u.animate([{ transform: "translate(-50%, 0)", opacity: 1 }, { transform: "translate(-50%, 160%)", opacity: 0 }], { duration: 240, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }).onfinish = () => u.remove(); };
    const me = pill = { end: () => { clearTimeout(tm); if (pill === me) pill = null; out(); voiceIds(n.html).forEach((v) => voiceDel(v)); } };
    const tm = setTimeout(me.end, 6180);
    u.querySelector("button").onclick = () => {
      clearTimeout(tm); pill = null; tick(10); out();
      delete n.gone; if (cur && cur.key === n.key) cur.focus = n.id;
      if (isDef(n)) saveDef(n, n.back); else save(n);     // (its date is now, so the other phones bring it back too)
      if (!ed) repaint();
    };
  }
  // Where the caret is. An empty line has no caret box of its own, so take one line at the top of the
  // box it's in (or at the foot, when the caret sits after the box's last child).
  function caretBox(s) {
    const rg = document.createRange(); rg.setStart(s.focusNode, s.focusOffset);
    const r = rg.getClientRects()[0]; if (r && r.height) return r;
    let nd = s.focusNode, end = false;
    if (nd.nodeType === 1) {
      if (nd.childNodes[s.focusOffset]) nd = nd.childNodes[s.focusOffset];
      else if (s.focusOffset && nd.childNodes[s.focusOffset - 1]) { nd = nd.childNodes[s.focusOffset - 1]; end = true; }
    }
    if (nd.nodeType === 3) {
      const t = document.createRange(); t.selectNodeContents(nd); const rs = t.getClientRects(), q = rs[end ? rs.length - 1 : 0];
      if (q && q.height) return q;
      nd = nd.parentElement;
    }
    if (nd && nd.nodeName === "BR") nd = nd.parentElement;
    if (!nd || nd.nodeType !== 1) return null;
    const b = nd.getBoundingClientRect(), cs = getComputedStyle(nd), lh = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) || 17) * 1.6;
    if (end) { const bot = b.bottom - (parseFloat(cs.paddingBottom) || 0); return { top: bot - lh, bottom: bot }; }
    const top = b.top + (parseFloat(cs.paddingTop) || 0); return { top, bottom: top + lh };
  }
  function caretEnd(doc) { const r = document.createRange(); r.selectNodeContents(doc); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  function keep() { const s = getSelection(); if (ed && s.rangeCount && ed.doc.contains(s.anchorNode)) ed.saved = s.getRangeAt(0).cloneRange(); }
  function restore() {
    if (!ed) return; const s = getSelection();
    // still in place: leave it, or a style just switched on for the next letters is forgotten (pressing
    // B a second time turned bold on again instead of off, owner 19 Dec 2026)
    if (document.activeElement === ed.doc && s.rangeCount && ed.doc.contains(s.anchorNode)) return;
    if (document.activeElement !== ed.doc) ed.doc.focus({ preventScroll: true });
    if (ed.saved && ed.doc.contains(ed.saved.startContainer)) { s.removeAllRanges(); s.addRange(ed.saved); }
    else if (!s.rangeCount || !ed.doc.contains(s.anchorNode)) { const r = document.createRange(); r.selectNodeContents(ed.doc); r.collapse(false); s.removeAllRanges(); s.addRange(r); }
  }
  function close(then) {
    if (!ed) return;
    const { el, n } = ed;
    if (!n.gone) {
      ed.store();
      // symbols that were typed, not pasted, turn into formatting when the note is done
      if (load().includes(n) && typeof NoteMd !== "undefined") { let h = null; try { h = NoteMd.fix(ed.kept); } catch { /* left as typed */ } if (h != null && (h = clean(h)) !== ed.kept) ed.keep(h); }
    }
    closePop(true);
    if (ed.sheet) ed.sheet.remove();
    document.removeEventListener("selectionchange", ed.onsel);
    if (window.visualViewport) { visualViewport.removeEventListener("resize", ed.fit); visualViewport.removeEventListener("scroll", ed.fit); }
    const pushed = ed.pushed, sy = ed.sy; if (ed.px) ed.px.remove(); ed = null;
    document.activeElement && document.activeElement.blur && document.activeElement.blur();
    document.documentElement.classList.remove("ned-open");
    if (Math.abs(scrollY - sy) > 1) scrollTo(0, sy);       // iPhone may have moved the page under the editor
    el.animate(wideOn() ? [{ opacity: 1, transform: el.style.transform || "none" }, { opacity: 0, transform: "translate3d(0, 26px, 0)" }] : [{ transform: el.style.transform || "none" }, { transform: "translate3d(0, 100%, 0)" }], { duration: wideOn() ? 200 : 320, easing: wideOn() ? "ease-in" : "cubic-bezier(.3, 0, .8, .15)", fill: "forwards" }).onfinish = () => el.remove();
    if (pushed) { closing = true; history.back(); }
    if (!n.gone && load().includes(n) && cur) cur.focus = n.id;    // the deck comes back with the note just written in front
    repaint();
    if (then) setTimeout(then, pushed ? 60 : 0);
    else if (!n.gone && load().includes(n) && typeof NoteSync !== "undefined") setTimeout(() => NoteSync.firstNote(), 480);
  }
  let closing = false;
  addEventListener("popstate", () => { if (closing) { closing = false; return; } if (ed) { ed.pushed = false; close(); } });

  // the tools' own actions
  function act(a) {
    const doc = ed.doc;
    if (a === "wordlink") return wordPicker();     // these open their own sheet (and find the place later)
    if (a === "weblink") return linkPicker();
    restore();
    if (a === "check") {
      const ul0 = listAt();
      if (ul0 && ul0.classList.contains("nchk")) { document.execCommand("insertUnorderedList"); return; }
      if (!ul0 || ul0.tagName !== "UL") document.execCommand("insertUnorderedList");
      const ul = listAt(); if (ul) { ul.classList.add("nchk"); ul.querySelectorAll(":scope > li").forEach((li) => { if (!li.dataset.done) li.dataset.done = "0"; }); }
    } else if (a === "quote") {
      formatBlocks(blockTag() === "blockquote" ? "p" : "blockquote");      // paragraph by paragraph, like the styles
    } else if (a === "table") {
      const had = new Set(doc.querySelectorAll("table.ntbl"));
      document.execCommand("insertHTML", false, `<table class="ntbl"><tbody><tr><th><br></th><th><br></th></tr><tr><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td></tr></tbody></table><p><br></p>`);
      // the writing goes on in the table's first box, like Notes
      const t = [...doc.querySelectorAll("table.ntbl")].find((x) => !had.has(x)), c0 = t && t.querySelector("th, td");
      if (c0) { const r = document.createRange(); r.selectNodeContents(c0); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    } else if (a === "date") {
      // a space first when the date would join the word before it
      const sl = getSelection(), r0 = sl.rangeCount && sl.getRangeAt(0), before = r0 && r0.startContainer.nodeType === 3 ? r0.startContainer.data.slice(0, r0.startOffset) : "";
      document.execCommand("insertText", false, `${/\S$/.test(before) ? " " : ""}${longDay()}`);
    }
    else if (a === "hr") document.execCommand("insertHorizontalRule");
    void doc;
  }
  // A style for every paragraph the selection touches, one by one: Safari's own formatBlock ran them all
  // into one paragraph, so the gaps between them went (owner, 20 Dec 2026).
  function formatBlocks(tag) {
    const s = getSelection(); if (!s.rangeCount) return;
    const r = s.getRangeAt(0), doc = ed.doc;
    if (r.collapsed) { document.execCommand("formatBlock", false, tag); return; }
    // the paragraphs: each block, and each run of loose words between blocks
    const groups = []; let g = null;
    for (const x of [...doc.childNodes]) {
      if (x.nodeType === 1 && BLOCK.test(x.nodeName)) { g = null; groups.push([x]); continue; }
      if (!g) groups.push(g = []);
      g.push(x);
    }
    const parts = groups.filter((q) => !/^(UL|OL|TABLE|HR)$/.test(q[0].nodeName) && !(q[0].nodeType === 1 && q[0].querySelector(":scope > ul, :scope > ol, :scope > table")) && q.some((x) => r.intersectsNode(x)) && q.some((x) => x.nodeType !== 3 || x.data.trim()))
      .map((q) => q.find((x) => x.nodeType !== 3 || x.data.trim()));
    if (parts.length < 2) { document.execCommand("formatBlock", false, tag); return; }
    const got = [];
    for (const x of parts) {
      if (!x.isConnected) continue;
      const c = document.createRange(); c.setStart(x, 0); c.collapse(true);
      s.removeAllRanges(); s.addRange(c);
      document.execCommand("formatBlock", false, tag);
      let y = s.anchorNode; while (y && y.parentNode !== doc) y = y.parentNode;
      if (y) got.push(y);
    }
    if (got.length) { const z = got[got.length - 1], a = document.createRange(); a.setStart(got[0], 0); a.setEnd(z, z.childNodes.length); s.removeAllRanges(); s.addRange(a); }
  }
  // the style of the paragraph the selection starts in (Safari answers "" for a selection over several)
  function blockTag() {
    const s = getSelection(); let x = s.rangeCount ? s.getRangeAt(0).startContainer : null;
    if (x && x.nodeType === 1 && x !== ed.doc && x.childNodes[s.getRangeAt(0).startOffset]) x = x.childNodes[s.getRangeAt(0).startOffset];
    if (x && x === ed.doc) x = ed.doc.childNodes[s.getRangeAt(0).startOffset] || null;
    x = x && (x.nodeType === 1 ? x : x.parentElement);
    const b = x && ed.doc.contains(x) ? x.closest("h1, h2, h3, blockquote, pre, p, div, li") : null;
    return b && ed.doc.contains(b) && b !== ed.doc ? b.tagName.toLowerCase() : (document.queryCommandValue("formatBlock") || "").toLowerCase();
  }
  function listAt() {
    const s = getSelection(); if (!s.rangeCount) return null;
    let n = s.anchorNode; n = n && (n.nodeType === 1 ? n : n.parentElement);
    const l = n && n.closest("ul, ol"); return l && ed.doc.contains(l) ? l : null;
  }

  // A sheet over the editor, for the pickers that type (link a word, web link): it sits on the keyboard.
  function sheet(html, cls = "") {
    closePop(true);
    if (ed.sheet) { ed.sheet.remove(); ed.el.querySelectorAll(".ned-dim").forEach((d) => d.remove()); }
    const s = document.createElement("div"); s.className = `ned-sh ${cls}`;
    s.innerHTML = `<div class="hb"></div>${html}`;
    const dim = document.createElement("div"); dim.className = "ned-dim";
    ed.el.appendChild(dim); ed.el.appendChild(s); ed.sheet = s; ed.fit();
    s.animate([{ transform: "translateY(100%)" }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.2,0,0,1)" });
    const shut = () => {
      if (!ed || ed.sheet !== s) return; ed.sheet = null; dim.remove();
      const y = s.style.transform;            // pulled down part of the way: it goes on down from there
      s.animate(y ? [{ transform: y }, { transform: "translateY(100%)" }] : [{ opacity: 1 }, { opacity: 0, transform: "translateY(40px)" }], { duration: y ? 230 : 200, easing: y ? "cubic-bezier(.4,0,1,1)" : "ease", fill: "forwards" }).onfinish = () => s.remove();
      ed.fit();
    };
    // a tap beside the sheet, or a swipe down on it, closes it and goes back to writing, keyboard and all
    dim.addEventListener("click", () => { if (!ed || ed.sheet !== s) return; shut(); restore(); ed.fit(); });
    if (typeof Settings !== "undefined" && Settings.swipeClose) Settings.swipeClose(s, () => { if (!ed || ed.sheet !== s) return; shut(); restore(); ed.fit(); }, { dim: (k) => (dim.style.opacity = k.toFixed(3)) });
    s.addEventListener("pointerdown", (ev) => { if (ev.target.closest("button")) ev.preventDefault(); });
    return { s, shut };
  }

  // The tools' cards. Each button with choices opens its own small card just above it (owner, 19 Dec
  // 2026: one big sheet for every button felt odd, and iPhone's bar with the tick sat over it). The
  // keyboard stays up the whole time, so a pick goes straight back to the writing.
  const rgbOf = (h) => `rgb(${parseInt(h.slice(1, 3), 16)}, ${parseInt(h.slice(3, 5), 16)}, ${parseInt(h.slice(5, 7), 16)})`;
  const sameColor = (a, b) => (a || "").replace(/\s/g, "").toLowerCase() === (b || "").replace(/\s/g, "").toLowerCase();
  function popHtml(kind) {
    if (kind === "style") {
      const blk = blockTag();
      const c = { h1: "h1", h2: "h2", blockquote: "blockquote" }[blk] || "p";
      // the typeface where the caret is: its own, or the reader's ("Default", the one the meaning uses)
      const s = getSelection(); let at = s.rangeCount ? s.anchorNode : null; at = at && (at.nodeType === 1 ? at : at.parentElement);
      const ff = at && ed.doc.contains(at) ? at.closest("font[face]") : null, f = ff && ed.doc.contains(ff) ? ff.getAttribute("face") : "RF-default";
      const fonts = [["RF-default", "Default", SLANT], ...(typeof Settings !== "undefined" ? Settings.FONTS : []).map((x) => [`RF-${x.file}`, x.name, x.family])];
      return `<div class="lb">Text style</div><div class="sty">${[["h1", "t1", "Heading"], ["h2", "t2", "Subheading"], ["p", "t3", "Body"], ["blockquote", "t4", "Quote"]]
        .map(([b, t, l]) => `<button data-b="${b}" class="${t}${c === b ? " on" : ""}">${l}</button>`).join("")}</div>
        <div class="lb lf">Font</div><div class="fnt">${fonts.map(([v, l, fam]) => `<button data-f="${v}" style="font-family:${fam}"${f === v ? ' class="on"' : ""}>${escH(l)}</button>`).join("")}</div>`;
    }
    if (kind === "ink") {
      const v = document.queryCommandValue("foreColor");
      return `<div class="lb">Text color</div><div class="cl">${INKS.map((c, i) => `<button data-c="${c}" style="--c:${c}" class="${sameColor(v, rgbOf(c)) || (!i && sameColor(v, "rgb(238,232,248)")) ? "on" : ""}" aria-label="Text color ${i + 1}"></button>`).join("")}</div>`;
    }
    if (kind === "hl") {
      const v = document.queryCommandValue("backColor"), hit = COLORS.find((c) => sameColor(v, rgbOf(HL[c])));
      return `<div class="lb">Highlight</div><div class="cl"><button data-h="none" class="none${hit ? "" : " on"}" aria-label="No highlight"></button>${COLORS.map((c) => `<button data-h="${HL[c]}" style="--c:${HL[c]}" class="${hit === c ? "on" : ""}" aria-label="Highlight color"></button>`).join("")}</div>`;
    }
    if (kind === "voice") return `<div class="lb">Voice note</div><div class="rec"><button class="rbtn" aria-label="Record">${sv(I.mic, 24)}</button><div><span class="tm">0:00</span><span class="hint">Tap to start</span></div></div>`;
    return `<div class="lb">Add</div><div class="ins">${[["wordlink", I.word, "Link a word"], ["weblink", I.link, "Web link"], ["voice", I.mic, "Voice note"], ["table", I.table, "Table"], ["date", I.cal, "Today's date"], ["hr", I.minus, "Divider"]]
      .map(([a, ic, l]) => `<button data-go="${a}">${sv(ic, 21)}<span>${l}</span></button>`).join("")}</div>`;
  }
  function openPop(btn, kind) {
    if (!ed) return;
    if (ed.pop && ed.pop.btn === btn) return closePop();         // the same button again just closes its card
    closePop(true);
    const p = document.createElement("div");
    p.className = `ned-pop p-${kind}`; p.kind = kind; p.btn = btn; p.innerHTML = popHtml(kind);
    ed.fb.appendChild(p); ed.pop = p; btn.classList.add("open");
    // over its own button, inside the tools' width
    const F = ed.fb.getBoundingClientRect(), B = btn.getBoundingClientRect(), w = p.offsetWidth;
    const cx = B.left + B.width / 2 - F.left, left = Math.max(0, Math.min(ed.fb.clientWidth - w, cx - w / 2));
    p.style.left = `${left}px`; p.style.setProperty("--ox", `${cx - left}px`);
    p.animate([{ opacity: 0, transform: "translateY(8px) scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.2,0,0,1)" });
    if (kind === "voice") recorder(p);
    if (kind === "style") { const row = p.querySelector(".fnt"), on = row && row.querySelector(".on"); if (on && on.offsetLeft + on.offsetWidth > row.clientWidth - 20) row.scrollLeft = on.offsetLeft - 44; }
    // swiped down, it goes (as every sheet does; the font row still swipes sideways)
    if (typeof Settings !== "undefined" && Settings.swipeClose) Settings.swipeClose(p, () => closePop(false, true), { vertical: true });
    ed.reveal();                       // the line being styled stays in sight above the card
  }
  function closePop(now, pulled) {
    const p = ed && ed.pop; if (!p) return;
    if (p.rec) p.rec.cancel();
    ed.pop = null; p.btn.classList.remove("open");
    if (now) { p.remove(); return; }
    if (pulled) {          // on down from where the finger let it go
      const y = parseFloat((p.style.transform.match(/translateY\(([-\d.]+)px\)/) || [])[1]) || 0;
      p.animate([{ opacity: 1, transform: `translateY(${y}px)` }, { opacity: 0, transform: `translateY(${y + 36}px)` }], { duration: 170, easing: "ease-in", fill: "forwards" }).onfinish = () => p.remove();
      return;
    }
    p.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(6px) scale(.96)" }], { duration: 140, easing: "ease-in", fill: "forwards" }).onfinish = () => p.remove();
  }
  function popPick(b) {
    const k = b.dataset; tick(6);
    if (k.go === "voice") { const btn = ed.pop.btn; closePop(true); return openPop(btn, "voice"); }
    if (k.go === "wordlink" || k.go === "weblink") { closePop(true); return act(k.go); }
    closePop(); restore();
    if (k.b) formatBlocks(k.b);
    else if (k.f) document.execCommand("fontName", false, k.f);
    else if (k.c) document.execCommand("foreColor", false, k.c);
    else if (k.h) { document.execCommand("styleWithCSS", false, true); document.execCommand("hiliteColor", false, k.h === "none" ? "transparent" : k.h); document.execCommand("styleWithCSS", false, false); }
    else if (k.go) act(k.go);
    ed.after();
  }
  function wordPicker() {
    const { s, shut } = sheet(`<div class="lb">Link a word</div><label class="ned-in">${sv(I.search, 18)}<input type="search" placeholder="Find a word" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="res"></div>`, "pick");
    const inp = s.querySelector("input"), res = s.querySelector(".res");
    s.addEventListener("pointerdown", (ev) => { if (ev.target === inp) ev.stopPropagation(); }, true);
    inp.focus();
    inp.addEventListener("input", () => {
      const rows = inp.value.trim() && typeof search === "function" ? search(inp.value, 7) : [];
      res.innerHTML = rows.map((e) => `<button data-id="${e.id}"><b>${escH(e.word)}</b><i>${escH(typeof pos === "function" ? pos(e.type) : e.type || "")}</i></button>`).join("");
    });
    res.addEventListener("click", (ev) => {
      const b = ev.target.closest("button"); if (!b) return;
      const e = data.byId.get(Number(b.dataset.id)); if (!e) return;
      tick(8); shut(); restore();
      const sl = getSelection(), before = sl.rangeCount && sl.getRangeAt(0).startContainer.nodeType === 3 ? sl.getRangeAt(0).startContainer.data.slice(0, sl.getRangeAt(0).startOffset) : "";
      document.execCommand("insertHTML", false, `${/\S$/.test(before) ? "&nbsp;" : ""}<a class="nwl" href="#/word/${e.id}" data-w="${escH(`${e.word}|${e.type || ""}`)}" contenteditable="false">${escH(e.word)}</a>&nbsp;`);
      ed.store();
    });
  }
  function linkPicker() {
    const { s, shut } = sheet(`<div class="lb">Web link</div><label class="ned-in">${sv(I.link, 18)}<input type="url" placeholder="https://" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button class="ned-go">Add link</button>`, "pick");
    const inp = s.querySelector("input"); inp.focus();
    s.addEventListener("pointerdown", (ev) => { if (ev.target === inp) ev.stopPropagation(); }, true);
    const go = () => {
      let u = inp.value.trim(); if (!u) return shut();
      if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
      tick(8); shut(); restore();
      const sel = getSelection();
      if (sel.rangeCount && !sel.isCollapsed) document.execCommand("createLink", false, u);
      else document.execCommand("insertHTML", false, `<a href="${escH(u)}">${escH(u.replace(/^https?:\/\//i, "").replace(/\/$/, ""))}</a>&nbsp;`);
      ed.store();
    };
    s.querySelector(".ned-go").onclick = go;
    inp.addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); go(); } });
  }
  // a voice note, recorded in its own card (the keyboard stays up)
  function recorder(p) {
    const btn = p.querySelector(".rbtn"), tm = p.querySelector(".tm"), hint = p.querySelector(".hint");
    let rec = null, stream = null, t0 = 0, iv = 0, wanted = true;
    const fmt = (ms) => { const x = Math.round(ms / 1000); return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, "0")}`; };
    const quiet = () => { clearInterval(iv); if (stream) stream.getTracks().forEach((x) => x.stop()); };
    p.rec = { on: false, cancel: () => { wanted = false; if (rec && rec.state !== "inactive") rec.stop(); else quiet(); } };
    btn.onclick = async () => {
      tick(10);
      if (rec) { rec.stop(); return; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch { hint.textContent = "Wordly needs the microphone for voice notes"; return; }
      if (!wanted) return quiet();
      const chunks = []; rec = new MediaRecorder(stream);
      rec.ondataavailable = (ev) => ev.data.size && chunks.push(ev.data);
      rec.onstop = async () => {
        quiet(); p.rec.on = false;
        if (!wanted || !ed) return;
        const id = "v" + Date.now().toString(36), took = fmt(Date.now() - t0);
        await voicePut(id, new Blob(chunks, { type: rec.mimeType || "audio/mp4" }));
        if (!ed) return;
        p.rec = null; closePop(); restore();
        document.execCommand("insertHTML", false, `<span class="nvo" data-v="${id}" data-t="${took}" contenteditable="false"></span>&nbsp;`);
        relink(ed.doc); ed.store();
      };
      rec.start(); t0 = Date.now(); p.rec.on = true; btn.classList.add("on"); btn.innerHTML = sv(I.stop, 22); hint.textContent = "Tap to stop";
      iv = setInterval(() => { tm.textContent = fmt(Date.now() - t0); }, 250);
    };
  }

  // ---- My notes: every word you wrote about ---------------------------------------------------------
  // Redesigned 20 Dec 2026 (owner: the same design as a collection's page, GRE's, and no pictures in the list):
  // a painted top (an open notebook), Surprise me and Play these, the card that keeps notes safe, then every
  // word you wrote about on the colour cards, with Newest / A to Z / Shuffle and Full previews. A card shows the
  // word, how to say it and its notes, newest first, each with a dot in its colour and a highlight's words
  // marked; Full previews shows every note whole. Tapping a card opens the word with its newest note (or, while
  // searching, the note that matched) in front of its deck. The My notes tab in My lists shows the same cards.
  const colOf = (n) => (n.kind === "h" ? n.color : "j");
  let notesSort = null, mixOrder = null, lastSurprise = null;
  const AZ = new Intl.Collator("en", { sensitivity: "base" });
  // the definitions with the searched words further down than their beginnings (looked for a moment after each letter)
  const found = { q: "", hits: null };
  function sortNow() {
    if (notesSort === null) { try { notesSort = localStorage.getItem("notesSort") || "new"; } catch { notesSort = "new"; } }
    if (!["new", "az", "mix"].includes(notesSort)) notesSort = "new";
    return notesSort;
  }
  function setSort(v) { notesSort = v; try { localStorage.setItem("notesSort", v); } catch { /* private */ } }
  function wordsWithNotes(q, sort = sortNow()) {
    const by = new Map(), deep = q && found.q === q ? found.hits : null;
    for (const n of load()) { if (!by.has(n.key)) by.set(n.key, []); by.get(n.key).push(n); }
    const out = [];
    for (const [key, ns] of by) {
      ns.sort((a, b) => b.updated - a.updated);
      let front = ns[0];
      if (q) {
        const hit = ns.find((n) => (deep && deep.has(n.id)) || `${(n.quote || "").toLowerCase()} ${said(n)}`.includes(q));
        if (!hit && !ns[0].word.toLowerCase().includes(q)) continue;
        if (hit) front = hit;
      }
      const e = entryOf(ns[0]);
      if (e) out.push({ key, word: ns[0].word, type: ns[0].type, notes: ns, front, t: ns[0].updated, e });
    }
    if (sort === "az") return out.sort((a, b) => AZ.compare(a.word, b.word));
    if (sort === "mix") {
      mixOrder = mixOrder || new Map();
      for (const x of out) if (!mixOrder.has(x.key)) mixOrder.set(x.key, Math.random());
      return out.sort((a, b) => mixOrder.get(a.key) - mixOrder.get(b.key));
    }
    return out.sort((a, b) => b.t - a.t);
  }
  // a note's paragraphs as plain text (a title in bold), for the cards
  function paras(html) {
    const root = new DOMParser().parseFromString(`<div>${String(html || "")}</div>`, "text/html").body.firstChild, out = [];
    let run = "", head = false;
    const flush = () => { const t = run.replace(/\s+/g, " ").trim(); if (t) out.push({ t, h: head }); run = ""; head = false; };
    const walk = (node) => {
      for (const k of node.childNodes) {
        if (k.nodeType === 3) { run += k.nodeValue; continue; }
        if (k.nodeType !== 1) continue;
        if (k.tagName === "BR") { flush(); continue; }
        if (/^(P|DIV|LI|H1|H2|H3|BLOCKQUOTE|UL|OL|PRE|TR|TABLE)$/.test(k.tagName)) { flush(); head = /^H\d$/.test(k.tagName); walk(k); flush(); }
        else walk(k);
      }
    };
    walk(root); flush();
    return out;
  }
  // Only the start of a long note is read, up to a whole first paragraph and more letters than a card's four lines
  // hold: reading and laying out every word of every note froze this page as it opened (owner, 23 Dec 2026).
  const SEEN = 700;
  function start(n) {
    const m = memo(n), s = String(n.html || "");
    for (let k = 4000; !m.ps && k < s.length; k *= 2) {
      const ps = paras(s.slice(0, k)); ps.pop();                             // (the last one may be cut short)
      if (ps.some((p) => !p.h) && ps.reduce((a, p) => a + p.t.length, 0) >= SEEN) m.ps = ps;
    }
    return m.ps || (m.ps = paras(s));
  }
  // (Full previews shows each note's first paragraph whole, a title above it too; the rest is .nmore, owner 20 Dec 2026)
  function notePreview(n, left) {
    const q = n.kind === "h" && n.quote ? `<mark class="c-${n.color}">${escH(n.quote)}</mark>` : "";
    let first = -1;
    const pp = start(n); pp.forEach((p, i) => { if (first < 0 && !p.h) first = i; });
    if (first < 0) first = pp.length - 1;
    const ps = pp.filter((p, i) => { const on = i <= first || left.n > 0; if (on) left.n -= p.t.length; return on; }).map((p, i) => `<span class="nl${p.h ? " nh" : ""}${i > first ? " nmore" : ""}${TAM.test(p.t) ? " nta" : ""}">${escH(p.t)}</span>`).join("");
    return `<span class="np"><i class="nd" style="background:${DOT[colOf(n)]}"></i>${q}${ps}</span>`;
  }
  // the colour card of a collection's page (Cards.html), its line under the word swapped for the word's notes
  function noteCard(x, seed) {
    const e = x.e, list = [x.front, ...x.notes.filter((m) => m !== x.front)], left = { n: SEEN };
    let h = Cards.html(e, seed);
    h = h.slice(0, h.lastIndexOf('<div class="g">')) + `<div class="g ng">${list.map((m) => notePreview(m, left)).join("")}</div></div></a>`;
    return h.replace(`href="#/word/${e.id}?c=${seed}"`, `href="#/word/${e.id}?c=${seed}&amp;n=${encodeURIComponent(x.front.id)}"`);
  }
  // Full previews (remembered with the other lists'): the cards in view open or close smoothly
  function fullToggle(btn, box) {
    btn.onclick = () => {
      const on = !btn.classList.contains("on");
      if (navigator.vibrate) navigator.vibrate(8);
      const seenG = [...box.querySelectorAll(".lcard .wrow .g")].filter((g) => { const q = g.getBoundingClientRect(); return q.bottom > 0 && q.top < innerHeight; });
      const before = seenG.map((g) => g.offsetHeight);
      btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on));
      const row = btn.closest(".lsortrow");
      Lists.keepPlace(box, row ? row.getBoundingClientRect().bottom : 0, () => { box.classList.toggle("full", on); box.longList && box.longList.again(); });
      store.set("fullPreviews", on);
      seenG.forEach((g) => g.classList.toggle("gov", g.scrollHeight > g.clientHeight + 2));   // (before measuring: it can change the height)
      seenG.forEach((g, i) => { const h = g.offsetHeight; if (h !== before[i]) g.animate([{ height: before[i] + "px", overflow: "hidden" }, { height: h + "px", overflow: "hidden" }], { duration: 340, easing: "cubic-bezier(.22,1,.36,1)" }); });
    };
  }
  // How many words you have written about (owner, 25 Dec 2026): a big number under the page's name, each digit a
  // little drum. The drums turn to the number as the page opens, and turn on by themselves as notes come in.
  function tally(box, n, still) {
    const s = n.toLocaleString("en-US"), was = box.dataset.n || "";
    if (s === was) return;
    box.dataset.n = s;
    box.setAttribute("aria-label", `${s} ${n === 1 ? "word" : "words"} you have written about`);
    box.querySelector(".ncap").innerHTML = `${n === 1 ? "word" : "words"} you have<br>written about`;
    const b = box.querySelector("b"), drum = `<em>${[..."0123456789"].map((d) => `<u>${d}</u>`).join("")}</em>`;
    if (s.length !== was.length) {
      const old = was.replace(/\D/g, "").padStart(s.replace(/\D/g, "").length, "0"); let k = 0;
      b.innerHTML = [...s].map((c) => (/\d/.test(c) ? `<i style="--d:${still ? c : old[k++]}">${drum}</i>` : `<s>${c}</s>`)).join("");
      b.offsetWidth;                            // (the drums stand where they were before they turn)
    }
    const ds = [...s].filter((c) => /\d/.test(c)), cols = b.querySelectorAll("i");
    cols.forEach((i, k) => { i.style.setProperty("--w", `${was ? 0 : 260 + k * 90}ms`); i.style.setProperty("--d", ds[k]); });
    fitRow(box);
  }
  // the number, its words and the Google button share one line on every phone: a long number gets a little smaller
  function fitRow(box) {
    const row = box.parentElement; if (!row || !row.classList.contains("nnrow")) return;
    box.style.removeProperty("--nf");
    if (Lists.wide()) return;
    const b = box.querySelector("b"), cap = box.querySelector(".ncap"), slot = row.querySelector(".nsyncslot"), room = row.clientWidth - slot.offsetWidth - cap.scrollWidth - 22;
    for (let f = 46; f >= 30 && b.offsetWidth > room; f -= 2) box.style.setProperty("--nf", `${f}px`);
  }
  addEventListener("resize", () => document.querySelectorAll(".nnrow > .nnum").forEach(fitRow));
  function keepLine(box) {
    const slot = box.querySelector(".nsyncslot"), num = box.querySelector(".nnum");
    NoteSync.mini(slot); slot.addEventListener("sized", () => { if (num.dataset.n) fitRow(num); });
  }
  const NUMROW = `<div class="nnrow"><p class="ctag nnum" role="img"><b aria-hidden="true"></b><span class="ncap"></span></p><div class="nsyncslot"></div></div>`;
  const SORTS = [["new", "Newest"], ["az", "A to Z"], ["mix", "Shuffle"]];
  // the side menu's My notes page (#/notes)
  function page(view, opts = {}) {
    const returning = !!opts.returning;
    if (!returning) mixOrder = null;           // a new shuffle each time the page is opened afresh
    const { svg, IC } = Library, D = Library.DIE, L = Lists;
    const has = load().length > 0;
    const { night, html: topHtml } = L.paintedTop(view, { art: "notes", label: "Your notebook", title: "My notes", blurb: "Every word you have written about", die: has }); view.classList.add("pwnotes");
    const tag = `<p class="ctag">Every word you have written about</p>`, numbered = has ? topHtml.replace(tag, NUMROW) : topHtml;
    const full = store.get("fullPreviews", false);
    const searchable = new Set(load().map((n) => n.key)).size > 5;
    view.insertAdjacentHTML("beforeend", `${numbered}
      ${has ? `<div class="cbtns"><button class="csurp" data-press="0.96">${D(20)}<span>Surprise me</span></button><button class="cplay" data-press="0.96">${svg(IC.star, 2.2)}<span>Play these</span></button>${searchable ? `<button class="csrch" data-press="0.92" aria-label="Search your notes">${L.SEARCH}</button>
          <div class="fsearch nfs"><span class="ico">${L.SEARCH}</span><input placeholder="Search your notes" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button class="fclr" aria-label="Close search">${L.CLOSE}</button></div>` : ""}</div>`
        : `<div class="nsnone2"><b>No notes yet</b><p>Open any word to highlight it or write about it. Every word you write about gathers here.</p></div>`}
      ${has ? "" : `<div class="nsyncslot nsync2"></div>`}
      ${has ? `<h2 class="call">All your notes</h2>
        <div class="csortw"><div class="lsortrow"><div class="seg">${SORTS.map(([k, t]) => `<button data-s="${k}">${k === "mix" ? `<span class="die">${D(15)}</span>` : ""}${t}</button>`).join("")}</div><button class="lfull${full ? " on" : ""}" data-press="0.93" aria-pressed="${full}">${L.LINES}Full previews</button></div></div>
        <div class="clist srows nclist${full ? " full" : ""}"></div>` : ""}<div style="height:48px"></div>`);
    L.wireBack(view);
    if (!returning) [".cinfo", ".cbtns", ".nsnone2", ".nsync2", ".call", ".csortw"].forEach((sel, i) => { const el = view.querySelector(sel); if (el) L.rise(el, 40 + i * 60); });
    if (typeof NoteSync !== "undefined") { if (has) keepLine(view); else NoteSync.card(view.querySelector(".nsyncslot")); }
    const top = Library.probeTop(), sortw = view.querySelector(".csortw");
    L.wireTop(view, "notes", night, sortw ? () => sortw.classList.toggle("pin", sortw.getBoundingClientRect().top <= top + 65.5) : null);
    // notes coming down from another phone: the list is drawn again (the whole page when it was empty, or is now)
    const sub = () => {
      if (!view.isConnected) { subs.delete(sub); return; }
      if ((load().length > 0) !== has) { subs.delete(sub); view.cleanup && view.cleanup(); view.innerHTML = ""; page(view, { returning: true }); return; }
      if (has && !view.contains(document.activeElement)) render(false);
    };
    subs.add(sub);
    if (!has) return;
    // Surprise me: one of the words you wrote about (not the one it gave last time)
    const surprise = () => {
      const ws = wordsWithNotes("", "new"), pool = ws.length > 1 ? ws.filter((x) => x.key !== lastSurprise) : ws;
      const x = pool[Math.floor(Math.random() * pool.length)]; if (!x) return;
      lastSurprise = x.key; go(`#/word/${x.e.id}?n=${encodeURIComponent(x.notes[0].id)}`);
    };
    view.querySelector(".csurp").onclick = surprise;
    const die = view.querySelector(".cdie"); if (die) die.onclick = surprise;
    // Play these: a round of the game with the words you wrote about (the game itself when too few have clues)
    const ids = () => wordsWithNotes("", "new").map((x) => x.e.id), cplay = view.querySelector(".cplay");
    cplay.onclick = () => (typeof Quiz !== "undefined" && Quiz.playSet ? Quiz.playSet(ids(), "My notes") : go("#/quiz"));
    if (typeof Quiz !== "undefined" && Quiz.playable) setTimeout(() => cplay.isConnected && Quiz.playable(ids()).then((n) => { if (n < 3 && cplay.isConnected) cplay.querySelector("span").textContent = "Play the game"; }).catch(() => {}), 500);
    const out = view.querySelector(".nclist"), inp = view.querySelector(".nfs input"), clr = view.querySelector(".nfs .fclr"), colours = new Map(), num = view.querySelector(".nnum");
    let first = true, deepT = 0;
    // (a long definition is searched whole, a moment after its beginning: notedefs.js)
    function deeper(q) {
      clearTimeout(deepT);
      if (q.length < 2 || found.q === q || !load().some(isDef)) return true;
      deepT = setTimeout(() => NoteDefs.search(q, load()).then((hits) => {
        if (!hits) return;
        found.q = q; found.hits = hits;
        if (view.isConnected && inp.value.trim().toLowerCase() === q) render(false);
      }), 220);
      return false;
    }
    function render(animate) {
      const stay = scrollY, raw = inp ? inp.value.trim() : "", all = deeper(raw.toLowerCase()), ws = wordsWithNotes(raw.toLowerCase());
      if (!raw && num) tally(num, ws.length, returning);
      Cards.seeds(ws.map((x) => x.e.id), colours);
      if (ws.length) L.longList(out, { n: ws.length, row: (i) => `<div class="crow2">${noteCard(ws[i], colours.get(ws[i].e.id))}</div>`, key: `notes|${L.orderOf(ws.map((x) => x.key + x.t + x.front.id))}`, ...(first ? { at: L.placeOf(returning) } : { stay }) });
      else { out.longList && out.longList.stop(); out.innerHTML = `<p class="nnone">${all ? `No notes match “${escH(raw)}”.` : "Looking inside your notes…"}</p>`; }
      first = false;
      view.querySelectorAll(".seg button").forEach((b) => b.classList.toggle("on", b.dataset.s === sortNow()));
      if (animate) [...out.querySelectorAll(".crow2, .nnone")].slice(0, 40).forEach((r, i) => L.rise(r, Math.min((i + 1) * 70, 1200)));
    }
    // On a bigger screen the search box is always there, at the end of the sort row (which stays under the slim bar).
    if (inp && L.wide()) {
      sortw.querySelector(".lsortrow").append(view.querySelector(".nfs"));
      const find = () => { render(false); const y = out.getBoundingClientRect().top + scrollY - (top + L.barsOf(sortw)); if (scrollY > y) scrollTo(0, y); };
      inp.addEventListener("input", find);
      inp.addEventListener("keydown", (ev) => { if (ev.key === "Enter") inp.blur(); else if (ev.key === "Escape" && inp.value) { inp.value = ""; find(); } });
      clr.setAttribute("aria-label", "Clear search");
      clr.onclick = () => { inp.value = ""; find(); inp.focus(); };
    } else
    // Search (owner, 20 Dec 2026: no row of its own): a round search button beside Surprise me and Play these; tapped,
    // that row turns into the search box (the keyboard comes in the same tap), the heading steps
    // aside and the row rises under the slim bar, so the cards found sit right under it; the cross brings the buttons back.
    if (inp) {
      const btns = view.querySelector(".cbtns");
      const lift = () => {
        const y = btns.getBoundingClientRect().top + scrollY - (top + 65);   // (its own 13 px of room under the bar, nothing above it peeking)
        if (Math.abs(scrollY - y) > 2) scrollTo({ top: Math.max(0, y), behavior: "smooth" });
      };
      view.querySelector(".csrch").onclick = () => {
        tick();
        btns.classList.add("srch"); view.classList.add("nsearching");
        inp.focus({ preventScroll: true });
        btns.querySelector(".nfs").animate([{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.2,0,0,1)" });
        requestAnimationFrame(lift); setTimeout(lift, 350);
      };
      inp.addEventListener("input", () => render(false));
      inp.addEventListener("keydown", (ev) => { if (ev.key === "Enter") inp.blur(); });
      clr.onclick = () => {
        tick();
        const had = inp.value; inp.value = ""; inp.blur();
        btns.classList.remove("srch"); view.classList.remove("nsearching");
        btns.querySelectorAll(":scope > button").forEach((b) => b.animate([{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.2,0,0,1)" }));
        if (had) render(false);
      };
    }
    view.querySelectorAll(".seg button").forEach((b) => b.addEventListener("click", () => {
      const s = b.dataset.s;
      if (s === "mix") {
        // every Shuffle tap answers: the die rolls a turn, the pill bounces, and a new mix comes
        const d = b.querySelector(".die");
        Motion.tween({ duration: 520, update: (k) => { d.style.transform = `rotate(${360 * k}deg)`; } });
        new Motion.Spring(0.88, { damping: 0.4, stiffness: 500, onUpdate: (v) => { b.style.transform = `scale(${v.toFixed(4)})`; } }).to(1);
        mixOrder = null;
      } else if (s === sortNow()) return;
      setSort(s); tick();
      const y = out.getBoundingClientRect().top + scrollY - (top + L.barsOf(sortw));   // back to the first card, under the pinned row
      if (scrollY > y) scrollTo(0, y);
      render(true);
    }));
    fullToggle(view.querySelector(".lfull"), out);
    render(!returning);
  }
  // the My notes tab in My lists: the same cards, under the card that keeps notes safe
  function drawList(page) {
    if (!page.__nsub) { page.__nsub = () => { if (!page.isConnected) { subs.delete(page.__nsub); return; } drawList(page); }; subs.add(page.__nsub); }
    if (!load().length) {
      page.innerHTML = `<div class="nlist"><div class="nsnone2"><b>No notes yet</b><p>Open any word to highlight it or write about it. Every word you write about gathers here.</p></div><div class="nsyncslot nsync2"></div><div style="height:96px"></div></div>`;
      if (typeof NoteSync !== "undefined") NoteSync.card(page.querySelector(".nsyncslot"));
      return;
    }
    const full = store.get("fullPreviews", false), sort = sortNow() === "az" ? "az" : "new", stay = scrollY;
    page.innerHTML = `${NUMROW}<div class="lsortrow"><div class="seg">${[["new", "Newest"], ["az", "A to Z"]].map(([k, t]) => `<button data-s="${k}" class="${k === sort ? "on" : ""}">${t}</button>`).join("")}</div><button class="lfull${full ? " on" : ""}" data-press="0.93" aria-pressed="${full}">${Lists.LINES}Full previews</button></div>
      <div class="srows nclist${full ? " full" : ""}"></div><div style="height:96px"></div>`;
    if (typeof NoteSync !== "undefined") keepLine(page);
    const out = page.querySelector(".nclist"), ws = wordsWithNotes("", sort), colours = Cards.seeds(ws.map((x) => x.e.id));
    tally(page.querySelector(".nnum"), ws.length, true);
    Lists.longList(out, { n: ws.length, row: (i) => `<div class="srow">${noteCard(ws[i], colours.get(ws[i].e.id))}</div>`, key: `notestab|${Lists.orderOf(ws.map((x) => x.key + x.t))}`, ...(Motion.back ? { at: Lists.placeOf(true) } : { stay }) });
    page.querySelectorAll(".seg button").forEach((b) => (b.onclick = () => { if (b.dataset.s === sort) return; setSort(b.dataset.s); tick(); drawList(page); }));
    fullToggle(page.querySelector(".lfull"), out);
    if (Lists.wide()) dispatchEvent(new Event("scroll"));     // (drawn again part-way down: the new sort row is pinned as the old one was)
  }

  return { mount, paintSection, drawList, page, has: (e) => forKey(keyOf(e)).length > 0, count: () => load().length, all: () => load().slice(), keyOf, on: (f) => subs.add(f), plain,
    // for notesync.js: the notes as kept, and a whole new set from the cloud (no echo back to it)
    _raw: () => load(), _defs: defs, _put: (arr) => { cache = tidy(arr); persist(); if (!ed) repaint(); } };
})();
