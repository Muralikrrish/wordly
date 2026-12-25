/* Wordly web — the same dictionary as the Android app, for iPhone (or any
   browser). One page; screens are picked by the address after "#":
     #/                     home            #/search/<q>     search
     #/word/<id>            a word          #/look/<text>    look up picked text
     #/section/<group>      a section       #/collection/<id>
     #/families, #/family/<id>              #/lists/<tab>    Saved / Recent / Wishlist
     #/notes                                My notes (every word you wrote about)
     #/quiz  (Word Challenge)  #/quiz/play  (a round)  #/quiz/words  (Your words)
     #/library[?at=collections]  (Saved words, your lists, recent searches, every collection)
     #/settings[/font|/layout]  #/more  #/about  #/privacy
   Data comes from data/ (built by tools/build_web.py); definitions load in
   small files only when a word is opened. Saved words etc. stay on this device. */
"use strict";

const $app = document.getElementById("app");

// ---- colours (the app's ten card gradients) ------------------------------
const PALETTE = [["#24706D", "#1D605E", "#144643"], ["#315CA5", "#254988", "#1B3667"], ["#5546A5", "#423689", "#302767"], ["#844189", "#6B3271", "#4E2453"], ["#A13B59", "#872F49", "#652337"], ["#A64830", "#8D3A29", "#6A2B1E"], ["#975C14", "#824F11", "#623B0D"], ["#816513", "#705711", "#54410C"], ["#3D6E2C", "#325E24", "#25461B"], ["#257252", "#1D5C43", "#144531"]];
// Palette.shading: soft → mid (38–78%) → a stop 55% of the way from mid to deep.
const lerpHex = (a, b, t) => "#" + [1, 3, 5].map((k) => Math.round(parseInt(a.slice(k, k + 2), 16) * (1 - t)
  + parseInt(b.slice(k, k + 2), 16) * t).toString(16).padStart(2, "0")).join("");
const shading = (i) => {
  const [soft, mid, deep] = PALETTE[((i % 10) + 10) % 10];
  return [[0, soft], [0.38, mid], [0.78, mid], [1, lerpHex(mid, deep, 0.55)]];
};
const gradient = (i) => `linear-gradient(135deg, ${shading(i).map(([s, c]) => `${c} ${s * 100}%`).join(", ")})`;
Settings.apply();            // the saved theme and reading settings (settings.js)
const randomSeed = () => Math.floor(Math.random() * 10);
const POS = { n: "noun", v: "verb", adj: "adjective", adv: "adverb", prep: "preposition",
  conj: "conjunction", intj: "interjection", idm: "idiom", phr: "phrasal verb",
  exp: "expression", term: "term", slang: "slang", pron: "pronoun", det: "determiner", abbr: "abbreviation" };
// "n (slang)" shows as "noun (slang)"
const pos = (t) => POS[t] || (t.endsWith(" (slang)") ? (POS[t.slice(0, -8)] || t.slice(0, -8)) + " (slang)" : t);

// ---- tiny helpers --------------------------------------------------------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// A short centred message, one sentence a line: the first says the main thing,
// the rest are smaller and softer. (Android MessageLines, ui/Common.kt.)
const msgLines = (t) => String(t).split("\n").map((l) => `<span class="mln">${esc(l)}</span>`).join("");
// Surprise me from a word that Surprise me opened takes that word's place in history instead of adding
// a step ("Way home A", 13 Dec 2026): after any number of Surprise me taps, Back (and the phone's own
// back) leads to where you were before the first one. (Android: navigate with popUpTo(current) inclusive.)
const go = (hash) => { if (hash === "#/random" && history.state && history.state.sp) swapTo(hash); else location.hash = hash; };
// Open a page in this one's place (location.replace): the router keeps this step's place in the trail
// and its way back (history.state i, from, fh, sp) for the page that replaces it.
let swapping = null;
function swapTo(hash) {
  if (hash === location.hash) return;
  swapping = { to: hash, carry: history.state || {} };
  location.replace(hash);
}
// An in-app back arrow: the page before, or Home when this page was opened straight (a link, the
// tab's first page), where going back did nothing at all (13 Dec 2026).
const appBack = () => { if (history.state && history.state.i > 1) history.back(); else swapTo("#/"); };
// A word or name never spills onto a second line, is never cut off and never ends in "…" (user,
// 13 Dec 2026): it gets just small enough to fit its box. `min` is the smallest size in px. With
// `wrap`, a name of several words that still doesn't fit at `min` goes back to full size and may
// break between its words (never inside one), shrinking only while one word is wider than the box.
// With `lines`, it may break between words from the start (a box made for two lines or more).
function fitText(el, { min = 11, wrap = false, lines = false } = {}) {
  if (!el || !el.isConnected) return;
  el.style.fontSize = ""; el.style.whiteSpace = lines ? "normal" : "nowrap";
  if (wrap || lines) el.style.overflowWrap = "normal";
  if (!el.clientWidth) { el.style.whiteSpace = ""; return; }
  const full = parseFloat(getComputedStyle(el).fontSize);
  const over = () => el.scrollWidth > el.clientWidth + 0.5 || el.scrollHeight > el.clientHeight + 0.5;
  let fs = full;
  const step = () => { while (over() && fs > min) el.style.fontSize = (fs = Math.max(min, fs - 0.5)) + "px"; };
  step();
  if (over() && wrap && !lines) { el.style.whiteSpace = "normal"; el.style.fontSize = ""; fs = full; min = Math.min(min, 9); step(); }
}
const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  speak: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/></svg>',
  mark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  markOn: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
};

// ---- this device's own lists (Saved, Recent, Wishlist) -------------------
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
// One-time fresh start (Nov 2026): word ids change when idiom names are
// standardised, so Saved, Recent and the user's lists are cleared once.
if (!store.get("reset2026", false)) {
  for (const k of ["saved", "recent", "lists", "listItems", "quickSeen"]) { try { localStorage.removeItem(k); } catch { /* private mode */ } }
  store.set("reset2026", true);
}
// One-time fix (11 Dec 2026): adding 32,110 words and removing six duplicates
// renumbered the words, and Saved, Recent, the user's lists and quiz progress
// keep word numbers. data/idmap.json maps the old numbers to the new ones:
// "a" for numbers kept before the update went live (t / day), "b" for numbers
// kept from the few hours it was live before the duplicates went. A WordNet
// word kept in Recent or a list moves to our own entry once we have one.
let idsFixing = null;
function fixIds() {
  if (store.get("ids2026-12", false)) return Promise.resolve();
  return (idsFixing ??= (async () => {
    const used = ["saved", "recent", "listItems", "quiz"].some((k) => localStorage.getItem(k));
    if (used) {
      const m = await fetch("data/idmap.json", { cache: "no-cache" }).then((r) => r.json());
      const seen = store.get("quickSeen", {});
      const ours = (id) => {                         // a remembered WordNet word we now have
        const q = seen[id]; if (!q) return id;
        const hits = data.byNorm.get(q[0].toLowerCase());
        return hits ? (hits.find((e) => e.type === q[1]) || hits[0]).id : id;
      };
      const map = (id, late) => {
        if (id >= 10000000) return ours(id);
        const t = (late ? m.b : m.a)[id];
        return t === undefined ? id : t;             // null = the word is gone
      };
      const fixList = (arr) => {
        const out = [], have = new Set();
        for (const r of arr || []) {
          const id = map(r.id, (r.ts || 0) >= m.t);
          if (id != null && !have.has(id)) { have.add(id); out.push({ ...r, id }); }
        }
        return out;
      };
      store.set("saved", fixList(store.get("saved", [])));
      store.set("recent", fixList(store.get("recent", [])));
      const items = store.get("listItems", {});
      for (const k of Object.keys(items)) items[k] = fixList(items[k]);
      store.set("listItems", items);
      const q = store.get("quiz", null);
      if (q) {
        const late = (day) => day >= m.day;
        const ids = (arr, day) => (arr || []).map((id) => map(id, late(day)));
        const prog = {};
        for (const [id, p] of Object.entries(q.progress || {})) {
          const n = map(Number(id), late(p[2]));
          if (n != null) prog[n] = p;
        }
        q.progress = prog;
        for (const [day, r] of Object.entries(q.daily || {})) r.ids = ids(r.ids, Number(day));
        for (const [day, l] of Object.entries(q.log || {})) for (const k of Object.keys(l))
          l[k] = (l[k] || []).map(([id, pick]) => [map(id, late(Number(day))), pick]).filter(([id]) => id != null);
        if (q.draft) q.draft.ids = ids(q.draft.ids, q.draft.day);
        if (q.pd) q.pd.ids = ids(q.pd.ids, q.pd.day);
        store.set("quiz", q);
      }
    }
    store.set("ids2026-12", true);
  })().catch(() => {}));                             // offline: try again next time
}
const saved = () => store.get("saved", []);            // [{id, ts}]
const recent = () => store.get("recent", []);          // [{id, ts}]
const wishlist = () => store.get("wishlist", []);      // [{word, ts}]
const isSaved = (id) => saved().some((r) => r.id === id);
// The phone's share sheet: while it is open, and a moment after it closes, a tap only closes
// it; it never opens the word or link that lies under the finger (user, 12 Dec 2026).
let shareBusy = false, shareCalm = 0;
const shareSettling = () => shareBusy || performance.now() < shareCalm;
document.addEventListener("click", (ev) => { if (shareSettling()) { ev.preventDefault(); ev.stopPropagation(); } }, true);
function shareSafely(data) {
  shareBusy = true;
  return navigator.share(data).finally(() => { shareBusy = false; shareCalm = performance.now() + 700; });
}
// A quick tap that still counts while a swiped page is settling into place (iPhone drops the
// click then, so a button seemed dead for a second after each swipe; user, 12 Dec 2026).
// One tap counts once: while the page is still gliding, iPhone can't cancel the click that follows
// the touch, so the click is ignored for a moment after a touch has already counted (the heart
// saved and at once unsaved the word; user, 12 Dec 2026).
function onTap(el, fn) {
  let t0 = null, tapped = 0;
  el.addEventListener("touchstart", (ev) => { const t = ev.touches[0]; t0 = { x: t.clientX, y: t.clientY, at: performance.now() }; }, { passive: true });
  el.addEventListener("touchend", (ev) => {
    const t = ev.changedTouches[0], s = t0; t0 = null;
    if (!s || Math.hypot(t.clientX - s.x, t.clientY - s.y) > 10 || performance.now() - s.at > 700) return;
    if (ev.cancelable) ev.preventDefault();    // (no late second click)
    if (!shareSettling()) { tapped = performance.now(); fn(ev); }
  });
  el.addEventListener("click", (ev) => {        // mouse and keyboard
    if (performance.now() - tapped < 800) { ev.preventDefault(); return; }
    fn(ev);
  });
}
function toggleSaved(id) {
  const now = saved().filter((r) => r.id !== id);
  if (now.length === saved().length) { now.unshift({ id, ts: Date.now() }); Review.addId(id); }
  store.set("saved", now);
  return now.some((r) => r.id === id);
}
function addRecent(id) {
  Quick.remember(data.byId.get(id));
  Search.look(id);            // how often each word is looked up (Search's "3rd look" tag)
  store.set("recent", [{ id, ts: Date.now() }, ...recent().filter((r) => r.id !== id)].slice(0, 25));
}
const onWishlist = (w) => wishlist().some((r) => r.word.toLowerCase() === w.toLowerCase());
function toggleWish(w) {
  const now = wishlist().filter((r) => r.word.toLowerCase() !== w.toLowerCase());
  if (now.length === wishlist().length) now.unshift({ word: w, ts: Date.now() });
  store.set("wishlist", now);
  return onWishlist(w);
}

// ---- data ------------------------------------------------------------------
const data = { index: null, byId: new Map(), byNorm: new Map(), defs: new Map(), cols: null, extras: null, pron: {} };
async function json(path) {
  const r = await fetch(path);
  if (!r.ok) throw new Error(path + " " + r.status);
  return r.json();
}
async function loadIndex() {
  if (data.index) return;
  // Every word's respelling comes with the index (data/pron.json, ~270 KB), so list cards are drawn
  // already showing how each word is said (they used to wait for each word's own file).
  const [rows, pron] = await Promise.all([json("data/index.json"), json("data/pron.json").catch(() => ({}))]);
  data.pron = pron || {};
  data.index = rows.map(([id, word, type, preview, f]) => ({ id, word, type, preview, f, norm: word.toLowerCase(), lo: loose(word.toLowerCase()) }));
  for (const e of data.index) {
    data.byId.set(e.id, e);
    if (!data.byNorm.has(e.norm)) data.byNorm.set(e.norm, []);
    data.byNorm.get(e.norm).push(e);
  }
  Quick.restore();          // quick words opened before, for Recent / Saved
}
async function definition(id) {
  if (Quick.isQuick(id)) return Quick.definition(id);
  // One small file per word (tools/build_web.py d/<id>.json).
  if (!data.defs.has(id)) data.defs.set(id, json(`data/d/${id}.json`).then((d) => ({ [id]: d })).catch((err) => { data.defs.delete(id); throw err; }));
  const n = id;
  const chunk = await data.defs.get(n);
  return chunk[id];
}
const collections = async () => (data.cols ??= await json("data/collections.json"));
const extras = async () => (data.extras ??= await json("data/extras.json"));

// ---- search --------------------------------------------------------------
// The app's order (DictionaryDb.search): exact matches, then an irregular
// form's word ("went" → go), Wordly's words starting with the letters, quick
// (WordNet) words starting with them, then Wordly's words containing them.
// Quick words come from files fetched while typing (quick.js Quick.prepare).
// Hyphens, spaces and apostrophes don't matter ("soi disant" finds Soi-disant).
const loose = (s) => s.replace(/[-\s'’–]/g, "");
function search(q, limit = 60) {
  q = q.trim().toLowerCase();
  if (!q) return [];
  const lq = loose(q), useLoose = lq.length >= 3;
  const exact = [], starts = [], contains = [];
  for (const e of data.index) {
    if (e.norm === q || (useLoose && e.lo === lq)) exact.push(e);
    else if (e.norm.startsWith(q) || (useLoose && e.lo.startsWith(lq))) starts.push(e);
    else if (e.norm.includes(q)) contains.push(e);
  }
  const seen = new Set();
  return [...exact, ...Quick.exact(q), ...Quick.irregularNow(q), ...starts, ...Quick.startingWith(q, limit), ...contains]
    .filter((e) => !seen.has(e.id) && seen.add(e.id)).slice(0, limit);
}
// ---- looking up a picked word (same rules as the Android card) ----------
// Dropped-g speech spellings in books: "goin'", "lookin", "hopin" -> going/go,
// looking/look, hoping/hope. The "-ing" form comes first, then the bare verb.
function droppedG(w) {
  const g = w.replace(/['’]+$/, "");
  if (g.length < 4 || !g.endsWith("in") || g.includes(" ")) return [];
  const st = g.slice(0, -2);
  const silentE = /[^aeiou][aeiou][^aeiouwxy]$/.test(st);   // hop-in is hope, hopp-in is hop
  const out = [g + "g", ...(silentE ? [st + "e", st] : [st, st + "e"])];
  if (/([^aeiouls])\1$/.test(st)) out.push(st.slice(0, -1));
  return out;
}
// Plain forms of a word, each flagged when it's only an inflection (same word).
function baseForms(w) {
  const out = [[w, true]];
  const undouble = (s) => (s.length >= 3 && s.at(-1) === s.at(-2) && !"aeiouls".includes(s.at(-1)) ? s.slice(0, -1) : null);
  const drop = (suffix, same, ...ends) => {
    if (!w.endsWith(suffix) || w.length <= suffix.length + 1) return;
    const stem = w.slice(0, -suffix.length);
    for (const e of ends) out.push([stem + e, same]);
    const u = undouble(stem);
    if (u) out.push([u, same]);
  };
  if (w.endsWith("'s")) out.push([w.slice(0, -2), true]);
  for (const f of droppedG(w)) out.push([f, true]);
  drop("ies", true, "y"); drop("es", true, ""); if (!w.endsWith("ss")) drop("s", true, "");
  drop("ied", true, "y"); drop("ed", true, "", "e"); drop("ing", true, "", "e");
  drop("ier", false, "y"); drop("er", false, "", "e"); drop("iest", false, "y"); drop("est", false, "", "e");
  drop("ically", false, "ic"); drop("ily", false, "y"); drop("ly", false, "", "le");
  const seen = new Set();
  return out.filter(([f]) => f.length >= 2 && !seen.has(f) && seen.add(f));
}
const ENDINGS = ["ization", "isation", "fulness", "iveness", "ousness", "ically", "ation", "ition", "ments",
  "ively", "ously", "ness", "ment", "ance", "ence", "able", "ible", "less", "ally", "ical", "ious", "ity", "ous",
  "ive", "ism", "ist", "ize", "ise", "ify", "ful", "ing", "ion", "ly", "ic", "al", "er", "or", "ed", "es", "s", "y", "e"];
function relatedTo(w, limit = 6) {
  if (w.length < 5 || w.includes(" ")) return [];
  const end = ENDINGS.find((e) => w.endsWith(e) && w.length - e.length >= 4);
  let stem = end ? w.slice(0, -end.length) : w.slice(0, -1);
  while (stem.length >= 4) {
    const hits = data.index.filter((e) => e.norm.startsWith(stem) && e.norm !== w && !e.norm.includes(" "))
      .sort((a, b) => Math.abs(a.word.length - w.length) - Math.abs(b.word.length - w.length));
    if (hits.length) return hits.slice(0, limit);
    stem = stem.slice(0, -1);
    if (stem.length < w.length - 5) break;
  }
  return [];
}
// Wordly's word first, else a quick (WordNet) one — DictionaryDb.entriesFor.
const entriesFor = (norm) => data.byNorm.get(norm) || (Quick.exact(norm).length ? Quick.exact(norm) : null);
/** Fetches the quick files lookUp may need (call before it). */
const prepareLookUp = (text) => {
  const w = text.trim().toLowerCase();
  return Promise.all([...baseForms(w).map(([f]) => Quick.shard(f)), Quick.prepare(w)]);
};
function lookUp(text) {
  const w = text.trim().toLowerCase();
  const bare = new Set(droppedG(w).slice(1));   // only a verb loses its "-ing" (Colin isn't "col")
  for (const [form, same] of baseForms(w)) {
    let hits = entriesFor(form);
    if (hits && bare.has(form)) {
      const verbs = hits.filter((e) => e.type.startsWith("v"));
      if (!verbs.length) continue;
      hits = [...verbs, ...hits.filter((e) => !verbs.includes(e))];   // "doin'" opens on the verb
    }
    if (hits) return { entries: hits, missing: same ? null : text.trim() };
  }
  // An irregular form ("ran", "mice") is the same word as its base.
  const irregular = Quick.irregularNow(w);
  if (irregular.length) return { entries: irregular, missing: null };
  // Written with or without a hyphen or space ("soi disant", "wellbeing").
  const lw = loose(w);
  const spaced = lw.length >= 3 ? data.index.filter((e) => e.lo === lw) : [];
  if (spaced.length) return { entries: spaced, missing: null };
  return { entries: [], missing: text.trim() };
}
// What a sharing app adds around the words (same as Android's sharedWords):
// Kindle sends “stubborn,” + a blank line + “— Never Lie by Freida McFadden https://…”
// → “stubborn,”. Links and “— Title by Author” lines go; the first line stays.
function sharedWords(text) {
  const lines = text.replace(/https?:\/\/\S+/g, ' ').split(/\r?\n/).map((l) => l.trim())
    .filter((l) => l && !/^(—|–|- )/.test(l));
  const first = lines[0] || "";
  const q = first.match(/^["“”'‘’«](.+)["“”'‘’»][,.;:!?]*$/);
  return q ? q[1] : first;
}
const tidy = (raw) => sharedWords(raw).replace(/[’‘]/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
  .replace(/\s+/g, " ").slice(0, 60).replace(/^./, (c) => c.toUpperCase());

// ---- word of the day (same pick as the app) -------------------------------
function wordOfTheDay() {
  // Painted world: the day's picture word, once its list is loaded (Painted.load()).
  const pid = Painted.todayId(), pe = pid != null && data.byId.get(pid);
  if (pe) { const day = Math.floor(Date.now() / 86400000); return { entry: pe, seed: ((day % 10) + 10) % 10 }; }
  // DictionaryDb.featurableIds(); an older cached word list without the flag
  // falls back to single short words.
  let pool = data.index.filter((e) => e.f);
  if (!pool.length) pool = data.index.filter((e) => !e.word.includes(" ") && e.word.length <= 16);
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  const i = (((day * 1103515245 + 12345) % pool.length) + pool.length) % pool.length;
  return { entry: pool[i], seed: ((day % 10) + 10) % 10 };
}

// ---- screens -------------------------------------------------------------
const SECTIONS = {
  "Topics": ["Words by subject, from law to emotions", 7, "◎"],
  "Persuasion toolkit": ["The words of rhetoric and argument", 6, "❝"],
  "Curiosities": ["Idioms, word stories, look-alikes and more", 4, "✦"],
  "Idioms by theme": ["Idioms sorted by what they're about", 9, "❞"],
  "Lost words": ["Rare, forgotten words from dawn to midnight", 7, "☾"],
};
const COLOR = { gre: 1, ielts: 6, core: 9 };
const GLYPH = { gre: "🎓︎", ielts: "✓", core: "Aa" };

function row(e) {
  return `<a class="row" href="#/word/${e.id}"><span class="w">${esc(e.word)}</span><span class="t">${pos(e.type)}</span>
    <div class="p">${esc(e.preview || "")}</div></a>`;
}
function topBar(title, back = true) {
  return `<div class="bar">${back ? `<button class="icon-btn" onclick="appBack()" aria-label="Back">${ICON.back}</button>` : ""}<h1>${esc(title)}</h1></div>`;
}

// ---- the app's look: collection colours and icons (Collections.kt) -------
const COL_SEED = {
  gre: 1, ielts: 6, core: 9,
  virtues: 4, flaws: 7, rudeness: 0, villainy: 2, characters: 5, emotions: 9, law: 8, power: 3,
  money: 1, health: 6, mind: 4, science: 2, argument: 7, language: 0, logic: 2,
  per_art: 3, per_logic: 6, per_figures: 8, per_speeches: 1, per_winning: 5,
  eponyms: 5, foreign: 8, idioms: 1, phrasal: 0, confused: 4, second: 2, stories: 7,
  idm_body: 0, idm_animals: 5, idm_food: 3, idm_money: 8, idm_sea: 6, idm_war: 1, idm_nature: 9,
  idm_games: 4, idm_secrets: 2, idm_talk: 7, idm_friends: 5, idm_work: 0, idm_time: 8, idm_trouble: 3, idm_success: 1,
  lost_dawn: 6, lost_day: 3, lost_evening: 8, lost_night: 2,
};
const COL_ICON = {
  gre: "ic_col_gre", ielts: "ic_col_exam", core: "ic_col_book", virtues: "ic_col_star", flaws: "ic_col_warning",
  rudeness: "ic_col_crown", villainy: "ic_col_mask", characters: "ic_col_people", emotions: "ic_col_heart",
  law: "ic_col_scales", power: "ic_col_capitol", money: "ic_col_money", health: "ic_col_pulse", mind: "ic_col_head",
  science: "ic_col_flask", argument: "ic_col_chat", language: "ic_col_book", logic: "ic_col_bulb",
  eponyms: "ic_col_badge", foreign: "ic_col_globe", idioms: "ic_col_quote", confused: "ic_col_notequal",
  second: "ic_col_venn", stories: "ic_col_scroll", phrasal: "ic_col_book",
  per_art: "ic_col_chat", per_logic: "ic_col_warning", per_figures: "ic_col_quote", per_speeches: "ic_col_capitol",
  per_winning: "ic_col_people", idm_body: "ic_col_head", idm_money: "ic_col_money", idm_sea: "ic_col_globe",
  idm_war: "ic_col_warning", idm_games: "ic_col_badge", idm_secrets: "ic_col_mask", idm_talk: "ic_col_chat",
  idm_friends: "ic_col_people", idm_time: "ic_col_pulse", idm_success: "ic_col_star", idm_trouble: "ic_col_scales",
  lost_dawn: "ic_col_bulb", lost_day: "ic_col_people", lost_evening: "ic_col_chat", lost_night: "ic_col_heart",
};
const colSeed = (id, fallback) => COL_SEED[id] ?? fallback;
const colIcon = (id) => COL_ICON[id] || (id.startsWith("fam_") ? "ic_col_root" : id.startsWith("idm_") ? "ic_col_quote" : "ic_collections");
// Section cards on the home page (SectionStyle in Collections.kt).
const SECTION = {
  "Exam prep": ["GRE, IELTS and TOEFL word lists", 1, "ic_col_exam"],
  "Topics": ["Words by subject, from law to emotions", 8, "ic_col_globe"],
  "Persuasion toolkit": ["The words of rhetoric and argument", 5, "ic_col_chat"],
  "Curiosities": ["Idioms, word stories, look-alikes and more", 2, "ic_col_star"],
  "Idioms by theme": ["Idioms sorted by what they're about", 4, "ic_col_quote"],
  "Lost words": ["Rare, forgotten words from dawn to midnight", 7, "ic_col_scroll"],
};
const OPEN_SECTION = "Exam prep";
const icon = (name, cls = "") => `<span class="ico ${cls}">${ICONS[name] || ""}</span>`;

// The Word of the Day's badge (ic_sun.xml).
const SUN = '<svg viewBox="0 0 24 24" width="19" height="19"><circle cx="12" cy="12" r="4.4" fill="#fff"/><path d="M12 2.4v1.8M12 19.8v1.8M2.4 12h1.8M19.8 12h1.8M5.2 5.2l1.3 1.3M17.5 17.5l1.3 1.3M5.2 18.8l1.3-1.3M17.5 6.5l1.3-1.3" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
// The menu glyph (MenuGlyph): three rounded lines, the last one half as long.
const MENU_GLYPH = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 5h18M1 10h18M1 15h10"/></svg>';
// The app's ribbon "W" (res/drawable/ic_logo.xml).
const LOGO = `<svg viewBox="0 0 108 108" aria-hidden="true"><defs>
<linearGradient id="lg1" gradientUnits="userSpaceOnUse" x1="24.1" y1="32.55" x2="39.05" y2="75.45"><stop offset="0" stop-color="#56E3CF"/><stop offset="1" stop-color="#2FA7C9"/></linearGradient>
<linearGradient id="lg2" gradientUnits="userSpaceOnUse" x1="54" y1="42.95" x2="68.95" y2="75.45"><stop offset="0" stop-color="#B57CF5"/><stop offset="1" stop-color="#8A56E6"/></linearGradient>
<linearGradient id="lg3" gradientUnits="userSpaceOnUse" x1="39.05" y1="75.45" x2="54" y2="42.95"><stop offset="0" stop-color="#2B5FD9"/><stop offset="1" stop-color="#3D86EE"/></linearGradient>
<linearGradient id="lg4" gradientUnits="userSpaceOnUse" x1="68.95" y1="75.45" x2="83.9" y2="32.55"><stop offset="0" stop-color="#E0588F"/><stop offset="1" stop-color="#F57BA8"/></linearGradient>
</defs><g fill="none" stroke-width="14.3" stroke-linecap="round" transform="translate(54 54) scale(1.3) translate(-54 -54)">
<path d="M24.1 32.55L39.05 75.45" stroke="url(#lg1)"/><path d="M54 42.95L68.95 75.45" stroke="url(#lg2)"/>
<path d="M39.05 75.45L54 42.95" stroke="url(#lg3)"/><path d="M68.95 75.45L83.9 32.55" stroke="url(#lg4)"/></g></svg>`;

// ---- Kotlin's seeded Random (XorWow), so day-based colours match the app ----
function kotlinRandom(seedBig) {
  const s = BigInt.asIntN(64, BigInt(seedBig));
  let x = Number(BigInt.asIntN(32, s)), y = Number(BigInt.asIntN(32, s >> 32n)), z = 0, w = 0;
  let v = ~x, addend = ((x << 10) ^ (y >>> 4)) | 0;
  const nextInt = () => {
    let t = x;
    t = t ^ (t >>> 2);
    x = y; y = z; z = w;
    const v0 = v;
    w = v0;
    t = (t ^ (t << 1)) ^ v0 ^ (v0 << 4);
    v = t | 0;
    addend = (addend + 362437) | 0;
    return (t + addend) | 0;
  };
  for (let i = 0; i < 64; i++) nextInt();
  return {
    nextInt(until) {
      if ((until & -until) === until) {
        const bits = 31 - Math.clz32(until);
        return bits === 0 ? 0 : (nextInt() >>> (32 - bits));
      }
      let bits, val;
      // (Kotlin's Int arithmetic wraps at 32 bits; | 0 does the same here.)
      do { bits = nextInt() >>> 1; val = bits % until; } while (((bits - val + (until - 1)) | 0) < 0);
      return val;
    },
  };
}
// Hue groups (Palette.kt): greens, blues, pinks, warms — the home cards each take a different one.
const FAMILY = [0, 1, 1, 2, 2, 3, 3, 3, 0, 0];
const family = (i) => FAMILY[((i % 10) + 10) % 10];
// Palette.challenge(day): a fresh hue daily, never the Word of the Day's hue
// family that day, nor the same family as the day before.
function challengeSeed(day, depth = 1) {
  const avoid = new Set([family(day)]);
  if (depth > 0) avoid.add(family(challengeSeed(day - 1, depth - 1)));
  let choices = [...Array(10).keys()].filter((i) => !avoid.has(family(i)));
  if (!choices.length) choices = [...Array(10).keys()];
  return choices[kotlinRandom(BigInt(day) * 7919n + 17n).nextInt(choices.length)];
}
const epochDay = () => { const n = new Date(); return Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 86400000); };

// ---- views and the router (screens change the way the app's do) ----------
let $view = null;
let tracker = null;           // the current page's RevealTracker
const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let navIndex = 0;             // position in history, to tell back from forward
const scrolls = new Map();    // each screen's scroll, kept for coming back

function newView() {
  const v = document.createElement("div");
  v.className = "view";
  return v;
}

// ---- home (SearchScreen.kt) ----------------------------------------------
const BG_ICONS = ["ic_bg_book", "ic_bg_bulb", "ic_bg_atom", "ic_bg_quote", "ic_bg_globe", "ic_bg_quill",
  "ic_bg_cap", "ic_bg_search", "ic_bg_star", "ic_bg_bubble", "ic_bg_flask", "ic_bg_compass"];
const BG_COLORS = ["#B08D57", "#3E8E9E", "#7E6BB0", "#9E5A63", "#4E9E7A", "#C06A93", "#5A7FB0", "#C0913E"];
const BG_SLOTS = [[true, 0.10, 0.0], [true, 0.55, 1.3], [false, 0.06, 2.6], [false, 0.51, 3.9]];
function bgIcons() {
  // Two faint icons each side of the logo, drifting ±5 px; which icons and
  // colours is reshuffled every time home is shown (positions stay put).
  const pool = [...BG_ICONS].sort(() => Math.random() - 0.5);
  return `<div class="bg-icons">${BG_SLOTS.map(([left, y, phase], i) => {
    const color = BG_COLORS[Math.floor(Math.random() * BG_COLORS.length)];
    const delay = -(((phase / (2 * Math.PI)) % 1) * 11000);
    return `<span class="bg-icon" style="${left ? "left:20px" : "right:20px"};top:${(y * 100).toFixed(0)}%;color:${color};animation-delay:${delay.toFixed(0)}ms">${ICONS[pool[i]]}</span>`;
  }).join("")}</div>`;
}

// A word in a list as its own soft-coloured card (ColorCards.kt): the word and
// its type, how it is said, the start of its meaning, and a round speaker to
// hear it. The word's page opens in the card's colour.
const Cards = (() => {
  const BRIGHT = ["#4FC3BB", "#6FA0F0", "#9A8BF5", "#CE7FD4", "#F0809F", "#F2896C", "#E8A44A", "#D3B13F", "#83C566", "#54C495"];
  const own = (id) => (((id % 1009) * 37) % 101) % 10;
  /* Which colour each word of a list wears: kept in `map` once given (removing a
     word never repaints the others), and never the hue group of the two cards before it. */
  function seeds(ids, map = new Map()) {
    ids.forEach((id, i) => {
      if (map.has(id)) return;
      const near = (...at) => at.map((d) => ids[i + d]).filter((x) => map.has(x)).map((x) => family(map.get(x)));
      const want = own(id), all = Array.from({ length: 10 }, (_, k) => (want + k * 3) % 10);
      const free = (set) => all.find((c) => !set.includes(family(c)));
      map.set(id, free(near(-2, -1, 1, 2)) ?? free(near(-1, 1)) ?? want);
    });
    return map;
  }
  function tint(seed) {
    const pw = document.documentElement.dataset.pwg;   // a painted page sets its own light or dark
    const page = pw || getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#13171B";
    const [soft, mid] = PALETTE[seed];
    return (pw ? document.documentElement.dataset.pwd === "1" : Settings.isDark())
      ? `--c1:${lerpHex(page, soft, 0.52)};--c2:${lerpHex(page, soft, 0.20)};--ce:${lerpHex(page, soft, 0.82)};--ca:${BRIGHT[seed]}`
      : `--c1:${lerpHex(page, soft, 0.15)};--c2:${lerpHex(lerpHex(page, "#FFFFFF", 0.4), soft, 0.04)};--ce:${lerpHex(page, soft, 0.30)};--ca:${mid}`;
  }
  function html(e, seed, wordHtml = esc(e.word)) {
    const phrase = e.word.includes(" ") || /^(idm|phr|exp)/.test(e.type);
    return `<a class="lcard sheen" data-press="0.98" draggable="false" href="#/word/${e.id}?c=${seed}" style="${tint(seed)}"><div class="wrow">
      <div class="lch"><div class="lct"><div class="lcw"><span class="w">${wordHtml}</span><span class="t">${pos(e.type)}</span></div>${phrase ? "" : data.pron[e.id] ? `<div class="lcp" data-ok="1">${Word.sayItHtml(data.pron[e.id])}</div>` : `<div class="lcp" data-i="${e.id}">&nbsp;</div>`}</div>
        ${phrase ? `<span class="lcs q" aria-hidden="true" style="background:${gradient(seed)}">“”</span>`
      : `<span class="lcs" role="button" aria-label="Hear ${esc(e.word)}" data-w="${esc(e.word)}" data-i="${e.id}" style="background:${gradient(seed)}">${Word.SPEAKER}</span>`}</div>
      <div class="g">${esc(e.preview || "")}</div></div></a>`;
  }
  const pronOf = async (id) => { if (data.pron[id]) return data.pron[id]; try { const d = await definition(id); return (d && d[2]) || null; } catch (_) { return null; } };
  // As a card comes into view it glints once and learns how its word is said
  // (that lives in the word's own file, so the word also opens at once).
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((x) => {
    const card = x.target;
    card.seen = x.isIntersecting;
    if (!x.isIntersecting) return;
    card.classList.add("on");
    setTimeout(async () => {
      const slot = card.querySelector(".lcp");
      if (!card.seen || !card.isConnected || !slot || slot.dataset.ok) return;
      slot.dataset.ok = "1";
      const pron = await pronOf(Number(slot.dataset.i));
      if (pron) slot.innerHTML = Word.sayItHtml(pron); else slot.remove();
    }, 140);
  }), { rootMargin: "60px" }) : null;
  const watch = (root) => root.querySelectorAll?.(".lcard:not([data-io])").forEach((c) => { c.dataset.io = "1"; if (io) io.observe(c); else c.classList.add("on"); });
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && watch(n)))).observe(document.body, { childList: true, subtree: true });
  // The speaker says the word; the rest of the card opens it.
  let talking = null;
  Word.speech.listeners.add(() => talking?.classList.toggle("talk", Word.speech.preparing || Word.speech.speaking));
  addEventListener("click", async (ev) => {
    const b = ev.target.closest && ev.target.closest(".lcs[data-w]");
    if (!b || ev.defaultPrevented) return;
    ev.preventDefault(); ev.stopPropagation();
    talking?.classList.remove("talk");
    talking = b;
    Word.speak(b.dataset.w, await pronOf(Number(b.dataset.i)));
  });
  return { seeds, html };
})();

function collectionCard(c, fallbackSeed) {
  return `<a class="ccard sheen soft" data-press href="#/collection/${c.id}" style="background:${gradient(colSeed(c.id, fallbackSeed))}">
    <h3>${esc(c.title)}</h3><p>${esc(c.blurb)}</p><span class="spacer"></span>
    <span class="badge2">${icon(colIcon(c.id))}</span></a>`;
}
const surpriseTile = () => `<a class="ccard quiet" data-press href="#/random"><h3>Surprise me</h3><p>A random word</p>
  <span class="spacer"></span><span class="badge2">${die()}</span></a>`;
const die = () => `<svg class="ico" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7">
  <rect x="1.4" y="1.4" width="17.2" height="17.2" rx="4.6"/><g fill="currentColor" stroke="none">
  <circle cx="6" cy="6" r="1.7"/><circle cx="14" cy="6" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="6" cy="14" r="1.7"/><circle cx="14" cy="14" r="1.7"/></g></svg>`;
function sectionCard(title, blurb, seed, iconName, href) {
  return `<a class="scard sheen soft" data-press href="${href}" style="background:${gradient(seed)}">
    <h3>${esc(title)}</h3><p>${esc(blurb)}</p><span class="badge2">${icon(iconName)}</span></a>`;
}

// The Daily Challenge banner lives in quiz.js (stage 5).

// iPhone, in Safari (not yet added to the home screen), from the second visit:
// a small card showing how to install Wordly, until it is closed.
const SHARE_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M7 11H5v10h14V11h-2"/></svg>';
function installCard() {
  const standalone = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  if (!IS_IOS || standalone || store.get("a2hsClosed", false) || store.get("visits", 0) < 2) return "";
  return `<div class="a2hs" data-r><div class="a2t"><b>Put Wordly on your home screen</b>
    <span>Tap ${SHARE_ICON} Share below, then <b>Add to Home Screen</b>. It opens like an app and works offline.</span></div>
    <button class="a2x" aria-label="Close" onclick="store.set('a2hsClosed', true); this.closest('.a2hs').remove()">✕</button></div>`;
}
// Visits, counted once per opening of the app.
store.set("visits", store.get("visits", 0) + 1);

async function home(view, opts = {}) {
  const painted = !opts.explore && opts.query === undefined;
  await Painted.load().catch(() => {});   // Explore too: its word of the day must be the painted one (12 Dec fix)
  let { entry, seed } = wordOfTheDay();
  // Painted world: the day's word with its memory picture (only when it has one).
  // "#/?pw=word" previews any word that has a picture.
  if (painted) {
    const pw = new URLSearchParams(location.hash.split("?")[1] || "").get("pw");
    const pe = pw ? data.index.find((e) => e.word.toLowerCase() === pw.toLowerCase()) : null;
    if (pe) entry = pe;
    const p = Painted.pic(entry.word);
    if (p) return Painted.home(view, entry, seed, p, await extras().catch(() => null), (id) => data.byId.get(id));
  }
  const cols = await collections();
  const open = cols.filter((c) => c.group === OPEN_SECTION);
  const groups = [...new Set(cols.map((c) => c.group))].filter((g) => g !== OPEN_SECTION);
  const date = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const recents = recent().map((r) => data.byId.get(r.id)).filter(Boolean).slice(0, 5);
  const titleCls = entry.word.length <= 14 ? "" : entry.word.length <= 24 ? "m" : "s";
  const rows = [];
  for (let i = 0; i < open.length; i += 2) {
    const pair = open.slice(i, i + 2);
    rows.push(`<div class="crow" data-r>${pair.map((c, j) => collectionCard(c, i + j)).join("")}${pair.length === 1 ? surpriseTile() : ""}</div>`);
  }
  view.innerHTML = `
    <div class="hero" id="hero"><div class="topbar">
      <button class="roundbtn" aria-label="Menu" id="menu">${MENU_GLYPH}</button>
      <span class="brand"><span class="wm">Wordly</span></span>
      <a class="roundbtn" aria-label="My lists" href="#/lists/saved">${ICONS.ic_bookmark_outline}</a></div></div>
    ${Search.box("")}
    <div id="home-body">
      <a class="wotd3 sheen" data-press="0.98" data-r href="#/word/${entry.id}?c=${seed}&w=1" style="background:${gradient(seed)}">
        <div class="kick"><span class="bolt">${SUN}</span><span class="kt">WORD OF THE DAY</span><span class="date">${date}</span></div>
        <h2 class="${titleCls}">${esc(entry.word)}</h2><div class="pos">${pos(entry.type)}</div>
        <div class="say-slot"></div>
        ${entry.preview ? `<p>${esc(entry.preview)}</p>` : ""}
        <span class="more">Read more</span>
      </a>
      ${installCard()}
      ${Learn.banner(Review.planSeed(Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000)))}
      ${Review.banner()}
      <div data-r>${Quiz.banner()}</div>
      <div class="home-head" data-r><h2>Word collections</h2><a class="see" href="#/library?at=collections">See all</a></div>
      <div style="height:12px"></div>
      <div class="cgrid">${rows.join("")}</div>
      ${open.length % 2 === 0 ? `<div class="cgrid" data-r>${surpriseTile()}</div>` : ""}
      <div class="glabel" data-r>More collections</div>
      <div class="secrow" data-r>${sectionCard("Word families", "Learn one Greek or Latin root, unlock a whole family of words", 3, "ic_col_root", "#/families")}
      ${groups.map((g, i) => { const [blurb, s, ic] = SECTION[g] || ["Word collections", i, "ic_collections"];
        return sectionCard(g, blurb, s, ic, `#/section/${encodeURIComponent(g)}`); }).join("")}</div>
      ${recents.length ? `<div class="home-head" data-r style="padding-bottom:2px"><h2>Recent searches</h2><a class="see" href="#/lists/recent">See all</a></div>
        <div class="hrows">${recents.map((e) => `<div class="hrow-wrap" data-r>${Cards.html(e, Cards.seeds(recents.map((r) => r.id)).get(e.id))}</div>`).join("")}</div>` : ""}
      <div class="home-bottom"></div>${opts.explore || opts.query !== undefined ? '<div class="explore-pad"></div>' : ""}
    </div>${opts.explore || opts.query !== undefined ? Painted.dock("search") : ""}`;
  view.querySelectorAll(".wm").forEach(Motion.syncFlow);
  view.querySelectorAll("[data-r]").forEach((el) => tracker.add(el));
  view.querySelector("#menu").onclick = () => Menu.open();
  // Painted world search (approved mock-up): results on cards under the sky of the hour.
  if (opts.query !== undefined && typeof Sky !== "undefined") { Sky.paint(view, 186, "pws"); postcards(view, entry, seed, open, groups, recents); }
  Quiz.wireBanner(view);
  // How to say the day's word: it lives in the word's own file, so it slots
  // in as soon as that arrives (usually at once: it's fetched early).
  definition(entry.id).then((d) => {
    const slot = view.querySelector(".wotd3 .say-slot, .x-pc .say-slot");
    const pron = d && d[2];
    if (!slot || !pron) return;
    slot.innerHTML = `<span class="sayit onclr" role="button" aria-label="Hear the word">${Word.SPEAKER}<span class="sp">${Word.sayItHtml(pron)}</span></span>`;
    const say = slot.firstElementChild;
    say.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); Word.speak(entry.word, pron); });
    const talk = () => say.classList.toggle("talk", Word.speech.preparing || Word.speech.speaking);
    Word.speech.listeners.add(talk);
    const done = view.cleanup;
    view.cleanup = () => { Word.speech.listeners.delete(talk); done && done(); };
  }).catch(() => {});
  Search.attach(view, { hero: view.querySelector("#hero"), body: view.querySelector("#home-body"), ...opts });
}

// The Search page's cards, Design B2 "one sky, postcards" (user's pick, 12 Dec 2026; mock-up web/_mock/explore.html
// d=b v=2): each thing is a postcard, a painting on top in the page's own hour (each its own stretch of the same
// landscape, painted within an hour or two of now) and its words under it on the card. Today's word with its
// picture and the day's calendar leaf; today's review and the daily game side by side; the collections; the
// more collections in a row to swipe; the recent searches.
function postcards(view, entry, seed, open, groups, recents) {
  const body = view.querySelector("#home-body"), P = view._pwP;
  if (!body || !P) return;
  const lt = !P.dark, N = lt ? 0 : 1, rgba = Sky.rgba, H = P.h + 0.5;
  const ic = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const STAR = '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>', CHEV = '<path d="m9 6 6 6-6 6"/>',
    PLAY = '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>';
  const TYPEC = [["#7B5BD8", "#B5A6FF"], ["#2E9F6B", "#7BE0A0"], ["#2E7FE0", "#8CCBFF"], ["#C2335A", "#FF8FB1"], ["#B5651D", "#FFD36E"]], tc = (i) => TYPEC[i % 5][N];
  const fg = lt ? P.fg : "#FFFFFF", cardC = lt ? "#FFFFFF" : Sky.mixc(P.gs[1], "#FFFFFF", 0.08);
  const V = { "--xfg": fg, "--xmut": lt ? Sky.mixc(P.fg, P.g, 0.3) : "#CFC8EA", "--xacc": lt ? P.acc : "#FFC24B", "--xcard": cardC,
    "--xedge": lt ? "rgba(255,255,255,0)" : "rgba(255,255,255,.12)", "--xsh": lt ? `0 6px 18px ${rgba(P.fg, 0.08)}` : "none",
    "--xchip": lt ? rgba(P.fg, 0.06) : "rgba(255,255,255,.10)", "--xrcard": lt ? Sky.mixc("#FFFFFF", P.sky[2], 0.10) : Sky.mixc(P.gs[1], "#FFFFFF", 0.08), "--xcoral": lt ? "#E0604A" : "#FFC24B", "--xcoralink": lt ? "#FFFFFF" : "#2B1B54",
    // Design 2, a framed window in a glass card (user's pick, 12 Dec 2026): a softly lit rim round each postcard
    "--xglass": lt ? "linear-gradient(165deg, rgba(255,255,255,.92), rgba(255,255,255,.74))" : `linear-gradient(165deg, ${Sky.mixc(P.gs[1], "#FFFFFF", 0.16)}, ${Sky.mixc(P.gs[1], "#FFFFFF", 0.06)})`,
    "--xrim": lt ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.30)", "--xring": lt ? rgba(P.fg, 0.10) : "rgba(255,255,255,.14)", "--xsh2": lt ? rgba(P.fg, 0.12) : "rgba(0,0,0,.30)" };
  for (const k in V) view.style.setProperty(k, V[k]);
  // each painting a little before or after now, never crossing from day to night, each its own stretch of the landscape
  const near = (k) => { const o = [-1.5, 1.5, -0.75, 0.75, -2, 2, 0, 1][k % 8];
    for (const f of [1, 0.5, 0]) { const Pk = Sky.full((H + o * f + 24) % 24); if (Pk.dark === P.dark) return Pk; } return P; };
  const CR = [[150, 234, 347, 0], [0, 234, 347, 0], [150, 234, 347, 1], [60, 270, 340, 0], [120, 200, 333, 0], [0, 234, 347, 1]];
  const paint = (Pk, x, w, h, yb, m) => `<svg viewBox="${x} ${yb - h} ${w} ${h}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${m ? `<g transform="translate(384 0) scale(-1 1)">${Sky.scene(Pk)}</g>` : Sky.scene(Pk)}</svg>`;
  let ci = 0;
  const cut = (ratio) => { const k = ci++, [x, w, yb, m] = CR[k % CR.length]; return paint(near(k), x, w, w * ratio, yb, m); };
  const head = (t, href) => `<div class="xhead" data-r><h2>${t}</h2>${href ? `<a class="xsee" href="${href}">See all ${ic(CHEV, 2.4)}</a>` : ""}</div>`;
  // today's word
  const pic = typeof Painted !== "undefined" ? Painted.pic(entry.word) : null;   // (no calendar leaf here: the word of the day is plainly today's; user, 12 Dec 2026)
  const wotd = `<a class="xc x-pc" data-press="0.98" data-r href="#/word/${entry.id}?c=${seed}&w=1"><div class="x-row">${pic ? `<span class="x-ph"><img src="data/pics/${pic[0]}.webp" alt=""></span>` : ""}
      <div><div class="xk">Word of the day</div><h3>${esc(entry.word)}</h3><span class="x-pos" style="color:${tc(0)}">${pos(entry.type)}</span><br><span class="say-slot"></span></div></div>
      ${entry.preview ? `<p>${esc(entry.preview)}</p>` : ""}<div class="x-ft"><span class="x-rm">Read more ${ic(CHEV, 2.4)}</span></div></a>`;
  // today's review and the daily game
  const due = Review.dueCount();
  let q = {}; try { q = Quiz.summarize(); } catch (e) {}
  const size = q.dailySize || 10, r = q.dailyResult, doneN = r ? size : q.dailyAnswered || 0;
  const dots = Array.from({ length: size }, (_, i) => `<i class="${i < doneN ? "on" : ""}"></i>`).join("");
  const review = due ? `<a class="xc x-pt" data-press="0.97" href="#/review"><span class="x-bg">${paint(near(6), 14, 210, 106, 268, 0)}</span><span class="xk">Today's review</span>
      <b class="x-t">${due === 1 ? "1 word to review" : `${due} words to review`}</b><span class="x-gold">${Array.from({ length: Math.min(due, 10) }, () => ic(STAR, 0)).join("")}</span><span class="x-go">Start</span></a>` : "";
  const game = `<a class="xc x-pt" data-press="0.97" href="#/quiz"><span class="x-bg">${paint(near(1), 166, 214, 108, 332, 0)}</span><span class="xk">Daily challenge</span>
      <b class="x-t">${r ? `${r.score} of ${size} today` : q.dailyAnswered ? `${q.dailyAnswered} of ${size} done` : "Guess today's word"}</b><div class="x-dots">${dots}</div>
      <span class="x-go">${r ? "See how you did" : `${ic(PLAY)} ${q.dailyAnswered ? "Keep going" : "Play now"}`}</span></a>`;
  // the collections (and Surprise me), the more collections, the recent searches
  const tiles = [...open.map((c) => ({ href: `#/collection/${c.id}`, t: c.title })), { href: "#/random", t: "Surprise me" }];
  const more = [{ href: "#/families", t: "Word families", s: "Learn one Greek or Latin root, unlock a whole family of words" },
    ...groups.map((g) => ({ href: `#/section/${encodeURIComponent(g)}`, t: g, s: (SECTION[g] || ["Word collections"])[0] }))];
  const av = (e, i) => { const p = typeof Painted !== "undefined" ? Painted.pic(e.word) : null;
    return `<span class="x-av" style="background:${TYPEC[i % 5][0]}">${p ? `<img src="data/pics/${p[0]}.webp" alt="">` : esc(e.word[0].toUpperCase())}</span>`; };
  const keep = [...body.querySelectorAll(".a2hs, .plban")].map((x) => x.outerHTML).join("");   // the install card and the first week's plan stay as they are
  body.innerHTML = `<div class="xb">
      ${wotd}${keep}
      <div class="x-two${review ? "" : " one"}" data-r>${review}${game}</div>
      ${head("Word collections", "#/library?at=collections")}
      <div class="x-grid">${tiles.map((c) => `<a class="xc x-lc" data-press href="${c.href}" data-r><span class="x-bg">${cut(70 / 182)}</span><b>${esc(c.t)}</b></a>`).join("")}</div>
      ${head("More collections")}
      <div class="x-hs" data-r>${more.map((c) => `<a class="xc x-mc" data-press href="${c.href}"><div class="x-bg">${cut(72 / 152)}</div><b>${esc(c.t)}</b><small>${esc(c.s)}</small></a>`).join("")}</div>
      ${recents.length ? head("Recent searches", "#/lists/recent") + recents.slice(0, 4).map((e, i) => `<a class="xc x-rc" data-press="0.98" data-r href="#/word/${e.id}">${av(e, i)}<div class="x-tx"><b>${esc(e.word)}</b><i style="color:${tc(i)}">${pos(e.type)}</i><p>${esc(e.preview || "")}</p></div></a>`).join("") : ""}
    </div><div class="home-bottom"></div><div class="explore-pad"></div>`;
  body.querySelectorAll("[data-r]").forEach((el) => tracker.add(el));
}

// The Search screen (search.js, 13 Dec 2026): one layer always in the page, so a tap on a search
// button can open the iPhone keyboard at once; this page only keeps it open.
function searchPage(q) {
  return Search.page($view, q);
}

// The word page lives in word.js (stage 2).
async function wordPage(id, seed, opts) {
  if (Quick.isQuick(id)) await Quick.entry(id);     // a quick word opened from a link or a list
  return Word.render($view, id, seed, opts);
}
const speak = (w) => Word.speak(w);

// Collections, word families and My lists live in lists.js (stage 4).
const sectionPage = (group) => Lists.sectionPage($view, group);
const collectionPage = (id, opts) => Lists.collectionPage($view, id, opts);
const familiesPage = () => Lists.familiesPage($view);
const familyPage = (id, opts) => Lists.familyPage($view, id, opts);
const listsPage = (tab) => Lists.listsPage($view, tab);

// Every collection on one page (CollectionsScreen): exam prep, then "More
// collections" with Word families and each section; "Surprise me" fills the
// gap beside an odd last card, or runs full width at the end.
async function collectionsPage() {
  const cols = await collections();
  const open = cols.filter((c) => c.group === OPEN_SECTION);
  const groups = [...new Set(cols.map((c) => c.group))].filter((g) => g !== OPEN_SECTION);
  const rows = [];
  for (let i = 0; i < open.length; i += 2) {
    const pair = open.slice(i, i + 2);
    rows.push(`<div class="crow" data-r>${pair.map((c, j) => collectionCard(c, i + j)).join("")}${pair.length === 1 ? surpriseTile() : ""}</div>`);
  }
  $view.innerHTML = Settings.subBar("Collections") + `<div class="cintro" data-r>Explore words by exam, by topic, or just for the fun of it.</div>
    <div style="height:14px"></div><div class="cgrid">${rows.join("")}</div>
    <div class="glabel" data-r>More collections</div>
    <div data-r>${sectionCard("Word families", "Learn one Greek or Latin root, unlock a whole family of words", 3, "ic_col_root", "#/families")}</div>
    ${groups.map((g, i) => { const [blurb, s, ic] = SECTION[g] || ["Word collections", i, "ic_collections"];
      return `<div data-r>${sectionCard(g, blurb, s, ic, `#/section/${encodeURIComponent(g)}`)}</div>`; }).join("")}
    ${open.length % 2 === 0 ? `<div class="cgrid" data-r style="padding-top:2px">${surpriseTile()}</div>` : ""}<div style="height:32px"></div>`;
  Settings.wireBack($view);
  $view.querySelectorAll("[data-r]").forEach((el) => tracker.add(el));
}

// Look up text picked in another app (look.js, stage 7): the Android popup's card.
const lookPage = (raw) => Look.page($view, raw);

function notFound() {
  // Painted world (13 Dec 2026): a card under the hour's sky.
  $view.innerHTML = Settings.subBar("") + `<div class="empty pwnf"><h2>Not found</h2><a class="btn filled" href="#/">Go home</a></div>`;
  Settings.wireBack($view);
  Settings.painted($view, 104, "pwnfv");
}

// ---- router --------------------------------------------------------------
let currentKind = null;       // "word" or "page": decides the transition
let currentKey = null;
let firstRoute = true;

async function route(ev) {
  const [path, query] = location.hash.replace(/^#/, "").split("?");
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  const params = new URLSearchParams(query || "");

  // Back or forward? Each history entry remembers its place in the trail.
  let returning = false;
  let swiped = false;           // iPhone's swipe-back: Safari has animated it already
  const st = history.state;
  if (st && typeof st.i === "number") {
    returning = st.i < navIndex;
    navIndex = st.i;
    swiped = returning && IS_IOS && !(performance.now() - (window.__appBackAt || 0) < 1500);
  } else if (swapping && swapping.to === location.hash) {
    // A page opened in another's place (swapTo: a redirect, Surprise me from a surprise word, Home with
    // nothing behind): it keeps that step's place in the trail and its way back, so Back skips the
    // page it replaced. `sp`: a word Surprise me opened (the next Surprise me replaces it).
    const c = swapping.carry;
    if (typeof c.i === "number") navIndex = c.i; else navIndex += 1;
    const sp = c.sp && /^(random|word)$/.test(parts[0] || "");
    history.replaceState({ i: navIndex, from: c.from ?? null, fh: c.fh ?? null, ...(sp ? { sp: 1 } : {}) }, "");
  } else {
    navIndex += 1;
    // `from`: the page this one was opened from. `fh`: that page's whole address as it was when you left
    // it (a list switched in place, the game's word tab…), for the word page's Back (nav.js; none on a
    // fresh start, where Back leads Home).
    const fh = ev && ev.oldURL ? new URL(ev.oldURL).hash || "#/" : null;
    history.replaceState({ i: navIndex, from: currentKey, fh }, "");
  }
  swapping = null;

  try {
    await loadIndex();
    await fixIds();
  } catch {
    $app.innerHTML = `<div class="empty noreach"><h2>Can't reach Wordly</h2>Connect to the internet once so Wordly can download its words.</div>`;
    document.getElementById("splash")?.remove();
    return;
  }

  $app.querySelector(".noreach")?.remove();
  // Redirects (no screen of their own): the page they lead to takes their place, way back and all.
  if (parts[0] === "random") {
    let pool = data.index.filter((e) => e.f);
    if (!pool.length) pool = data.index.filter((e) => !e.word.includes(" ") && e.word.length <= 16);
    history.replaceState({ ...(history.state || {}), sp: 1 }, "");      // a surprise word
    return swapTo(`#/word/${pool[Math.floor(Math.random() * pool.length)].id}`);
  }
  // The old Explore page and the old collections page are gone: both now live in the Library (13 Dec 2026).
  if (parts[0] === "explore") return swapTo("#/library");
  if (parts[0] === "collections") return swapTo("#/library?at=collections");

  const key = path || "/";
  const kind = parts[0] === "word" ? "word" : "page";
  if (currentKey) scrolls.set(currentKey, scrollY);

  // The new screen is built in its own layer, underneath; the old one is frozen on top (fixed where it
  // was, with its own backdrop and strip) BEFORE it cleans up or the next page sets any colour, so not a
  // single frame shows half of each (Motion.freeze, owner 16 Dec 2026). Then it fades out over the new one.
  const old = $view;
  if (old && !firstRoute) Motion.freeze(old, { hide: swiped });
  if (old) { old.cleanup && old.cleanup(); old.cleanupSearch && old.cleanupSearch(); old.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id")); }
  tracker && tracker.dispose();
  tracker = new Motion.RevealTracker({ firstDelay: firstRoute ? 0 : 250, returning });
  $view = newView();
  if (!firstRoute) $view.style.isolation = "isolate";     // (Home's posters stand at z 500: they stay in this layer)
  $app.appendChild($view);

  Motion.back = returning;     // (coming back: the page is simply there, its cards do not rise in again)
  try {
  switch (parts[0]) {
    case "word": await wordPage(Number(parts[1]), params.has("c") ? Number(params.get("c")) : undefined,
      { wotd: params.has("w"), returning }); break;
    case "search": await searchPage(parts.slice(1).join("/")); break;
    case "look": await lookPage(parts.slice(1).join("/")); break;
    case "section": await sectionPage(parts[1]); break;
    case "collection": await collectionPage(parts[1], { returning }); break;
    case "families": await familiesPage(); break;
    case "family": await familyPage(parts[1], { returning }); break;
    case "lists": listsPage(parts[1] || "saved"); break;
    case "library": await Library.page($view, { at: params.get("at"), returning }); break;
    case "collections": await collectionsPage(); break;
    case "explore": await home($view, { explore: true }); break;
    case "settings": (parts[1] === "font" ? Settings.fontPage : parts[1] === "layout" ? Settings.layoutPage : Settings.settingsPage)($view); break;
    case "more": Menu.morePage($view); break;
    case "about": Menu.aboutPage($view); break;
    case "privacy": Menu.privacyPage($view); break;
    case "say": Menu.sayGuidePage($view); break;
    case "review": await Review.page($view); break;
    case "notes": if (NoteDefs.some()) await NoteDefs.opened; Notes.page($view, { returning }); break;      // My notes: every word with notes (side menu, 20 Dec 2026)
    case "plan": Learn.planPage($view); break;
    case "progress": Learn.progressPage($view); break;
    case "quiz": await (parts[1] === "play" ? Quiz.playPage($view, { returning })
      : parts[1] === "words" ? Quiz.wordsPage($view, params.get("tab")) : Quiz.hubPage($view)); break;
    default: await home($view);
  }
  } finally { Motion.back = false; }

  const transitionKind = kind === "word" ? "toWord" : currentKind === "word" ? "fromWord" : "fade";
  // The new page in its place first (the old one is fixed, so this moves nothing on screen), and every
  // scroll listener told at once, so its first frame already has its strip, fold and bars right.
  Motion.restoreScroll(returning ? scrolls.get(key) || 0 : 0);
  if (!firstRoute) dispatchEvent(new Event("scroll"));
  if (firstRoute) {
    // First screen: the splash lifts away and the cards rise as it goes.
    document.getElementById("splash") && Motion.liftSplash();
    old && old.remove();
  } else if (swiped) {
    // Safari's swipe has just slid this page in from its snapshot: show it as
    // it is, without playing the app's own back transition on top.
    old && old.remove();
    Motion.settle($view);
  } else {
    Motion.transition(old, $view, transitionKind);
  }
  Settings.topColor();
  tracker.open(performance.now());
  window.__miniTitle && window.__miniTitle();      // the page's big title, below its sticky bar
  firstRoute = false;
  currentKind = kind;
  currentKey = key;
}
addEventListener("hashchange", route);
// Sub-pages: the small title beside the back button once the large one has scrolled away.
{
  let queued = false;
  const miniTitle = () => {
    queued = false;
    const sb = $view && $view.querySelector(".subbar");
    if (!sb) return;
    let h1 = sb.querySelector("h1");
    if (h1 && h1.textContent) { h1.classList.add("bigt"); sb.after(h1); }      // out of the sticky bar
    h1 = sb.nextElementSibling;
    if (!h1 || !h1.classList.contains("bigt")) return;
    sb.dataset.t = h1.textContent;
    sb.classList.toggle("mini", scrollY > 40);
  };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(miniTitle); } }, { passive: true });
  addEventListener("hashchange", () => { setTimeout(miniTitle, 0); setTimeout(miniTitle, 300); });
  window.__miniTitle = miniTitle;
}
history.scrollRestoration = "manual";
// Support links like ".../?look=word" too (easier to build in Shortcuts).
const startLook = new URLSearchParams(location.search).get("look");
if (startLook) history.replaceState(null, "", location.pathname + "#/look/" + encodeURIComponent(startLook));
route();
// The extras (stories, families, mix-ups) a word page shows: fetched quietly
// soon after opening, so the first word tapped never waits for them.
setTimeout(() => { extras().catch(() => {}); }, 1800);

// A finger on a word starts fetching its definition before the tap even
// lands, so the page usually opens with its text ready.
addEventListener("pointerdown", (e) => {
  const a = e.target.closest && e.target.closest('a[href^="#/word/"]');
  const m = a && a.getAttribute("href").match(/^#\/word\/(\d+)/);
  if (m && data.index) definition(Number(m[1])).catch(() => {});
}, { passive: true });

// iPhone Safari sometimes swallows the first tap on a link or button (it reads the tap
// as a "hover" while list rows are still fading in) and only a second tap
// opens it. A clean tap — finger lifted within half a second, moved under
// 10 px, page not scrolling — opens the link straight away instead.
{
  let t0 = null, lastScroll = 0;
  addEventListener("scroll", () => { lastScroll = performance.now(); }, { passive: true });
  addEventListener("touchstart", (e) => {
    // Links, buttons and the word page's tray buttons (Safari also held back
    // the tray's Back while a definition was still revealing).
    // (A long preview's round arrow opens it in place instead.)
    const a = e.touches.length === 1 && e.target.closest && !e.target.closest(".gmore")
      && e.target.closest('a[href^="#/"], button, [role="button"], .tray2 .slot');
    t0 = a && performance.now() - lastScroll > 120
      ? { a, x: e.touches[0].clientX, y: e.touches[0].clientY, at: performance.now() } : null;
  }, { passive: true });
  addEventListener("touchmove", (e) => {
    if (t0 && Math.hypot(e.touches[0].clientX - t0.x, e.touches[0].clientY - t0.y) > 10) t0 = null;
  }, { passive: true });
  addEventListener("touchend", (e) => {
    const t = t0; t0 = null;
    if (!t || performance.now() - t.at > 500 || !t.a.isConnected) return;
    e.preventDefault();                      // Safari's own (late) click won't follow
    t.a.click();                             // the link's usual click, its handlers included
  }, { passive: false });
}

// ---- long word previews in lists: 4 lines, a soft fade and an arrow -----
// Every list row's preview (.wrow .g) shows its first 4 lines; a longer one
// fades softly at the bottom. A tap anywhere on the row opens the word; only
// the round arrow at its bottom right opens the whole preview in place (the rows
// below glide down), and closes it again.
// A preview left open stays open when you come back to the list.
const Gist = (() => {
  const CHEV = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>`;
  // the Search page's postcards: the round arrow from the user's pick (12 Dec 2026)
  const CHEV2 = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
  const opened = new Set();                       // rows left open (by link + text)
  const keyOf = (g) => (g.closest("a")?.getAttribute("href") || "") + "|" + g.textContent.slice(0, 40);
  const more = (g) => (g.nextElementSibling?.classList.contains("gmore") ? g.nextElementSibling : null);
  function label(m, open) {
    m.setAttribute("aria-label", open ? "Show less of the meaning" : "Show more of the meaning");
    m.classList.toggle("gopen", open);
  }
  // null: nothing to tell (left open, or not on the page)
  const isOver = (g) => (g.classList.contains("gopen") || !g.isConnected || !g.clientHeight ? null : g.scrollHeight > g.clientHeight + 2);
  const measure = (g) => mark(g, isOver(g));
  // (all of them read first, then marked: turn by turn, the page was laid out anew for every row; 24 Dec 2026)
  const measureAll = (gs) => { const over = gs.map(isOver); gs.forEach((g, i) => mark(g, over[i])); };
  function mark(g, over) {
    if (over === null) return;
    if (g.classList.contains("gov") !== over) g.classList.toggle("gov", over);
    let m = more(g);
    if (over && !m) {
      m = document.createElement("span");
      m.className = "gmore"; m.setAttribute("role", "button");
      m.innerHTML = `<i>${g.closest(".view.pws") ? CHEV2 : CHEV}</i>`;
      label(m, false);
      g.after(m);
      if (opened.has(keyOf(g))) toggle(g, true);  // was left open: open at once
    } else if (!over && m) m.remove();
  }
  function toggle(g, instant = false) {
    const open = !g.classList.contains("gopen");
    const m = more(g);
    opened[open ? "add" : "delete"](keyOf(g));
    if (instant) { g.style.transition = "none"; }
    if (open) {
      g.style.maxHeight = g.scrollHeight + "px";
      g.classList.add("gopen");
      const done = () => { if (g.classList.contains("gopen")) g.style.maxHeight = "none"; };
      if (instant) { done(); g.offsetHeight; g.style.transition = ""; }
      else g.addEventListener("transitionend", function te(ev) {
        if (ev.propertyName !== "max-height") return;
        g.removeEventListener("transitionend", te); done();
      });
    } else {
      g.style.maxHeight = g.scrollHeight + "px";   // from its full height...
      g.offsetHeight;                              // (layout now)
      g.classList.remove("gopen");
      g.style.maxHeight = "";                      // ...back to 4 lines
    }
    if (m) label(m, open);
  }
  const ro = "ResizeObserver" in window ? new ResizeObserver((es) => measureAll(es.map((e) => e.target))) : null;
  let fresh = [];
  const watch = (root) => root.querySelectorAll?.(".wrow .g").forEach((g) => {
    if (g.dataset.gx) return;
    g.dataset.gx = "1";
    ro?.observe(g);
    if (fresh.push(g) === 1) setTimeout(() => { const gs = fresh; fresh = []; measureAll(gs); }, 30);   // also without a paint (fonts already loaded)
  });
  addEventListener("resize", () => measureAll([...document.querySelectorAll(".wrow .g[data-gx]")]));
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && watch(n))))
    .observe(document.body, { childList: true, subtree: true });
  watch(document.body);
  // The tap: only on the arrow, never the link around it.
  addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest(".gmore");
    if (!t) return;
    e.preventDefault(); e.stopPropagation();
    const v = t.closest(".view");
    if (v && v.onGistTap) { v.onGistTap(t.previousElementSibling); return; }   // the Search page lifts it into a big card
    toggle(t.previousElementSibling);
  }, true);
  return { measure, toggle };
})();

// Offline: keep the app and every word already read on this device.
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
// When the words themselves change (data/version.txt is new), the definition
// files kept on this phone are dropped, so every word is read fresh again.
fetch("data/version.txt", { cache: "no-cache" }).then((r) => (r.ok ? r.text() : null)).then(async (v) => {
  v = v && v.trim();
  if (!v) return;
  const had = store.get("dataVersion", null);
  if (had && had !== v && "caches" in window) { await caches.delete("wordly-data"); data.defs.clear(); }
  store.set("dataVersion", v);
}).catch(() => {});

// ---- mouse drag on sideways rows (desktop) -------------------------------
// Touch and touchpads already scroll the card rows sideways; this lets a mouse
// press-and-drag do the same. A drag never counts as a tap on the card under it.
// (On a computer, desk.js moves every page and row this way, so this one stands aside there.)
(() => {
  const ROWS = ".secrow, .chips, .lchips, .sortbar, .dstrip, .table, .ncard .xrow";
  let row = null, x0 = 0, left0 = 0, moved = false;
  addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || (typeof Desk !== "undefined" && Desk.on())) return;
    const r = e.target.closest(ROWS);
    if (!r || r.scrollWidth <= r.clientWidth + 1) return;
    row = r; x0 = e.clientX; left0 = r.scrollLeft; moved = false;
  });
  addEventListener("pointermove", (e) => {
    if (!row) return;
    const dx = e.clientX - x0;
    if (!moved && Math.abs(dx) < 6) return;
    if (!moved) { moved = true; row.style.scrollSnapType = "none"; row.style.scrollBehavior = "auto"; row.style.cursor = "grabbing"; document.body.style.userSelect = "none"; }
    row.scrollLeft = left0 - dx;
  });
  const end = () => {
    if (!row) return;
    const r = row; row = null;
    if (!moved) return;
    document.body.style.userSelect = ""; r.style.cursor = "";
    // let the cards settle on a snap point again, smoothly
    const from = r.scrollLeft;
    r.style.scrollSnapType = ""; r.style.scrollBehavior = "";
    r.scrollLeft = from;
    // swallow the click that ends a drag
    const eat = (c) => { c.preventDefault(); c.stopPropagation(); };
    addEventListener("click", eat, { capture: true, once: true });
    setTimeout(() => { removeEventListener("click", eat, { capture: true }); moved = false; }, 80);
  };
  addEventListener("pointerup", end);
  addEventListener("pointercancel", end);
  // links and images inside the rows would otherwise start a browser drag
  addEventListener("dragstart", (e) => { if (e.target.closest && e.target.closest(ROWS)) e.preventDefault(); });
})();
