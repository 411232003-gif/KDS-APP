/* Dursel service worker — caches the app shell only.
   Private data (Firestore/Supabase media/chat) is NEVER cached. */
const CACHE = "famora-shell-v1";
const SHELL = ["/offline.html", "/manifest.webmanifest", "/icons/icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Push FCM masuk walau aplikasi tertutup → tampilkan bubble.
self.addEventListener("push", (e) => {
  if (!e.data) return;
  let d = {};
  try { d = e.data.json(); } catch { try { d = { title: e.data.text() }; } catch {} }
  const n = (d.notification ?? {});
  const data = (d.data ?? {});
  e.waitUntil(
    self.registration.showNotification(n.title ?? data.title ?? "Dursel", {
      body: n.body ?? data.body ?? "",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-badge.png",
      tag: data.tag ?? "dursel-fcm",
      data: { link: data.link ?? "/notifications" },
    })
  );
});

// Klik notifikasi bubble → fokuskan aplikasi yang sudah terbuka, atau buka tautannya.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const link = (e.notification.data && e.notification.data.link) || "/notifications";
  e.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => {
        for (const c of list) {
          if ("focus" in c) {
            c.navigate(link).catch(() => {});
            return c.focus();
          }
        }
        return clients.openWindow(link);
      })
  );
});

const PRIVATE = /firestore|firebase|googleapis|supabase|livekit|socket|\/api\//i;

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || PRIVATE.test(url.href)) return;

  // navigations → network first, offline fallback
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request).catch(() => caches.match("/offline.html"))
    );
    return;
  }
  // static public assets → cache first (icons, manifest only)
  if (url.origin === location.origin && /^\/(icons|manifest|offline)/.test(url.pathname)) {
    e.respondWith(
      caches.match(e.request).then(
        (hit) => hit || fetch(e.request).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
          return res;
        })
      )
    );
  }
});
