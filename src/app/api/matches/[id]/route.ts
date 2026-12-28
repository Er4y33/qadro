import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { getViewer } from "@/lib/auth";
import { getMatch } from "@/lib/matches";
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
