"use strict";

async function registerSW() {
  if (!("serviceWorker" in navigator)) {
    throw new Error("This browser does not support service workers.");
  }

  const registration = await navigator.serviceWorker.register(
    "/sw.js?v=noxveil-controller-claim-20261214-4",
    { scope: "/", updateViaCache: "none" }
  );

  await registration.update().catch(() => {});
  await navigator.serviceWorker.ready;

  // The newly activated worker calls clients.claim(). Wait until it actually
  // controls this document before Scramjet starts navigating frames.
  if (!navigator.serviceWorker.controller) {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        navigator.serviceWorker.removeEventListener("controllerchange", onChange);
        reject(new Error("The service worker registered but did not take control of this page. Reload NOXED once and try again."));
      }, 12000);

      function onChange() {
        if (!navigator.serviceWorker.controller) return;
        clearTimeout(timeout);
        navigator.serviceWorker.removeEventListener("controllerchange", onChange);
        resolve();
      }

      navigator.serviceWorker.addEventListener("controllerchange", onChange);
      onChange();
    });
  }

  return registration;
}
