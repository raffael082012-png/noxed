importScripts("/scram/scramjet.all.js");

const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();

let configReady = false;
let configPromise = null;

function loadScramjetConfig() {
  if (!configPromise) {
    configPromise = scramjet.loadConfig().then(() => {
      configReady = true;
    }).catch((error) => {
      configPromise = null;
      throw error;
    });
  }
  return configPromise;
}

// Load configuration once during activation, not on every network request.
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    await loadScramjetConfig();
    await self.clients.claim();
  })());
});

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

// Scramjet 1.x expects route() to be checked synchronously in the fetch
// event, then fetch() to handle only requests that belong to its prefix.
// Do not wrap every site request in a custom async fetch handler.
self.addEventListener("fetch", (event) => {
  if (!configReady) {
    event.respondWith(loadScramjetConfig().then(() => {
      if (scramjet.route(event)) return scramjet.fetch(event);
      return fetch(event.request);
    }).catch((error) => {
      console.error("[NOXED] Scramjet config failed:", error);
      return Response.error();
    }));
    return;
  }

  if (scramjet.route(event)) {
    event.respondWith(scramjet.fetch(event));
  }
});
