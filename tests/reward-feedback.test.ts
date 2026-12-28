/** İşlem sonrası ödül gösterimi: hangi pencere, hangi sırayla */
import { describe, expect, it } from "vitest";
import { rewardSteps, type Reward } from "@/components/RewardFeedback";

const badge = (id: string): Reward["newBadges"][number] => ({ id, name: id, description: "Açıklama", icon: "Flag" });
const reward = (extra: Partial<Reward> = {}): Reward => ({ xp: 40, totalXp: 1190, level: 4, levelUp: false, newBadges: [], ...extra });
const kinds = (r: Reward) => rewardSteps(r).map((s) => (s.kind === "badge" ? s.badge.id : s.kind));

describe("Ödül geri bildirimi", () => {
  it("yalnızca XP kazanılınca tek bildirim çıkar", () => {
    expect(kinds(reward())).toEqual(["xp"]);
  });

  it("sıra: XP, seviye, sonra her yeni rozet", () => {
    expect(kinds(reward({ levelUp: true, newBadges: [badge("ilk-yardim"), badge("kurtarici")] }))).toEqual(["xp", "level", "ilk-yardim", "kurtarici"]);
  });

  it("XP kazandırmayan işlem '+0 XP' göstermez", () => {
    expect(kinds(reward({ xp: 0 }))).toEqual([]);
  });
});
