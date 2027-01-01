import "server-only";
import { getDb } from "./db";
import { getMatch, joinInTransaction, logEvent, MATCH_STARTED_ERROR, type JoinResult } from "./matches";
import { POSITIONS } from "./sports";
import { BLOCKED_JOIN_ERROR, blockedByOrganizer } from "./safety";
import { getVenue } from "./venues";
import type { Sport } from "./types";
import { addSosXp } from "./xp";

/*
 * S.O.S (Joker) çağrıları.
 *
 * Akış: Kadrodaki bir oyuncu, eksik kalan maç için mevki seçip çağrı açar → çağrı, kadroda olmayan
 * oyuncuların Bildirimler ekranına düşer → ilk kabul eden kadroya eklenir ve çağrı kapanır.
 *
 * Oyunlaştırma: Yanıt veren oyuncu +40 XP kazanır (maç başına bir kez); ilk yanıtta "İlk Yardım", beşincide "Kurtarıcı" rozeti gelir
 * (Malone ve Lepper: iş birliği; Hexad: Philanthropist). Yanıt süresi panelde ölçülür (D6, 1. adım).
 */

export interface OpenSosCall {
  id: string;
  matchId: string;
  matchTitle: string;
  format: string;
  sport: Sport;
  venueShort: string;
  position: string;
  startsAt: string;
  openSlots: number;
  createdBy: string;
}

export type CreateSosResult =
  | { ok: true; id: string }
  | { ok: false; status: 400 | 403 | 404 | 409; error: string };

export async function createSos(matchId: string, playerId: string, position: string): Promise<CreateSosResult> {
  const match = await getMatch(matchId);
  if (!match) return { ok: false, status: 404, error: "Maç bulunamadı." };
  if (!POSITIONS[match.sport].includes(position)) return { ok: false, status: 400, error: "Bu branş için geçersiz mevki." };
  if (!match.participants.some((p) => p.id === playerId)) {
    return { ok: false, status: 403, error: "S.O.S çağrısını yalnızca maçın kadrosundaki oyuncular başlatabilir." };
  }
  // S.O.S'a yanıt veren doğrudan kadroya girer. Onaylı katılımda bu, organizatörün onayını atlamak olurdu;
  // çağrıyı organizatörün kendisi açarsa onayı baştan vermiş sayılır.
  if (match.requiresApproval && match.organizer.id !== playerId) {
    return { ok: false, status: 403, error: "Onaylı katılımlı maçta S.O.S çağrısını yalnızca organizatör başlatabilir." };
  }
  if (new Date(match.startsAt).getTime() <= Date.now()) return { ok: false, status: 409, error: "Maç başladı, çağrı açılamaz." };
  if (match.joined >= match.capacity) return { ok: false, status: 409, error: "Kadro zaten tam." };

  const db = await getDb();
  const open = await db.query("SELECT 1 FROM sos_calls WHERE match_id = $1 AND answered_by IS NULL AND expires_at > now()", [matchId]);
  if (open.length > 0) return { ok: false, status: 409, error: "Bu maç için açık bir S.O.S çağrısı zaten var." };

  const [row] = await db.query<{ id: string }>(
    "INSERT INTO sos_calls (match_id, position, created_by, expires_at) VALUES ($1, $2, $3, $4) RETURNING id::text",
    [matchId, position, playerId, match.startsAt],
  );
  await logEvent(playerId, "sos_created", matchId, { position });
  return { ok: true, id: row.id };
}

/** Oyuncuya gösterilecek açık çağrılar: kadrosunda olmadığı, dolmamış ve başlamamış maçlar */
export async function listOpenSos(viewerId: string): Promise<OpenSosCall[]> {
  const db = await getDb();
  const rows = await db.query<{
    id: string;
    match_id: string;
    title: string;
    format: string;
    sport: Sport;
    venue_id: string;
    position: string;
    starts_at: Date;
    open_slots: number;
    created_by: string;
  }>(
    `SELECT s.id::text, s.match_id, m.title, m.format, m.sport, m.venue_id, s.position, m.starts_at,
            (m.capacity - (SELECT count(*) FROM match_participants mp WHERE mp.match_id = m.id))::int AS open_slots,
            p.name AS created_by
     FROM sos_calls s
     JOIN matches m ON m.id = s.match_id
     JOIN players p ON p.id = s.created_by
     WHERE s.answered_by IS NULL AND s.expires_at > now() AND s.created_by <> $1
       AND NOT EXISTS (SELECT 1 FROM match_participants mp WHERE mp.match_id = m.id AND mp.player_id = $1)
     ORDER BY m.starts_at`,
    [viewerId],
  );
  return rows
    .filter((r) => r.open_slots > 0)
    .map((r) => ({
      id: r.id,
      matchId: r.match_id,
      matchTitle: r.title,
      format: r.format,
      sport: r.sport,
      venueShort: getVenue(r.venue_id)?.shortName ?? "Saha",
      position: r.position,
      startsAt: new Date(r.starts_at).toISOString(),
      openSlots: r.open_slots,
      createdBy: r.created_by,
    }));
}

export type AnswerSosResult =
  | { ok: true; matchId: string; xp: number }
  | { ok: false; status: 403 | 404 | 409; error: string };

/** İşlemi geri almak için fırlatılır; dışarıda yakalanıp normal bir 409 yanıtına çevrilir */
class JoinFailed extends Error {
  constructor(readonly reason: Exclude<JoinResult, "joined">) {
    super(reason);
  }
}

/**
 * Çağrıyı kabul eder: çağrıyı sahiplenme, kadroya girme ve XP tek işlemde (transaction) yapılır; biri olmazsa hiçbiri olmaz.
 * Çağrı tek SQL cümlesiyle "sahiplenilir" (answered_by IS NULL koşulu); böylece iki oyuncu aynı anda kabul ederse yalnızca biri kazanır.
 * XP maç başına bir kez verilir: kabul et → ayrıl → yeni çağrıyı kabul et döngüsü ikinci kez puan getirmez.
 */
export async function answerSos(callId: string, playerId: string): Promise<AnswerSosResult> {
  if (!/^\d{1,18}$/.test(callId)) return { ok: false, status: 404, error: "Çağrı bulunamadı." };
  const db = await getDb();
  // Maçın organizatörü bu oyuncuyu engellediyse çağrıya yanıt veremez (src/lib/safety.ts)
  const [call] = await db.query<{ match_id: string }>("SELECT match_id FROM sos_calls WHERE id = $1", [callId]);
  if (!call) return { ok: false, status: 404, error: "Çağrı bulunamadı." };
  if (await blockedByOrganizer(call.match_id, playerId)) return { ok: false, status: 403, error: BLOCKED_JOIN_ERROR };

  let claimed: { match_id: string; created_at: Date; xp: number } | null;
  try {
    claimed = await db.transaction(async (tx) => {
      const [row] = await tx.query<{ match_id: string; created_at: Date }>(
        `UPDATE sos_calls SET answered_by = $2, answered_at = now()
         WHERE id = $1 AND answered_by IS NULL AND expires_at > now() AND created_by <> $2
         RETURNING match_id, created_at`,
        [callId, playerId],
      );
      if (!row) return null;
      const joined = await joinInTransaction(tx, row.match_id, playerId, undefined, true);
      if (joined !== "joined") throw new JoinFailed(joined);
      return { ...row, xp: await addSosXp(tx, playerId, row.match_id) };
    });
  } catch (err) {
    if (!(err instanceof JoinFailed)) throw err;
    return {
      ok: false,
      status: 409,
      error:
        err.reason === "already_joined"
          ? "Zaten bu maçın kadrosundasın."
          : err.reason === "started"
            ? MATCH_STARTED_ERROR
            : "Maç doldu, yerin başkası tarafından alındı.",
    };
  }
  if (!claimed) return { ok: false, status: 409, error: "Bu çağrıya başka bir oyuncu yanıt verdi ya da süresi doldu." };

  await logEvent(playerId, "match_joined", claimed.match_id);
  const responseSeconds = Math.round((Date.now() - new Date(claimed.created_at).getTime()) / 1000);
  await logEvent(playerId, "sos_answered", claimed.match_id, { callId: Number(callId), responseSeconds });
  return { ok: true, matchId: claimed.match_id, xp: claimed.xp };
}

/** Çağrının ulaşacağı oyuncu sayısı: maçın kadrosunda olmayan herkes (listOpenSos ile aynı kural) */
export async function countSosRecipients(matchId: string): Promise<number> {
  const db = await getDb();
  const [row] = await db.query<{ n: number }>(
    `SELECT count(*)::int AS n FROM players p, matches m
     WHERE m.id = $1
       AND NOT EXISTS (SELECT 1 FROM match_participants mp WHERE mp.match_id = m.id AND mp.player_id = p.id)`,
    [matchId],
  );
  return row?.n ?? 0;
}
