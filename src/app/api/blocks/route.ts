import { NextResponse } from "next/server";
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
  const body = (await request.json().catch(() => ({}))) as { playerId?: unknown };
  const result = await blockPlayer(viewer.id, body.playerId);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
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
  if (!playerId) return NextResponse.json({ error: "Oyuncu belirtilmedi." }, { status: 400 });
  await unblockPlayer(viewer.id, playerId);
  return new NextResponse(null, { status: 204 });
}
