/* Wordly web — the Word Challenge, recreated from the app (data/Quiz.kt,
   QuizController.kt, ui/QuizScreens.kt, ui/QuizWords.kt, ui/ResultCard.kt).
   Same questions (the clue-ladder bank), the same Daily Challenge ten for
   each date (QuizPlan.daily with Kotlin's own seeded shuffles), the same
   spaced review, streak and scoring; numbers beside each piece are the app's. */
"use strict";

const Quiz = (() => {
  const { Spring, tween, ease } = Motion;
  const RIGHT = "var(--right)", WRONG = "var(--wrong)";               // rightInk / wrongInk
  const FLAME_TOP = "#FFC94F", FLAME_MID = "#FF8A3D", FLAME_BASE = "#E5484D";
  const RECALL_MISS = 9, LADDER_HINTS = 2;
  const ROUND = 10, PRACTICE_ROUND = 5, PRACTICE_ROUNDS = 4, DAILY_HARD = 5;
  const INTERVALS = [0, 2, 7, 14, 30, 60], MASTERED = 4, LOG_DAYS = 30;
  const EPOCH = Date.UTC(2026, 9, 1) / 86400000;            // Daily Challenge #1
  const isCorrect = (pick) => pick != null && pick >= 0 && pick <= LADDER_HINTS;
  const ladderPoints = (pick) => ({ 0: 3, 1: 2, 2: 1 }[pick] ?? 0);
  const dailyNumber = (day) => Math.max(1, day - EPOCH + 1);
  const today = () => epochDay();
  // On a laptop, a desktop or an iPad (wide.js; owner, 24 Dec 2026) the same pages are laid out for the room there is
  // (wide-play.css). Everything asked of wide() here is only that: a phone always gets false.
  const wide = () => typeof Wide !== "undefined" && Wide.on;

  const ARROW = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z"/></svg>`;
  const CLOSE = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>`;
  const CHECK = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>`;
  const PLAY = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;
  const DOWN = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>`;
  const BACKARROW = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>`;
  const ic = (name, size) => `<span class="ico" style="width:${size}px;height:${size}px">${ICONS[name] || ""}</span>`;

  // ---- the bank (QuizBank): one clue-ladder question per clue ---------------
  let bank = null, byId = new Map();
  const famOf = (w) => { let s = w.toLowerCase(); if (s.startsWith("a ")) s = s.slice(2); if (s.startsWith("the ")) s = s.slice(4); return s.slice(0, 5); };
  async function loadBank() {
    if (bank) return bank;
    // The word parts of long words come with it (data/parts.json, for the letter tiles: tileLines).
    const [rows, parts] = await Promise.all([json("data/quiz.json"), json("data/parts.json").catch(() => [])]);
    partsMap = new Map((parts || []).map((x) => [x.replace(/ /g, ""), x.split(" ")]));
    bank = [];
    for (const [eid, clue, gre] of rows) {
      const e = data.byId.get(eid);
      if (!e) continue;
      const text = e.word.toLowerCase();
      bank.push({ id: `w:${text}:${e.type}`, eid, word: e.word, type: e.type, clue, level: gre ? 2 : 1, text, fam: famOf(e.word) });
    }
    byId = new Map(bank.map((q) => [q.id, q]));
    return bank;
  }
  const clashes = (a, b) => a.fam === b.fam || a.text === b.text;

  // ---- Kotlin's shuffled(Random(seed)) --------------------------------------
  function shuffledSeeded(list, seed) {
    const r = kotlinRandom(BigInt(seed)), a = [...list];
    for (let i = a.length - 1; i >= 1; i--) { const j = r.nextInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function shuffled(list) {
    const a = [...list];
    for (let i = a.length - 1; i >= 1; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // ---- the reader's history (QuizStore), kept on this device ----------------
  let st = null;
  const S = () => (st ??= Object.assign({ progress: {}, daily: {}, log: {}, best: 0, draft: null, prac: null, pd: null }, store.get("quiz", {})));
  const save = () => store.set("quiz", st);
  const progressOf = (id) => { const p = S().progress[id]; return p ? { box: p[0], due: p[1], last: p[2], right: p[3], wrong: p[4], lastPick: p[5] } : null; };
  function record(id, correct, day, pick) {
    const pr = S().progress;
    const p = pr[id] || [0, day, day, 0, 0, -1];
    p[5] = pick;
    if (correct) { p[3]++; p[0] = p[0] === 0 ? 2 : Math.min(p[0] + 1, INTERVALS.length - 1); }
    else { p[4]++; p[0] = 1; }
    p[1] = day + INTERVALS[p[0]];
    p[2] = day;
    pr[id] = p; save();
  }
  const dailyResult = (day) => { const r = S().daily[day]; return r ? { ...r, score: [...r.pattern].filter((c) => c === "1").length } : null; };
  const dailyDraft = (day) => (S().draft && S().draft.day === day ? S().draft.picks : []);
  const dailyDraftIds = (day) => (S().draft && S().draft.day === day ? S().draft.ids : []);
  function finishDaily(day, picks, pattern, ids) {
    S().daily[day] = { picks, pattern, ids };
    st.best = Math.max(st.best, streak(day));
    st.draft = null; save();
  }
  function streak(day) {
    const d = S().daily; let x = d[day] ? day : day - 1, n = 0;
    while (d[x]) { n++; x--; }
    return n;
  }
  const playedOn = (day) => !!S().daily[day];
  function logAnswer(day, kind, id, pick) {
    const log = S().log;
    (log[day] ??= {});
    (log[day][kind] ??= []).push([id, pick]);
    for (const k of Object.keys(log)) if (Number(k) < day - LOG_DAYS) delete log[k];
    save();
  }
  const practiceLog = (day) => (S().log[day] && S().log[day].p) || [];
  function answersOn(day) {
    const l = S().log[day];
    const daily = (l && l.d) || (S().daily[day] ? S().daily[day].ids.map((id, i) => [id, S().daily[day].picks[i]]) : []);
    return [...daily, ...practiceLog(day)];
  }
  const answerDays = () => [...new Set([...Object.keys(S().log).filter((d) => Object.values(S().log[d]).some((a) => a.length)),
    ...Object.keys(S().daily)].map(Number))].sort((a, b) => b - a);
  const practiceRounds = (day) => (S().prac && S().prac.day === day ? S().prac.rounds : 0);
  const countPracticeRound = (day) => { S().prac = { day, rounds: practiceRounds(day) + 1 }; save(); };
  const practiceDraft = (day) => (S().pd && S().pd.day === day && S().pd.ids.length ? S().pd : null);
  const savePracticeDraft = (day, ids, picks) => { S().pd = { day, ids, picks }; save(); };
  const clearPracticeDraft = () => { S().pd = null; save(); };

  // ---- which questions a round asks (QuizPlan) ------------------------------
  function pick(candidates, size, levelCap = {}) {
    const picked = [];
    for (const capped of [true, false]) {
      for (const q of candidates) {
        if (picked.length === size) return picked;
        if (picked.includes(q) || picked.some((p) => clashes(p, q))) continue;
        if (capped && picked.filter((p) => p.level === q.level).length >= (levelCap[q.level] ?? size)) continue;
        picked.push(q);
      }
    }
    return picked;
  }
  function planDaily(day) {
    if (!bank.length) return [];
    const sorted = [...bank].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const order = shuffledSeeded(sorted, 20261001);
    const number = dailyNumber(day) - 1;
    const window = (pool, perDay) => {
      if (!pool.length) return [];
      const start = (number * perDay) % pool.length;
      return pool.map((_, k) => pool[(start + k) % pool.length]);
    };
    const hard = window(order.filter((q) => q.level >= 2), DAILY_HARD);
    const easy = window(order.filter((q) => q.level < 2), ROUND - DAILY_HARD);
    return shuffledSeeded(pick([...hard, ...easy], ROUND, { 2: DAILY_HARD, 1: ROUND - DAILY_HARD }), day);
  }
  function planPractice(day, favoured, exclude) {
    const pool = bank.filter((q) => !exclude.has(q.id));
    const P = (q) => progressOf(q.id);
    const due = pool.filter((q) => { const p = P(q); return p && p.due <= day && p.last < day; }).sort((a, b) => P(a).due - P(b).due);
    const fresh = shuffled(pool.filter((q) => !P(q))).sort((a, b) => favoured.has(b.text) - favoured.has(a.text));
    const rest = shuffled(pool.filter((q) => { const p = P(q); return p && p.due > day && p.last < day; }))
      .sort((a, b) => P(a).box - P(b).box || P(a).due - P(b).due);
    return shuffled(pick([...due, ...fresh, ...rest], PRACTICE_ROUND));
  }
  const dueCount = (day) => bank.filter((q) => { const p = progressOf(q.id); return p && p.due <= day && p.last < day; }).length;

  // ---- rounds (QuizController) ----------------------------------------------
  const MODE_DAILY = "daily", MODE_RETAKE = "retake", MODE_PRACTICE = "practice", MODE_PREVIEW = "preview", MODE_PRETAKE = "pretake";
  const MODE_SET = "set";      // "Play these" on a collection's page: a round with its words (13 Dec 2026)
  let setWords = [], setName = "";
  const sessions = {};
  let active = null;
  const session = () => (active ? sessions[active] : null);
  function newSession(mode, day, number, questions, { picks = [], finished = false, review = false } = {}) {
    const s = { mode, day, number, questions, picks: [...picks], finished, review, clues: {}, typed: {},
      celebrateStreak: false, justFinished: false, scroll: 0 };
    s.index = review ? 0 : Math.min(picks.length, Math.max(0, questions.length - 1));
    return s;
  }
  const answeredNow = (s) => s.picks.length > s.index;
  const scoreOf = (s) => s.picks.filter((p) => isCorrect(p)).length;
  const pointsOf = (s) => s.picks.reduce((n, p) => n + ladderPoints(p), 0);
  const isRight = (s, i) => (i < s.picks.length ? isCorrect(s.picks[i]) : null);
  const patternOf = (s) => s.questions.map((_, i) => (isRight(s, i) ? "1" : "0")).join("");

  function practiceToday(day) {
    return practiceLog(day).map(([id, p]) => [byId.get(id), p]).filter(([q, p]) => q && (isCorrect(p) || p === RECALL_MISS));
  }
  function dailyQuestions(day) {
    const r = dailyResult(day);
    const dealt = r && r.ids.length ? r.ids : dailyDraftIds(day);
    if (dealt.length) {
      const qs = dealt.map((id) => byId.get(id)).filter(Boolean);
      if (qs.length === dealt.length) return qs;
    }
    return planDaily(day);
  }
  function practiceRound(day) {
    const p = sessions[MODE_PRACTICE];
    if (p && p.day === day) return p.finished || p.picks.length >= p.questions.length ? null : [p.picks.length, p.questions.length];
    const d = practiceDraft(day);
    return d && d.picks.length < d.ids.length ? [d.picks.length, d.ids.length] : null;
  }
  function summarize() {
    const day = today();
    for (const k of Object.keys(sessions)) if (sessions[k].day !== day) delete sessions[k];
    const r = dailyResult(day);
    const pt = practiceToday(day);
    const all = answersOn(day).filter(([id]) => byId.has(id));
    return {
      ready: !!bank, total: bank ? bank.length : 0, today: day, dailyNumber: dailyNumber(day), dailyResult: r,
      dailyAnswered: sessions[MODE_DAILY] ? sessions[MODE_DAILY].picks.length : dailyDraft(day).length,
      streak: streak(day), bestStreak: S().best,
      week: [6, 5, 4, 3, 2, 1, 0].map((k) => playedOn(day - k)),
      due: bank ? dueCount(day) : 0,
      dailySize: r ? r.pattern.length : dailyDraftIds(day).length || ROUND,
      practiceLeft: Math.max(0, PRACTICE_ROUNDS - practiceRounds(day)),
      practiceAnswered: pt.length, practiceRight: pt.filter(([, p]) => isCorrect(p)).length,
      todayAnswered: all.length, todayRight: all.filter(([id, p]) => isCorrect(p)).length,
      todayMastered: [...new Set(answersOn(day).map(([id]) => id))].filter((id) => (progressOf(id)?.box ?? 0) >= MASTERED).length,
      practiceRound: bank ? practiceRound(day) : null,
      // The Daily Challenge's next question, for the card's preview (only its
      // clue and letter boxes are drawn).
      next: !r && bank ? (dailyQuestions(day)[sessions[MODE_DAILY] ? sessions[MODE_DAILY].picks.length : dailyDraft(day).length] || null) : null,
    };
  }
  function openDaily() {
    const day = today();
    let cur = sessions[MODE_DAILY];
    if (!cur || cur.day !== day || cur.review) {
      const done = dailyResult(day), qs = dailyQuestions(day);
      const picks = done ? done.picks : dailyDraft(day);
      cur = newSession(MODE_DAILY, day, dailyNumber(day), qs, { picks: picks.length <= qs.length ? picks : [], finished: !!done });
    }
    if (!cur.questions.length) return false;
    sessions[MODE_DAILY] = cur; active = MODE_DAILY; return true;
  }
  function retakeDaily() {
    const day = today();
    if (!dailyResult(day)) return false;
    const qs = dailyQuestions(day);
    if (!qs.length) return false;
    sessions[MODE_RETAKE] = newSession(MODE_RETAKE, day, dailyNumber(day), qs); active = MODE_RETAKE; return true;
  }
  function reviewDaily() {
    const day = today(), done = dailyResult(day);
    if (!done) return openDaily();
    const qs = dailyQuestions(day);
    if (!qs.length) return false;
    if (done.picks.length !== qs.length) return openDaily();
    sessions[MODE_DAILY] = newSession(MODE_DAILY, day, dailyNumber(day), qs, { picks: done.picks, review: true });
    active = MODE_DAILY; return true;
  }
  function reviewPractice() {
    const done = practiceToday(today());
    if (!done.length) return false;
    sessions[MODE_PREVIEW] = newSession(MODE_PREVIEW, today(), 0, done.map((d) => d[0]), { picks: done.map((d) => d[1]), review: true });
    active = MODE_PREVIEW; return true;
  }
  function retakePractice() {
    const done = practiceToday(today());
    if (!done.length) return false;
    sessions[MODE_PRETAKE] = newSession(MODE_PRETAKE, today(), 0, done.map((d) => d[0])); active = MODE_PRETAKE; return true;
  }
  // Words the reader has looked up, saved or listed come first in Practice.
  function favoured() {
    const ids = [...recent(), ...saved()].map((r) => r.id);
    for (const arr of Object.values(store.get("listItems", {}))) for (const r of arr) ids.push(r.id);
    return new Set(ids.map((id) => data.byId.get(id)).filter(Boolean).map((e) => e.word.toLowerCase()));
  }
  function openPractice() {
    const day = today(), p = sessions[MODE_PRACTICE];
    if (p && p.day === day && !p.finished && p.picks.length < p.questions.length) { active = MODE_PRACTICE; return true; }
    const d = practiceDraft(day);
    if (d && d.picks.length < d.ids.length) {
      const qs = d.ids.map((id) => byId.get(id)).filter(Boolean);
      if (qs.length === d.ids.length) { sessions[MODE_PRACTICE] = newSession(MODE_PRACTICE, day, 0, qs, { picks: d.picks }); active = MODE_PRACTICE; return true; }
      clearPracticeDraft();
    }
    return newPracticeRound();
  }
  const practiceDone = () => practiceRounds(today()) >= PRACTICE_ROUNDS;
  const dailyExclude = (day) => new Set(dailyResult(day) ? [] : planDaily(day).map((q) => q.id));
  const practiceEmpty = () => planPractice(today(), new Set(), dailyExclude(today())).length === 0;
  function newPracticeRound() {
    const day = today();
    if (practiceDone()) return false;
    const qs = planPractice(day, favoured(), dailyExclude(day));
    if (!qs.length) { delete sessions[MODE_PRACTICE]; active = null; return false; }
    countPracticeRound(day);
    savePracticeDraft(day, qs.map((q) => q.id), []);
    sessions[MODE_PRACTICE] = newSession(MODE_PRACTICE, day, 0, qs); active = MODE_PRACTICE; return true;
  }
  // A round with a collection's own words (those with a clue), up to the Daily Challenge's ten. Not
  // counted in the daily challenge, practice or progress: a free game, to play as often as you like.
  function openSet(questions) {
    const ids = new Set(setWords);
    const qs = questions || shuffled(pick(shuffled(bank.filter((q) => ids.has(q.eid))), ROUND));
    if (qs.length < 3) return false;
    sessions[MODE_SET] = newSession(MODE_SET, today(), 0, qs); active = MODE_SET; return true;
  }
  // Starts it from the tap on "Play these" (so the keyboard can open with it). Too few of the words
  // have clues (an idioms collection, say): the game's own page instead.
  async function playSet(eids, name) {
    raiseKeyboard();
    await loadBank();
    setWords = eids; setName = name || "";
    if (!openSet()) { kb && kb.blur(); go("#/quiz"); return; }
    go("#/quiz/play");
  }
  // How many of these words the game has clues for (a collection's "Play these" needs a few).
  async function playable(eids) { await loadBank(); const ids = new Set(eids); return bank.filter((q) => ids.has(q.eid)).length; }
  function answer(option) {
    const s = session();
    if (!s || answeredNow(s) || s.finished) return;
    const q = s.questions[s.index];
    s.picks.push(option);
    if (s.mode === MODE_RETAKE || s.mode === MODE_PRETAKE || s.mode === MODE_SET) return;
    // Solved with at most one hint counts as known; more hints (or a miss) bring it back sooner.
    record(q.id, option >= 0 && option <= 1, today(), option);
    logAnswer(today(), s.mode === MODE_DAILY ? "d" : "p", q.id, option);
    if (s.mode === MODE_DAILY) {
      const ids = s.questions.map((x) => x.id);
      if (s.picks.length === s.questions.length) { finishDaily(s.day, [...s.picks], patternOf(s), ids); s.celebrateStreak = true; }
      else { S().draft = { day: s.day, picks: [...s.picks], ids }; save(); }
    }
    if (s.mode === MODE_PRACTICE) {
      if (s.picks.length >= s.questions.length) clearPracticeDraft();
      else savePracticeDraft(s.day, s.questions.map((x) => x.id), [...s.picks]);
    }
  }

  // ---- shared pieces ----------------------------------------------------------
  // Modifier.entrance: fades in while rising 22 px, 520 ms FastOutSlowIn.
  const entrance = (el, delay = 0) => el && !Motion.back && el.animate(   // (not on coming back: Motion.back)
    [{ opacity: 0, transform: "translate3d(0,22px,0)" }, { opacity: 1, transform: "none" }],
    { duration: 520, delay, easing: "cubic-bezier(.4,0,.2,1)", fill: "backwards" });
  const headline = (score, total) => { const r = score / total; return r >= 1 ? "Flawless!" : r >= 0.8 ? "Superb!" : r >= 0.6 ? "Nicely done" : r >= 0.4 ? "Good effort" : "Keep going"; };
  const NUMBERS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const numberWord = (n) => NUMBERS[n] || String(n);
  const roundsLeft = (n) => (n === 1 ? "1 round left today" : `${n} rounds left today`);
  function untilMidnight() {
    const now = new Date(), next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const mins = Math.floor((next - now) / 60000), h = Math.floor(mins / 60), m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }
  const dayLabel = (day, fmt) => new Date(day * 86400000).toLocaleDateString(undefined, { timeZone: "UTC", ...fmt });
  const shortDate = (day) => dayLabel(day, { weekday: "short", month: "short", day: "numeric" });
  // The Daily card's ten numbered tiles (shown instead of the pips when the
  // Word Challenge page has room): right, missed, next, or still to come.
  const dtiles = (count, pattern, answered, mid) => `<div class="dtiles">${Array.from({ length: count }, (_, i) => {
    const done = pattern ? i < pattern.length : i < answered, ok = pattern && pattern[i] === "1", missed = pattern && pattern[i] === "0";
    const next = !pattern && i === answered;
    return `<span class="dt${missed ? " miss" : done ? " done" : ""}${next ? " next" : ""}" style="--mid:${mid}">${ok ? CHECK : missed ? CLOSE : i + 1}</span>`;
  }).join("")}</div>`;
  // The Daily card's taste of the game (ClueTeaser): "CLUE 3 OF 10", the next
  // question's meaning and its letter boxes, on a frosted panel.
  const teaser = (sum) => sum.next ? `<div class="dteaser"><div class="tk">WORD ${sum.dailyAnswered + 1} OF ${sum.dailySize}</div>
    <div class="tc">“${esc(sum.next.clue)}”</div><div class="tb">${[...sum.next.text].map((c) => (c === " " ? '<i class="sp"></i>' : "<i></i>")).join("")}</div></div>` : "";
  // Both forms are drawn; the page shows the tiles when the card is roomy.
  const dpips = (count, pattern, answered, mid) => `<div class="dthin">${pips(count, pattern, answered, 8)}</div>${dtiles(count, pattern, answered, mid)}`;
  const pips = (count, pattern, answered, h, wrongAlpha = 0.22) => `<div class="qpips" style="--h:${h}px">${Array.from({ length: count }, (_, i) => {
    const on = pattern != null ? pattern[i] === "1" : i < answered;
    return `<i style="background:${on ? "#fff" : `rgba(255,255,255,${wrongAlpha})`}"></i>`;
  }).join("")}</div>`;
  const cardPill = (label, ink, filled, { icon = null, play = false, act } = {}) =>
    `<button class="cpill ${filled ? "on" : ""} ${icon || play ? "ic" : ""}" data-press="0.93" data-act="${act}" style="${filled ? `color:${ink}` : ""}">
      ${play ? `<span class="pi">${PLAY}</span>` : icon ? ic(icon, 17) : ""}${esc(label)}</button>`;

  // The streak flame (Flame): two-tone, flickering and swaying, with a soft glow.
  const FLAME_OUTER = "M12 1.5c.6 2.9 2.4 4.9 4.1 6.8 1.7 1.9 3.4 3.9 3.4 7 0 4.1-3.4 7.2-7.5 7.2S4.5 19.4 4.5 15.3c0-2.4 1-4.3 2.4-5.8.2 1.6 1 2.9 2.3 3.5-.4-4.4 1.1-8.4 2.8-11.5z";
  const FLAME_INNER = "M12.2 11.2c.5 1.7 1.6 2.8 2.4 3.9.7.9 1.1 1.7 1.1 2.8 0 2.1-1.6 3.6-3.7 3.6s-3.7-1.5-3.7-3.6c0-1.1.4-2 1.1-2.8.2.8.7 1.4 1.4 1.7-.2-2 .4-3.9 1.4-5.6z";
  let flameN = 0;
  function flame(lit, size) {
    const k = ++flameN;
    if (!lit) return `<svg class="flame" width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${FLAME_OUTER}" fill="rgba(var(--muted-rgb),.30)"/></svg>`;
    return `<svg class="flame lit" width="${size}" height="${size}" viewBox="0 0 24 24" overflow="visible"><defs>
      <radialGradient id="fg${k}" cx="12" cy="14.88" r="14.88" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${FLAME_MID}" stop-opacity=".30"/><stop offset="1" stop-color="${FLAME_MID}" stop-opacity="0"/></radialGradient>
      <linearGradient id="fo${k}" x1="0" y1="1.5" x2="0" y2="22.5" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${FLAME_TOP}"/><stop offset=".5" stop-color="${FLAME_MID}"/><stop offset="1" stop-color="${FLAME_BASE}"/></linearGradient>
      <linearGradient id="fi${k}" x1="0" y1="11" x2="0" y2="22.5" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFF6CF"/><stop offset="1" stop-color="#FFD66E"/></linearGradient></defs>
      <circle cx="12" cy="14.88" r="14.88" fill="url(#fg${k})"/>
      <g class="fsway"><path d="${FLAME_OUTER}" fill="url(#fo${k})"/><path class="fin" d="${FLAME_INNER}" fill="url(#fi${k})"/></g></svg>`;
  }
  // One clock for every lit flame on screen: 1.6 s per phase turn, read per frame.
  let flameLoop = null;
  function startFlames() {
    if (flameLoop) return;
    flameLoop = Motion.onFrame((now) => {
      const flames = document.querySelectorAll(".flame.lit");
      if (!flames.length) { flameLoop = null; return false; }
      const p = ((now % 1600) / 1600) * 2 * Math.PI;
      const rot = 2.6 * Math.sin(p * 2), sx = 1 + 0.02 * Math.sin(p * 3), sy = 1 + 0.05 * Math.sin(p) + 0.025 * Math.sin(p * 3);
      const inner = 1 + 0.06 * Math.sin(p * 2 + 1);
      for (const f of flames) {
        f.querySelector(".fsway").setAttribute("transform", `translate(12 22.5) rotate(${rot.toFixed(3)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(-12 -22.5)`);
        f.querySelector(".fin").setAttribute("transform", `translate(12 22.5) scale(1 ${inner.toFixed(4)}) translate(-12 -22.5)`);
      }
    });
  }
  const streakChip = (n, onGradient) => `<span class="schip ${onGradient ? "grad" : ""}">${flame(true, 16)}<b>${n}</b></span>`;

  function toast(text) {
    document.querySelectorAll(".qtoast").forEach((t) => t.remove());
    const t = document.createElement("div");
    t.className = "qtoast"; t.textContent = text;
    document.body.appendChild(t);
    t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: "both" });
    setTimeout(() => t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "both" }).finished.then(() => t.remove()), 2000);
  }

  // ---- the hidden answer field ------------------------------------------------
  // One plain text field for every question, kept outside the pages, so a tap
  // (Play, Next question) can raise the iPhone keyboard straight away: no
  // capitals, no autocorrect, no suggestions, never offered to password managers.
  let kb = null;
  const BACKSPACE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M9 5.5h10.5a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-6-6.5z"/><path d="M11.5 9.5l5 5M16.5 9.5l-5 5"/></svg>';
  function field() {
    if (kb) return kb;
    kb = document.createElement("input");
    kb.className = "qkb";
    Object.assign(kb, { type: "text", autocomplete: "off", spellcheck: false, enterKeyHint: "done" });
    kb.setAttribute("autocorrect", "off"); kb.setAttribute("autocapitalize", "none");
    kb.setAttribute("aria-label", "Your answer"); kb.setAttribute("data-1p-ignore", ""); kb.setAttribute("data-lpignore", "true");
    document.body.appendChild(kb);
    return kb;
  }
  // The quiz has its own on-page keyboard now, so the iPhone keyboard is never raised.
  const raiseKeyboard = () => {};

  // ---- the home banner (ChallengeBanner) --------------------------------------
  function banner() {
    const sum = summarize();
    const seed = challengeSeed(sum.today), mid = PALETTE[seed][1];
    const r = sum.dailyResult;
    return `<a class="banner sheen" data-press="0.98" href="#/quiz" style="background:${gradient(seed)}">
      <div class="top"><span class="bolt">${ic("ic_challenge", 18)}</span>
        <span class="kick">DAILY CHALLENGE</span></div>
      ${r ? `<div class="bscore"><b>${r.score}</b><span class="of"> / ${sum.dailySize}</span><span class="hl">${headline(r.score, sum.dailySize)}</span></div>`
        : `<h3>${sum.dailyAnswered > 0 ? `${sum.dailyAnswered} of ${sum.dailySize} done` : "Guess today's word"}</h3>`}
      <div class="sub">${r ? `Next challenge in ${untilMidnight()}` : sum.dailyAnswered > 0 ? "Your answers are saved. Pick up where you left off." : "Guess the word from its meaning, with a hint or two if needed."}</div>
      ${pips(sum.dailySize, r ? r.pattern : null, r ? r.pattern.length : sum.dailyAnswered, 7)}
      <div class="row">${r ? `${cardPill("Review", mid, true, { act: "review" })}<button class="rpill" data-press="0.9" data-act="retake" aria-label="Retake">${ic("ic_retake", 18)}</button>`
        : cardPill(sum.dailyAnswered > 0 ? "Resume" : "Play now", mid, true, { play: true, act: "play" })}
        <span style="flex:1"></span>${sum.streak > 0 ? streakChip(sum.streak, true) + '<span style="width:8px"></span>' : ""}
        <span class="open" data-press="0.92">Open${ARROW}</span></div></a>`;
  }
  function wireBanner(view) {
    startFlames();
    view.querySelectorAll(".banner [data-act]").forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      play(b.dataset.act);
    }));
  }
  // Starts a round from a tap (so the keyboard can open with it) and shows it.
  async function play(what) {
    if (!what.includes("review")) raiseKeyboard();     // still inside the tap
    await loadBank();
    const ok = { play: openDaily, review: reviewDaily, retake: retakeDaily, "practice-play": openPractice,
      "practice-review": reviewPractice, "practice-retake": retakePractice }[what]();
    const s = session();
    if (ok === false || !s) { kb && kb.blur(); return; }
    if (s.finished || s.review || answeredNow(s)) kb && kb.blur();
    go("#/quiz/play");
  }

  // ---- the Word Challenge page (QuizHubScreen) -------------------------------
  async function hubPage(view) {
    await loadBank();
    const sum = summarize();
    if (typeof Sky !== "undefined" && typeof Painted !== "undefined" && sum.total) return postcardHub(view, sum);
    view.innerHTML = `<div class="subbar"><button class="icon-btn" data-back aria-label="Back">${BACKARROW}</button><h1>Word Challenge</h1></div>
      <div class="qhub">${sum.total === 0 ? `<div class="empty"><h2>No questions yet</h2>The challenge questions will arrive with the next update.</div>` : `
        <div class="qfirst">${streakCard(sum)}<div style="height:14px"></div>${dailyCard(sum)}<div style="height:14px"></div>${statsRow(sum)}</div>
        <div style="height:26px"></div>${practiceCard(sum)}<div style="height:26px"></div>${howItWorks()}`}</div>`;
    view.querySelector("[data-back]").onclick = () => appBack();
    if (!sum.total) return;
    // The first screenful ends exactly at "See your words": spare height goes
    // INTO the Daily card (its content centred, a big faint bolt in the
    // corner), never as gaps between cards, so Practice is never half shown.
    const first = view.querySelector(".qfirst"), daily = view.querySelector(".qdaily");
    const fit = () => {
      daily.style.minHeight = ""; daily.classList.remove("roomy");
      const room = innerHeight - view.querySelector(".subbar").offsetHeight - 16 - (first.offsetHeight - daily.offsetHeight);
      const extra = room - daily.offsetHeight;
      if (extra > 0) daily.style.minHeight = room + "px";
      daily.classList.toggle("roomy", extra > 100);
    };
    fit(); addEventListener("resize", fit);
    view.cleanup = () => removeEventListener("resize", fit);
    [".qstreak", ".qdaily", ".qstats", ".qpractice", ".qhow"].forEach((c, i) => entrance(view.querySelector(c), [0, 70, 140, 200, 260][i]));
    startFlames();
    view.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", (e) => {
      e.stopPropagation();
      const a = b.dataset.act;
      if (a === "share") return shareResult(sum.dailyNumber, sum.dailyResult.pattern, sum.streak);
      if (a.startsWith("words")) return go(`#/quiz/words?tab=${a.slice(5) || 0}`);
      if (a === "practice-play") {
        if (sum.practiceRound) return play(a);
        if (sum.practiceLeft === 0) return toast("That's today's practice. New rounds tomorrow!");
        if (practiceEmpty()) return toast("All caught up! More reviews come due tomorrow.");
      }
      play(a);
    }));
  }
  // ---- the Game tab, Design B "postcard" (user's pick, 12 Dec 2026) -----------------
  // The hour's colours like the other tabs; today's game is a postcard with the game's own
  // scene on top; the week is seven little suns (gold for each day played); Home's bar below.
  const SUNPLAY = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
  const SHAREIC = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M7 11H5v10h14V11h-2"/></svg>';
  const RETAKEIC = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4v5h5"/></svg>';
  const xpips = (count, pattern, answered) => `<div class="xpips">${Array.from({ length: count }, (_, i) => {
    const on = pattern != null ? pattern[i] === "1" : i < answered, miss = pattern != null && pattern[i] === "0";
    return `<i class="${on ? "on" : miss ? "miss" : ""}"></i>`; }).join("")}</div>`;
  const xbtn = (label, act, { main = false, icon = "" } = {}) =>
    `<button class="${main ? "xbtn" : "xbtn2"}" data-press="0.94" data-act="${act}">${icon}${esc(label)}</button>`;
  const xteaser = (sum) => sum.next ? `<div class="xtz"><div class="xtk">WORD ${sum.dailyAnswered + 1} OF ${sum.dailySize}</div><div class="xtc">“${esc(sum.next.clue)}”</div>${wide() ? `<div class="xtb" aria-hidden="true">${[...sum.next.text].map((c) => (/[a-z]/.test(c) ? "<i></i>" : "<s></s>")).join("")}</div>` : ""}</div>` : "";
  function postcardHub(view, sum) {
    const P = Sky.full(), lt = !P.dark, a = Sky.rgba, mixc = Sky.mixc;
    const surf = lt ? "#FFFFFF" : mixc(P.gs[1], "#FFFFFF", 0.08), ink = lt ? Sky.hour().ink : "#FFFFFF";
    const mut = lt ? mixc(ink, P.gs[1], 0.3) : mixc("#FFFFFF", P.gs[1], 0.26);
    const onAcc = Sky.con("#FFFFFF", P.acc) >= 3 ? "#FFFFFF" : "#2B1B54";   // a light accent (evening gold) takes dark letters
    const r = sum.dailyResult;
    let body;
    if (r) {
      body = `<div class="xscore"><b>${r.score}</b><span class="of"> / ${sum.dailySize}</span><span class="hl">${esc(headline(r.score, sum.dailySize))}</span></div>
        ${xpips(r.pattern.length, r.pattern, r.pattern.length)}
        <div class="xplay">${xbtn("Share", "share", { main: true, icon: SHAREIC })}${xbtn("Review answers", "review")}</div>
        <div class="xnext"><span>Next challenge in ${untilMidnight()}</span><button class="xlink" data-press="0.92" data-act="retake">${RETAKEIC}Retake</button></div>`;
    } else if (sum.dailyAnswered > 0) {
      body = `<div class="xbig">${sum.dailyAnswered} of ${sum.dailySize} done</div><div class="xsub">Your answers are saved. Pick up right where you left off.</div>
        ${xteaser(sum) || xpips(sum.dailySize, null, sum.dailyAnswered)}
        <div class="xplay">${xbtn("Resume", "play", { main: true, icon: SUNPLAY })}</div>`;
    } else {
      body = `<div class="xbig">Guess today's word</div><div class="xsub">Guess the word from its meaning, with a hint or two if needed.</div>
        ${xteaser(sum)}
        <div class="xplay">${xbtn("Play", "play", { main: true, icon: SUNPLAY })}<span>About 5 minutes</span></div>`;
    }
    const done = !!r;
    const week = sum.week.map((played, i) => {
      const day = sum.today - (6 - i), isToday = i === 6;
      return `<span class="xd${played ? " on" : ""}${isToday ? " td" : ""}${isToday && !played ? " wait" : ""}"><i></i><b>${isToday ? "Today" : esc(dayLabel(day, { weekday: "narrow" }))}</b></span>`;
    }).join("");
    const ssub = sum.streak === 0 && sum.bestStreak > 0 ? "Play today to start a new one" : sum.streak === 0 ? "Play today to start one" : done ? "See you tomorrow!" : "Play today to keep it going";
    const acc = sum.todayAnswered === 0 ? "–" : `${Math.round((sum.todayRight * 100) / sum.todayAnswered)}%`;
    const tile = (v, l, tab) => `<button class="xtile" data-press="0.92" data-act="words${tab}"><b>${v}</b><span>${l}</span></button>`;
    // Practice, in the same card as the streak and the stats
    const round = sum.practiceRound, total = PRACTICE_ROUNDS, used = Math.min(total, Math.max(0, total - sum.practiceLeft));
    const phead = round && round[0] === 0 ? "Your round is ready." : round ? `${round[0]} of ${round[1]} done`
      : sum.practiceLeft === 0 ? "That's today's practice done." : sum.due > 0 ? `${sum.due} ${sum.due === 1 ? "word is" : "words are"} due for review.`
      : "Five quick questions, at your own pace.";
    const psub = round && round[0] === 0 ? `${numberWord(round[1]).replace(/^./, (c) => c.toUpperCase())} questions are waiting, and nothing is lost if you leave halfway.`
      : round ? "Your round is saved. Pick up right where you left off."
      : sum.practiceLeft === 0 ? `New rounds open in ${untilMidnight()}.` : "Rounds of five. Words you miss come back here until you know them.";
    const practice = `<div class="xcard xprac" data-press="0.985" data-act="practice-play"><div class="xk">PRACTICE<span>${round ? `Round ${used} of ${total}` : sum.practiceLeft === 0 ? `All ${total} rounds done` : roundsLeft(sum.practiceLeft)}</span></div>
      <div class="xbig2">${phead}</div><div class="xsub">${esc(psub)}</div>
      ${round || sum.practiceLeft > 0 ? `${xpips(round ? round[1] : total, null, round ? round[0] : used)}
        <div class="xplay">${xbtn(round ? "Resume" : used === 0 ? "Start a round" : "Next round", "practice-play")}${round ? "" : "<span>About 2 minutes</span>"}</div>` : ""}
      ${sum.practiceAnswered > 0 ? `<div class="xnext"><span>Today: ${sum.practiceRight} of ${sum.practiceAnswered} right</span></div>
        <div class="xplay">${xbtn("Review answers", "practice-review")}${xbtn("Retake", "practice-retake", { icon: RETAKEIC })}</div>` : ""}</div>`;
    view.innerHTML = `<div class="xgh">
      <div class="xhead"><h1>Word Challenge</h1><span class="xdate">${esc(shortDate(sum.today))}</span></div>
      <div class="xpost" data-press="0.985" data-act="play"><div class="xsky" aria-hidden="true"></div><span class="xk2">DAILY CHALLENGE</span><div class="xbody">${body}</div></div>
      <div class="xcard xstreakc"><div class="xsr"><span class="xfl${sum.streak > 0 ? " lit" : ""}">${flame(sum.streak > 0, 24)}</span>
          <div class="xsm"><div><b>${sum.streak}</b> day streak</div><div class="xs2">${ssub}</div></div>
          ${sum.bestStreak > 0 ? `<div class="xbest"><b>${sum.bestStreak}</b><span>BEST</span></div>` : ""}</div>
        <div class="xweek">${week}</div></div>
      <div class="xcard xstats" data-press="0.985" data-act="words0"><div class="xk">TODAY'S WORDS</div>
        <div class="xrow">${tile(sum.todayAnswered, "Answered", 0)}${tile(acc, "Accuracy", 1)}${tile(sum.todayMastered, "Mastered", 3)}</div>
        <div class="xsee"><span>See your words</span>${ARROW}</div></div>
      ${practice}
      ${howItWorks()}
      <div class="xfoot"></div></div>${Painted.dock("bolt")}`;
    Sky.paint(view, 0, "pwg", { band: false });
    view.dataset.top = P.gs[0];
    for (const [n, v] of [["--xpg0", P.gs[0]], ["--xpg1", P.gs[1]], ["--xpg2", P.gs[2]], ["--xink", ink], ["--xmut", mut], ["--xsurf", surf], ["--xacc", P.acc], ["--xonacc", onAcc],
      ["--xacc35", a(P.acc, 0.35)], ["--xacc14", a(P.acc, lt ? 0.12 : 0.2)], ["--xtz", lt ? a(ink, 0.05) : "#ffffff10"], ["--xcardbg", lt ? "#ffffffb3" : "#ffffff12"],
      ["--xdot", lt ? a(ink, 0.07) : "#ffffff16"], ["--xline", lt ? a(ink, 0.08) : "#ffffff1a"], ["--xpill", lt ? a(ink, 0.07) : "#ffffff1c"], ["--xshadow", lt ? a(ink, 0.1) : "#0000"]]) view.style.setProperty(n, v);
    // the game's own scene on top of the postcard, its ground the card's own colour
    const sky = view.querySelector(".xsky");
    const draw = () => {
      // (a bigger screen: the long landscape, as wide and as tall as the card leaves room for, never a blown-up hill)
      if (wide()) { const w = sky.clientWidth, h = sky.clientHeight; if (w && h) sky.innerHTML = Wide.pano({ ...P, g: surf }, w, h, { base: 24, k: Math.max(1, Math.min(1.6, h / 215)), sunx: w < 560 ? 0.84 : 0.62, suny: 0.36, bx: w < 560 ? 0.6 : 0.36, by: 0.4, open: [0, 0, 190, 70] }); return; }
      const w = sky.clientWidth || 370, s = w / 384, Hh = 172;
      sky.innerHTML = `<svg viewBox="0 ${(252 - (Hh - 10) / s).toFixed(1)} 384 ${(Hh / s).toFixed(1)}" preserveAspectRatio="xMidYMin slice">${Sky.game({ ...P, g: surf }, { k: 0.72, sx: 175, sy: 196 })}</svg>`;
    };
    draw();
    let lastW = sky.clientWidth;
    const re = () => { if (sky.clientWidth !== lastW) { lastW = sky.clientWidth; draw(); } };
    addEventListener("resize", re);
    const ro = wide() && typeof ResizeObserver !== "undefined" ? new ResizeObserver(draw) : null;
    if (ro) ro.observe(sky);
    const prev = view.cleanup;
    view.cleanup = () => { removeEventListener("resize", re); if (ro) ro.disconnect(); if (prev) prev(); };
    [".xhead", ".xpost", ".xstreakc", ".xstats", ".xprac", ".qhow"].forEach((c, i) => entrance(view.querySelector(c), [0, 40, 110, 170, 230, 290][i]));
    startFlames();
    view.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", (e) => {
      e.stopPropagation();
      const act = b.dataset.act;
      if (act === "share") return shareResult(sum.dailyNumber, sum.dailyResult.pattern, sum.streak);
      if (act.startsWith("words")) return go(`#/quiz/words?tab=${act.slice(5) || 0}`);
      if (act === "practice-play") {
        if (sum.practiceRound) return play(act);
        if (sum.practiceLeft === 0) return toast("That's today's practice. New rounds tomorrow!");
        if (practiceEmpty()) return toast("All caught up! More reviews come due tomorrow.");
      }
      play(act);
    }));
  }
  function streakCard(sum) {
    const done = !!sum.dailyResult;
    const week = sum.week.map((played, i) => {
      const day = sum.today - (6 - i), isToday = i === 6;
      return `<div class="wday"><span class="wring ${isToday ? (played ? "today" : "today wait") : ""}"><span class="wdot ${played ? "on" : ""}">${played ? CHECK : ""}</span></span>
        <span class="wl ${isToday ? "t" : ""}">${isToday ? "Today" : esc(dayLabel(day, { weekday: "narrow" }))}</span></div>`;
    }).join("");
    return `<div class="qstreak"><div class="srow"><span class="sdisc ${sum.streak > 0 ? "lit" : ""}">${flame(sum.streak > 0, 34)}</span>
      <div class="smid"><div><b class="sn">${sum.streak}</b><span class="sdays">day streak</span></div>
        <div class="ssub">${sum.streak === 0 && sum.bestStreak > 0 ? "Play today to start a new one" : sum.streak === 0 ? "Play today to start one" : done ? "See you tomorrow!" : "Play today to keep it going"}</div></div>
      ${sum.bestStreak > 0 ? `<div class="sbest"><b>${sum.bestStreak}</b><span>BEST</span></div>` : ""}</div>
      <div class="week">${week}</div></div>`;
  }
  function dailyCard(sum) {
    const seed = challengeSeed(sum.today), mid = PALETTE[seed][1], r = sum.dailyResult;
    let body;
    if (r) {
      body = `<div class="dscore"><b>${r.score}</b><span class="of"> / ${sum.dailySize}</span><span class="hl">${headline(r.score, sum.dailySize)}</span></div>
        <div style="height:10px"></div>${dpips(r.pattern.length, r.pattern, r.pattern.length, mid)}<div style="height:16px"></div>
        <div class="prow">${cardPill("Share", mid, true, { icon: "ic_share", act: "share" })}${cardPill("Review answers", mid, false, { act: "review" })}</div>
        <div style="height:12px"></div><div class="hair"></div><div style="height:2px"></div>
        <div class="nrow"><span>Next challenge in ${untilMidnight()}</span><button class="tlink" data-press="0.92" data-act="retake">${ic("ic_retake", 16)}Retake</button></div>`;
    } else if (sum.dailyAnswered > 0) {
      body = `<div class="big">${sum.dailyAnswered} of ${sum.dailySize} done</div><div class="dsub">Your answers are saved. Pick up right where you left off.</div>
        <div style="height:18px"></div>${sum.next ? `<div class="dthin">${pips(sum.dailySize, null, sum.dailyAnswered, 8)}</div>${teaser(sum)}` : dpips(sum.dailySize, null, sum.dailyAnswered, mid)}<div style="height:20px"></div>
        <div class="prow">${cardPill("Resume", mid, true, { play: true, act: "play" })}</div>`;
    } else {
      body = `<div class="big">Guess today's word</div><div class="dsub">Guess the word from its meaning, with a hint or two if needed.</div>
        <div style="height:18px"></div>${sum.next ? `<div class="dthin">${pips(sum.dailySize, null, 0, 8)}</div>${teaser(sum)}` : dpips(sum.dailySize, null, 0, mid)}<div style="height:20px"></div>
        <div class="prow">${cardPill("Play", mid, true, { play: true, act: "play" })}<span class="aside">About 5 minutes</span></div>`;
    }
    return `<div class="qdaily qgcard sheen" data-press="0.98" data-act="play" style="background:${gradient(seed)}">
      <div class="ghead"><span class="gk">DAILY CHALLENGE</span><span class="gd">${esc(shortDate(sum.today))}</span></div><div class="dbody"><div style="height:18px"></div>${body}</div></div>`;
  }
  // Palette.practice(day): a new hue daily, never the challenge's family nor the Word of the Day's.
  function practiceSeed(day) {
    const avoid = new Set([family(day), family(challengeSeed(day))]);
    let choices = [...Array(10).keys()].filter((i) => !avoid.has(family(i)));
    if (!choices.length) choices = [...Array(10).keys()];
    return choices[kotlinRandom(BigInt(day) * 6151n + 29n).nextInt(choices.length)];
  }
  function practiceCard(sum) {
    const seed = practiceSeed(sum.today), mid = PALETTE[seed][1];
    const round = sum.practiceRound, total = PRACTICE_ROUNDS;
    const used = Math.min(total, Math.max(0, total - sum.practiceLeft));
    const head = round && round[0] === 0 ? "Your round<br>is ready." : round ? `${round[0]} of ${round[1]} done`
      : sum.practiceLeft === 0 ? "That's today's<br>practice done." : sum.due > 0 ? `${sum.due} ${sum.due === 1 ? "word is" : "words are"}<br>due for review.`
      : "Five quick questions,<br>at your own pace.";
    const sub = round && round[0] === 0 ? `${numberWord(round[1]).replace(/^./, (c) => c.toUpperCase())} questions are waiting, and nothing is lost if you leave halfway.`
      : round ? "Your round is saved. Pick up right where you left off."
      : sum.practiceLeft === 0 ? `New rounds open in ${untilMidnight()}.` : "Rounds of five. Words you miss come back here until you know them.";
    return `<div class="qpractice qgcard sheen" data-press="0.98" data-act="practice-play" style="background:${gradient(seed)}">
      <div class="ghead">${ic("ic_practice", 18)}<span class="gk" style="margin-left:8px">PRACTICE</span>
        <span class="gd">${round ? `Round ${used} of ${total}` : sum.practiceLeft === 0 ? `All ${total} rounds done` : roundsLeft(sum.practiceLeft)}</span></div>
      <div style="height:18px"></div><div class="big2">${head}</div><div class="dsub">${esc(sub)}</div>
      ${round || sum.practiceLeft > 0 ? `<div style="height:18px"></div>${pips(round ? round[1] : total, null, round ? round[0] : used, 8)}<div style="height:20px"></div>
        <div class="prow">${cardPill(round ? "Resume" : used === 0 ? "Start a round" : "Next round", mid, true, { play: true, act: "practice-play" })}
        ${round ? "" : `<span class="aside">About 2 minutes</span>`}</div>` : ""}
      ${sum.practiceAnswered > 0 ? `<div style="height:18px"></div><div class="hair"></div><div style="height:12px"></div>
        <div class="ptoday">Today: ${sum.practiceRight} of ${sum.practiceAnswered} right</div><div style="height:12px"></div>
        <div class="prow">${cardPill("Review answers", mid, false, { act: "practice-review" })}${cardPill("Retake", mid, false, { icon: "ic_retake", act: "practice-retake" })}</div>` : ""}</div>`;
  }
  function statsRow(sum) {
    const acc = sum.todayAnswered === 0 ? "–" : `${Math.round((sum.todayRight * 100) / sum.todayAnswered)}%`;
    const tile = (v, l, tab) => `<button class="stile" data-press="0.92" data-act="words${tab}"><b>${v}</b><span>${l}</span></button>`;
    return `<div class="qstats" data-press="0.985" data-act="words0"><div class="tk">TODAY'S WORDS</div>
      <div class="trow">${tile(sum.todayAnswered, "Answered", 0)}<i></i>${tile(acc, "Accuracy", 1)}<i></i>${tile(sum.todayMastered, "Mastered", 3)}</div>
      <div class="hair2"></div><div class="see"><span>See your words</span>${ARROW}</div></div>`;
  }
  function howItWorks() {
    const steps = ["Read a meaning and type the word. Use a hint if you're stuck, but each one costs a point.",
      "See why each choice is right or wrong, then open any word to learn more.",
      "Questions you miss come back in Practice a few days later, until you've mastered them."];
    return `<div class="qhow"><div class="hk">HOW IT WORKS</div>${steps.map((s, i) => `<div class="hstep"><span class="hn">${i + 1}</span><span class="ht">${esc(s)}</span></div>`).join("")}</div>`;
  }

  // ---- the play screen (QuizPlayScreen) -----------------------------------------
  let playView = null;
  // The game follows the hour (owner, 16 Dec 2026: "the top image represents the time of the day theme, but the
  // bottom section is of the same blue color always?"), the same rule as Review: by day (the hour's colours are
  // light, !P.dark) the hour's own light ground under the sky, white cards and tiles, dark ink, a light keyboard;
  // at dusk and night the deep ground as before. Sets the page's colours; returns the ground under the sky.
  function gameHour(view) {
    if (!view || typeof Sky === "undefined") return null;
    const P = Sky.full(), day = !P.dark, deep = Sky.deep(P), g = day ? P.g : deep, a = Sky.rgba;
    view.classList.toggle("pwq-day", day);
    view.classList.toggle("pwq-light", P.hInk !== "#FFFFFF");   // the heading over the sky: dark ink on a light sky
    const V = { "--qg": g, "--qfg": P.hInk, "--qdeep": deep };
    if (wide()) { V["--qg1"] = P.gs[1]; V["--qg2"] = P.gs[2]; }   // (a big page's ground softens downward, as the other pages' does)
    if (day) {
      // the hour's accent for small words on white, taken toward the ink until it reads (4.5:1)
      let acc = P.acc; for (let i = 1; i <= 10 && Sky.con(acc, "#FFFFFF") < 4.5; i++) acc = Sky.mixc(P.acc, P.fg, i / 10);
      const kb = Sky.mixc(P.g, P.fg, 0.1), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(",");
      Object.assign(V, { "--qcard": "#FFFFFF", "--qkb": kb, "--qkey": "#FFFFFF", "--qkeysoft": Sky.mixc(kb, P.fg, 0.12), "--qkeyact": Sky.mixc(kb, P.fg, 0.2),
        "--qink": P.fg, "--qink-rgb": rgb(P.fg), "--qmu": Sky.mixc(P.fg, P.g, 0.3), "--qacc": acc, "--qacc-rgb": rgb(acc), "--qsh": a(P.fg, 0.12), "--qline": a(P.fg, 0.16), "--qchip": a(P.fg, 0.07),
        // the letter tiles (quiz.js tileAt): white with a soft edge; the next one ringed in a deeper mint
        "--qtf": "#FFFFFF", "--qti": P.fg, "--qtr": "#1E8F75", "--qtfr": `inset 0 0 0 1.5px ${a(P.fg, 0.16)}, 0 3px 8px ${a(P.fg, 0.12)}`,
        "--qte": "rgba(255,255,255,.7)", "--qter": `inset 0 0 0 1.5px ${a(P.fg, 0.14)}`, "--qtar": "inset 0 0 0 2px #1FA387, 0 0 12px #7BE0C3cc",
        "--qseg": a(P.hInk, 0.26), "--qsegon": P.hInk });
    } else {
      for (const k of ["--qmk", "--qink", "--qink-rgb", "--qmu", "--qacc", "--qacc-rgb", "--qsh", "--qline", "--qchip", "--qkeysoft", "--qkeyact", "--qtf", "--qti", "--qtr", "--qtfr", "--qte", "--qter", "--qtar", "--qseg", "--qsegon"]) view.style.removeProperty(k);
      const card = Sky.mixc(g, "#FFFFFF", 0.08);
      let mk = "#9AA2F0"; for (let i = 1; i <= 10 && Sky.con(mk, card) < 4.5; i++) mk = Sky.mixc("#9AA2F0", "#FFFFFF", i / 10);   // THE MEANING, readable on the card at sunset too
      Object.assign(V, { "--qcard": card, "--qkb": Sky.mixc(g, "#000000", 0.28), "--qkey": Sky.mixc(g, "#FFFFFF", 0.15), "--qmk": mk });
    }
    for (const k in V) view.style.setProperty(k, V[k]);
    return g;
  }
  async function playPage(view, { returning } = {}) {
    await loadBank();
    const s = session();
    if (!s) { location.replace("#/quiz"); return; }
    playView = view;
    view.classList.add("qview");
    const PWQ = typeof Sky !== "undefined";   // painted world: the game under the sky of the hour
    if (PWQ) { view.classList.add("pwq"); document.documentElement.classList.add("pw-q"); view.dataset.top = Sky.full().sky[0]; gameHour(view); }   // the sky runs up behind the clock (and tints Safari's bar)
    view.innerHTML = `<div class="qplay">${PWQ ? '<div class="qsky" aria-hidden="true"></div>' : ""}</div>`;
    const root = view.querySelector(".qplay");
    // Fill exactly the visible area (it shrinks while the iPhone keyboard is up).
    const vv = window.visualViewport;
    const fit = () => { if (vv) { root.style.top = `${vv.offsetTop}px`; root.style.height = `${vv.height}px`; } };
    fit();
    vv && vv.addEventListener("resize", fit); vv && vv.addEventListener("scroll", fit);
    view.cleanup = () => { closeResSheet(true); document.documentElement.classList.remove("pw-q"); vv && vv.removeEventListener("resize", fit); vv && vv.removeEventListener("scroll", fit); kb && kb.blur(); detachInput(); if (session()) session().scroll = root.querySelector(".qpage")?.scrollTop || 0; };
    if (s.finished) { root.appendChild(results(s)); if (wide()) wideSky(Math.round(root.clientHeight * 0.36), true); }
    else root.appendChild(roundView(s, returning));
    startFlames();
  }
  // A bigger screen: the hour's long landscape across the page, h px down to where its front hill ends (drawn again
  // by itself when the page's width changes, wide.js draw). bare: behind the results' cards, where a balloon would
  // only look out from under them. (The seeds are landscapes whose clouds stay off the heading and the points.)
  function wideSky(h, bare) {
    const sky = playView && playView.querySelector(".qsky");
    if (!sky) return;
    const P = Sky.full(), g = gameHour(playView), key = `${P.sky[0]}|${g}|${h}|${!!bare}`;
    playView.style.setProperty("--qy", h + "px"); playView.style.setProperty("--qsky", P.sky[0]);
    if (sky.dataset.k === key) return;
    sky.dataset.k = key; sky.style.background = P.sky[0];
    Wide.draw(sky, { ...P, g }, h, { base: 24, k: Math.max(1, Math.min(1.7, h / 215)), sunx: bare ? 0.94 : 0.8, suny: bare ? 0.36 : 0.44, bx: Wide.desk ? 0.66 : 0.52, by: 0.44, balloon: !bare, seed: Wide.desk ? 767 : 22 });
  }
  // Round → results (and "Next round" → its first question): a 380 ms crossfade.
  function crossfade(build) {
    const root = playView && playView.querySelector(".qplay");
    if (!root) return;
    // the page on show, not the painted sky behind it (the sky was the first child, so it was the sky that
    // faded away and the last question stayed on screen under the results; 13 Dec 2026)
    const old = [...root.children].filter((c) => !c.classList.contains("qsky")).pop(), next = build();
    next.style.opacity = "0";
    root.appendChild(next);
    if (old) { old.style.position = "absolute"; old.style.inset = "0"; old.style.pointerEvents = "none";
      old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: "cubic-bezier(.4,0,.2,1)" }).finished.then(() => old.remove()); setTimeout(() => old.isConnected && old.remove(), 600); }
    next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: "cubic-bezier(.4,0,.2,1)" }).finished.then(() => { next.style.opacity = ""; });
    setTimeout(() => { next.style.opacity = ""; }, 600);
    // The sky fades with the question (the results sit on the plain ground, as before) and comes back
    // with the next round's first question.
    // (a bigger screen keeps the landscape behind the results' cards)
    const sky = root.querySelector(":scope > .qsky"), to = next.classList.contains("qres") && !wide() ? 0 : 1;
    if (sky && String(to) !== (sky.style.opacity || "1")) {
      sky.animate([{ opacity: 1 - to }, { opacity: to }], { duration: 380, easing: "cubic-bezier(.4,0,.2,1)" });
      sky.style.opacity = String(to);
    }
    if (wide() && sky && next.classList.contains("qres")) {   // the round's landscape melts into the results' own
      const was = sky.cloneNode(true); sky.after(was);
      wideSky(parseInt(playView.style.getPropertyValue("--qy"), 10) || Math.round(root.clientHeight * 0.36), true);
      was.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }); setTimeout(() => was.remove(), 390);
    }
    startFlames();
  }
  function leave() {
    const s = session();
    if (s && !s.finished && !s.review && s.picks.length) {
      const keeps = s.mode === MODE_DAILY || s.mode === MODE_PRACTICE;
      kb && kb.blur();
      Lists.prompt({ icon: null, mark: true, title: "Leave this round?",
        message: keeps ? "Your answers so far are saved.\nPick up where you left off anytime." : s.mode === MODE_SET ? "This round isn't saved.\nPlay these words again anytime." : "This replay isn't saved.\nNext time starts from the first question.",
        stay: "Keep playing", goLabel: "Leave", onGo: () => exit() });
      return;
    }
    exit();
  }
  function exit() {
    const s = session();
    if (s) { s.celebrateStreak = false; s.justFinished = false; }
    kb && kb.blur();
    if (history.state && history.state.i > 1) history.back(); else location.replace("#/quiz");
  }
  const modeLabel = (s) => ({ daily: s.review ? "DAILY CHALLENGE  ·  REVIEW" : "DAILY CHALLENGE", retake: "DAILY CHALLENGE  ·  RETAKE",
    practice: "PRACTICE", preview: "TODAY'S PRACTICE  ·  REVIEW", pretake: "PRACTICE  ·  RETAKE", set: setName.toUpperCase() || "PLAY THESE" }[s.mode]);

  // The line over the heading: the hour's game, or the round's name.
  const gameLabel = (s, PW) => PW && s.mode === "daily" && !s.review ? ((h) => h >= 5 && h < 12 ? "THIS MORNING'S GAME" : h >= 12 && h < 17 ? "TODAY'S GAME" : h >= 17 && h < 20 ? "THIS EVENING'S GAME" : "TONIGHT'S GAME")(Sky.hour().h) : modeLabel(s);
  function roundView(s, returning) {
    const el = document.createElement("div");
    el.className = "qround";
    const PW = !!(playView && playView.classList.contains("pwq"));
    el.innerHTML = PW ? `<div class="qtop"><button class="icon-btn" aria-label="Close" data-close>${CLOSE}</button>
      <div class="qmid"><span class="qcount"></span><div class="segs">${s.questions.map(() => "<i></i>").join("")}</div></div><span class="qpts"><svg viewBox="0 0 24 24" width="16" height="16"><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z" fill="currentColor"/></svg><b></b></span></div>`
      : `<div class="qtop"><button class="icon-btn" aria-label="Close" data-close>${CLOSE}</button>
      <div class="segs">${s.questions.map(() => "<i></i>").join("")}</div><span class="qcount"></span></div>`;
    el.innerHTML += `<div class="qstage"></div>
      <div class="qnext"><div class="qnrow"></div></div>`;
    el.querySelector("[data-close]").onclick = leave;
    // A laptop has width to spare and little height: the heading moves up beside the close button (wide-play.css).
    if (PW && wide() && Wide.desk) {
      const x = el.querySelector("[data-close]"), l = document.createElement("div");
      l.className = "qwl"; x.before(l); l.append(x);
      l.insertAdjacentHTML("beforeend", `<div class="qwh"><div class="qk">${gameLabel(s, PW)}</div><div class="qtitle">Guess the secret word</div></div>`);
    }
    const stage = el.querySelector(".qstage"), nextBar = el.querySelector(".qnext");
    const segs = [...el.querySelectorAll(".segs i")];
    const paintTop = () => {
      if (PW) {   // "Word 1 of 10", a dot for each word (the current one long), the points so far
        segs.forEach((g, i) => { const r = isRight(s, i); g.style.width = i === s.index ? "18px" : "7px"; g.style.background = i === s.index ? "var(--qsegon, var(--qlit2, #7BE0C3))" : r === true ? RIGHT : r === false ? WRONG : "var(--qseg, #ffffff40)"; });
        el.querySelector(".qcount").textContent = `Word ${s.index + 1} of ${s.questions.length}`;
        el.querySelector(".qpts b").textContent = pointsOf(s);
        return;
      }
      segs.forEach((g, i) => { const r = isRight(s, i); g.style.background = r === true ? RIGHT : r === false ? WRONG : i === s.index ? "rgba(var(--accent-rgb),.55)" : "rgba(var(--ink-rgb),.10)"; });
      el.querySelector(".qcount").textContent = `${s.index + 1}/${s.questions.length}`;
    };
    const LIT = { M: ["#FFDDB0", "#FCB4A8", "#3A2350"], D: ["#D2EEFB", "#8FCBF4", "#18304F"], S: ["#FFD683", "#FF975A", "#3B1640"], N: ["#E9EBFF", "#B4BCF4", "#171B56"] };
    // The painted ground sits just above the meaning card, wherever the screen puts it.
    const placeSky = () => {
      const sky = playView && playView.querySelector(".qsky"), card = page && page.querySelector(".scard2");
      if (!sky || !card) return;
      if (wide()) {   // the long landscape, the card standing on its front hill; the button's light as below
        const root = sky.parentElement, lit = LIT[Sky.now()];
        for (const [n, v] of [["--qlit1", lit[0]], ["--qlit2", lit[1]], ["--qlitink", lit[2]], ["--qlitglow", Sky.rgba(lit[1], 0.38)]]) playView.style.setProperty(n, v);
        wideSky(Math.round(card.getBoundingClientRect().top - root.getBoundingClientRect().top + (page.scrollTop || 0) + 34));
        return;
      }
      const root = sky.parentElement, y = Math.round(card.getBoundingClientRect().top - root.getBoundingClientRect().top + (page.scrollTop || 0) - 24);
      // the sky of the hour; the game on a deep ground of the hour's own colour, so the white
      // letter tiles and the keyboard always read clearly (12 Dec 2026)
      const P = Sky.full(), g = gameHour(playView);
      // "Today's game / Guess the secret word" stays in the open sky above the mountains (user,
      // 12 Dec 2026): the peaks are kept 20 px under the heading (lower on a short screen), and the
      // sun (or moon) sets low between the two mountains, clear of the words.
      const title = page.querySelector(".qtitle"), s = root.clientWidth / 384;
      const tb = title ? title.getBoundingClientRect().bottom - root.getBoundingClientRect().top + (page.scrollTop || 0) : 0;
      const k = Math.max(0.4, Math.min(1, ((y - tb - 20) / s - 2) / 110));
      const key = `${P.sky[0]}|${g}|${y}|${root.clientWidth}|${k.toFixed(3)}|${Math.round(tb)}`;
      // the Next button and the current word's dot are lit by the hour (user's pick, 12 Dec 2026): sunrise
      // peach in the morning, clear sky blue at midday, sunset gold in the evening, soft moonlight at night
      const lit = LIT[Sky.now()] || ["#9CEBD3", "#7BE0C3", g];
      for (const [n, v] of [["--qlit1", lit[0]], ["--qlit2", lit[1]], ["--qlitink", lit[2]], ["--qlitglow", Sky.rgba(lit[1], 0.38)]]) playView.style.setProperty(n, v);
      sky.style.background = P.sky[0];   // a tall phone shows more sky above the scene
      // (and never behind the heading: on a short screen it sets lower still, its outer ring 4 px under the words)
      const sy = Math.max(250 - 54 * k, 252 + (tb - y) / s + 56);
      if (sky.dataset.k !== key) { sky.dataset.k = key; Sky.fillAt(sky, { ...P, g }, y, root.clientWidth, (p) => Sky.game(p, { k, sx: 175, sy }), 252); }
    };
    // The bar under an answered question: rises in on spring(0.8, 380), drops away in 200 ms.
    let barShown = false;
    const barY = new Spring(1, { damping: 0.8, stiffness: 380, onUpdate: (v) => { nextBar.style.transform = `translate3d(0, ${(v * 100).toFixed(2)}%, 0)`; } });
    const barA = new Spring(0, { damping: 1, stiffness: 400, onUpdate: (v) => { nextBar.style.opacity = Math.min(1, Math.max(0, v)); } });
    function setBar(show, instant) {
      if (show) {
        const last = s.index >= s.questions.length - 1;
        el.querySelector(".qnrow").innerHTML = `${s.review && s.index > 0 ? `<button class="bbtn quiet plain" data-press="0.96" data-prev>Previous</button>` : ""}
          <button class="bbtn quiet" data-press="0.96" data-next>${last ? "See results" : "Next question"}${ARROW}</button>`;
        el.querySelector("[data-next]").onclick = () => next();
        const pv = el.querySelector("[data-prev]");
        if (pv) pv.onclick = () => previous();
      }
      if (show === barShown && !instant) return;
      barShown = show;
      nextBar.style.pointerEvents = show ? "auto" : "none";   // the stylesheet keeps it "none" while hidden
      if (instant) { barY.snap(show ? 0 : 1); barA.snap(show ? 1 : 0); return; }
      if (show) { barY.to(0); barA.to(1); }
      else {
        barY.halt(); barA.halt();
        const y0 = barY.value, a0 = barA.value;
        tween({ duration: 200, easing: ease.fastOutSlowIn, update: (e) => barY.snap(y0 + (1 - y0) * e) });
        tween({ duration: 160, easing: ease.fastOutSlowIn, update: (e) => barA.snap(a0 * (1 - e)) });
      }
    }
    let page = null;
    function show(dir, instant) {
      const fresh = questionPage(s, s.index, { onAnswered: () => { paintTop(); setBar(true); } });
      stage.appendChild(fresh);
      const w = stage.clientWidth || innerWidth;
      if (page && dir) {
        const old = page;
        old.style.pointerEvents = "none";
        old.animate([{ transform: "translate3d(0,0,0)" }, { transform: `translate3d(${(-dir * w) / 4}px,0,0)` }], { duration: 320, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
        old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }).finished.then(() => old.remove());
        setTimeout(() => old.isConnected && old.remove(), 500);
        fresh.animate([{ transform: `translate3d(${(dir * w) / 3}px,0,0)` }, { transform: "translate3d(0,0,0)" }], { duration: 420, easing: "cubic-bezier(.4,0,.2,1)" });
        fresh.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "cubic-bezier(.4,0,.2,1)" });
      } else if (page) page.remove();
      page = fresh;
      paintTop();
      if (PW) {
        fresh.addEventListener("qfit", () => { if (fresh === page) placeSky(); });
        requestAnimationFrame(() => { if (fresh._fit) fresh._fit(); placeSky(); });
      }
      setBar(answeredNow(s), instant);
    }
    function next() {
      if (!answeredNow(s)) return;
      closeResSheet(true);
      if (s.index < s.questions.length - 1) {
        s.index++;
        if (!answeredNow(s)) raiseKeyboard();          // in the tap, so the iPhone keyboard opens
        show(1);
      } else {
        s.finished = true;
        s.justFinished = !s.review;
        kb && kb.blur();
        crossfade(() => results(s));
      }
    }
    function previous() { if (s.index > 0) { closeResSheet(true); s.index--; show(-1); } }
    if (PW && wide()) {
      // With a keyboard: Enter (or the right arrow) goes on once the word is answered, the left arrow goes back while
      // looking through the answers. (The Enter that checks the word is taken by the letters: recallInput.)
      const key = (e) => {
        if (!el.isConnected) return removeEventListener("keydown", key);
        if (session() !== s || s.finished || !answeredNow(s)) return;
        if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector(".pover, .sheetover, .xpk")) return;
        if (e.target && e.target.closest && e.target.closest("a, button, input, textarea")) return;
        if (e.key === "Enter" || e.key === "ArrowRight") { e.preventDefault(); next(); }
        else if (e.key === "ArrowLeft" && s.review) { e.preventDefault(); previous(); }
      };
      addEventListener("keydown", key);
      // The window made taller, shorter, wider: the letters, the card and the landscape find their places again.
      if (typeof ResizeObserver !== "undefined") {
        let sz = "";
        new ResizeObserver(() => {
          const k = `${el.clientWidth}x${el.clientHeight}`;
          if (!page || !el.isConnected || k === sz) return;
          const first = !sz; sz = k; if (first) return;
          if (page._paint) page._paint();
          if (!page.classList.contains("typing")) { const sc = page.querySelector(".scard2"); if (sc) sc.style.marginTop = ""; if (page._stayF) page._stayF(); }
          placeSky();
        }).observe(el);
      }
    }
    show(0, true);
    if (returning && page) requestAnimationFrame(() => { page.scrollTop = s.scroll || 0; });
    else if (!answeredNow(s)) setTimeout(() => { if (session() === s && !answeredNow(s) && document.activeElement !== kb) raiseKeyboard(); }, 450);
    return el;
  }

  // Key clicks like the iPhone keyboard's (user, 12 Dec 2026; remade the same evening: the first try was a
  // pitched "tock"). An iPhone key is a tiny crisp tick with no musical note: a burst of filtered noise a few
  // thousandths of a second long, with a faint knock under it. Delete is a little deeper and duller, Check
  // (like the phone's return key) fuller still. Made here in code; the silent switch quiets them, as it
  // does the real keyboard's.
  const Click = (() => {
    let c = null, bufs = null, idle = 0;
    // bands: [centre Hz, Q, decay s, level]; knock: [Hz, decay s, level]
    const make = (ctx, bands, knock, gain) => {
      const sr = ctx.sampleRate, n = Math.round(sr * 0.04), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
      let seed = 11;
      const noise = new Float32Array(n);
      for (let i = 0; i < n; i++) { seed = (seed * 16807) % 2147483647; noise[i] = (seed / 2147483647) * 2 - 1; }
      for (const [f, Q, decay, lvl] of bands) {
        const w0 = 2 * Math.PI * f / sr, al = Math.sin(w0) / (2 * Q), a0 = 1 + al, b0 = al / a0, b2 = -al / a0, a1 = -2 * Math.cos(w0) / a0, a2 = (1 - al) / a0;
        let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
        for (let i = 0; i < n; i++) {
          const x = noise[i], y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
          x2 = x1; x1 = x; y2 = y1; y1 = y;
          const t = i / sr;
          d[i] += lvl * y * Math.exp(-t / decay) * Math.min(1, i / (sr * 0.00015));
        }
      }
      const [kf, kd, kl] = knock;
      for (let i = 0; i < n; i++) { const t = i / sr; d[i] += kl * Math.sin(2 * Math.PI * kf * t) * Math.exp(-t / kd) * Math.min(1, i / (sr * 0.0004)); }
      let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]));
      for (let i = 0; i < n; i++) d[i] *= gain / (peak || 1);
      return b;
    };
    function play(kind) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { if (navigator.audioSession && !(typeof Word !== "undefined" && Word.speech.speaking)) navigator.audioSession.type = "ambient"; } catch (_) {}
      if (!c || c.state === "closed") { c = new AC(); if (bufs && bufs.key.sampleRate !== c.sampleRate) bufs = null; }   // (the sounds themselves are kept: made anew they held up the first key after every pause)
      if (c.state !== "running") c.resume().catch(() => {});
      if (!bufs) bufs = {
        key: make(c, [[4300, 0.9, 0.0016, 1], [1900, 1.2, 0.0026, 0.55]], [300, 0.003, 0.12], 0.30),
        del: make(c, [[3000, 0.9, 0.0021, 1], [1250, 1.2, 0.0034, 0.6]], [220, 0.0035, 0.16], 0.30),
        go: make(c, [[2200, 0.8, 0.0028, 1], [900, 1.1, 0.0045, 0.65]], [160, 0.0045, 0.2], 0.32),
      };
      const src = c.createBufferSource(); src.buffer = bufs[kind] || bufs.key;
      src.playbackRate.value = kind === "key" ? 0.97 + Math.random() * 0.06 : 1;   // never quite the same twice
      src.connect(c.destination); src.start();
      clearTimeout(idle);
      idle = setTimeout(() => { const x = c; c = null; x && x.close().catch(() => {}); }, 4000);
    }
    return { play };
  })();

  // One question: the meaning, the letter tiles, the hints, then the result card.
  function questionPage(s, idx, { onAnswered }) {
    const q = s.questions[idx];
    const pg = document.createElement("div");
    pg.className = "qpage";
    const pickNow = () => s.picks[idx];
    const PW = !!(playView && playView.classList.contains("pwq"));
    const when = gameLabel(s, PW);
    pg.innerHTML = (PW ? `<div class="qin"><div class="qk">${when}</div><div class="qtitle">Guess the secret word</div>
      <div class="scard2"><div class="qmk">THE MEANING</div>`
      : `<div class="qin"><div style="height:10px"></div><div class="qk">${modeLabel(s)}</div><div style="height:4px"></div>
      <div class="qhint">Type the word that has this meaning.</div><div style="height:14px"></div>
      <div class="scard2">`) + `<div class="clue">“${esc(q.clue)}”</div><div class="capwrap"><span class="capsule">${esc(q.text)}</span></div></div>
      <div style="height:18px"></div><div class="rin"></div><div class="why"></div><div style="height:87px"></div></div>`;
    const capwrap = pg.querySelector(".capwrap"), why = pg.querySelector(".why");
    const answered = () => pickNow() != null;
    if (answered()) {
      capwrap.classList.add("on"); const c0 = ladderResult(q, pickNow()); why.appendChild(c0);
      if (PW) requestAnimationFrame(() => requestAnimationFrame(() => stayFit(pg, c0)));
    }
    recallInput(s, idx, q, pg.querySelector(".rin"), (option) => {
      answer(option);
      if (navigator.vibrate) navigator.vibrate(isCorrect(option) ? 12 : [18, 70, 18]);
      kb && kb.blur();
      // The right word settles under the meaning: expand 320 + fade (100 ms in) + scale from 0.85 on spring(0.55, 420).
      capwrap.classList.add("on");
      const cap = capwrap.firstElementChild, h = capwrap.scrollHeight;
      capwrap.animate([{ height: "0px" }, { height: `${h}px` }], { duration: 320, easing: "cubic-bezier(.4,0,.2,1)" });
      cap.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay: 100, easing: "cubic-bezier(.4,0,.2,1)", fill: "backwards" });
      const sc = new Spring(0.85, { damping: 0.55, stiffness: 420, onUpdate: (v) => { cap.style.transform = `scale(${v.toFixed(4)})`; } });
      sc.to(1).then(() => { cap.style.transform = ""; });
      // The result card is laid out at once but stays hidden while the tiles show
      // the answer; after 600 ms it fades in (500) as the page glides to it (700).
      const card = ladderResult(q, option);
      card.style.opacity = "0";
      why.appendChild(card);
      onAnswered();
      setTimeout(() => {
        // The word stays put (user's pick, 12 Dec 2026): the sky, the meaning and the letters keep
        // their places, and the answer card fills the room down to the bar.
        const still = PW && stayFit(pg, card);
        card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }).finished.then(() => { card.style.opacity = ""; });
        if (still) return;
        const max = pg.scrollHeight - pg.clientHeight;
        const target = Math.min(max, Math.max(0, why.offsetTop - 8));
        const from = pg.scrollTop;
        if (target > from) tween({ duration: 700, easing: ease.fastOutSlowIn, update: (e) => { pg.scrollTop = from + (target - from) * e; } });
      }, 600);
    });
    return pg;
  }

  // The clue ladder's answer (RecallInput): one tile per letter, typed straight into.
  function tileRows(word, perRow) {
    const n = word.length;
    if (n <= perRow) return [[0, n]];
    const rowCount = Math.ceil(n / perRow), out = [];
    let start = 0;
    for (let r = rowCount; r >= 2; r--) {
      const left = n - start;
      let cut = start + Math.ceil(left / r);
      const hy = word.lastIndexOf("-", cut);
      if (hy >= start && hy + 1 - start <= perRow && cut - hy <= 3) cut = hy + 1;
      cut = Math.min(cut, start + perRow);
      out.push([start, cut]); start = cut;
    }
    out.push([start, n]);
    return out;
  }
  // Long words (13 letters or more; "Long words - A", the user's pick, 13 Dec 2026): the tiles break
  // onto a second or third line only between the word's parts ("flocci nauci nihili pili fication",
  // from data/parts.json), never at a random letter, and every tile stays big (up to 30 px, at least
  // 26 px where the screen allows). A small mark at the end of a line shows the word carries on.
  // Used by the game and by Review.
  const LONG_WORD = 13, PART_GAP = 2.5, PARTS_GAP = 11, LINE_MARK = 15;
  let partsMap = new Map();
  function partsOf(word) {
    const w = String(word).toLowerCase();
    return partsMap.get(w) || splitWord(w);
  }
  // A long word with no entry: split at the syllable break nearest the middle (a vowel, then one
  // consonant or two that are not a pair like "ch"), never leaving a piece under 3 letters, and again
  // until every piece fits on one line (11 letters).
  function splitWord(w) {
    if (w.length <= 11) return [w];
    const isV = (c) => "aeiouy".includes(c), pair = ["ch", "sh", "th", "ph", "wh", "gh", "ck", "qu", "ng"];
    const mid = w.length / 2;
    let best = -1;
    for (let p = 3; p <= w.length - 3; p++) {
      const a = w[p - 1], b = w[p], c = w[p + 1] || "", z = w[p - 2] || "";
      const ok = (isV(a) && !isV(b) && isV(c)) || (!isV(a) && !isV(b) && !pair.includes(a + b) && isV(z) && isV(c));
      if (ok && (best < 0 || Math.abs(p - mid) < Math.abs(best - mid))) best = p;
    }
    if (best < 0) best = Math.round(mid);
    return [...splitWord(w.slice(0, best)), ...splitWord(w.slice(best))];
  }
  // Puts the parts on lines for tiles of size t; null when a line would not fit in W.
  function packLines(ps, W, t) {
    const wOf = (p) => p.length * t + (p.length - 1) * PART_GAP;
    const lines = [];
    let cur = [], cw = 0;
    for (const p of ps) {
      const w = wOf(p), add = cur.length ? PARTS_GAP + w : w;
      if (cur.length && cw + add > W - LINE_MARK) { lines.push(cur); cur = [p]; cw = w; }
      else { cur.push(p); cw += add; }
    }
    lines.push(cur);
    const fits = lines.every((l, k) => l.reduce((a, p) => a + wOf(p), 0) + PARTS_GAP * (l.length - 1) + (k < lines.length - 1 ? LINE_MARK : 0) <= W);
    return fits ? lines : null;
  }
  // The fewest lines that keep tiles 26 px or bigger (or, on a very narrow screen, the biggest tiles
  // any number of lines allows): { t, lines: [[[from, to], ...], ...] } as letter positions per part.
  function tileLines(word, W, cap = 30) {
    const ps = partsOf(word), best = {};
    for (let t = Math.max(32, cap); t >= 16; t -= 0.25) {   // (cap: 30, or bigger on a big screen)
      const L = packLines(ps, W, t);
      if (L && !(L.length in best)) best[L.length] = t;
    }
    const counts = Object.keys(best).map(Number).sort((a, b) => a - b);
    if (!counts.length) return null;
    const count = counts.find((c) => best[c] >= 26) || counts[counts.length - 1];
    const t = Math.min(best[count], cap), lines = packLines(ps, W, t) || packLines(ps, W, best[count]);
    let i = 0;
    return { t, lines: lines.map((l) => l.map((p) => [i, (i += p.length)])) };
  }
  // The small mark at the end of a line that carries on (a drawn dash, not a letter).
  const lineMark = (color) => `<span class="tmark" aria-hidden="true" style="flex:none;width:9px;height:3px;border-radius:2px;margin-left:-5px;background:${color}"></span>`;
  function revealedSlots(clues, n) {
    const set = new Set();
    if (clues >= 1) { for (let i = 0; i < n; i++) if (!set.has(i)) { set.add(i); break; } }
    if (clues >= 2) { for (let i = n - 1; i >= 0; i--) if (!set.has(i)) { set.add(i); break; } }
    return set;
  }
  function editDistance(a, b) {
    const d = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      let prev = d[0]; d[0] = i;
      for (let j = 1; j <= b.length; j++) { const cur = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    }
    return d[b.length];
  }
  function recallInput(s, idx, q, host, onPick) {
    const answer = q.text, n = answer.length, accept = [q.text];
    let typed = (s.typed[idx] || "");
    let almost = false, nearMissUsed = false;
    const clues = () => s.clues[idx] || 0;
    const revealed = () => revealedSlots(clues(), n);
    const free = () => [...Array(n).keys()].filter((i) => !revealed().has(i));
    const entry = () => { const f = free(), r = revealed(); return [...Array(n).keys()].map((i) => (r.has(i) ? answer[i] : typed[f.indexOf(i)] ?? null)); };
    const guess = () => entry().map((c) => c ?? " ").join("");
    const pick = () => s.picks[idx];
    const answered0 = pick() != null;
    if (!answered0) typed = "";
    function check() {
      if (entry().some((c) => c == null)) return;
      const g = guess();
      s.typed[idx] = g;
      const right = accept.includes(g);
      if (!right && !nearMissUsed && accept.some((a) => editDistance(a, g) === 1)) { nearMissUsed = true; almost = true; paint(); return; }
      onPick(right ? clues() : RECALL_MISS);
      paint();
    }
    function clue() {
      const before = entry();
      s.clues[idx] = clues() + 1;
      const nx = revealed();
      typed = [...Array(n).keys()].filter((i) => !nx.has(i)).map((i) => before[i]).filter((c) => c != null).join("");
      if (clues() === 1) almost = false;
      paint();
    }
    const onInput = () => {
      if (pick() != null || session() !== s || s.index !== idx) return;
      typed = kb.value.toLowerCase().replace(/[^\p{L}'-]/gu, "").slice(0, free().length);
      if (kb.value !== typed) kb.value = typed;
      almost = false;
      paint();
    };
    const onKey = (e) => { if (e.key === "Enter" && session() === s && s.index === idx && pick() == null) { e.preventDefault(); check(); } };
    // Typing: Wordly's keys on the page, or a computer keyboard.
    const live = () => pick() == null && session() === s && s.index === idx;
    const press = (c) => { if (!live() || typed.length >= free().length) return; typed += c.toLowerCase(); almost = false; paint(); };
    const del = () => { if (!live() || !typed) return; typed = typed.slice(0, -1); almost = false; paint(); };
    const onDocKey = (e) => {
      if (!live() || e.ctrlKey || e.metaKey || e.altKey || document.querySelector(".pover, .sheetover")) return;
      if (e.key === "Enter") { e.preventDefault(); check(); }
      else if (e.key === "Backspace") { e.preventDefault(); del(); }
      else if (/^[a-zA-Z'-]$/.test(e.key)) { e.preventDefault(); press(e.key); }
    };
    if (!answered0) {
      detachInput();
      addEventListener("keydown", onDocKey);
      detachInput = () => { removeEventListener("keydown", onDocKey); detachInput = () => {}; };
    }

    host.innerHTML = `<div class="tiles"></div><div class="tmsg"></div><div class="tpills"></div><div class="tpts"></div>`;
    const tilesEl = host.querySelector(".tiles");
    // Wordly's keyboard (QuizKeyboard), pinned to the bottom of the page.
    const pg = host.closest(".qpage");
    let keysEl = null;
    if (!answered0 && pg) {
      const extra = [...new Set([...answer].filter((c) => c === "-" || c === "'"))];
      const row = (letters) => [...letters].map((c) => `<button class="qkey" data-k="${c}">${c.toUpperCase()}</button>`).join("");
      keysEl = document.createElement("div");
      keysEl.className = "qkeys";
      keysEl.dataset.pressNow = "";      // (each key dips the moment the finger lands: Motion's press helper, 16 Dec 2026)
      const PWK = !!(playView && playView.classList.contains("pwq"));
      const extraKeys = extra.map((c) => `<button class="qkey soft" style="flex:${1.5 / extra.length}" data-k="${c === "'" ? "&#39;" : c}">${c === "'" ? "&#39;" : c}</button>`).join("");
      keysEl.innerHTML = PWK ? `<div class="kr">${row("qwertyuiop")}</div>
        <div class="kr"><i class="half"></i>${row("asdfghjkl")}<i class="half"></i></div>
        <div class="kr"><button class="qkey soft wide" data-del aria-label="Delete">${BACKSPACE}</button>${extraKeys}${row("zxcvbnm")}<button class="qcheck wide" data-check disabled>Check</button></div>`
        : `<div class="kr">${row("qwertyuiop")}</div>
        <div class="kr"><i class="half"></i>${row("asdfghjkl")}<i class="half"></i></div>
        <div class="kr">${extra.length ? extra.map((c) => `<button class="qkey soft" style="flex:${1.5 / extra.length}" data-k="${c === "'" ? "&#39;" : c}">${c === "'" ? "&#39;" : c}</button>`).join("") : '<i class="wide"></i>'}${row("zxcvbnm")}<button class="qkey soft wide" data-del aria-label="Delete">${BACKSPACE}</button></div>
        <button class="qcheck" data-check disabled>Check</button>`;
      pg.querySelector(".qin").appendChild(keysEl);
      pg.classList.add("typing");
      // (the key's dip and spring come from the shared press helper as the finger lands and lifts; a second
      // bounce here on the click, after the finger had gone, made each key jolt twice)
      const tap = () => { if (navigator.vibrate) navigator.vibrate(5); };
      keysEl.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        const b = e.target.closest("button");          // the click sounds as the finger lands, as on the iPhone
        if (b && !b.disabled) Click.play(b.dataset.k ? "key" : b.hasAttribute("data-del") ? "del" : "go");
      });
      keysEl.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        tap(b);
        if (b.dataset.k) press(b.dataset.k);
        else if (b.hasAttribute("data-del")) del();
        else if (b.hasAttribute("data-check")) check();
      });
    }
    function paint() {
      const answered = pick() != null, solved = answered && isCorrect(pick());
      const W = (host.clientWidth || Math.min(innerWidth, 640) - 40) - (playView && playView.classList.contains("pwq") ? 20 : 0);
      const PWT = !!(playView && playView.classList.contains("pwq"));
      const WD = PWT && wide(), big = WD ? Math.round(Math.max(40, Math.min(60, innerHeight * 0.064))) : 0;   // a big screen's letters follow the window's height
      const gap = WD ? 6 : PWT ? 3 : n > 11 ? 4 : 6;
      // A long word: lines broken only between its parts (tileLines), nearly the page's full width.
      const lay = n >= LONG_WORD && /^[a-z]+$/.test(answer) ? tileLines(answer, (host.clientWidth || Math.min(innerWidth, 640) - 40) - 4, WD ? Math.min(big, 48) : undefined) : null;
      const perRowMax = Math.max(14, Math.floor((W + gap) / (20 + gap)));
      const rows = lay ? [] : tileRows(answer, perRowMax);
      const widest = lay ? 0 : Math.max(...rows.map(([a, b]) => b - a));
      const tile = lay ? lay.t : Math.min(WD ? big : PWT ? 36 : 42, (W - gap * (widest - 1)) / widest), tall = WD ? 1.2 : lay && PWT ? 1.36 : PWT ? 1.43 : 1.25;
      const rad = Math.min(WD ? 13 : PWT ? 8 : 9, tile * (WD ? 0.25 : 0.32)), fs = WD ? Math.round(tile * 0.52) : Math.min(PWT ? 19 : 20, Math.max(12, tile * (PWT ? 0.68 : 0.5)));
      const e = entry(), f = free(), rv = revealed();
      const activeAt = !answered && f.length ? f[typed.length] : -1;
      const tileAt = (i) => {
        const letter = answered ? answer[i] : e[i];
        let bg = solved ? "rgba(var(--right-rgb),.16)" : answered ? "rgba(var(--wrong-rgb),.14)" : "var(--surface)";
        let edge = solved ? "rgba(var(--right-rgb),.7)" : answered ? "rgba(var(--wrong-rgb),.6)" : i === activeAt ? "var(--accent)" : "rgba(var(--ink-rgb),.10)";
        let ink = solved ? RIGHT : answered ? WRONG : rv.has(i) ? "var(--accent)" : "var(--ink)", ring = `inset 0 0 0 ${i === activeAt ? 1.5 : 1}px ${edge}`;
        if (PWT && !answered) {
          if (letter) { bg = "var(--qtf, #fff)"; ink = rv.has(i) ? "var(--qtr, #1E8F75)" : "var(--qti, #0E1033)"; ring = "var(--qtfr, none)"; }   // (by day, gameHour)
          else if (i === activeAt) { bg = "transparent"; ring = "var(--qtar, inset 0 0 0 2px #7BE0C3, 0 0 12px #7BE0C3aa)"; }
          else { bg = "var(--qte, #ffffff12)"; ring = "var(--qter, inset 0 0 0 1px #ffffff2e)"; }
        }
        return `<span class="tile" style="width:${tile}px;height:${tile * tall}px;border-radius:${rad}px;background:${bg};box-shadow:${ring};color:${ink};font-size:${fs}px">${letter ? esc(letter) : ""}</span>`;
      };
      const run = (a, b) => Array.from({ length: b - a }, (_, k) => tileAt(a + k)).join("");
      if (lay) {
        // Each line: its parts (tiles close together, a wider space between parts), and the small
        // mark at the end when the word carries on to the next line.
        const mark = lineMark(PWT ? "#ffffff66" : "rgba(var(--ink-rgb),.3)");
        tilesEl.style.gap = PWT ? "9px" : "8px";
        tilesEl.innerHTML = lay.lines.map((line, k) => `<div class="trow2" style="gap:${PARTS_GAP}px;align-items:center">${line.map(([a, b]) =>
          `<span class="tpart" style="display:flex;gap:${PART_GAP}px">${run(a, b)}</span>`).join("")}${k < lay.lines.length - 1 ? mark : ""}</div>`).join("");
      } else {
        tilesEl.style.gap = `${gap}px`;
        tilesEl.innerHTML = rows.map(([a, b]) => `<div class="trow2" style="gap:${gap}px">${run(a, b)}</div>`).join("");
      }
      const msg = host.querySelector(".tmsg");
      const typedWrong = answered && (s.typed[idx] || "").trim() && !accept.includes(s.typed[idx]);
      msg.innerHTML = !answered && almost ? `<div class="almost">Almost: check your spelling and try again.</div>`
        : typedWrong ? `<div class="youtyped">You typed “${esc(s.typed[idx])}”</div>` : "";
      const pills = host.querySelector(".tpills"), pts = host.querySelector(".tpts");
      if (answered) {
        pills.innerHTML = ""; pts.innerHTML = "";
        if (keysEl) { keysEl.remove(); keysEl = null; pg && pg.classList.remove("typing"); }
        return;
      }
      const c = clues();
      pills.innerHTML = `<button class="bpill" data-press="0.94" data-hint>${playView && playView.classList.contains("pwq") ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z"/></svg>' : ""}${c === 0 ? "Show the first letter" : c === 1 ? "Show the last letter" : "Reveal the word"}</button>`;
      pills.querySelector("[data-hint]").onclick = () => {
        if (c >= LADDER_HINTS) { s.typed[idx] = ""; onPick(RECALL_MISS); paint(); } else clue();
      };
      pts.textContent = c === 0 ? "3 points now  ·  2 after the first letter" : c === 1 ? "2 points now  ·  1 after the last letter" : "1 point now  ·  none if revealed";
      if (keysEl) keysEl.querySelector("[data-check]").disabled = !e.every((x) => x != null);
      fitClue();
    }
    if (pg) { pg._fit = () => fitClue(); pg._paint = () => paint(); }
    // A long meaning shrinks (18 px down to 12) until the page fits without scrolling.
    function fitClue() {
      if (!pg || !pg.classList.contains("typing")) return;
      const cl = pg.querySelector(".clue");
      if (!cl) return;
      const PWF = !!(playView && playView.classList.contains("pwq"));
      const sc = pg.querySelector(".scard2");
      if (PWF && sc) sc.style.marginTop = "";
      let fs = PWF ? 21 : 18;
      cl.style.fontSize = ""; cl.style.lineHeight = "";
      const WDF = PWF && wide(); if (WDF) fs = Math.round(parseFloat(getComputedStyle(cl).fontSize)) || fs;
      while (fs > 12 && pg.scrollHeight > pg.clientHeight + 1) {
        fs -= 1;
        cl.style.fontSize = fs + "px"; cl.style.lineHeight = Math.round(fs * (PWF ? 1.38 : 1.45)) + "px";
      }
      // Painted game: the meaning, tiles and hint sit just above the keyboard (25 px, as in the
      // approved mock-up); any spare height goes to the mountains, between the heading (up in the
      // sky, user 12 Dec 2026) and the meaning. It stays put once answered.
      if (PWF && keysEl && pg.isConnected && sc) {
        const free = keysEl.getBoundingClientRect().top - host.getBoundingClientRect().bottom - 25;
        // (a tall window: the card no lower than two fifths of the way down, the rest left between the hint and the keys)
        const most = WDF ? Math.max(0, pg.clientHeight * 0.4 - (sc.getBoundingClientRect().top - pg.getBoundingClientRect().top + pg.scrollTop)) : Infinity;
        if (free > 0) sc.style.marginTop = (parseFloat(getComputedStyle(sc).marginTop) + Math.floor(Math.min(free, most))) + "px";
        pg.dispatchEvent(new CustomEvent("qfit"));
      }
    }
    paint();
    requestAnimationFrame(paint);              // once the page has its width
    // (No iPhone keyboard any more, so nothing needs lifting.)
    const vv = null;
    if (vv) {
      let t = null;
      const lift = () => {
        clearTimeout(t);
        t = setTimeout(() => {
          const pg = host.closest(".qpage");
          if (!pg || !host.isConnected || pick() != null || document.activeElement !== kb) return;
          const over = host.getBoundingClientRect().bottom - pg.getBoundingClientRect().bottom;
          if (over > 0) { const from = pg.scrollTop; tween({ duration: 300, easing: ease.fastOutSlowIn, update: (e) => { pg.scrollTop = from + over * e; } }); }
        }, 220);
      };
      if (!answered0) {
        vv.addEventListener("resize", lift);
        const was = detachInput;
        detachInput = () => { was(); vv.removeEventListener("resize", lift); };
      }
    }
  }
  let detachInput = () => {};

  // After an answer (LadderResult): the points, the word with "Open", its opening passage.
  function ladderResult(q, p) {
    const pts = ladderPoints(p);
    const el = document.createElement("div");
    el.className = "lres";
    el.innerHTML = `<div class="lk" style="color:${isCorrect(p) ? RIGHT : WRONG}">${pts === 0 ? "NO POINTS" : pts === 1 ? "+1 POINT" : `+${pts} POINTS`}</div>
      <div class="lrow"><div class="lw"><b>${esc(q.word)}</b><i>${pos(q.type)}</i></div>${openPill()}</div><div class="lintro"></div>`;
    el.querySelector(".opill").onclick = () => openWord(q);
    if (playView && playView.classList.contains("pwq")) {
      el.insertAdjacentHTML("beforeend", `<button class="lmore" aria-label="Read all of it"><i>${CHEVD}</i></button>`);
      el.addEventListener("click", (ev) => { if ((el.classList.contains("stay") || ev.target.closest(".lmore")) && !ev.target.closest(".opill")) openResSheet(el, q); });
    }
    // A long word gets smaller rather than running past the card (13 Dec 2026).
    const nb = el.querySelector(".lw b");
    nb.style.maxWidth = "100%";
    requestAnimationFrame(() => fitText(nb, { min: 11 }));
    definition(q.eid).then((d) => {
      if (d && d[0]) el.querySelector(".lintro").innerHTML = `<div class="dprose">${d[0]}</div>`;
      if (wide()) { const pg = el.closest(".qpage"); if (pg && pg._stayF) pg._stayF(); }   // (its height follows its words there: stayFit)
    }).catch(() => {});
    return el;
  }
  const openPill = () => `<button class="opill" data-press="0.9">Open${ARROW}</button>`;
  const CHEVD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';

  // The word stays put (12 Dec 2026): the answer card is sized to end 14 px above the Next bar, its
  // explanation fading out by the round arrow. True when everything fits (the page then holds still);
  // on a short screen the card keeps a readable height and the page scrolls to it as before.
  function stayFit(pg, card) {
    const round = pg && pg.closest(".qround"), bar = round && round.querySelector(".qnext");
    if (!bar || !card || !card.isConnected) return false;
    const barH = bar.offsetHeight, pr = pg.getBoundingClientRect();
    const top = card.getBoundingClientRect().top - pr.top + pg.scrollTop;
    const room = Math.floor(pr.height - barH - 14 - top), fits = room >= 120;
    card.classList.add("stay");
    card.style.height = Math.max(120, room) + "px";
    if (wide()) {   // a tall window: no taller than its words
      card.classList.remove("whole");
      const t = card.querySelector(".lintro"), need = card.offsetHeight - t.clientHeight + t.scrollHeight + 26;
      if (need <= room) { card.classList.add("whole"); card.style.height = Math.max(120, need) + "px"; }
    }
    const gap = card.parentElement && card.parentElement.nextElementSibling;
    if (gap) gap.style.height = barH + 14 + "px";
    pg.classList.toggle("qstay", fits);
    if (fits) pg.scrollTop = 0;
    // fitted again whenever the screen, the meaning or the letters change size (fonts arriving late, the word settling in)
    if (!pg._stayRO && typeof ResizeObserver !== "undefined") {
      const ro = pg._stayRO = new ResizeObserver(() => { if (pg.isConnected && card.isConnected) stayFit(pg, card); else ro.disconnect(); });
      for (const x of [pg, pg.querySelector(".scard2"), pg.querySelector(".rin")]) if (x) ro.observe(x);
    }
    if (!pg._stayF) {   // and, to be sure, once the fonts are in and when the window changes size
      pg._stayF = () => { if (pg.isConnected && card.isConnected) stayFit(pg, card); else removeEventListener("resize", pg._stayF); };
      addEventListener("resize", pg._stayF);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(pg._stayF);
    }
    return fits;
  }
  // The round arrow: the whole explanation rises in a big card (spring 0.9 / 300, as Search's), with
  // Next question still bright on top. Swipe it down, tap outside it or press Esc to put it away.
  // The answer card's round arrow (or a tap on the card) opens the word's big preview (owner, 16 Dec 2026: "i want
  // it to expand like the dropdown icon which expands to the word preview with image and outfit font"): the same
  // card the Search page lifts a result into (search.js openPeek): its painting whole, the preview in Outfit, how
  // to say it, and Open the word (which keeps the round's place, as the Open pill does).
  function openResSheet(card, q) {
    if (typeof Search === "undefined" || !Search.peek || !playView || !playView.isConnected) return;
    const e = data.byId.get(q.eid) || { id: q.eid, word: q.word, type: q.type, preview: "" };
    Search.peek(playView, Sky.full(), e, () => openWord(q));
  }
  function closeResSheet(instant, after) {
    if (typeof Search !== "undefined" && Search.unpeek) Search.unpeek(instant, after); else if (after) after();
  }
  function openWord(q) {
    const s = session();
    const pg = playView && playView.querySelector(".qpage");
    if (s && pg) s.scroll = pg.scrollTop;
    kb && kb.blur();
    go(`#/word/${q.eid}?c=${randomSeed()}`);
  }

  // ---- results (QuizResults) --------------------------------------------------------
  function results(s) {
    const sum = summarize();
    const total = s.questions.length, score = scoreOf(s), celebrate = s.justFinished;
    const el = document.createElement("div");
    el.className = "qres";
    const sentence = {
      daily: `You got ${score} of ${total} right in today's challenge.`,
      retake: `You got ${score} of ${total} right this time.\nYour score for today stays ${sum.dailyResult ? sum.dailyResult.score : score}/${total}, from your first attempt.`,
      practice: `You got ${score} of ${total} right.\nMissed ones come back in a few days.`,
      preview: `You got ${score} of ${total} right in today's practice.\nMissed ones come back in a few days.`,
      pretake: `You got ${score} of ${total} right this time.\nToday's practice score stays ${sum.practiceRight}/${sum.practiceAnswered}, from your first answers.`,
      set: `You got ${score} of ${total} right.\nPlay again for a new mix of these words.`,
    }[s.mode];
    const title = { daily: "Daily Challenge", retake: "Daily Challenge  ·  Retake", practice: "Practice round", preview: "Today's practice", pretake: "Practice  ·  Retake", set: setName || "Play these" }[s.mode];
    let buttons = "";
    const more = s.mode === MODE_PRACTICE && !practiceDone() && !practiceEmpty();
    if (s.mode === MODE_DAILY) buttons = `<button class="bbtn plain" data-press="0.96" data-done>Done</button><button class="bbtn" data-press="0.96" data-share>Share${ARROW}</button>`;
    else if (s.mode === MODE_PRACTICE) buttons = `<button class="bbtn ${more ? "plain" : ""}" data-press="0.96" data-done>Done${more ? "" : ARROW}</button>${more ? `<button class="bbtn" data-press="0.96" data-more>Next round${ARROW}</button>` : ""}`;
    else if (s.mode === MODE_SET) buttons = `<button class="bbtn plain" data-press="0.96" data-done>Done</button><button class="bbtn" data-press="0.96" data-again>Play again${ARROW}</button>`;
    else buttons = `<button class="bbtn" data-press="0.96" data-done>Done${ARROW}</button>`;
    const daily = s.mode === MODE_DAILY || s.mode === MODE_RETAKE;
    el.innerHTML = `<div class="rscroll"><div class="rtop"><button class="icon-btn" aria-label="Close" data-close>${CLOSE}</button><span>${esc(title)}</span></div>
      <div class="rbody"><div style="height:12px"></div><div class="ring"><canvas></canvas><div class="rnum"><b>0</b><span>out of ${total}</span></div></div>
      <div style="height:20px"></div><div class="rhead">${headline(score, total)}</div><div style="height:6px"></div><div class="rsent">${msgLines(sentence)}</div>
      <div style="height:10px"></div><div class="rpts">${pointsOf(s)} of ${total * 3} points</div><div style="height:18px"></div>
      <div class="rdots">${patternOf(s).match(/.{1,10}/g).map((row) => `<div>${[...row].map((c) => `<i style="background:${c === "1" ? RIGHT : WRONG}"></i>`).join("")}</div>`).join("")}</div>
      ${s.mode === MODE_DAILY && sum.streak > 0 ? `<div style="height:20px"></div><div class="spill"><span class="sfl">${flame(true, 30)}</span><span class="sroll"><span>${s.celebrateStreak ? Math.max(0, sum.streak - 1) : sum.streak}-day streak</span></span></div>` : ""}
      <div style="height:26px"></div><div class="racts"><div class="rbtns">${buttons}</div>
        ${s.mode === MODE_PRACTICE ? `<div style="height:14px"></div><div class="rleft">${sum.practiceLeft === 0 ? `That's today's practice. More rounds in ${untilMidnight()}` : roundsLeft(sum.practiceLeft).replace(/^./, (c) => c.toUpperCase())}</div>`
          : `<div style="height:14px"></div><button class="tact" data-press="0.94" data-retake>${ic("ic_retake", 17)}${s.mode === MODE_DAILY ? "Retake for practice" : s.mode === MODE_PREVIEW || s.mode === MODE_SET ? "Retake these questions" : "Retake again"}</button>`}</div>
      <div style="height:28px"></div><div class="rwords"><div class="rwk">WORDS IN THIS ROUND</div>
        ${s.questions.map((q, i) => { const ok = isRight(s, i) === true; return `<button class="rw" data-press="0.98" data-i="${i}"><span class="rwi" style="background:${ok ? "rgba(var(--right-rgb),.16)" : "rgba(var(--wrong-rgb),.16)"};color:${ok ? RIGHT : WRONG}">${ok ? CHECK : CLOSE}</span>
          <span class="rww">${esc(q.word)}</span>${wide() ? `<small class="rwc">${esc(q.clue)}</small>` : ""}<span class="rwt">${pos(q.type)}</span><span class="rwa">${ARROW}</span></button>`; }).join("")}</div>
      <div style="height:28px"></div></div></div>${celebrate && score * 10 >= total * 7 ? `<canvas class="confetti"></canvas>` : ""}`;
    if (wide()) {   // two cards: the score, and the round's words beside it (below it on an upright iPad)
      const b = el.querySelector(".rbody"), w = b.querySelector(".rwords"), c = document.createElement("div");
      c.className = "rwl"; while (b.firstElementChild !== w) c.append(b.firstElementChild);
      b.prepend(c);
    }
    el.querySelector("[data-close]").onclick = leave;
    el.querySelector("[data-done]").onclick = exit;
    const sh = el.querySelector("[data-share]");
    if (sh) sh.onclick = () => shareResult(s.number, patternOf(s), summarize().streak);
    const mo = el.querySelector("[data-more]");
    if (mo) mo.onclick = () => { raiseKeyboard(); if (newPracticeRound()) crossfade(() => roundView(session())); else kb.blur(); };
    const rt = el.querySelector("[data-retake]");
    if (rt) rt.onclick = () => { raiseKeyboard(); if (s.mode === MODE_SET ? openSet(s.questions) : daily ? retakeDaily() : retakePractice()) crossfade(() => roundView(session())); else kb.blur(); };
    const ag = el.querySelector("[data-again]");
    if (ag) ag.onclick = () => { raiseKeyboard(); if (openSet()) crossfade(() => roundView(session())); else kb.blur(); };
    el.querySelectorAll(".rw").forEach((b) => (b.onclick = () => openWord(s.questions[Number(b.dataset.i)])));
    // Entrances: everything after the ring rises in on its beat when just finished.
    const at = (sel, d) => entrance(el.querySelector(sel), d);
    at(".rhead", celebrate ? 900 : 0); at(".rsent", celebrate ? 980 : 0); at(".rpts", celebrate ? 1040 : 0); at(".racts", celebrate ? 1200 : 60);
    requestAnimationFrame(() => scoreRing(el.querySelector(".ring"), score, total, celebrate));
    if (celebrate) {
      el.querySelectorAll(".rdots i").forEach((d, i) => {
        const sp = new Spring(0, { damping: 0.45, stiffness: 500, onUpdate: (v) => { d.style.transform = `scale(${v.toFixed(4)})`; d.style.opacity = Math.min(1, Math.max(0, v)); } });
        sp.snap(0);
        setTimeout(() => sp.to(1).then(() => { d.style.transform = ""; d.style.opacity = ""; }), 700 + i * 70);
      });
      const cf = el.querySelector(".confetti");
      if (cf) requestAnimationFrame(() => confetti(cf));
    }
    const pill = el.querySelector(".spill");
    if (pill && s.celebrateStreak) {
      // The flame flares (1.35 → 1 on spring(0.35, 300)) as the count rolls up.
      setTimeout(() => {
        const roll = pill.querySelector(".sroll"), old = roll.firstElementChild;
        const nu = document.createElement("span"); nu.textContent = `${sum.streak}-day streak`;
        roll.appendChild(nu);
        old.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-100%)", opacity: 0 }], { duration: 300, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }).finished.then(() => old.remove());
        nu.animate([{ transform: "translateY(100%)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], { duration: 300, easing: "cubic-bezier(.4,0,.2,1)" });
        const fl = pill.querySelector(".sfl");
        const sp = new Spring(1.35, { damping: 0.35, stiffness: 300, onUpdate: (v) => { fl.style.transform = `scale(${v.toFixed(4)})`; } });
        sp.snap(1.35); sp.to(1);
        s.celebrateStreak = false;
      }, 1500);
    }
    s.justFinished = false;
    return el;
  }
  // The score as a ring (ScoreRing): a soft track and a jewel-toned arc sweeping to the score.
  function scoreRing(box, score, total, animate) {
    const cv = box.querySelector("canvas"), num = box.querySelector(".rnum b");
    const dpr = devicePixelRatio || 1, size = 200;
    cv.width = cv.height = size * dpr;
    const ctx = cv.getContext("2d");
    const target = score / total;
    const arc = [0, 1, 2, 3, 4, 9, 0].map((i) => PALETTE[i][0]);
    const draw = (p) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      const stroke = 16, r = (size - stroke) / 2, c = size / 2;
      ctx.lineWidth = stroke;
      ctx.strokeStyle = `rgba(${getComputedStyle(document.documentElement).getPropertyValue("--ink-rgb")},.08)`;
      ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.stroke();
      const sweep = Math.PI * 2 * p;
      if (sweep > 0.5 * Math.PI / 180) {
        let style = arc[1];
        if (ctx.createConicGradient) {
          const g = ctx.createConicGradient(-Math.PI / 2, c, c);
          arc.forEach((col, i) => g.addColorStop(i / (arc.length - 1), col));
          style = g;
        }
        ctx.strokeStyle = style; ctx.lineCap = "round";
        ctx.beginPath(); ctx.arc(c, c, r, -Math.PI / 2, -Math.PI / 2 + sweep); ctx.stroke();
      }
      num.textContent = Math.round(p * total);
    };
    if (!animate) return draw(target);
    draw(0);
    tween({ duration: 1200, delay: 250, easing: ease.fastOutSlowIn, update: (e) => draw(target * e) });
  }
  // A one-off burst of confetti in the app's jewel tones, falling and fading.
  function confetti(cv) {
    const W = cv.clientWidth, H = cv.clientHeight, dpr = devicePixelRatio || 1;
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext("2d");
    const tones = [...PALETTE.map((p) => p[0]), FLAME_TOP, FLAME_MID, "#FFFFFF"];
    const R = Math.random;
    const bits = Array.from({ length: 110 }, () => ({ x0: 0.5 + (R() - 0.5) * 0.3, y0: 0.22 + R() * 0.06, vx: (R() - 0.5) * 1.1, vy: -0.55 - R() * 0.75,
      spin: (R() - 0.5) * 900, w: 5 + R() * 4, h: 9 + R() * 7, color: tones[Math.floor(R() * tones.length)] }));
    tween({ duration: 2800, delay: 1100, update: (_, p) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (p <= 0 || p >= 1) return;
      const time = p * 2.8, fade = p > 0.7 ? (1 - p) / 0.3 : 1;
      ctx.globalAlpha = fade;
      for (const b of bits) {
        const x = W * (b.x0 + b.vx * time * 0.55), y = H * (b.y0 + b.vy * time * 0.5 + 0.42 * time * time);
        ctx.save(); ctx.translate(x, y); ctx.rotate((b.spin * time * Math.PI) / 180);
        ctx.fillStyle = b.color;
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * (0.35 + 0.65 * Math.abs(Math.sin((b.spin * time) / 90))));
        ctx.restore();
      }
    }, done: () => cv.remove() });
  }

  // ---- the shareable result (ResultCard.kt) -------------------------------------
  const svgImage = (svg) => new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img); img.onerror = () => res(null);
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.includes("xmlns") ? svg : svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"'));
  });
  async function resultCard(number, pattern, streakN) {
    await Promise.all(["400 32px Outfit", "600 32px Outfit", "700 32px Outfit"].map((f) => document.fonts.load(f).catch(() => {})));
    const w = 1080, h = 1350, pad = 96;
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const c = cv.getContext("2d");
    const day = today(), seed = challengeSeed(day);
    const lg = c.createLinearGradient(0, 0, w, h);
    shading(seed).forEach(([s, col]) => lg.addColorStop(s, col));
    c.fillStyle = lg; c.fillRect(0, 0, w, h);
    const rg = c.createRadialGradient(w * 0.22, h * 0.16, 0, w * 0.22, h * 0.16, w * 0.95);
    rg.addColorStop(0, "rgba(255,255,255,0.141)"); rg.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = rg; c.fillRect(0, 0, w, h);
    const text = (t, x, y, font, alpha = 1, spacing = 0, align = "left") => {
      c.font = font; c.globalAlpha = alpha; c.fillStyle = "#fff"; c.textAlign = align;
      if ("letterSpacing" in c) c.letterSpacing = `${spacing}px`;
      c.fillText(t, x, y); c.globalAlpha = 1;
      if ("letterSpacing" in c) c.letterSpacing = "0px";
    };
    let y = pad + 30;
    text("DAILY CHALLENGE", pad, y + 34, "600 34px Outfit", 0.8, 34 * 0.16);
    y += 60;
    text(new Date().toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" }), pad, y + 32, "400 32px Outfit", 0.7);
    const headerBottom = y + 52, logoSize = 76, footerTop = h - pad - logoSize;
    const score = [...pattern].filter((x) => x === "1").length, n = pattern.length, gap = 18;
    const tile = Math.min(132, (w - 2 * pad - gap * (n - 1)) / n);
    const blockH = 78 + 30 + 176 + 70 + tile + (streakN > 0 ? 124 : 0);
    y = headerBottom + (footerTop - headerBottom - blockH) / 2;
    text(headline(score, n), pad, y + 62, "600 66px Outfit");
    y += 108;
    c.font = "700 236px Outfit";
    const sw = c.measureText(String(score)).width;
    text(String(score), pad - 10, y + 176, "700 236px Outfit");
    text(` / ${n}`, pad - 10 + sw, y + 176, "600 76px Outfit", 0.72);
    y += 246;
    for (let i = 0; i < n; i++) {
      const x = pad + i * (tile + gap);
      c.beginPath(); c.roundRect ? c.roundRect(x, y, tile, tile, 16) : c.rect(x, y, tile, tile);
      c.fillStyle = pattern[i] === "1" ? "#fff" : "rgba(255,255,255,0.22)"; c.fill();
      if (pattern[i] !== "1") {
        const m = tile * 0.32;
        c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 5; c.lineCap = "round";
        c.beginPath(); c.moveTo(x + m, y + m); c.lineTo(x + tile - m, y + tile - m); c.moveTo(x + tile - m, y + m); c.lineTo(x + m, y + tile - m); c.stroke();
      }
    }
    y += tile + 60;
    if (streakN > 0) {
      const fl = await svgImage(ICONS.ic_flame.replace(/currentColor/g, "#FFB45C"));
      if (fl) c.drawImage(fl, pad - 6, y, 64, 64);
      text(`${streakN}-day streak`, pad + 70, y + 50, "600 46px Outfit");
    }
    const logo = await svgImage(LOGO);
    if (logo) c.drawImage(logo, pad, footerTop, logoSize, logoSize);
    const bx = pad + logoSize + 22;
    text("Wordly", bx, footerTop + logoSize * 0.5, "700 46px Outfit", 1, -0.92);
    text("Vocabulary Builder", bx, footerTop + logoSize * 0.5 + 38, "400 28px Outfit", 0.72);
    text("Can you beat it?", w - pad, footerTop + logoSize * 0.62, "600 30px Outfit", 0.8, 0, "right");
    const tiles = [...pattern].map((x) => (x === "1" ? "🟩" : "🟥")).join("");
    const message = `Wordly Daily Challenge, ${new Date().toLocaleDateString(undefined, { month: "long", day: "numeric" })}: ${score}/${n}\n${tiles}`
      + (streakN > 1 ? `\n🔥 ${streakN}-day streak` : "") + "\nCan you beat it?";
    const blob = await new Promise((res) => cv.toBlob(res, "image/png"));
    return { blob, message, name: `wordly-daily-${number}.png` };
  }
  // The result card in the share preview sheet (ResultShare).
  const shareResult = (number, pattern, streakN) => Menu.preview("Share “Daily Challenge”", resultCard(number, pattern, streakN));

  // ---- "Your words" (QuizWordsScreen) -------------------------------------------------
  const TABS = ["All", "Missed", "Learning", "Mastered"];
  const STATUS_COLOR = [WRONG, "var(--accent)", RIGHT];
  let wordsDay = null, wordsOpen = null;
  const statusOf = (box) => (box <= 1 ? 0 : box >= MASTERED ? 2 : 1);
  function wordStatsOn(day) {
    const last = new Map();
    for (const [id, p] of answersOn(day)) { last.delete(id); last.set(id, p); }
    return [...last.entries()].reverse().map(([id, p]) => {
      const q = byId.get(id), pr = progressOf(id);
      return q && pr ? { q, ...pr, pick: p, status: statusOf(pr.box) } : null;
    }).filter(Boolean);
  }
  const dueIn = (due, day) => { const d = due - day; return d <= 0 ? "ready to review" : d === 1 ? "back tomorrow" : `back in ${d} days`; };
  async function wordsPage(view, tab) {
    await loadBank();
    let sel = Math.max(0, Math.min(3, Number(tab) || 0));
    const day0 = today();
    const days = answerDays().slice(0, LOG_DAYS);
    const day = days.includes(wordsDay) ? wordsDay : days[0] ?? day0;
    view.innerHTML = `<div class="subbar"><button class="icon-btn" data-back aria-label="Back">${BACKARROW}</button><h1>Your words</h1></div><div class="qwords"></div>`;
    if (wide()) view._wide = { seed: 1391 };   // (its landscape, wide.js pano)
    Settings.painted(view, 150, "pwwords", ["#2E7FE0", "#8CCBFF"]);   // painted world (13 Dec 2026); "learning" stays blue, apart from "mastered" green
    window.__miniTitle && window.__miniTitle();
    view.querySelector("[data-back]").onclick = () => appBack();
    const host = view.querySelector(".qwords");
    if (!days.length) {
      host.innerHTML = `<div class="empty"><h2>No words yet</h2>${msgLines("Words from your challenges gather here.\nYou'll see how well you know each one.")}</div>`;
      if (wide()) host.firstElementChild.insertAdjacentHTML("beforeend", `<a class="wplay" data-press="0.96" href="#/quiz">${SUNPLAY}Play today's game</a>`);
      return;
    }
    const stats = wordStatsOn(day).map((x, i) => [x, i]).sort((a, b) => a[0].status - b[0].status || a[1] - b[1]).map((x) => x[0]);
    const all = answersOn(day).filter(([id]) => byId.has(id));
    const answers = all.length, correct = all.filter(([, p]) => isCorrect(p)).length;
    const counts = [0, 1, 2].map((k) => stats.filter((x) => x.status === k).length);
    host.innerHTML = `<div class="dstrip">${days.map((d) => `<button class="dchip ${d === day ? "on" : ""}" data-day="${d}">${d === day0 ? "Today" : d === day0 - 1 ? "Yesterday" : esc(shortDate(d))}</button>`).join("")}</div>
      <div class="ov"><div class="ovtop"><b>${stats.length}</b><span class="ovw">${stats.length === 1 ? "word" : "words"}</span>
        ${answers ? `<div class="ovr"><b>${Math.round((correct * 100) / answers)}% right</b><span>${answers} ${answers === 1 ? "answer" : "answers"}</span></div>` : ""}</div>
        <div class="ovbar"><div class="ovfill">${counts.map((n, k) => (n ? `<i style="flex:${n};background:${STATUS_COLOR[k]}"></i>` : "")).join("")}</div></div>
        <div class="ovkey">${counts.map((n, k) => `<span><i style="background:${STATUS_COLOR[k]}"></i>${TABS[k + 1]} ${n}</span>`).join("")}</div></div>
      <div class="wtabs"><span class="wpill"></span>${TABS.map((t, i) => `<button data-tab="${i}" aria-label="${t}, ${i === 0 ? stats.length : counts[i - 1]}">${t}</button>`).join("")}</div>
      <div class="wlist"></div>`;
    host.querySelectorAll(".dchip").forEach((b) => (b.onclick = () => { wordsDay = Number(b.dataset.day); wordsOpen = null; wordsPage(view, sel); }));
    entrance(host.querySelector(".dstrip"), 0); entrance(host.querySelector(".ov"), 30); entrance(host.querySelector(".wtabs"), 60);
    tween({ duration: 800, delay: 150, easing: ease.fastOutSlowIn, update: (e) => { host.querySelector(".ovfill").style.transform = `scaleX(${e})`; } });
    const pillEl = host.querySelector(".wpill");
    const slide = new Spring(sel, { damping: 0.8, stiffness: 500, onUpdate: (v) => { pillEl.style.transform = `translateX(${(v * 100).toFixed(3)}%)`; } });
    slide.snap(sel);
    const tabs = [...host.querySelectorAll(".wtabs button")];
    const list = host.querySelector(".wlist");
    function fill(animate) {
      tabs.forEach((b, i) => b.classList.toggle("on", i === sel));
      const shown = sel === 0 ? stats : stats.filter((x) => x.status === sel - 1);
      if (!shown.length) {
        list.innerHTML = `<div class="wnone">${sel === 1 ? "Nothing missed right now. Nicely done!" : sel === 2 ? "No words in progress. Words you get right move here until they're mastered."
          : "Nothing mastered yet. Get a word right a few times, days and weeks apart, and it lands here."}</div>`;
        return;
      }
      list.innerHTML = shown.map((x) => wordRow(x, day0)).join("");
      list.querySelectorAll(".ww").forEach((w) => fitText(w, { min: 11 }));   // the whole word, smaller if it must be (no "…")
      list.querySelectorAll(".wrow2").forEach((r, i) => {
        if (animate) entrance(r, Math.min(i, 8) * 30);
        r.querySelector(".wrhead").onclick = () => toggle(r);
        r.querySelector(".opill").onclick = (e) => { e.stopPropagation(); go(`#/word/${byId.get(r.dataset.id).eid}?c=${randomSeed()}`); };
        if (r.dataset.id === wordsOpen) { r.classList.add("open"); r.querySelector(".wbody").style.height = "auto"; }
      });
    }
    function toggle(r) {
      const opening = !r.classList.contains("open");
      list.querySelectorAll(".wrow2.open").forEach((o) => o !== r && collapse(o));
      if (opening) {
        wordsOpen = r.dataset.id; r.classList.add("open");
        const b = r.querySelector(".wbody"), h = b.scrollHeight;
        b.animate([{ height: "0px" }, { height: `${h}px` }], { duration: 320, easing: "cubic-bezier(.4,0,.2,1)" }).finished.then(() => { b.style.height = "auto"; });
        b.style.height = `${h}px`;
        b.firstElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 80, easing: "cubic-bezier(.4,0,.2,1)", fill: "backwards" });
        // Opening a word low on the screen glides it up so all of it shows.
        setTimeout(() => {
          const rect = r.getBoundingClientRect(), over = rect.bottom - innerHeight + 24;
          const by = rect.height > innerHeight || rect.top < 0 ? rect.top : over > 0 ? over : 0;
          if (by) { const from = scrollY; tween({ duration: 220, easing: ease.emphasized, update: (e) => scrollTo(0, from + by * e) }); }
        }, 150 + 320);
      } else { wordsOpen = null; collapse(r); }
    }
    function collapse(r) {
      r.classList.remove("open");
      const b = r.querySelector(".wbody"), h = b.offsetHeight;
      b.style.height = "0px";
      b.animate([{ height: `${h}px` }, { height: "0px" }], { duration: 260, easing: "cubic-bezier(.4,0,.2,1)" });
      b.firstElementChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "cubic-bezier(.4,0,.2,1)" });
    }
    tabs.forEach((b, i) => (b.onclick = () => { if (i === sel) return; sel = i; wordsOpen = null; slide.to(i); history.replaceState(history.state, "", `#/quiz/words?tab=${i}`); fill(true); }));
    fill(true);
  }
  function wordRow(x, day) {
    const tint = STATUS_COLOR[x.status], tries = x.right + x.wrong;
    const level = Math.min(4, Math.max(0, x.box - 1));
    const meter = [0, 1, 2, 3].map((i) => `<i style="height:${7 + i * 4}px;background:${i < level ? tint : "rgba(var(--ink-rgb),.14)"}"></i>`).join("");
    const line = x.status === 0 ? `Missed last time  ·  ${dueIn(x.due, day)}` : x.status === 1 ? `Right ${x.right} of ${tries} all time  ·  ${dueIn(x.due, day)}` : `Mastered  ·  right ${x.right} of ${tries} all time`;
    return `<div class="wrow2" data-id="${esc(x.q.id)}"><div class="wrhead"><span class="meter" style="--t:${tint}">${meter}</span>
      <div class="wrmid"><div><span class="ww">${esc(x.q.word)}</span><span class="wt">${pos(x.q.type)}</span></div><div class="wl2">${esc(line)}</div></div>
      <span class="chev">${DOWN}</span></div>
      <div class="wbody" style="height:0px"><div class="wbin"><div class="hair3"></div><div class="clue2">“${esc(x.q.clue)}”</div><span class="capsule">${esc(x.q.text)}</span>
        <div class="wfoot"><span>Read the full entry</span>${openPill()}</div></div></div></div>`;
  }

  /** For "Your progress": the answers so far and the days played. */
  function stats() {
    const ps = Object.values(S().progress), day = today();
    const right = ps.reduce((n, p) => n + p[3], 0), wrong = ps.reduce((n, p) => n + p[4], 0);
    return { answered: right + wrong, right, streak: streak(day), best: Math.max(S().best, streak(day)),
      days: [...new Set([...Object.keys(S().daily), ...Object.keys(S().log)].map(Number))] };
  }
  /** The meaning clue for an entry (once the bank is loaded), or undefined. */
  const clueOf = (eid) => bank && bank.find((q) => q.eid === eid)?.clue;

  return { play, banner, wireBanner, hubPage, playPage, wordsPage, loadBank, planDaily, shareResult, stats, clueOf, summarize, playSet, playable,
    LONG_WORD, PART_GAP, PARTS_GAP, tileLines, lineMark };
})();
