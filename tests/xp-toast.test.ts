import { describe, expect, it } from "vitest";
import { formatXp } from "@/components/XpToast";

describe("XP bildirimi (XpToast)", () => {
  it("kazanılan XP'yi artı işaretiyle yazar", () => {
    expect(formatXp(40)).toBe("+40 XP");
  });

  it("binlik ayracı Türkçe noktadır", () => {
    expect(formatXp(1446)).toBe("+1.446 XP");
  });

  it("küsuratı yuvarlar, eksi değeri sıfır gösterir", () => {
    expect(formatXp(24.6)).toBe("+25 XP");
    expect(formatXp(-10)).toBe("+0 XP");
  });
});
