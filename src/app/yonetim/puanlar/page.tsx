import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { XpAdjustForm } from "@/components/XpAdjustForm";
import { Avatar, cn, ScreenHeader, SectionTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/session";
import { getXpHistory, listXpPlayers } from "@/lib/xp-admin";

export const metadata: Metadata = { title: "Puan Geçmişi | Qadro" };

/** Oyuncuların puan geçmişi ve XP düzeltme (SSR, yalnızca yönetici; oyuncuya 404) */
export const dynamic = "force-dynamic";

const dateFmt = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const xpText = (n: number) => `${n.toLocaleString("tr-TR")} XP`;

type Params = Record<"oyuncu" | "ara", string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function XpAdminPage({ searchParams }: { searchParams: Promise<Params> }) {
  const viewer = await requireAdmin();
  const params = await searchParams;
  const search = one(params.ara);
  const history = one(params.oyuncu) ? await getXpHistory(one(params.oyuncu)) : null;
  const players = history ? [] : await listXpPlayers(search);

  return (
    <main className="flex-1 pb-12 lg:mx-auto lg:w-full lg:max-w-3xl lg:px-6">
      <ScreenHeader title="Puan Geçmişi" backHref={history ? "/yonetim/puanlar" : "/yonetim"} />
      <div className="space-y-6 px-5">
        {!history && (
          <>
            {one(params.oyuncu) && <p className="text-sm font-semibold text-danger">Oyuncu bulunamadı.</p>}
            <form className="flex gap-2">
              <input
                name="ara"
                defaultValue={search}
                placeholder="Oyuncu adı"
                aria-label="Oyuncu ara"
                className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
              <button type="submit" aria-label="Ara" className="rounded-xl bg-primary px-4 text-on-primary">
                <Search size={18} />
              </button>
            </form>
            <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
              {players.map((p) => (
                <li key={p.id}>
                  <Link href={`/yonetim/puanlar?oyuncu=${encodeURIComponent(p.id)}`} className="flex items-center gap-3 px-4 py-3">
                    <Avatar player={p} size={32} />
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{p.name}</span>
                    <span className="text-sm font-semibold tabular-nums">{xpText(p.xp)}</span>
                    <ChevronRight size={16} className="text-muted" />
                  </Link>
                </li>
              ))}
              {players.length === 0 && <li className="px-4 py-3 text-sm text-muted">Bu ada uyan oyuncu yok.</li>}
            </ul>
          </>
        )}

        {history && (
          <>
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4">
              <Avatar player={history.player} size={48} />
              <div>
                <p className="font-bold">{history.player.name}</p>
                <p className="text-sm text-muted">
                  Seviye {history.player.level} • toplam {xpText(history.player.xp)}
                </p>
              </div>
            </div>

            {history.player.id === viewer.id ? (
              <p className="text-sm text-muted">Kendi puanını düzeltemezsin.</p>
            ) : (
              <section>
                <SectionTitle>XP Düzelt</SectionTitle>
                {/* requestId sunucuda üretilir: aynı form iki kez gönderilirse puan bir kez yazılır */}
                <XpAdjustForm playerId={history.player.id} requestId={randomUUID()} />
              </section>
            )}

            <section>
              <SectionTitle>Son {history.rows.length} kayıt</SectionTitle>
              <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
                {history.rows.map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm">
                    <span className="min-w-0">
                      <strong>{r.label}</strong>
                      {r.match && <span className="block truncate text-xs text-muted">{r.match}</span>}
                      {r.reason && (
                        <span className="block text-xs break-words text-muted">
                          {r.reason} ({r.admin})
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-right">
                      <strong className={cn("tabular-nums", r.amount < 0 ? "text-danger" : "text-primary")}>
                        {r.amount > 0 && "+"}
                        {xpText(r.amount)}
                      </strong>
                      <time dateTime={r.at} className="block text-xs text-muted">
                        {dateFmt.format(new Date(r.at))}
                      </time>
                    </span>
                  </li>
                ))}
                {history.rows.length === 0 && <li className="px-4 py-3 text-sm text-muted">Henüz XP kaydı yok.</li>}
              </ul>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
