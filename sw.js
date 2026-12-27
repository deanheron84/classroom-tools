// Lets the tools open with no internet. Online: always the newest page. Offline or very slow: the last copy saved.
// A new tool page needs adding to FILES. Change the number in CACHE if a file is removed or renamed.
const CACHE = "classroom-tools-1";
const FILES = ["./", "negative-numbers/", "images/negative-numbers.png", "images/icon-192.png", "manifest.webmanifest"];

self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));

self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(names => Promise.all(names.filter(n => n.startsWith("classroom-tools-") && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())
));

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then(res => {
      if (res.ok) e.waitUntil(cache.put(url.origin + url.pathname, res.clone()));
      return res;
    });
    if (!saved) return fresh;
    fresh.catch(() => {});
    // school wi-fi can hang rather than fail, so give up after 4 seconds
    return Promise.race([fresh.catch(() => saved), new Promise(r => setTimeout(r, 4000, saved))]);
  })());
});
