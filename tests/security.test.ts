/**
 * Güvenlik incelemesinde (Aralık 2026) bulunan açıkların testleri: her test, açık geri gelirse kırılır.
 * README → "Güvenlik incelemesi" tablosuyla aynı sırada.
 */
import { describe, expect, it, vi } from "vitest";
import { changePassword, deleteAccount, registerPlayer, startSession, tryLogin, type Viewer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { resetDemo } from "@/lib/demo";
import { joinMatch, leaveMatch } from "@/lib/matches";
import { decideRequest, removeParticipant, requestToJoin } from "@/lib/requests";
import { answerSos, createSos } from "@/lib/sos";
import { GET as getMatchRoute } from "@/app/api/matches/[id]/route";
import { GET as logoutRoute } from "@/app/api/auth/logout/route";

// İsteğin çerezleri: testte basit bir harita
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  }),
}));

const HOUR = 3_600_000;

async function match(id: string, startsInHours: number, players: string[], options: { approval?: boolean; isPublic?: boolean } = {}) {
  const db = await getDb();
  await db.query(
    `INSERT INTO matches (id, venue_id, title, sport, format, starts_at, capacity, organizer_id, requires_approval, is_public)
     VALUES ($1, 'elbistan-sentetik', 'Test Maçı', 'futbol', '5v5', $2, 10, $3, $4, $5)`,
    [id, new Date(Date.now() + startsInHours * HOUR).toISOString(), players[0], options.approval ?? false, options.isPublic ?? true],
  );
  for (const p of players) await db.query("INSERT INTO match_participants (match_id, player_id) VALUES ($1, $2)", [id, p]);
}
const inSquad = async (matchId: string, playerId: string) =>
  (await (await getDb()).query("SELECT 1 FROM match_participants WHERE match_id = $1 AND player_id = $2", [matchId, playerId])).length === 1;

describe("1–2. Başlamış maçın kadrosu kilitli", () => {
  it("bitmiş maça katılınamaz; bekleyen istek de onaylanamaz", async () => {
    await match("g-bitmis", -5, ["ahmet", "can", "burak"]);
    expect(await joinMatch("g-bitmis", "enes")).toBe("started");
    await requestToJoin("g-bitmis", "enes");
    expect(await decideRequest("g-bitmis", "ahmet", "enes", "approve")).toMatchObject({ ok: false, status: 409 });
    expect(await inSquad("g-bitmis", "enes")).toBe(false);
  });

  it("maçtan sonra ayrılıp 'Gelmedi' kaydı silinemez; organizatör de oyuncu çıkaramaz", async () => {
    expect(await leaveMatch("g-bitmis", "can")).toBe("started");
    expect(await removeParticipant("g-bitmis", "ahmet", "can")).toMatchObject({ ok: false, status: 409 });
    expect(await inSquad("g-bitmis", "can")).toBe(true);
  });

  it("başlamamış maçta katılma ve ayrılma eskisi gibi çalışır", async () => {
    await match("g-gelecek", 5, ["ahmet"]);
    expect(await joinMatch("g-gelecek", "enes")).toBe("joined");
    expect(await leaveMatch("g-gelecek", "enes")).toBe("left");
  });
});

describe("3 ve 7. Şifre deneme sınırı", () => {
  it("aynı anda gelen 20 denemeden yalnızca 5'i şifre kontrolüne ulaşır", async () => {
    const results = await Promise.all(Array.from({ length: 20 }, (_, i) => tryLogin("yaris@ornek.com", `10.1.0.${i}`)));
    expect(results.filter(Boolean).length).toBeLessThanOrEqual(5);
  });

  it("şifre değiştirme ve hesap silme de 5 hatalı denemeden sonra 429 verir; giriş kilitlenmez", async () => {
    const id = (await registerPlayer("Deneme Kişi", "deneme@ornek.com", "sifre12345"))!;
    const me = { id, email: "deneme@ornek.com" } as Viewer;
    for (let i = 0; i < 4; i++) expect(await changePassword(me, "yanlis", "yenisifre1")).toMatchObject({ status: 401 });
    expect(await deleteAccount(me, "yanlis")).toMatchObject({ status: 401 });
    expect(await changePassword(me, "sifre12345", "yenisifre1")).toMatchObject({ ok: false, status: 429 });
    expect(await deleteAccount(me, "sifre12345")).toMatchObject({ ok: false, status: 429 });
    expect(await tryLogin("deneme@ornek.com", "1.2.3.4")).toBe(true);
  });
});

describe("5. Maç bilgisi giriş ister", () => {
  const call = (id: string) => getMatchRoute(new Request("http://localhost"), { params: Promise.resolve({ id }) });

  it("girişsiz 401; giriş yapan oyuncu bağlantısını bildiği gizli maçı görebilir", async () => {
    await match("g-gizli", 5, ["ahmet"], { isPublic: false });
    jar.clear();
    expect((await call("g-gizli")).status).toBe(401);
    await startSession("can");
    expect((await call("g-gizli")).status).toBe(200);
  });
});

describe("6. S.O.S organizatör onayını atlayamaz", () => {
  it("onaylı katılımlı maçta çağrıyı yalnızca organizatör açabilir; yanıt veren doğrudan kadroya girer", async () => {
    await match("g-onayli", 5, ["ahmet", "can"], { approval: true });
    expect(await createSos("g-onayli", "can", "Kaleci")).toMatchObject({ ok: false, status: 403 });
    const call = await createSos("g-onayli", "ahmet", "Kaleci");
    if (!call.ok) throw new Error(call.error);
    expect(await answerSos(call.id, "enes")).toMatchObject({ ok: true });
    expect(await inSquad("g-onayli", "enes")).toBe(true);
  });
});

describe("8–9. Beklenmeyen hatalar ve GET ile çıkış", () => {
  it("aynı anda başlatılan demolar birbirini bozmaz", async () => {
    await Promise.all([resetDemo(), resetDemo(), resetDemo()]);
    const db = await getDb();
    const [row] = await db.query<{ matches: number; calls: number }>(
      `SELECT (SELECT count(*)::int FROM matches WHERE id LIKE 'demo-%') AS matches,
              (SELECT count(*)::int FROM sos_calls WHERE match_id = 'demo-sos-mac') AS calls`,
    );
    expect(row).toEqual({ matches: 7, calls: 1 });
  });

  it("aynı e-postayla eş zamanlı kayıtta tek hesap açılır, diğerleri null (API 409)", async () => {
    const ids = await Promise.all([1, 2, 3].map(() => registerPlayer("Eş Zamanlı", "es@ornek.com", "sifre12345")));
    expect(ids.filter(Boolean)).toHaveLength(1);
  });

  it("sayı sınırını aşan S.O.S numarası 404", async () => {
    expect(await answerSos("99999999999999999999", "can")).toMatchObject({ ok: false, status: 404 });
  });

  it("GET /api/auth/logout geçerli oturumu kapatmaz, geçersiz çerezi temizler", async () => {
    const logout = async () => (await logoutRoute(new Request("http://localhost/api/auth/logout"))).headers.get("location");
    await startSession("can");
    expect(await logout()).toBe("http://localhost/");
    expect(jar.has("qadro_session")).toBe(true);
    jar.set("qadro_session", "gecersiz");
    expect(await logout()).toBe("http://localhost/giris");
    expect(jar.has("qadro_session")).toBe(false);
  });
});
