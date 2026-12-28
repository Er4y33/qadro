"use client";

import { useEffect, useRef, useState } from "react";
import type { BadgeDefinition } from "@/lib/badges";
import { BADGE_ICONS } from "./BadgeGrid";
import { cn } from "./ui";

/**
 * Yeni bir rozet açılınca çıkan pencere.
 * LevelUpDialog ile aynı iskelet (yerleşik <dialog>, büyüyerek açılma, "Devam" düğmesi): iki kutlama aynı aileden görünür.
 * Rozet dairesi sarıdır (warning): profildeki BadgeGrid kazanılmış rozetleri de bu renkte gösterir.
 * Şimdilik props ile çalışır; rozetler veritabanına taşınınca gerçek veriye bağlanacak.
 *
 * Örnek: <BadgeUnlocked open={open} badge={BADGES[2]} onClose={() => setOpen(false)} />
 */
export function BadgeUnlocked({
  open,
  badge,
  onClose,
}: {
  open: boolean;
  badge: Pick<BadgeDefinition, "name" | "description" | "icon">;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [shown, setShown] = useState(false);
  const Icon = BADGE_ICONS[badge.icon];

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
      aria-labelledby="badge-unlocked-title"
      aria-describedby="badge-unlocked-desc"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-warning/50 bg-surface p-0 text-fg backdrop:bg-black/70"
    >
      <div
        className={cn(
          "flex flex-col items-center px-6 pt-8 pb-6 text-center",
          "transition duration-300 ease-out motion-reduce:transition-none",
          shown ? "scale-100 opacity-100" : "scale-90 opacity-0",
        )}
      >
        {/* Parlayan rozet ikonu */}
        <span className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-warning bg-warning/15 text-warning shadow-[0_0_48px] shadow-warning/50">
          <Icon size={44} aria-hidden />
        </span>

        <p className="mt-6 text-xs font-bold tracking-widest text-warning uppercase">Yeni rozet</p>
        <h2 id="badge-unlocked-title" className="mt-1 text-2xl font-extrabold">
          {badge.name}
        </h2>
        <p id="badge-unlocked-desc" className="mt-2 text-sm text-muted">
          {badge.description}
        </p>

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
