const CACHE_NAME = 'studio-pro-v25';

const ASSETS = [
  './',
  './landing.html',
  './index.html',
  './about.html',
  './privacy.html',
  './terms.html',
  './manifest.json',
  './studio-upgrades.js',
  './classic-news-layout.js',
  './assets/classic-news-blue.png',
  './assets/classic-news-red.png'
];

// इंस्टॉल: नई फ़ाइलें कैश करें और तुरंत एक्टिव हों
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// एक्टिवेट: पुराने कैश (जैसे studio-pro-v23) साफ़ करें
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// फ़ेच: Network-First (ताकि हमेशा ताज़ा अपडेट लोड हो)
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // केवल अपनी साइट की GET रिक्वेस्ट हैंडल करें (WebRTC / API / बाहरी CDN छोड़ दें)
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) {
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((cached) => cached || caches.match(req, { ignoreSearch: true }))
      )
  );
});
