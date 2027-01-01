"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarX, CircleCheck, Crown, Hourglass, MessageSquare, UserCheck, X } from "lucide-react";
import type { Sport } from "@/lib/types";
import { ConfirmDialog } from "./ConfirmDialog";

/**
 * Maç detayının alt çubuğu: Katıl / Ayrıl / İstek gönder / İstekleri Yönet / İptal Et (organizatör).
 * İstekler REST API'ye gider; başarılı olunca sayfa sunucudan yeniden çizilir (router.refresh).
 * Onaylı katılımlı maçta POST 202 Accepted döner: istek organizatöre iletilmiştir.
 */
export function MatchActions({
  matchId,
  sport,
  joined,
  isOrganizer,
  full,
  levelError,
  started,
  requiresApproval,
  requestStatus,
  pendingRequests,
}: {
  matchId: string;
  sport: Sport;
  joined: boolean;
  isOrganizer: boolean;
  full: boolean;
  /** Oyuncunun seviyesi yetmiyorsa gösterilecek açıklama */
  levelError: string | null;
  /** Maç başladıysa kadro kilitlidir: katılma ve ayrılma düğmeleri görünmez */
  started: boolean;
  requiresApproval: boolean;
  requestStatus: "pending" | "approved" | "declined" | null;
  /** Organizatör için bekleyen istek sayısı */
  pendingRequests: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  /** Ayrıl (kadrodaki oyuncu) ya da İptal Et (organizatör) onayı bekleniyor */
  const [confirming, setConfirming] = useState(false);

  const call = (method: "POST" | "DELETE") =>
    startTransition(async () => {
      setError(null);
      const res = await fetch(`/api/matches/${matchId}/participants`, { method });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? "Bir şeyler ters gitti.");
      }
      router.refresh();
    });

  const cancelMatch = () =>
    startTransition(async () => {
      setError(null);
      const res = await fetch(`/api/matches/${matchId}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/");
        router.refresh();
        return;
      }
      setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Maç iptal edilemedi.");
    });

  return (
    // Telefonda ekranın altına sabit; masaüstünde sağ kolonun sonunda normal akışta
    <div className="fixed bottom-0 left-1/2 w-full max-w-[430px] -translate-x-1/2 border-t border-line bg-bg/95 px-5 pt-3 pb-6 backdrop-blur lg:static lg:mt-8 lg:max-w-none lg:translate-x-0 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
      {error && <p className="mb-2 text-center text-xs font-semibold text-danger">{error}</p>}
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        {...(isOrganizer
          ? {
              title: "Maç iptal edilsin mi?",
              description: "Maç silinir ve kadrodaki herkese bildirim gider. Bu işlem geri alınamaz.",
              confirmLabel: "Maçı İptal Et",
              onConfirm: cancelMatch,
            }
          : {
              title: "Kadrodan ayrılıyor musun?",
              description: "Yerin başka oyunculara açılır.",
              confirmLabel: "Ayrıl",
              onConfirm: () => call("DELETE"),
            })}
      />

      {isOrganizer && (
        <Link
          href={`/mac/${matchId}/istekler`}
          className="mb-3 flex items-center justify-center gap-2 rounded-xl border border-line bg-surface py-3 text-sm font-semibold"
        >
          <UserCheck size={16} className="text-primary" />
          {requiresApproval ? "İstekleri Yönet" : "Kadroyu Yönet"}
          {pendingRequests > 0 && (
            <span className="rounded-full bg-warning px-1.5 text-[11px] font-bold text-white">{pendingRequests}</span>
          )}
        </Link>
      )}

      {joined ? (
        <>
          <p className="mb-2 flex items-center justify-center gap-1 text-xs font-semibold text-success">
            {isOrganizer ? (
              <>
                <Crown size={14} /> Bu maçın organizatörüsün
              </>
            ) : (
              <>
                <CircleCheck size={14} /> Kadrodasın!
              </>
            )}
          </p>
          <div className="flex gap-3">
            <Link
              href={`/sohbetler/${matchId}`}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-3.5 font-semibold text-on-primary"
            >
              <MessageSquare size={18} /> Takım Sohbeti
            </Link>
            {!isOrganizer && !started && (
              <button
                type="button"
                disabled={pending}
                onClick={() => setConfirming(true)}
                className="flex w-16 flex-col items-center justify-center rounded-xl border border-danger/40 bg-danger/10 text-[10px] font-semibold text-danger disabled:opacity-50"
              >
                <X size={18} /> Ayrıl
              </button>
            )}
            {isOrganizer && !started && (
              <button
                type="button"
                disabled={pending}
                onClick={() => setConfirming(true)}
                className="flex w-16 flex-col items-center justify-center rounded-xl border border-danger/40 bg-danger/10 text-[10px] font-semibold text-danger disabled:opacity-50"
              >
                <CalendarX size={18} /> İptal Et
              </button>
            )}
          </div>
        </>
      ) : started ? (
        <p className="rounded-xl border border-line py-3.5 text-center font-semibold text-muted">Maç başladı, kadro kapandı</p>
      ) : requestStatus === "pending" ? (
        <>
          <p className="mb-2 flex items-center justify-center gap-1 text-xs font-semibold text-warning">
            <Hourglass size={14} /> İsteğin organizatörün onayını bekliyor
          </p>
          <button
            type="button"
            disabled={pending}
            onClick={() => call("DELETE")}
            className="w-full rounded-xl border border-line py-3.5 font-semibold text-muted disabled:opacity-50"
          >
            İsteği Geri Çek
          </button>
        </>
      ) : requestStatus === "declined" ? (
        <p className="rounded-xl border border-line py-3.5 text-center text-sm font-semibold text-muted">
          Organizatör bu maç için isteğini kabul etmedi
        </p>
      ) : full ? (
        <p className="rounded-xl border border-line py-3.5 text-center font-semibold text-muted">Kadro dolu</p>
      ) : levelError ? (
        <p className="rounded-xl border border-line py-3.5 text-center text-sm font-semibold text-muted">{levelError}</p>
      ) : (
        // Her branşta önce sahada/kortta bir yer seçilir (src/lib/courts.ts)
        <Link
          href={`/mac/${matchId}/dizilim`}
          className="block rounded-xl bg-primary py-3.5 text-center font-semibold text-on-primary shadow-lg shadow-primary/30"
        >
          {requiresApproval ? "Mevki Seç ve İstek Gönder" : sport === "tenis" ? "Korttaki Yerini Seç" : "Maça Katıl"}
        </Link>
      )}
    </div>
  );
}
