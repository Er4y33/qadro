import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { getMatch } from "@/lib/matches";

/** GET /api/matches/:id → 200 + maç ya da 404 Not Found */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const match = await getMatch(id);
  if (!match) return apiError(404, "Maç bulunamadı.");
  return NextResponse.json(match);
}
