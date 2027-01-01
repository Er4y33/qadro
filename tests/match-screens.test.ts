import { describe, expect, it } from "vitest";
import { TIMES } from "@/components/CreateMatchWizard";
import { countdownLabel } from "@/components/SosCall";

/** S.O.S geri sayımı ve Maç Oluştur'daki başlangıç saatleri */

const HOUR = 3_600_000;

describe("countdownLabel", () => {
  it("maça kalan süreyi saat:dakika:saniye olarak yazar", () => {
    expect(countdownLabel(1.75 * HOUR)).toBe("01:45:00");
    expect(countdownLabel(59_000)).toBe("00:00:59");
  });

  it("bir günden uzun süreyi gün ile yazar", () => {
    expect(countdownLabel(24 * HOUR - 1000)).toBe("23:59:59");
    expect(countdownLabel(51 * HOUR + 10 * 60_000)).toBe("2 gün 03:10:00");
  });

  it("süre dolunca eksiye düşmez", () => {
    expect(countdownLabel(0)).toBe("Maç başladı");
    expect(countdownLabel(-HOUR)).toBe("Maç başladı");
  });
});

describe("TIMES", () => {
  it("sabahtan geceye saat başı seçenek sunar", () => {
    expect(TIMES).toHaveLength(16);
    expect(TIMES[0]).toBe("08:00");
    expect(TIMES).toContain("10:00");
    expect(TIMES.at(-1)).toBe("23:00");
  });
});
