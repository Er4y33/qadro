import { NextResponse } from "next/server";
import { apiError, parseBody } from "@/lib/api";
import { ReportSchema } from "@/lib/schemas";
import { getViewer } from "@/lib/auth";
import { reportPlayer } from "@/lib/safety";
import { unauthorized } from "@/lib/session";

/**
 * POST /api/reports → oyuncuyu ya da bir mesajını bildir
 * Gövde: { targetId: "emre", reason: "kufur", note?: "..." } ya da { messageId: 42, reason: "spam" }
 * 201 Created · 400 sebep yok, açıklama uzun ya da kendini bildirdin · 401 giriş yok
 * 403 sohbeti göremiyorsun · 404 oyuncu ya da mesaj yok · 409 zaten bildirdin
 */
export async function POST(request: Request) {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  const parsed = await parseBody(request, ReportSchema);
  if (!parsed.ok) return parsed.response;
  const result = await reportPlayer(viewer.id, parsed.value);
  if (!result.ok) return apiError(result.status, result.error);
  return NextResponse.json({ status: "reported" }, { status: 201 });
}
