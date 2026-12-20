import { NextResponse } from "next/server";
import { apiError, parseBody } from "@/lib/api";
import { getViewer } from "@/lib/auth";
import { unauthorized } from "@/lib/session";
import { createTeam, listTeams } from "@/lib/teams";
import { TeamSchema } from "@/lib/schemas";

/** GET /api/teams → üyesi olduğun takımlar · 401 giriş yok */
export async function GET() {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  return NextResponse.json(await listTeams(viewer.id));
}

/**
 * POST /api/teams → yeni takım (kayıtlı kadro)
 * Gövde: { name, sport, memberIds: string[] }
 * 201 Created · 400 geçersiz gövde (Zod: alan alan hata) ya da birlikte oynamadığın oyuncu · 401 giriş yok
 * Aynı işi takım formundaki Server Action da yapar (src/app/(tabs)/takimlar/actions.ts): aynı şema, aynı createTeam.
 */
export async function POST(request: Request) {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  const parsed = await parseBody(request, TeamSchema);
  if (!parsed.ok) return parsed.response;
  const result = await createTeam(viewer.id, parsed.value);
  if (!result.ok) return apiError(result.status, result.error);
  return NextResponse.json({ id: result.id }, { status: 201 });
}
