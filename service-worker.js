const CACHE_NAME = 'addido-cache-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/style.css',
  '/script.js',
  '/manifest.json',
  '/assets/audios/button_click.mp3',
  '/assets/audios/bonus_claim.mp3',
  '/assets/audios/streak_up.mp3',
  '/assets/audios/task_complete.mp3',
  '/assets/gifs/points_50.gif',
  '/assets/gifs/points_100.gif',
  '/assets/gifs/task_complete.gif',
  '/icons/AddiDo_icon.png'
];

// Install event - cache files
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

// Activate event - clean old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keyList => 
      Promise.all(keyList.map(key => {
        if (key !== CACHE_NAME) {
          return caches.delete(key);
        }
      }))
    )
  );
});

// Fetch event - serve cached content when offline
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => response || fetch(event.request))
  );
});