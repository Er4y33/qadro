/**
 * Örnek veri: `npx prisma db seed` (ya da `npx prisma migrate reset` sonrasında otomatik).
 *
 * Uygulama açılırken de aynı seed çalışır (src/lib/db/seed.ts); veritabanı boşsa örnek oyuncular, maçlar,
 * geçmiş maçlar, sohbetler ve takımlar eklenir, rozet tanımları her durumda tamamlanır.
 * Bu dosya aynı mantığı Prisma Client üzerinden çalıştırır: seed fonksiyonları SQL yazdığı için
 * Prisma'nın $queryRawUnsafe / $executeRawUnsafe metotlarıyla küçük bir köprü kurulur.
 * Ardından sonuçlar Prisma'nın tipli sorgularıyla sayılıp ekrana yazılır.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { seed } from "../src/lib/db/seed";
import type { Db } from "../src/lib/db";
import { migrationUrl } from "./connection";

const url = migrationUrl();
if (!url) {
  console.error("DATABASE_URL tanımlı değil. Yerelde uygulama PGlite ile açılırken seed'i kendisi çalıştırır.");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

/** bigint değerleri (ör. COUNT, BIGSERIAL) seed kodunun beklediği gibi number'a çevrilir */
function toNumbers<T>(rows: unknown[]): T[] {
  return rows.map((row) =>
    Object.fromEntries(Object.entries(row as object).map(([k, v]) => [k, typeof v === "bigint" ? Number(v) : v])),
  ) as T[];
}

const db: Db = {
  kind: "postgres",
  query: async <T,>(text: string, params: unknown[] = []) => toNumbers<T>(await prisma.$queryRawUnsafe(text, ...params)),
  exec: async (text) => {
    await prisma.$executeRawUnsafe(text);
  },
  transaction: (fn) =>
    prisma.$transaction((tx) =>
      fn({ query: async <T,>(text: string, params: unknown[] = []) => toNumbers<T>(await tx.$queryRawUnsafe(text, ...params)) }),
    ),
};

async function main() {
  await seed(db);
  const [players, matches, badges] = await Promise.all([prisma.player.count(), prisma.match.count(), prisma.badge.count()]);
  console.log(`Seed tamam: ${players} oyuncu, ${matches} maç, ${badges} rozet tanımı.`);
}

main()
  .catch((err) => {
    console.error("Seed başarısız:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
