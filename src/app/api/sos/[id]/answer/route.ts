import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { getViewer } from "@/lib/auth";
import { unauthorized } from "@/lib/session";
import { answerSos } from "@/lib/sos";
import { withRewards } from "@/lib/rewards";

/**
 * POST /api/sos/:id/answer → S.O.S çağrısını kabul et, maçın kadrosuna katıl
 * Yanıt: { matchId, xp, totalXp, level, levelUp, newBadges } (xp: bu maçta daha önce S.O.S puanı alındıysa 0)
 * 201 Created · 401 giriş yok · 403 organizatör seni engelledi · 404 çağrı yok · 409 başkası yanıtladı, süre doldu ya da maç doldu
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  const { id } = await params;
  const { result, rewards } = await withRewards(viewer.id, () => answerSos(id, viewer.id));
  if (!result.ok) return apiError(result.status, result.error);
  return NextResponse.json({ matchId: result.matchId, xp: result.xp, ...rewards }, { status: 201 });
}
