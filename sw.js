// Lull Water, by WikyWiky Studios. Keeps a copy of the game on the phone so it opens with no signal.
// With a signal you always get the newest version. Lives next to index.html.
const CACHE = 'lull-water-1', HOME = new URL('./', self.location).href, ICON = new URL('./apple-touch-icon.png', self.location).href;
const good = (r) => r && r.ok && !r.redirected && r.type === 'basic';

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE), page = await fetch(HOME, { cache: 'no-cache' });
  if (!good(page)) throw new Error('page not available');
  await c.put(HOME, page);
  try { const i = await fetch(ICON); if (good(i)) await c.put(ICON, i); } catch {}
  await self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('lull-water-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const { request } = e, url = request.url.split(/[?#]/)[0];
  if (request.method !== 'GET') return;
  if (url === HOME || url === HOME + 'index.html') {
    const net = fetch(HOME, { cache: 'no-cache' }).then(async (r) => { if (good(r)) await (await caches.open(CACHE)).put(HOME, r.clone()); return r; });
    e.waitUntil(net.catch(() => {}));
    e.respondWith((async () => {
      const kept = await caches.match(HOME);
      if (!kept) return net;
      // a weak signal should not leave you staring at a blank page
      const slow = new Promise((ok) => setTimeout(() => ok(null), 3000)), r = await Promise.race([net.catch(() => null), slow]);
      return good(r) ? r : kept;
    })());
  } else if (url === ICON) e.respondWith(caches.match(ICON).then((r) => r || fetch(request)));
});
