importScripts("/scram/scramjet.all.js");

const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();

self.addEventListener("message", (event) => {
  if (event.data?.type === "noxveil:claim-client") {
    event.waitUntil(self.clients.claim());
  }
});

async function handleRequest(event) {
  try {
    // Match Scramjet's upstream flow: let Scramjet inspect every request.
    await scramjet.loadConfig();

    if (scramjet.route(event)) {
      return await scramjet.fetch(event);
    }

    return await fetch(event.request);
  } catch (error) {
    console.error("[NOXED SCRAMJET ERROR]", {
      url: event.request.url,
      message: error?.message,
      stack: error?.stack
    });

    return new Response(
      `NOXED could not process this browser request.\nURL: ${event.request.url}\nError: ${error?.message || error}`,
      {
        status: 502,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store"
        }
      }
    );
  }
}

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => event.respondWith(handleRequest(event)));
