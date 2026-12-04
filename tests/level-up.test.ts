import { describe, expect, it } from "vitest";
import { levelUpSummary } from "@/components/LevelUpDialog";

describe("Seviye atlama penceresi (LevelUpDialog)", () => {
  it("seviyeye tam ulaşınca ilerleme sıfırdan başlar", () => {
    // Seviye 5 için toplam 1.446 XP gerekir (100 + 255 + 441 + 650)
    expect(levelUpSummary(1446)).toEqual({ from: 4, to: 5, current: 0, needed: 878, remaining: 878 });
  });

  it("seviyeyi geçen XP sonraki seviyenin ilerlemesine sayılır", () => {
    expect(levelUpSummary(140)).toEqual({ from: 1, to: 2, current: 40, needed: 255, remaining: 215 });
  });

  it("ilk seviyede 'önceki seviye' 1'in altına inmez", () => {
    expect(levelUpSummary(0).from).toBe(1);
    expect(levelUpSummary(-50).to).toBe(1);
  });
});
