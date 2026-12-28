"use client";

import { useActionState } from "react";
import { adjustXpAction, type XpFormState } from "@/app/yonetim/actions";
import { cn } from "./ui";

const input = "w-full rounded-xl border bg-bg px-3 py-2.5 text-sm outline-none focus:border-primary";
const initialState: XpFormState = {};

/** XP düzeltme formu (Server Action + useActionState). Eksi sayı XP siler; sebep zorunludur ve geçmişte görünür. */
export function XpAdjustForm({ playerId, requestId }: { playerId: string; requestId: string }) {
  const [state, formAction, saving] = useActionState(adjustXpAction, initialState);
  const err = (field: string) => state.fields?.[field]?.[0];

  return (
    <form key={state.attempt} action={formAction} className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <input type="hidden" name="playerId" value={playerId} />
      <input type="hidden" name="requestId" value={requestId} />
      <label className="block space-y-1 text-xs font-semibold text-muted">
        <span>XP (silmek için eksi yaz, ör. -50)</span>
        <input name="amount" type="number" step={1} defaultValue={state.values?.amount} className={cn(input, err("amount") ? "border-danger" : "border-line")} />
        {err("amount") && <span className="block text-danger">{err("amount")}</span>}
      </label>
      <label className="block space-y-1 text-xs font-semibold text-muted">
        <span>Sebep</span>
        <input name="reason" defaultValue={state.values?.reason} className={cn(input, err("reason") ? "border-danger" : "border-line")} />
        {err("reason") && <span className="block text-danger">{err("reason")}</span>}
      </label>
      {state.error && <p className="text-xs font-semibold text-danger">{state.error}</p>}
      {state.saved && (
        <p role="status" className="text-xs font-semibold text-primary">
          {state.saved}
        </p>
      )}
      <button type="submit" disabled={saving} className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-on-primary disabled:opacity-40">
        {saving ? "Kaydediliyor..." : "Düzeltmeyi Kaydet"}
      </button>
    </form>
  );
}
