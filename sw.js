const CACHE_NAME = 'sunlit-parlor-v2-4';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './manifest.json',
  './lib/three.module.js',
  './js/sound.js',
  './js/storage.js',
  './js/cardui.js',
  './js/jigsaw2d.js',
  './js/cube3d.js',
  './js/mahjong.js',
  './js/jacks3d.js',
  './js/memory.js',
  './js/wordsearch.js',
  './js/solitaire.js',
  './js/freecell.js',
  './js/spider.js',
  './js/crossword.js',
  './js/sudoku.js',
  './js/cryptogram.js',
  './js/app.js',
  './img/cottage.jpg',
  './img/birds.jpg',
  './img/lighthouse.jpg',
  './img/tabby.jpg',
  './img/butterflies.jpg',
  './img/sunflowers.jpg',
  './img/venice.jpg',
  './img/bridge.jpg',
  './img/gazebo.jpg',
  './img/barn.jpg',
  './img/hummingbirds.jpg',
  './img/quilt.jpg',
  './img/apple-touch-icon.png',
  './img/icon-192.png',
  './img/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((cached) =>
      cached || fetch(e.request).then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
        }
        return resp;
      }).catch(() => cached)
    )
  );
});
