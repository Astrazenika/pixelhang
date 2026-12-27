/* PixelHang homepage: retire the old service worker that used to live at the site root (before the app moved to /app/).
   It deletes the old caches, unregisters itself and reloads open pages once, so everyone gets the new homepage.
   The app itself keeps its own service worker at /app/sw.js. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('pixelhang-')).map(k => caches.delete(k)));
    await self.registration.unregister();
    const list = await self.clients.matchAll({ type: 'window' });
    list.forEach(c => { try { c.navigate(c.url); } catch (err) { /* ignore */ } });
  })());
});
