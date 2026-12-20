import { NextResponse } from "next/server";
import { apiError, parseBody } from "@/lib/api";
import { deleteBadge, updateBadge } from "@/lib/badge-admin";
import { BadgeUpdateSchema } from "@/lib/schemas";
import { requireApiRole } from "@/lib/session";

type Context = { params: Promise<{ id: string }> };

/** PATCH /api/badges/[id] → yalnızca gönderilen alanları değiştirir (yönetici): 200 · 400 · 401 · 403 · 404 */
export async function PATCH(request: Request, { params }: Context) {
  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) return auth.response;
  const parsed = await parseBody(request, BadgeUpdateSchema);
  if (!parsed.ok) return parsed.response;
  const badge = await updateBadge((await params).id, parsed.value);
  if (!badge) return apiError(404, "Rozet bulunamadı.");
  return NextResponse.json(badge);
}

/** DELETE /api/badges/[id] (yönetici): 204 · 401 · 403 · 404 · 409 rozet kazanılmış (silmek yerine pasifleştir) */
export async function DELETE(_request: Request, { params }: Context) {
  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) return auth.response;
  const result = await deleteBadge((await params).id);
  if (result === "not_found") return apiError(404, "Rozet bulunamadı.");
  if (result === "in_use") return apiError(409, "Bu rozeti kazanan oyuncular var; silmek yerine pasifleştir.");
  return new NextResponse(null, { status: 204 });
}
