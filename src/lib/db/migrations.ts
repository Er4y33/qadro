import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * prisma/migrations klasöründeki migration'lar.
 *
 * Gerçek PostgreSQL'de (Supabase) migration'ları Prisma uygular: `npm run build` → scripts/migrate.ts → `prisma migrate deploy`.
 * Gömülü PGlite'a (yerel geliştirme ve testler) Prisma CLI bağlanamadığı için aynı SQL dosyaları burada,
 * aynı sırayla uygulanır. Böylece iki ortamda da şemanın tek kaynağı prisma/migrations olur.
 */
export interface Migration {
  name: string;
  sql: string;
}

export const MIGRATIONS_DIR = path.join(process.cwd(), "prisma", "migrations");

/** Klasör adına göre sıralı migration listesi (Prisma da aynı sırayı kullanır) */
export function listMigrations(dir = MIGRATIONS_DIR): Migration[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .map((name) => ({ name, sql: readFileSync(path.join(dir, name, "migration.sql"), "utf8") }));
}

interface ExecDb {
  exec(text: string): Promise<void>;
  query<T>(text: string, params?: unknown[]): Promise<T[]>;
}

/**
 * Uygulanmamış migration'ları sırayla çalıştırır. Hangilerinin uygulandığı _qadro_migrations tablosunda tutulur.
 * Her migration tek bir işlemdir: yarıda hata olursa o migration tamamen geri alınır.
 * @returns Bu çağrıda uygulanan migration adları
 */
export async function applyMigrations(db: ExecDb, migrations = listMigrations()): Promise<string[]> {
  await db.exec(
    "CREATE TABLE IF NOT EXISTS _qadro_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())",
  );
  const done = new Set((await db.query<{ name: string }>("SELECT name FROM _qadro_migrations")).map((r) => r.name));
  const applied: string[] = [];
  for (const m of migrations) {
    if (done.has(m.name)) continue;
    try {
      await db.exec(`BEGIN;\n${m.sql}\n;INSERT INTO _qadro_migrations (name) VALUES ('${m.name.replace(/'/g, "''")}');\nCOMMIT;`);
    } catch (err) {
      await db.exec("ROLLBACK").catch(() => {});
      throw new Error(`Migration uygulanamadı: ${m.name} (${err instanceof Error ? err.message : String(err)})`);
    }
    applied.push(m.name);
  }
  return applied;
}
