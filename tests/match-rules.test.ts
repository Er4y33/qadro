/** Minimum seviye kuralı ve organizatörün maçı iptal etmesi */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Viewer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { cancelMatch, joinMatch } from "@/lib/matches";
import { listNotifications } from "@/lib/notifications";
import { listReports } from "@/lib/report-admin";
import { decideRequest, requestToJoin } from "@/lib/requests";
import { reportPlayer } from "@/lib/safety";
import { answerSos, createSos } from "@/lib/sos";
import { getTotalXp } from "@/lib/xp";

const viewer = vi.hoisted(() => ({ current: null as Viewer | null }));
vi.mock("@/lib/auth", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/auth")>()), getViewer: async () => viewer.current }));
const { POST } = await import("@/app/api/matches/[id]/participants/route");
const { DELETE } = await import("@/app/api/matches/[id]/route");

const HOUR = 3_600_000;
const q = async (sql: string, params: unknown[] = []) => (await getDb()).query(sql, params);
const as = (id: string) => void (viewer.current = { id, role: "PLAYER", name: id, initials: "X", color: "bg-info", level: 1, rating: 4, email: "x@test.com" });
const params = (id: string) => ({ params: Promise.resolve({ id }) });
const join = (id: string) => POST(new Request("http://x", { method: "POST" }), params(id));
const cancel = (id: string) => DELETE(new Request("http://x", { method: "DELETE" }), params(id));

async function match(id: string, players: string[], o: { minLevel?: number; approval?: boolean; hours?: number } = {}) {
  await q(
    `INSERT INTO matches (id, venue_id, title, sport, format, starts_at, capacity, organizer_id, requires_approval, min_level)
     VALUES ($1, 'elbistan-sentetik', $2, 'futbol', '5v5', $3, 10, $4, $5, $6)`,
    [id, `Maç ${id}`, new Date(Date.now() + (o.hours ?? 5) * HOUR).toISOString(), players[0], o.approval ?? false, o.minLevel ?? 1],
  );
  for (const p of players) await q("INSERT INTO match_participants (match_id, player_id) VALUES ($1, $2)", [id, p]);
}
const cancelNotes = async (id: string) => (await listNotifications(id)).filter((n) => n.kind === "cancelled");

beforeEach(async () => {
  for (const p of ["yeni-1", "yeni-2"]) await q("INSERT INTO players (id, name) VALUES ($1, $1) ON CONFLICT DO NOTHING", [p]);
});

describe("Minimum seviye", () => {
  it("seviyesi yetmeyen katılamaz (403), puanı yetince katılır", async () => {
    await match("sev-1", ["can"], { minLevel: 2 });
    as("yeni-1");
    const res = await join("sev-1");
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe("Bu maç en az 2. seviye istiyor.");
    await q("INSERT INTO xp_transactions (player_id, action, amount, ref_key) VALUES ('yeni-1', 'adjustment', 100, 't:1')"); // 2. seviye = 100 XP
    expect((await join("sev-1")).status).toBe(201);
  });

  it("onaylı maçta istek gönderilemez; daha önce gelmiş isteği organizatör yine de onaylayabilir", async () => {
    await match("sev-2", ["can"], { minLevel: 5, approval: true });
    as("yeni-2");
    expect((await join("sev-2")).status).toBe(403);
    await requestToJoin("sev-2", "yeni-2");
    expect(await decideRequest("sev-2", "can", "yeni-2", "approve")).toEqual({ ok: true });
  });

  it("S.O.S yanıtında ve organizatörün davetinde seviye aranmaz", async () => {
    await match("sev-3", ["can"], { minLevel: 50 });
    const call = await createSos("sev-3", "can", "Kaleci");
    expect(call.ok && (await answerSos(call.id, "yeni-2"))).toMatchObject({ ok: true });
    expect(await joinMatch("sev-3", "yeni-1")).toBe("level_low");
    await q("INSERT INTO match_invites (match_id, player_id, invited_by) VALUES ('sev-3', 'yeni-1', 'can')");
    expect(await joinMatch("sev-3", "yeni-1")).toBe("joined");
  });
});

describe("Maç iptali", () => {
  it("yalnızca organizatör ve yalnızca başlamadan önce iptal edebilir", async () => {
    await match("ipt-1", ["can", "emre"]);
    viewer.current = null;
    expect((await cancel("ipt-1")).status).toBe(401);
    as("emre");
    expect((await cancel("ipt-1")).status).toBe(403);
    await match("ipt-basladi", ["can", "emre"], { hours: -1 });
    as("can");
    expect((await cancel("ipt-basladi")).status).toBe(409);
    expect((await cancel("yok")).status).toBe(404);
    expect((await cancel("ipt-1")).status).toBe(204);
    expect((await cancel("ipt-1")).status).toBe(404);
  });

  it("kadro, bekleyen istek ve davetli bildirim alır; organizatör ve ilgisiz oyuncu almaz", async () => {
    await match("ipt-2", ["ahmet", "kerem"], { approval: true });
    await requestToJoin("ipt-2", "serkan");
    await q("INSERT INTO match_invites (match_id, player_id, invited_by) VALUES ('ipt-2', 'baris', 'ahmet')");
    expect(await cancelMatch("ipt-2", "ahmet")).toBe("cancelled");
    for (const p of ["kerem", "serkan", "baris"]) expect((await cancelNotes(p))[0]?.body, p).toContain("Maç ipt-2");
    expect(await cancelNotes("ahmet")).toEqual([]);
    expect(await cancelNotes("yusuf")).toEqual([]);
  });

  it("S.O.S puanı geri alınır ve bildirimde yazar", async () => {
    await match("ipt-3", ["ahmet"]);
    const before = await getTotalXp(await getDb(), "burak");
    const call = await createSos("ipt-3", "ahmet", "Kaleci");
    if (call.ok) await answerSos(call.id, "burak");
    expect(await getTotalXp(await getDb(), "burak")).toBe(before + 40);
    await cancelMatch("ipt-3", "ahmet");
    expect(await getTotalXp(await getDb(), "burak")).toBe(before);
    expect((await cancelNotes("burak"))[0].body).toContain("S.O.S puanı geri alındı");
  });

  it("şikâyet edilmiş mesajların metni yönetici için korunur; aynı kişinin iki şikâyeti iptali engellemez", async () => {
    await match("ipt-4", ["mert", "can"]);
    for (const body of ["Kötü söz bir", "Kötü söz iki"]) {
      const [m] = (await q("INSERT INTO messages (match_id, sender_id, body) VALUES ('ipt-4', 'mert', $1) RETURNING id::text AS id", [body])) as { id: string }[];
      expect(await reportPlayer("can", { messageId: Number(m.id), reason: "kufur" })).toEqual({ ok: true });
    }
    expect(await cancelMatch("ipt-4", "mert")).toBe("cancelled");
    const kept = (await listReports()).filter((r) => r.target.id === "mert" && r.reporter.id === "can");
    expect(kept).toHaveLength(1);
    expect(kept[0].note).toContain("Kötü söz bir");
  });
});
