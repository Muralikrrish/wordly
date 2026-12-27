/* Wordly web — the look-up card (LookupActivity.kt LookupSheet): what the
   iPhone Share-sheet Shortcut opens with the picked text (#/look/<text> or
   ?look=<text>). The same card as Android's text-menu popup: the word on its
   colour, noun / verb chips, the preview, Read more, Open in Wordly — or, for
   a word Wordly lacks, its relatives (or near spellings) as pills, Add to
   Wishlist and Open Wordly. */
"use strict";

const Look = (() => {
  const BACK = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>`;

  async function page(view, raw) {
    const picked = tidy(raw || "");
    // Quick (WordNet) words live in files fetched on demand: get the ones this
    // pick may need first (it is quick — a few small files).
    if (picked) await prepareLookUp(picked).catch(() => {});
    const { entries, missing } = picked ? lookUp(picked) : { entries: [], missing: "" };
    // A quick word's card shows its first three meanings with their examples
    // (LookupActivity quickShort); Read more shows all of it.
    const html = new Map();
    await Promise.all(entries.filter((e) => e.quick).map((e) =>
      definition(e.id).then((d) => d && html.set(e.id, d[0])).catch(() => {})));
    // Only the word itself (or a plain form: "parties") opens straight away;
    // otherwise the nearest words are offered to pick from.
    let nearby = [], related = true;
    if (missing) {
      nearby = [...entries, ...relatedTo(picked.toLowerCase())];
      if (!nearby.length) { related = false; nearby = Search.closestWords(picked); }
      const seen = new Set(); nearby = nearby.filter((e) => !seen.has(e.id) && seen.add(e.id));
    }
    const st = { list: missing ? [] : entries, chosen: null, shown: 0, more: null, seed: randomSeed() };
    Review.add(st.list[0]);           // a word met while reading comes back in the review
    // Painted world (13 Dec 2026): the hour's sky behind, the card in the hour's colours; beside the
    // word, a little window with its memory picture (whole), or a stretch of the hour's landscape.
    const PW = typeof Sky !== "undefined";
    if (PW && typeof Painted !== "undefined") await Painted.load().catch(() => {});
    const win = (w) => {
      const p = typeof Painted !== "undefined" && Painted.pic ? Painted.pic(w) : null;
      return p ? `<span class="lkwin pic"><img src="data/pics/${p[0]}.webp" alt=""></span>`
        : `<span class="lkwin"><svg viewBox="40 150 300 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${Sky.scene(Sky.full())}</svg></span>`;
    };
    // the painting's caption, as on the word page
    const cap = (w) => { const p = typeof Painted !== "undefined" && Painted.pic ? Painted.pic(w) : null; return p && p[1] ? `<div class="lkcap"><span>${p[1]}</span></div>` : ""; };
    view.classList.add("lookview");
    view.innerHTML = `<div class="lkscrim"></div><div class="lkcard"></div>`;
    if (PW) {
      const r = Settings.painted(view, 20, "pwlook");
      if (r) view.style.setProperty("--lkdim", r.dark ? "rgba(6,4,24,.5)" : Sky.rgba(r.P.fg, 0.3));
    }
    const card = view.querySelector(".lkcard"), scrim = view.querySelector(".lkscrim");
    // In: the card rises half its height (280 ms) and fades in (200); the scrim dims to 32%.
    card.animate([{ transform: "translateY(50%)" }, { transform: "none" }], { duration: 280, easing: "cubic-bezier(.4,0,.2,1)" });
    card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "cubic-bezier(.4,0,.2,1)" });
    scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    // Out (a tap outside, or a swipe down): the card sinks half its height and fades, from wherever
    // the finger left it; then Home.
    let leaving = false;
    const leave = () => {
      if (leaving) return; leaving = true;
      card.style.pointerEvents = scrim.style.pointerEvents = "none";
      const dy = new DOMMatrix(getComputedStyle(card).transform).m42 || 0;
      card.animate([{ transform: `translateY(${dy}px)`, opacity: 1 }, { transform: `translateY(calc(${dy}px + 50%))`, opacity: 0 }], { duration: 200, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
      scrim.animate([{ opacity: getComputedStyle(scrim).opacity }, { opacity: 0 }], { duration: 200, fill: "forwards" });
      setTimeout(() => location.replace("#/"), 220);
    };
    scrim.onclick = leave;
    if (typeof Wide !== "undefined" && Wide.on) {   // (a bigger screen: the card is a dialog in the middle, wide-set.css; Esc closes it too)
      const onEsc = (ev) => { if (ev.key === "Escape") leave(); }, was = view.cleanup;
      addEventListener("keydown", onEsc);
      view.cleanup = () => { removeEventListener("keydown", onEsc); was && was(); };
    }
    // Swipe the card down to put it away, as every sheet (Settings.swipeClose); the scrim thins with it.
    Settings.swipeClose(card, leave, { dim: (k) => (scrim.style.opacity = k.toFixed(3)) });
    const btn = (label, cls, act) => `<button class="lkbtn ${cls}" data-a="${act}">${esc(label)}</button>`;
    const wantRow = (word, openLabel, openAct) =>
      `<div class="lkrow">${btn(onWishlist(word) ? "On Wishlist ✓" : "Add to Wishlist", "", "wish")}<span style="flex:1"></span>${btn(openLabel, "on", openAct)}</div>`;
    const backLink = (act) => `<button class="lkback" data-a="${act}">${BACK}<span>Back</span></button>`;

    function render() {
      const list = st.chosen || st.list;
      if (!list.length) {
        card.innerHTML = nearby.length
          ? `<div class="lknf"><div class="lkk">WORDLY</div><div class="lkq">“${esc(picked)}” isn't in Wordly yet${related ? ", but these are:" : ". Did you mean:"}</div>
             <div class="lkpills">${nearby.map((e) => `<button class="lkpill" data-id="${e.id}"><b>${esc(e.word)}</b><small>${pos(e.type)}</small></button>`).join("")}</div>
             <div class="lkpad">${wantRow(picked, "Open Wordly", "search")}</div></div>`
          : `<div class="lknf solo"><div class="lkk">WORDLY</div><div class="lkq big">${picked ? `“${esc(picked)}” isn't in Wordly yet.` : "Select a word to look it up."}</div>
             ${picked ? `<div style="height:8px"></div>${wantRow(picked, "Open Wordly", "search")}` : ""}</div>`;
      } else {
        const e = list[Math.min(st.shown, list.length - 1)];
        const more = st.more === e.id;
        const want = st.chosen ? missing : null;
        const qfull = e.quick ? html.get(e.id) : null;
        const qshort = qfull ? Quick.short(qfull) : null;
        const canMore = !e.quick || (qfull && qshort !== qfull);
        card.innerHTML = `${PW ? `<div class="lkhead pw"><div class="lkhd"><div class="lkk w">WORDLY</div><div class="lkw">${esc(e.word)}</div><div class="lkt">${pos(e.type)}</div></div>${win(e.word)}</div>${cap(e.word)}`
          : `<div class="lkhead" style="background:${gradient(st.seed)}"><div class="lkk w">WORDLY</div><div class="lkw">${esc(e.word)}</div><div class="lkt">${pos(e.type)}</div></div>`}
          ${list.length > 1 ? `<div class="lkchips">${list.map((x, i) => `<button class="lkchip ${i === st.shown ? "on" : ""}" data-i="${i}">${pos(x.type)}</button>`).join("")}</div>` : ""}
          <div class="lkmean ${more ? "more" : ""}">${more ? `<div class="dprose lkprose"></div>`
            : qshort ? `<div class="dprose lkprose">${qshort}</div>${want && canMore ? `<button class="lkmore" data-a="more">Read more</button>` : ""}`
            : `<div class="lkprev">${esc(e.preview || "")}</div>
            ${want ? `<button class="lkmore" data-a="more">Read more</button>` : ""}`}</div>
          ${want ? `<div class="lkacts">${wantRow(want, "Open in Wordly", "open")}</div>`
            : `<div class="lkacts lkrow">${!more ? (canMore ? btn("Read more", "", "more") : "") : backLink("less")}<span style="flex:1"></span>${btn("Open in Wordly", "on", "open")}</div>`}
          ${more && want ? backLink("less") : !more && st.chosen ? backLink("matches") : ""}`;
        if (more) definition(e.id).then((d) => { const p = card.querySelector(".lkprose"); if (p) p.innerHTML = (d && d[0]) || `<p>${esc(e.preview || "")}</p>`; });
      }
      // A long word (or what was looked up) gets smaller rather than breaking in the middle (13 Dec 2026).
      const fit = () => {
        fitText(card.querySelector(".lkw"), { lines: true, min: 9 });
        fitText(card.querySelector(".lkq"), { lines: true, min: 11 });
      };
      fit();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
      wire(list);
    }
    function wire(list) {
      card.querySelectorAll(".lkpill").forEach((b) => (b.onclick = () => {
        const e = data.byId.get(Number(b.dataset.id));
        st.chosen = entriesFor(e.norm) || [e];
        Review.add(e);
        st.shown = Math.max(0, st.chosen.findIndex((x) => x.id === e.id));
        render();
      }));
      card.querySelectorAll(".lkchip").forEach((b) => (b.onclick = () => { st.shown = Number(b.dataset.i); st.more = null; render(); }));
      card.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => {
        const a = b.dataset.a, e = list[Math.min(st.shown, list.length - 1)];
        if (a === "wish") { toggleWish(b.closest(".lknf") ? picked : missing || picked); render(); }
        else if (a === "more") { st.more = e.id; render(); }
        else if (a === "less") { st.more = null; render(); }
        else if (a === "matches") { st.chosen = null; st.shown = 0; render(); }
        else if (a === "open") go(`#/word/${e.id}?c=${st.seed}`);
        else if (a === "search") go(`#/search/${encodeURIComponent(picked)}`);
      }));
    }
    render();
  }
  return { page };
})();
