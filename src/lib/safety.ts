import "server-only";
import { getDb } from "./db";
import { logEvent } from "./matches";
import { REPORT_REASONS, type ReportReason } from "./report-reasons";
import { MAX_REPORT_NOTE } from "./schemas";

/*
 * Kullanıcı içeriği güvenliği: Kullanım Koşulları onayı, bildirme ve engelleme.
 * Google Play'in kullanıcı içeriği (UGC) politikası bu üçünü zorunlu tutar (docs/web-mimarisi.md).
 *
 * Kurallar:
 * - Sohbete yazmak için Kullanım Koşulları kabul edilmiş olmalı (kayıtta zorunlu onay kutusu).
 * - Bir oyuncu başka bir oyuncuyu ya da onun bir mesajını bildirebilir; aynı şeyi iki kez bildiremez.
 * - Yönetici bildirimleri /yonetim/sikayetler sayfasında görür (src/lib/report-admin.ts). Bu arada bir oyuncu
 *   AUTO_HIDE_REPORTERS farklı kişiden bildirim alırsa mesajları herkes için otomatik gizlenir.
 * - Engellenen oyuncunun mesajları engelleyene gösterilmez ve engelleyenin kurduğu maçlara katılamaz
 *   (doğrudan katılma, katılma isteği ve S.O.S yanıtı).
 */

export { REPORT_REASONS, type ReportReason };

/** Bu kadar farklı oyuncudan bildirim alan oyuncunun mesajları otomatik gizlenir */
export const AUTO_HIDE_REPORTERS = 3;
export { MAX_REPORT_NOTE };

/* ───────────── Kullanım Koşulları ───────────── */

export async function hasAcceptedTerms(playerId: string): Promise<boolean> {
  const db = await getDb();
  const [row] = await db.query<{ accepted: boolean }>("SELECT terms_accepted_at IS NOT NULL AS accepted FROM players WHERE id = $1", [playerId]);
  return row?.accepted ?? false;
}

export async function acceptTerms(playerId: string) {
  const db = await getDb();
  await db.query("UPDATE players SET terms_accepted_at = COALESCE(terms_accepted_at, now()) WHERE id = $1", [playerId]);
}

/* ───────────── Bildirme ───────────── */

export type ReportResult = { ok: true } | { ok: false; status: 400 | 403 | 404 | 409; error: string };

/**
 * Oyuncuyu ya da mesajını bildirir.
 * messageId verilirse hedef, mesajın sahibidir; bildiren o sohbeti görebiliyor olmalıdır (kadroda ya da davetli).
 */
export async function reportPlayer(reporterId: string, input: unknown): Promise<ReportResult> {
  const b = (input ?? {}) as Record<string, unknown>;
  const reason = REPORT_REASONS.find((r) => r.id === b.reason)?.id;
  if (!reason) return { ok: false, status: 400, error: "Bir bildirim sebebi seç." };
  const note = typeof b.note === "string" ? b.note.trim() : "";
  if (note.length > MAX_REPORT_NOTE) return { ok: false, status: 400, error: `Açıklama en fazla ${MAX_REPORT_NOTE} karakter olabilir.` };

  const db = await getDb();
  let targetId = typeof b.targetId === "string" ? b.targetId : "";
  let messageId: number | null = null;

  if (b.messageId !== undefined && b.messageId !== null) {
    const id = Number(b.messageId);
    if (!Number.isSafeInteger(id) || id <= 0) return { ok: false, status: 400, error: "Geçersiz mesaj." };
    const [msg] = await db.query<{ sender_id: string; visible: boolean }>(
      `SELECT msg.sender_id,
              (EXISTS (SELECT 1 FROM match_participants WHERE match_id = msg.match_id AND player_id = $2)
               OR EXISTS (SELECT 1 FROM match_invites WHERE match_id = msg.match_id AND player_id = $2)) AS visible
       FROM messages msg WHERE msg.id = $1`,
      [id, reporterId],
    );
    if (!msg) return { ok: false, status: 404, error: "Mesaj bulunamadı." };
    if (!msg.visible) return { ok: false, status: 403, error: "Yalnızca görebildiğin sohbetteki mesajları bildirebilirsin." };
    targetId = msg.sender_id;
    messageId = id;
  }

  if (!targetId) return { ok: false, status: 400, error: "Bildirilecek oyuncu belirtilmedi." };
  if (targetId === reporterId) return { ok: false, status: 400, error: "Kendini bildiremezsin." };
  const [target] = await db.query("SELECT 1 FROM players WHERE id = $1", [targetId]);
  if (!target) return { ok: false, status: 404, error: "Oyuncu bulunamadı." };

  const inserted = await db.query(
    `INSERT INTO reports (reporter_id, target_id, message_id, reason, note) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT DO NOTHING RETURNING id`,
    [reporterId, targetId, messageId, reason, note],
  );
  if (inserted.length === 0) return { ok: false, status: 409, error: "Bunu zaten bildirdin; ekip inceleyecek." };
  await logEvent(reporterId, "player_reported", undefined, { targetId, reason, message: messageId !== null });
  return { ok: true };
}

/* ───────────── Engelleme ───────────── */

export type BlockResult = { ok: true } | { ok: false; status: 400 | 404; error: string };

export async function blockPlayer(blockerId: string, blockedId: unknown): Promise<BlockResult> {
  if (typeof blockedId !== "string" || !blockedId) return { ok: false, status: 400, error: "Engellenecek oyuncu belirtilmedi." };
  if (blockedId === blockerId) return { ok: false, status: 400, error: "Kendini engelleyemezsin." };
  const db = await getDb();
  const [target] = await db.query("SELECT 1 FROM players WHERE id = $1", [blockedId]);
  if (!target) return { ok: false, status: 404, error: "Oyuncu bulunamadı." };
  await db.query("INSERT INTO blocks (blocker_id, blocked_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [blockerId, blockedId]);
  await logEvent(blockerId, "player_blocked", undefined, { targetId: blockedId });
  return { ok: true };
}

/** Engeli kaldırır. Engel yoksa da başarılı sayılır (aynı isteği tekrar göndermek zararsız). */
export async function unblockPlayer(blockerId: string, blockedId: string) {
  const db = await getDb();
  await db.query("DELETE FROM blocks WHERE blocker_id = $1 AND blocked_id = $2", [blockerId, blockedId]);
}

export async function isBlocked(blockerId: string, blockedId: string): Promise<boolean> {
  const db = await getDb();
  const rows = await db.query("SELECT 1 FROM blocks WHERE blocker_id = $1 AND blocked_id = $2", [blockerId, blockedId]);
  return rows.length > 0;
}

/** Maçın organizatörü bu oyuncuyu engellediyse true: oyuncu bu maça katılamaz */
export async function blockedByOrganizer(matchId: string, playerId: string): Promise<boolean> {
  const db = await getDb();
  const rows = await db.query(
    "SELECT 1 FROM matches m JOIN blocks b ON b.blocker_id = m.organizer_id AND b.blocked_id = $2 WHERE m.id = $1",
    [matchId, playerId],
  );
  return rows.length > 0;
}

export const BLOCKED_JOIN_ERROR = "Bu maça katılamazsın.";
