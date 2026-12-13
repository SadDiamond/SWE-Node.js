const CACHE = 'close-enough-v3';
const FILES = [
  '/', '/endless.html', '/past.html', '/history.html', '/stats.html', '/account.html',
  '/styles.css', '/app.js', '/graph.js', '/theme.js', '/curves.js', '/katex/katex.min.js',
  '/fonts/patrick-hand.woff2', '/fonts/nunito-400.woff2', '/fonts/nunito-600.woff2', '/fonts/nunito-700.woff2', '/icon.svg', '/icon-dark.svg', '/icon-192.png', '/icon-512.png', '/icon-maskable.png',
  '/apple-touch-icon.png', '/manifest.json',
  '/media/how-to-play.webm', '/media/how-to-play.mp4', '/media/how-to-play.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith(fetch(event.request)
    .then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
      }
      return response;
    })
    .catch(() => caches.match(event.request, { ignoreSearch: true })
      .then((kept) => kept || caches.match('/'))));
});
