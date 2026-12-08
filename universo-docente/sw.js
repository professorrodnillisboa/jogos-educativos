const CACHE_NAME = 'universo-funcoes-v2';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './main.js',
  './manifest.json',
  './icon-512.png',
  './assets/teacher.png',
  './assets/teacher_walk.png',
  './assets/student.png',
  './assets/student_walk.png',
  './assets/coordinator.png',
  './assets/boss.png',
  './assets/report.png',
  './assets/tile.png',
  './assets/book.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting(); // Force activate new SW
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    })
  );
});

// Network first, fallback to cache strategy
self.addEventListener('fetch', (event) => {
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});
