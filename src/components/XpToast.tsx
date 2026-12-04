"use client";

import { useEffect, useRef, useState } from "react";
import { Zap } from "lucide-react";
import { cn } from "./ui";

/** Bildirimin ekranda kalma süresi (ms) */
export const XP_TOAST_DURATION_MS = 3000;
/** Çıkış animasyonunun süresi (ms); onClose bu süre bittikten sonra çağrılır */
const EXIT_MS = 300;

/** 40 → "+40 XP", 1446 → "+1.446 XP" (Türkçe binlik ayracı) */
export function formatXp(amount: number) {
  const value = Math.max(0, Math.round(amount));
  return `+${value.toLocaleString("tr-TR")} XP`;
}

/**
 * XP kazanınca çıkan kısa bildirim (toast).
 * Şimdilik props ile çalışır; puan geçmişi bitince gerçek veriye bağlanacak.
 *
 * Örnek: <XpToast amount={40} reason="S.O.S yanıtı" onClose={() => setToast(null)} />
 *
 * - Ekranın üstünde çıkar: alttaki menü, demo rehberi ve "Katıl" gibi sabit butonlarla çakışmaz.
 * - Renk seçili branşın ana rengidir (bg-primary / text-primary), yeni renk yok.
 * - Kendiliğinden kapanır; "hareketi azalt" açıksa kayma animasyonu olmadan görünür.
 */
export function XpToast({
  amount,
  reason,
  onClose,
  duration = XP_TOAST_DURATION_MS,
}: {
  amount: number;
  reason?: string;
  onClose?: () => void;
  duration?: number;
}) {
  const [visible, setVisible] = useState(false);

  /* onClose'u ref'te tutuyoruz: üst bileşen her çizimde yeni bir fonksiyon verse bile sayaç baştan başlamaz */
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    /* Bir kare bekleyip görünür yapıyoruz ki giriş animasyonu çalışsın */
    const enter = requestAnimationFrame(() => setVisible(true));
    const hide = setTimeout(() => setVisible(false), duration);
    const close = setTimeout(() => onCloseRef.current?.(), duration + EXIT_MS);
    return () => {
      cancelAnimationFrame(enter);
      clearTimeout(hide);
      clearTimeout(close);
    };
  }, [duration]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        /* Telefon: üstte ortada, uygulama kolonu genişliğinde. Masaüstü: sağ üst köşe */
        "pointer-events-none fixed inset-x-4 top-[calc(1rem+env(safe-area-inset-top,0px))] z-50 mx-auto max-w-[398px]",
        "lg:inset-x-auto lg:top-6 lg:right-6 lg:mx-0 lg:w-80",
        "transition duration-300 ease-out motion-reduce:transition-none",
        visible ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0",
      )}
    >
      <div className="flex items-center gap-3 rounded-2xl border border-primary/60 bg-surface p-3 shadow-2xl shadow-black/30">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary shadow-[0_0_20px] shadow-primary/50">
          <Zap size={20} fill="currentColor" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-lg leading-tight font-extrabold text-primary">{formatXp(amount)}</p>
          {reason && <p className="truncate text-xs text-muted">{reason}</p>}
        </div>
      </div>
    </div>
  );
}
