import "server-only";
import type { BadgeIcon } from "./badges";
import { getDb } from "./db";
import { levelFromXp } from "./gamification";
import { awardBadges } from "./player-badges";
import { getPlayerStats } from "./players";
import { getTotalXp } from "./xp";

/**
 * Bir işlemin ödül özeti: API yanıtına eklenir, arayüz buna göre XP bildirimi, seviye ve rozet penceresi gösterir.
 */
export interface RewardSummary {
  totalXp: number;
  level: number;
  levelUp: boolean;
  newBadges: { id: string; name: string; description: string; icon: BadgeIcon }[];
}

/**
 * İşlemi çalıştırır ve öncesiyle sonrasını karşılaştırır.
 * Rozetler işlemden önce de değerlendirilir: eskiden hak edilmiş ama henüz kaydedilmemiş rozetler
 * "bu işlemle kazandın" diye gösterilmesin.
 */
export async function withRewards<T extends { ok: boolean }>(playerId: string, action: () => Promise<T>): Promise<{ result: T; rewards: RewardSummary | null }> {
  const db = await getDb();
  await awardBadges(playerId, await getPlayerStats(playerId));
  const levelBefore = levelFromXp(await getTotalXp(db, playerId)).level;

  const result = await action();
  if (!result.ok) return { result, rewards: null };

  const { badges, newIds } = await awardBadges(playerId, await getPlayerStats(playerId));
  const totalXp = await getTotalXp(db, playerId);
  const { level } = levelFromXp(totalXp);
  return {
    result,
    rewards: {
      totalXp,
      level,
      levelUp: level > levelBefore,
      newBadges: badges.filter((b) => newIds.includes(b.id)).map(({ id, name, description, icon }) => ({ id, name, description, icon })),
    },
  };
}
