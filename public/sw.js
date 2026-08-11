// Service worker de Encuentra: entrega notificaciones push.
self.addEventListener("push", (event) => {
  let data = { title: "Encuentra", body: "", url: "/perfil" };
  try {
    const parsed = event.data?.json();
    if (parsed) data = { ...data, ...parsed };
  } catch {
    data.body = event.data?.text() ?? "";
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      data: { url: data.url },
      tag: "encuentra-notif",
      renotify: true,
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? "/perfil";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ("focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      return clients.openWindow(url);
    }),
  );
});
