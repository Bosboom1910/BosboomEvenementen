// Offline: de pagina en de foto's blijven bewaard; de evenementenlijst staat in localStorage
const SHELL = 'shell-v1', PHOTOS = 'photos-v1', PHOTO_LIMIT = 80;
const SHELL_FILES = ['./', 'index.html', 'parse.js', 'qr.svg'];

self.addEventListener('install', event => { event.waitUntil(caches.open(SHELL).then(cache => cache.addAll(SHELL_FILES))); self.skipWaiting(); });
self.addEventListener('activate', event => event.waitUntil(clients.claim()));

self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.hostname === 'docs.google.com') return;
  if (url.origin === location.origin) { // pagina: eerst netwerk (nieuwe versie), anders bewaarde kopie
    event.respondWith(fetch(request, { cache: 'no-cache' }).then(response => { const copy = response.clone(); caches.open(SHELL).then(cache => cache.put(request, copy)); return response; })
      .catch(() => caches.match(request, { ignoreSearch: true })));
  } else if (/(^|\.)(drive\.google\.com|googleusercontent\.com)$/.test(url.hostname)) { // foto: bewaarde kopie meteen, op de achtergrond verversen
    event.respondWith(caches.open(PHOTOS).then(async cache => {
      const cached = await cache.match(request);
      const update = fetch(request).then(async response => {
        if (response.ok || response.type === 'opaque') { await cache.put(request, response.clone()); const keys = await cache.keys(); keys.slice(0, Math.max(0, keys.length - PHOTO_LIMIT)).forEach(key => cache.delete(key)); }
        return response;
      }).catch(() => cached);
      event.waitUntil(update);
      return cached || update;
    }));
  }
});
