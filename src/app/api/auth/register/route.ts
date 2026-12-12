import { NextResponse } from "next/server";
import { apiError, parseBody } from "@/lib/api";
import { registerPlayer, startSession } from "@/lib/auth";
import { RegisterSchema } from "@/lib/schemas";

/**
 * POST /api/auth/register  { name, email, password, acceptTerms: true }
 * 201 Created + oturum çerezi · 400 form hatalı ya da Kullanım Koşulları kabul edilmedi · 409 Conflict: e-posta zaten kayıtlı
 */
export async function POST(request: Request) {
  const parsed = await parseBody(request, RegisterSchema);
  if (!parsed.ok) return parsed.response;
  const { name, email, password } = parsed.value;

  const id = await registerPlayer(name, email, password);
  if (!id) return apiError(409, "Bu e-posta ile zaten bir hesap var.", { fields: { email: ["Bu e-posta ile zaten bir hesap var."] } });

  await startSession(id);
  return NextResponse.json({ id }, { status: 201 });
}
