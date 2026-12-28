import { NextResponse } from "next/server";
import { apiError, parseBody } from "@/lib/api";
import { ReviewsSchema } from "@/lib/schemas";
import { getViewer } from "@/lib/auth";
import { submitReviews } from "@/lib/reviews";
import { withRewards } from "@/lib/rewards";
import { unauthorized } from "@/lib/session";

/**
 * POST /api/matches/:id/reviews → maç sonu "Takımı Değerlendir"
 * Gövde: { reviews: [{ playerId, attended: true|false, praiseId: "taktiksel" | null }], mvpId?: "oguz" | null }
 * Yanıt: { xp, totalXp, level, levelUp, newBadges }
 *
 * 201 Created · 400 gövde hatalı · 401 giriş yok
 * 403 Forbidden: bu maçın oyuncusu değilsin (giriş yapmışsın ama yetkin yok)
 * 404 maç yok · 409 maç henüz oynanmadı ya da zaten değerlendirdin
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  const { id } = await params;

  const parsed = await parseBody(request, ReviewsSchema);
  if (!parsed.ok) return parsed.response;

  const { reviews, mvpId } = parsed.value;
  const { result, rewards } = await withRewards(viewer.id, () => submitReviews(id, viewer.id, reviews, mvpId));
  if (!result.ok) return apiError(result.status, result.error);
  return NextResponse.json({ xp: result.xp, ...rewards }, { status: 201 });
}
