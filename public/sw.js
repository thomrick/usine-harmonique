/*
 * Service worker de L'Usine Harmonique : le jeu fonctionne hors ligne une fois installé.
 * - Pages : réseau d'abord (une nouvelle version publiée est prise aussitôt), cache en secours.
 * - Fichiers (scripts, styles, icônes ; les noms des scripts changent à chaque version) : cache d'abord.
 * Changer CACHE à chaque évolution de cette stratégie.
 */
const CACHE = "usine-harmonique-v1";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

const store = async (request, response) => {
  if (response.ok && new URL(request.url).origin === self.location.origin) {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone());
  }
  return response;
};

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => store(request, response))
        .catch(async () => (await caches.match(request)) ?? (await caches.match("./index.html"))),
    );
    return;
  }
  event.respondWith(caches.match(request).then((cached) => cached ?? fetch(request).then((response) => store(request, response))));
});
