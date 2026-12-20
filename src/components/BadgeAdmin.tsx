"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { BadgeRow } from "@/lib/badge-admin";
import {
  createBadgeAction,
  deleteBadgeAction,
  toggleBadgeAction,
  updateTargetAction,
  type BadgeFormState,
} from "@/app/yonetim/actions";
import { cn } from "./ui";

/** Rozet koşullarının Türkçe adları (istatistik anahtarı → açıklama) */
const STAT_LABELS: Record<string, string> = {
  matchesPlayed: "Oynanan maç",
  onTimeStreak: "Üst üste zamanında gelme",
  sosAnswered: "Yanıtlanan S.O.S",
  ratingsGiven: "Değerlendirilen oyuncu",
  matchesOrganized: "Düzenlenen maç",
  venuesVisited: "Farklı saha",
  sportsPlayed: "Farklı branş",
  mvpAwards: "Maçın oyuncusu (MVP)",
};

type Options = { icons: string[]; stats: string[]; hexads: string[] };

const input = "w-full rounded-xl border bg-bg px-3 py-2.5 text-sm outline-none focus:border-primary";
const initialState: BadgeFormState = {};

/**
 * Yönetici paneli: rozet listesi ve "Yeni Rozet" formu.
 * Form bir Server Action'a (createBadgeAction) bağlı ve useActionState ile çalışır: Zod hataları alanın altında görünür.
 * Satırdaki düğmeler (pasifleştir, hedef, sil) de Server Action çağırır; her biri sunucuda rolü yeniden kontrol eder.
 */
export function BadgeAdmin({ badges, options }: { badges: BadgeRow[]; options: Options }) {
  const [creating, setCreating] = useState(false);
  const [state, formAction, saving] = useActionState(createBadgeAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const err = (field: string) => state.fields?.[field]?.[0];
  const v = state.values;

  // Kayıt başarılıysa formu temizle ve kapat (liste revalidatePath ile sunucudan yenilenir)
  useEffect(() => {
    if (!state.savedAt) return;
    formRef.current?.reset();
    setCreating(false);
  }, [state.savedAt]);

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {badges.map((b) => (
          <BadgeItem key={b.id} badge={b} />
        ))}
      </ul>

      {!creating ? (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/60 py-3 text-sm font-semibold text-primary"
        >
          <Plus size={18} /> Yeni Rozet
        </button>
      ) : (
        <form key={state.attempt} ref={formRef} action={formAction} className="space-y-3 rounded-2xl border border-primary/40 bg-surface p-4">
          <h3 className="font-bold">Yeni Rozet</h3>
          <Field label="Kimlik (adreste görünür, ör. ilk-yardim)" error={err("id")}>
            <input name="id" defaultValue={v?.id} className={cn(input, err("id") ? "border-danger" : "border-line")} />
          </Field>
          <Field label="Ad" error={err("name")}>
            <input name="name" defaultValue={v?.name} className={cn(input, err("name") ? "border-danger" : "border-line")} />
          </Field>
          <Field label="Açıklama" error={err("description")}>
            <input name="description" defaultValue={v?.description} className={cn(input, err("description") ? "border-danger" : "border-line")} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Koşul" error={err("stat")}>
              <select name="stat" defaultValue={v?.stat} className={cn(input, "border-line")}>
                {options.stats.map((s) => (
                  <option key={s} value={s}>
                    {STAT_LABELS[s] ?? s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Hedef" error={err("target")}>
              <input name="target" type="number" defaultValue={v?.target ?? 1} className={cn(input, err("target") ? "border-danger" : "border-line")} />
            </Field>
            <Field label="Simge" error={err("icon")}>
              <select name="icon" defaultValue={v?.icon} className={cn(input, "border-line")}>
                {options.icons.map((i) => (
                  <option key={i}>{i}</option>
                ))}
              </select>
            </Field>
            <Field label="Oyuncu tipi (Hexad)" error={err("hexad")}>
              <select name="hexad" defaultValue={v?.hexad} className={cn(input, "border-line")}>
                {options.hexads.map((h) => (
                  <option key={h}>{h}</option>
                ))}
              </select>
            </Field>
          </div>
          {state.error && <p className="text-xs font-semibold text-danger">{state.error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => setCreating(false)} className="flex-1 rounded-xl border border-line py-2.5 text-sm font-semibold">
              Vazgeç
            </button>
            <button type="submit" disabled={saving} className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-on-primary disabled:opacity-40">
              {saving ? "Kaydediliyor..." : "Rozeti Kaydet"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1 text-xs font-semibold text-muted">
      <span>{label}</span>
      {children}
      {error && <span className="block text-xs font-semibold text-danger">{error}</span>}
    </label>
  );
}

function BadgeItem({ badge }: { badge: BadgeRow }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const run = (action: () => Promise<{ error?: string }>) =>
    startTransition(async () => {
      setError((await action()).error);
    });

  return (
    <li className={cn("rounded-2xl border border-line bg-surface p-3", !badge.active && "opacity-60")}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {badge.name} <span className="text-xs font-normal text-muted">· {badge.id}</span>
          </p>
          <p className="text-xs text-muted">{badge.description}</p>
          <p className="mt-1 text-xs text-muted">
            {STAT_LABELS[badge.stat] ?? badge.stat} ≥{" "}
            <input
              aria-label={`${badge.name} hedefi`}
              type="number"
              defaultValue={badge.target}
              min={1}
              disabled={pending}
              onBlur={(e) => {
                const value = Number(e.target.value);
                if (value !== badge.target) run(() => updateTargetAction(badge.id, value));
              }}
              className="w-16 rounded-lg border border-line bg-bg px-2 py-0.5 text-xs text-fg"
            />{" "}
            · {badge.earnedCount} oyuncu kazandı
          </p>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => toggleBadgeAction(badge.id, !badge.active))}
          className="rounded-lg border border-line px-2.5 py-1 text-xs font-semibold"
        >
          {badge.active ? "Pasifleştir" : "Etkinleştir"}
        </button>
        <button
          type="button"
          aria-label={`${badge.name} rozetini sil`}
          disabled={pending}
          onClick={() => {
            if (confirm(`"${badge.name}" rozeti silinsin mi?`)) run(() => deleteBadgeAction(badge.id));
          }}
          className="rounded-lg p-1.5 text-muted hover:text-danger"
        >
          <Trash2 size={16} />
        </button>
      </div>
      {error && <p className="mt-2 text-xs font-semibold text-danger">{error}</p>}
    </li>
  );
}
