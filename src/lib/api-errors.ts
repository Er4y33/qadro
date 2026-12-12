/**
 * İstemci tarafı: API'nin hata yanıtından (src/lib/api.ts → { error, fields? }) ekranda gösterilecek mesajları çıkarır.
 * Doğrulama hatasında (400) tüm alan mesajları, diğer hatalarda tek cümle döner. Yanıt okunamazsa yedek mesaj kullanılır.
 */
export function errorMessages(body: unknown, fallback: string): string[] {
  const b = (body ?? {}) as { error?: unknown; fields?: Record<string, string[] | undefined> };
  const fromFields = b.fields ? [...new Set(Object.values(b.fields).flatMap((m) => m ?? []))] : [];
  if (fromFields.length > 0) return fromFields;
  return [typeof b.error === "string" ? b.error : fallback];
}
