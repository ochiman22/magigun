// バージョン付きの素材をまとめて保存し、HTMLと互換性のあるファイルを使う。
const CACHE = 'magigun-v9';
const scope = new URL(self.registration.scope);
const page = new URL('index.html', scope).href;
const assets = [
  'game.js?v=9', 'sprites.js?v=9', 'ui.css?v=9', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png',
].map(path => new URL(path, scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll([page, ...assets].map(url => new Request(url, {cache:'reload'}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('magigun-') && key !== CACHE).map(key => caches.delete(key)),
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET' || !request.url.startsWith(scope.href)) return;

  if (request.mode === 'navigate' && [scope.pathname, new URL(page).pathname].includes(new URL(request.url).pathname)) {
    event.respondWith(fetch(request, {cache:'no-cache'})
      .then(async response => {
        if (response.ok) return response;
        return await (await caches.open(CACHE)).match(page) || response;
      })
      .catch(async () => (await (await caches.open(CACHE)).match(page)) || Response.error()));
  } else if (assets.includes(request.url)) {
    event.respondWith(caches.open(CACHE).then(async cache => {
      const saved = await cache.match(request);
      if (saved) return saved;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    }));
  }
});
