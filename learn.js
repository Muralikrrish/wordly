/* Wordly web — the first-week plan and "Your progress" (data/Learning.kt,
   ui/FirstWeek.kt, ui/ProgressScreen.kt). */
"use strict";

const Learn = (() => {
  // A laptop, a desktop or an iPad (wide.js; owner, 24 Dec 2026): the same pages in columns (wide-play.css).
  const wide = () => typeof Wide !== "undefined" && Wide.on;
  const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

  // ---- the review's timetable (ReviewPlan): the same rules as the app -------
  const EASE = 2.3, EASE_MIN = 1.4, EASE_MAX = 2.8, LEARNED_GAP = 80;
  const OLD_GAPS = [1, 3, 7, 16, 35, 90];
  /** A stored review word, whichever version kept it: {s stage, g gap, e ease, l lapses}. */
  const stateOf = (x) => ({ s: x.s, g: x.g ?? OLD_GAPS[x.s] ?? 90, e: x.e ?? EASE, l: x.l ?? 0 });
  /** The state after an answer ("no" | "almost" | "yes") and the day it returns (null: learned). */
  function next(st, recall, due, day) {
    if (recall === "no") return [{ s: 0, g: 1, l: st.l + 1, e: Math.max(EASE_MIN, st.e - 0.25) }, day + 1];
    if (recall === "almost") {
      const g = Math.max(2, Math.round(st.g * 1.2));
      return [{ ...st, g, e: Math.max(EASE_MIN, st.e - 0.1) }, day + g];
    }
    const waited = st.g + Math.floor(Math.min(st.g, Math.max(0, day - due)) / 2);
    const e = Math.min(EASE_MAX, st.e + 0.05);
    if (st.g >= LEARNED_GAP) return [{ ...st, s: st.s + 1, e }, null];
    const g = st.s === 0 ? (st.l >= 3 ? 2 : 3) : st.s === 1 ? (st.l >= 3 ? 4 : 7) : Math.max(st.g + 1, Math.round(waited * st.e));
    return [{ ...st, s: st.s + 1, g, e }, day + g];
  }
  function streak(days, day) {
    let d = days.has(day) ? day : day - 1, n = 0;
    while (days.has(d)) { n++; d--; }
    return n;
  }
  function bestStreak(days) {
    let best = 0;
    for (const d of days) if (!days.has(d - 1)) { let n = 1; while (days.has(d + n)) n++; best = Math.max(best, n); }
    return best;
  }

  // ---- what each day held: {day: words opened} and the words explored -------
  function days() {
    let d = store.get("days", null);
    if (!d) {                        // first time: the days there is still a trace of
      d = {};
      for (const r of [...recent(), ...saved()]) if (r.ts) d[Math.floor((r.ts - new Date().getTimezoneOffset() * 60000) / 86400000)] = 0;
      store.set("days", d);
    }
    return d;
  }
  function logOpen(e) {
    const d = days(), t = today();
    d[t] = (d[t] || 0) + 1;
    store.set("days", d);
    if (!e) return;
    const x = explored(), k = e.word.toLowerCase() + "|" + e.type;
    if (!x[k]) { x[k] = 1; store.set("explored", x); }
  }
  const logReview = () => { const d = days(), t = today(); if (d[t] === undefined) { d[t] = 0; store.set("days", d); } };
  function explored() {
    let x = store.get("explored", null);
    if (!x) {
      x = {};
      for (const r of [...recent(), ...saved()]) { const e = data.byId.get(r.id); if (e) x[e.word.toLowerCase() + "|" + e.type] = 1; }
      store.set("explored", x);
    }
    return x;
  }

  // ---- the first-week plan (FIRST_WEEK) --------------------------------------
  const WEEK = [
    ["Describe people", "Five words for the characters you meet.", "Gregarious:adj Candid:adj Stoic:adj Meticulous:adj Magnanimous:adj"],
    ["Name a feeling", "Say exactly how it feels.", "Wistful:adj Elated:adj Apprehensive:adj Melancholy:n Exasperated:adj"],
    ["Everyday idioms", "Phrases you'll hear all the time.", "Bite the bullet:idm|Break the ice:idm|Call it a day:idm|On the fence:idm|Spill the beans:idm"],
    ["Stronger verbs", "Put more into what you say.", "Procrastinate:v Scrutinize:v Alleviate:v Persevere:v Embellish:v"],
    ["Easily confused", "Get these right for good.", "Affect:v Imply:v Infer:v Discreet:adj Discrete:adj"],
    ["Words with a past", "Five words with a story behind them.", "Serendipity:n Avocado:n Sabotage:n Quarantine:n Sinister:adj"],
    ["Sharper thinking", "Words for ideas and arguments.", "Nuance:n Paradox:n Ambiguous:adj Pragmatic:adj Eloquent:adj"],
  ].map(([title, blurb, w]) => ({ title, blurb, words: w.split(w.includes("|") ? "|" : " ").map((x) => x.split(":")) }));

  const plan = () => Object.assign({ on: null, done: 0, day: -1, read: [] }, store.get("plan", {}));
  /** On the home page: for new readers (nothing looked up yet), until it is finished. */
  function shown() {
    const p = plan();
    if (p.on !== null) return p.on || (p.done >= WEEK.length && p.day >= today());
    const fresh = !recent().length && !saved().length && !Object.keys(store.get("review", {})).length;
    p.on = fresh;
    store.set("plan", p);
    return fresh;
  }
  const doneToday = (p) => p.done > 0 && p.day >= today();
  /** A word of the plan's day [i] opened; the day's fifth finishes it. */
  function readWord(i, word, type) {
    const p = plan();
    if (i !== p.done || doneToday(p)) return;
    p.read = [...new Set([...p.read, `${word}|${type}`])];
    if (WEEK[i].words.every(([w, t]) => p.read.includes(`${w}|${t}`))) {
      p.done = i + 1; p.day = today(); p.read = []; p.on = p.done < WEEK.length;
    }
    store.set("plan", p);
  }
  const entryOf = (w, t) => (data.byNorm.get(w.toLowerCase()) || []).find((e) => e.type === t);

  const dots = (n) => `<div class="pldots" role="img" aria-label="${n} of 7 days done">${WEEK.map((_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div>`;

  /** Home: today's step of the plan (PlanBanner). */
  function banner(seed) {
    if (!shown()) return "";
    const p = plan(), fin = doneToday(p);
    const i = Math.max(0, Math.min(WEEK.length - 1, fin ? p.done - 1 : p.done));
    const nxt = WEEK[p.done];
    return `<a class="banner sheen plban" data-press="0.98" data-r href="#/plan" style="background:${gradient(seed)}">
      <span class="kick">YOUR FIRST WEEK &nbsp;·&nbsp; DAY ${i + 1} OF 7</span>
      <h3>${fin ? "Done for today" : esc(WEEK[i].title)}</h3>
      <span class="sub">${fin ? (nxt ? `Tomorrow: ${esc(nxt.title.toLowerCase())}.` : "You finished the week!") : esc(WEEK[i].blurb)}</span>${dots(p.done)}</a>`;
  }

  const CHECK = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" fill="currentColor"/></svg>`;
  const RIGHT = `<svg class="plgo" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z" fill="currentColor"/></svg>`;

  // The cards rise in one after another (Modifier.entrance).
  function enter(els, step) {
    if (Motion.back) return;   // (coming back to the page: it is simply there)
    els.forEach((el, i) => el.animate([{ opacity: 0, transform: "translate3d(0,22px,0)" }, { opacity: 1, transform: "none" }],
      { duration: 520, delay: i * step, easing: "cubic-bezier(.4,0,.2,1)", fill: "backwards" }));
  }

  /** The plan (PlanScreen): each day a theme and five words. */
  function planPage(view) {
    const p = plan();
    if (!p.on && p.done < WEEK.length) { p.on = true; store.set("plan", p); }
    const now = doneToday(p) || p.done >= WEEK.length ? -1 : p.done;
    let open = now >= 0 ? now : p.done - 1;
    const line = p.done >= WEEK.length ? "You've met all 35 words. They'll keep coming back in your daily review until they stick."
      : now < 0 ? `Done for today. ${WEEK[p.done].title} opens tomorrow.`
        : "Open today's five words. They'll come back in your daily review until they stick.";
    const card = (d, i) => {
      const state = i < p.done ? "done" : i === now ? "now" : "ahead";
      const rows = d.words.map(([w, t]) => {
        const e = entryOf(w, t);
        if (!e) return "";
        const read = state === "done" || p.read.includes(`${w}|${t}`);
        return `<a class="plw" href="#/word/${e.id}" data-w="${esc(w)}" data-t="${t}"><span class="pltick ${read ? "on" : ""}"${read ? ' role="img" aria-label="Read"' : ""}>${read ? CHECK : ""}</span><span>${esc(w)}</span><i>${pos(t)}</i>${RIGHT}</a>`;
      }).join("");
      return `<div class="plcard ${state}" data-i="${i}"><button class="plhead" ${state === "ahead" ? "disabled" : ""} aria-expanded="${open === i}">
        <span class="plnum">${state === "done" ? CHECK : i + 1}</span><span class="pltx"><b>${esc(d.title)}</b><small>${esc(d.blurb)}</small></span></button>
        ${state === "ahead" ? "" : `<div class="plbody"><div class="plin">${rows}</div></div>`}</div>`;
    };
    view.innerHTML = Settings.subBar("Your first week") + `<div class="plpage"><p class="plline">${esc(line)}</p>${dots(p.done)}<div class="plcards">${WEEK.map(card).join("")}</div></div>`;
    if (wide()) view._wide = { seed: 1391 };   // (its landscape, wide.js pano)
    Settings.painted(view, 150, "pwplan");   // painted world (13 Dec 2026)
    Settings.wireBack(view);
    const paint = () => view.querySelectorAll(".plcard").forEach((c) => {
      const on = Number(c.dataset.i) === open;
      c.classList.toggle("open", on);
      c.querySelector(".plhead").setAttribute("aria-expanded", on);
    });
    paint();
    view.querySelectorAll(".plcard").forEach((c) => {
      const i = Number(c.dataset.i);
      // (a bigger screen: the open day stands large beside the others, so there is always one)
      c.querySelector(".plhead").onclick = () => { if (wide() && open === i) return; open = open === i ? -1 : i; paint(); };
      c.querySelectorAll(".plw").forEach((a) => a.addEventListener("click", () => {
        readWord(i, a.dataset.w, a.dataset.t);
        Review.add(entryOf(a.dataset.w, a.dataset.t));
      }));
    });
    enter([view.querySelector(".plline"), ...view.querySelectorAll(".plcard")], 45);
  }

  // ---- "Your progress" (ProgressScreen) ----------------------------------------
  const dayOf = (d, style) => new Date(d * 86400000).toLocaleDateString("en-US", { weekday: style, timeZone: "UTC" });
  function progressPage(view) {
    const t = today(), log = days(), q = Quiz.stats();
    const active = new Set([...Object.keys(log).map(Number), ...q.days]);
    const run = streak(active, t), best = bestStreak(active), on = active.has(t);
    const week = [6, 5, 4, 3, 2, 1, 0].map((k) => t - k);
    const rv = Object.values(store.get("review", {}));
    const learned = rv.filter((x) => x.d == null).length;
    const ahead = [0, 1, 2, 3, 4, 5, 6].map((k) => rv.filter((x) => x.d != null && Math.max(x.d, t) === t + k).length);
    const tricky = rv.filter((x) => x.d != null && x.l > 0).sort((a, b) => b.l - a.l || (a.e ?? EASE) - (b.e ?? EASE))
      .map((x) => entryOf(x.w, x.t)).filter(Boolean).slice(0, 5);
    const p = plan();
    const bars = (vals, labels, names, strong) => {
      const top = Math.max(1, ...vals);
      return `<div class="pgbars">${vals.map((v, i) => `<div class="${i === strong ? "now" : ""} ${v ? "" : "nil"}" role="img" aria-label="${names[i]}: ${v}"><span>${v || ""}</span><div><i style="height:${(4 + 70 * v / top).toFixed(1)}px"></i></div><small>${labels[i]}</small></div>`).join("")}</div>`;
    };
    const panel = (title, body) => `<div class="pgpanel"><h3>${title}</h3>${body}</div>`;
    const line = (a, b) => `<div class="pgline"><span>${a}</span><b>${b}</b></div>`;
    const seed = Review.seedFor(t);
    const note = run === 0 ? "Open a word to start again." : on && run >= best ? "Your best yet." : on ? `Best: ${best}` : "Open a word today to keep it.";
    // Painted world (13 Dec 2026): the days in a row on a postcard, the hour's little landscape on top (as the game's).
    const P = typeof Sky !== "undefined" ? Sky.full() : null;
    const surf = P ? (P.dark ? Sky.mixc(P.gs[1], "#FFFFFF", 0.08) : "#FFFFFF") : "";
    const weekHtml = `<div class="pgweek">${week.map((d) => `<div role="img" aria-label="${dayOf(d, "long")}, ${active.has(d) ? "active" : "not active"}"><span class="${active.has(d) ? "on" : ""} ${d === t ? "now" : ""}">${active.has(d) ? CHECK : ""}</span><small>${dayOf(d, "short").slice(0, 2)}</small></div>`).join("")}</div>`;
    const streakCard = P
      ? `<div class="pgstreak pgpost" style="--pgsurf:${surf}"><div class="pgsky" aria-hidden="true"><svg viewBox="0 150 384 104" preserveAspectRatio="xMidYMax slice">${Sky.game({ ...P, g: surf }, { k: 0.72, sx: 292, sy: 196 })}</svg></div>
          <span class="pgk">DAYS IN A ROW</span><div class="pgsin"><div class="pgrun"><b>${run}</b><span>${note}</span></div>${weekHtml}</div></div>`
      : `<div class="pgstreak sheen" style="background:${gradient(seed)};--tick:${PALETTE[seed][1]}"><div class="kick">DAYS IN A ROW</div><div class="pgrun"><b>${run}</b><span>${note}</span></div>${weekHtml}</div>`;
    // (a bigger screen: rows of cards with even edges; how many come after the week's bars decides their widths)
    const rest = [ahead.some(Boolean), q.answered, tricky.length, p.done < WEEK.length].filter(Boolean).length;
    view.innerHTML = Settings.subBar("Your progress") + `<div class="pgpage${wide() ? ` rest${rest}` : ""}">
      ${streakCard}
      <div class="pgtiles">${[[Object.keys(explored()).length, "explored"], [rv.length - learned, "learning"], [learned, "learned"]].map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join("")}</div>
      ${panel("Words opened this week", bars(week.map((d) => log[d] || 0), week.map((d) => dayOf(d, "short").slice(0, 2)), week.map((d) => dayOf(d, "long")), 6))}
      ${ahead.some(Boolean) ? panel("Coming back for review", bars(ahead, ahead.map((_, i) => i ? dayOf(t + i, "short").slice(0, 2) : "Now"), ahead.map((_, i) => i ? dayOf(t + i, "long") : "Now"), 0)
        + (ahead[0] ? `<a class="pgbtn" data-press="0.96" href="#/review">Review now</a>` : "")) : ""}
      ${q.answered ? panel("Daily challenge", line("Words guessed right", `${q.right} of ${q.answered}`) + line("Days in a row", q.streak) + line("Best run", q.best)) : ""}
      ${tricky.length ? panel("Your trickiest words", tricky.map((e) => `<a class="plw pgw" href="#/word/${e.id}"><span>${esc(e.word)}</span><i>${pos(e.type)}</i>${RIGHT}</a>`).join("")) : ""}
      ${p.done < WEEK.length ? panel("First-week plan", `<p>${p.done ? `${p.done} of 7 days done.` : "Five good words a day for seven days."}</p>${wide() ? `<div class="pgnx"><b>${esc(WEEK[p.done].title)}</b><span>${esc(WEEK[p.done].blurb)}</span><div>${WEEK[p.done].words.map(([w]) => `<i>${esc(w)}</i>`).join("")}</div></div>` : ""}<a class="pgbtn" data-press="0.96" href="#/plan">${p.done ? "Carry on" : "Start the plan"}</a>`) : ""}
    </div>`;
    if (wide()) view._wide = { seed: 1391 };   // (its landscape, wide.js pano)
    Settings.painted(view, 150, "pwprog");
    const scene = wide() && P && view.querySelector(".pgsky");
    if (scene) Wide.draw(scene, { ...P, g: surf }, 150, { base: 22, k: 0.95, sunx: 0.82, suny: 0.42, bx: 0.58, by: 0.42, seed: 97, open: [0, 0, 190, 70] });   // the card's own scene, at its natural size
    Settings.wireBack(view);
    enter([...view.querySelector(".pgpage").children], 70);
    view.querySelectorAll(".pgbars i").forEach((b) => b.animate([{ transform: "scaleY(0)" }, { transform: "none" }],
      { duration: 800, delay: 260, easing: "cubic-bezier(.4,0,.2,1)", fill: "backwards" }));
  }

  return { next, stateOf, streak, bestStreak, logOpen, logReview, banner, planPage, progressPage };
})();
