"use client";

import { useEffect, useRef, useState } from "react";
import { levelFromXp } from "@/lib/gamification";
import { ProgressBar, cn } from "./ui";

/**
 * Seviye atlama penceresinde gösterilecek sayılar.
 * Seviye kuralı src/lib/gamification.ts'teki levelFromXp'ten gelir; burada yalnızca okunur.
 * Örnek: 1446 toplam XP → Seviye 4'ten 5'e, sonraki seviye için 0 / 878 XP.
 */
export function levelUpSummary(totalXp: number) {
  const { level, current, needed } = levelFromXp(Math.max(0, totalXp));
  return { from: Math.max(1, level - 1), to: level, current, needed, remaining: needed - current };
}

const fmt = (n: number) => n.toLocaleString("tr-TR");

/**
 * Seviye atlayınca açılan kutlama penceresi.
 * Toast'tan farklı olarak kendiliğinden kapanmaz: seviye atlamak nadir ve önemli bir an.
 * Şimdilik props ile çalışır; puan geçmişi bitince gerçek veriye bağlanacak.
 *
 * Örnek: <LevelUpDialog open={open} totalXp={1446} onClose={() => setOpen(false)} />
 *
 * Tarayıcının yerleşik <dialog> öğesi kullanılır (ReportDialog ile aynı yaklaşım):
 * odak yönetimi, Esc ile kapanma ve arka planın kararması hazır gelir.
 */
export function LevelUpDialog({ open, totalXp, onClose }: { open: boolean; totalXp: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [shown, setShown] = useState(false);
  const { from, to, current, needed, remaining } = levelUpSummary(totalXp);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
      /* Bir kare sonra görünür yapıyoruz ki büyüyerek açılma animasyonu çalışsın */
      const frame = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(frame);
    }
    if (dialog.open) dialog.close();
    setShown(false);
  }, [open]);

  return (
    <dialog
      ref={ref}
      /* Esc ya da "Devam" ile kapanınca tarayıcı close olayını bir kez verir */
      onClose={onClose}
      aria-labelledby="level-up-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-primary/50 bg-surface p-0 text-fg backdrop:bg-black/70"
    >
      <div
        className={cn(
          "flex flex-col items-center px-6 pt-8 pb-6 text-center",
          "transition duration-300 ease-out motion-reduce:transition-none",
          shown ? "scale-100 opacity-100" : "scale-90 opacity-0",
        )}
      >
        {/* Parlayan seviye rozeti */}
        <span className="flex h-24 w-24 items-center justify-center rounded-full bg-primary text-4xl font-extrabold text-on-primary shadow-[0_0_48px] shadow-primary/60 ring-8 ring-primary/20">
          {to}
        </span>

        <h2 id="level-up-title" className="mt-6 text-2xl font-extrabold">
          Seviye atladın!
        </h2>
        <p className="mt-1 text-sm text-muted">
          Seviye {from} <span aria-hidden>→</span> <span className="font-bold text-primary">Seviye {to}</span>
        </p>

        <div className="mt-6 w-full">
          <div className="mb-1.5 flex justify-between text-xs text-muted">
            <span>Seviye {to + 1} için</span>
            <span>
              {fmt(current)} / {fmt(needed)} XP
            </span>
          </div>
          <ProgressBar value={current} max={needed} tone="primary" />
          <p className="mt-2 text-xs text-muted">{fmt(remaining)} XP kaldı. Maçlara gelmeye devam!</p>
        </div>

        <button
          type="button"
          onClick={() => ref.current?.close()}
          className="mt-6 w-full rounded-xl bg-primary py-3 text-sm font-bold text-on-primary outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary"
          autoFocus
        >
          Devam
        </button>
      </div>
    </dialog>
  );
}
