/* Wordly web: opens the app's own data files. On the public site every data/**.json file is
   packed by tools/publish_web.py (deflated, then mixed with a key stream) so the dictionary is
   not plain text on GitHub. This wraps fetch() and opens such a file before the app sees it:
     "WLY1", 4 byte nonce, then raw deflate XOR xorshift32 (seeded from KEY and the nonce).
   Plain files (the private source folder) pass through as they are. Load it before every
   other script. Keep KEY and the steps in step with tools/publish_web.py. */
(() => {
  const KEY = 0x5d3a9c27;
  const raw = window.fetch.bind(window);
  const DATA = new URL("data/", document.currentScript.src).pathname;
  const LE = new Uint8Array(Uint32Array.of(1).buffer)[0] === 1;
  let DS = false;
  try { new DecompressionStream("deflate-raw"); DS = true; } catch (e) {}

  // Safari before 16.4 has no DecompressionStream("deflate-raw"): a small inflater (RFC 1951).
  let FIX = null;
  const LB = [], LX = [], DB = [], DX = [], ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  for (let i = 0, b = 3; i < 29; i++) { LX[i] = i < 8 || i > 27 ? 0 : (i >> 2) - 1; LB[i] = i > 27 ? 258 : b; b += 1 << LX[i]; }
  for (let i = 0, b = 1; i < 30; i++) { DX[i] = i < 4 ? 0 : (i >> 1) - 1; DB[i] = b; b += 1 << DX[i]; }
  const table = (lens, s, e) => {           // canonical code: how many codes of each length, symbols in code order
    const c = new Uint16Array(16), o = new Uint16Array(16), sym = new Uint16Array(e - s);
    for (let i = s; i < e; i++) c[lens[i]]++;
    c[0] = 0;
    for (let i = 1; i < 16; i++) o[i] = o[i - 1] + c[i - 1];
    for (let i = s; i < e; i++) if (lens[i]) sym[o[lens[i]]++] = i - s;
    return [c, sym];
  };
  const inflate = (src) => {
    let pos = 0, bb = 0, bc = 0, n = 0, out = new Uint8Array(src.length * 5 + 1024), last = 0;
    const bad = () => { throw new TypeError("data file damaged"); };
    const bits = (k) => {
      while (bc < k) { if (pos >= src.length) bad(); bb |= src[pos++] << bc; bc += 8; }
      const v = bb & ((1 << k) - 1); bb >>>= k; bc -= k; return v;
    };
    const decode = (t) => {
      const c = t[0];
      for (let len = 1, code = 0, first = 0, idx = 0; len < 16; len++) {
        if (!bc) { if (pos >= src.length) bad(); bb = src[pos++]; bc = 8; }
        code |= bb & 1; bb >>>= 1; bc--;
        if (code - c[len] < first) return t[1][idx + code - first];
        idx += c[len]; first = (first + c[len]) << 1; code <<= 1;
      }
      bad();
    };
    while (!last) {
      last = bits(1);
      const type = bits(2);
      if (type === 0) {                      // stored: from the next byte edge
        bb = bc = 0;
        if (pos + 4 > src.length) bad();
        const len = src[pos] | src[pos + 1] << 8;
        if ((len ^ (src[pos + 2] | src[pos + 3] << 8)) !== 0xffff || pos + 4 + len > src.length) bad();
        pos += 4;
        if (n + len > out.length) { const o = new Uint8Array((n + len) * 2); o.set(out); out = o; }
        out.set(src.subarray(pos, pos + len), n); n += len; pos += len;
        continue;
      }
      if (type === 3) bad();
      let lt, dt;
      if (type === 1) {
        if (!FIX) {
          const l = new Uint8Array(318);
          l.fill(8, 0, 144); l.fill(9, 144, 256); l.fill(7, 256, 280); l.fill(8, 280, 288); l.fill(5, 288, 318);
          FIX = [table(l, 0, 288), table(l, 288, 318)];
        }
        [lt, dt] = FIX;
      } else {
        const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = new Uint8Array(19), lens = new Uint8Array(nl + nd);
        for (let i = 0; i < nc; i++) cl[ORDER[i]] = bits(3);
        const ct = table(cl, 0, 19);
        for (let i = 0; i < nl + nd;) {
          const s = decode(ct);
          if (s < 16) { lens[i++] = s; continue; }
          let v = 0, r;
          if (s === 16) { if (!i) bad(); v = lens[i - 1]; r = 3 + bits(2); } else r = s === 17 ? 3 + bits(3) : 11 + bits(7);
          if (i + r > nl + nd) bad();
          lens.fill(v, i, i + r); i += r;
        }
        lt = table(lens, 0, nl); dt = table(lens, nl, nl + nd);
      }
      for (;;) {
        if (n + 258 > out.length) { const o = new Uint8Array(out.length * 2); o.set(out); out = o; }
        let s = decode(lt);
        if (s < 256) { out[n++] = s; continue; }
        if (s === 256) break;
        s -= 257; if (s > 28) bad();
        const len = LB[s] + bits(LX[s]), ds = decode(dt);
        if (ds > 29) bad();
        const d = DB[ds] + bits(DX[ds]);
        if (d > n) bad();
        for (let k = 0; k < len; k++, n++) out[n] = out[n - d];
      }
    }
    return out.subarray(0, n);
  };

  // b: the whole file, with b.byteOffset 0. Undoes the key stream in place, then inflates.
  const open = async (b) => {
    let x = KEY ^ (b[4] | b[5] << 8 | b[6] << 16 | b[7] << 24);
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d); x = Math.imul(x ^ (x >>> 15), 0x846ca68b); x ^= x >>> 16;
    if (!x) x = 1;
    const p = b.subarray(8), n = p.length, n4 = LE ? n >> 2 : 0, w = new Uint32Array(b.buffer, b.byteOffset + 8, n4);
    for (let i = 0; i < n4; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; w[i] ^= x; }
    for (let i = n4 << 2; i < n; i++) {
      if (!(i & 3)) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; }
      p[i] ^= x >>> ((i & 3) << 3);
    }
    if (!DS) return inflate(p);
    return new Uint8Array(await new Response(new Response(p).body.pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
  };

  window.fetch = async (input, init) => {
    let u;
    try { u = new URL(input instanceof Request ? input.url : String(input), location.href); } catch (e) { return raw(input, init); }
    const method = (init && init.method) || (input instanceof Request ? input.method : "GET");
    if (u.origin !== location.origin || !u.pathname.startsWith(DATA) || !u.pathname.endsWith(".json") || method.toUpperCase() !== "GET") return raw(input, init);
    const r = await raw(input, init);
    if (!r.ok) return r;
    const b = new Uint8Array(await r.arrayBuffer());
    if (b.length < 8 || b[0] !== 87 || b[1] !== 76 || b[2] !== 89 || b[3] !== 49) {    // not "WLY1": a plain file
      return new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers });
    }
    return new Response(await open(b), { status: 200, headers: { "content-type": "application/json" } });
  };
})();
