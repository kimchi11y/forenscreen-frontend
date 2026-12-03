// Receives photos shared to ForenScreen from the phone's Share menu.
//
// The manifest's share_target POSTs the picture to /share-target. A page
// cannot receive a POST body, so this worker keeps the file in a cache and
// sends the browser on to /share, which reads it back. Nothing is uploaded here.

const SHARE_CACHE = "forenscreen-share";
const SHARED_FILE = "/shared-file";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "POST" || url.pathname !== "/share-target") return;

  event.respondWith(
    (async () => {
      try {
        const form = await event.request.formData();
        const file = form.get("image");
        if (file instanceof File) {
          const cache = await caches.open(SHARE_CACHE);
          await cache.put(
            SHARED_FILE,
            new Response(file, {
              headers: {
                "Content-Type": file.type || "application/octet-stream",
                "X-File-Name": encodeURIComponent(file.name || "shared-image"),
              },
            }),
          );
        }
      } catch {
        // fall through: /share explains that nothing arrived
      }
      return Response.redirect("/share", 303);
    })(),
  );
});
