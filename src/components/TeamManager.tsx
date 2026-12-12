"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Plus, Trash2, UsersRound } from "lucide-react";
import type { Teammate } from "@/lib/chat";
import type { Team } from "@/lib/teams";
import { createTeamAction, type TeamFormState } from "@/app/(tabs)/takimlar/actions";
import { SPORT_EMOJI } from "@/lib/sports";
import { SPORT_LABELS, type Sport } from "@/lib/types";
import { Avatar, cn } from "./ui";

/**
 * Takımlar = kayıtlı kadrolar ("Cuma Halı Saha Tayfası").
 * Kemik kadro bir kez kaydedilir; yeni maç açarken takım seçilince herkese davet gider ve ortak sohbet açılır.
 * Takıma yalnızca daha önce birlikte oynadığın oyuncular eklenebilir.
 *
 * "Yeni Takım" formu bir Server Action'a (createTeamAction) bağlı ve useActionState ile çalışır:
 * sunucudaki Zod doğrulaması başarısız olursa hata ilgili alanın altında görünür; yazılanlar state'te durduğu için kaybolmaz.
 */
const initialFormState: TeamFormState = {};

export function TeamManager({
  viewerId,
  teams,
  teammates,
}: {
  viewerId: string;
  teams: Team[];
  teammates: Teammate[];
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(teams.length === 0);
  const [name, setName] = useState("");
  const [sport, setSport] = useState<Sport>("futbol");
  const [selected, setSelected] = useState<string[]>([]);
  const [formState, formAction, saving] = useActionState(createTeamAction, initialFormState);
  const [pending, startTransition] = useTransition();
  const fieldError = (field: string) => formState.fields?.[field]?.[0];

  // Kayıt başarılıysa formu kapat ve temizle (liste, action'daki revalidatePath ile sunucudan yenilenir)
  useEffect(() => {
    if (!formState.savedAt) return;
    setCreating(false);
    setName("");
    setSelected([]);
  }, [formState.savedAt]);

  const toggle = (id: string) =>
    setSelected((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : [...s, id],
    );

  const remove = (id: string) =>
    startTransition(async () => {
      await fetch(`/api/teams/${id}`, { method: "DELETE" });
      router.refresh();
    });

  return (
    <div className="px-5 pb-8">
      <p className="text-sm text-muted">
        Sık oynadığın kemik kadroyu bir kez kaydet. Yeni maç açarken takımı seç:
        herkese davet gider, hepsi maçın sohbetine katılır. Tek tek 14 kişiyi
        davet etmekle uğraşma.
      </p>

      <ul className="mt-4 space-y-3">
        {teams.map((t) => (
          <li
            key={t.id}
            data-sport={t.sport}
            className="rounded-2xl border border-line bg-surface p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-bold">{t.name}</p>
                <p className="text-xs font-semibold text-primary">
                  {SPORT_EMOJI[t.sport]} {SPORT_LABELS[t.sport]} ·{" "}
                  {t.members.length} kişi
                  {t.ownerId === viewerId ? " · Kurucusun" : ""}
                </p>
              </div>
              {t.ownerId === viewerId && (
                <button
                  type="button"
                  aria-label={`${t.name} takımını sil`}
                  disabled={pending}
                  onClick={() => remove(t.id)}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:text-danger"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
            <div className="mt-3 flex items-center">
              {t.members.slice(0, 7).map((m, i) => (
                <Avatar
                  key={m.id}
                  player={m}
                  size={34}
                  className={cn("border-2 border-surface", i > 0 && "-ml-2")}
                />
              ))}
              {t.members.length > 7 && (
                <span className="ml-2 text-xs text-muted">
                  +{t.members.length - 7}
                </span>
              )}
            </div>
            {
              <Link
                href={`/mac/olustur?takim=${t.id}`}
                className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-sm font-semibold text-on-primary"
              >
                <Plus size={16} /> Bu Takımla Maç Aç
              </Link>
            }
          </li>
        ))}
      </ul>

      {!creating ? (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-primary/60 py-3 text-sm font-semibold text-primary"
        >
          <UsersRound size={16} /> Yeni Takım Kaydet
        </button>
      ) : (
        <form
          action={formAction}
          data-sport={sport}
          className="mt-4 space-y-4 rounded-2xl border border-primary/40 bg-surface p-4"
        >
          {/* Düğmelerle seçilen branş ve oyuncular forma gizli alanlar olarak eklenir */}
          <input type="hidden" name="sport" value={sport} />
          {selected.map((id) => (
            <input key={id} type="hidden" name="memberIds" value={id} />
          ))}
          <h2 className="font-bold">Yeni Takım</h2>
          <div>
            <input
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              aria-label="Takım adı"
              aria-invalid={Boolean(fieldError("name"))}
              placeholder="Örn: Cuma Halı Saha Tayfası"
              className={cn(
                "w-full rounded-xl border bg-bg px-3 py-2.5 text-sm outline-none focus:border-primary",
                fieldError("name") ? "border-danger" : "border-line",
              )}
            />
            {fieldError("name") && (
              <p className="mt-1 text-xs font-semibold text-danger">{fieldError("name")}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(SPORT_LABELS) as Sport[]).map((s) => (
              <button
                key={s}
                type="button"
                data-sport={s}
                aria-pressed={sport === s}
                onClick={() => setSport(s)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-sm font-semibold",
                  sport === s
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-line text-muted",
                )}
              >
                {SPORT_EMOJI[s]} {SPORT_LABELS[s]}
              </button>
            ))}
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold text-muted">
              Birlikte oynadığın oyuncular ({selected.length} seçildi, sen
              otomatik eklenirsin)
            </p>
            {teammates.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">
                Henüz kimseyle aynı kadroda oynamadın. İlk maçından sonra takım
                kurabilirsin.
              </p>
            ) : (
              <ul className="max-h-72 space-y-1.5 overflow-y-auto">
                {teammates.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      aria-pressed={selected.includes(p.id)}
                      onClick={() => toggle(p.id)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left",
                        selected.includes(p.id)
                          ? "border-primary bg-primary/10"
                          : "border-line",
                      )}
                    >
                      <Avatar player={p} size={32} />
                      <span className="flex-1">
                        <span className="block text-sm font-semibold">
                          {p.name}
                        </span>
                        <span className="text-xs text-muted">
                          {p.together} maç birlikte · Seviye {p.level}
                        </span>
                      </span>
                      {selected.includes(p.id) && (
                        <Check size={18} className="text-primary" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {fieldError("memberIds") && (
            <p className="text-xs font-semibold text-danger">{fieldError("memberIds")}</p>
          )}
          {fieldError("sport") && (
            <p className="text-xs font-semibold text-danger">{fieldError("sport")}</p>
          )}
          {formState.error && (
            <p className="text-xs font-semibold text-danger">{formState.error}</p>
          )}
          <div className="flex gap-2">
            {teams.length > 0 && (
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="flex-1 rounded-xl border border-line py-2.5 text-sm font-semibold"
              >
                Vazgeç
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-on-primary disabled:opacity-40"
            >
              {saving ? "Kaydediliyor..." : "Takımı Kaydet"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
