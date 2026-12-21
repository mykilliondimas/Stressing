const CACHE = "esa-rosette-v8";
const ASSETS = [
  "./", "./index.html", "./styles.css", "./manifest.json", "./icon.svg",
  "./src/app.js", "./src/stress.js", "./src/rosette.js",
  "./src/mohrSvg.js", "./src/elementSvg.js", "./src/rosetteSvg.js"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  event.respondWith(fetch(event.request).then(response => {
    if (!response.ok || new URL(event.request.url).origin !== self.location.origin) return response;
    return caches.open(CACHE).then(cache => cache.put(event.request, response.clone()))
      .then(() => response, () => response);
  }).catch(error => caches.match(event.request).then(cached => {
    if (cached) return cached;
    throw error;
  })));
});
