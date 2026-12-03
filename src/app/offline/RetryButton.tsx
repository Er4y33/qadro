"use client";

/** Bağlantı gelince ana sayfayı yeniden yükler (sayfa ağdan gelir, service worker yalnızca ağ yoksa /offline gösterir) */
export function RetryButton() {
  return (
    <button
      type="button"
      onClick={() => window.location.assign("/")}
      className="mt-8 w-full max-w-xs rounded-xl bg-primary py-3.5 font-semibold text-on-primary shadow-lg shadow-primary/30"
    >
      Tekrar dene
    </button>
  );
}
