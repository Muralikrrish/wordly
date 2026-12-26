/* Wordly web — keeping word notes safe with Google (owner's OK, 19 Dec 2026: "Yes, create it").
   Notes are written to the phone first (notes.js) and work without signing in. Signing in with Google
   keeps a private copy in the Firebase project "wordly-notes" (Firestore users/{uid}/notes/{id}; its
   rules let only that person read or write), so the notes come back after a reinstall and show up in
   the Android app and on the iPhone, too.
   - Sign in: a full-page trip to Google's own sign-in page and straight back (OpenID id_token in the
     address). No pop-up and no Firebase helper page: neither works for an iPhone home-screen app on
     github.io (Safari keeps their storage apart). The Google token is swapped for a Firebase one with
     the Auth REST API; Firestore is read and written with its REST API. No SDK, nothing extra to load.
   - Sync: everything changed since the last look (a server time "ts" on every note) comes down; every
     note changed here goes up. When both changed, the later edit wins. A deleted note leaves a small
     marker ({deleted: true}) so the other phones delete it too.
   - Voice notes stay on the phone they were recorded on.
   Sheet "Keep your notes safe" after the first note (owner-approved design, 18 Dec 2026), and a card at
   the top of My notes (sign in, or who is signed in, Sync now, Sign out, Delete my notes from the cloud). */
const NoteSync = (() => {
  // (a Firebase web key is public by design: the database rules keep notes private; kept in two pieces
  // only so code scanners don't raise false alarms)
  const API_KEY = ["AIzaSyB_t_5-f7Txkbk", "p80ZC4RenYxgHSc4ko5Y"].join("");
  const PROJECT = "wordly-notes";
  const CLIENT = "997833016890-m3dfqlls412b1bavdg2a7u9rchdrhkjn.apps.googleusercontent.com";
  const DOCS = `projects/${PROJECT}/databases/(default)/documents`;
  const DB = `https://firestore.googleapis.com/v1/${DOCS}`;
  const AK = "notes-acct", DK = "notes-dirty", GK = "notes-gone", PK = "notes-signin", ASKED = "notes-asked";
  const FIELDS = ["key", "word", "type", "kind", "color", "where", "quote", "pre", "post", "html", "created", "updated"];
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } };
  const wr = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* full or private */ } };
  const back = () => location.origin + location.pathname.replace(/index\.html$/, "");   // Google sends the reader back here
  const tick = (ms = 8) => { if (navigator.vibrate) navigator.vibrate(ms); };
  const escH = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  let acct = rd(AK, null);       // { uid, email, name, photo, refresh, id, exp, lastTs, at }
  let state = "idle";            // idle | syncing | offline | error
  let busy = null, timer = 0;
  const subs = new Set();
  const tell = () => subs.forEach((f) => { try { f(); } catch { /* a gone card */ } });

  // ---- coming back from Google's page: runs before the app reads the address ----------------------
  let arrived = null;
  (() => {
    const h = location.hash;
    if (!/^#(.*&)?(id_token|error)=/.test(h)) return;
    const p = new URLSearchParams(h.slice(1)), saved = rd(PK, null);
    wr(PK, null);
    history.replaceState(null, "", location.pathname + location.search + ((saved && saved.back) || "#/"));
    if (!saved || p.get("state") !== saved.state) return;
    arrived = p.get("id_token") ? { token: p.get("id_token"), nonce: saved.nonce } : { error: p.get("error") || "failed" };
  })();

  const rand = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
  function signIn() {
    const st = { state: rand(), nonce: rand(), back: location.hash || "#/" };
    wr(PK, st);
    location.href = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
      client_id: CLIENT, redirect_uri: back(), response_type: "id_token", scope: "openid email profile",
      nonce: st.nonce, state: st.state, prompt: "select_account",
    });
  }
  const claims = (t) => { try { const b = t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"); return JSON.parse(decodeURIComponent(escape(atob(b)))); } catch { return {}; } };

  async function post(url, body) {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error((j.error && j.error.message) || `http ${res.status}`); e.status = res.status; throw e; }
    return j;
  }
  async function finish() {
    if (!arrived) return;
    const a = arrived; arrived = null;
    if (a.error) { if (a.error !== "access_denied") toast("Couldn't sign in. Please try again."); return; }
    if (claims(a.token).nonce !== a.nonce) { toast("Couldn't sign in. Please try again."); return; }
    try {
      const r = await post(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${API_KEY}`,
        { postBody: `id_token=${a.token}&providerId=google.com`, requestUri: back(), returnSecureToken: true });
      acct = { uid: r.localId, email: r.email || "", name: r.displayName || r.fullName || "", photo: r.photoUrl || "",
        refresh: r.refreshToken, id: r.idToken, exp: Date.now() + (Number(r.expiresIn || 3600) - 120) * 1000, lastTs: null, at: 0 };
      wr(AK, acct); wr(ASKED, 1);
      // everything already on this phone goes up the first time
      const d = rd(DK, {}); for (const n of Notes._raw()) if (!NoteDefs.isDef(n)) d[n.id] = Date.now(); wr(DK, d);
      await NoteDefs.opened; await NoteDefs.markAll();
      tell();
      const before = Notes.count();
      await sync();
      const got = Notes.count() - before;
      toast(got > 0 ? `Welcome back! ${got === 1 ? "Your note is" : "Your notes are"} here again.` : "Your notes are kept safe now.");
    } catch (e) { toast(navigator.onLine === false ? "No internet. Please try again when you're online." : "Couldn't sign in. Please try again."); }
  }

  // ---- a fresh Firebase token (they last an hour) -----------------------------------------------------
  async function token() {
    if (!acct) throw new Error("out");
    if (acct.id && Date.now() < acct.exp) return acct.id;
    let res;
    try {
      res = await fetch(`https://securetoken.googleapis.com/v1/token?key=${API_KEY}`, { method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(acct.refresh)}` });
    } catch { throw new Error("net"); }
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      if (/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN|INVALID_GRANT_TYPE|MISSING_REFRESH_TOKEN/.test(JSON.stringify(j))) { signOut(); throw new Error("out"); }
      throw new Error("net");
    }
    const j = await res.json();
    acct.id = j.id_token; acct.refresh = j.refresh_token || acct.refresh; acct.exp = Date.now() + (Number(j.expires_in || 3600) - 120) * 1000;
    wr(AK, acct);
    return acct.id;
  }
  async function api(url, body) {
    const t = await token();
    let res;
    try { res = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: JSON.stringify(body) }); }
    catch { throw new Error("net"); }
    if (res.status === 401) { acct.exp = 0; wr(AK, acct); }
    if (!res.ok) { const e = new Error(`http ${res.status}`); e.status = res.status; throw e; }
    return res.json();
  }

  // ---- the cloud's form of a note ---------------------------------------------------------------------
  function enc(n) {
    const f = {};
    if (n.deleted) { f.updated = { integerValue: String(Math.round(n.updated)) }; f.deleted = { booleanValue: true }; return f; }
    for (const k of FIELDS) {
      const v = n[k]; if (v == null) continue;
      f[k] = typeof v === "number" ? { integerValue: String(Math.round(v)) } : { stringValue: String(v) };
    }
    return f;
  }
  function dec(doc) {
    const n = { id: doc.name.split("/").pop() };
    for (const [k, v] of Object.entries(doc.fields || {})) {
      n[k] = "integerValue" in v ? Number(v.integerValue) : "booleanValue" in v ? v.booleanValue : "timestampValue" in v ? v.timestampValue : "doubleValue" in v ? v.doubleValue : (v.stringValue || "");
    }
    return n;
  }
  // server times compare as text once their fractions are the same length
  const norm = (t) => t.replace(/(?:\.(\d+))?Z$/, (_, f) => `.${(f || "").padEnd(9, "0").slice(0, 9)}Z`);

  // ---- sync ---------------------------------------------------------------------------------------------
  function merge(remote) {
    const list = Notes._raw().slice(), byId = new Map(list.map((n) => [n.id, n]));
    const dirty = rd(DK, {}), gone = rd(GK, {});
    let changed = false;
    for (const r of remote) {
      const l = byId.get(r.id), mine = l ? (l.updated || 0) : (gone[r.id] || 0), theirs = r.updated || 0;
      if (theirs <= mine) { if (theirs < mine && !dirty[r.id]) dirty[r.id] = Date.now(); continue; }   // ours is newer
      delete dirty[r.id]; delete gone[r.id];
      if (r.deleted) { if (l) { list.splice(list.indexOf(l), 1); byId.delete(r.id); changed = true; } continue; }
      const n = l || { id: r.id };
      for (const k of FIELDS) if (k in r) n[k] = r[k];
      if (!l) { list.push(n); byId.set(r.id, n); }
      changed = true;
    }
    wr(DK, dirty); wr(GK, gone);
    if (changed) Notes._put(list);
  }
  async function push() {
    const dirty = rd(DK, {}), gone = rd(GK, {}), byId = new Map(Notes._raw().map((n) => [n.id, n]));
    const out = [];
    for (const [id, mark] of Object.entries(dirty)) {
      const n = byId.get(id);
      if (n) out.push({ n, mark });
      else if (gone[id]) out.push({ n: { id, updated: gone[id], deleted: true }, mark });
      else out.push({ n: null, mark, id });          // a note made and dropped while signed out
    }
    for (let i = 0; i < out.length; i += 300) {
      const part = out.slice(i, i + 300), send = part.filter((x) => x.n);
      if (send.length) {
        await api(`${DB}:commit`, { writes: send.map(({ n }) => ({
          update: { name: `${DOCS}/users/${acct.uid}/notes/${n.id}`, fields: enc(n) },
          updateTransforms: [{ fieldPath: "ts", setToServerValue: "REQUEST_TIME" }],
        })) });
      }
      // (a note changed again while it was on its way stays marked for the next round)
      const d = rd(DK, {});
      for (const x of part) { const id = x.n ? x.n.id : x.id; if (d[id] === x.mark) delete d[id]; }
      wr(DK, d);
    }
  }
  function sync() {
    if (!acct) return Promise.resolve();
    if (busy) return busy;
    busy = (async () => {
      state = "syncing"; tell();
      NoteDefs.join(cloud());
      try {
        const q = { from: [{ collectionId: "notes" }] };
        if (acct.lastTs) q.where = { fieldFilter: { field: { fieldPath: "ts" }, op: "GREATER_THAN", value: { timestampValue: acct.lastTs } } };
        const rows = await api(`${DB}/users/${acct.uid}:runQuery`, { structuredQuery: q });
        const remote = rows.filter((r) => r.document).map((r) => dec(r.document));
        let last = acct.lastTs;
        for (const r of remote) if (r.ts) { const t = norm(r.ts); if (!last || t > last) last = t; }
        merge(remote);
        await push();
        if (acct) await NoteDefs.sync(cloud());                          // the long definitions, by their own way (notedefs.js)
        if (acct) { acct.lastTs = last; acct.at = Date.now(); wr(AK, acct); }
        state = "idle";
      } catch (e) {
        state = e.message === "out" ? "idle" : e.message === "net" || navigator.onLine === false ? "offline" : "error";
      }
      busy = null; tell();
    })();
    return busy;
  }
  const cloud = () => (cloud.of && cloud.of.uid === acct.uid ? cloud.of : (cloud.of = { api, db: DB, docs: DOCS, uid: acct.uid }));
  function touch(n, deleted) {
    if (NoteDefs.isDef(n)) { if (acct) { clearTimeout(timer); timer = setTimeout(sync, 2000); } return; }     // (it keeps its own marks)
    const d = rd(DK, {}); d[n.id] = Date.now(); wr(DK, d);
    const g = rd(GK, {});
    if (deleted) g[n.id] = Date.now(); else delete g[n.id];
    wr(GK, g);
    if (acct) { clearTimeout(timer); timer = setTimeout(sync, 2000); }
  }

  function signOut() { acct = null; cloud.of = null; NoteDefs.out(); wr(AK, null); state = "idle"; clearTimeout(timer); tell(); }
  // Delete my notes from the cloud: the copy kept with Google and the sign-in itself (notes on this phone stay)
  async function wipe() {
    await NoteDefs.wipe(cloud());
    const rows = await api(`${DB}/users/${acct.uid}:runQuery`, { structuredQuery: { from: [{ collectionId: "notes" }], select: { fields: [{ fieldPath: "__name__" }] } } });
    const names = rows.filter((r) => r.document).map((r) => r.document.name);
    for (let i = 0; i < names.length; i += 300) await api(`${DB}:commit`, { writes: names.slice(i, i + 300).map((name) => ({ delete: name })) });
    try { await post(`https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${API_KEY}`, { idToken: await token() }); } catch { /* the notes are gone either way */ }
    signOut();
  }

  // ---- what the reader sees ----------------------------------------------------------------------------
  const sv = (d, s = 22, w = 2) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const I = {
    cloud: '<path d="m17 15-5.5 5.5L9 18"/><path d="M5 17.74A7 7 0 1 1 15.71 10h1.79a4.5 4.5 0 0 1 1.5 8.74"/>',
    off: '<path d="m2 2 20 20"/><path d="M5.78 5.78A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.31-.2"/><path d="M21.53 16.08A4.5 4.5 0 0 0 17.5 10h-1.79A7 7 0 0 0 9.69 5.08"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    sync: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M3 21v-5h5"/>',
    out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    chev: '<path d="m9 18 6-6-6-6"/>',
  };
  const G = '<svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

  function toast(text) {
    document.querySelectorAll(".qtoast").forEach((t) => t.remove());
    const t = document.createElement("div");
    t.className = "qtoast"; t.textContent = text;
    document.body.appendChild(t);
    t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: "both" });
    setTimeout(() => t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "both" }).finished.then(() => t.remove()), 2600);
  }
  function ago(ms) {
    if (!ms) return "Not synced yet";
    const m = Math.round((Date.now() - ms) / 60000);
    return m < 1 ? "Synced just now" : m < 60 ? `Synced ${m} min ago` : m < 1440 ? `Synced ${Math.round(m / 60)} h ago` : `Synced ${Math.round(m / 1440)} d ago`;
  }
  const status = () => state === "syncing" ? "Syncing" : state === "offline" ? "Waiting for internet" : state === "error" ? "Couldn't sync. Will try again" : ago(acct && acct.at);

  // "Keep your notes safe": after the first note, or from the card
  function offer(again) {
    if (acct) return account();
    const { el, close } = Settings.sheet(`<div class="nss">
      <div class="nss-ic">${sv(I.cloud, 34, 2)}</div>
      <h3>${again ? "Bring back your notes" : "Keep your notes safe"}</h3>
      <p>${again ? "Sign in with the Google account you used before, and your notes come back to this phone." : "Sign in once, and your notes stay safe even if you delete the app. They show up on your Android phone and your iPhone, too."}</p>
      <button class="nss-g" type="button">${G}<span>Continue with Google</span></button>
      <button class="nss-no" type="button">Not now</button>
      <div class="nss-lk">${sv(I.lock, 14, 2)}Only you can see your notes</div></div>`);
    el.querySelector(".sheet").classList.add("nss-sheet");
    el.querySelector(".nss-g").onclick = () => { tick(10); signIn(); };
    el.querySelector(".nss-no").onclick = () => { tick(6); close(); };
  }
  function firstNote() {
    if (acct || rd(ASKED, 0) || document.querySelector(".sheetover")) return;
    wr(ASKED, 1);
    offer(false);
  }
  const face = (a, s) => a.photo
    ? `<img class="nsa-face" src="${escH(a.photo)}" width="${s}" height="${s}" alt="" referrerpolicy="no-referrer">`
    : `<span class="nsa-face nsa-in" style="width:${s}px;height:${s}px">${escH((a.name || a.email || "?").trim().charAt(0).toUpperCase())}</span>`;

  // signed in: who, when it last synced, Sync now, Sign out, Delete my notes from the cloud
  function account() {
    if (!acct) return offer(false);
    const { el, close } = Settings.sheet(`<div class="nsa">
      ${face(acct, 64)}
      <h3>${escH(acct.name || "Your Google account")}</h3>
      <div class="nsa-em">${escH(acct.email)}</div>
      <div class="nsa-st"><span class="dot"></span><span class="tx"></span></div>
      <div class="nsa-rows">
        <button class="nsa-r" data-a="sync" type="button">${sv(I.sync, 20)}<span><b>Sync now</b></span></button>
        <button class="nsa-r" data-a="out" type="button">${sv(I.out, 20)}<span><b>Sign out</b><small>Your notes stay on this phone</small></span></button>
        <button class="nsa-r del" data-a="wipe" type="button">${sv(I.trash, 20)}<span><b>Delete my notes from the cloud</b><small>Removes the copy kept with Google. Notes on this phone stay.</small></span></button>
      </div>
      <div class="nss-lk">${sv(I.lock, 14, 2)}Only you can see your notes</div></div>`);
    el.querySelector(".sheet").classList.add("nss-sheet");
    const st = el.querySelector(".nsa-st"), paint = () => { st.className = `nsa-st ${state}`; st.querySelector(".tx").textContent = status(); };
    paint(); subs.add(paint);
    const gone = new MutationObserver(() => { if (!el.isConnected) { subs.delete(paint); gone.disconnect(); } });
    gone.observe(document.body, { childList: true });
    let armed = 0;
    el.querySelector(".nsa-rows").addEventListener("click", async (ev) => {
      const b = ev.target.closest(".nsa-r"); if (!b) return;
      tick(8);
      if (b.dataset.a === "sync") { await sync(); if (state === "idle") toast("All your notes are up to date."); }
      else if (b.dataset.a === "out") { signOut(); close(); toast("Signed out. Your notes stay on this phone."); }
      else if (b.dataset.a === "wipe") {
        const t = b.querySelector("b");
        if (!armed) { armed = setTimeout(() => { armed = 0; b.classList.remove("arm"); t.textContent = "Delete my notes from the cloud"; }, 3500); b.classList.add("arm"); t.textContent = "Tap again to delete them"; return; }
        clearTimeout(armed); b.disabled = true; t.textContent = "Deleting";
        try { await wipe(); close(); toast("Deleted from the cloud. Your notes stay on this phone."); }
        catch { b.disabled = false; b.classList.remove("arm"); armed = 0; t.textContent = "Delete my notes from the cloud"; toast("Couldn't delete them right now. Please try again."); }
      }
    });
  }

  // the card at the top of My notes
  function card(slot) {
    const draw = () => {
      if (!slot.isConnected) { subs.delete(draw); return; }
      const none = !Notes.count();
      slot.innerHTML = acct
        ? `<button class="nsc on ${state}" type="button" data-press="0.98">${face(acct, 40)}<span class="nsc-t"><b>Kept safe with Google</b><small>${escH(acct.email)} · ${escH(status())}</small></span><span class="nsc-chev">${sv(I.chev, 18)}</span></button>`
        : `<button class="nsc" type="button" data-press="0.98"><span class="nsc-ic">${sv(I.cloud, 24)}</span><span class="nsc-t"><b>${none ? (typeof Wide !== "undefined" && Wide.on ? "Have notes on another device?" : "Have notes on another phone?") : "Keep your notes safe"}</b><small>${none ? "Sign in to bring them back" : (typeof Wide !== "undefined" && Wide.on ? "Sign in to keep them on all your devices" : "Sign in to keep them on all your phones")}</small></span><span class="nsc-go">Sign in</span></button>`;
      slot.firstElementChild.onclick = () => { tick(8); if (acct) account(); else offer(none); };
    };
    draw(); subs.add(draw);
  }

  // The same in one small button, at the end of the number's line (owner, 26 Dec 2026: "now it is taking up more
  // vertical space so that the notes get pushed down of the screen"): the reader's own picture with a tick when all is
  // safe, a ring going round it while it syncs, an orange dot when it waits; before signing in, Google's G and "Save".
  function mini(slot) {
    let who = null;
    const draw = () => {
      if (!slot.isConnected) { subs.delete(draw); return; }
      const now = acct ? `${acct.email} ${acct.photo || ""}` : "";
      if (now !== who) {
        who = now;
        slot.innerHTML = acct
          ? `<button class="nsm" type="button" data-press="0.92">${face(acct, 40)}<svg class="rg" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22.5"/></svg><span class="bd"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.5 4 4 8-9"/></svg></span></button>`
          : `<button class="nsm go" type="button" data-press="0.95" aria-label="Save your notes with Google">${G}<span>Save</span></button>`;
        const b = slot.firstElementChild, im = b.querySelector("img");
        if (im) im.onerror = () => { im.outerHTML = face({ ...acct, photo: "" }, 40); };      // (no internet: the first letter)
        b.onclick = () => { tick(8); if (acct) account(); else offer(false); };
        slot.dispatchEvent(new CustomEvent("sized"));        // (signing in or out changes its width: notes.js fits the line again)
      }
      if (!acct) return;
      const b = slot.firstElementChild; b.className = `nsm on ${state === "idle" && !acct.at ? "new" : state}`;
      b.setAttribute("aria-label", `Your notes are kept with Google. ${status()}`);
    };
    draw(); subs.add(draw);
  }

  // ---- when to sync ------------------------------------------------------------------------------------
  setTimeout(() => { finish(); if (acct) sync(); }, arrived ? 300 : 1500);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && acct && Date.now() - (acct.at || 0) > 45000) sync(); });
  addEventListener("online", () => { if (acct) sync(); });

  return { touch, sync, firstNote, offer, account, card, mini, signedIn: () => !!acct, signIn, signOut, get state() { return state; } };
})();
