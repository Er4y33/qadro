import { NextResponse } from "next/server";
import { getViewer } from "@/lib/auth";
import { acceptTerms } from "@/lib/safety";
import { unauthorized } from "@/lib/session";

/**
 * POST /api/auth/terms → Kullanım Koşulları'nı kabul et.
 * Kayıt onay kutusundan önce açılmış hesaplar için: sohbete yazmadan önce bir kez istenir (ChatRoom).
 * 204 No Content · 401 giriş yok
 */
export async function POST() {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  await acceptTerms(viewer.id);
  return new NextResponse(null, { status: 204 });
}
