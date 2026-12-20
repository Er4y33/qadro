import "server-only";
import { notFound, redirect } from "next/navigation";
import { apiError } from "./api";
import { getViewer, type Role, type Viewer } from "./auth";

/*
 * Yetki kontrolünün tek yeri (veri erişim katmanı / DAL). Sayfalar, Server Action'lar ve Route Handler'lar
 * kullanıcıyı ve rolünü yalnızca buradan alır. Rol her istekte veritabanındaki kayıttan okunur (getViewer):
 * yöneticiliği alınan biri bir sonraki isteğinde yönetici sayfalarına giremez; çerezde rol bilgisi yoktur.
 *
 * middleware.ts yalnızca iyimser bir ön kontroldür (çerez VAR mı?); asıl karar burada verilir.
 */

/** Sayfalar için: giriş yapılmamışsa (ya da oturum süresi dolmuşsa) giriş ekranına yönlendirir. */
export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/api/auth/logout"); // geçersiz çerezi temizleyip girişe gönderir
  return viewer;
}

/**
 * Yönetici sayfaları için: giriş yoksa girişe yönlendirir; giriş var ama yönetici değilse 404.
 * 403 yerine 404: yetkisiz kullanıcı yönetici sayfasının var olduğunu bile öğrenmez.
 */
export async function requireAdmin(): Promise<Viewer> {
  const viewer = await requireViewer();
  if (viewer.role !== "ADMIN") notFound();
  return viewer;
}

/** API rotaları için standart 401 yanıtı */
export const unauthorized = () => apiError(401, "Bu işlem için giriş yapmalısın.");

/**
 * Route Handler'lar için: giriş yoksa 401, rol yetmiyorsa 403 yanıtı; ya da oyuncu.
 *   const auth = await requireApiRole("ADMIN");
 *   if (!auth.ok) return auth.response;
 */
export async function requireApiRole(role?: Role) {
  const viewer = await getViewer();
  if (!viewer) return { ok: false as const, response: unauthorized() };
  if (role && viewer.role !== role) {
    return { ok: false as const, response: apiError(403, "Bu işlem için yetkin yok.") };
  }
  return { ok: true as const, viewer };
}

/** Server Action'lar için: form durumuna yazılacak hata mesajı ya da oyuncu */
export async function requireActionRole(role?: Role): Promise<{ viewer: Viewer } | { error: string }> {
  const viewer = await getViewer();
  if (!viewer) return { error: "Bu işlem için giriş yapmalısın." };
  if (role && viewer.role !== role) return { error: "Bu işlem için yönetici olmalısın." };
  return { viewer };
}
