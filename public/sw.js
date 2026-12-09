self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) {
    return;
  }
  // Network-first pass-through so SSR auth & live POS/order state stay always fresh
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
