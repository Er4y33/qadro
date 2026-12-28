"use client"; // hata sınırları istemci bileşenidir

import { ErrorScreen } from "@/components/ErrorScreen";

/** Sekmelerdeki hata ekranı: yalnızca sayfa içeriği değişir, alt menü yerinde kalır. */
export default function TabsError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorScreen {...props} />;
}
