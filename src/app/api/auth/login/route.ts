import { NextResponse } from "next/server";
import { apiError, parseBody } from "@/lib/api";
import { LoginSchema } from "@/lib/schemas";
import { authenticate, clearFailedLogins, LOGIN_WINDOW_MINUTES, startSession, tryLogin } from "@/lib/auth";
import { logEvent } from "@/lib/matches";

/**
 * POST /api/auth/login  { email, password }
 * 200 OK + oturum çerezi · 400 e-posta ya da şifre boş (Zod) · 401 Unauthorized: e-posta ya da şifre hatalı
 * 429 Too Many Requests: 15 dakikada çok fazla hatalı deneme (kaba kuvvet saldırısına karşı)
 */
export async function POST(request: Request) {
  const parsed = await parseBody(request, LoginSchema);
  if (!parsed.ok) return parsed.response;
  const { email, password } = parsed.value;
  // Vercel gerçek istemci adresini x-forwarded-for başlığının ilk değerine yazar
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";

  // Deneme şifre kontrolünden önce sayılır; doğru şifrede sayaç sıfırlanır
  if (!(await tryLogin(email, ip))) {
    return apiError(429, `Çok fazla hatalı deneme. ${LOGIN_WINDOW_MINUTES} dakika sonra tekrar dene.`, {
      headers: { "Retry-After": String(LOGIN_WINDOW_MINUTES * 60) },
    });
  }

  const id = await authenticate(email, password);
  // Hangisinin yanlış olduğu bilerek söylenmez: kayıtlı e-postaların tahmin edilmesini zorlaştırır.
  if (!id) return apiError(401, "E-posta ya da şifre hatalı.");

  await clearFailedLogins(email);
  await startSession(id);
  await logEvent(id, "user_logged_in");
  return NextResponse.json({ id });
}
