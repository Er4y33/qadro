"use client";

import { startTransition } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";

/**
 * Hata ekranı (app/error.tsx ve app/(tabs)/error.tsx). Ayrıntı kullanıcıya gösterilmez; kod, sunucu günlüğündeki kaydı bulmaya yarar.
 * "Tekrar Dene": router.refresh() veriyi sunucudan yeniden ister, reset() hata sınırını temizleyip sayfayı yeniden çizer.
 */
export function ErrorScreen({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center" role="alert">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-danger/15 text-danger">
        <TriangleAlert size={36} aria-hidden />
      </span>
      <h1 className="mt-5 text-2xl font-bold">Bir şeyler ters gitti</h1>
      <p className="mt-2 text-sm text-muted">Sayfa şu an yüklenemedi. Birazdan tekrar deneyebilirsin.</p>
      <p className="mt-1 text-xs text-muted">Hata kodu: {error.digest ?? "bilinmiyor"}</p>
      <button type="button" onClick={retry} className="mt-8 rounded-xl bg-primary px-8 py-3.5 font-bold text-on-primary shadow-lg shadow-primary/30">
        Tekrar Dene
      </button>
    </div>
  );
}
