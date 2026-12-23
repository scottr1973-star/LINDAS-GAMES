const CACHE_NAME = 'sunlit-parlor-v1';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './manifest.json',
  './lib/three.module.js',
  './js/sound.js',
  './js/jigsaw2d.js',
  './js/cube3d.js',
  './js/mahjong.js',
  './js/jacks3d.js',
  './js/memory.js',
  './js/wordsearch.js',
  './js/app.js',
  './img/cottage.jpg',
  './img/birds.jpg',
  './img/lighthouse.jpg',
  './img/tabby.jpg',
  './img/butterflies.jpg',
  './img/sunflowers.jpg',
  './img/apple-touch-icon.png',
  './img/icon-192.png',
  './img/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
