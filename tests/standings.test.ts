/** XP sıralaması: hafta / sezon / tüm zamanlar, ilk 10 ve bakan oyuncunun kendi satırı */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/season/route";
import { getDb } from "@/lib/db";
import { weekRange } from "@/lib/gamification";
import { getStandings, STANDINGS_SIZE } from "@/lib/progress";

vi.mock("@/lib/auth", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/auth")>()), getViewer: async () => null }));

// 2040 yılı: örnek verinin XP'si bu tarihlere karışmaz. 11 Ocak 2040 çarşamba.
const NOW = new Date("2040-01-11T12:00:00Z");
const add = async (playerId: string, amount: number, at: string, ref: string) =>
  (await getDb()).query("INSERT INTO xp_transactions (player_id, action, amount, ref_key, created_at) VALUES ($1, 'ratedOthers', $2, $3, $4)", [playerId, amount, ref, at]);

describe("Hafta aralığı", () => {
  it("Türkiye saatiyle pazartesi 00:00'da başlar ve 7 gün sürer", () => {
    const { start, end } = weekRange(NOW);
    expect(start.toISOString()).toBe("2040-01-08T21:00:00.000Z");
    expect(end.toISOString()).toBe("2040-01-15T21:00:00.000Z");
  });

  it("pazar 23:59 eski haftada, pazartesi 00:00 yeni haftadadır", () => {
    expect(weekRange(new Date("2040-01-15T20:59:59Z")).start.toISOString()).toBe("2040-01-08T21:00:00.000Z");
    expect(weekRange(new Date("2040-01-15T21:00:00Z")).start.toISOString()).toBe("2040-01-15T21:00:00.000Z");
  });
});

describe("XP sıralaması", () => {
  beforeAll(async () => {
    const db = await getDb();
    for (let i = 1; i <= 12; i++) {
      await db.query("INSERT INTO players (id, name, initials) VALUES ($1, $2, 'S')", [`sira-${i}`, `Sıra ${String(i).padStart(2, "0")}`]);
      await add(`sira-${i}`, 200 - i * 10, "2040-01-10T10:00:00Z", "t:hafta"); // 190, 180 … 80
    }
    await add("sira-12", 500, "2040-01-08T20:59:00Z", "t:gecen-hafta"); // pazar 23:59: bu haftaya girmez, sezona girer
    await add("sira-11", 900, "2039-11-30T20:00:00Z", "t:gecen-sezon"); // Kış sezonu 1 Aralık'ta başlar
  });

  it("hafta: yalnızca bu haftanın XP'si; ilk 10 listelenir, 12. oyuncu kendi satırını ve ilk 10'a kalan XP'yi görür", async () => {
    const s = await getStandings("week", "sira-12", NOW);
    expect(s.entries).toHaveLength(STANDINGS_SIZE);
    expect(s.entries[0]).toMatchObject({ playerId: "sira-1", xp: 190, rank: 1 });
    expect(s.players).toBe(12);
    expect(s.me).toMatchObject({ xp: 80, rank: 12 });
    expect(s.goal).toEqual({ target: "İlk 10'a", gap: 20 });
  });

  it("sezon: geçen haftanın XP'si de sayılır, sıra değişir; birincinin hedefi yoktur", async () => {
    const s = await getStandings("season", "sira-12", NOW);
    expect(s.me).toMatchObject({ xp: 580, rank: 1 });
    expect(s.goal).toBeNull();
    expect(s.entries.find((e) => e.playerId === "sira-11")).toBeUndefined(); // geçen sezonun 900 XP'si sayılmadı
  });

  it("tüm zamanlar: önceki sezonlar da toplanır", async () => {
    expect((await getStandings("all", "sira-11", NOW)).me?.xp).toBe(990);
  });

  it("XP'si olmayan ya da giriş yapmamış biri için kendi satırı boştur", async () => {
    expect(await getStandings("week", "atahan", NOW)).toMatchObject({ me: null, goal: null });
    expect(await getStandings("week", null, NOW)).toMatchObject({ me: null, goal: null });
  });

  it("API: varsayılan dönem sezondur, bilinmeyen dönem 400 alır", async () => {
    const ok = await GET(new Request("http://x/api/season"));
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({ period: "season", me: null });
    expect((await GET(new Request("http://x/api/season?period=toString"))).status).toBe(400);
  });
});
