import { NextResponse } from "next/server";
import { readJson } from "@/lib/api";
import { SharePathSchema } from "@/lib/schemas";
import { getViewer } from "@/lib/auth";
import { logEvent } from "@/lib/matches";

/**
 * POST /api/share { path } → paylaşımı olay günlüğüne yazar (dashboard: "Başarı paylaşımı")
 * 204 No Content. Giriş yapmamış ziyaretçinin paylaşımı da kaydedilir (oyuncu boş).
 */
export async function POST(request: Request) {
  const viewer = await getViewer();
  // Geçersiz yol 400 değil: paylaşım kaydı en iyi çaba ile tutulur, yol boş yazılır
  const parsed = SharePathSchema.safeParse(await readJson(request));
  const path = parsed.success ? parsed.data.path : null;
  await logEvent(viewer?.id ?? null, "achievement_shared", undefined, { path });
  return new NextResponse(null, { status: 204 });
}
