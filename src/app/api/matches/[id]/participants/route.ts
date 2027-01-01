import { NextResponse } from "next/server";
import { apiError, readJson } from "@/lib/api";
import { JoinSlotSchema } from "@/lib/schemas";
import { getMatch, joinMatch, leaveMatch, levelLowError, MATCH_STARTED_ERROR, meetsMinLevel } from "@/lib/matches";
import { getViewer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { cancelRequest, removeParticipant, requestToJoin } from "@/lib/requests";
import { BLOCKED_JOIN_ERROR, blockedByOrganizer } from "@/lib/safety";
import { unauthorized } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

/**
 * POST /api/matches/:id/participants → maça katıl
 * 201 Created: kadroya eklendin
 * 202 Accepted: maç onaylı katılımlı; isteğin organizatöre iletildi, sonuç sonra belli olacak
 * 401 giriş yok · 403 organizatör seni engelledi ya da seviyen yetmiyor · 404 maç yok · 409 Conflict: maç başladı ya da dolu, zaten kadrodasın ya da isteğin zaten var / reddedildi
 * Gövde (isteğe bağlı): { position: "OS", x: 50, y: 50 } → sahada seçilen bölge
 */
export async function POST(request: Request, { params }: Params) {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  const { id } = await params;
  // Gövde isteğe bağlı: boşsa ya da bölge seçilmemişse oyuncu mevkisiz katılır
  const json = await readJson(request);
  const empty = json === undefined || json === null || (typeof json === "object" && Object.keys(json).length === 0);
  const parsedSlot = JoinSlotSchema.safeParse(empty ? undefined : json);
  if (!parsedSlot.success) return apiError(400, "Seçilen saha bölgesi geçersiz.");
  const slot = parsedSlot.data;

  const match = await getMatch(id);
  if (!match) return apiError(404, "Maç bulunamadı.");
  if (new Date(match.startsAt).getTime() <= Date.now()) return apiError(409, MATCH_STARTED_ERROR);
  const member = match.participants.some((p) => p.id === viewer.id);
  // Engellenen oyuncu engelleyenin maçına katılamaz ve istek gönderemez (src/lib/safety.ts)
  if (!member && (await blockedByOrganizer(id, viewer.id))) return apiError(403, BLOCKED_JOIN_ERROR);

  if (match.requiresApproval && !member && match.organizer.id !== viewer.id) {
    if (match.joined >= match.capacity) return apiError(409, "Maç dolu.");
    if (!(await meetsMinLevel(await getDb(), id, match.minLevel, viewer.id))) return apiError(403, levelLowError(match.minLevel));
    const result = await requestToJoin(id, viewer.id, slot);
    if (result === "requested") return NextResponse.json({ status: "requested" }, { status: 202 });
    return apiError(409, result === "declined_before" ? "Organizatör bu maç için isteğini kabul etmedi." : "İsteğin zaten organizatörde, onay bekliyor.");
  }

  const result = await joinMatch(id, viewer.id, slot);
  switch (result) {
    case "joined":
      return NextResponse.json({ status: "joined" }, { status: 201 });
    case "not_found":
      return apiError(404, "Maç bulunamadı.");
    case "already_joined":
      return apiError(409, "Zaten bu maçın kadrosundasın.");
    case "started":
      return apiError(409, MATCH_STARTED_ERROR);
    case "level_low":
      return apiError(403, levelLowError(match.minLevel));
    case "full":
      return apiError(409, "Maç dolu, son yer başkası tarafından alındı.");
  }
}

/**
 * DELETE /api/matches/:id/participants → maçtan ayrıl ya da bekleyen katılma isteğini geri çek
 * DELETE /api/matches/:id/participants?player=<id> → organizatör bir oyuncuyu kadrodan çıkarır ("Onaylanan Kadro")
 * 204 No Content · 401 giriş yok · 403 organizatör değilsin · 404 maç yok ya da kadroda değil · 409 maç başladı ya da organizatör ayrılamaz
 */
export async function DELETE(request: Request, { params }: Params) {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  const { id } = await params;

  const target = new URL(request.url).searchParams.get("player");
  if (target && target !== viewer.id) {
    const result = await removeParticipant(id, viewer.id, target);
    if (!result.ok) return apiError(result.status, result.error);
    return new NextResponse(null, { status: 204 });
  }

  if (await cancelRequest(id, viewer.id)) return new NextResponse(null, { status: 204 });
  const result = await leaveMatch(id, viewer.id);
  switch (result) {
    case "left":
      return new NextResponse(null, { status: 204 });
    case "not_found":
      return apiError(404, "Maç bulunamadı.");
    case "not_member":
      return apiError(404, "Bu maçın kadrosunda değilsin.");
    case "started":
      return apiError(409, MATCH_STARTED_ERROR);
    case "organizer":
      return apiError(409, "Organizatör kendi maçından ayrılamaz.");
  }
}
