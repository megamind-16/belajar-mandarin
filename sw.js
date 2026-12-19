// Service worker: supaya modul bisa dipasang di HP dan dibuka tanpa internet.
// Halaman utama: ambil dari jaringan dulu (agar pelajaran baru langsung muncul), cadangan dari cache saat offline.
// File lain (ikon, manifest, font): dari cache dulu.
// Naikkan VERSI jika ikon atau manifest berubah.
const VERSI = 'mandarin-v1';
const INTI = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => c.addAll(INTI)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSI).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate' && url.origin === location.origin) {
    e.respondWith(
      fetch(req)
        .then(res => {
          const salin = res.clone();
          caches.open(VERSI).then(c => c.put('./index.html', salin));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin === location.origin || font) {
    e.respondWith(
      caches.match(req).then(ada => ada || fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') {
          const salin = res.clone();
          caches.open(VERSI).then(c => c.put(req, salin));
        }
        return res;
      }))
    );
  }
});
