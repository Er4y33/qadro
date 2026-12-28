import "server-only";
import { getDb } from "./db";
import { levelFromXp, type XpEvent } from "./gamification";
import type { XpAdjustInput } from "./schemas";
import { getTotalXp } from "./xp";

/**
 * Yönetici paneli: oyuncunun puan geçmişi ve XP düzeltme (veri katmanı).
 * Yetki kontrolü burada değil, çağıran kapıda yapılır (requireAdmin / requireActionRole).
 *
 * Düzeltme eski satırı değiştirmez ya da silmez; artı veya eksi yeni bir satır ekler (action = 'adjustment').
 * Böylece geçmiş hep doğru kalır. Sebep ve işlemi yapan yönetici user_events'te durur (type = 'xp_adjusted').
 */
const ACTION_LABELS: Record<XpEvent | "adjustment", string> = {
  matchAttended: "Maça geldi",
  onTime: "Zamanında geldi",
  ratedOthers: "Takımı değerlendirdi",
  sosAnswered: "S.O.S yanıtladı",
  mvp: "Maçın oyuncusu",
  adjustment: "Yönetici düzeltmesi",
};

export interface XpPlayer {
  id: string;
  name: string;
  initials: string;
  color: string;
  xp: number;
}

/** XP'ye göre oyuncular; arama Türkçe büyük/küçük harfe duyarsızdır ("İ" = "i"). En fazla 20 sonuç */
export async function listXpPlayers(search = ""): Promise<XpPlayer[]> {
  const db = await getDb();
  const rows = await db.query<XpPlayer>(
    `SELECT p.id, p.name, p.initials, p.color, coalesce(sum(x.amount), 0)::int AS xp
     FROM players p LEFT JOIN xp_transactions x ON x.player_id = p.id
     WHERE p.role = 'PLAYER' OR x.id IS NOT NULL
     GROUP BY p.id ORDER BY xp DESC, p.name`,
  );
  const key = search.trim().toLocaleLowerCase("tr-TR");
  return rows.filter((r) => r.name.toLocaleLowerCase("tr-TR").includes(key)).slice(0, 20);
}

export interface XpHistory {
  player: XpPlayer & { level: number };
  /** En yeni 50 satır */
  rows: { id: string; label: string; amount: number; match: string | null; at: string; reason: string | null; admin: string | null }[];
}

export async function getXpHistory(playerId: string): Promise<XpHistory | null> {
  const db = await getDb();
  const [player] = await db.query<Omit<XpPlayer, "xp">>("SELECT id, name, initials, color FROM players WHERE id = $1", [playerId]);
  if (!player) return null;
  const rows = await db.query<{ id: string; action: string; amount: number; match: string | null; at: Date; reason: string | null; admin: string | null }>(
    `SELECT x.id::text AS id, x.action, x.amount, m.title AS match, x.created_at AS at, e.payload->>'reason' AS reason, a.name AS admin
     FROM xp_transactions x
     LEFT JOIN matches m ON m.id = x.match_id
     LEFT JOIN user_events e ON x.action = 'adjustment' AND e.type = 'xp_adjusted' AND e.payload->>'refKey' = x.ref_key
     LEFT JOIN players a ON a.id = e.player_id
     WHERE x.player_id = $1 ORDER BY x.created_at DESC, x.id DESC LIMIT 50`,
    [playerId],
  );
  const xp = await getTotalXp(db, playerId);
  return {
    player: { ...player, xp, level: levelFromXp(xp).level },
    rows: rows.map(({ action, ...r }) => ({ ...r, label: ACTION_LABELS[action as XpEvent] ?? action, at: new Date(r.at).toISOString() })),
  };
}

/** @returns "adjusted" · "duplicate" (aynı form ikinci kez gönderildi) · "not_found" · "below_zero" (toplam eksiye düşerdi) */
export type AdjustResult = "adjusted" | "duplicate" | "not_found" | "below_zero";

export async function adjustXp(adminId: string, input: XpAdjustInput): Promise<AdjustResult> {
  const db = await getDb();
  const refKey = `admin:${input.requestId}`; // UNIQUE (player_id, action, ref_key): aynı form iki kez gönderilse de bir kez yazılır
  return db.transaction(async (tx) => {
    // Oyuncu satırı kilitlenir: aynı anda gelen iki düzeltme sırayla işlenir, toplam eksiye düşemez
    const [player] = await tx.query("SELECT 1 FROM players WHERE id = $1 FOR UPDATE", [input.playerId]);
    if (!player) return "not_found";
    const [seen] = await tx.query("SELECT 1 FROM xp_transactions WHERE player_id = $1 AND action = 'adjustment' AND ref_key = $2", [input.playerId, refKey]);
    if (seen) return "duplicate";
    const total = (await getTotalXp(tx, input.playerId)) + input.amount;
    if (total < 0) return "below_zero";
    await tx.query("INSERT INTO xp_transactions (player_id, action, amount, ref_key) VALUES ($1, 'adjustment', $2, $3)", [input.playerId, input.amount, refKey]);
    await tx.query("INSERT INTO user_events (player_id, type, payload) VALUES ($1, 'xp_adjusted', $2::text::jsonb)", [
      adminId,
      JSON.stringify({ targetId: input.playerId, amount: input.amount, reason: input.reason, refKey }),
    ]);
    await tx.query("UPDATE players SET level = $2 WHERE id = $1", [input.playerId, levelFromXp(total).level]);
    return "adjusted";
  });
}
