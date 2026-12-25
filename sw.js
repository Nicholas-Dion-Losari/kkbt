// Keeps the door on the phone, so it opens without a signal. Orders never pass through here.
const SIMPAN = 'kkbt-4', INGAT = 'kkbt-ingat'; // INGAT: the link, so the reminder can ask how much there is to do
const ISI = ['./', 'index.html', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png'];

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SIMPAN).then(c => c.addAll(ISI))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== SIMPAN && x !== INGAT).map(x => caches.delete(x)))).then(() => self.clients.claim())));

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

// The morning reminder. The push itself is empty; the text is fetched here, with the key of this phone.
self.addEventListener('push', e => e.waitUntil((async () => {
  let teks = 'Buka aplikasi untuk melihat yang perlu dikerjakan hari ini';
  try {
    const l = await (await (await caches.open(INGAT)).match('ingat')).json(), batas = new AbortController(), jam = setTimeout(() => batas.abort(), 20000);
    const h = await (await fetch('https://script.google.com/macros/s/' + l.id + '/exec', { method: 'POST', body: JSON.stringify({ k: l.k, h: l.h, d: l.d, f: 'ingatkan' }), credentials: 'omit', signal: batas.signal })).json();
    clearTimeout(jam);
    if (h.ok && h.teks) teks = h.teks;
  } catch (err) { /* no signal: the general text is fine */ }
  await self.registration.showNotification('KKBT', { body: teks, icon: 'ikon-192.png', tag: 'kkbt', renotify: true });
})()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(w => { const x = w.find(y => y.url.startsWith(self.registration.scope)); return x ? x.focus() : self.clients.openWindow('./'); }));
});
