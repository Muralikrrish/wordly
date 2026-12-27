/* Wordly web — offline support. The app itself (page, script, styles, fonts,
   search index) is stored on the first visit; each definition file (and each
   quick-definition file in data/q/) is stored the first time it is read, so
   words already read open offline.
   Bump APP when the page's own files change, so phones pick up the new ones. */
const APP = "wordly-app-153";
const DATA = "wordly-data";
const SHELL = [
  "./", "index.html", "style.css", "home.css", "word.css", "search.css", "lists.css", "quiz.css", "settings.css", "learn.css", "painted.css", "wordpaint.css", "search2.css", "library.css", "nav.css", "notes.css", "wide.css", "wide-home.css", "wide-word.css", "wide-lists.css", "wide-search.css", "wide-play.css", "wide-set.css", "wide.js", "veil.js", "icons.js", "motion.js", "app.js", "word.js", "search.js", "lists.js", "quiz.js", "settings.js", "menu.js", "look.js", "quick.js", "learn.js", "review.js", "sky.js", "opening.js", "painted.js", "library.js", "nav.js", "desk.js", "slide.js", "notemd.js", "notes.js", "notedefs.js", "notesync.js", "manifest.webmanifest", "icon-512.png",
  "data/index.json", "data/pron.json", "data/collections.json", "data/extras.json",
  "data/pics.json", "data/daily.json",   // Home's painted word and picture list: without them Home fell back to the old layout
  "fonts/outfit_regular.ttf", "fonts/outfit_semibold.ttf", "fonts/outfit_bold.ttf",
  "fonts/inter_regular.ttf", "fonts/inter_medium.ttf", "fonts/inter_semibold.ttf", "fonts/inter_italic.ttf",
  "fonts/literata_regular.ttf", "fonts/literata_italic.ttf", "fonts/literata_semibold.ttf", "fonts/literata_bold.ttf",
  "fonts/mukta_malar_regular_2.woff", "fonts/mukta_malar_medium_2.woff", "fonts/mukta_malar_semibold_2.woff", "fonts/mukta_malar_bold_2.woff",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(APP).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((k) => k !== APP && k !== DATA).map((k) => caches.delete(k)),
  )).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Word clips: straight to the browser (Safari plays audio in byte ranges).
  if (url.pathname.includes("/data/say/")) return;
  // Definitions: from the phone if read before, else fetched and kept.
  if (url.pathname.includes("/data/d/") || url.pathname.includes("/data/w/") || url.pathname.includes("/data/defs/") || url.pathname.includes("/data/q/")) {
    e.respondWith(caches.open(DATA).then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) c.put(e.request, res.clone());
      return res;
    }));
    return;
  }
  // Painted pictures: the kept copy at once (no wait for the server, so Home's picture is there
  // the moment you come back to it), quietly refreshed in the background for next time.
  if (url.pathname.includes("/data/pics/")) {
    e.respondWith(caches.open(DATA).then(async (c) => {
      const hit = await c.match(e.request);
      const fresh = fetch(e.request, { cache: "no-cache" }).then((res) => { if (res.ok) c.put(e.request, res.clone()); return res; });
      if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
      return fresh;
    }));
    return;
  }
  // Everything else: the network when online — always checking with the
  // server, never a stale browser copy, so updates show at once — else the copy kept.
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then((res) => {
    // (copied now: once the page starts reading res, a clone made later fails and nothing is kept)
    if (res.ok) { const copy = res.clone(); caches.open(APP).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
