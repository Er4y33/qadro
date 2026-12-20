import { NextResponse } from "next/server";
import { apiError, parseBody } from "@/lib/api";
import { SosSchema } from "@/lib/schemas";
import { getViewer } from "@/lib/auth";
import { unauthorized } from "@/lib/session";
import { createSos, listOpenSos } from "@/lib/sos";

/**
 * GET /api/sos → giriş yapan oyuncuya açık S.O.S çağrıları
 * POST /api/sos → çağrı başlat. Gövde: { matchId, position }
 * 201 Created · 400 gövde hatalı · 401 giriş yok · 403 kadroda değilsin · 404 maç yok · 409 kadro tam ya da açık çağrı var
 */
export async function GET() {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  return NextResponse.json({ calls: await listOpenSos(viewer.id) });
}

export async function POST(request: Request) {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  const parsed = await parseBody(request, SosSchema);
  if (!parsed.ok) return parsed.response;
  const result = await createSos(parsed.value.matchId, viewer.id, parsed.value.position);
  if (!result.ok) return apiError(result.status, result.error);
  return NextResponse.json({ id: result.id }, { status: 201 });
}
