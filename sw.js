// Keeps the whole site on the visitor's device. Pages open from that copy at once, then the page asks for a
// refresh, which compares every file with the server and tells open tabs if something changed.
const SITE = 'site-1', EXTRAS = 'extras-1';
const FILES = ['./', 'style.css', 'app.js', 'search.js', ...['courses', 'routine', 'term', 'deadlines', 'notices', 'resources', 'teachers', 'guide', 'topics'].map(k => `data/${k}.json`)];
const ROOT = new URL('./', self.location).href, URLS = FILES.map(f => new URL(f, ROOT).href);
const HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'lh3.googleusercontent.com']; // Fonts and Drive thumbnails.

// All files are fetched before any is stored, so the copy never mixes a half-finished download with older files.
async function refresh() {
  const cache = await caches.open(SITE);
  const got = await Promise.all(URLS.map(async url => {
    const fresh = await fetch(url, { cache: 'no-cache' });
    if (!fresh.ok) throw new Error(`${fresh.status} ${url}`);
    const old = await cache.match(url), text = await fresh.clone().text();
    return { url, fresh, changed: !old || await old.text() !== text };
  }));
  const changed = got.filter(g => g.changed);
  await Promise.all(changed.map(g => cache.put(g.url, g.fresh)));
  return { data: changed.some(g => g.url.includes('/data/')), code: changed.some(g => !g.url.includes('/data/')) };
}

self.addEventListener('install', e => e.waitUntil((async () => {
  if (!await (await caches.open(SITE)).match(ROOT)) await refresh();
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const key of await caches.keys()) if (/^(site|extras)-/.test(key) && key !== SITE && key !== EXTRAS) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('message', e => {
  if (e.data !== 'refresh') return;
  e.waitUntil(refresh().then(async changed => {
    if (changed.data || changed.code) (await self.clients.matchAll()).forEach(c => c.postMessage(changed));
  }).catch(() => {})); // Offline: the stored copy stays.
});

const stored = async (name, key, request, e) => {
  const cache = await caches.open(name), hit = await cache.match(key, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) { const copy = res.clone(); e.waitUntil(cache.put(key, copy).catch(() => {})); }
  return res;
};
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url), key = (url.origin + url.pathname).replace(/\/index\.html$/, '/');
  if (URLS.includes(key)) e.respondWith(stored(SITE, key, e.request, e));
  else if (HOSTS.includes(url.hostname)) e.respondWith(stored(EXTRAS, url.href, e.request, e));
});
