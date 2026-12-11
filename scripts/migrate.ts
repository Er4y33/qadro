/**
 * Dağıtımda (Vercel build) veritabanı migration'larını uygular: `npm run build` bunu `next build`'den önce çalıştırır.
 *
 * - Yalnızca Vercel'de ya da QADRO_MIGRATE=1 verilince çalışır. Böylece bilgisayarda `npm run build`
 *   yanlışlıkla canlı veritabanına dokunmaz; CI'da da (veritabanı yok) atlanır.
 * - Canlı veritabanı Prisma'dan önce oluşturulduğu için ilk seferde "baseline" yapılır:
 *   tablolar zaten varsa 0_init "uygulanmış" diye işaretlenir (`prisma migrate resolve --applied 0_init`),
 *   sonra yalnızca yeni migration'lar çalışır (`prisma migrate deploy`). Bu işlem bir kez olur.
 * - Bağlantı adresi hiçbir yere yazdırılmaz.
 */
import "dotenv/config";
import { execFileSync } from "node:child_process";
import { Client } from "pg";
import { migrationUrl } from "../prisma/connection";

const BASELINE = "0_init";

function prisma(...args: string[]) {
  execFileSync("npx", ["prisma", ...args], { stdio: "inherit" });
}

async function needsBaseline(url: string): Promise<boolean> {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    const { rows } = await client.query<{ players: string | null; migrations: string | null }>(
      "SELECT to_regclass('public.players')::text AS players, to_regclass('public._prisma_migrations')::text AS migrations",
    );
    // Tablolar var ama Prisma'nın migration kaydı yok → Prisma öncesi şema
    return rows[0].players !== null && rows[0].migrations === null;
  } finally {
    await client.end();
  }
}

async function main() {
  if (!process.env.VERCEL && process.env.QADRO_MIGRATE !== "1") {
    console.log("[migrate] Atlandı: yalnızca Vercel'de ya da QADRO_MIGRATE=1 ile çalışır.");
    return;
  }
  const url = migrationUrl();
  if (!url) {
    console.log("[migrate] Atlandı: veritabanı bağlantısı tanımlı değil (uygulama PGlite ile çalışacak).");
    return;
  }
  if (await needsBaseline(url)) {
    console.log(`[migrate] Mevcut şema bulundu; ${BASELINE} uygulanmış olarak işaretleniyor (bir kerelik).`);
    prisma("migrate", "resolve", "--applied", BASELINE);
  }
  prisma("migrate", "deploy");
}

main().catch((err) => {
  console.error("[migrate] Migration başarısız:", err instanceof Error ? err.message : err);
  process.exit(1);
});
