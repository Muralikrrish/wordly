// Painted world (Dec 2026): the home page shows the day's word with its memory picture,
// caption, pronunciation, the preview in full (daily words are picked to fit six lines on
// an iPhone) and "Read the story" right under it, in the picture's own colour.
const Painted = (() => {
  let pics = null, daily = null;
  const load = async () => {
    [pics, daily] = await Promise.all([pics ?? fetch("data/pics.json").then((r) => r.json()).catch(() => ({})),
      daily ?? fetch("data/daily.json").then((r) => r.json()).catch(() => null)]);
    return pics;
  };
  // Daily words (data/daily.json): day 0 is the start date, then one word a day in a fixed
  // order. dayId(1) is yesterday's word; null before the start date.
  const dayNo = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  function dayId(back = 0) {
    if (!daily || !daily.ids.length) return null;
    const n = dayNo() - dayNo(new Date(daily.start + "T00:00")) - back;
    return n < 0 ? null : daily.ids[n % daily.ids.length];
  }
  const pic = (word) => pics && pics[word.toLowerCase()];
  const svg = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IC = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    heart: '<path d="M12 20s-7-4.4-9.2-8.6C1.2 8.3 3 4.5 6.6 4.5c2.1 0 3.4 1.2 5.4 3.3 2-2.1 3.3-3.3 5.4-3.3 3.6 0 5.4 3.8 3.8 6.9C19 15.6 12 20 12 20z"/>',
    share: '<path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M7 11H5v10h14V11h-2"/>',
    down: '<path d="m6 9 6 6 6-6"/>', up: '<path d="M12 19V5m0 0-6 6m6-6 6 6"/>', dnar: '<path d="M12 5v14m0 0-6-6m6 6 6-6"/>', chev: '<path d="m9 6 6 6-6 6"/>',
    book: '<path d="M4 5.5c3-1 6-.5 8 1.5 2-2 5-2.5 8-1.5V18c-3-1-6-.5-8 1.5-2-2-5-2.5-8-1.5zM12 7v12.5"/>',
    home: '<path d="M4 11 12 4l8 7v8.5a1 1 0 0 1-1 1h-4.5V15h-5v5.5H5a1 1 0 0 1-1-1z"/>',
    explore: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    saved: '<path d="M6.5 3.5h11v17L12 16.5l-5.5 4z"/>',
  };
  const WAVE = '<svg viewBox="0 0 384 34" preserveAspectRatio="none"><path d="M0 10 C70 32 140 2 200 18 S330 34 384 6 V34 H0Z" style="fill:var(--pg0,#2B1B54)"/></svg>';

  // Bottom bar (design B, 12 Dec): Home · Game · Search (raised; opens Explore with
  // the search box) · Sky · Saved. Game and Sky carry their counts.
  function counts() {
    let q = {}; try { q = Quiz.summarize(); } catch (e) {}
    return { game: q && q.ready && !q.dailyResult ? Math.max(0, (q.dailySize || 10) - (q.dailyAnswered || 0)) : 0,
             sky: Review.dueCount() };
  }
  function dock(on) {
    const n = counts(), dot = (k) => (k ? `<i>${k}</i>` : "");
    const a = (h, k, t, extra = "") => `<a href="${h}" aria-label="${t}" class="${k}${k === on ? " on" : ""}" data-press>${svg(IC[k], 2.1)}${extra}</a>`;
    return `<nav class="dock5">${a("#/", "home", "Home")}${a("#/quiz", "bolt", "Game", dot(n.game))}` +
      `<a href="#/search/" aria-label="Search" class="srch${on === "search" ? " on" : ""}" data-press>${svg(IC.search, 2.3)}</a>` +
      `${a("#/review", "star", "Sky", dot(n.sky))}${a("#/lists/saved", "saved", "Saved")}</nav>`;
  }

  // The day's little calendar page beside the word: TODAY / weekday, the date, the month.
  function leaf(back) {
    const d = new Date(); d.setDate(d.getDate() - back);
    const f = (o) => d.toLocaleDateString("en-US", o);
    return `<div class="ph-leaf${back ? "" : " td"}" aria-label="${back ? f({ weekday: "long", month: "long", day: "numeric" }) : "Today"}">` +
      `<b>${back ? f({ weekday: "short" }).toUpperCase() : "TODAY"}</b><span>${d.getDate()}</span><i>${f({ month: "short" }).toUpperCase()}</i></div>`;
  }
  // One poster: the word's picture, caption, word, pronunciation, meaning and story button.
  // The button opens the word page at the TOP (full definition first, story card below it):
  // the user's choice, 12 Dec 2026; never jump straight to the story.
  // Below it, hidden behind the bottom bar until you swipe, a pill says what comes next.
  function poster(entry, seed, p, ex, back, idx, more) {
    const word = entry.word, story = ex && ex.stories && ex.stories[entry.id];
    const href = `#/word/${entry.id}?c=${seed}${back ? "" : "&w=1"}`;
    return `<section class="ph" style="z-index:${500 - idx};--pc:${p[2]}" data-id="${entry.id}" data-href="${href}">
      <div class="ph-glow" aria-hidden="true"><div class="gw"><img class="up" src="data/pics/${p[0]}.webp" alt=""${idx > 1 ? ' loading="lazy"' : ""}><img src="data/pics/${p[0]}.webp" alt=""${idx > 1 ? ' loading="lazy"' : ""}></div></div>
      <a class="ph-pic" href="${href}"><img src="data/pics/${p[0]}.webp" alt=""${idx > 1 ? ' loading="lazy"' : ""}>${WAVE}</a>
      <div class="ph-cap"><span>${p[1]}</span></div>
      <i class="ph-sp"></i><div class="ph-wrow"><a class="ph-word" href="${href}">${esc(word)}</a>${leaf(back)}</div>
      <i class="ph-sp"></i><div class="ph-row"><span class="ph-sayslot"></span>
        <span class="ph-acts"><button class="ph-act heart${isSaved(entry.id) ? " on" : ""}" aria-label="Save">${svg(IC.heart)}</button>
        <button class="ph-act share" aria-label="Share">${svg(IC.share)}</button></span></div>
      <i class="ph-sp"></i><a class="ph-prev" href="${href}">${esc(entry.preview || "")}</a>
      <i class="ph-sp"></i><a class="ph-story" href="${href}" style="background:${p[2]};box-shadow:0 6px 18px ${p[2]}55" data-press="0.98">
        <span class="bk">${svg(IC.book)}</span><span>Read the story of ${esc(word.toLowerCase())}</span>${svg(IC.chev)}</a>
      <i class="ph-sp"></i>${more ? `<div class="ph-more" aria-hidden="true"><span class="fw">${svg(IC.up, 2.4)}${back ? "Swipe up for earlier words" : "Swipe up for yesterday\u2019s word"}</span><span class="bk">${svg(IC.dnar, 2.4)}${idx === 0 ? "Swipe down for today\u2019s word" : idx === 1 ? "Swipe down for yesterday\u2019s word" : "Swipe down for newer words"}</span></div>` : ""}
    </section>`;
  }

  // Home: today's poster, and swiping up goes back through the earlier days' words.
  async function home(view, entry, seed, p, ex, byId) {
    const today = dayNo(), days = [[entry, p, 0, seed]];
    for (let b = 1; b < 8000; b++) {
      const id = dayId(b); if (id == null) break;
      const e = byId(id), q = e && pic(e.word);
      if (q) days.push([e, q, b, (((today - b) % 10) + 10) % 10]);
    }
    const E = new Map(days.map((d) => [d[0].id, d[0]])), offs = [];
    view.innerHTML = `<div class="pw-feed"></div>${dock("home")}`;
    // The colours of the hour under each picture (Design A, user's pick 12 Dec 2026): the page
    // carries the sky's colours down; dark text by day, white at night; the bottom bar to match.
    const P = typeof Sky !== "undefined" && Sky.hour ? Sky.hour() : null;
    if (P) {
      const lt = !P.dark, ink = P.ink, a = Sky.rgba;
      const V = { "--pg0": P.g[0], "--pg1": P.g[1], "--pg2": P.g[2], "--pink": ink,
        "--pmut": lt ? Sky.mixc(ink, P.g[1], 0.22) : "#EBD9EE", "--pcapb": lt ? P.acc : "#FFD36E",
        "--ppill": lt ? a(ink, 0.08) : "#ffffff1f", "--ppill2": lt ? a(ink, 0.16) : "#ffffff38", "--pheart": lt ? "#E0456A" : "#FF8A9E",
        "--pleafsh": lt ? a(ink, 0.28) : "#0007", "--pshadow": lt ? a(ink, 0.2) : "#0006",
        "--pdock": lt ? "#FFFFFF" : Sky.mixc(P.g[2], "#FFFFFF", 0.13), "--pdockink": lt ? ink : "#FFFFFF", "--pdocksh": lt ? a(ink, 0.18) : "#0006" };
      for (const k in V) view.style.setProperty(k, V[k]);
      document.documentElement.style.setProperty("--pwhome", P.g[1]);
    }
    const feed = view.querySelector(".pw-feed");
    let shown = 0;
    const more = (k) => {
      const from = shown; shown = Math.min(days.length, shown + k);
      feed.insertAdjacentHTML("beforeend", days.slice(from, shown).map((d, i) =>
        poster(d[0], d[3], d[1], ex, d[2], from + i, from + i < days.length - 1)).join(""));
      for (const sec of [...feed.children].slice(from)) wire(sec, E.get(+sec.dataset.id), sec.dataset.href, offs);
    };
    more(3);
    view.querySelector(".dock5 .home").addEventListener("click", (ev) => {
      if (feed.scrollTop > 2) { ev.preventDefault(); feed.classList.add("back"); feed.scrollTo({ top: 0, behavior: "smooth" }); }
    });
    feed.addEventListener("scroll", () => {
      if (shown < days.length && feed.scrollTop + feed.clientHeight * 2.5 > feed.scrollHeight) more(3);
    }, { passive: true });
    // The pill between two words says which way you're going: swiping up, "Swipe up for earlier
    // words"; coming back down, "Swipe down for today's word" (user, 12 Dec 2026). The way is set
    // by the finger's first move and kept while the page glides and settles, so it never flickers.
    let y0 = null, last = feed.scrollTop, touching = false;
    const goingBack = (b) => feed.classList.toggle("back", b);
    feed.addEventListener("touchstart", () => { touching = true; y0 = feed.scrollTop; }, { passive: true });
    for (const ev of ["touchend", "touchcancel"]) feed.addEventListener(ev, () => { touching = false; }, { passive: true });
    feed.addEventListener("scroll", () => {
      const t = feed.scrollTop;
      if (touching && Math.abs(t - y0) > 4) goingBack(t < y0);
      else if (y0 == null && Math.abs(t - last) > 4) goingBack(t < last);   // mouse wheel or keys
      last = t;
    }, { passive: true });
    // Safari's bars take the page's own colour on Home.
    const tc = document.querySelector('meta[name="theme-color"]'), was = tc.getAttribute("content");
    tc.setAttribute("content", days[0][1][2] || "#2B1B54");   // the top is today's picture: its own colour
    view.dataset.top = days[0][1][2] || "#2B1B54";           // (the router sets the bar from this after each page)
    document.documentElement.classList.add("painted-on");   // the space beside a centred page is the same purple
    const undo = view.cleanup;
    view.cleanup = () => {
      tc.setAttribute("content", was); document.documentElement.classList.remove("painted-on");
      offs.forEach((f) => f()); undo && undo();
    };
    // The first few visits, today's poster lifts a little to show the pill and yesterday's
    // picture, then settles back, so people learn they can swipe up.
    const seen = +(localStorage.getItem("wordly.peek") || 0);
    if (days.length > 1 && seen < 3) {
      localStorage.setItem("wordly.peek", seen + 1);
      setTimeout(() => {
        if (!feed.isConnected || feed.scrollTop > 2) return;
        const lift = `translateY(${-150 * feed.firstElementChild.getBoundingClientRect().width / 402}px)`;
        for (const sec of [...feed.children].slice(0, 2))
          sec.animate([{ transform: "none" }, { transform: lift, offset: 0.4 }, { transform: lift, offset: 0.62 }, { transform: "none" }],
            { duration: 2000, easing: "cubic-bezier(.3,.7,.3,1)" });
      }, 1400);
    }
  }

  function wire(sec, entry, href, offs) {
    const word = entry.word;
    // Long words shrink until they fit on one line.
    const w = sec.querySelector(".ph-word");
    requestAnimationFrame(() => {
      let s = 50;
      while (w.scrollWidth > w.clientWidth && s > 28) {
        s -= 2; w.style.fontSize = `calc(var(--u) * ${s})`; w.style.lineHeight = `calc(var(--u) * ${Math.round(s * 1.24)})`;
      }
    });
    const heart = sec.querySelector(".heart");
    heart.onclick = () => { toggleSaved(entry.id); heart.classList.toggle("on", isSaved(entry.id)); };
    sec.querySelector(".share").onclick = () => {
      const url = location.origin + location.pathname + href;
      if (navigator.share) navigator.share({ title: word, text: `${word}: ${entry.preview || ""}`, url }).catch(() => {});
      else navigator.clipboard && navigator.clipboard.writeText(url);
    };
    definition(entry.id).then((d) => {
      const pron = d && d[2], slot = sec.querySelector(".ph-sayslot");
      if (!pron || !slot) return;
      slot.innerHTML = `<button class="ph-say" aria-label="Hear the word">${Word.SPEAKER}<span>${Word.sayItHtml(pron)}</span></button>`;
      const b = slot.firstElementChild;
      b.onclick = () => Word.speak(word, pron);
      const talk = () => b.classList.toggle("talk", Word.speech.preparing || Word.speech.speaking);
      Word.speech.listeners.add(talk);
      offs.push(() => Word.speech.listeners.delete(talk));
    }).catch(() => {});
  }
  return { load, pic, home, dock, todayId: () => dayId(0) };
})();
