/* EggFlow Агент — service worker робочого місця агента.
 * Кешує оболонку застосунку й статичні ресурси, щоб PWA відкривався без мережі.
 * Дані DEMO зберігаються в IndexedDB браузера; черга операцій агента — у localStorage.
 */
const CACHE = "eggflow-agent-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("eggflow-agent-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Статика Next.js незмінна (хеш у назві) — спершу кеш.
  if (url.pathname.includes("/_next/static/")) {
    event.respondWith(
      caches.match(request).then((hit) => hit || fetch(request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(request, copy));
        return res;
      })),
    );
    return;
  }
  // Сторінки — спершу мережа, без неї — збережена копія.
  if (request.mode === "navigate" || request.headers.get("accept")?.includes("text/html") || url.pathname.endsWith(".txt")) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
          return res;
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match(request, { ignoreSearch: true }))),
    );
  }
});
