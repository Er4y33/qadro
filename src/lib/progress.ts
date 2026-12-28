import "server-only";
import { getDb } from "./db";
import { levelFromXp, reliabilityScore, resolveAttendanceCounts, resolveMvp, seasonOf, weekRange, weeklyStreak, type Season, type Streak } from "./gamification";
import { nextGoal, type Period } from "./leaderboard";

/*
 * Oyuncu ilerlemesi: onaylanan maçlar, MVP ödülleri, S.O.S yanıtları, haftalık seri ve sezon XP'si.
 *
 * Sahte maç engeli (rota belgesi, Riskler):
 * Bir maçın XP'si, oyuncunun maça geldiği takım arkadaşlarının oylarıyla ONAYLANDIĞINDA verilir
 * (en az 3 oy ve çoğunluk "Geldi"). Tek başına maç açıp "oynadım" demek XP kazandırmaz.
 */

export type Outcome = "confirmed" | "pending" | "no_show";

export interface PlayedMatch {
  matchId: string;
  startsAt: Date;
  outcome: Outcome;
}

/** Oyuncunun başlama saati geçmiş maçları ve her birinde katılımının durumu */
export async function getPlayedMatches(playerId: string, range?: { from: Date; to: Date }): Promise<PlayedMatch[]> {
  const db = await getDb();
  const rows = await db.query<{ match_id: string; starts_at: Date; total: number; absent: number }>(
    `SELECT mp.match_id, m.starts_at, count(r.target_id)::int AS total,
            count(*) FILTER (WHERE r.attended = false)::int AS absent
     FROM match_participants mp
     JOIN matches m ON m.id = mp.match_id AND m.starts_at < now()
       AND ($2::timestamptz IS NULL OR m.starts_at >= $2) AND ($3::timestamptz IS NULL OR m.starts_at < $3)
     LEFT JOIN match_reviews r ON r.match_id = mp.match_id AND r.target_id = mp.player_id
     WHERE mp.player_id = $1
     GROUP BY mp.match_id, m.starts_at`,
    [playerId, range?.from.toISOString() ?? null, range?.to.toISOString() ?? null],
  );
  return rows.map((r) => {
    const decision = resolveAttendanceCounts(r.total, r.absent);
    return { matchId: r.match_id, startsAt: new Date(r.starts_at), outcome: decision === null ? "pending" : decision ? "confirmed" : "no_show" };
  });
}

/** Maç başına MVP kararları (yalnızca bir MVP'si olan maçlar) */
export async function getMvpWinners(range?: { from: Date; to: Date }): Promise<{ matchId: string; playerId: string }[]> {
  const db = await getDb();
  const rows = await db.query<{ match_id: string; target_id: string; n: number }>(
    `SELECT v.match_id, v.target_id, count(*)::int AS n
     FROM match_mvp_votes v JOIN matches m ON m.id = v.match_id
     WHERE ($1::timestamptz IS NULL OR m.starts_at >= $1) AND ($2::timestamptz IS NULL OR m.starts_at < $2)
     GROUP BY v.match_id, v.target_id`,
    [range?.from.toISOString() ?? null, range?.to.toISOString() ?? null],
  );
  const byMatch = new Map<string, { targetId: string; count: number }[]>();
  for (const r of rows) byMatch.set(r.match_id, [...(byMatch.get(r.match_id) ?? []), { targetId: r.target_id, count: r.n }]);
  return [...byMatch].flatMap(([matchId, votes]) => {
    const playerId = resolveMvp(votes);
    return playerId ? [{ matchId, playerId }] : [];
  });
}

export async function countMvpAwards(playerId: string): Promise<number> {
  return (await getMvpWinners()).filter((w) => w.playerId === playerId).length;
}

/** S.O.S ile yardım edilen maç sayısı. Aynı maçta ikinci kez yanıtlamak sayıyı artırmaz (XP kuralıyla aynı). */
export async function countSosAnswered(playerId: string): Promise<number> {
  const db = await getDb();
  const [row] = await db.query<{ n: number }>("SELECT count(DISTINCT match_id)::int AS n FROM sos_calls WHERE answered_by = $1", [playerId]);
  return row.n;
}

export async function getStreak(playerId: string): Promise<Streak> {
  const played = await getPlayedMatches(playerId);
  return weeklyStreak(played.filter((m) => m.outcome !== "no_show").map((m) => m.startsAt));
}

/* ───────────── Sezon sıralaması ───────────── */

export interface SeasonEntry {
  playerId: string;
  name: string;
  initials: string;
  color: string;
  xp: number;
  rank: number;
}

export interface SeasonStandings {
  season: Season;
  entries: SeasonEntry[];
}

/**
 * Sezon XP'si: puan geçmişinde (xp_transactions) tarihi sezonun içinde olan satırların toplamı.
 * Profil ve sıralama aynı tabloyu okur; satırların nasıl kazanıldığı src/lib/xp.ts'te.
 */
export async function getSeasonStandings(now = new Date()): Promise<SeasonStandings> {
  const season = seasonOf(now);
  return { season, entries: await xpTable({ from: season.start, to: season.end }) };
}

/** XP tablosunda listelenen oyuncu sayısı; daha gerideki oyuncu kendi satırını listenin altında görür */
export const STANDINGS_SIZE = 10;

export interface Standings {
  /** İlk STANDINGS_SIZE oyuncu */
  entries: SeasonEntry[];
  /** Bakan oyuncunun satırı; bu dönemde XP'si yoksa null */
  me: SeasonEntry | null;
  /** Bir üst hedefe (ilk 10, ilk 3, zirve) kalan XP; birinciyse ya da XP'si yoksa null */
  goal: { target: string; gap: number } | null;
  /** Bu dönemde XP kazanan oyuncu sayısı */
  players: number;
}

/** Haftanın, sezonun ya da tüm zamanların XP sıralaması: aynı puan geçmişi, farklı tarih aralığı */
export async function getStandings(period: Period, viewerId: string | null, now = new Date()): Promise<Standings> {
  const { start, end } = period === "week" ? weekRange(now) : seasonOf(now);
  const all = period === "all" ? await allTimeXp() : await xpTable({ from: start, to: end });
  return {
    entries: all.slice(0, STANDINGS_SIZE),
    me: all.find((e) => e.playerId === viewerId) ?? null,
    goal: viewerId ? nextGoal(all.map((e) => ({ id: e.playerId, rank: e.rank, value: e.xp })), viewerId) : null,
    players: all.length,
  };
}

/** Tüm zamanların XP'si (profildeki toplam XP ile aynı kural) */
export const allTimeXp = () => xpTable({ from: new Date("2000-01-01T00:00:00Z"), to: new Date("2100-01-01T00:00:00Z") });

/**
 * players tablosundaki seviye ve puan sütunlarını oylardan hesaplanan değerlerle eşitler.
 * Maç kartları ve kadro listeleri bu sütunları okur ("Lvl. 3 • 4.6 Yıldız", "Seviyeme uygun" filtresi);
 * her sayfada yeniden hesaplamak yerine burada güncellenir. Sıralama sayfası her yeniden üretildiğinde
 * (ISR, en fazla 5 dakikada bir), demo sıfırlanınca ve profil açılınca çalışır.
 */
export async function syncLevels() {
  const db = await getDb();
  const xp = new Map((await allTimeXp()).map((e) => [e.playerId, e.xp]));
  const votes = await db.query<{ player_id: string; total: number; absent: number }>(
    `SELECT mp.player_id, count(r.target_id)::int AS total, count(*) FILTER (WHERE r.attended = false)::int AS absent
     FROM match_participants mp
     JOIN matches m ON m.id = mp.match_id AND m.starts_at < now()
     LEFT JOIN match_reviews r ON r.match_id = mp.match_id AND r.target_id = mp.player_id
     GROUP BY mp.player_id, mp.match_id`,
  );
  const players = await db.query<{ id: string; level: number; rating: number }>("SELECT id, level, rating FROM players");
  for (const p of players) {
    const decisions = votes.filter((v) => v.player_id === p.id).map((v) => resolveAttendanceCounts(v.total, v.absent));
    const rating = reliabilityScore(decisions.filter((d) => d !== null).length, decisions.filter((d) => d === true).length);
    const level = levelFromXp(xp.get(p.id) ?? 0).level;
    if (level !== p.level || rating !== p.rating) await db.query("UPDATE players SET level = $2, rating = $3 WHERE id = $1", [p.id, level, rating]);
  }
}

/** Tarih aralığındaki puan geçmişini (xp_transactions) oyuncu başına toplar */
async function xpTable(range: { from: Date; to: Date }): Promise<SeasonEntry[]> {
  const db = await getDb();
  const rows = await db.query<{ id: string; name: string; initials: string; color: string; xp: number }>(
    `SELECT p.id, p.name, p.initials, p.color, sum(x.amount)::int AS xp
     FROM xp_transactions x JOIN players p ON p.id = x.player_id
     WHERE x.created_at >= $1 AND x.created_at < $2
     GROUP BY p.id HAVING sum(x.amount) > 0`,
    [range.from.toISOString(), range.to.toISOString()],
  );
  return rows
    .sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name, "tr"))
    .map((r, i) => ({ playerId: r.id, name: r.name, initials: r.initials, color: r.color, xp: r.xp, rank: i + 1 }));
}
