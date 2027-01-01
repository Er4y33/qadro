import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { getViewer } from "@/lib/auth";
import { cancelMatch, getMatch, MATCH_STARTED_ERROR } from "@/lib/matches";
import { unauthorized } from "@/lib/session";

/**
 * GET /api/matches/:id → 200 + maç · 401 giriş yok · 404 maç yok
 * Yanıtta kadronun adları var; bu yüzden giriş gerekir. Gizli maçı bağlantısı olan (giriş yapmış) oyuncu görebilir.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getViewer())) return unauthorized();
  const { id } = await params;
  const match = await getMatch(id);
  if (!match) return apiError(404, "Maç bulunamadı.");
  return NextResponse.json(match);
}

/**
 * DELETE /api/matches/:id → organizatör maçı iptal eder; kadro, bekleyen istekler ve davetliler bildirim alır
 * 204 No Content · 401 giriş yok · 403 organizatör değilsin · 404 maç yok · 409 maç başladı
 */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  const { id } = await params;
  switch (await cancelMatch(id, viewer.id)) {
    case "cancelled":
      return new NextResponse(null, { status: 204 });
    case "not_found":
      return apiError(404, "Maç bulunamadı.");
    case "not_organizer":
      return apiError(403, "Maçı yalnızca organizatörü iptal edebilir.");
    case "started":
      return apiError(409, MATCH_STARTED_ERROR);
  }
}
