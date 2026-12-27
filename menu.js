/* Wordly web — the side menu, More, About, the privacy policy, and the share
   picture with its preview sheet, recreated from the app (MainActivity
   drawer, ui/MoreScreen.kt, AboutScreen.kt, SharePreview.kt, ShareCard.kt). */
"use strict";

const Menu = (() => {
  const { tween, ease } = Motion;
  const P = (d) => `<svg viewBox="0 0 24 24" fill="currentColor"><path d="${d}"/></svg>`;
  const I = {
    date: P("M9 11H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm2-7h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 002 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11z"),
    refresh: P("M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"),
    settings: P("M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.488.488 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"),
    info: P("M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"),
    check: P("M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"),
    bars: P("M5 13h2a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1v-5a1 1 0 011-1zM11 9h2a1 1 0 011 1v9a1 1 0 01-1 1h-2a1 1 0 01-1-1v-9a1 1 0 011-1zM17 4h2a1 1 0 011 1v14a1 1 0 01-1 1h-2a1 1 0 01-1-1V5a1 1 0 011-1z"),
    search: P("M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"),
    pen: P("M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"),
    star: P("M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"),
  };
  const ic = (svg, size = 24) => `<span class="ico" style="width:${size}px;height:${size}px">${svg}</span>`;
  const PLAY_LINK = "https://play.google.com/store/apps/details?id=com.murali.wordly";
  const WEB_LINK = () => location.origin + location.pathname;
  const VERSION = "1.7.0";
  const FEEDBACK_EMAIL = "muralidharan95.aero@gmail.com";

  // ---- the side menu (ModalNavigationDrawer) --------------------------------------
  // A 360 dp sheet in surfaceContainerHigh with rounded outer corners, over a 32%
  // scrim; it slides in and out over 256 ms and follows a finger dragging it.
  let drawer = null, scrim = null, openness = 0, anim = null;
  function build() {
    scrim = document.createElement("div"); scrim.className = "dscrim";
    drawer = document.createElement("nav"); drawer.className = "drawer"; drawer.setAttribute("aria-label", "Menu");
    // Each item: its own colour tile (the app's palette), the label, and for
    // Review the count of words due.
    // Painted world (approved mock-up): a line icon in its own colour, no tile; the open page in gold.
    const LINE = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const MI = { home: ['<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', "#FFC24B"], wotd: ['<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/>', "#FF9C86"],
      quiz: ['<path d="M13 3 5 13.5h6L10.5 21 19 10h-6z" fill="currentColor"/>', "#7BE0C3"], collections: ['<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>', "#8CCBFF"],
      families: ['<circle cx="12" cy="5.5" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M12 8v4M12 12l-5 4M12 12l5 4"/>', "#B5A6FF"], review: ['<path d="M20 12a8 8 0 1 1-2.5-5.8M20 4v5h-5"/>', "#FF8FB1"], notes: ['<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>', "#FF8F9C"],
      progress: ['<path d="M5 19V11M10 19V6M15 19v-5M20 19V9"/>', "#7BE0A0"], recent: ['<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', "#FFD36E"], lists: ['<path d="M4.5 4h3.5v16H4.5zM10 4h3.5v16H10z"/><path d="m15.6 5.2 3.3-.9 3.6 14.9-3.3.9z"/>', "#FF9C86"],
      settings: ['<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.5 6.5l2 2M17.5 15.5l2 2M2.5 12h3M18.5 12h3M4.5 17.5l2-2M17.5 8.5l2-2"/>', "#D9B8FF"], more: ['<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.5v.5"/>', "#8CCBFF"] };
    const painted = typeof Sky !== "undefined";
    if (painted) drawer.classList.add("pwd");
    const item = (key, label, icon, href, seed) => {
      if (painted) return `<a class="ditem" data-key="${key}" href="${href}"><span class="dic" style="--mc:${MI[key][1]}">${LINE(MI[key][0])}</span><span class="dlab">${label}</span>${key === "review" ? '<span class="dbadge" hidden></span>' : ""}</a>`;
      const [a, b] = PALETTE[seed];
      return `<a class="ditem" data-key="${key}" href="${href}"><span class="dtile" style="background:linear-gradient(135deg, ${a}, ${b})">${icon}</span><span class="dlab">${label}</span>${key === "review" ? '<span class="dbadge"></span>' : ""}</a>`;
    };
    drawer.innerHTML = (painted ? `<div class="dsky" aria-hidden="true"></div><div class="dhead"><span class="dname"><b class="dwp">Wordly</b><small>Words, truly explained</small></span></div>`
      : `<div class="dhead"><span class="ddisc">${LOGO}</span><span class="dname"><span class="wm dwm">Wordly</span><small>Words, truly explained</small></span></div>`) + `
      ${item("home", "Dictionary", ic(I.search, 20), "#/", 0)}
      ${item("wotd", "Word of the day", ic(I.date, 20), "#wotd", 1)}
      ${item("quiz", "Daily challenge", ic(ICONS.ic_challenge, 20), "#/quiz", 3)}
      ${item("collections", "Word collections", ic(ICONS.ic_collections, 20), "#/library?at=collections", 6)}
      ${item("families", "Word families", ic(ICONS.ic_col_root, 20), "#/families", 9)}
      <hr class="ddiv">
      ${item("review", "Review my words", ic(I.check, 20), "#/review", 8)}
      ${item("notes", "My notes", ic(I.pen, 20), "#/notes", 6)}
      ${item("progress", "Your progress", ic(I.bars, 20), "#/progress", 9)}
      ${item("recent", "Recently viewed", ic(I.refresh, 20), "#/lists/recent", 5)}
      ${item("lists", "Library", ic(ICONS.ic_bookmark_outline, 20), "#/library", 4)}
      <hr class="ddiv">
      ${item("settings", "Settings", ic(I.settings, 20), "#/settings", 2)}
      ${item("more", "More", ic(I.info, 20), "#/more", 7)}`;
    document.body.append(scrim, drawer);
    scrim.onclick = () => close();
    drawer.querySelectorAll(".ditem").forEach((a) => (a.onclick = (e) => {
      e.preventDefault();
      let href = a.getAttribute("href");
      if (href === "#wotd") { const { entry, seed } = wordOfTheDay(); href = `#/word/${entry.id}?c=${seed}&w=1`; }
      close();
      if (location.hash !== href) go(href);
    }));
    wireDrag();
  }
  const width = () => drawer.offsetWidth || 360;
  function paint(v) {
    openness = v;
    drawer.style.transform = `translate3d(${((v - 1) * 100).toFixed(3)}%,0,0)`;
    scrim.style.opacity = v;
    const shown = v > 0.001;
    drawer.style.visibility = shown ? "visible" : "hidden";
    scrim.style.pointerEvents = shown ? "auto" : "none";
    drawer.classList.toggle("flowing", shown);
  }
  // The slide runs on the browser's animation engine (16 Dec 2026): tapping a menu item closes the menu
  // while the next page is being built, and a frame-by-frame slide stood still for that moment, then jumped.
  function animateTo(target) {
    anim && anim.cancel();
    const from = openness;
    if (Math.abs(target - from) < 0.001) { paint(target); return; }
    const tf = (v) => `translate3d(${((v - 1) * 100).toFixed(3)}%,0,0)`, o = { duration: 256, easing: "cubic-bezier(0.4, 0, 0.2, 1)" };
    paint(target);                                        // the end, drawn underneath the slide
    drawer.style.visibility = "visible"; drawer.classList.add("flowing");
    const a1 = drawer.animate([{ transform: tf(from) }, { transform: tf(target) }], o);
    const a2 = scrim.animate([{ opacity: from }, { opacity: target }], o);
    const me = anim = {
      cancel() {   // (a finger caught it mid-way: it stays where it was)
        if (anim !== me) return;
        anim = null;
        const t = Math.min(1, (a1.currentTime || 0) / o.duration);
        a1.cancel(); a2.cancel();
        paint(from + (target - from) * ease.fastOutSlowIn(t));
      },
    };
    a1.onfinish = () => { if (anim !== me) return; anim = null; paint(target); a1.cancel(); a2.cancel(); };
  }
  function selectedKey() {
    const h = location.hash.replace(/^#/, "");
    if (/^\/word\/.*[?&]w=1/.test(h)) return "wotd";
    const p = h.split("?")[0].split("/").filter(Boolean);
    if (!p.length || p[0] === "search") return "home";
    return { quiz: "quiz", collections: "collections", section: "collections", collection: "collections", families: "families", family: "families",
      lists: p[1] === "recent" ? "recent" : "lists", library: "lists", settings: "settings", more: "more", about: "more", privacy: "more", say: "more", review: "review", notes: "notes", progress: "progress", plan: "progress" }[p[0]] || "";
  }
  function open() {
    if (!drawer) build();
    const k = selectedKey();
    drawer.querySelectorAll(".ditem").forEach((a) => a.classList.toggle("on", a.dataset.key === k));
    const due = Review.dueCount ? Review.dueCount() : 0, badge = drawer.querySelector(".dbadge");
    if (badge) { badge.textContent = due > 99 ? "99+" : due; badge.hidden = !due; }
    const wm = drawer.querySelector(".wm"); if (wm) Motion.syncFlow(wm);
    // the sky of the hour on top, then the page colors of that hour (Side menu A, 13 Dec 2026)
    const sky = drawer.querySelector(".dsky");
    if (sky) {   // the hill sits just above "Wordly", wherever the screen height puts it
      const P = Sky.full(), nm = drawer.querySelector(".dname"), y = Math.round(nm.getBoundingClientRect().top - drawer.getBoundingClientRect().top + drawer.scrollTop - 5);
      dress(P, Sky.now(), y);
      const key = `${P.sky[0]}|${P.gs[0]}|${y}|${drawer.offsetWidth}`;
      if (sky.dataset.k !== key) { sky.dataset.k = key; Sky.fillAt(sky, P, y, drawer.offsetWidth || 304); }
    }
    animateTo(1);
  }
  /* Side menu A, "it wears the colors of the hour" (user's pick, 13 Dec 2026): under the hour's scene,
     the same page colors the app uses at that hour (its ground, top to bottom, and its ink), each icon
     in its own soft colored circle (nav.css), and the open page a pill in the hour's color: coral in the
     morning, blue by day, gold at sunset, mint at night (glowing). A soft glow of the hour at the foot;
     stars at night, kept off the words. Light or dark follows the hour, as on every painted page. */
  const PILL = { M: ["#F0765F", "#FFFFFF"], D: ["#2E7FE0", "#FFFFFF"], S: ["#FFC24B", "#2B1B54"], N: ["#7BE0C3", "#0E1033"] };
  const BADGE = { M: ["#F59AAE", "#40102C"], D: ["#FF7A59", "#FFFFFF"], S: ["#FF8FB1", "#2B1B54"], N: ["#FF8FB1", "#2B1B54"] };
  const GLOW = { M: ["radial-gradient(60% 55% at 40% 100%, rgba(255,190,200,.45), transparent 70%)"], D: ["radial-gradient(60% 55% at 60% 100%, rgba(150,215,250,.40), transparent 70%)"],
    S: ["radial-gradient(60% 55% at 50% 100%, rgba(255,140,90,.32), transparent 70%)"],
    N: ["radial-gradient(60% 50% at 30% 70%, rgba(123,224,195,.20), transparent 70%)", "radial-gradient(50% 45% at 80% 80%, rgba(154,107,245,.26), transparent 70%)"] };
  function dress(P, k, hill) {
    const light = !P.dark, g = P.gs, mix = Sky.mixc;
    drawer.classList.add("hour"); drawer.classList.toggle("hl", light); drawer.classList.toggle("hd", !light);
    const v = { "--dg0": g[0], "--dg1": g[1], "--dg2": g[2], "--dink": light ? P.fg : "#FFFFFF",
      "--dsub": light ? mix(P.fg, g[0], 0.35) : mix("#FFFFFF", g[0], 0.28), "--ddiv": light ? Sky.rgba(P.fg, 0.10) : "rgba(255,255,255,.12)",
      "--dpb": PILL[k][0], "--dpf": PILL[k][1], "--dbb": BADGE[k][0], "--dbf": BADGE[k][1], "--dglow": GLOW[k][0], "--dglow2": GLOW[k][1] || "linear-gradient(transparent, transparent)" };
    for (const n in v) drawer.style.setProperty(n, v[n]);
    // night: stars over the panel, only where no words are (right of the labels, and below the last item)
    let st = drawer.querySelector(".dstars");
    if (!st) { st = document.createElementNS("http://www.w3.org/2000/svg", "svg"); st.setAttribute("class", "dstars"); st.setAttribute("aria-hidden", "true"); drawer.querySelector(".dsky").after(st); }
    const w = drawer.offsetWidth || 304, items = drawer.querySelectorAll(".ditem"), last = items[items.length - 1];
    const end = last ? last.offsetTop + last.offsetHeight + 6 : 0, h = Math.max(drawer.scrollHeight, drawer.clientHeight);
    const key = k === "N" ? `${w}|${h}|${hill}|${end}` : "";
    if (st.dataset.k === key) return;
    st.dataset.k = key;
    if (!key) { st.innerHTML = ""; st.style.height = "0"; return; }
    let sd = 11; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const top = hill + 20, words = w * 0.78;
    let out = "";
    for (let i = 0; i < 110; i++) {
      const x = r() * w, y = top + r() * (h - top), rad = (r() * 1 + 0.4).toFixed(2), op = (r() * 0.5 + 0.35).toFixed(2);
      if (x < words && y < end) continue;
      out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad}" fill="#fff" opacity="${op}"/>`;
    }
    st.style.height = h + "px"; st.setAttribute("viewBox", `0 0 ${w} ${h}`); st.innerHTML = out;
  }
  function close() { if (drawer && openness > 0) animateTo(0); }
  const isOpen = () => openness > 0.5;
  // Dragging: from the screen's left edge to open (pages without a word open),
  // or the open sheet back to close; let go past halfway (or flick) to finish.
  function wireDrag() {
    let x0 = null, start = 0, lastX = 0, lastT = 0, vel = 0, active = false;
    addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      // Opens only from the menu button (a right swipe is Safari's Back); a drag still closes it.
      const canOpen = false;
      if (openness > 0.5 ? (e.target.closest(".drawer") || e.target === scrim) : (canOpen && e.clientX < 20)) {
        x0 = e.clientX; start = openness; lastX = e.clientX; lastT = e.timeStamp; vel = 0; active = false;
      }
    }, { passive: true });
    addEventListener("pointermove", (e) => {
      if (x0 == null) return;
      const dx = e.clientX - x0;
      if (!active && Math.abs(dx) < 8) return;
      if (!active) { active = true; if (anim) { anim.cancel(); start = openness; } drawer.querySelectorAll(".ditem").forEach((a) => (a.style.pointerEvents = "none")); }
      if (e.timeStamp > lastT) vel = (e.clientX - lastX) / (e.timeStamp - lastT);
      lastX = e.clientX; lastT = e.timeStamp;
      paint(Math.min(1, Math.max(0, start + dx / width())));
    }, { passive: true });
    const up = () => {
      if (x0 == null) return;
      x0 = null;
      drawer.querySelectorAll(".ditem").forEach((a) => (a.style.pointerEvents = ""));
      if (!active) return;
      animateTo(vel > 0.4 ? 1 : vel < -0.4 ? 0 : openness > 0.5 ? 1 : 0);
    };
    addEventListener("pointerup", up, { passive: true });
    addEventListener("pointercancel", up, { passive: true });
  }
  addEventListener("hashchange", () => { if (openness > 0 && !anim) paint(0); });

  // ---- More (MoreScreen) -----------------------------------------------------------
  // A bigger screen (24 Dec 2026): the pages here use the room beside the side menu.
  const wide = () => typeof Wide !== "undefined" && Wide.on;
  // More, on a bigger screen: Learn at the left with a few words to hear, Wordly's own rows at the right.
  const TRY = [["Colonel", "KUR-nuhl"], ["Choir", "KWY-ur"], ["Debris", "duh-BREE"]];
  const moreWide = (tileHtml) => `<div class="wset wmore"><section class="wa"><div class="sglabel">Learn</div><div class="sgroup">
      ${tileHtml({ title: "Pronunciation guide", subtitle: "How to read any word's pronunciation", icon: Word.SPEAKER.replace('class="spk"', 'class="spk" width="21" height="21"'), seed: 5, act: "say" })}</div>
      <div class="pwc wtry"><b>Hear a few tricky ones</b><div>${TRY.map(([w, p]) => `<button class="wtryb" type="button" data-w="${w}" data-p="${p}" aria-label="Hear ${w}">${Word.SPEAKER}<span><b>${w}</b><span class="sayt">${Word.sayItHtml(p)}</span></span></button>`).join("")}</div></div></section>
      <section class="wb"><div class="sglabel">Wordly</div><div class="sgroup">
      ${tileHtml({ title: "Feedback", subtitle: "Tell us what you think", icon: ic(ICONS.ic_mail, 21), seed: 1, act: "feedback" })}
      ${tileHtml({ title: "Rate this app", subtitle: "On Google Play", icon: ic(I.star, 21), seed: 6, act: "rate" })}
      ${tileHtml({ title: "Share this app", subtitle: "Send Wordly to a friend", icon: ic(ICONS.ic_share, 21), seed: 9, act: "share" })}
      ${tileHtml({ title: "About", subtitle: "What Wordly is, and who makes it", icon: ic(I.info, 21), seed: 3, act: "about" })}</div></section></div>`;
  // The words of that card: a click says one, and only that one's waves move while it plays.
  function hearWords(view) {
    let playing = null;
    const all = view.querySelectorAll("[data-w]"), show = () => all.forEach((b) => b.classList.toggle("talk", b === playing && (Word.speech.preparing || Word.speech.speaking)));
    Word.speech.listeners.add(show);
    const was = view.cleanup; view.cleanup = () => { Word.speech.listeners.delete(show); was && was(); };
    all.forEach((b) => (b.onclick = () => { playing = b; Word.speak(b.dataset.w, b.dataset.p); }));
  }
  function morePage(view) {
    const { tileHtml, wireTiles, subBar, wireBack } = Settings;
    if (wide()) view._wide = { seed: 640, bx: 0.64 };
    view.innerHTML = subBar("More") + (wide() ? moreWide(tileHtml) : `<div class="sglabel" style="margin-top:14px">Learn</div><div class="sgroup">
      ${tileHtml({ title: "Pronunciation guide", subtitle: "How to read any word's pronunciation", icon: Word.SPEAKER.replace('class="spk"', 'class="spk" width="21" height="21"'), seed: 5, act: "say" })}</div>
      <div class="sglabel" style="margin-top:26px">Wordly</div><div class="sgroup">
      ${tileHtml({ title: "Feedback", icon: ic(ICONS.ic_mail, 21), seed: 1, act: "feedback" })}
      ${tileHtml({ title: "Rate this app", icon: ic(I.star, 21), seed: 6, act: "rate" })}
      ${tileHtml({ title: "Share this app", icon: ic(ICONS.ic_share, 21), seed: 9, act: "share" })}
      ${tileHtml({ title: "About", icon: ic(I.info, 21), seed: 3, act: "about" })}</div><div style="height:36px"></div>`);
    Settings.painted(view, 104, "pwset"); view.classList.add("pwmore");   // painted world, like Settings (13 Dec 2026)
    if (wide()) hearWords(view);
    wireBack(view);
    wireTiles(view, (a) => {
      if (a === "about") return go("#/about");
      if (a === "say") return go("#/say");
      if (a === "rate") return void open_(PLAY_LINK);
      if (a === "share") {
        const text = `Check out Wordly, a dictionary and vocabulary builder that explains words clearly:\n${WEB_LINK()}`;
        if (navigator.share) shareSafely({ title: "Wordly: Vocabulary Builder", text }).catch(() => {});
        else navigator.clipboard?.writeText(text).then(() => { if (wide()) copied(); }).catch(() => {});
        return;
      }
      if (a === "feedback") {
        // Opens the reader's own email app with the app's feedback template.
        const ua = navigator.userAgent;
        const device = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : "Computer";
        const os = (ua.match(/OS (\d+[_\d]*)/) || ua.match(/Android [\d.]+/) || [""])[0].replace(/_/g, ".");
        const utc = new Date().toISOString().replace("T", " ").slice(0, 19);
        const body = `Please type your feedback above this line.\n\n---Please do not delete---\nApp: Wordly (web)\nApp Version: ${VERSION}\nDevice Type: ${device}\nOS Version: ${os}\nUTC Time: ${utc}\n`;
        location.href = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(`Wordly Dictionary App Feedback - ${device} (web)`)}&body=${encodeURIComponent(body)}`;
      }
    });
  }
  const open_ = (url) => window.open(url, "_blank", "noopener");
  // (a computer without a share menu copies the link: say so)
  function copied() {
    document.querySelectorAll(".qtoast").forEach((t) => t.remove());
    const t = document.createElement("div"); t.className = "qtoast"; t.textContent = "Link copied. Paste it anywhere";
    document.body.appendChild(t);
    t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: "both" });
    setTimeout(() => t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "both" }).finished.then(() => t.remove()), 2400);
  }

  // ---- About (AboutScreen) -------------------------------------------------------------
  // On a bigger screen the one tall card becomes two: the mark, name and version at the left, the words at the right,
  // with the privacy row under them (24 Dec 2026).
  function aboutWide(view) {
    const about = view.querySelector(".about"), card = view.querySelector(".abcard"), words = document.createElement("div"), right = document.createElement("section");
    words.className = "abwords pwc"; right.className = "abright";
    words.append(...card.querySelectorAll(".abody, .pwhr"));
    right.append(words, view.querySelector(".apriv"));
    card.append(view.querySelector(".aby")); card.after(right);
    about.querySelectorAll(":scope > div[style]").forEach((x) => x.remove());
  }
  function aboutPage(view) {
    // Painted world (13 Dec 2026): Wordly's card under the sky, the privacy policy a row of its own.
    const SHIELD = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v5.5c0 4.4 3 8 7 9.5 4-1.5 7-5.1 7-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/></svg>`;
    view.innerHTML = Settings.subBar("About") + `<div class="about">
      <div class="abcard pwc"><span class="adisc">${LOGO}</span><div style="height:12px"></div>
      <span class="wm awm">Wordly</span><div class="aver">Version ${VERSION}</div><div style="height:18px"></div>
      <div class="atag">A treasury of words, always at hand.</div><div style="height:10px"></div>
      <div class="abody">Nearly 50,000 English words, phrases and idioms, each explained in clear, vivid language that makes its meaning stick, and short meanings for 125,000+ more. Every word you open is kept on your device, so Wordly is fast, private, and keeps working without the internet.</div>
      <i class="pwhr"></i><div class="abody abnote">Quick definitions for words Wordly doesn't explain yet come from Open English WordNet (globalwordnet.github.io), licensed under CC BY 4.0.</div></div>
      <a class="apriv" href="#/privacy"><span class="stile2">${SHIELD}</span><span class="stx"><b>Privacy policy</b></span><span class="schev"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z"/></svg></span></a>
      <div class="aby">Made by Muralidharan</div><div style="height:36px"></div></div>`;
    if (wide()) aboutWide(view);
    Settings.painted(view, 150, "pwabout");
    Settings.wireBack(view);
    Motion.syncFlow(view.querySelector(".wm"));
  }
  // The policy, written for the web version (what it stores and where it comes from).
  const PRIVACY = [
    ["", "Wordly (\"the app\") is an English dictionary developed by Muralidharan. This page covers the web version of Wordly, the one you add to your home screen from the browser. In short: Wordly does not collect, store, or share any personal information, unless you choose to sign in with Google to keep your word notes safe."],
    ["Information we collect", "None, unless you choose to sign in. Wordly works fully without an account. If you choose \"Continue with Google\" to keep your notes safe, Google shares your name, email address, profile picture and a private account number with Wordly, only so your notes can be kept for you."],
    ["Your word notes", "Notes and highlights you write are kept on your device. If you sign in with Google, a copy of your written notes is also kept in Google Firebase (Cloud Firestore, a Google service), so they come back after you reinstall and show up in Wordly on your other phones. Your notes are locked to your own account: no other person using Wordly can read them, and the developer does not look at them, sell them or share them. Voice notes stay on the device you recorded them on and are never uploaded. Recording a voice note asks for your microphone, and the recording is kept only on your device."],
    ["Signing out and deleting your notes", "You can sign out at any time from My notes; your notes stay on this device. \"Delete my notes from the cloud\" removes every note kept with Google and your Wordly sign in, at once. Clearing this website's data in your browser removes the notes kept on this device."],
    ["Where the words come from", "The web version downloads its words from the website it lives on (GitHub Pages), and keeps each part on your device the first time it is needed, so words you have opened work offline afterwards. Like any website, the host may record basic technical details of each download (such as your IP address and browser type) in its own logs; Wordly itself never sees or uses them."],
    ["Data stored on your device", "Your activity within the app (such as your saved words and lists, your notes, recent searches, Word Challenge progress and your settings) is stored in your browser on this device. Apart from the copy of your notes described above, which is kept only if you sign in, it is never sent to the developer or to anyone else. Clearing this website's data in your browser settings removes it."],
    ["Feedback", "If you choose the \"Feedback\" option, your own email app opens a pre-filled message addressed to the developer, with basic technical details (the app version, your device type and system version). Nothing is sent unless you personally choose to send the email."],
    ["Third-party services", "Wordly does not use any third-party analytics, advertising, or tracking services. If you choose to sign in, Google Sign-In and Google Firebase are used only to sign you in and keep your notes; Google's own privacy policy applies to them (policies.google.com/privacy)."],
    ["Children's privacy", "Wordly collects nothing unless you choose to sign in, and then only what is needed to keep your notes. It is suitable for users of all ages."],
    ["Changes to this policy", "If this policy changes in the future, this page will be updated with a new \"last updated\" date."],
    ["Contact", `For any questions about this policy, contact: ${FEEDBACK_EMAIL}`],
  ];
  function privacyPage(view) {
    // Painted world (13 Dec 2026): each part of the policy on its own card under the sky.
    view.innerHTML = Settings.subBar("Privacy policy") + `<div class="priv"><div class="pupd">Last updated: 19 December 2026</div>
      ${PRIVACY.map(([h, b]) => `<div class="pvcard pwc${h ? "" : " first"}">${h ? `<h3>${esc(h)}</h3>` : ""}<p>${esc(b)}</p></div>`).join("")}<div style="height:36px"></div></div>`;
    Settings.painted(view, 150, "pwpriv");
    Settings.wireBack(view);
  }

  // ---- Pronunciation guide (SayGuideScreen) ---------------------------------------------
  // [spelled, as in, a Wordly word that has it, its say-it spelling] — tap a row to hear it.
  const VOWELS = [["a", "as in cat", "Abstract", "AB-strakt"], ["ay", "as in say", "Vindicate", "VIN-di-kayt"],
    ["ah", "as in father", "Facade", "fuh-SAHD"], ["o", "as in hot", "Jocular", "JOK-yuh-lur"], ["aw", "as in law", "Laud", "LAWD"],
    ["e", "as in bed", "Penitence", "PEN-i-tuhns"], ["ee", "as in see", "Serene", "suh-REEN"], ["i", "as in sit", "Ephemeral", "i-FEM-uh-ruhl"],
    ["y", "as in fly", "Indict", "in-DYT"], ["eye", "the same sound, on its own", "Irony", "EYE-ruh-nee"], ["oh", "as in go", "Morose", "muh-ROHS"],
    ["oo", "as in food", "Lucid", "LOO-sid"], ["uu", "as in book", "Pulpit", "PUUL-pit"], ["uh", "as in cup, and the soft sound in about", "Hyperbole", "hy-PUR-buh-lee"],
    ["ow", "as in cow", "Renown", "ri-NOWN"], ["oy", "as in boy", "Turmoil", "TUR-moyl"], ["yoo", "as in cute", "Mutiny", "MYOO-tn-ee"]];
  const R_VOWELS = [["ur", "as in her", "Colonel", "KUR-nuhl"], ["ar", "as in car", "Larceny", "LAR-suh-nee"], ["or", "as in for", "Ornate", "or-NAYT"],
    ["air", "as in care", "Nefarious", "ni-FAIR-ee-uhs"], ["eer", "as in here", "Austere", "aw-STEER"]];
  const CONSONANTS = [["g", "always hard, as in go", "Gregarious", "gri-GAIR-ee-uhs"], ["j", "as in jam, and a soft g", "Gist", "JIST"],
    ["k", "as in kite, and a hard c", "Chaos", "KAY-os"], ["s", "always as in see", "Lucid", "LOO-sid"], ["z", "as in zoo, and an s that buzzes", "Raze", "RAYZ"],
    ["ch", "as in chin", "Chide", "CHYD"], ["sh", "as in shoe", "Chicanery", "shi-KAY-nuh-ree"], ["zh", "as in the middle of measure", "Genre", "ZHAHN-ruh"],
    ["th", "as in think", "Ethos", "EE-thos"], ["ng", "as in sing", "Harangue", "huh-RANG"], ["y", "before a vowel, as in yes", "Lanyard", "LAN-yurd"],
    ["kw", "as in queen", "Quixotic", "kwik-SOT-ik"], ["ks", "as in box", "Taxonomy", "tak-SON-uh-mee"]];
  const RULES = [["The hyphens split a word into its beats.", "PEN · i · tuhns is three beats."],
    ["The beat in capitals is the one you say loudest.", "PEN-i-tuhns, not pen-I-tuhns."],
    ["Each sound is always spelled the same way.", "Learn the sounds below once, and you can read every word. The sounds are American English."]];
  const NOTES = [["A beat with no vowel", "A lone l or n, as in MET-l (mettle) or LAYD-n (laden), is a quick beat you say with almost no vowel, like the end of little or kitten."],
    ["Same spelling, different sound", "Some words change with their job. Intimate is IN-tuh-mit when it describes something and IN-tuh-mayt when it means to hint. Each one shows its own."],
    ["Two ways to say it", "A few words are said two ways, shown with “or”: Peaked is PEEKT (pointed) or PEE-kid (looking pale and unwell)."],
    ["Words and phrases", "Single words get a pronunciation. Idioms and longer phrases are made of everyday words, so they don't need one."]];
  // ---- "How to say X" (SayItSheet): the word's beats, the loud one marked -------------
  // Vowel spellings longest first, so "yoo" wins over "oo" and "air" over "a".
  const VOWEL_KEYS = () => [...VOWELS, ...R_VOWELS].sort((a, b) => b[0].length - a[0].length);
  function beatsOf(pron) {
    const keys = VOWEL_KEYS();
    return pron.split(" or ")[0].split("-").filter((x) => x.trim()).map((raw) => {
      const low = raw.toLowerCase();
      let found = null, at = Infinity;
      for (const k of keys) {
        let i = low.indexOf(k[0]);
        // A "y" before another vowel is the consonant of "yes", not the vowel of "fly".
        if (k[0] === "y") while (i >= 0 && i + 1 < low.length && "aeiou".includes(low[i + 1])) i = low.indexOf("y", i + 1);
        if (i >= 0 && (i < at || (i === at && k[0].length > (found ? found[0].length : 0)))) { at = i; found = k; }
      }
      const sound = found ? (found[0] === "eye" ? "eye, the same sound as fly" : `${found[0]} as in ${found[1].replace(/^as in /, "").split(",")[0]}`) : null;
      return { text: raw, stressed: /[A-Z]/.test(raw), sound };
    });
  }
  function sayItSheet(word, pron) {
    const beats = beatsOf(pron);
    const alts = pron.includes(" or ") ? pron.split(" or ").slice(1) : [];
    const { el, close } = Settings.sheet(`<div class="sayx"><h2>How to say ${esc(word)}</h2>
      <div class="sayit sayx-line" role="button" aria-label="Hear the word">${Word.SPEAKER}<span class="sp">${Word.sayItHtml(pron.split(" or ")[0])}</span></div>
      <div class="sayx-beats">${beats.map((b, i) => `<div class="sxb"><span class="n">${i + 1}</span><span class="bt${b.stressed ? " on" : ""}">${esc(b.text)}</span>
        <span class="tx">${esc(b.sound || "a quick l or n, almost no vowel")}${b.stressed ? "<small>say this beat loudest</small>" : ""}</span></div>`).join("")}</div>
      ${alts.length ? `<div class="sayx-alt">Also said: ${alts.map((a) => Word.sayItHtml(a)).join(", ")}</div>` : ""}
      <button class="sayx-guide">Full pronunciation guide</button></div>`);
    const line = el.querySelector(".sayx-line");
    line.onclick = () => Word.speak(word, pron);
    // The speaker's waves pulse while the word plays (Pronounce.kt SpeakerGlyph), as on the word page.
    const talk = () => {
      if (!line.isConnected) { Word.speech.listeners.delete(talk); return; }
      line.classList.toggle("talk", Word.speech.preparing || Word.speech.speaking);
    };
    Word.speech.listeners.add(talk);
    el.querySelector(".sayx-guide").onclick = () => close(() => go("#/say"));
  }

  function sayGuidePage(view) {
    // Painted world (13 Dec 2026): white cards under the sky; vowels in violet, vowels with an r in rose, consonants in green.
    // (A bigger screen, 24 Dec 2026: how it works and the notes in one column, the sounds in the other: see the end of this page's drawing.)
    const card = (rows, tone) => `<div class="sgcard pwc" data-tone="${tone}">${rows.map(([s, as, w, p]) => `<div class="sgrow" role="button" data-w="${esc(w)}" data-p="${esc(p)}" aria-label="Hear ${esc(w)}">
      <span class="sgchip">${esc(s)}</span><span class="sgtx"><span class="sgas">${esc(as)}</span><span class="sgex"><span class="sgw">${esc(w)}</span><span class="sayt">${Word.sayItHtml(p)}</span></span></span>${Word.SPEAKER}</div>`).join("")}</div>`;
    view.innerHTML = Settings.subBar("Pronunciation guide") + `<div class="sg">
      <div class="sghero pwc"><p>Every word starts with how to say it, spelled the way it sounds. Tap it to hear the word.</p>
        <div class="sgline" role="button" data-w="Penitence" data-p="PEN-i-tuhns" aria-label="Hear Penitence">${Word.SPEAKER}<span class="sayt">${Word.sayItHtml("PEN-i-tuhns")}</span></div><small>Penitence</small></div>
      <h3>Three simple rules</h3><div class="sgrules pwc">${RULES.map(([t, b], i) => `<div class="sgrule"><span class="sgn">${i + 1}</span><span><b>${esc(t)}</b><small>${esc(b)}</small></span></div>`).join("")}</div>
      <h3>Vowel sounds</h3>${card(VOWELS, "v")}<h3>Vowels with an r</h3>${card(R_VOWELS, "r")}
      <h3>Consonants worth knowing</h3><p class="sgp">Most consonants sound just as they look. These are the ones to know:</p>${card(CONSONANTS, "c")}
      <h3>Good to know</h3>${NOTES.map(([t, b]) => `<div class="sgnote pwc"><b>${esc(t)}</b><p>${esc(b).replace(/\b[A-Za-z]+(?:-[A-Za-z]+)+\b/g, (m) => `<span style="white-space:nowrap">${m}</span>`)}</p></div>`).join("")}<div style="height:40px"></div></div>`;
    if (wide()) {
      const sg = view.querySelector(".sg"), a = document.createElement("section"), b = document.createElement("section");
      a.className = "wa"; b.className = "wb";
      const kids = [...sg.children], h = (t) => kids.findIndex((x) => x.tagName === "H3" && x.textContent === t), from = h("Vowel sounds"), to = h("Good to know");
      b.append(...kids.slice(from, to)); a.append(...kids.slice(0, from), ...kids.slice(to, -1));
      sg.replaceChildren(a, b);
    }
    Settings.painted(view, 150, "pwsay");
    Settings.wireBack(view);
    // Only the row just tapped shows its waves moving.
    let playing = null;
    const show = () => view.querySelectorAll("[data-w]").forEach((el) => el.classList.toggle("talk", el === playing && (Word.speech.preparing || Word.speech.speaking)));
    Word.speech.listeners.add(show);
    const painting = view.cleanup;   // the sky's own tidy-up (Sky.paint) runs too
    view.cleanup = () => { Word.speech.listeners.delete(show); painting && painting(); };
    view.querySelectorAll("[data-w]").forEach((el) => el.addEventListener("click", () => {
      playing = el;
      Word.speak(el.dataset.w, el.dataset.p);   // Wordly's own recording, as on the word page (not the device's voice)
      if (navigator.vibrate) navigator.vibrate(8);
    }));
  }

  // ---- the share picture's preview (SharePreviewSheet) -----------------------------------
  // The sheet rises with the exact picture (a breathing spinner while it is
  // drawn, then a 320 ms crossfade), and two pills: Close and Share.
  function preview(title, making) {
    const { el, sheet, close } = Settings.sheet(`<div class="shp"><div class="shpt">${esc(title)}</div>
      <div class="shpimg" style="aspect-ratio:0.8"><span class="shpspin"></span></div>
      <div class="pbtns shpb"><button class="pbtn" data-press="0.94" data-a="close">Close</button>
        <button class="pbtn on" data-press="0.94" data-a="share" disabled>${ic(ICONS.ic_share, 18)}Share</button></div></div>`);
    let card = null;
    // (a computer that cannot share a picture saves it instead: the button says so)
    if (wide() && !navigator.share) el.querySelector('[data-a="share"]').lastChild.textContent = "Save picture";
    // A long word or saying in the title gets smaller until all of it shows (it was cut off at both
    // edges, or ended in "…").
    const tt = el.querySelector(".shpt");
    const fitTitle = () => {
      if (!tt.isConnected || !tt.clientWidth) return;
      tt.style.fontSize = ""; tt.style.maxWidth = "100%"; let fs = parseFloat(getComputedStyle(tt).fontSize);
      while ((tt.scrollHeight > tt.clientHeight + 1 || tt.scrollWidth > tt.clientWidth + 1) && fs > 11) tt.style.fontSize = (fs -= 0.5) + "px";
    };
    requestAnimationFrame(fitTitle);
    const box = el.querySelector(".shpimg"), go_ = el.querySelector('[data-a="share"]');
    el.querySelector('[data-a="close"]').onclick = () => close();
    making.then((c) => {
      card = c;
      const img = new Image();
      img.alt = title;
      img.src = URL.createObjectURL(c.blob);
      img.onload = () => {
        box.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
        box.appendChild(img);
        img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320 });
        box.querySelector(".shpspin")?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: "forwards" });
      };
      go_.disabled = false;
    }).catch(() => close());
    go_.onclick = async () => {
      if (!card) return;
      const file = new File([card.blob], card.name, { type: "image/png" });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) await shareSafely({ files: [file], text: card.message });
        else if (navigator.share) await shareSafely({ text: card.message });
        else { const a = document.createElement("a"); a.href = URL.createObjectURL(card.blob); a.download = card.name; a.click(); }
        close();
      } catch { /* the reader closed the share sheet */ }
    };
  }

  // ---- a word's share picture (ShareCard.kt renderWordCard) ---------------------------------
  const CARD_W = 1080, MIN_H = 1350, MAX_H = 1920, PAD = 96, SIZES = [44, 41, 38, 35], LINE = 1.12;
  const LIT = "'RF-literata', Georgia, serif";
  // The top passage as blocks (shareExcerpt): tables left out, a lone bold
  // title line kept with the paragraph after it, at most `max` blocks.
  function excerpt(introHtml, max) {
    const doc = new DOMParser().parseFromString(`<div>${introHtml}</div>`, "text/html").body.firstChild;
    const blocks = [...doc.children].filter((b) => !b.classList.contains("table") && b.tagName !== "TABLE");
    const merged = [];
    let title = null;
    for (const b of blocks) {
      const lone = b.tagName === "P" && b.children.length === 1 && b.firstElementChild.tagName === "STRONG" && b.textContent.trim() === b.firstElementChild.textContent.trim();
      if (lone) { title = b; continue; }
      merged.push(title ? [title, b] : [b]); title = null;
    }
    return { groups: merged.slice(0, max), truncated: merged.length > max };
  }
  // Lays rich text out in lines: [{runs:[{text,font,x}], y}] within `width`.
  function layoutBlocks(ctx, groups, size, width) {
    const lh = size * 1.485 * LINE, gap = size * 0.55, ops = [];
    let y = 0, first = true;
    const fontOf = (b, i, s = size) => `${i ? "italic " : ""}${b ? 600 : 400} ${s}px ${LIT}`;
    function runsOf(node, b, i, out) {
      for (const n of node.childNodes) {
        if (n.nodeType === 3) out.push({ text: n.textContent.replace(/\s+/g, " "), b, i });
        else if (n.nodeName === "BR") out.push({ br: true });
        else if (/^(UL|OL)$/.test(n.nodeName)) continue;
        else runsOf(n, b || /^(STRONG|B|H\d)$/.test(n.nodeName), i || /^(EM|I)$/.test(n.nodeName), out);
      }
      return out;
    }
    function para(runs, x0, s = size) {
      const w = width - x0;
      let line = [], lx = 0;
      const flush = () => { ops.push({ y, runs: line }); y += lh * (s / size); line = []; lx = 0; };
      for (const r of runs) {
        if (r.br) { flush(); continue; }
        ctx.font = fontOf(r.b, r.i, s);
        for (const tok of r.text.split(/(\s+)/)) {
          if (!tok) continue;
          if (/^\s+$/.test(tok)) { if (lx > 0) lx += ctx.measureText(" ").width; continue; }
          const tw = ctx.measureText(tok).width;
          if (lx > 0 && lx + tw > w) flush();
          line.push({ text: tok, font: fontOf(r.b, r.i, s), x: x0 + lx });
          lx += tw;
        }
      }
      if (line.length) flush();
    }
    function block(el, x0) {
      if (!first) y += gap; first = false;
      if (/^H\d$/.test(el.tagName)) return para(runsOf(el, true, false, []), x0);
      if (el.tagName === "HR") { ops.push({ y: y + lh / 2, rule: true, x: x0 }); y += lh; return; }
      if (el.tagName === "BLOCKQUOTE") {
        const top = y; let inner = true;
        for (const c of el.children) { if (!inner) y += gap; inner = false; para(runsOf(c, false, false, []), x0 + size * 0.9); }
        ops.push({ bar: true, x: x0, y: top, h: y - top }); return;
      }
      if (el.tagName === "UL" || el.tagName === "OL") return list(el, x0);
      para(runsOf(el, false, false, []), x0);
    }
    function list(el, x0) {
      let n = 0;
      for (const li of el.children) {
        n++;
        const mark = el.tagName === "OL" ? `${n}.` : "•";
        ops.push({ y, runs: [{ text: mark, font: fontOf(false, false), x: x0 }] });
        para(runsOf(li, false, false, []), x0 + size * 1.25);
        for (const sub of li.children) if (/^(UL|OL)$/.test(sub.tagName)) list(sub, x0 + size * 1.25);
      }
    }
    for (const g of groups) for (const el of g) block(el, 0);
    return { ops, height: y, ascent: size * 1.177 };
  }
  async function wordCard(entry, seed) {
    await Promise.all(["400 40px Outfit", "600 40px Outfit", "700 40px Outfit", `400 40px ${LIT}`, `600 40px ${LIT}`, `italic 400 40px ${LIT}`].map((f) => document.fonts.load(f).catch(() => {})));
    const def = await definition(entry.id);
    const intro = def ? def[0] : `<p>${esc(entry.preview || "")}</p>`;
    const inner = CARD_W - 2 * PAD;
    const cv = document.createElement("canvas"); cv.width = CARD_W;
    const c = cv.getContext("2d");
    // The word: as large as fits (no word broken), up to two lines.
    const tagH = 34 * 1.26;
    let wsize = 72, wlines = [entry.word];
    for (const sz of [150, 132, 116, 102, 90, 80, 72]) {
      c.font = `600 ${sz}px Outfit`;
      const toks = entry.word.split(" ");
      if (toks.some((t) => c.measureText(t).width > inner)) continue;
      const lines = []; let cur = "";
      for (const t of toks) { const tryL = cur ? cur + " " + t : t; if (cur && c.measureText(tryL).width > inner) { lines.push(cur); cur = t; } else cur = tryL; }
      lines.push(cur);
      if (lines.length <= 2) { wsize = sz; wlines = lines; break; }
    }
    const wordLH = wsize * 1.26 * 1.05;
    const headerH = PAD + 20 + tagH + 30 + wordLH * wlines.length + 40 + 6 + 46;
    const logoSize = 76, footerH = 76 + logoSize + PAD, hintH = 34 + 30 * 1.26;
    let text = null, cut = false, tsize = SIZES[0];
    search: for (let n = 4; n >= 1; n--) {
      const ex = excerpt(intro, n);
      for (const sz of SIZES) {
        const l = layoutBlocks(c, ex.groups, sz, inner);
        if (headerH + l.height + (ex.truncated ? hintH : 0) + footerH <= MAX_H) { text = l; cut = ex.truncated; tsize = sz; break search; }
      }
    }
    if (!text) {
      const ex = excerpt(intro, 1); tsize = SIZES[SIZES.length - 1];
      text = layoutBlocks(c, ex.groups, tsize, inner);
      const room = MAX_H - headerH - hintH - footerH, lh = tsize * 1.485 * LINE;
      const keep = Math.max(1, Math.floor(room / lh));
      text.ops = text.ops.filter((o) => o.y < keep * lh); text.height = keep * lh; cut = true;
    }
    const h = Math.round(Math.min(MAX_H, Math.max(MIN_H, headerH + text.height + (cut ? hintH : 0) + footerH)));
    cv.height = h;
    // Background: the word's own colour, shaded like its page, with a soft glow.
    const lg = c.createLinearGradient(0, 0, CARD_W, h);
    shading(seed).forEach(([s, col]) => lg.addColorStop(s, col));
    c.fillStyle = lg; c.fillRect(0, 0, CARD_W, h);
    const rg = c.createRadialGradient(CARD_W * 0.22, 1350 * 0.16, 0, CARD_W * 0.22, 1350 * 0.16, CARD_W * 0.95);
    rg.addColorStop(0, "rgba(255,255,255,0.141)"); rg.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = rg; c.fillRect(0, 0, CARD_W, h);
    const text_ = (t, x, y, font, alpha = 1, spacing = 0) => {
      c.font = font; c.globalAlpha = alpha; c.fillStyle = "#fff"; c.textAlign = "left";
      if ("letterSpacing" in c) c.letterSpacing = `${spacing}px`;
      c.fillText(t, x, y); c.globalAlpha = 1; if ("letterSpacing" in c) c.letterSpacing = "0px";
    };
    let y = PAD + 20 + 34;
    text_(pos(entry.type).toUpperCase(), PAD, y, "600 34px Outfit", 0.78, 34 * 0.16);
    y += 34 * 0.26 + 30;
    wlines.forEach((l, i) => text_(l, PAD, y + wsize + i * wordLH, `600 ${wsize}px Outfit`));
    y += wordLH * wlines.length + 40;
    c.globalAlpha = 130 / 255; c.fillStyle = "#fff";
    c.beginPath(); c.roundRect ? c.roundRect(PAD, y, 84, 6, 3) : c.rect(PAD, y, 84, 6); c.fill(); c.globalAlpha = 1;
    y += 52;
    for (const o of text.ops) {
      if (o.bar) { c.fillStyle = "rgba(255,255,255,.45)"; c.fillRect(PAD + o.x, y + o.y, 5, o.h); continue; }
      if (o.rule) { c.fillStyle = "rgba(255,255,255,.3)"; c.fillRect(PAD + o.x, y + o.y, inner, 2); continue; }
      for (const r of o.runs) text_(r.text, PAD + r.x, y + o.y + text.ascent, r.font, 0.95);
    }
    y += text.height;
    if (cut) text_("Read the full entry in Wordly", PAD, y + 34 + 30, "400 30px Outfit", 0.72);
    const footerTop = h - PAD - logoSize;
    const logo = await new Promise((res) => { const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null);
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(LOGO.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"')); });
    if (logo) c.drawImage(logo, PAD, footerTop, logoSize, logoSize);
    const bx = PAD + logoSize + 22;
    text_("Wordly", bx, footerTop + logoSize * 0.5, "700 46px Outfit", 1, -0.92);
    text_("Vocabulary Builder", bx, footerTop + logoSize * 0.5 + 38, "400 28px Outfit", 0.72);
    const blob = await new Promise((res) => cv.toBlob(res, "image/png"));
    const slug = entry.word.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "word";
    return { blob, name: `wordly-${slug}.png`, message: `${entry.word} — from Wordly: Vocabulary Builder\n${WEB_LINK()}#/word/${entry.id}` };
  }
  // ---- the share picture, Design A "post" (user's pick, 12 Dec 2026) ----------------------------
  // A 4:5 card in the hour's own colours, like Home: the whole painting (or, for a word without
  // one, the hour's sky), the word with its calendar leaf when it was a word of the day, how to
  // say it with the part of speech, the meaning in full, and Wordly at the foot. Drawn at 540
  // points wide and saved at twice that (1080 px); it grows taller for a long meaning.
  const W_MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><defs>
<linearGradient id="g1" gradientUnits="userSpaceOnUse" x1="24.1" y1="32.55" x2="39.05" y2="75.45"><stop offset="0" stop-color="#56E3CF"/><stop offset="1" stop-color="#2FA7C9"/></linearGradient>
<linearGradient id="g2" gradientUnits="userSpaceOnUse" x1="54" y1="42.95" x2="68.95" y2="75.45"><stop offset="0" stop-color="#B57CF5"/><stop offset="1" stop-color="#8A56E6"/></linearGradient>
<linearGradient id="g3" gradientUnits="userSpaceOnUse" x1="39.05" y1="75.45" x2="54" y2="42.95"><stop offset="0" stop-color="#2B5FD9"/><stop offset="1" stop-color="#3D86EE"/></linearGradient>
<linearGradient id="g4" gradientUnits="userSpaceOnUse" x1="68.95" y1="75.45" x2="83.9" y2="32.55"><stop offset="0" stop-color="#E0588F"/><stop offset="1" stop-color="#F57BA8"/></linearGradient>
</defs><g fill="none" stroke-width="14.3" stroke-linecap="round" transform="translate(54 54) scale(0.72) translate(-54 -54)">
<path d="M24.1 32.55L39.05 75.45" stroke="url(#g1)"/><path d="M54 42.95L68.95 75.45" stroke="url(#g2)"/>
<path d="M39.05 75.45L54 42.95" stroke="url(#g3)"/><path d="M68.95 75.45L83.9 32.55" stroke="url(#g4)"/></g></svg>`;
  const svgImage = (svg) => new Promise((res) => { const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null);
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
  async function postCard(entry, { back = null } = {}) {
    const S = 2, W = 540, PADX = 30, IN = W - 2 * PADX;
    await Promise.all(["400 17px Outfit", "600 15px Outfit", "700 50px Outfit"].map((f) => document.fonts.load(f).catch(() => {})));
    if (typeof Painted !== "undefined") await Painted.load().catch(() => null);
    const p = typeof Painted !== "undefined" ? Painted.pic(entry.word) : null;
    if (back == null && typeof Painted !== "undefined" && Painted.dayOf) back = Painted.dayOf(entry.id);
    const def = await definition(entry.id).catch(() => null), pron = def && def[2];
    const P = Sky.hour(), lt = !P.dark, a = Sky.rgba;
    const ink = lt ? P.ink : "#FFFFFF", mut = lt ? Sky.mixc(ink, P.g[1], 0.3) : "#EBD9EE";
    const pillBg = lt ? a(ink, 0.08) : "#ffffff1f", sh = lt ? a(ink, 0.18) : "rgba(0,0,0,.4)";
    // the picture: the word's painting, else the hour's own sky
    let pic = null;
    if (p) pic = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = `data/pics/${p[0]}.webp`; });
    if (!pic) pic = await svgImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 54 384 288" preserveAspectRatio="xMidYMid slice">${Sky.scene(Sky.full())}</svg>`);
    const mark = await svgImage(W_MARK);
    const cv = document.createElement("canvas"), c = cv.getContext("2d");
    const met = (font) => { c.font = font; const m = c.measureText("Hg"); return [m.fontBoundingBoxAscent || 0, m.fontBoundingBoxDescent || 0]; };
    // the text in a CSS-like line box: glyphs centred in `lh`
    const base = (font, top, lh) => { const [as, de] = met(font); return top + (lh - (as + de)) / 2 + as; };
    const wrap = (text, font, width) => {
      c.font = font; const out = []; let cur = "";
      for (const t of text.split(/\s+/).filter(Boolean)) { const x = cur ? cur + " " + t : t; if (cur && c.measureText(x).width > width) { out.push(cur); cur = t; } else cur = x; }
      return cur ? [...out, cur] : out;
    };
    // the day's leaf beside the word (a word of the day only)
    const d = back != null && back >= 0 ? new Date() : null; if (d) d.setDate(d.getDate() - back);
    const leafW = 50, leafH = 52, wordW = IN - (d ? leafW + 12 : 0);
    let ws = 50, wlines = null;
    for (; ws >= 28; ws -= 2) {
      c.font = `700 ${ws}px Outfit`;
      if (entry.word.split(" ").some((t) => c.measureText(t).width > wordW)) continue;
      wlines = wrap(entry.word, c.font, wordW); break;
    }
    if (!wlines) {   // a very long word: just small enough to fit beside the leaf (it ran under it before)
      c.font = "700 28px Outfit";
      const widest = Math.max(...entry.word.split(" ").map((t) => c.measureText(t).width));
      ws = Math.max(10, Math.floor((28 * wordW / widest) * 2) / 2);
      wlines = wrap(entry.word, `700 ${ws}px Outfit`, wordW);
    }
    const wfont = `700 ${ws}px Outfit`, wlh = Math.round(ws * 1.08), wordH = wlh * wlines.length;
    const rowH = d ? Math.max(wordH, leafH + 4) : wordH;
    const sayRuns = pron ? [...new DOMParser().parseFromString(`<div>${Word.sayItHtml(pron)}</div>`, "text/html").body.firstChild.childNodes]
      .map((n) => ({ t: n.textContent, b: n.nodeName === "B" })) : [];
    const type = pos(entry.type || "");
    const mlines = wrap(entry.preview || "", "400 17px Outfit", IN);
    const picH = IN * 3 / 4, pillH = 34;
    // the painting's caption, its key phrase in bold: words made of pieces, [text, bold], filled line by line
    const CF = "400 15.5px Outfit", CB = "600 15.5px Outfit", CLH = 21, words = [[]];
    if (p && pic && p[1]) for (const n of new DOMParser().parseFromString(`<div>${p[1]}</div>`, "text/html").body.firstChild.childNodes)
      n.textContent.split(/(\s+)/).forEach((t) => { if (!t) return; if (/^\s/.test(t)) words.push([]); else words[words.length - 1].push([t, n.nodeName === "B"]); });
    await Promise.all([CF, CB].map((f) => document.fonts.load(f).catch(() => {})));
    const wide = (t, b) => { c.font = b ? CB : CF; return c.measureText(t).width; }, gap = wide(" ");
    const fill = (room) => { const out = []; let cw = 0; for (const w of words) { if (!w.length) continue; const k = w.reduce((s, [t, b]) => s + wide(t, b), 0);
      if (!out.length || cw + gap + k > room) { out.push([w]); cw = k; } else { out[out.length - 1].push(w); cw += gap + k; } } return out; };
    let clines = fill(IN - 14);   // (as many lines as it needs, evenly filled: no word left alone on the last one)
    for (let r = IN - 24, l; clines.length > 1 && r > IN / 2 && (l = fill(r)).length === clines.length; r -= 10) clines = l;
    const capH = clines.length ? clines.length * CLH + 6 : 0;
    const content = 30 + picH + 22 + capH + rowH + 12 + pillH + 14 + mlines.length * 24 + 22 + 28 + 24;
    const H = Math.max(675, Math.ceil(content));
    cv.width = W * S; cv.height = H * S; c.scale(S, S);
    const shadow = (blur, y) => { c.shadowColor = sh; c.shadowBlur = blur * S; c.shadowOffsetX = 0; c.shadowOffsetY = y * S; };
    const noShadow = () => { c.shadowColor = "transparent"; c.shadowBlur = 0; c.shadowOffsetY = 0; };
    const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
    const spacing = (px) => { if ("letterSpacing" in c) c.letterSpacing = `${px}px`; };
    // the hour's colours, top to bottom
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, P.g[0]); g.addColorStop(0.55, P.g[1]); g.addColorStop(1, P.g[2]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // the whole painting, rounded, with a soft shadow
    let y = 30;
    shadow(30, 14); rr(PADX, y, IN, picH, 24); c.fillStyle = P.g[1]; c.fill(); noShadow();
    c.save(); rr(PADX, y, IN, picH, 24); c.clip();
    if (pic) {
      const iw = pic.naturalWidth || pic.width || 4, ih = pic.naturalHeight || pic.height || 3, k = Math.max(IN / iw, picH / ih);
      c.drawImage(pic, PADX + (IN - iw * k) / 2, y + (picH - ih * k) / 2, iw * k, ih * k);
    }
    c.restore();
    if (clines.length) {
      const cy = y + picH + 14, h = clines.length * CLH, bar = c.createLinearGradient(0, cy, 0, cy + h);
      bar.addColorStop(0, "#FFC24B"); bar.addColorStop(1, "#F0765F"); rr(PADX, cy, 4, h, 2); c.fillStyle = bar; c.fill();
      clines.forEach((l, i) => { let x = PADX + 14; for (const w of l) { for (const [t, b] of w) { const k = wide(t, b); c.fillStyle = b ? (lt ? P.acc : "#FFD36E") : mut; c.fillText(t, x, base(b ? CB : CF, cy + i * CLH, CLH)); x += k; } x += gap; } });
    }
    y += picH + 22 + capH;
    // the word, and its leaf
    c.fillStyle = ink; c.textAlign = "left"; spacing(-0.5);
    wlines.forEach((l, i) => { c.font = wfont; c.fillText(l, PADX, base(wfont, y + rowH - wordH + i * wlh, wlh)); });
    spacing(0);
    if (d) {
      const lx = PADX + IN - leafW, ly = y + rowH - 4 - leafH, f = (o) => d.toLocaleDateString("en-US", o);
      shadow(10, 4); rr(lx, ly, leafW, leafH, 10); c.fillStyle = "#fff"; c.fill(); noShadow();
      c.save(); rr(lx, ly, leafW, leafH, 10); c.clip(); c.fillStyle = "#E0456A"; c.fillRect(lx, ly, leafW, 15); c.restore();
      c.textAlign = "center";
      const cx = lx + leafW / 2 + 0.5;
      spacing(1); c.font = "700 9px Outfit"; c.fillStyle = "#fff"; c.fillText(f({ weekday: "short" }).toUpperCase(), cx, base(c.font, ly, 15));
      spacing(0); c.font = "700 20px Outfit"; c.fillStyle = "#2B1B54"; c.fillText(String(d.getDate()), lx + leafW / 2, base(c.font, ly + 15, 22));
      spacing(1); c.font = "600 8.5px Outfit"; c.fillStyle = "#8a7f95"; c.fillText(f({ month: "short" }).toUpperCase(), cx, base(c.font, ly + 37, 12));
      spacing(0); c.textAlign = "left";
    }
    y += rowH + 12;
    // how to say it, with the part of speech
    // (a long one gets smaller until the pill fits the card, rather than running off its edge)
    let F, FB, FI, sayW, typeW, pillW;
    const wOf = (font, t) => { c.font = font; return c.measureText(t).width; };
    for (let fs = 16; ; fs -= 0.5) {
      F = `400 ${fs}px Outfit`; FB = `700 ${fs}px Outfit`; FI = `italic 400 ${fs}px Outfit`;
      sayW = sayRuns.reduce((s2, r) => s2 + wOf(r.b ? FB : F, r.t), 0); typeW = type ? wOf(FI, type) : 0;
      pillW = 14 + (pron ? 17 + 8 + sayW : 0) + (type ? (pron ? 8 : 0) + typeW : 0) + 14;
      if (pillW <= IN || fs <= 7) break;
    }
    if (pron || type) {
      rr(PADX, y, pillW, pillH, 20); c.fillStyle = pillBg; c.fill();
      let x = PADX + 14; const by = base(F, y + 7, 20);
      c.fillStyle = ink;
      if (pron) {
        c.save(); c.translate(x, y + (pillH - 17) / 2); c.scale(17 / 24, 17 / 24);
        c.fill(new Path2D("M4 9.5v5h3.5L12 19V5L7.5 9.5z"));
        c.strokeStyle = ink; c.lineWidth = 1.8; c.lineCap = "round"; c.stroke(new Path2D("M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"));
        c.restore(); x += 17 + 8;
        for (const r of sayRuns) { c.font = r.b ? FB : F; c.fillText(r.t, x, by); x += c.measureText(r.t).width; }
        x += 8;
      }
      if (type) { c.globalAlpha = 0.75; c.font = FI; c.fillText(type, x, by); c.globalAlpha = 1; }
    }
    y += pillH + 14;
    // the meaning, in full
    c.font = "400 17px Outfit"; c.fillStyle = ink;
    mlines.forEach((l, i) => c.fillText(l, PADX, base(c.font, y + i * 24, 24)));
    // Wordly at the foot
    const fy = H - 24 - 28;
    shadow(6, 2); rr(PADX, fy, 28, 28, 8); c.fillStyle = "#fff"; c.fill(); noShadow();
    if (mark) c.drawImage(mark, PADX, fy, 28, 28);
    c.font = "700 17px Outfit"; c.fillStyle = ink; c.fillText("Wordly", PADX + 36, base(c.font, fy, 28));
    c.font = "600 15px Outfit"; c.fillStyle = mut; c.textAlign = "right"; c.fillText("Vocabulary Builder", W - PADX, base(c.font, fy, 28)); c.textAlign = "left";
    const blob = await new Promise((res) => cv.toBlob(res, "image/png"));
    const slug = entry.word.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "word";
    return { blob, name: `wordly-${slug}.png`, message: `${entry.word} — from Wordly: Vocabulary Builder\n${WEB_LINK()}#/word/${entry.id}` };
  }
  const shareWord = (entry, seed, opts = {}) => preview(`Share “${entry.word}”`, typeof Sky !== "undefined" && Sky.hour ? postCard(entry, opts) : wordCard(entry, seed));

  return { open, close, isOpen, morePage, aboutPage, privacyPage, sayGuidePage, sayItSheet, preview, shareWord };
})();
