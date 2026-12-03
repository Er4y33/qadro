"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { REPORT_REASONS } from "@/lib/report-reasons";

/**
 * "Bildir" penceresi: sebep seçimi + isteğe bağlı açıklama → POST /api/reports.
 * Tarayıcının yerleşik <dialog> öğesi kullanılır: odak yönetimi, Esc ile kapanma ve arka plan erişilebilirliği hazır gelir.
 * Mobilde alttan açılan sayfa (bottom sheet), masaüstünde ortada pencere gibi görünür.
 * target: { targetId } oyuncuyu, { messageId } bir mesajı bildirir.
 */
export function ReportDialog({
  open,
  onClose,
  target,
  title,
}: {
  open: boolean;
  onClose: () => void;
  target: { targetId: string } | { messageId: number };
  title: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setReason("");
      setNote("");
      setState("idle");
      setError(null);
      dialog.showModal();
    } else if (!open && dialog.open) dialog.close();
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason) return;
    setState("sending");
    setError(null);
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...target, reason, note }),
    }).catch(() => null);
    if (res?.status === 201) {
      setState("done");
      return;
    }
    const data = await res?.json().catch(() => ({}));
    setError(data?.error ?? "Bildirim gönderilemedi, tekrar dene.");
    setState("idle");
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="report-title"
      className="m-0 mt-auto w-full max-w-none rounded-t-3xl border border-line bg-surface p-0 text-fg backdrop:bg-black/60 sm:m-auto sm:max-w-md sm:rounded-3xl"
    >
      <div className="p-5">
        <div className="flex items-center justify-between">
          <h2 id="report-title" className="text-lg font-bold">{title}</h2>
          <button type="button" aria-label="Kapat" onClick={onClose} className="rounded-full p-1 text-muted">
            <X size={20} />
          </button>
        </div>

        {state === "done" ? (
          <div className="py-6 text-center">
            <p className="font-semibold">Teşekkürler, bildirimin alındı.</p>
            <p className="mt-1 text-sm text-muted">Ekibimiz inceleyecek. Bu oyuncuyu görmek istemiyorsan profilinden engelleyebilirsin.</p>
            <button type="button" onClick={onClose} className="mt-5 w-full rounded-xl bg-primary py-3 font-semibold text-on-primary">
              Tamam
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-4">
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm text-muted">Sebep seç</legend>
              {REPORT_REASONS.map((r) => (
                <label
                  key={r.id}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm has-[:checked]:border-primary"
                >
                  <input type="radio" name="reason" value={r.id} checked={reason === r.id} onChange={() => setReason(r.id)} className="accent-primary" />
                  {r.label}
                </label>
              ))}
            </fieldset>
            <label className="block">
              <span className="mb-2 block text-sm text-muted">Açıklama (isteğe bağlı)</span>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value.slice(0, 300))}
                rows={3}
                maxLength={300}
                className="w-full rounded-xl border border-line bg-bg px-4 py-3 text-sm outline-none focus:border-primary"
              />
            </label>
            {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
            <button
              type="submit"
              disabled={!reason || state === "sending"}
              className="w-full rounded-xl bg-danger py-3 font-semibold text-white disabled:opacity-40"
            >
              {state === "sending" ? "Gönderiliyor..." : "Bildir"}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
