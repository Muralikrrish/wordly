/* Wordly web — the long definitions among My notes (owner, 25 Dec 2026: "that it doesn't feel slow at all").
   A definition is a note whose id starts with "d-". There can be thousands, each 20,000 letters or more, so
   only its beginning (html: a title or two and the first paragraphs) stays with the other notes, for the cards
   and lists; its whole text waits squeezed in IndexedDB until it is opened, or searched.
   In the cloud they are users/{uid}/defs/{id}: the beginning in "head", the whole text squeezed in "z".
   The beginnings come down first, 300 at a time; then the texts, 20 at a time, quietly; the one being opened
   comes at once (need). The Android app does the same (ui/notes/DefStore.kt, NoteDefs.kt).
   Nothing here can stop the other notes: when a browser keeps no database, they are simply asked for again. */
"use strict";
const NoteDefs = (() => {
  const isDef = (n) => String(n && n.id !== undefined ? n.id : n).startsWith("d-");
  const ROW = ["id", "key", "word", "type", "kind", "color", "html", "created", "updated", "have"];
  const row = (n) => { const r = {}; for (const k of ROW) if (n[k] != null) r[k] = n[k]; return r; };

  // ---- a definition's beginning: whole blocks, until two that are not titles and 450 letters (as DefStore.headOf) ----
  const END = /<\/(p|h1|h2|h3|ul|ol|blockquote|table|div)>|<hr[^>]*>/g, OPEN = /<(ul|ol|blockquote|table|div)[\s>]/g, BOX = /^(ul|ol|blockquote|table|div)$/;
  function headOf(t) {
    if (t.length <= 900) return t;
    let a = 0, letters = 0, paras = 0, depth = 0;
    for (const m of t.matchAll(END)) {
      const z = m.index + m[0].length, part = t.slice(a, z), g = m[1] || ""; a = z;
      depth += (part.match(OPEN) || []).length - (BOX.test(g) ? 1 : 0); letters += part.replace(/<[^>]+>/g, "").trim().length;
      if (!g.startsWith("h")) paras++;
      if (depth <= 0 && paras >= 2 && letters >= 450) return t.slice(0, a);
    }
    return t;
  }

  // ---- squeezing (raw deflate); older Safari has no DecompressionStream, so a small one is here too -------------------
  const NATIVE = (() => { try { new DecompressionStream("deflate-raw"); new CompressionStream("deflate-raw"); return true; } catch { return false; } })();
  const through = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
  async function squeeze(text) {
    const b = new TextEncoder().encode(text);
    if (NATIVE) return through(b, new CompressionStream("deflate-raw"));
    const out = [];                                                     // (as it is, in blocks of 65,535)
    for (let i = 0; i === 0 || i < b.length; i += 65535) { const p = b.subarray(i, i + 65535), n = p.length; out.push(new Uint8Array([i + 65535 >= b.length ? 1 : 0, n & 255, n >> 8, ~n & 255, (~n >> 8) & 255]), p); }
    return new Uint8Array(await new Blob(out).arrayBuffer());
  }
  const open = async (z) => new TextDecoder().decode(NATIVE ? await through(z, new DecompressionStream("deflate-raw")) : inflate(z));
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB_ = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  function inflate(z) {
    let pos = 0, buf = 0, cnt = 0, out = new Uint8Array(Math.max(1024, z.length * 6)), len = 0, last = 0;
    const bits = (n) => { while (cnt < n) { buf |= z[pos++] << cnt; cnt += 8; } const v = buf & ((1 << n) - 1); buf >>>= n; cnt -= n; return v; };
    const room = (n) => { if (len + n > out.length) { const o = new Uint8Array((len + n) * 2); o.set(out); out = o; } };
    const table = (ls) => {
      const count = new Uint16Array(16), at = new Uint16Array(16), sym = [];
      for (const l of ls) count[l]++; count[0] = 0;
      for (let i = 1; i < 16; i++) at[i] = at[i - 1] + count[i - 1];
      ls.forEach((l, i) => { if (l) sym[at[l]++] = i; });
      return { count, sym };
    };
    const read = (t) => { let code = 0, first = 0, i = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.count[l]; if (code - c < first) return t.sym[i + code - first]; i += c; first = (first + c) << 1; code <<= 1; } throw new Error("bad text"); };
    while (!last) {
      last = bits(1); const kind = bits(2);
      if (kind === 0) { buf = cnt = 0; const n = z[pos] | (z[pos + 1] << 8); pos += 4; room(n); out.set(z.subarray(pos, pos + n), len); len += n; pos += n; continue; }
      let lt, dt;
      if (kind === 1) { lt = table(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8))); dt = table(Array(30).fill(5)); }
      else if (kind === 2) {
        const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = Array(19).fill(0), ls = [];
        for (let i = 0; i < nc; i++) cl[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3);
        const ct = table(cl);
        while (ls.length < nl + nd) { const s = read(ct); if (s < 16) ls.push(s); else { const v = s === 16 ? ls[ls.length - 1] : 0; let n = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (n--) ls.push(v); } }
        lt = table(ls.slice(0, nl)); dt = table(ls.slice(nl));
      } else throw new Error("bad text");
      for (;;) {
        const s = read(lt); if (s === 256) break;
        if (s < 256) { room(1); out[len++] = s; continue; }
        const n = LB[s - 257] + bits(LX[s - 257]), d = read(dt), far = DB_[d] + bits(DX[d]);
        room(n); for (let i = 0; i < n; i++, len++) out[len] = out[len - far];
      }
    }
    return out.subarray(0, len);
  }
  const b64 = (b) => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); };
  const unb64 = (s) => { const t = atob(s.replace(/-/g, "+").replace(/_/g, "/")), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; };

  // ---- on this device: rows (the beginnings), texts (squeezed), dirty (changed here, still to go up), meta ------------
  let dbP = null;
  const db = () => dbP || (dbP = new Promise((ok, no) => {
    const r = indexedDB.open("wordly-defs", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("rows", { keyPath: "id" }); for (const s of ["texts", "dirty", "meta"]) r.result.createObjectStore(s); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error("blocked"));
  }));
  const ask = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const get = (s, k) => db().then((d) => ask(d.transaction(s).objectStore(s).get(k))).catch(() => undefined);
  const change = (f) => db().then((d) => new Promise((ok, no) => { const t = d.transaction(["rows", "texts", "dirty", "meta"], "readwrite"); f((s) => t.objectStore(s)); t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); }));
  const flag = (on) => { try { if (on) localStorage.setItem("notes-defs", "1"); else localStorage.removeItem("notes-defs"); } catch { /* private */ } };
  const some = () => { try { return !!localStorage.getItem("notes-defs"); } catch { return false; } };

  // the beginnings join the other notes as soon as the app starts
  const opened = db().then((d) => ask(d.transaction("rows").objectStore("rows").getAll())).then((rs) => { if (rs.length) Notes._defs(rs); }).catch(() => {});

  // the whole texts of the last definitions opened
  const seen = new Map();
  const keep = (id, updated, text) => { seen.delete(id); seen.set(id, { updated, text }); while (seen.size > 14) seen.delete(seen.keys().next().value); return text; };
  const whole = (n) => { const s = seen.get(n.id); return s && s.updated === n.updated ? s.text : null; };
  async function text(n) {
    const w = whole(n); if (w != null) return w;
    const t = await get("texts", n.id);
    if (!t || t.updated !== n.updated) return null;
    try { return keep(n.id, n.updated, await open(t.z)); } catch { return null; }
  }
  const ready = (ns) => ns.forEach((n) => { if (isDef(n)) text(n).then((t) => { if (t == null && cloud) need(n).catch(() => {}); }); });

  /** Keeps a definition written or changed here: its beginning becomes n.html. */
  async function put(n, html) {
    n.html = headOf(html); n.have = n.updated; keep(n.id, n.updated, html); flag(true);
    const r = row(n), z = await squeeze(html);
    await change((s) => { s("rows").put(r); s("texts").put({ updated: r.updated, z }, r.id); s("dirty").put({ mark: Date.now() }, r.id); }).catch(() => {});
  }
  const drop = (id) => { seen.delete(id); return change((s) => { s("rows").delete(id); s("texts").delete(id); s("dirty").put({ mark: Date.now(), gone: Date.now() }, id); }).catch(() => {}); };

  // Which definitions have these words anywhere in them. A longer search looks only where the shorter one found something.
  let lastQ = "", lastHits = null, turn = 0;
  async function search(q, ns) {
    const me = ++turn, hits = new Set();
    const pool = lastHits && lastQ && q.includes(lastQ) ? ns.filter((n) => lastHits.has(n.id)) : ns.filter(isDef);
    const look = q.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    for (let i = 0; i < pool.length; i += 24) {
      if (me !== turn) return null;                                       // (another letter was typed)
      await Promise.all(pool.slice(i, i + 24).map(async (n) => {
        const w = whole(n); let t = w;
        if (t == null) { const z = await get("texts", n.id); if (!z) return; try { t = await open(z.z); } catch { return; } }
        t = t.toLowerCase();
        if (t.includes(look) || (t.includes("<b") || t.includes("<i")) && t.replace(/<\/?(b|i|em|strong|u|span|font)\b[^>]*>/g, "").includes(look)) hits.add(n.id);
      }));
    }
    if (me !== turn) return null;
    lastQ = q; lastHits = hits;
    return hits;
  }

  // ---- the cloud (called by notesync.js, which holds the sign-in) -------------------------------------------------------
  const LIGHT = ["key", "word", "type", "kind", "color", "created", "updated", "head", "deleted", "ts"];
  let cloud = null;         // { api, docs, db, uid } while signed in
  const nameOf = (c, id) => `${c.docs}/users/${c.uid}/defs/${id}`;
  const val = (v) => (v == null ? undefined : "integerValue" in v ? Number(v.integerValue) : "booleanValue" in v ? v.booleanValue : "timestampValue" in v ? v.timestampValue : v.stringValue);
  const dirtyAll = async () => { const m = new Map(); try { const d = await db(), t = d.transaction("dirty").objectStore("dirty"), [ks, vs] = await Promise.all([ask(t.getAllKeys()), ask(t.getAll())]); ks.forEach((k, i) => m.set(k, vs[i])); } catch { /* none kept */ } return m; };

  async function pull(c) {
    let cur = await get("meta", "cursor"); if (!cur || cur.uid !== c.uid) cur = null;
    const dirty = await dirtyAll();
    let kept = Promise.resolve();
    for (;;) {
      const up = (p) => ({ field: { fieldPath: p }, direction: "ASCENDING" });
      const q = { from: [{ collectionId: "defs" }], select: { fields: LIGHT.map((f) => ({ fieldPath: f })) }, orderBy: [up("ts"), up("__name__")], limit: 300 };
      if (cur) q.startAt = { before: false, values: [{ timestampValue: cur.ts }, { referenceValue: nameOf(c, cur.id) }] };
      const docs = (await c.api(`${c.db}/users/${c.uid}:runQuery`, { structuredQuery: q })).filter((r) => r.document).map((r) => r.document);
      if (!docs.length || cloud !== c) return kept;
      const here = new Map(Notes._raw().filter(isDef).map((n) => [n.id, n])), add = [], gone = [], clean = [], mark = [];
      for (const d of docs) {
        const id = d.name.split("/").pop(), f = d.fields || {}, l = here.get(id), dm = dirty.get(id);
        const mine = l ? l.updated || 0 : (dm && dm.gone) || 0, theirs = val(f.updated) || 0;
        if (theirs < mine) { if (!dm) mark.push(id); continue; }
        clean.push(id);                                                  // (the same, or newer there: nothing of ours to send)
        if (theirs === mine) continue;
        if (val(f.deleted)) { if (l) gone.push(id); continue; }
        const word = val(f.word) || "", type = val(f.type) || "";
        add.push(row({ id, key: val(f.key) || `${word}|${type}`, word, type, kind: val(f.kind) || "j", color: val(f.color), html: val(f.head) || "", created: val(f.created) || theirs, updated: theirs }));
      }
      const at = docs[docs.length - 1]; cur = { uid: c.uid, ts: val(at.fields.ts), id: at.name.split("/").pop() };
      const now = cur, was = clean.filter((id) => dirty.has(id));
      if (add.length) flag(true);
      if (add.length || gone.length) Notes._defs(add, gone);              // (shown at once, kept a moment later, in order)
      kept = change((s) => {
        for (const r of add) s("rows").put(r);
        for (const id of gone) { s("rows").delete(id); s("texts").delete(id); }
        for (const id of was) s("dirty").delete(id);
        for (const id of mark) s("dirty").put({ mark: Date.now() }, id);
        s("meta").put(now, "cursor");
      }).catch(() => {});
      was.forEach((id) => dirty.delete(id));
      if (docs.length < 300) return kept;
    }
  }
  async function push(c) {
    const dirty = [...await dirtyAll()], byId = new Map(Notes._raw().filter(isDef).map((n) => [n.id, n]));
    for (let i = 0; i < dirty.length; i += 100) {
      const part = dirty.slice(i, i + 100), writes = [];
      for (const [id, d] of part) {
        const n = byId.get(id), s = (v) => ({ stringValue: String(v) }), num = (v) => ({ integerValue: String(Math.round(v)) });
        let fields = null;
        if (n) {
          const t = await get("texts", id); if (!t || t.updated !== n.updated) continue;      // (its text isn't here, so it can't have been changed here)
          fields = { key: s(n.key), word: s(n.word), type: s(n.type || ""), kind: s(n.kind || "j"), head: s(n.html), created: num(n.created), updated: num(n.updated), z: { bytesValue: b64(t.z) } };
          if (n.color) fields.color = s(n.color);
        } else if (d.gone) fields = { updated: num(d.gone), deleted: { booleanValue: true } };
        if (fields) writes.push({ update: { name: nameOf(c, id), fields }, updateTransforms: [{ fieldPath: "ts", setToServerValue: "REQUEST_TIME" }] });
      }
      if (writes.length) await c.api(`${c.db}:commit`, { writes });
      // (one changed again while it was on its way stays marked for the next round)
      const now = await dirtyAll();
      await change((s) => { for (const [id, d] of part) { const x = now.get(id); if (x && x.mark === d.mark) s("dirty").delete(id); } }).catch(() => {});
    }
  }

  async function bodies(c, ns) {
    const got = await c.api(`${c.db}:batchGet`, { documents: ns.map((n) => nameOf(c, n.id)), mask: { fieldPaths: ["z", "updated"] } });
    const now = new Map(Notes._raw().filter(isDef).map((n) => [n.id, n])), rows = [], texts = [];
    for (const g of got) {
      if (!g.found || !g.found.fields || !g.found.fields.z) continue;
      const id = g.found.name.split("/").pop(), n = now.get(id), updated = val(g.found.fields.updated);
      if (!n || n.updated !== updated) continue;                          // (changed since: the next look brings it)
      n.have = updated; rows.push(row(n)); texts.push([id, { updated, z: unb64(g.found.fields.z.bytesValue || "") }]);
    }
    await change((s) => { rows.forEach((r) => s("rows").put(r)); texts.forEach(([id, t]) => s("texts").put(t, id)); }).catch(() => {});
    return new Map(texts);
  }
  /** The whole text of a definition being opened: from here, or from the cloud, waiting for the internet if need be. */
  const asking = new Map();
  async function need(n, until = () => true) {
    for (;;) {
      const now = Notes._raw().find((x) => x.id === n.id); if (!now) return null;
      const t = await text(now); if (t != null) return t;
      const c = cloud;
      if (c && navigator.onLine !== false) {
        try {
          if (!asking.has(n.id)) asking.set(n.id, bodies(c, [now]).finally(() => asking.delete(n.id)));
          const b = (await asking.get(n.id)).get(n.id);
          if (b) return keep(n.id, b.updated, await open(b.z));
        } catch { /* asked again below */ }
      }
      if (!until()) return null;
      await new Promise((r) => setTimeout(r, 1500));
      if (!until()) return null;
    }
  }
  // the rest of the texts, a few at a time, while the app is showing
  let filling = false;
  async function fill(c) {
    if (filling || (navigator.connection && navigator.connection.saveData)) return;
    filling = true;
    try {
      for (let slips = 0; slips < 3;) {
        while (document.hidden && cloud === c) await new Promise((r) => setTimeout(r, 2000));
        if (cloud !== c) break;
        const want = Notes._raw().filter((n) => isDef(n) && n.have !== n.updated).sort((a, b) => b.updated - a.updated).slice(0, 20);
        if (!want.length) break;
        let got = 0; try { got = (await bodies(c, want)).size; } catch { /* the internet went */ }
        if (!got) { slips++; await new Promise((r) => setTimeout(r, 4000)); } else slips = 0;
        await new Promise((r) => setTimeout(r, 250));
      }
    } finally { filling = false; }
  }
  const join = (c) => { cloud = c; };                                      // signed in (even before the first look at the cloud)
  async function sync(c) {
    cloud = c;
    await opened;
    try { await pull(c); await push(c); } catch (e) { if (e.status === 403) return; throw e; }       // (a cloud that has no room for them yet)
    if (Notes._raw().some(isDef)) setTimeout(() => { if (cloud === c) fill(c); }, 1200);
  }
  // signed in: whatever is here goes up, unless the cloud has it already
  const markAll = () => { const ns = Notes._raw().filter(isDef); return ns.length ? change((s) => ns.forEach((n) => s("dirty").put({ mark: Date.now() }, n.id))).catch(() => {}) : Promise.resolve(); };
  const out = () => { cloud = null; change((s) => s("meta").delete("cursor")).catch(() => {}); };
  async function wipe(c) {
    try {
      const rows = await c.api(`${c.db}/users/${c.uid}:runQuery`, { structuredQuery: { from: [{ collectionId: "defs" }], select: { fields: [{ fieldPath: "__name__" }] } } });
      const names = rows.filter((r) => r.document).map((r) => r.document.name);
      for (let i = 0; i < names.length; i += 300) await c.api(`${c.db}:commit`, { writes: names.slice(i, i + 300).map((name) => ({ delete: name })) });
    } catch (e) { if (e.status !== 403) throw e; }
  }
  return { isDef, headOf, whole, text, ready, put, drop, search, need, join, sync, markAll, out, wipe, opened, some, _test: { inflate, squeeze, open } };
})();
