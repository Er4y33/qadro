"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Flag, MoreHorizontal } from "lucide-react";
import { ReportDialog } from "./ReportDialog";

/**
 * Oyuncu profilinin (/oyuncu/[id]) sağ üstündeki ⋯ menüsü: "Oyuncuyu bildir" ve "Engelle / Engeli kaldır".
 * Yalnızca giriş yapmış ve başkasının profiline bakan oyuncuya gösterilir (sayfa bunu sunucuda belirler).
 * Engelleme: POST /api/blocks, kaldırma: DELETE /api/blocks?player=<id> (src/lib/safety.ts).
 */
export function PlayerSafetyMenu({ playerId, playerName, blocked: initialBlocked }: { playerId: string; playerName: string; blocked: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [blocked, setBlocked] = useState(initialBlocked);
  const [reporting, setReporting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Menünün dışına tıklanınca kapanır
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 2500);
    return () => clearTimeout(t);
  }, [message]);

  const toggleBlock = async () => {
    if (!blocked && !window.confirm(`${playerName} engellensin mi? Mesajlarını görmezsin ve senin maçlarına katılamaz.`)) return;
    setBusy(true);
    setOpen(false);
    const res = await fetch(blocked ? `/api/blocks?player=${encodeURIComponent(playerId)}` : "/api/blocks", {
      method: blocked ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: blocked ? undefined : JSON.stringify({ playerId }),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      setBlocked(!blocked);
      setMessage(blocked ? "Engel kaldırıldı." : "Oyuncu engellendi.");
      router.refresh();
    } else {
      setMessage("İşlem yapılamadı, tekrar dene.");
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        aria-label="Oyuncu seçenekleri"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        disabled={busy}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface"
      >
        <MoreHorizontal size={18} />
      </button>

      {open && (
        <div role="menu" className="absolute top-12 right-0 z-20 w-52 overflow-hidden rounded-2xl border border-line bg-surface text-sm shadow-xl">
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setReporting(true);
            }}
            className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-2"
          >
            <Flag size={16} className="text-danger" /> Oyuncuyu bildir
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={toggleBlock}
            className="flex w-full items-center gap-3 border-t border-line px-4 py-3 text-left hover:bg-surface-2"
          >
            <Ban size={16} className={blocked ? "text-muted" : "text-danger"} /> {blocked ? "Engeli kaldır" : "Engelle"}
          </button>
        </div>
      )}

      {message && (
        <p role="status" className="absolute top-12 right-0 z-10 w-max rounded-full bg-surface-2 px-3 py-1 text-xs">
          {message}
        </p>
      )}

      {reporting && <ReportDialog open onClose={() => setReporting(false)} target={{ targetId: playerId }} title={`${playerName} adlı oyuncuyu bildir`} />}
    </div>
  );
}
