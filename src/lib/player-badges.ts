import "server-only";
import { evaluateBadges, type BadgeDefinition, type BadgeProgress, type PlayerStats } from "./badges";
import { getDb } from "./db";

/*
 * Oyuncunun rozetleri. Tanımlar badges tablosundan (yönetici panelinden düzenlenir), kazanılanlar user_badges tablosundan okunur.
 * Rozet bir kez kazanılınca kalıcıdır: Demir Adam serisi sonradan bozulsa da rozet geri alınmaz.
 */

type BadgeRow = BadgeDefinition & { active: boolean; owned: boolean };

/**
 * İstatistiği hedefe ulaşan aktif rozetleri kaydeder ve oyuncunun rozet listesini döndürür.
 * PRIMARY KEY (player_id, badge_id) + ON CONFLICT DO NOTHING: aynı rozet iki kez kazanılamaz.
 * @returns badges: profilde gösterilecekler (pasif rozet yalnızca kazanılmışsa görünür) · newIds: bu çağrıda kazanılanlar
 */
export async function awardBadges(playerId: string, stats: PlayerStats): Promise<{ badges: BadgeProgress[]; newIds: string[] }> {
  const db = await getDb();
  const rows = await db.query<BadgeRow>(
    `SELECT b.id, b.name, b.description, b.icon, b.hexad, b.stat, b.target, b.active, ub.player_id IS NOT NULL AS owned
     FROM badges b LEFT JOIN user_badges ub ON ub.badge_id = b.id AND ub.player_id = $1
     WHERE b.active OR ub.player_id IS NOT NULL
     ORDER BY b.sort_order, b.created_at`,
    [playerId],
  );
  const owned = new Set(rows.filter((r) => r.owned).map((r) => r.id));
  const progress = evaluateBadges(
    stats,
    rows.map(({ id, name, description, icon, hexad, stat, target }) => ({ id, name, description, icon, hexad, stat, target })),
  );

  const reached = progress.filter((b) => b.earned && !owned.has(b.id)).map((b) => b.id);
  const added =
    reached.length === 0
      ? []
      : await db.query<{ badge_id: string }>(
          "INSERT INTO user_badges (player_id, badge_id) SELECT $1, unnest($2::text[]) ON CONFLICT DO NOTHING RETURNING badge_id",
          [playerId, reached],
        );
  return {
    badges: progress.map((b) => (owned.has(b.id) ? { ...b, earned: true, current: b.target } : b)),
    newIds: added.map((a) => a.badge_id),
  };
}
