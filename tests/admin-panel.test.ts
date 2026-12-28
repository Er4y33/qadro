/** Yönetici paneli: şikâyet listesi, puan geçmişi ve XP düzeltme (rol kontrolü Server Action'da yeniden yapılır). */
import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Viewer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureAccounts } from "@/lib/db/accounts";
import { listReports } from "@/lib/report-admin";
import { reportPlayer } from "@/lib/safety";
import { adjustXp, getXpHistory, listXpPlayers } from "@/lib/xp-admin";
import { getTotalXp } from "@/lib/xp";

const viewer = vi.hoisted(() => ({ current: null as Viewer | null }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/auth", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/auth")>()), getViewer: async () => viewer.current }));
const { adjustXpAction } = await import("@/app/yonetim/actions");

const ADMIN = "demo-yonetici";
const as = (id: string, role: Viewer["role"]): Viewer => ({ id, role, name: id, initials: "X", color: "bg-info", level: 1, rating: 4, email: "x@test.com" });
const form = (v: Record<string, string>) => {
  const f = new FormData();
  for (const [k, x] of Object.entries({ playerId: "oguz", amount: "50", reason: "Eksik yazılan maç", requestId: randomUUID(), ...v })) f.set(k, x);
  return f;
};
const total = async (id: string) => getTotalXp(await getDb(), id);

beforeEach(async () => {
  await ensureAccounts(await getDb(), { QADRO_DEMO_ADMIN_EMAIL: "yonetici@demo.test", QADRO_DEMO_ADMIN_PASSWORD: "yonetici-sifre-1" });
  viewer.current = as(ADMIN, "ADMIN");
});

describe("XP düzeltme", () => {
  it("giriş yapmayan ve oyuncu eylemi çağıramaz", async () => {
    const before = await total("oguz");
    viewer.current = null;
    expect((await adjustXpAction({}, form({}))).error).toBe("Bu işlem için giriş yapmalısın.");
    viewer.current = as("can", "PLAYER");
    expect((await adjustXpAction({}, form({}))).error).toBe("Bu işlem için yönetici olmalısın.");
    expect(await total("oguz")).toBe(before);
  });

  it("artı ve eksi düzeltme yeni satır ekler; sebep, yönetici ve seviye güncellenir", async () => {
    const before = await total("oguz");
    expect((await adjustXpAction({}, form({ amount: "500" }))).saved).toBe("Düzeltme kaydedildi.");
    expect((await adjustXpAction({}, form({ amount: "-20", reason: "Yanlış puan" }))).saved).toBeTruthy();
    expect(await total("oguz")).toBe(before + 480);
    const history = (await getXpHistory("oguz"))!;
    expect(history.rows.slice(0, 2)).toMatchObject([
      { label: "Yönetici düzeltmesi", amount: -20, reason: "Yanlış puan", admin: "Demo Yönetici" },
      { amount: 500, reason: "Eksik yazılan maç" },
    ]);
    const [row] = await (await getDb()).query<{ level: number }>("SELECT level FROM players WHERE id = 'oguz'");
    expect(row.level).toBe(history.player.level);
  });

  it("aynı form iki kez gönderilirse puan bir kez yazılır", async () => {
    const before = await total("can");
    const input = { playerId: "can", amount: 30, reason: "Çift tıklama", requestId: randomUUID() };
    expect((await Promise.all([adjustXp(ADMIN, input), adjustXp(ADMIN, input)])).sort()).toEqual(["adjusted", "duplicate"]);
    expect(await total("can")).toBe(before + 30);
  });

  it("toplam sıfırın altına düşemez, eş zamanlı isteklerde de", async () => {
    const db = await getDb();
    await db.query("INSERT INTO players (id, name) VALUES ('sifir', 'Sıfır Oyuncu')");
    const adjust = (amount: number) => adjustXp(ADMIN, { playerId: "sifir", amount, reason: "Deneme", requestId: randomUUID() });
    expect(await adjust(100)).toBe("adjusted");
    expect((await Promise.all([adjust(-60), adjust(-60)])).sort()).toEqual(["adjusted", "below_zero"]);
    expect(await total("sifir")).toBe(40);
  });

  it("geçersiz sayı, kısa sebep, olmayan oyuncu ve kendi puanı reddedilir; yazılanlar forma geri döner", async () => {
    for (const amount of ["0", "501", "-501", "1.5", "1e2", "", "abc"]) {
      const s = await adjustXpAction({}, form({ amount }));
      expect(s.fields?.amount, amount).toBeTruthy();
      expect(s.values?.reason).toBe("Eksik yazılan maç");
    }
    expect((await adjustXpAction({}, form({ reason: " a " }))).fields?.reason).toBeTruthy();
    expect((await adjustXpAction({}, form({ requestId: "x" }))).error).toContain("sayfayı yenile");
    expect((await adjustXpAction({}, form({ playerId: "yok" }))).error).toBe("Oyuncu bulunamadı.");
    expect((await adjustXpAction({}, form({ playerId: ADMIN }))).error).toBe("Kendi puanını düzeltemezsin.");
  });
});

describe("Puan geçmişi", () => {
  it("satırların toplamı oyuncunun XP'sine eşittir ve maç adı görünür", async () => {
    const h = (await getXpHistory("emre"))!;
    expect(h.rows.length).toBeLessThan(50);
    expect(h.rows.reduce((n, r) => n + r.amount, 0)).toBe(h.player.xp);
    expect(h.rows.some((r) => r.match)).toBe(true);
    expect(await getXpHistory("yok")).toBeNull();
  });

  it("arama Türkçe harflere uyar; sonuçta e-posta yoktur", async () => {
    await (await getDb()).query("INSERT INTO players (id, name, email) VALUES ('ilkay', 'İlkay Işık', 'ilkay@test.com')");
    expect((await listXpPlayers("ilkay ış")).map((p) => p.id)).toEqual(["ilkay"]);
    expect(await listXpPlayers("%")).toEqual([]);
    expect(JSON.stringify(await listXpPlayers("ilkay"))).not.toContain("@");
  });
});

describe("Şikâyetler", () => {
  it("en yenisi üstte listelenir; 3 farklı kişi şikâyet edince 'mesajları gizli' olur", async () => {
    await reportPlayer("can", { targetId: "yusuf", reason: "kufur", note: "Sahada küfretti" });
    expect((await listReports())[0]).toMatchObject({ reason: "Küfür veya hakaret", note: "Sahada küfretti", target: { id: "yusuf" }, message: null, reporters: 1, hidden: false });
    await reportPlayer("emre", { targetId: "yusuf", reason: "taciz" });
    await reportPlayer("burak", { targetId: "yusuf", reason: "diger" });
    expect((await listReports())[0]).toMatchObject({ reporters: 3, hidden: true });
  });

  it("mesaj şikâyetinde mesajın kendisi ve maçı görünür", async () => {
    const db = await getDb();
    const [msg] = await db.query<{ id: string; match_id: string }>(
      `INSERT INTO messages (match_id, sender_id, body)
       SELECT match_id, player_id, 'Kötü mesaj' FROM match_participants WHERE player_id = 'mert' AND match_id IN (SELECT match_id FROM match_participants WHERE player_id = 'can') LIMIT 1
       RETURNING id::text AS id, match_id`,
    );
    expect(await reportPlayer("can", { messageId: Number(msg.id), reason: "spam" })).toEqual({ ok: true });
    const [row] = await listReports();
    expect(row.message?.body).toBe("Kötü mesaj");
    expect(row.message?.match).toBeTruthy();
  });
});
