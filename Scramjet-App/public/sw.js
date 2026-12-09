importScripts("/scram/scramjet.all.js");

const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();

// Keep the app's first-load recovery message, but let Scramjet initialize its
// own persisted controller configuration through loadConfig().
self.addEventListener("message", (event) => {
  if (event.data?.type === "noxveil:claim-client") {
    event.waitUntil(self.clients.claim());
  }
});

async function handleRequest(event) {
  const url = new URL(event.request.url);

  console.log("[NOXED DEBUG]", {
    url: url.href,
    pathname: url.pathname,
    mode: event.request.mode,
    destination: event.request.destination
  });

  const isScramjetRequest =
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/scramjet/") ||
      url.pathname.startsWith("/scram/scramjet.wasm.wasm"));

  if (!isScramjetRequest) return fetch(event.request);

  try {
    // This is the initialization sequence used by the official Scramjet demo.
    // Do not assign scramjet.config manually: loadConfig() also initializes
    // the worker's internal runtime state used by route() and fetch().
    await scramjet.loadConfig();

    if (scramjet.route(event)) {
      return await scramjet.fetch(event);
    }

    return fetch(event.request);
  } catch (error) {
    console.error("[NOXED SCRAMJET ERROR]", {
      url: url.href,
      message: error?.message,
      stack: error?.stack
    });

    const details = [
      "Scramjet proxy request failed",
      `URL: ${url.href}`,
      `Error: ${error?.message || error}`,
      `Stack: ${error?.stack || "not available"}`
    ].join("\\n");

    return new Response(details, {
      status: 502,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store"
      }
    });
  }
}

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => event.respondWith(handleRequest(event)));
