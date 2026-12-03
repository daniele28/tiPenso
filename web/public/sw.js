// Service Worker di tiPenso: riceve le notifiche Web Push e apre l'app al tocco.
// Niente cache delle pagine: così dopo ogni pubblicazione si vede subito la versione nuova.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "tiPenso", body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "tiPenso 💌";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      tag: data.tag, // i promemoria dello stesso messaggio sostituiscono la notifica precedente
      renotify: Boolean(data.tag),
      icon: "icons/icon-192.png",
      badge: "icons/icon-192.png",
      data: { url: data.url || self.registration.scope },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || self.registration.scope;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if (client.url.startsWith(self.registration.scope) && "focus" in client) return client.focus();
      }
      return self.clients.openWindow(url);
    })(),
  );
});
