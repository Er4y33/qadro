"use client";

import { useEffect } from "react";

/**
 * Service worker'ı (public/sw.js) kaydeder: internet yokken /offline ekranı gösterilir.
 * Yalnızca canlı derlemede çalışır; geliştirme sunucusunda (npm run dev) önbellek kafa karıştırmasın diye kapalıdır.
 * Kayıt sayfa yüklendikten sonra yapılır, ilk açılışı yavaşlatmaz.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => navigator.serviceWorker.register("/sw.js").catch(() => {});
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}
