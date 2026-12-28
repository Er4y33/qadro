/**
 * Puan geçmişi (xp_transactions) ve kazanılan rozetler (user_badges).
 * Ana güvence: geçmişteki satırların toplamı, oylardan sıfırdan yapılan hesapla her oyuncu için aynı çıkmalı.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { createBadge, updateBadge } from "@/lib/badge-admin";
import { getDb } from "@/lib/db";
import { resetDemo } from "@/lib/demo";
import { resolveAttendanceCounts, resolveMvp, resolveOnTime, XP_REWARDS } from "@/lib/gamification";
import { leaveMatch } from "@/lib/matches";
import { getPlayer, getProfile } from "@/lib/players";
import { allTimeXp } from "@/lib/progress";
import { submitReviews } from "@/lib/reviews";
import { withRewards } from "@/lib/rewards";
import { answerSos, createSos } from "@/lib/sos";
import { backfillXp } from "@/lib/xp";

const HOUR = 3_600_000;

/** Puan geçmişinden bağımsız hesap: tablo eklenmeden önce profilin kullandığı formül, doğrudan oylardan */
async function xpFromVotes(): Promise<Record<string, number>> {
  const db = await getDb();
  const xp: Record<string, number> = {};
  const add = (id: string, n: number) => (xp[id] = (xp[id] ?? 0) + n);
  const attendance = await db.query<{ player_id: string; total: number; absent: number; late: number }>(
    `SELECT mp.player_id, count(r.target_id)::int AS total, count(*) FILTER (WHERE r.attended = false)::int AS absent,
            count(*) FILTER (WHERE r.late)::int AS late
     FROM match_participants mp JOIN matches m ON m.id = mp.match_id AND m.starts_at < now()
     LEFT JOIN match_reviews r ON r.match_id = mp.match_id AND r.target_id = mp.player_id
     GROUP BY mp.player_id, mp.match_id`,
  );
  for (const a of attendance) {
    if (resolveAttendanceCounts(a.total, a.absent)) add(a.player_id, XP_REWARDS.matchAttended);
    if (resolveOnTime(a.total, a.absent, a.late)) add(a.player_id, XP_REWARDS.onTime);
  }
  for (const r of await db.query<{ id: string }>("SELECT reviewer_id AS id FROM match_reviews")) add(r.id, XP_REWARDS.ratedOthers);
  for (const r of await db.query<{ id: string }>("SELECT answered_by AS id FROM sos_calls WHERE answered_by IS NOT NULL")) add(r.id, XP_REWARDS.sosAnswered);
  const votes = await db.query<{ match_id: string; target_id: string; n: number }>(
    "SELECT match_id, target_id, count(*)::int AS n FROM match_mvp_votes GROUP BY match_id, target_id",
  );
  for (const id of new Set(votes.map((v) => v.match_id))) {
    const mvp = resolveMvp(votes.filter((v) => v.match_id === id).map((v) => ({ targetId: v.target_id, count: v.n })));
    if (mvp) add(mvp, XP_REWARDS.mvp);
  }
  return xp;
}

const xpFromLedger = async () => Object.fromEntries((await allTimeXp()).map((e) => [e.playerId, e.xp]));

const actions = async (matchId: string, playerId: string) => {
  const db = await getDb();
  const rows = await db.query<{ action: string }>("SELECT action FROM xp_transactions WHERE ref_key = $1 AND player_id = $2 ORDER BY action", [
    `match:${matchId}`,
    playerId,
  ]);
  return rows.map((r) => r.action);
};

/** Bir saat önce başlamış, verilen oyuncuların oynadığı maç */
async function playedMatch(id: string, players: string[]) {
  const db = await getDb();
  await db.query(
    `INSERT INTO matches (id, venue_id, title, sport, format, starts_at, capacity, organizer_id)
     VALUES ($1, 'elbistan-sentetik', 'Test Maçı', 'futbol', '5v5', $2, 10, $3)`,
    [id, new Date(Date.now() - HOUR).toISOString(), players[0]],
  );
  for (const p of players) await db.query("INSERT INTO match_participants (match_id, player_id) VALUES ($1, $2)", [id, p]);
}
const vote = (playerId: string, attended = true) => ({ playerId, attended, praiseId: null });

beforeAll(async () => {
  await resetDemo();
});

describe("Eski maçların aktarılması (backfill)", () => {
  it("örnek geçmişte her oyuncunun toplamı oylardan yapılan hesapla aynı", async () => {
    const expected = await xpFromVotes();
    expect(Object.keys(expected).length).toBeGreaterThan(10);
    expect(await xpFromLedger()).toEqual(expected);
  });

  it("tablo boşaltılıp yeniden aktarılınca aynı sonuç çıkar; ikinci çalıştırma satır eklemez", async () => {
    const db = await getDb();
    const before = await xpFromLedger();
    await db.query("DELETE FROM xp_transactions");
    await backfillXp(db);
    expect(await xpFromLedger()).toEqual(before);
    const count = async () => (await db.query<{ n: number }>("SELECT count(*)::int AS n FROM xp_transactions"))[0].n;
    const n = await count();
    await backfillXp(db);
    expect(await count()).toBe(n);
  });

  it("maç XP'sinin tarihi kaydın değil maçın tarihidir (sezon sıralaması bozulmaz)", async () => {
    const db = await getDb();
    const rows = await db.query(
      `SELECT 1 FROM xp_transactions x JOIN matches m ON m.id = x.match_id
       WHERE x.action IN ('matchAttended', 'onTime', 'mvp') AND x.created_at <> m.starts_at`,
    );
    expect(rows).toHaveLength(0);
  });
});

describe("Değerlendirme → XP", () => {
  it("üçüncü 'Geldi' oyuyla maç XP'si yazılır; oylar çoğunlukla 'Gelmedi'ye dönerse geri alınır", async () => {
    await playedMatch("xp-karar", ["ahmet", "can", "burak", "mert", "oguz", "emre"]);
    await submitReviews("xp-karar", "can", [vote("ahmet")]);
    await submitReviews("xp-karar", "burak", [vote("ahmet")]);
    expect(await actions("xp-karar", "ahmet")).toEqual([]);
    await submitReviews("xp-karar", "mert", [vote("ahmet", false)]); // 3 oy, çoğunluk "Geldi"
    expect(await actions("xp-karar", "ahmet")).toEqual(["matchAttended", "onTime"]);
    await submitReviews("xp-karar", "oguz", [vote("ahmet", false)]); // 2–2: eşitlik oyuncu lehine
    expect(await actions("xp-karar", "ahmet")).toEqual(["matchAttended", "onTime"]);
    await submitReviews("xp-karar", "emre", [vote("ahmet", false)]); // 2–3: gelmedi
    expect(await actions("xp-karar", "ahmet")).toEqual([]);
    expect(await xpFromLedger()).toEqual(await xpFromVotes());
  });

  it("aynı değerlendirme iki kez gönderilirse (çift tıklama) XP bir kez yazılır, ikincisi 409", async () => {
    await playedMatch("xp-cift", ["ahmet", "can", "burak"]);
    const send = () => submitReviews("xp-cift", "can", [vote("ahmet"), vote("burak")]);
    const results = await Promise.all([send(), send()]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.find((r) => !r.ok)).toMatchObject({ status: 409 });
    expect(await actions("xp-cift", "can")).toEqual(["ratedOthers"]);
  });

  it("MVP oyları eşitlenince MVP XP'si geri alınır", async () => {
    await playedMatch("xp-mvp", ["ahmet", "can", "burak", "mert", "oguz", "emre"]);
    await submitReviews("xp-mvp", "burak", [vote("ahmet")], "ahmet");
    await submitReviews("xp-mvp", "mert", [vote("ahmet")], "ahmet");
    expect(await actions("xp-mvp", "ahmet")).toEqual(["mvp"]);
    await submitReviews("xp-mvp", "oguz", [vote("can")], "can");
    await submitReviews("xp-mvp", "emre", [vote("can")], "can");
    expect(await actions("xp-mvp", "ahmet")).toEqual([]);
    expect(await xpFromLedger()).toEqual(await xpFromVotes());
  });
});

describe("S.O.S → XP → rozet", () => {
  it("demo oyuncusu çağrıyı kabul edince +40 XP ve yalnızca 'İlk Yardım' rozetini kazanır", async () => {
    await resetDemo();
    const db = await getDb();
    const before = (await xpFromLedger()).atahan;
    const [call] = await db.query<{ id: string }>("SELECT id::text FROM sos_calls WHERE match_id = 'demo-sos-mac'");
    const { result, rewards } = await withRewards("atahan", () => answerSos(call.id, "atahan"));
    expect(result).toMatchObject({ ok: true, xp: 40 });
    expect(rewards).toMatchObject({ totalXp: before + 40, newBadges: [{ id: "ilk-yardim", name: "İlk Yardım" }] });
    const profile = await getProfile((await getPlayer("atahan"))!);
    expect(profile.totalXp).toBe(before + 40);
    expect(profile.badges.find((b) => b.id === "ilk-yardim")).toMatchObject({ earned: true });
  });

  it("ayrılıp aynı maçın yeni çağrısını kabul etmek ikinci kez XP ve ilerleme getirmez", async () => {
    const before = (await xpFromLedger()).atahan;
    expect(await leaveMatch("demo-sos-mac", "atahan")).toBe("left");
    const again = await createSos("demo-sos-mac", "mert", "Kaleci");
    if (!again.ok) throw new Error(again.error);
    const { result, rewards } = await withRewards("atahan", () => answerSos(again.id, "atahan"));
    expect(result).toMatchObject({ ok: true, xp: 0 });
    expect(rewards).toMatchObject({ levelUp: false, newBadges: [] });
    expect((await xpFromLedger()).atahan).toBe(before);
    expect((await getProfile((await getPlayer("atahan"))!)).stats.sosAnswered).toBe(1);
  });

  it("kadroya girilemezse hiçbir şey kaydedilmez: çağrı açık kalır, XP yazılmaz", async () => {
    await resetDemo();
    const db = await getDb();
    const [call] = await db.query<{ id: string }>("SELECT id::text FROM sos_calls WHERE match_id = 'demo-sos-mac'");
    await db.query("INSERT INTO match_participants (match_id, player_id) VALUES ('demo-sos-mac', 'hakan')"); // son yer doldu
    expect(await answerSos(call.id, "atahan")).toMatchObject({ ok: false, status: 409 });
    expect(await db.query("SELECT 1 FROM sos_calls WHERE id = $1 AND answered_by IS NULL", [call.id])).toHaveLength(1);
    expect(await actions("demo-sos-mac", "atahan")).toEqual([]);
  });

  it("demo her sıfırlandığında aynı XP'den başlar (puan birikmez) ve rozet yeniden kazanılabilir", async () => {
    const db = await getDb();
    const totals: number[] = [];
    for (let i = 0; i < 2; i++) {
      await resetDemo();
      totals.push((await xpFromLedger()).atahan);
      const [call] = await db.query<{ id: string }>("SELECT id::text FROM sos_calls WHERE match_id = 'demo-sos-mac'");
      const { rewards } = await withRewards("atahan", () => answerSos(call.id, "atahan"));
      expect(rewards?.newBadges.map((b) => b.id)).toEqual(["ilk-yardim"]);
    }
    expect(totals[0]).toBe(totals[1]);
  });
});

describe("Veritabanındaki rozet tanımları", () => {
  const badgesOf = async (id: string) => (await getProfile((await getPlayer(id))!)).badges;

  it("yönetici panelinden eklenen rozet profilde görünür ve hedefe ulaşınca kazanılır", async () => {
    await createBadge({ id: "ikinci-mac", name: "Isındım", description: "2 maç oyna.", icon: "Flag", hexad: "Achiever", stat: "matchesPlayed", target: 2, active: true });
    expect((await badgesOf("ahmet")).find((b) => b.id === "ikinci-mac")).toMatchObject({ earned: true });
  });

  it("kazanılan rozet hedef yükseltilse de geri alınmaz; pasif rozeti yalnızca kazanmış olan görür", async () => {
    await updateBadge("ikinci-mac", { target: 500 });
    expect((await badgesOf("ahmet")).find((b) => b.id === "ikinci-mac")).toMatchObject({ earned: true });
    expect((await badgesOf("can")).find((b) => b.id === "ikinci-mac")).toMatchObject({ earned: false });
    await updateBadge("ikinci-mac", { active: false });
    expect((await badgesOf("ahmet")).map((b) => b.id)).toContain("ikinci-mac");
    expect((await badgesOf("can")).map((b) => b.id)).not.toContain("ikinci-mac");
  });
});
