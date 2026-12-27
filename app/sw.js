/* PixelHang service worker (v75).
   - App shell (the page, manifest, icons) is cached on install, so PixelHang opens even without internet.
   - Pages: network first, cache as fallback, then a small offline card.
   - Other same-origin files: cache first. Cross-origin requests (fonts, Firebase, WebRTC) are not touched.
   [FIREBASE] For push while the app is closed, add firebase-messaging-sw.js (FCM) and import it here. */
const VERSION = 'pixelhang-v88';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png'];
const OFFLINE = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>PixelHang · offline</title><style>html,body{height:100%;margin:0;background:#1e1f22;color:#f2f3f5;font:16px system-ui,sans-serif;display:grid;place-items:center}
.c{max-width:320px;padding:24px;text-align:center;background:#2b2d31;box-shadow:0 -2px 0 #3f4147,0 2px 0 #3f4147,-2px 0 #3f4147,2px 0 #3f4147}
.i{font-size:44px;image-rendering:pixelated}h1{font-size:20px;margin:12px 0 6px}p{color:#b5bac1;font-size:14px;line-height:1.5}
button{margin-top:12px;font:600 14px system-ui;background:#eba574;color:#1e1f22;border:0;padding:10px 18px;cursor:pointer}</style>
<div class="c"><div class="i">📡</div><h1>You're offline</h1><p>PixelHang needs the internet for rooms, chat and trades. Check your connection and try again.</p>
<button onclick="location.reload()">Try again</button></div></html>`;
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res; })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html')).then(r => r || new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))));
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return res; })));
});
// tapping a system notification focuses (or opens) PixelHang
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
