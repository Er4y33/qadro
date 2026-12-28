/** Ana sayfadaki maç listesi: başlamış maç yalnızca kadrosuna görünür. Demo turunun ekranları oyuncu hesabıyla açılabilmeli. */
import { describe, expect, it } from "vitest";
import { getDb } from "@/lib/db";
import { DEMO_STEPS } from "@/lib/demo-steps";
import { DEFAULT_FILTERS, filterMatches } from "@/lib/filters";
import { listMatches } from "@/lib/matches";

const HOUR = 3_600_000;

async function addMatch(id: string, hoursFromNow: number, players: string[]) {
  const db = await getDb();
  await db.query(
    `INSERT INTO matches (id, venue_id, title, sport, format, starts_at, price, capacity, min_level, organizer_id)
     VALUES ($1, 'elbistan-salon', $1, 'basketbol', '3v3', $2, 0, 6, 1, $3)`,
    [id, new Date(Date.now() + hoursFromNow * HOUR).toISOString(), players[0]],
  );
  for (const p of players) await db.query("INSERT INTO match_participants (match_id, player_id) VALUES ($1, $2)", [id, p]);
}
const find = async (viewer: string, id: string) => (await listMatches(viewer)).find((m) => m.id === id);

describe("Maç listesi", () => {
  it("başlamamış maç herkese görünür ve eksiği varsa acildir", async () => {
    await addMatch("liste-yakin", 2, ["can", "emre"]);
    expect(await find("oguz", "liste-yakin")).toMatchObject({ started: false, tag: "acil" });
  });

  it("başlamış maç kadroda olmayana görünmez; kadrosuna 3 saat boyunca 'başladı' olarak görünür", async () => {
    await addMatch("liste-basladi", -1, ["can", "emre"]);
    await addMatch("liste-eski", -4, ["can", "emre"]);
    expect(await find("oguz", "liste-basladi")).toBeUndefined();
    expect(await find("emre", "liste-basladi")).toMatchObject({ started: true, tag: "yeni" });
    expect(await find("emre", "liste-eski")).toBeUndefined();
  });

  it("'Yalnızca boş yeri olan maçlar' filtresi başlamış maçı göstermez", async () => {
    const all = await listMatches("emre");
    const ids = filterMatches(all, { ...DEFAULT_FILTERS, openOnly: true }, { now: new Date(), viewerLevel: 99 }).map((m) => m.id);
    expect(ids).toContain("liste-yakin");
    expect(ids).not.toContain("liste-basladi");
  });
});

describe("Demo turu", () => {
  it("oyuncu hesabıyla yapılır: hiçbir adım yönetici sayfasına gitmez", () => {
    expect(DEMO_STEPS.map((s) => s.path).filter((p) => p.startsWith("/panel") || p.startsWith("/yonetim"))).toEqual([]);
  });
});
