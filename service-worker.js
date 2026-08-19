const CACHE_NAME = "mm-belo-cache-v1";
const ASSETS_TO_CACHE = [
  "./index.html",
  "./listings.html",
  "./listing-detail.html",
  "./css/style.css",
  "./js/app.js",
  "./js/listings.js",
  "./js/supabase-client.js",
  "./manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});