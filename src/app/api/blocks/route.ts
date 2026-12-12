import { NextResponse } from "next/server";
import { apiError, parseBody } from "@/lib/api";
import { BlockSchema } from "@/lib/schemas";
import { getViewer } from "@/lib/auth";
import { blockPlayer, unblockPlayer } from "@/lib/safety";
import { unauthorized } from "@/lib/session";

/**
 * POST /api/blocks  { playerId: "emre" } → oyuncuyu engelle
 * 201 Created · 400 oyuncu yok ya da kendin · 401 giriş yok · 404 oyuncu bulunamadı
 */
export async function POST(request: Request) {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  const parsed = await parseBody(request, BlockSchema);
  if (!parsed.ok) return parsed.response;
  const result = await blockPlayer(viewer.id, parsed.value.playerId);
  if (!result.ok) return apiError(result.status, result.error);
  return NextResponse.json({ status: "blocked" }, { status: 201 });
}

/**
 * DELETE /api/blocks?player=emre → engeli kaldır
 * 204 No Content (engel yoksa da) · 400 oyuncu belirtilmedi · 401 giriş yok
 */
export async function DELETE(request: Request) {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  const playerId = new URL(request.url).searchParams.get("player");
  if (!playerId) return apiError(400, "Oyuncu belirtilmedi.");
  await unblockPlayer(viewer.id, playerId);
  return new NextResponse(null, { status: 204 });
}
