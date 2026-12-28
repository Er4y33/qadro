import "server-only";
import type { Tx } from "./db";
import { resolveAttendanceCounts, resolveMvp, resolveOnTime, XP_REWARDS, type XpEvent } from "./gamification";

/*
 * Puan geçmişi (xp_transactions): kazanılan her XP bir satırdır. Profil, seviye ve sezon sıralaması bu satırları toplar.
 *
 * Aynı kazanç iki kez yazılamaz: (player_id, action, ref_key) tekildir ve ekleme ON CONFLICT DO NOTHING ile yapılır.
 * ref_key her eylemde "match:<maç id>" biçimindedir; yani her eylem bir maçta en fazla bir kez puan getirir.
 *
 * created_at kaydın yazıldığı an değil, kazancın ait olduğu andır (maçın başlama saati, oyun ya da S.O.S yanıtının tarihi).
 * Böylece sezon sonunda oynanan maçın XP'si, oylar yeni sezonda gelse de doğru sezona yazılır.
 *
 * Bu dosya veritabanı bağlantısını parametre alır (getDb çağırmaz): hem işlem (transaction) içinde hem açılışta kullanılır.
 */

interface XpRow {
  playerId: string;
  action: XpEvent;
  amount: number;
  matchId: string;
  at: string;
}

export const xpRef = (matchId: string) => `match:${matchId}`;

/** Maçtaki oylara göre hak edilen XP satırları. matchIds null ise bütün maçlar. Kurallar gamification.ts'ten gelir. */
async function earnedRows(tx: Tx, matchIds: string[] | null): Promise<XpRow[]> {
  const rows: XpRow[] = [];
  const iso = (d: Date) => new Date(d).toISOString();

  const attendance = await tx.query<{ match_id: string; player_id: string; starts_at: Date; total: number; absent: number; late: number }>(
    `SELECT mp.match_id, mp.player_id, m.starts_at, count(r.target_id)::int AS total,
            count(*) FILTER (WHERE r.attended = false)::int AS absent,
            count(*) FILTER (WHERE r.late)::int AS late
     FROM match_participants mp
     JOIN matches m ON m.id = mp.match_id AND m.starts_at < now()
     JOIN match_reviews r ON r.match_id = mp.match_id AND r.target_id = mp.player_id
     WHERE $1::text[] IS NULL OR mp.match_id = ANY($1::text[])
     GROUP BY mp.match_id, mp.player_id, m.starts_at`,
    [matchIds],
  );
  for (const a of attendance) {
    const base = { playerId: a.player_id, matchId: a.match_id, at: iso(a.starts_at) };
    if (resolveAttendanceCounts(a.total, a.absent) === true) rows.push({ ...base, action: "matchAttended", amount: XP_REWARDS.matchAttended });
    if (resolveOnTime(a.total, a.absent, a.late) === true) rows.push({ ...base, action: "onTime", amount: XP_REWARDS.onTime });
  }

  // Bir maçta değerlendirilen oyuncuların hepsi tek satır: "8 oyuncu değerlendirildi" → 80 XP
  const given = await tx.query<{ match_id: string; reviewer_id: string; n: number; at: Date }>(
    `SELECT match_id, reviewer_id, count(*)::int AS n, min(created_at) AS at FROM match_reviews
     WHERE $1::text[] IS NULL OR match_id = ANY($1::text[]) GROUP BY match_id, reviewer_id`,
    [matchIds],
  );
  for (const g of given) {
    rows.push({ playerId: g.reviewer_id, action: "ratedOthers", amount: g.n * XP_REWARDS.ratedOthers, matchId: g.match_id, at: iso(g.at) });
  }

  const votes = await tx.query<{ match_id: string; target_id: string; starts_at: Date; n: number }>(
    `SELECT v.match_id, v.target_id, m.starts_at, count(*)::int AS n
     FROM match_mvp_votes v JOIN matches m ON m.id = v.match_id
     WHERE $1::text[] IS NULL OR v.match_id = ANY($1::text[]) GROUP BY v.match_id, v.target_id, m.starts_at`,
    [matchIds],
  );
  for (const matchId of new Set(votes.map((v) => v.match_id))) {
    const ofMatch = votes.filter((v) => v.match_id === matchId);
    const mvp = resolveMvp(ofMatch.map((v) => ({ targetId: v.target_id, count: v.n })));
    if (mvp) rows.push({ playerId: mvp, action: "mvp", amount: XP_REWARDS.mvp, matchId, at: iso(ofMatch[0].starts_at) });
  }

  const sos = await tx.query<{ match_id: string; answered_by: string; at: Date }>(
    `SELECT match_id, answered_by, min(coalesce(answered_at, created_at)) AS at FROM sos_calls
     WHERE answered_by IS NOT NULL AND ($1::text[] IS NULL OR match_id = ANY($1::text[])) GROUP BY match_id, answered_by`,
    [matchIds],
  );
  for (const s of sos) rows.push({ playerId: s.answered_by, action: "sosAnswered", amount: XP_REWARDS.sosAnswered, matchId: s.match_id, at: iso(s.at) });

  return rows;
}

/** Satırları tek sorguda ekler; daha önce yazılmış kazançlar atlanır. */
async function insertRows(tx: Tx, rows: XpRow[]) {
  if (rows.length === 0) return;
  await tx.query(
    `INSERT INTO xp_transactions (player_id, action, amount, match_id, ref_key, created_at)
     SELECT * FROM unnest($1::text[], $2::text[], $3::int[], $4::text[], $5::text[], $6::timestamptz[])
     ON CONFLICT (player_id, action, ref_key) DO NOTHING`,
    [
      rows.map((r) => r.playerId),
      rows.map((r) => r.action),
      rows.map((r) => r.amount),
      rows.map((r) => r.matchId),
      rows.map((r) => xpRef(r.matchId)),
      rows.map((r) => r.at),
    ],
  );
}

/**
 * Bir maçın XP'sini oyların son hâline eşitler. Yeni oy gelince karar değişebilir: 3 oyla "Geldi" sayılan oyuncu
 * 5. oyla "Gelmedi"ye dönebilir ya da MVP'lik eşitlenip düşebilir. Hak edilen satırlar eklenir, artık hak edilmeyenler silinir.
 * S.O.S XP'si oylara bağlı olmadığı için burada silinmez.
 *
 * Çağıran taraf maç satırını FOR UPDATE ile kilitlemiş olmalıdır (submitReviews): yoksa aynı anda gelen iki oy
 * birbirini görmez, ikisi de "henüz 3 oy yok" der ve XP hiç yazılmaz.
 */
export async function syncMatchXp(tx: Tx, matchId: string) {
  const rows = await earnedRows(tx, [matchId]);
  await tx.query(
    `DELETE FROM xp_transactions x
     WHERE x.ref_key = $1 AND x.action IN ('matchAttended', 'onTime', 'mvp')
       AND NOT EXISTS (SELECT 1 FROM unnest($2::text[], $3::text[]) AS e(player_id, action) WHERE e.player_id = x.player_id AND e.action = x.action)`,
    [xpRef(matchId), rows.map((r) => r.playerId), rows.map((r) => r.action)],
  );
  await insertRows(tx, rows);
}

/** S.O.S yanıtının XP'si. @returns kazanılan XP; bu maçtaki bir çağrıya daha önce yanıt verdiyse 0 */
export async function addSosXp(tx: Tx, playerId: string, matchId: string): Promise<number> {
  const added = await tx.query(
    `INSERT INTO xp_transactions (player_id, action, amount, match_id, ref_key)
     VALUES ($1, 'sosAnswered', $2, $3, $4) ON CONFLICT (player_id, action, ref_key) DO NOTHING RETURNING id`,
    [playerId, XP_REWARDS.sosAnswered, matchId, xpRef(matchId)],
  );
  return added.length > 0 ? XP_REWARDS.sosAnswered : 0;
}

/**
 * Eksik XP satırlarını tamamlar; sunucu her açıldığında çalışır (src/lib/db/index.ts).
 * İlk çalıştığında puan geçmişinden önce oynanmış bütün maçları aktarır (backfill), sonrakilerde eklenecek satır kalmaz.
 * Yalnızca ekler, hiçbir satırı silmez: kilit almadığı için eski bir görüntüye bakıp yeni yazılmış bir satırı silmesin.
 */
export async function backfillXp(tx: Tx) {
  await insertRows(tx, await earnedRows(tx, null));
}

/**
 * Oyuncunun toplam XP'si. Sıfırın altına düşmez: yönetici XP sildikten sonra oylar değişip maç XP'si geri alınırsa
 * satırların toplamı eksiye inebilir.
 */
export async function getTotalXp(tx: Tx, playerId: string): Promise<number> {
  const [row] = await tx.query<{ xp: number }>("SELECT greatest(coalesce(sum(amount), 0), 0)::int AS xp FROM xp_transactions WHERE player_id = $1", [playerId]);
  return row.xp;
}
