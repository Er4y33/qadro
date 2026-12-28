"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarRange, Flame } from "lucide-react";
import { PERIOD_LABELS, type Period } from "@/lib/leaderboard";
import { Avatar, cn } from "./ui";

interface Entry {
  playerId: string;
  name: string;
  initials: string;
  color: string;
  xp: number;
  rank: number;
}

interface Data {
  period: Period;
  season: { name: string; daysLeft: number };
  entries: Entry[];
  me: Entry | null;
  goal: { target: string; gap: number } | null;
  players: number;
}

const HINTS: Record<Period, string> = {
  week: "Her pazartesi sıfırdan başlar.",
  season: "Her sezon sıfırdan başlar.",
  all: "Kayıttan bugüne toplanan bütün XP.",
};
const EMPTY: Record<Period, string> = {
  week: "Bu hafta henüz XP kazanan yok.",
  season: "Bu sezon henüz XP kazanan yok.",
  all: "Henüz XP kazanan yok.",
};
const xpText = (n: number) => `${n.toLocaleString("tr-TR")} XP`;

/**
 * XP sıralaması: hafta, sezon ve tüm zamanlar. Hafta ve sezon sıfırlandığı için yeni oyuncu da üst sıralara çıkabilir
 * (Akış: ulaşılabilir hedef). İlk 10'da olmayan oyuncu kendi satırını ve bir üst hedefe kalan XP'yi listenin altında görür.
 * Veri istemcide /api/season'dan okunur; böylece S.O.S ya da değerlendirme sonrası değişim hemen görünür.
 */
export function SeasonStandings() {
  const [period, setPeriod] = useState<Period>("season");
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true; // sekme hızlı değişirse geç gelen eski yanıt yenisinin üzerine yazılmasın
    setFailed(false);
    fetch(`/api/season?period=${period}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((next: Data) => current && setData(next))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [period]);

  const shown = !failed && data?.period === period ? data : null;
  const me = shown?.me ?? null;
  const listed = me !== null && shown!.entries.some((e) => e.playerId === me.playerId);

  return (
    <section className="mx-5 mt-8 mb-6 rounded-2xl border border-line bg-surface p-4" aria-label="XP sıralaması">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-bold">
          <CalendarRange size={18} className="text-primary" /> {period === "season" ? (data?.season.name ?? PERIOD_LABELS.season) : PERIOD_LABELS[period]}
        </h2>
        {data && period === "season" && <span className="text-xs text-muted">{data.season.daysLeft} gün kaldı</span>}
      </div>

      <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Dönem">
        {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={period === p}
            onClick={() => setPeriod(p)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
              period === p ? "border-primary bg-primary text-on-primary" : "border-line bg-surface",
            )}
          >
            {PERIOD_LABELS[p]}
          </button>
        ))}
      </div>

      <p className="mt-3 text-xs text-muted">
        Onaylanan maçlar, değerlendirmeler, S.O.S yanıtları ve MVP ödüllerinden gelen XP. {HINTS[period]}
      </p>
      {failed && <p className="mt-4 text-sm text-muted">Sıralama şu an yüklenemedi.</p>}
      {!shown && !failed && <p className="mt-4 text-sm text-muted">Yükleniyor…</p>}
      {shown && shown.entries.length === 0 && <p className="mt-4 text-sm text-muted">{EMPTY[period]}</p>}
      {shown && shown.entries.length > 0 && (
        <>
          <ol className="mt-3 divide-y divide-line">
            {shown.entries.map((e) => (
              <Row key={e.playerId} entry={e} mine={e.playerId === me?.playerId} />
            ))}
          </ol>
          {me && !listed && (
            <>
              <p className="text-center text-muted" aria-hidden>
                ⋮
              </p>
              <ol start={me.rank}>
                <Row entry={me} mine />
              </ol>
            </>
          )}
          {me ? (
            <Goal rank={me.rank} players={shown.players} goal={shown.goal} />
          ) : (
            <p className="mt-3 text-center text-xs text-muted">Bu tabloda henüz yoksun. Onaylanan ilk maçın ya da ilk değerlendirmenle girersin.</p>
          )}
        </>
      )}
    </section>
  );
}

function Row({ entry, mine }: { entry: Entry; mine: boolean }) {
  return (
    <li className={cn("flex items-center gap-3 py-2", mine && "font-bold text-primary")}>
      <span className="w-6 text-right text-sm tabular-nums text-muted">{entry.rank}</span>
      <Avatar player={entry} size={30} />
      <Link href={`/oyuncu/${entry.playerId}`} className="min-w-0 flex-1 truncate text-sm hover:underline">
        {mine ? `${entry.name} (sen)` : entry.name}
      </Link>
      <span className="text-sm font-semibold tabular-nums">{xpText(entry.xp)}</span>
    </li>
  );
}

function Goal({ rank, players, goal }: { rank: number; players: number; goal: Data["goal"] }) {
  const verb = goal?.target === "Zirveye" ? ["çıkmana", "çıkmak"] : ["girmene", "girmek"];
  return (
    <p className="mt-3 flex items-center justify-center gap-1 text-xs text-muted">
      {players} oyuncu içinde {rank}. sıradasın.{" "}
      {!goal ? "Zirvedesin!" : goal.gap > 0 ? `${goal.target} ${verb[0]} ${xpText(goal.gap)} kaldı` : `${goal.target} ${verb[1]} üzeresin`}
      <Flame size={11} className="text-warning" />
    </p>
  );
}
