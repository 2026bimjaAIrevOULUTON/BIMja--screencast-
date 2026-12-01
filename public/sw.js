// Keep the installable shell reachable when the home network loses internet.
const cacheName = 'bimja-screen-cast-shell-v1';
self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(['./offline.html'])));
    self.skipWaiting();
});
self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', (event) => {
    if (event.request.mode !== 'navigate' || new URL(event.request.url).origin !== self.location.origin) return;
    event.respondWith(fetch(event.request).catch(async () => (await caches.match('./offline.html')) || Response.error()));
});
