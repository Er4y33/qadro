import "server-only";
import { getDb, type Tx } from "./db";
import { getVenue } from "./venues";
import { capacityFor } from "./sports";
import { CreateMatchSchema, parseInput, type ParseResult } from "./schemas";
import type { LineupSlot, Match, Player, Sport } from "./types";
import { levelFromXp } from "./gamification";
import { getTotalXp, xpRef } from "./xp";

/*
 * Maç verisine erişen tüm fonksiyonlar burada. Sayfalar ve API rotaları SQL yazmaz, bu fonksiyonları çağırır.
 */

const TZ = "Europe/Istanbul";

interface MatchRow {
  id: string;
  venue_id: string;
  title: string;
  sport: Sport;
  format: string;
  starts_at: Date;
  price: number;
  capacity: number;
  min_level: number;
  is_public: boolean;
  requires_approval: boolean;
  note: string;
  organizer_id: string;
}

interface ParticipantRow extends PlayerRow {
  match_id: string;
  position: string | null;
  x: number | null;
  y: number | null;
}

interface PlayerRow {
  id: string;
  name: string;
  initials: string;
  color: string;
  level: number;
  rating: number;
  overall: number;
}

const toPlayer = (r: PlayerRow): Player => ({
  id: r.id,
  name: r.name,
  initials: r.initials,
  color: r.color,
  level: r.level,
  rating: r.rating,
});

/** Türkiye saatine göre takvim günü (YYYY-MM-DD) */
const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);

export function dayLabel(startsAt: Date, now = new Date()): string {
  const diffDays = Math.round((Date.parse(dayKey(startsAt)) - Date.parse(dayKey(now))) / 86_400_000);
  if (diffDays === 0) return "Bugün";
  if (diffDays === 1) return "Yarın";
  if (diffDays > 1 && diffDays < 7) return new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, weekday: "long" }).format(startsAt);
  return new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, day: "numeric", month: "short" }).format(startsAt);
}

const timeLabel = (d: Date) => new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(d);

function toMatch(row: MatchRow, participants: ParticipantRow[], organizer: PlayerRow): Match {
  const venue = getVenue(row.venue_id);
  const startsAt = new Date(row.starts_at);
  const hoursLeft = (startsAt.getTime() - Date.now()) / 3_600_000;
  const started = hoursLeft <= 0;
  const lineup: LineupSlot[] = participants
    .filter((p) => p.position && p.x !== null && p.y !== null)
    .map((p) => ({ player: toPlayer(p), position: p.position!, overall: p.overall, x: p.x!, y: p.y! }));

  return {
    id: row.id,
    venueId: row.venue_id,
    title: row.title,
    sport: row.sport,
    format: row.format,
    venue: venue?.name ?? "Bilinmeyen saha",
    venueShort: venue?.shortName ?? "Saha",
    startsAt: startsAt.toISOString(),
    dayLabel: dayLabel(startsAt),
    time: timeLabel(startsAt),
    isPublic: row.is_public,
    requiresApproval: row.requires_approval,
    pricePerPerson: row.price,
    capacity: row.capacity,
    joined: participants.length,
    tag: !started && hoursLeft < 24 && participants.length < row.capacity ? "acil" : "yeni",
    started,
    minLevel: row.min_level,
    organizer: toPlayer(organizer),
    participants: participants.map(toPlayer),
    lineup,
    note: row.note,
  };
}

const PARTICIPANT_SELECT = `
  SELECT mp.match_id, mp.position, mp.x, mp.y, p.id, p.name, p.initials, p.color, p.level, p.rating, p.overall
  FROM match_participants mp JOIN players p ON p.id = mp.player_id`;

async function hydrate(rows: MatchRow[], participantRows: ParticipantRow[]): Promise<Match[]> {
  if (rows.length === 0) return [];
  const db = await getDb();
  const players = await db.query<PlayerRow>("SELECT id, name, initials, color, level, rating, overall FROM players");
  const byId = new Map(players.map((p) => [p.id, p]));
  return rows.map((row) =>
    toMatch(
      row,
      participantRows.filter((p) => p.match_id === row.id),
      byId.get(row.organizer_id)!,
    ),
  );
}

/**
 * Akışta görünen maçlar: henüz başlamamış herkese açık maçlar + oyuncunun organizatörü ya da katılımcısı olduğu maçlar.
 * Başlayan maça artık katılınamadığı için onu yalnızca kadrosu, başlamasından sonraki 3 saat boyunca görür.
 */
export async function listMatches(viewerId: string): Promise<Match[]> {
  const db = await getDb();
  const visible = `
    m.starts_at > now() - interval '3 hours'
    AND ((m.is_public AND m.starts_at > now()) OR m.organizer_id = $1
         OR EXISTS (SELECT 1 FROM match_participants x WHERE x.match_id = m.id AND x.player_id = $1))`;
  const rows = await db.query<MatchRow>(`SELECT m.* FROM matches m WHERE ${visible} ORDER BY m.starts_at`, [viewerId]);
  const participants = await db.query<ParticipantRow>(
    `${PARTICIPANT_SELECT} JOIN matches m ON m.id = mp.match_id WHERE ${visible} ORDER BY mp.joined_at`,
    [viewerId],
  );
  return hydrate(rows, participants);
}

export async function getMatch(id: string): Promise<Match | null> {
  const db = await getDb();
  const rows = await db.query<MatchRow>("SELECT * FROM matches WHERE id = $1", [id]);
  if (rows.length === 0) return null;
  const participants = await db.query<ParticipantRow>(`${PARTICIPANT_SELECT} WHERE mp.match_id = $1 ORDER BY mp.joined_at`, [id]);
  const [match] = await hydrate(rows, participants);
  return match;
}

/* ───────────── Yazma işlemleri ───────────── */

export interface CreateMatchInput {
  title: string;
  sport: Sport;
  format: string;
  venueId: string;
  startsAt: string;
  price: number;
  minLevel: number;
  isPublic: boolean;
  /** Açıksa katılmak isteyenler organizatörün onayını bekler */
  requiresApproval: boolean;
  note: string;
}

/**
 * İstek gövdesini Zod şemasıyla doğrular (src/lib/schemas.ts → CreateMatchSchema).
 * Hata varsa Türkçe mesaj listesi ve alan alan mesajlar döner; API bunu 400 ile iletir.
 */
export function validateCreateMatch(body: unknown): ParseResult<CreateMatchInput> {
  return parseInput(CreateMatchSchema, body);
}

/** "Cumartesi Akşamı Tenis" → "cumartesi-aksami-tenis-x7k2" */
export function slugify(text: string): string {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
  const base = text
    .toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşü]/g, (c) => map[c])
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `${base || "mac"}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function createMatch(input: CreateMatchInput, organizerId: string): Promise<string> {
  const db = await getDb();
  const id = slugify(input.title);
  const capacity = capacityFor(input.sport, input.format)!;
  await db.query(
    `INSERT INTO matches (id, venue_id, title, sport, format, starts_at, price, capacity, min_level, is_public, requires_approval, note, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
    [
      id,
      input.venueId,
      input.title,
      input.sport,
      input.format,
      input.startsAt,
      input.price,
      capacity,
      input.minLevel,
      input.isPublic,
      input.requiresApproval,
      input.note,
      organizerId,
    ],
  );
  // Organizatör maçın ilk oyuncusudur
  await db.query("INSERT INTO match_participants (match_id, player_id) VALUES ($1, $2)", [id, organizerId]);
  await logEvent(organizerId, "match_created", id, { sport: input.sport, format: input.format, isPublic: input.isPublic, requiresApproval: input.requiresApproval });
  return id;
}

export type JoinResult = "joined" | "not_found" | "full" | "already_joined" | "started" | "level_low";

/** Başlamış maçın kadrosu kilitlidir: XP, "Gelmedi" oyları ve güvenilirlik bu kadroya göre hesaplanır. */
export const MATCH_STARTED_ERROR = "Maç başladı, kadro artık değişmez.";

/**
 * Maça katılır. Kontenjan kontrolü ile ekleme tek SQL cümlesinde yapılır;
 * böylece iki kişi aynı anda son boş yere tıklarsa yalnızca biri girebilir.
 */
export async function joinMatch(
  matchId: string,
  playerId: string,
  slot?: { position: string; x: number; y: number },
  anyLevel = false,
): Promise<JoinResult> {
  const db = await getDb();
  const result = await db.transaction((tx) => joinInTransaction(tx, matchId, playerId, slot, anyLevel));
  if (result === "joined") await logEvent(playerId, "match_joined", matchId, slot ? { position: slot.position } : {});
  return result;
}

/** Oyuncunun seviyesi maçın minimum seviyesinin altındaysa gösterilen mesaj */
export const levelLowError = (minLevel: number) => `Bu maç en az ${minLevel}. seviye istiyor.`;

/**
 * Minimum seviye kuralı. Organizatörün takımıyla davet ettiği oyuncu muaftır: organizatör onu zaten seçmiştir.
 * Seviye, players.level kopyasından değil puan geçmişinden hesaplanır; kopya ancak profil açılınca yenilenir.
 */
export async function meetsMinLevel(tx: Tx, matchId: string, minLevel: number, playerId: string): Promise<boolean> {
  if (minLevel <= 1 || levelFromXp(await getTotalXp(tx, playerId)).level >= minLevel) return true;
  const invited = await tx.query("SELECT 1 FROM match_invites WHERE match_id = $1 AND player_id = $2", [matchId, playerId]);
  return invited.length > 0;
}

/**
 * Katılmanın işlem içindeki kısmı. S.O.S yanıtı da aynı işlemde kadroya girip XP yazabilsin diye ayrı durur (src/lib/sos.ts).
 * anyLevel: minimum seviye aranmaz. S.O.S'ta amaç acil eksiği kapatmaktır, istek onayında kararı organizatör verir.
 */
export async function joinInTransaction(
  tx: Tx,
  matchId: string,
  playerId: string,
  slot?: { position: string; x: number; y: number },
  anyLevel = false,
): Promise<JoinResult> {
  /*
   * Kontenjan kontrolü ve ekleme tek bir işlemde (transaction) yapılır.
   * "SELECT … FOR UPDATE" maç satırını kilitler: aynı maça aynı anda gelen ikinci istek,
   * birinci işlem bitene kadar bekler ve sonra güncel kayıt sayısını görür.
   * Böylece iki kişi aynı anda son boş yere tıklasa bile kontenjan asla aşılmaz.
   */
  const [match] = await tx.query<{ capacity: number; min_level: number; started: boolean }>(
    "SELECT capacity, min_level, starts_at <= now() AS started FROM matches WHERE id = $1 FOR UPDATE",
    [matchId],
  );
  if (!match) return "not_found";
  if (match.started) return "started"; // yoksa oynamamış biri bitmiş maça girip oy verebilir ve XP alabilirdi
  const [state] = await tx.query<{ joined: number; member: boolean }>(
    `SELECT count(*)::int AS joined, bool_or(player_id = $2) AS member FROM match_participants WHERE match_id = $1`,
    [matchId, playerId],
  );
  if (state.member) return "already_joined";
  if (state.joined >= match.capacity) return "full";
  if (!anyLevel && !(await meetsMinLevel(tx, matchId, match.min_level, playerId))) return "level_low";
  await tx.query("INSERT INTO match_participants (match_id, player_id, position, x, y) VALUES ($1, $2, $3, $4, $5)", [
    matchId,
    playerId,
    slot?.position ?? null,
    slot?.x ?? null,
    slot?.y ?? null,
  ]);
  return "joined";
}

export type LeaveResult = "left" | "not_found" | "not_member" | "organizer" | "started";

export async function leaveMatch(matchId: string, playerId: string): Promise<LeaveResult> {
  const db = await getDb();
  const [match] = await db.query<{ organizer_id: string; started: boolean }>(
    "SELECT organizer_id, starts_at <= now() AS started FROM matches WHERE id = $1",
    [matchId],
  );
  if (!match) return "not_found";
  if (match.started) return "started"; // yoksa gelmeyen oyuncu ayrılıp "Gelmedi" kaydını silebilirdi
  if (match.organizer_id === playerId) return "organizer";
  const deleted = await db.query("DELETE FROM match_participants WHERE match_id = $1 AND player_id = $2 RETURNING player_id", [matchId, playerId]);
  if (deleted.length === 0) return "not_member";
  await logEvent(playerId, "match_left", matchId);
  return "left";
}

export type CancelResult = "cancelled" | "not_found" | "not_organizer" | "started";

/**
 * Organizatörün maçını iptal etmesi. Maç silinir; kadro, istekler, davetler, sohbet ve açık S.O.S çağrısı da onunla gider.
 * - Kadrodakiler, onay bekleyenler ve davetliler bildirim alır: kimlere gideceği user_events kaydında durur (src/lib/notifications.ts).
 * - Bu maçtaki S.O.S yanıtının XP'si geri alınır; yoksa maç açıp S.O.S'u yanıtlatıp iptal ederek puan toplanabilirdi.
 * - Şikâyet edilmiş mesajlar kaybolmasın diye metinleri şikâyetin açıklamasına taşınır (yönetici görmeye devam eder).
 */
export async function cancelMatch(matchId: string, playerId: string): Promise<CancelResult> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    // Kilit: aynı anda katılmaya çalışan oyuncu bekler, sonra maçın kalktığını görür
    const [match] = await tx.query<{ organizer_id: string; title: string; starts_at: Date; started: boolean }>(
      "SELECT organizer_id, title, starts_at, starts_at <= now() AS started FROM matches WHERE id = $1 FOR UPDATE",
      [matchId],
    );
    if (!match) return "not_found";
    if (match.organizer_id !== playerId) return "not_organizer";
    if (match.started) return "started"; // yoksa organizatör "Gelmedi" oylarını maçı silerek yok edebilirdi

    const people = await tx.query<{ player_id: string }>(
      `SELECT player_id FROM match_participants WHERE match_id = $1
       UNION SELECT player_id FROM join_requests WHERE match_id = $1 AND status = 'pending'
       UNION SELECT player_id FROM match_invites WHERE match_id = $1`,
      [matchId],
    );
    const sos = await tx.query<{ player_id: string }>(
      "DELETE FROM xp_transactions WHERE action = 'sosAnswered' AND ref_key = $1 RETURNING player_id",
      [xpRef(matchId)],
    );
    const sosPlayers = sos.map((r) => r.player_id);
    const notified = [...new Set([...people.map((r) => r.player_id), ...sosPlayers])].filter((id) => id !== playerId);

    await tx.query(
      `UPDATE reports r SET note = left('Silinen mesaj: "' || msg.body || '"' || CASE WHEN r.note = '' THEN '' ELSE ' ' || r.note END, 300)
       FROM messages msg WHERE msg.id = r.message_id AND msg.match_id = $1`,
      [matchId],
    );
    // Mesajlar silinince message_id boşalır; aynı kişinin aynı oyuncu için tek mesajsız şikâyeti olabilir (reports_once_idx)
    await tx.query(
      `DELETE FROM reports r USING messages msg
       WHERE msg.id = r.message_id AND msg.match_id = $1 AND EXISTS (
         SELECT 1 FROM reports o LEFT JOIN messages om ON om.id = o.message_id
         WHERE o.reporter_id = r.reporter_id AND o.target_id = r.target_id
           AND (o.message_id IS NULL OR (om.match_id = $1 AND o.id < r.id)))`,
      [matchId],
    );
    await tx.query("DELETE FROM matches WHERE id = $1", [matchId]);
    await tx.query("INSERT INTO user_events (player_id, type, match_id, payload) VALUES ($1, 'match_cancelled', $2, $3::text::jsonb)", [
      playerId,
      matchId,
      JSON.stringify({ title: match.title, startsAt: new Date(match.starts_at).toISOString(), notified, sosPlayers }),
    ]);
    return "cancelled";
  });
}

/** Kullanıcı davranışını kaydeder (dashboard için) */
export async function logEvent(playerId: string | null, type: string, matchId?: string, payload: Record<string, unknown> = {}) {
  const db = await getDb();
  await db.query("INSERT INTO user_events (player_id, type, match_id, payload) VALUES ($1, $2, $3, $4::text::jsonb)", [
    playerId,
    type,
    matchId ?? null,
    JSON.stringify(payload),
  ]);
}
