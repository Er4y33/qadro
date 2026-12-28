import { NextResponse } from "next/server";
import { apiError, parseBody } from "@/lib/api";
import { DeleteAccountSchema, UpdateNameSchema } from "@/lib/schemas";
import { cookies } from "next/headers";
import { deleteAccount, getViewer, SESSION_COOKIE, updateName } from "@/lib/auth";
import { logEvent } from "@/lib/matches";
import { unauthorized } from "@/lib/session";

/** GET /api/auth/me → 200 + giriş yapan oyuncu · 401 giriş yapılmamış */
export async function GET() {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  return NextResponse.json(viewer);
}

/** PATCH /api/auth/me { name } → 200 · 400 geçersiz ad · 401 · 403 demo hesabı */
export async function PATCH(request: Request) {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  const parsed = await parseBody(request, UpdateNameSchema);
  if (!parsed.ok) return parsed.response;
  const body = parsed.value;
  const result = await updateName(viewer, body.name);
  if (!result.ok) return apiError(result.status, result.error);
  return NextResponse.json({ ok: true });
}

/** DELETE /api/auth/me { password } → 204 hesap anonimleştirildi · 401 şifre hatalı · 403 demo hesabı · 429 çok fazla hatalı deneme */
export async function DELETE(request: Request) {
  const viewer = await getViewer();
  if (!viewer) return unauthorized();
  const parsed = await parseBody(request, DeleteAccountSchema);
  if (!parsed.ok) return parsed.response;
  const body = parsed.value;
  const result = await deleteAccount(viewer, body.password);
  if (!result.ok) return apiError(result.status, result.error);
  (await cookies()).delete(SESSION_COOKIE);
  await logEvent(viewer.id, "account_deleted");
  return new NextResponse(null, { status: 204 });
}
