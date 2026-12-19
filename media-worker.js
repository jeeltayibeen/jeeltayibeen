// Preserve seek requests when a reverse proxy removes Range.
self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const scope = self.registration.scope;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;
  const path = request.url.slice(scope.length);
  if (!/^(m\/v\/|collection\/(karaoke|magazines)\/)/.test(path)) return;
  const range = request.headers.get("Range");
  if (!range || !/^bytes=\d*-\d*$/.test(range)) return;
  const headers = new Headers(request.headers);
  headers.set("X-TV-Range", range);
  event.respondWith(
    fetch(request.url, {
      headers,
      mode: "same-origin",
      credentials: "same-origin",
      cache: "no-store",
      signal: request.signal,
    }),
  );
});
