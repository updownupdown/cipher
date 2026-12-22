// Cipher's offline worker. Cache first, so the app opens at once with or without a connection.
// VERSION is a hash of the files (scripts/sw-files.py); a new one makes phones fetch the new app.
const VERSION = 'cipher-d92af63b459f';
const FILES = ['./index.html', './manifest.webmanifest', './app/art.js', './app/benches/adfgvx.js', './app/benches/codebook.js', './app/benches/enigma.js', './app/benches/nomenclator.js', './app/benches/playfair.js', './app/benches/publickey.js', './app/benches/scytale.js', './app/benches/shift.js', './app/benches/substitution.js', './app/benches/syllables.js', './app/benches/venona.js', './app/benches/vigenere.js', './app/chapters.js', './app/corpus.js', './app/crypto.js', './app/debrief.js', './app/english.js', './app/kit.js', './app/main.js', './app/scenes.js', './app/sound.js', './app/store.js', './app/styles.css', './app/tryit.js', './app/unknown.js', './app/util.js', './app/vane.js', './app/words.js', './app/workshop.js', './icons/apple-touch-icon.png', './icons/favicon-64.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon.svg', './icons/maskable-512.png', './icons/maskable.svg', './fonts/outfit-latin-ext-wght-normal.woff2', './fonts/outfit-latin-wght-normal.woff2', './fonts/plexmono-400.woff2', './fonts/plexmono-500.woff2'];

// Fetch past the browser's own cache, so one version never mixes with files from another.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

// A new version waits for every page to close, or for the reader to tap Update.
self.addEventListener('message', (event) => { if (event.data === 'take-over') self.skipWaiting(); });

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== VERSION) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req.mode === 'navigate' ? './index.html' : req, { ignoreSearch: true });
    return hit || fetch(req);
  })());
});
