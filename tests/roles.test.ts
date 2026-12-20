/**
 * Roller ve yönetici paneli (Hafta 12–13): demo hesapları ve yönetici rolü, rol kontrolü (401/403),
 * rozet yönetiminin veri katmanı ve şeması. Bellekte PGlite.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import { ensureAccounts } from "@/lib/db/accounts";
import { registerPlayer, authenticate, type Viewer } from "@/lib/auth";
import { createBadge, deleteBadge, getBadge, listBadges, updateBadge } from "@/lib/badge-admin";
import { BadgeCreateSchema, BadgeUpdateSchema, parseInput } from "@/lib/schemas";

// requireApiRole / requireActionRole oturumu getViewer'dan okur; testte çerez olmadığı için getViewer taklit edilir
const viewer = vi.hoisted(() => ({ current: null as Viewer | null }));
vi.mock("@/lib/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth")>()),
  getViewer: async () => viewer.current,
}));
const { requireActionRole, requireApiRole } = await import("@/lib/session");

const asViewer = (id: string, role: Viewer["role"]): Viewer => ({ id, role, name: id, initials: "X", color: "bg-info", level: 1, rating: 4, email: `${id}@test.com` });

describe("Rol kontrolü (veri erişim katmanı)", () => {
  beforeEach(() => {
    viewer.current = null;
  });

  it("Route Handler: giriş yoksa 401, oyuncu yönetici işine 403, yönetici geçer", async () => {
    const none = await requireApiRole("ADMIN");
    expect(none.ok).toBe(false);
    if (!none.ok) expect(none.response.status).toBe(401);

    viewer.current = asViewer("ayse", "PLAYER");
    const player = await requireApiRole("ADMIN");
    expect(player.ok).toBe(false);
    if (!player.ok) {
      expect(player.response.status).toBe(403);
      expect(await player.response.json()).toEqual({ error: "Bu işlem için yetkin yok." });
    }
    expect((await requireApiRole()).ok).toBe(true); // rol şartı yoksa giriş yeterli

    viewer.current = asViewer("hoca", "ADMIN");
    expect((await requireApiRole("ADMIN")).ok).toBe(true);
  });

  it("Server Action: oyuncu yönetici eylemini çağırırsa hata mesajı döner", async () => {
    expect(await requireActionRole("ADMIN")).toEqual({ error: "Bu işlem için giriş yapmalısın." });
    viewer.current = asViewer("ayse", "PLAYER");
    expect(await requireActionRole("ADMIN")).toEqual({ error: "Bu işlem için yönetici olmalısın." });
  });
});

describe("Demo hesapları ve yönetici rolü (ortam değişkenlerinden)", () => {
  const env = {
    QADRO_DEMO_PLAYER_EMAIL: "Oyuncu@Demo.Test",
    QADRO_DEMO_PLAYER_PASSWORD: "oyuncu-sifre-1",
    QADRO_DEMO_ADMIN_EMAIL: "yonetici@demo.test",
    QADRO_DEMO_ADMIN_PASSWORD: "yonetici-sifre-1",
  };

  it("değişken yoksa hiçbir şey değişmez; yeni kayıt PLAYER rolüyle başlar", async () => {
    await ensureAccounts(await getDb(), {});
    const id = await registerPlayer("Yeni Oyuncu", "yeni@test.com", "parola1234");
    const [row] = await (await getDb()).query<{ role: string }>("SELECT role::text AS role FROM players WHERE id = $1", [id]);
    expect(row.role).toBe("PLAYER");
  });

  it("yönetici demo hesabı ADMIN rolüyle açılır; iki demo hesabıyla da giriş yapılabilir", async () => {
    const db = await getDb();
    await ensureAccounts(db, env);
    await ensureAccounts(db, env); // ikinci çalıştırma bir şey değiştirmez
    const rows = await db.query<{ id: string; role: string; email: string }>(
      "SELECT id, role::text AS role, email FROM players WHERE id IN ('atahan', 'demo-yonetici') ORDER BY id",
    );
    expect(rows).toEqual([
      { id: "atahan", role: "PLAYER", email: "oyuncu@demo.test" },
      { id: "demo-yonetici", role: "ADMIN", email: "yonetici@demo.test" },
    ]);
    expect(await authenticate("oyuncu@demo.test", "oyuncu-sifre-1")).toBe("atahan");
    expect(await authenticate("yonetici@demo.test", "yonetici-sifre-1")).toBe("demo-yonetici");
  });

  it("QADRO_ADMIN_EMAILS'teki kayıtlı hesap yönetici yapılır", async () => {
    const db = await getDb();
    const id = await registerPlayer("Eray", "eray@test.com", "parola1234");
    await ensureAccounts(db, { QADRO_ADMIN_EMAILS: " ERAY@test.com , yok@test.com" });
    const [row] = await db.query<{ role: string }>("SELECT role::text AS role FROM players WHERE id = $1", [id]);
    expect(row.role).toBe("ADMIN");
  });
});

describe("Rozet yönetimi", () => {
  const yeni = { id: "ilk-yardim", name: "İlk Yardım", description: "Bir S.O.S çağrısına yanıt ver.", icon: "LifeBuoy", hexad: "Philanthropist", stat: "sosAnswered", target: "1" };

  it("şema: formdan metin gelen hedef sayıya çevrilir; geçersiz kimlik ve bilinmeyen koşul reddedilir", () => {
    expect(parseInput(BadgeCreateSchema, yeni)).toMatchObject({ ok: true, value: { target: 1, active: true } });
    const bad = parseInput(BadgeCreateSchema, { ...yeni, id: "İlk Yardım", stat: "uydurma", target: "0" });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(Object.keys(bad.fields).sort()).toEqual(["id", "stat", "target"]);
    // Güncellemede varsayılan yok: yalnızca hedef gönderilince "active" sessizce true olmaz
    expect(parseInput(BadgeUpdateSchema, { target: 3 })).toEqual({ ok: true, value: { target: 3 } });
  });

  it("ekle, aynı kimlikle ikinci kez ekleme reddedilir, kısmi güncelle", async () => {
    const parsed = parseInput(BadgeCreateSchema, yeni);
    if (!parsed.ok) throw new Error("şema");
    expect(await createBadge(parsed.value)).toMatchObject({ id: "ilk-yardim", target: 1, active: true, earnedCount: 0 });
    expect(await createBadge(parsed.value)).toBeNull();
    expect(await updateBadge("ilk-yardim", { target: 2, active: false })).toMatchObject({ target: 2, active: false, name: "İlk Yardım" });
    expect(await updateBadge("olmayan", { target: 2 })).toBeUndefined();
    expect((await listBadges()).map((b) => b.id)).toContain("ilk-yardim");
  });

  it("kazanılmış rozet silinemez (pasifleştirilir), kazanılmamış silinir", async () => {
    const db = await getDb();
    await db.query("INSERT INTO user_badges (player_id, badge_id) VALUES ('ahmet', 'ilk-duduk') ON CONFLICT DO NOTHING");
    expect(await deleteBadge("ilk-duduk")).toBe("in_use");
    expect(await deleteBadge("ilk-yardim")).toBe("deleted");
    expect(await getBadge("ilk-yardim")).toBeUndefined();
    expect(await deleteBadge("ilk-yardim")).toBe("not_found");
  });
});
