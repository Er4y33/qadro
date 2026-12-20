import "server-only";
import { getDb } from "./db";
import type { BadgeCreateInput, BadgeUpdateInput } from "./schemas";

/**
 * Yönetici paneli: rozet tanımlarının veri katmanı (badges tablosu).
 * HTTP'den habersizdir; aynı fonksiyonları hem Server Action'lar (/yonetim formu) hem Route Handler'lar (/api/badges) çağırır.
 * Yetki kontrolü bu katmanda değil, onları çağıran kapılarda yapılır (requireActionRole / requireApiRole).
 */
export interface BadgeRow {
  id: string;
  name: string;
  description: string;
  icon: string;
  hexad: string;
  stat: string;
  target: number;
  active: boolean;
  sortOrder: number;
  earnedCount: number;
}

const SELECT = `SELECT b.id, b.name, b.description, b.icon, b.hexad, b.stat, b.target, b.active,
       b.sort_order AS "sortOrder",
       (SELECT count(*)::int FROM user_badges ub WHERE ub.badge_id = b.id) AS "earnedCount"
  FROM badges b`;

export async function listBadges(): Promise<BadgeRow[]> {
  const db = await getDb();
  return db.query<BadgeRow>(`${SELECT} ORDER BY b.sort_order, b.created_at`);
}

export async function getBadge(id: string): Promise<BadgeRow | undefined> {
  const db = await getDb();
  const [row] = await db.query<BadgeRow>(`${SELECT} WHERE b.id = $1`, [id]);
  return row;
}

/** @returns null: bu kimlikle bir rozet zaten var (409) */
export async function createBadge(input: BadgeCreateInput): Promise<BadgeRow | null> {
  const db = await getDb();
  const inserted = await db.query<{ id: string }>(
    `INSERT INTO badges (id, name, description, icon, hexad, stat, target, active, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, (SELECT coalesce(max(sort_order), -1) + 1 FROM badges))
     ON CONFLICT (id) DO NOTHING RETURNING id`,
    [input.id, input.name, input.description, input.icon, input.hexad, input.stat, input.target, input.active],
  );
  return inserted.length ? (await getBadge(input.id))! : null;
}

/** Yalnızca gönderilen alanları değiştirir. @returns undefined: rozet yok (404) */
export async function updateBadge(id: string, input: BadgeUpdateInput): Promise<BadgeRow | undefined> {
  const columns: Record<keyof BadgeUpdateInput, string> = {
    name: "name",
    description: "description",
    icon: "icon",
    hexad: "hexad",
    stat: "stat",
    target: "target",
    active: "active",
  };
  const entries = Object.entries(input).filter(([, v]) => v !== undefined) as [keyof BadgeUpdateInput, unknown][];
  const db = await getDb();
  if (entries.length > 0) {
    // Sütun adları sabit listeden gelir (kullanıcı girdisi değil); değerler parametre olarak gönderilir
    const sets = entries.map(([key], i) => `${columns[key]} = $${i + 2}`).join(", ");
    await db.query(`UPDATE badges SET ${sets}, updated_at = now() WHERE id = $1`, [id, ...entries.map(([, v]) => v)]);
  }
  return getBadge(id);
}

/**
 * Siler. Kazanılmış rozet silinemez (oyuncuların koleksiyonundan sessizce kaybolmasın): onun yerine pasifleştirilir.
 * @returns "deleted" · "in_use" (409, pasifleştir) · "not_found" (404)
 */
export async function deleteBadge(id: string): Promise<"deleted" | "in_use" | "not_found"> {
  const badge = await getBadge(id);
  if (!badge) return "not_found";
  if (badge.earnedCount > 0) return "in_use";
  const db = await getDb();
  await db.query("DELETE FROM badges WHERE id = $1", [id]);
  return "deleted";
}
