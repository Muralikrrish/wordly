/* Wordly — format symbols in notes become real formatting (owner, 23 Dec 2026).
   Text pasted from an AI chat or a web page often carries its formatting as symbols:
     **bold**  *italic*  ***both***  ~~struck out~~        ## heading   ### smaller heading
     - bullet  1. numbered  - [ ] checklist                 → an example, pushed in under the line above it
     > quote   --- a dividing line   | tables |             [words](https://a link)
   NoteMd.fromText(text) → the note's html for pasted text, or null when it has no such symbols.
   NoteMd.fix(html)      → a saved note's html with the symbols in it turned into formatting, or null when
                           there is nothing to do. Real formatting (fonts, colours, links, voice notes) stays.
   Running fix again changes nothing. The Android app's editor uses this same file (assets/notes/notemd.js).
   (No look-behind in the patterns: older iPhones can't read a script that has one.) */
"use strict";

const NoteMd = (() => {
  const BUL = /^[-*+•‣●▪∙·–]\s+(?=\S)|^-(?=\*\*|["“])/;
  const CHK = /^[-*+•]\s+\[([ xX])\]\s+(?=\S)/;
  const SUBBUL = /^[◦○▫]\s+(?=\S)/;
  const NUM = /^(\d{1,2})[.)]\s+(?=\S)/;
  const ARR = /^(\*{1,3}|_{1,2})?(?:→|➔|➜|➝|➞|➡\uFE0F?|⇒|⟶|↳|--?>|=>)\s*(?=\S)/;
  const HEAD = /^(#{2,6}\s*|#\s+)(?=[^\s#])/;
  const RULE = /^([-*_=—–])(?:\s*\1){2,}$/;
  const QUOTE = /^(?:>\s*)+/;
  const FENCE = /^```\w*$/;
  const SEP = /^\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?$/;
  const BLOCK = /^(P|DIV|H1|H2|H3|BLOCKQUOTE|PRE|UL|OL|TABLE|HR)$/;
  // is there anything to look at? (most notes have none, and are left untouched at once)
  const HINT = /[*_~`]|#{2,6}|(?:^|[>\n])\s*(?:#\s|[-+•‣●▪∙·–◦○▫]\s|\d{1,2}[.)]\s|→|➔|➜|➝|➞|➡|⇒|⟶|↳|--?(?:>|&gt;)|=(?:>|&gt;)|>|&gt;|\||[-=—–]{3})|\]\(https?:|(?:<|&lt;)br/i;
  const mk = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };

  // ---- inside a line: bold, italic, struck out, links ---------------------------------------------------
  const HOLD = "\uFFFC", USED = "\u0001";          // (a letter that is not to be read; a mark already taken)
  const WORD = /[A-Za-z0-9]/, OPENER = /[\s([{“‘]/;
  /** Turns the symbols inside [box]'s words into elements; [cut] letters go from its start. True if it changed. */
  function inline(box, cut = 0) {
    const segs = []; let s = "";
    (function walk(n) {
      for (const k of n.childNodes) {
        if (k.nodeType === 3) { segs.push({ k, at: s.length }); s += k.parentElement.closest("a, .nvo, [contenteditable='false']") && box.contains(k.parentElement.closest("a, .nvo, [contenteditable='false']")) ? HOLD.repeat(k.data.length) : k.data; }
        else if (k.nodeType === 1) { if (k.tagName === "BR" || BLOCK.test(k.tagName) || k.tagName === "LI") s += "\n"; walk(k); }
      }
    })(box);
    const N = s.length, del = new Uint8Array(N), mask = new Uint8Array(N), link = new Array(N), br = new Uint8Array(N);
    let hit = cut > 0;
    for (let i = 0; i < cut; i++) del[i] = 1;
    const put = (a, b, c) => { s = s.slice(0, a) + c.repeat(b - a) + s.slice(b); };
    if (cut) put(0, cut, " ");
    const drop = (a, b) => { for (let i = a; i < b; i++) del[i] = 1; put(a, b, USED); hit = true; };
    let m;
    const each = (re, f) => { re.lastIndex = 0; while ((m = re.exec(s))) f(m, m.index); };
    // [words](https://…) is a link; a bare address is never read for marks; `code` is just its words
    each(/!?\[([^[\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, (x, a) => {
      const from = a + x[0].indexOf("[") + 1, to = from + x[1].length;
      for (let i = from; i < to; i++) link[i] = x[2];
      drop(a, from); drop(to, a + x[0].length);
    });
    each(/https?:\/\/[^\s<>\uFFFC\u0001]+/g, (x, a) => put(a, a + x[0].replace(/[*_~]+$/, "").length, HOLD));
    each(/`([^`\n]+)`/g, (x, a) => { drop(a, a + 1); drop(a + x[0].length - 1, a + x[0].length); put(a + 1, a + x[0].length - 1, HOLD); });
    each(/<br\s*\/?>/gi, (x, a) => { br[a] = 1; drop(a, a + x[0].length); });
    // a pair of marks round some words: the opening one touches the word after it, the closing one the word
    // before it, and it closes the nearest opening one (so "5 * 3" and a lone star stay as they are)
    const pair = (mark, bits, loose) => {
      const L = mark.length, c = mark[0];
      let open = -1;
      for (let i = 0; i <= s.length - L;) {
        if (s[i] === "\n") { open = -1; i++; continue; }
        if (s[i] !== c) { i++; continue; }
        let run = 1; while (s[i + run] === c) run++;
        const prev = i ? s[i - 1] : " ", next = s[i + run] || " ";
        if (run < L || prev === "\\" || (c === "_" && run > 3) || (L === 1 && run > 1) || (L === 3 && run > 3) || (L === 2 && run > 3)) { i += run; continue; }
        const under = c === "_";
        const canClose = open >= 0 && i > open + L && (loose || (!/\s/.test(prev) && !(L === 1 && OPENER.test(prev)))) && !(under && WORD.test(next));
        // (inside a word, "stalac*tites*", only up to that word's end; never after a number: "5*3*2")
        const canOpen = (loose || !/\s/.test(next)) && !(L === 1 && /[0-9]/.test(prev)) && !(under && WORD.test(prev));
        if (canClose && !(L === 1 && WORD.test(s[open - 1] || " ") && /\s/.test(s.slice(open, i)))) {
          const at = i + run - L;                              // "*it***": the last two close the bold
          for (let k = open + L; k < at; k++) mask[k] |= bits;
          drop(open, open + L); drop(at, at + L);
          open = -1;
        } else if (canOpen) open = i;
        i += run;
      }
    };
    pair("***", 3); pair("**", 1); pair("__", 1); pair("~~", 4); pair("**", 1, true); pair("*", 2); pair("*", 2); pair("_", 2);
    if (!hit) return false;
    for (const { k, at } of segs) {
      const len = k.data.length; if (!len) continue;
      let any = false;
      for (let i = at; i < at + len && !any; i++) any = !!(del[i] || mask[i] || link[i] || br[i]);
      if (!any) continue;
      const f = document.createDocumentFragment();
      for (let i = at; i < at + len;) {
        if (br[i]) f.appendChild(mk("br"));
        if (del[i]) { i++; continue; }
        let j = i + 1;
        while (j < at + len && !del[j] && !br[j] && mask[j] === mask[i] && link[j] === link[i]) j++;
        let x = document.createTextNode(k.data.slice(i - at, j - at));
        const wrap = (tag) => { const e = mk(tag); e.appendChild(x); x = e; return e; };
        if (mask[i] & 4) wrap("s");
        if (mask[i] & 2) wrap("i");
        if (mask[i] & 1) wrap("b");
        if (link[i]) wrap("a").setAttribute("href", link[i]);
        f.appendChild(x);
        i = j;
      }
      k.replaceWith(f);
    }
    return true;
  }

  // ---- lines → headings, lists, quotes, tables -----------------------------------------------------------
  /** Collects a note's lines and puts them out as blocks. Lists are made the way the editors make them: a
      list pushed in sits between the items of the list around it. */
  function builder(out) {
    let lists = [];             // the lists open now, outermost first
    let stack = [];             // the depth each indent (and kind) of item stands at
    let last = null;            // the last item: { depth, arrow }
    let quote = null, li = null;
    const end = () => { lists = []; stack = []; last = null; quote = null; li = null; };
    const block = (e) => { end(); out.appendChild(e); return e; };
    const fill = (e, nodes, cut) => { nodes.forEach((n) => e.appendChild(n)); inline(e, cut); return e; };
    function item(kind, depth, nodes, cut, extra = {}) {
      depth = Math.min(depth, lists.length + 1, 5);
      lists.length = Math.min(lists.length, depth);
      let l = lists[depth - 1];
      const tag = kind === "ol" ? "OL" : "UL";
      if (l && (l.tagName !== tag || l.classList.contains("nchk") !== (kind === "chk"))) { lists.length = depth - 1; l = null; }
      if (!l) {
        l = mk(tag, kind === "chk" ? "nchk" : "");
        if (kind === "ol" && extra.num > 1) l.setAttribute("start", String(extra.num));
        (lists[depth - 2] || out).appendChild(l); lists.push(l);
      }
      li = mk("li"); if (kind === "chk") li.dataset.done = extra.done ? "1" : "0";
      fill(li, nodes, cut); l.appendChild(li);
      quote = null;
    }
    return {
      end, block, fill,
      get inList() { return !!li; },
      list(kind, indent, nodes, cut, extra) {
        // where it stands: under a deeper indent it goes in; bullets right after a numbered item go under it
        while (stack.length && stack[stack.length - 1].indent > indent + 1) stack.pop();
        let top = stack[stack.length - 1];
        if (!top) stack.push(top = { indent, depth: 1, kind });
        else if (indent > top.indent + 1) stack.push(top = { indent, depth: top.depth + 1, kind });
        else if (top.kind !== kind) {
          const below = stack[stack.length - 2];
          if (kind === "ol" && below && below.kind === "ol" && Math.abs(below.indent - indent) < 2) { stack.pop(); top = below; }
          else if (kind !== "ol" && top.kind === "ol") stack.push(top = { indent, depth: top.depth + 1, kind });
          else top.kind = kind;
        }
        item(kind, top.depth, nodes, cut, extra);
        last = { depth: top.depth, arrow: false };
      },
      arrow(nodes, cut) {
        const depth = !last ? 1 : last.arrow ? last.depth : last.depth + 1;
        item("ul", depth, nodes, cut);
        last = { depth, arrow: true };
      },
      more(nodes) { li.appendChild(mk("br")); const s = mk("span"); fill(s, nodes, 0); li.append(...s.childNodes); },
      quote(nodes, cut) {
        if (!quote) { block(mk("blockquote")); quote = out.lastChild; } else quote.appendChild(mk("br"));
        const s = mk("span"); fill(s, nodes, cut); quote.append(...s.childNodes);
      },
      noQuote() { quote = null; },
      /** A real list already in the note: symbols after it carry on from it. */
      real(l) {
        end(); out.appendChild(l);
        let x = l, d = 1; lists = [l];
        while (x.lastElementChild && /^(UL|OL)$/.test(x.lastElementChild.tagName)) { x = x.lastElementChild; lists.push(x); d++; }
        const kind = (y) => (y.tagName === "OL" ? "ol" : y.classList.contains("nchk") ? "chk" : "ul");
        lists.forEach((y, i) => stack.push({ indent: i * 2, depth: i + 1, kind: kind(y) }));
        last = { depth: d, arrow: false };
      },
    };
  }

  const cells = (t) => t.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map((c) => c.trim());
  const isRow = (t) => t.includes("|") && !SEP.test(t);
  /** What a line is, by the symbol it starts with: [kind, letters to cut, more]. */
  function kindOf(t, styled) {
    let m;
    if (/^>[\s>]*$/.test(t)) return ["skip", 0];               // (an empty line inside a quote)
    if (RULE.test(t)) return ["hr", 0];
    if (FENCE.test(t)) return ["fence", 0];
    if ((m = HEAD.exec(t))) return [m[1].trim().length > 2 ? "h2" : "h1", m[0].length];
    if ((m = ARR.exec(t))) return ["arrow", m[0].length, { em: (m[1] || "").length }];
    if (styled) return (m = QUOTE.exec(t)) && t.length > m[0].length ? ["quote", m[0].length] : ["p", 0];
    if ((m = CHK.exec(t))) return ["chk", m[0].length, { done: m[1] !== " " }];
    if ((m = BUL.exec(t)) || (m = SUBBUL.exec(t))) {
      const r = t.slice(m[0].length), a = ARR.exec(r);          // "- → an example"
      if (a) return ["arrow", m[0].length + a[0].length, { em: (a[1] || "").length, pre: m[0].length }];
      return [SUBBUL.test(t) ? "sub" : "ul", m[0].length];
    }
    if ((m = NUM.exec(t))) return ["ol", m[0].length, { num: Number(m[1]) }];
    if ((m = QUOTE.exec(t)) && t.length > m[0].length) return ["quote", m[0].length];
    return ["p", 0];
  }
  // a line that starts in real bold or italics: "1. Deep gloom" in bold is a line of its own, not a list
  const styledAt = (nodes) => { const n = nodes.find((x) => x.textContent.trim()); return !!n && n.nodeType === 1 && /^(B|STRONG|I|EM|S)$/.test(n.tagName); };
  const textOf = (nodes) => nodes.map((n) => n.textContent).join("");
  /** Drops [n] letters from the start of these nodes, but keeps the last [keep] of… (an arrow inside its own stars). */
  function dropAt(nodes, from, to) {
    let at = 0;
    const walk = (n) => {
      if (n.nodeType === 3) { const L = n.data.length, a = Math.max(0, from - at), b = Math.min(L, to - at); at += L; if (b > a) n.data = n.data.slice(0, a) + n.data.slice(b); }
      else [...n.childNodes].forEach(walk);
    };
    nodes.forEach(walk);
  }

  /** Puts [lines] ({ nodes, indent, gap }) out through [b]; [para] makes the box of a plain line. */
  function lay(b, out, lines, para) {
    for (let i = 0; i < lines.length; i++) {
      const L = lines[i], raw = textOf(L.nodes), lead = raw.length - raw.replace(/^[\s\u00A0]+/, "").length, t = raw.trim();
      if (!t && !L.nodes.some((n) => n.nodeType === 1)) continue;
      if (lead) dropAt(L.nodes, 0, lead);
      if (L.gap) b.noQuote();
      // a table: a row, a line of dashes under it, then its rows
      if (t.includes("|") && lines[i + 1] && textOf(lines[i + 1].nodes).includes("|") && SEP.test(textOf(lines[i + 1].nodes).trim())) {
        const rows = [cells(t)]; i += 2;
        while (i < lines.length && isRow(textOf(lines[i].nodes))) rows.push(cells(textOf(lines[i++].nodes)));
        i--;
        const tb = mk("table", "ntbl"), body = mk("tbody"), n = Math.max(...rows.map((r) => r.length)); tb.appendChild(body);
        rows.forEach((r, k) => {
          if (!k && !r.some(Boolean)) return;                  // (a heading row left empty)
          const tr = mk("tr");
          for (let c = 0; c < n; c++) { const td = mk(k ? "td" : "th"); if (r[c]) b.fill(td, [document.createTextNode(r[c])], 0); else td.appendChild(mk("br")); tr.appendChild(td); }
          body.appendChild(tr);
        });
        b.block(tb); continue;
      }
      const [kind, cut, x] = kindOf(t, styledAt(L.nodes));
      if (kind === "skip") continue;
      if (kind === "fence") { b.end(); continue; }
      if (kind === "hr") { if (!out.lastChild || out.lastChild.nodeName !== "HR") b.block(mk("hr")); else b.end(); continue; }
      if (kind === "h1" || kind === "h2") { b.block(b.fill(mk(kind), L.nodes, cut)); trimEnd(out.lastChild); continue; }
      if (kind === "arrow") {                                   // (its own stars stay round the words)
        const em = x.em, pre = x.pre || 0;
        if (em) { dropAt(L.nodes, pre + em, cut); if (pre) dropAt(L.nodes, 0, pre); b.arrow(L.nodes, 0); } else b.arrow(L.nodes, cut);
        continue;
      }
      if (kind === "sub") { b.list("ul", Math.max(2, L.indent), L.nodes, cut); continue; }
      if (kind === "ul" || kind === "ol" || kind === "chk") { b.list(kind, L.indent, L.nodes, cut, x); continue; }
      if (kind === "quote") { b.quote(L.nodes, cut); continue; }
      if (L.indent >= 2 && b.inList) { b.more(L.nodes); continue; }        // more words of the item above
      b.block(b.fill(para(L), L.nodes, 0));
    }
  }
  // "## Heading ##": the closing hashes go
  function trimEnd(h) {
    let n = h.lastChild; while (n && n.nodeType === 1) n = n.lastChild;
    if (n && n.nodeType === 3) n.data = n.data.replace(/\s+#+\s*$/, "").replace(/\s+$/, "");
  }

  function fromText(text) {
    const src = String(text).replace(/\r\n?/g, "\n").replace(/\u00A0/g, " ");
    if (!HINT.test(src)) return null;
    const lines = []; let gap = false;
    for (const l of src.split("\n")) {
      if (!l.trim()) { gap = true; continue; }
      const w = l.replace(/\t/g, "    ");
      lines.push({ nodes: [document.createTextNode(w.trim().replace(/ {2,}/g, " "))], indent: w.length - w.trimStart().length, gap });
      gap = false;
    }
    if (!lines.length) return null;
    // a whole piece copied with the same space before every line has no indent at all
    const least = Math.min(...lines.map((l) => l.indent)); lines.forEach((l) => (l.indent -= least));
    const out = mk("div");
    lay(builder(out), out, lines, () => mk("p"));
    const same = lines.length === out.children.length && [...out.children].every((p) => p.tagName === "P" && !p.children.length);
    return same ? null : out.innerHTML;
  }

  function fix(html) {
    if (!html || !HINT.test(html)) return null;
    const src = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html").body.firstChild, out = mk("div");
    const was = src.innerHTML, b = builder(out);
    let pend = [];                 // the plain paragraphs waiting, as lines
    const flush = () => { if (pend.length) lay(b, out, pend, (L) => { const p = L.box.cloneNode(false); if (p.tagName === "DIV") return mk("p"); return p; }); pend = []; };
    for (const n of [...src.childNodes]) {
      const tag = n.nodeType === 1 ? n.tagName : "";
      if ((tag === "P" || tag === "DIV") && !n.querySelector("p, div, ul, ol, table, hr, blockquote, pre, h1, h2, h3, li")) {
        // a paragraph is one line, or several with breaks between them; with no line-starting symbol it stays whole
        const parts = [[]]; for (const k of [...n.childNodes]) if (k.nodeName === "BR") parts.push([]); else parts[parts.length - 1].push(k);
        const marked = parts.some((p) => kindOf(textOf(p).trim(), styledAt(p))[0] !== "p" || (textOf(p).includes("|") && (parts.length < 2 || SEP.test(textOf(p).trim()))));
        if (!marked) { flush(); inline(n); b.block(n); continue; }
        parts.forEach((p) => { if (textOf(p).trim() || p.some((k) => k.nodeType === 1)) pend.push({ nodes: p, indent: 0, gap: false, box: n }); });
        continue;
      }
      flush();
      if (tag === "UL" || tag === "OL") {
        n.querySelectorAll("li").forEach((li) => {
          const [k, cut] = kindOf(li.textContent);
          inline(li, k === "ul" || k === "sub" ? cut : 0);     // ("- " typed inside a bullet)
        });
        b.real(n); continue;
      }
      if (/^(BLOCKQUOTE|H1|H2|H3)$/.test(tag)) { const m = tag !== "BLOCKQUOTE" && HEAD.exec(n.textContent); inline(n, m ? m[0].length : 0); }
      else if (tag === "TABLE") n.querySelectorAll("td, th").forEach((c) => inline(c));
      else if (tag === "P" || tag === "DIV") inline(n);
      b.block(n);
    }
    flush();
    const now = out.innerHTML;
    return now === was ? null : now;
  }

  return { fromText, fix };
})();
if (typeof module !== "undefined") module.exports = NoteMd;
