const CACHE = "esa-rosette-v1";
const ASSETS = [
  "./", "./index.html", "./styles.css", "./manifest.json",
  "./src/app.js", "./src/stress.js", "./src/rosette.js",
  "./src/mohrSvg.js", "./src/elementSvg.js"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))));
});

self.addEventListener("fetch", event => {
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request)));
});
