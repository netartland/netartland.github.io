// netart.land's service worker: keeps the hallway's own files on the device,
// so the installed app opens quickly, even offline. Artists' sites are never cached.
// "__BUILD__" is replaced with the build time on every deploy, so each deploy gets fresh files.

const CACHE = 'netartland-__BUILD__';
const SHELL = [
  './', 'index.html', 'about.html', 'info.html', 'home.js', 'news.js',
  'map.html', 'web.html', 'random/', 'badge.js', 'app.js', 'artist.html', 'artist.js', 'style.css', 'open-call.html', 'apply.html', 'update.html', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' skips the browser's own cache, so a new version always saves the newest files.
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('netartland-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Only netart.land's own files. Artists' hosted folders and other sites go straight to the network.
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/artists/')) return;

  // Pages and the list of artists: try the network first so new artists appear, fall back to the saved copy.
  const fresh = e.request.mode === 'navigate' || url.pathname.endsWith('/data.json');
  if (fresh) {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
          return res;
        })
        .catch(() => caches.match(e.request).then((r) => r || caches.match('about.html'))),
    );
    return;
  }

  // Everything else (scripts, styles, icons, profile pictures): the saved copy first,
  // and anything new is saved for next time.
  e.respondWith(
    caches.match(e.request).then((r) => r || fetch(e.request).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
      }
      return res;
    })),
  );
});
