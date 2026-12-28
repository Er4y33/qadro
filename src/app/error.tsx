"use client"; // hata sınırları istemci bileşenidir

import { ErrorScreen } from "@/components/ErrorScreen";

/** Kök hata ekranı: alt klasörlerde yakalanmayan bütün sayfa hataları buraya gelir. */
export default function AppError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorScreen {...props} />;
}
