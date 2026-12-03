/*
 * Qadro service worker (src/components/ServiceWorkerRegister.tsx kaydeder).
 *
 * Amaç: Android uygulaması (TWA) ve "Ana ekrana ekle" ile kurulan PWA, internet yokken
 * tarayıcının hata sayfası yerine Qadro'nun kendi /offline ekranını göstersin.
 * Google Play, TWA uygulamalarında çevrimdışı açılışta bir yedek ekran bekler.
 *
 * Bilinçli olarak YAPMADIKLARI:
 * - Sayfaları ve API yanıtlarını (/api/...) önbelleğe almaz. Maç, kadro ve puan bilgisi her zaman sunucudan
 *   güncel gelir; eski veri gösterilmez.
 * - Giriş çerezine ya da kişisel veriye dokunmaz.
 *
 * Önbelleğe aldıkları: /offline sayfası, onun JS/CSS dosyaları ve uygulama simgeleri.
 * /_next/static altındaki dosyaların adı içeriklerinin özetini taşır (değişmez), bu yüzden önbellekten verilmesi güvenlidir.
 */
const VERSION = "qadro-v1";
const OFFLINE_URL = "/offline";
const SHELL = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION);
      await cache.addAll(SHELL);
      // /offline sayfasının kullandığı JS ve CSS dosyalarını da al: çevrimdışıyken sayfa stilli görünsün
      const html = await (await cache.match(OFFLINE_URL)).text();
      const assets = [...new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) ?? [])];
      await cache.addAll(assets);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Eski sürümün önbelleğini sil
      for (const key of await caches.keys()) if (key !== VERSION) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Sayfa açılışı: her zaman ağ. Ağ yoksa /offline.
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(async () => (await caches.match(OFFLINE_URL)) ?? Response.error()));
    return;
  }

  // Değişmez derleme dosyaları: önce önbellek, yoksa ağ (ve önbelleğe ekle)
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ??
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put(request, copy));
            }
            return res;
          }),
      ),
    );
  }
  // Diğer her şey (API dahil) service worker'a uğramadan doğrudan ağa gider.
});
