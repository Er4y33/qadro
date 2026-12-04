import { describe, expect, it } from "vitest";
import { BADGES } from "@/lib/badges";
import { BADGE_ICONS } from "@/components/BadgeGrid";

describe("Rozet açıldı penceresi (BadgeUnlocked)", () => {
  it("her rozetin gösterilecek bir ikonu var", () => {
    // Yeni rozet eklenip ikonu BADGE_ICONS'a eklenmezse pencere boş ikonla açılırdı
    for (const badge of BADGES) {
      expect(BADGE_ICONS[badge.icon], `${badge.name} rozetinin ikonu yok`).toBeDefined();
    }
  });

  it("her rozetin pencerede gösterilecek adı ve açıklaması var", () => {
    for (const badge of BADGES) {
      expect(badge.name.trim(), badge.id).not.toBe("");
      expect(badge.description.trim(), badge.id).not.toBe("");
    }
  });
});
