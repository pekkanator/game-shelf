// Keeps the site on the phone so it opens without signal. With signal, the live version always wins.
const CACHE = 'game-shelf', FILES = /*FILES*/[];
const slow = ms => new Promise((_, no) => setTimeout(no, ms));
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request, url = new URL(q.url);
  if (q.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const key = url.origin + url.pathname;   // ?game=... is the same page
  const live = fetch(q).then(async r => { if (r.ok && !r.redirected) await (await caches.open(CACHE)).put(key, r.clone()); return r; });
  e.waitUntil(live.catch(() => {}));
  // On a weak signal, show the saved copy after three seconds rather than a blank screen.
  e.respondWith(Promise.race([live, slow(3000)]).catch(async () => await caches.match(key) || live));
});
