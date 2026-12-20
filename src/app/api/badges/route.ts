import { NextResponse } from "next/server";
import { apiError, parseBody } from "@/lib/api";
import { createBadge, listBadges } from "@/lib/badge-admin";
import { BadgeCreateSchema } from "@/lib/schemas";
import { requireApiRole } from "@/lib/session";

/**
 * GET  /api/badges → rozet tanımları (giriş gerekli; oyuncu yalnızca aktifleri, yönetici hepsini görür)
 * POST /api/badges → yeni rozet (yalnızca yönetici): 201 + Location · 400 · 401 · 403 · 409 kimlik kullanılıyor
 * Aynı işi /yonetim sayfasındaki form Server Action ile yapar; ikisi de aynı şemayı ve veri fonksiyonunu kullanır.
 */
export async function GET() {
  const auth = await requireApiRole();
  if (!auth.ok) return auth.response;
  const badges = await listBadges();
  return NextResponse.json(auth.viewer.role === "ADMIN" ? badges : badges.filter((b) => b.active));
}

export async function POST(request: Request) {
  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) return auth.response;
  const parsed = await parseBody(request, BadgeCreateSchema);
  if (!parsed.ok) return parsed.response;
  const badge = await createBadge(parsed.value);
  if (!badge) return apiError(409, "Bu kimlikle bir rozet zaten var.", { fields: { id: ["Bu kimlikle bir rozet zaten var."] } });
  return NextResponse.json(badge, { status: 201, headers: { Location: `/api/badges/${badge.id}` } });
}
