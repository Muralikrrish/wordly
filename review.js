/* Wordly web — the daily review (ReviewScreen.kt, UserDataDb review table).
   Words the reader searched for, saved, listed or looked up from another app
   come back at growing gaps (tomorrow, 3 days, a week, then longer and longer:
   Learn.next) until they stick. Kept by word and type (localStorage "review"), so it survives data
   updates that renumber the words. */
const Review = (() => {
  const SESSION = 20;
  const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
  // A laptop, a desktop or an iPad (wide.js; owner, 24 Dec 2026): the card in the middle of a wide landscape, its
  // buttons under it (wide-play.css). A phone always gets false.
  const wide = () => typeof Wide !== "undefined" && Wide.on;
  const all = () => store.get("review", {});           // {"word|type": {w, t, s, d, a}}
  const keyOf = (w, t) => w.toLowerCase() + "|" + t;

  // A clue for a word the game has none for: the first sentence of its preview with the word left
  // out, e.g. "Impeccable means flawless, so perfect…" → "Flawless, so perfect…".
  function clueFrom(e) {
    const p = String(e.preview || "").replace(/\s+/g, " ").trim();
    if (!p) return "";
    const w = e.word.toLowerCase().replace(/[^a-z' -]/g, "").trim();
    const parts = w.split(/[ -]+/).filter((x) => x.length > 2);
    const stemOf = (x) => (x.length > 5 ? x.slice(0, Math.max(4, x.length - 3)) : x);
    const keys = (parts.length ? parts : [w]).filter((x) => x.length > 3 && !/^(one's|someone|something|oneself|your|their)$/.test(x));
    const has = (t) => (keys.length ? keys : [w]).some((x) => t.toLowerCase().includes(stemOf(x)));
    let s = (p.match(/^.{30,}?[.!?](?=\s|$)/) || [p])[0];
    const lead = s.match(/^(.{0,90}?)\b(means|is|are|describes|refers to)\b\s+(.*)$/i);
    if (lead && has(lead[1])) s = lead[3];
    const rx = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (parts.length > 1) s = s.replace(new RegExp(rx(w).replace(/[ -]+/g, "[ -]+"), "gi"), "___");
    for (const x of parts.length > 1 ? parts.filter((x) => x.length > 4) : [w]) s = s.replace(new RegExp("\\b" + rx(stemOf(x)) + "[a-z']*", "gi"), "___");
    // The whole meaning, never cut with dots (user, 13 Dec 2026); the card shrinks its text to fit
    // instead (fitClue). Only a runaway sentence is ended at its last pause before 320 letters.
    if (s.length > 320) { const cut = s.slice(0, 320), k = Math.max(cut.lastIndexOf("; "), cut.lastIndexOf(", ")); s = (k > 120 ? cut.slice(0, k) : cut.replace(/\s+\S*$/, "")).replace(/[,;:\s]+$/, "") + "."; }
    s = s.trim();
    return s.length < 12 ? "" : s.charAt(0).toUpperCase() + s.slice(1);
  }

  function add(e) {
    if (!e || e.quick || Quick.isQuick?.(e.id)) return;
    const r = all(), k = keyOf(e.word, e.type);
    if (r[k]) return;
    r[k] = { w: e.word, t: e.type, s: 0, d: today() + 1, a: Date.now() };
    store.set("review", r);
  }
  const addId = (id) => add(data.byId.get(id));
  // Those overdue the most for the wait they were given (so nearest to being forgotten) first.
  const due = () => {
    const t = today(), late = (x) => (t - x.d + 1) / Math.max(1, Learn.stateOf(x).g);
    return Object.values(all()).filter((x) => x.d != null && x.d <= t).sort((a, b) => late(b) - late(a) || (b.l ?? 0) - (a.l ?? 0) || a.a - b.a);
  };
  // At most one session's worth (UserDataDb.reviewDueCount): never a daunting pile.
  const dueCount = () => Math.min(due().length, SESSION);
  function nextDay() {
    const t = today(), ds = Object.values(all()).map((x) => x.d).filter((d) => d != null && d > t);
    return ds.length ? Math.min(...ds) : null;
  }
  function answer(item, recall) {
    const r = all(), k = keyOf(item.w, item.t), x = r[k];
    if (!x) return;
    const [st, d] = Learn.next(Learn.stateOf(x), recall, x.d ?? today(), today());
    Object.assign(x, st, { d });
    store.set("review", r);
    Learn.logReview();
  }
  function drop(item) { const r = all(); delete r[keyOf(item.w, item.t)]; store.set("review", r); }
  const entryOf = (x) => (data.byNorm.get(x.w.toLowerCase()) || []).find((e) => e.type === x.t);

  // Java's String.hashCode, so a word gets the same card colour as on Android.
  function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0; return h; }

  // Home: "6 words to review", never in the colour group of the Word of the Day or the Daily Challenge (Palette.review).
  function seedFor(t) {
    const avoid = new Set([family(((t % 10) + 10) % 10), family(challengeSeed(t))]);
    const pool = [...Array(10).keys()].filter((i) => !avoid.has(family(i)));
    return pool[((t % pool.length) + pool.length) % pool.length];
  }
  // The first-week plan's card: the one colour group the other home cards leave (Palette.plan).
  function planSeed(t) {
    const avoid = new Set([family(((t % 10) + 10) % 10), family(challengeSeed(t)), family(seedFor(t))]);
    const pool = [...Array(10).keys()].filter((i) => !avoid.has(family(i)));
    return pool[((t % pool.length) + pool.length) % pool.length];
  }
  function banner() {
    const n = dueCount();
    if (!n) return "";
    const seed = seedFor(today());
    return `<a class="banner rvban sheen" data-press="0.98" data-r href="#/review" style="background:${gradient(seed)}">
      <span class="rvtx"><span class="kick">TODAY'S REVIEW</span><h3>${n === 1 ? "1 word to review" : `${n} words to review`}</h3>
      <span class="sub">A minute now keeps them for good.</span></span><span class="rvgo">Start</span></a>`;
  }

  function nextLine(day) {
    if (day == null) return "";
    const d = day - today(), date = new Date(day * 86400000);
    const opts = d <= 6 ? { weekday: "long", timeZone: "UTC" } : { month: "long", day: "numeric", timeZone: "UTC" };
    return d === 1 ? "Your next review is tomorrow." : `Your next review is ${d <= 6 ? "on " : "on "}${date.toLocaleDateString("en-US", opts)}.`;
  }

  async function page(view) {
    const items = due().slice(0, SESSION);
    const cards = [];
    for (const x of items) {
      const e = entryOf(x);
      if (!e) { drop(x); continue; }        // no longer in the dictionary
      cards.push({ x, e });
    }
    // Every word is asked "Which word means this?": the meaning shown, the word recalled (user, 12 Dec
    // 2026: "Do you remember?" was plain). The game's clue when there is one, else one from the preview.
    if (cards.length) await Quiz.loadBank().catch(() => {});
    for (const c of cards) c.clue = (typeof Quiz !== "undefined" && Quiz.clueOf && Quiz.clueOf(c.e.id)) || clueFrom(c.e);
    if (typeof Painted !== "undefined") await Painted.load().catch(() => {});   // the words' pictures
    // Back from "Open the full definition": the same word, still showing, ready to grade (12 Dec 2026), in
    // the same session with its count and score kept ("Word 2 of 3", the ticks: 13 Dec 2026).
    let kept = null; try { kept = JSON.parse(sessionStorage.getItem("rvShown") || "null"); sessionStorage.removeItem("rvShown"); } catch (_) { /* private mode */ }
    const was = kept && Array.isArray(kept.keys) ? kept.keys.map((k) => { const x = all()[k.replace(/!$/, "")], e = x && entryOf(x); return e ? { x, e, again: k.endsWith("!") } : null; }) : null;
    if (was && !was.includes(null) && was[kept.i] && was[kept.i].e.id === kept.id) {
      cards.splice(0, cards.length, ...was);
      for (const c of cards) c.clue = (typeof Quiz !== "undefined" && Quiz.clueOf && Quiz.clueOf(c.e.id)) || clueFrom(c.e);
    } else if (was) kept = null;
    const st = kept && was ? { i: kept.i, shown: true, knew: kept.knew || 0 } : { i: 0, shown: !!(kept && cards[0] && cards[0].e.id === Number(kept)), knew: 0 };
    view.addEventListener("click", (ev) => {
      const a = ev.target.closest && ev.target.closest("a.rvfull"), c = cards[st.i];
      if (a && c) try { sessionStorage.setItem("rvShown", JSON.stringify({ id: c.e.id, i: st.i, knew: st.knew, keys: cards.map((d) => keyOf(d.x.w, d.x.t) + (d.again ? "!" : "")) })); } catch (_) { /* private mode */ }
    }, true);
    const prons = new Map();
    await Promise.all(cards.map(({ e }) => definition(e.id).then((d) => d && d[2] && prons.set(e.id, d[2])).catch(() => {})));
    const back = () => appBack();

    function done(title, body, filled) {
      return `<div class="rvdone"><span class="rvtick">${ICON_CHECK}</span><h2>${esc(title)}</h2><p>${msgLines(body)}</p>
        <button class="rvbtn ${filled ? "on" : ""}" data-press="0.96" data-a="home">Back to home</button>${filled ? `<a class="rvbtn rvprog" data-press="0.96" href="#/progress">See your progress</a>` : ""}</div>`;
    }
    function draw(animate) {
      let html;
      if (!cards.length) {
        const r = Object.values(all()), learned = r.filter((x) => x.d == null).length;
        html = done(r.length ? "Nothing to review today" : "Words come back here",
          "Words you look up or save come back here.\nFirst the next day, then after 3 days, a week and longer, until they stick."
          + (nextDay() != null ? `\n${nextLine(nextDay())}` : "") + (learned ? `\nWords learned so far: ${learned}.` : ""), false);
      } else if (st.i >= cards.length) {
        const total = cards.filter((c) => !c.again).length, miss = total - st.knew;
        html = done("All done for today", `You remembered ${st.knew} of ${total}.`
          + (miss ? (miss === 1 ? "\nThe one you missed comes back tomorrow." : "\nThe ones you missed come back tomorrow.") : "")
          + (nextDay() != null ? `\n${nextLine(nextDay())}` : ""), true);
      } else {
        const { e, clue, again } = cards[st.i], asking = !!clue && !st.shown;
        const seed = ((hash(e.word.toLowerCase()) % 10) + 10) % 10;
        const pron = prons.get(e.id);
        // Painted world (approved mock-up): a white card; its picture comes only WITH the meaning,
        // so it can never give the answer away.
        const pic = st.shown && typeof Painted !== "undefined" ? Painted.pic(e.word) : null;
        // Design 1, like the Game (user's pick, 12 Dec 2026): the hour's painted sky and mountains over a
        // deep ground, "Word 2 of 8" with dots, a big question, letter tiles under the meaning (the first
        // one lit) and the answers in a glass bar at the bottom.
        const GAME = typeof Sky !== "undefined";
        let top = "", tiles = "";
        if (GAME) {
          const h = Sky.hour().h;
          const when = h >= 5 && h < 12 ? "THIS MORNING'S REVIEW" : h >= 12 && h < 17 ? "TODAY'S REVIEW" : h >= 17 && h < 20 ? "THIS EVENING'S REVIEW" : "TONIGHT'S REVIEW";
          const dots = cards.length <= 20 ? `<div class="rvdots">${cards.map((_, k) => `<i class="${k < st.i ? "done" : k === st.i ? "now" : ""}"></i>`).join("")}</div>` : "";
          top = `<div class="rvtop"><span class="rvsp"></span><div class="rvmid"><b>Word ${st.i + 1} of ${cards.length}</b>${dots}</div><span class="rvok" aria-label="Words you knew">${TICK}${st.knew}</span></div>
          <div class="rvk">${when}</div><div class="rvt">${st.shown ? "Did you remember it?" : "Which word means this?"}</div>`;
          if (asking) {
            const n = e.word.length, ok = /^[A-Za-z]{2,}$/.test(e.word);
            // A long word (13 letters or more): its tiles on two or three lines, broken only between
            // the word's parts, as in the game ("Long words - A", the user's pick, 13 Dec 2026).
            const Q = typeof Quiz !== "undefined" && Quiz.tileLines ? Quiz : null;
            const WD = wide(), room = WD ? Math.min(Sky.appW() - 88, 640) + 40 : Sky.appW();   // (a big screen: as wide as the card, no wider)
            const lay = ok && Q && n >= Q.LONG_WORD ? Q.tileLines(e.word, room - 40, WD ? 40 : undefined) : null;
            const one = ok && !lay && n <= 15, tw = Math.min(WD ? 44 : 34, Math.floor((room - 36 - (n - 1) * 5) / n));
            const run = (a, b) => Array.from({ length: b - a }, (_, j) => a + j).map((k) => `<i class="${k ? "" : "on"}">${k ? "" : esc(e.word[0].toUpperCase())}</i>`).join("");
            tiles = (lay ? `<div class="rvtiles rvlines" data-tw="${lay.t}" style="--tw:${lay.t}px;flex-direction:column;align-items:center;gap:8px">${lay.lines.map((line, k) =>
              `<div style="display:flex;align-items:center;gap:${Q.PARTS_GAP}px">${line.map(([a, b]) => `<span style="display:flex;gap:${Q.PART_GAP}px">${run(a, b)}</span>`).join("")}${k < lay.lines.length - 1 ? Q.lineMark(view._pwP && !view._pwP.dark ? Sky.rgba(view._pwP.fg, 0.4) : "#ffffff66") : ""}</div>`).join("")}</div>`
              : one ? `<div class="rvtiles" style="--tw:${tw}px">${run(0, n)}</div>` : "")
              + `<div class="rvth">${lay || one ? `${n} letters · think of it, then show the word` : "Think of it, then show the word"}</div>`;
          }
        }
        html = `<div class="rvs stk">${top}<div class="rvhd"><b>Review</b><span class="rvof">${st.i + 1} of ${cards.length}</span></div>
          <div class="rvbar"><i style="width:${Math.max(2, (st.i / cards.length) * 100)}%"></i></div>
          <div class="rvstage"><div class="rvcw"><div class="rvcard${pic ? " haspic" : ""} ${st.shown ? "shown" : "clue"}">${pic ? `<div class="rvpic"><img src="data/pics/${pic[0]}.webp" alt=""></div><div class="rvcap2"><span>${pic[1]}</span></div>` : ""}
          <div class="rvin">${asking ? `<div class="rvclue"><div class="kk">${again ? "ONE MORE TRY" : GAME ? "THE MEANING" : "WHICH WORD MEANS THIS?"}</div><div class="c">${esc(clue)}</div><div class="p">${pos(e.type)}, starts with “${esc(e.word[0].toUpperCase())}”</div></div>`
            : `<div class="rvface"><div class="kk">${clue ? "THE WORD IS" : again ? "ONE MORE LOOK" : "DO YOU REMEMBER?"}</div><div class="w">${esc(e.word)}</div></div>
            <div class="rvsay" role="button" aria-label="Hear the word">${Word.SPEAKER}<span>${pron ? `<span class="sp">${Word.sayItHtml(pron)}</span> · ` : ""}<i>${pos(e.type)}</i></span></div>`}
          ${st.shown ? `<div class="rvopen"><div class="rvmean">${esc(e.preview || "")}</div>
              <a class="rvfull" href="#/word/${e.id}">Open the full definition<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></a></div>`
            : `<p class="rvhint">${asking ? "Which word is it? Think, then check." : "Think of what it means, then check."}</p>`}</div></div></div>${tiles}</div>
          <div class="rvbot">
          ${st.shown ? `<div class="rvrow"><button class="rvbtn" data-press="0.96" data-a="no">Not yet</button>${again ? "" : `<button class="rvbtn" data-press="0.96" data-a="almost">Almost</button>`}<button class="rvbtn on" data-press="0.96" data-a="yes">Knew it</button></div>`
            : `<div class="rvrow"><button class="rvbtn on wide" data-press="0.96" data-a="show">${asking ? "Show the word" : "Show meaning"}</button></div>`}
          <button class="rvstop" data-a="stop">Stop reviewing this word</button></div></div>`;
      }
      body.innerHTML = html;
      // the bar's Review count follows the words graded here
      const star = view.querySelector(".dock5 a.star");
      if (star) { const n = dueCount(); let dot = star.querySelector("i"); if (!n) dot?.remove(); else { if (!dot) { dot = document.createElement("i"); star.append(dot); } dot.textContent = n; } }
      // Design A, the card stack (user's pick, 12 Dec 2026): the card in the middle of the page, the
      // words still to come peeking out under it, the buttons at the bottom where the thumb is.
      const stk = body.querySelector(".rvs.stk");
      if (stk) {
        const P = view._pwP, dark = !!(P && P.dark);
        view.style.setProperty("--rcard", dark && P ? Sky.mixc(P.gs[1], "#FFFFFF", 0.10) : "#FFFFFF");
        view.style.setProperty("--rpill", dark || !P ? "rgba(255,255,255,.10)" : Sky.rgba(P.fg, 0.06));
      }
      gameLook(!!(stk && stk.querySelector(".rvtop")) || (wide() && typeof Sky !== "undefined" && !!body.querySelector(".rvdone")));   // (a big screen keeps the landscape behind "All done" too)
      fitClue();
      const ease = "cubic-bezier(.4,0,.2,1)";
      const c = body.querySelector(".rvcard");
      // The next word slides in from the side (AnimatedContent in ReviewScreen.kt).
      if (c && animate === true) c.animate([{ opacity: 0, transform: "translate3d(30%,0,0)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: ease });
      // Opening the page: it assembles like the quiz page — progress, then the card rising in (Modifier.entrance).
      if (animate === "enter" && !Motion.back) {
        const seq = body.querySelector(".rvtop") ? [".rvtop", ".rvk", ".rvt", ".rvcard", ".rvtiles", ".rvth"] : [".rvof", ".rvbar", ".rvcard", ".rvdone"];
        seq.forEach((q, i) => {
          const el = body.querySelector(q);
          if (el) el.animate([{ opacity: 0, transform: "translate3d(0,22px,0)" }, { opacity: 1, transform: "none" }],
            { duration: 520, delay: q === ".rvdone" ? 0 : [0, 40, 60, 110, 170, 200][i], easing: ease, fill: "backwards" });
        });
      }
      // Show meaning: the meaning unfolds downward under the word (expandVertically + fade).
      const o = body.querySelector(".rvopen");
      if (c && animate === "reveal" && wide()) {
        // (a bigger screen: the card opens wide with the picture beside the word, so it comes forward as one piece)
        c.animate([{ opacity: 0.2, transform: "scale(.965)" }, { opacity: 1, transform: "none" }], { duration: 340, easing: "cubic-bezier(.2,.8,.2,1)" });
      } else if (o && animate === "reveal") {
        const h = o.scrollHeight;
        o.style.overflow = "hidden";
        o.animate([{ height: "0px", opacity: 0 }, { height: h + "px", opacity: 1 }], { duration: 320, easing: ease })
          .onfinish = () => { o.style.overflow = ""; };
        body.querySelector(".rvmean")?.animate([{ transform: "translate3d(0,10px,0)" }, { transform: "none" }], { duration: 420, easing: ease });
        // the picture opens above the word, then its caption lands on it
        const pc = body.querySelector(".rvpic");
        if (pc) { pc.animate([{ height: "0px", opacity: 0 }, { height: pc.offsetHeight + "px", opacity: 1 }], { duration: 380, easing: ease });
          body.querySelector(".rvcap2")?.animate([{ opacity: 0, transform: "translate3d(0,10px,0)" }, { opacity: 1, transform: "none" }], { duration: 360, delay: 200, easing: ease, fill: "backwards" }); }
      }
      body.querySelector(".rvsay")?.addEventListener("click", () => Word.speak(cards[st.i].e.word, prons.get(cards[st.i].e.id)));
      body.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", () => {
        const a = b.dataset.a, cur = cards[st.i];
        if (navigator.vibrate) navigator.vibrate(8);
        if (a === "home") return back();
        if (a === "show") { st.shown = true; return draw("reveal"); }
        if (a === "yes" || a === "no" || a === "almost") {
          if (!cur.again) {
            answer(cur.x, a);
            if (a === "yes") st.knew++;
            if (a === "no") cards.push({ x: cur.x, e: cur.e, clue: cur.clue, again: true });   // once more before the end
          }
          st.i++; st.shown = false; return draw(true); }
        if (a === "stop") { drop(cur.x); cards.splice(st.i, 1); for (let j = cards.length - 1; j >= st.i; j--) if (cards[j].x === cur.x) cards.splice(j, 1); st.shown = false; return draw(true); }
      }));
    }
    // A long meaning shrinks its text, step by step, until the letter tiles and the hint under the
    // card sit fully above the answer bar (user, 13 Dec 2026: the tiles were pushed off the screen).
    function fitClue() {
      const c = body.querySelector(".rvclue .c"), bar = body.querySelector(".rvbot");
      if (!c || !bar) return;
      c.style.fontSize = c.style.lineHeight = "";
      const lines = body.querySelector(".rvtiles.rvlines");   // a long word's tiles, on two or three lines
      let tw = lines ? parseFloat(lines.dataset.tw) : 0;
      if (lines) { lines.style.setProperty("--tw", tw + "px"); lines.style.marginTop = ""; }
      const fixed = getComputedStyle(bar).position === "fixed";
      const last = body.querySelector(".rvth") || body.querySelector(".rvtiles") || body.querySelector(".rvcard");
      const room = () => (fixed ? innerHeight - bar.offsetHeight : innerHeight) - (wide() && Wide.tab ? 104 : 14);   // (an upright iPad: clear of the bottom bar)
      // Measured within this page by layout position, not on the screen: a newly opened page is still
      // moving in under the old one while the two cross over, which made every meaning shrink to the
      // smallest size, or not enough (13 Dec 2026).
      const topIn = (el) => { let t = 0; for (let x = el; x; x = x.offsetParent) t += x.offsetTop; return t; };
      const bottom = () => { const el = fixed ? last : bar; return topIn(el) + el.offsetHeight - topIn(view); };
      let size = parseFloat(getComputedStyle(c).fontSize) || 22;
      const shrink = (min) => { while (size > min && bottom() > room()) { size -= 1; c.style.fontSize = size + "px"; c.style.lineHeight = Math.round(size * 1.42) + "px"; } };
      shrink(17);
      // Still too tall (a short screen): the card moves up a little, closer to the question, and
      // only then does the text get smaller still.
      const stage = body.querySelector(".rvs.stk .rvstage");
      let m = stage ? parseFloat(getComputedStyle(stage).marginTop) : 0;
      while (stage && m > 40 && bottom() > room()) stage.style.marginTop = (m -= 4) + "px";
      shrink(14);
      // A very long meaning over a long word's tile lines on a short screen: the tiles get a little
      // smaller too (down to 22 px), and then sit a little closer to the card, so the hint under the
      // last line still clears the answer bar.
      while (lines && tw > 22 && bottom() > room()) { tw -= 1; lines.style.setProperty("--tw", tw + "px"); }
      let gap = lines ? parseFloat(getComputedStyle(lines).marginTop) : 0;
      while (lines && gap > 10 && bottom() > room()) lines.style.marginTop = (gap -= 2) + "px";
    }
    function gameLook(on) {
      view.classList.toggle("rvg", on);
      let sky = view.querySelector(":scope > .rvsky");
      if (!on) {
        sky?.remove();
        if (view._rvTop0) {   // "All done": back to the page's own colours under the clock
          view.dataset.top = view._rvTop0;
          if (view.isConnected) { document.documentElement.style.setProperty("--strip", view._rvTop0); document.documentElement.style.setProperty("--pg", view._rvTop0); }
        }
        return;
      }
      if (!view._rvTop0) view._rvTop0 = view.dataset.top;
      // By day (the hour's colours are light, !P.dark, as on every painted page: owner, 15 Dec 2026, "always
      // dark no matter the time of the day") the page's own light ground under the sky, dark ink and white
      // cards (wordpaint.css .rvg.pwp-light); at dusk and night the deep ground as before.
      const P = view._pwP || Sky.full(), lt = !P.dark, deep = Sky.deep(P), g = lt ? P.g : deep;
      view.classList.toggle("rvg-light", P.hInk !== "#FFFFFF");
      view.style.setProperty("--rvg", g); view.style.setProperty("--rvfg", P.hInk); view.style.setProperty("--rvdeep", deep);
      view.style.setProperty("--rcard", lt ? "#FFFFFF" : Sky.mixc(g, "#FFFFFF", 0.08)); view.style.setProperty("--rpill", lt ? Sky.rgba(P.fg, 0.06) : "#ffffff1c");
      if (lt) {
        // the hour's accent for the small words on the white card, taken a little toward the ink where it is too pale to read
        let acc = P.acc; for (let i = 1; i <= 10 && Sky.con(acc, "#FFFFFF") < 4.5; i++) acc = Sky.mixc(P.acc, P.fg, i / 10);
        view.style.setProperty("--rvacc", acc); view.style.setProperty("--rvmu", Sky.mixc(P.fg, P.g, 0.3));
        view.style.setProperty("--rvsh", Sky.rgba(P.fg, 0.12)); view.style.setProperty("--rvline", Sky.rgba(P.fg, 0.16));
      }
      // the sky runs up behind the clock; the deep ground under the page when it is pulled past its end
      view.dataset.top = P.sky[0];
      if (view.isConnected) { document.documentElement.style.setProperty("--strip", P.sky[0]); document.documentElement.style.setProperty("--pg", g); }
      if (!sky) { sky = document.createElement("div"); sky.className = "rvsky"; sky.setAttribute("aria-hidden", "true"); view.prepend(sky); }
      const topIn = (el) => { let t = 0; for (let x = el; x; x = x.offsetParent) t += x.offsetTop; return t; };
      const fit = () => {
        const card = body.querySelector(".rvcard"), title = body.querySelector(".rvt");
        if (wide()) {   // the long landscape, the card standing on its front hill
          const c = card || body.querySelector(".rvdone"); if (!c || !sky.isConnected) return;
          const h = Math.round(topIn(c) - topIn(view) + (card ? 34 : 120)), key = `${P.sky[0]}|${g}|${h}|wide`;
          view.style.setProperty("--rvy", h - 10 + "px"); view.style.setProperty("--rvsky", P.sky[0]);
          if (sky.dataset.k === key) return;
          sky.dataset.k = key; sky.style.background = P.sky[0];
          Wide.draw(sky, { ...P, g }, h, { base: 24, k: Math.max(1, Math.min(1.7, h / 215)), sunx: 0.8, suny: 0.44, bx: 0.3, by: Wide.desk ? 0.56 : 0.66, seed: Wide.desk ? 767 : 2320 });
          return;
        }
        if (!card || !sky.isConnected) return;
        const v0 = topIn(view), y = Math.round(topIn(card) - v0 - 24), tb = title ? topIn(title) - v0 + title.offsetHeight : 0, w = view.clientWidth, s = w / 384;
        view.style.setProperty("--rvy", y + "px");   // (by day the ground's top colour runs to just under the sky's hill, then softens, as on every painted page)
        const k = Math.max(0.4, Math.min(1, ((y - tb - 20) / s - 2) / 110));
        const key = `${P.sky[0]}|${g}|${y}|${w}|${k.toFixed(3)}|${Math.round(tb)}`;
        if (sky.dataset.k === key) return;
        sky.dataset.k = key; sky.style.background = P.sky[0];
        const sy = Math.max(250 - 54 * k, 252 + (tb - y) / s + 56);   // the sun (or moon) and its rings always under the heading
        Sky.fillAt(sky, { ...P, g }, y, w, (p) => Sky.game(p, { k, sx: 175, sy }), 252);
      };
      fit();
      if (!view._rvFit) { view._rvFit = true; document.fonts?.ready.then(() => view.isConnected && fit()); addEventListener("resize", () => view.isConnected && view.classList.contains("rvg") && fit()); }
    }
    const painted = typeof Sky !== "undefined";
    // The bottom bar, as on the Game and the Library, with Review lit (owner, 16 Dec 2026: "review page is the
    // only page from the dock which doesn't have the dock"); like them, no back arrow: the bar is the way on.
    view.innerHTML = (painted ? "" : Settings.subBar("Review")) + `<div class="rvbody"></div>` + (painted ? Painted.dock("star") : "");
    if (painted) Sky.paint(view, 0, "pwr", { band: false });   // the hour's colours (12 Dec 2026; was cream by day, plum at night)
    Settings.wireBack(view);
    const body = view.querySelector(".rvbody");
    draw("enter");
    if (wide()) {
      // With a keyboard (owner, 24 Dec 2026): Space or Enter shows the word, then 1, 2 and 3 are the three answers, left to
      // right (Not yet, Almost, Knew it).
      const key = (e) => {
        if (!view.isConnected || view.dataset.leaving) return removeEventListener("keydown", key);
        if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector(".pover, .sheetover, .xpk")) return;
        if (e.target && e.target.closest && e.target.closest("a, button, input, textarea")) return;
        const b = e.key === " " || e.key === "Enter" ? body.querySelector("[data-a=show]") : { 1: 1, 2: 1, 3: 1 }[e.key] ? body.querySelector(`[data-a=${["no", "almost", "yes"][e.key - 1]}]`) : null;
        if (!b) return;
        e.preventDefault(); b.click();
      };
      addEventListener("keydown", key);
      const prev = view.cleanup;
      view.cleanup = () => { removeEventListener("keydown", key); if (prev) prev(); };
    }
  }

  const TICK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7"/></svg>`;
  const ICON_CHECK = `<svg viewBox="0 0 24 24" width="40" height="40"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" fill="currentColor"/></svg>`;
  return { add, addId, dueCount, banner, page, seedFor, planSeed };
})();
