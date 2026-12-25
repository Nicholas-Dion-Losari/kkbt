// Keeps the door on the phone, so it opens without a signal. Orders never pass through here.
const SIMPAN = 'kkbt-3';
const ISI = ['./', 'index.html', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png'];

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SIMPAN).then(c => c.addAll(ISI))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== SIMPAN).map(x => caches.delete(x)))).then(() => self.clients.claim())));

// Newest file first. No answer within 4 seconds: use the copy on the phone.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(SIMPAN), lama = await c.match(e.request, { ignoreSearch: true });
    const baru = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!lama) return baru;
    e.waitUntil(baru.catch(() => {}));
    return Promise.race([baru.catch(() => lama), new Promise(s => setTimeout(() => s(lama), 4000))]);
  })());
});
