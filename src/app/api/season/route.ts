import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { getViewer } from "@/lib/auth";
import { daysLeft, seasonOf } from "@/lib/gamification";
import { isPeriod } from "@/lib/leaderboard";
import { getStandings } from "@/lib/progress";

export const dynamic = "force-dynamic";

/**
 * GET /api/season?period=week|season|all → dönemin XP sıralaması (varsayılan: season)
 * İlk 10 oyuncu, giriş yapan oyuncunun kendi satırı ve bir üst hedefe kalan XP.
 * 200 · 400 bilinmeyen dönem
 * Şehrin En İyileri sayfası ISR ile önbellekten gelir; XP tablosu bu uç noktadan canlı okunur.
 */
export async function GET(request: Request) {
  const period = new URL(request.url).searchParams.get("period") ?? "season";
  if (!isPeriod(period)) return apiError(400, "Dönem week, season ya da all olmalı.");
  const viewer = await getViewer();
  const season = seasonOf();
  return NextResponse.json({
    period,
    season: { name: season.name, daysLeft: daysLeft(season) },
    ...(await getStandings(period, viewer?.id ?? null)),
  });
}
