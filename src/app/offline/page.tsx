import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { RetryButton } from "./RetryButton";

export const metadata: Metadata = { title: "Bağlantı yok | Qadro" };

/**
 * /offline: internet yokken service worker'ın (public/sw.js) gösterdiği yedek ekran.
 * Statik (SSG): build anında üretilir, service worker kurulurken önbelleğe alınır.
 * Veritabanına ve oturuma dokunmaz; giriş gerektirmez (middleware PUBLIC_PATHS).
 */
export default function OfflinePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-8 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-2xl font-black text-on-primary">Q</span>
      <WifiOff size={36} className="mt-10 text-muted" aria-hidden />
      <h1 className="mt-4 text-2xl font-bold">Bağlantı yok</h1>
      <p className="mt-2 max-w-xs text-sm text-muted">
        Qadro&apos;ya ulaşmak için internet bağlantısı gerekiyor. Bağlantın gelince tekrar dene.
      </p>
      <RetryButton />
    </main>
  );
}
