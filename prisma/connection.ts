/**
 * Prisma komutlarının (migrate, seed) kullanacağı bağlantı adresi.
 *
 * Uygulamayla aynı sıra: DATABASE_URL → POSTGRES_URL → önekli Vercel–Supabase değişkeni.
 * Supabase havuzunun "transaction" modu (6543) migration için uygun değildir (Prisma oturum boyunca kilit tutar),
 * bu yüzden 6543 verilmişse "session" moduna (5432) çevrilir. Adresteki ek parametrelerden yalnızca sslmode bırakılır.
 * Adres hiçbir yere yazdırılmaz.
 */
export function migrationUrl(env: Record<string, string | undefined> = process.env): string | undefined {
  const raw =
    env.DATABASE_URL ||
    env.POSTGRES_URL ||
    Object.entries(env).find(([key, value]) => key.endsWith("_POSTGRES_URL") && value)?.[1];
  if (!raw) return undefined;

  const url = new URL(raw);
  const local = ["localhost", "127.0.0.1"].includes(url.hostname);
  if (url.hostname.endsWith("pooler.supabase.com") && url.port === "6543") url.port = "5432";
  const sslmode = url.searchParams.get("sslmode") ?? (local ? "disable" : "require");
  url.search = "";
  url.searchParams.set("sslmode", sslmode);
  return url.toString();
}
