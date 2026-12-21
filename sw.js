// Cipher's offline worker. Network first, so a reload always shows the newest app;
// the cache keeps every file so the chamber opens with no connection.
const VERSION = 'cipher-2026-12-21c';
const FILES = ['./', './index.html', './manifest.webmanifest', './app/art.js', './app/benches/adfgvx.js', './app/benches/codebook.js', './app/benches/enigma.js', './app/benches/nomenclator.js', './app/benches/playfair.js', './app/benches/scytale.js', './app/benches/shift.js', './app/benches/substitution.js', './app/benches/venona.js', './app/benches/vigenere.js', './app/chapters.js', './app/corpus.js', './app/crypto.js', './app/english.js', './app/kit.js', './app/main.js', './app/store.js', './app/styles.css', './app/util.js', './app/words.js', './app/workshop.js', './icons/apple-touch-icon.png', './icons/favicon-64.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon.svg', './icons/maskable-512.png', './icons/maskable.svg', './fonts/outfit-latin-ext-wght-normal.woff2', './fonts/outfit-latin-wght-normal.woff2', './fonts/plexmono-400.woff2', './fonts/plexmono-500.woff2'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== VERSION) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: 'no-cache' });
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {}); }
      return res;
    } catch (err) {
      const cache = await caches.open(VERSION);
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') { const page = await cache.match('./index.html'); if (page) return page; }
      throw err;
    }
  })());
});
