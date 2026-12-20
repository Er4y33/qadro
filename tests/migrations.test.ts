/**
 * Prisma migration'ları: prisma/migrations'daki SQL dosyaları boş bir PGlite veritabanına uygulanır
 * ve şemanın kuralları (CHECK, tekil indeks, varsayılan rol) gerçek PostgreSQL üzerinde denenir.
 */
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { applyMigrations, listMigrations } from "@/lib/db/migrations";
import { seedBadges } from "@/lib/db/seed";
import { BADGES } from "@/lib/badges";
import { migrationUrl, pgConfig } from "../prisma/connection";
import { parseSchema, toMermaid } from "../scripts/er-diagram";

const pg = new PGlite();
const db = {
  exec: async (text: string) => {
    await pg.exec(text);
  },
  query: async <T,>(text: string, params: unknown[] = []) => (await pg.query<T>(text, params)).rows,
};

beforeAll(async () => {
  await applyMigrations(db);
});

describe("Migration'lar", () => {
  it("klasör adına göre sıralanır, ilk migration 0_init", () => {
    const names = listMigrations().map((m) => m.name);
    expect(names[0]).toBe("0_init");
    expect(names).toEqual([...names].sort());
  });

  it("boş veritabanında 20 tablo oluşturur; ikinci çalıştırmada hiçbir şey uygulamaz", async () => {
    const [{ n }] = await db.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public' AND table_name NOT LIKE '\\_%'",
    );
    expect(n).toBe(20);
    expect(await applyMigrations(db)).toEqual([]);
  });

  it("yeni oyuncunun rolü varsayılan olarak PLAYER", async () => {
    await db.query("INSERT INTO players (id, name) VALUES ('test-oyuncu', 'Test')");
    const [row] = await db.query<{ role: string }>("SELECT role FROM players WHERE id = 'test-oyuncu'");
    expect(row.role).toBe("PLAYER");
  });

  it("aynı XP kazancı iki kez yazılamaz (player_id + action + ref_key tekil)", async () => {
    const insert = "INSERT INTO xp_transactions (player_id, action, amount, ref_key) VALUES ('test-oyuncu', 'sosAnswered', 40, 'sos:1')";
    await db.query(insert);
    await expect(db.query(insert)).rejects.toThrow();
  });

  it("CHECK kuralları: sıfır XP, bilinmeyen eylem ve hedefi 0 olan rozet reddedilir", async () => {
    await expect(
      db.query("INSERT INTO xp_transactions (player_id, action, amount, ref_key) VALUES ('test-oyuncu', 'mvp', 0, 'x')"),
    ).rejects.toThrow();
    await expect(
      db.query("INSERT INTO xp_transactions (player_id, action, amount, ref_key) VALUES ('test-oyuncu', 'girisYapti', 5, 'y')"),
    ).rejects.toThrow();
    await expect(
      db.query("INSERT INTO badges (id, name, description, icon, hexad, stat, target) VALUES ('b', 'B', '', 'Flag', 'Player', 'mvpAwards', 0)"),
    ).rejects.toThrow();
  });

  it("oyuncu silinince puan geçmişi de silinir (ON DELETE CASCADE)", async () => {
    await db.query("DELETE FROM players WHERE id = 'test-oyuncu'");
    const rows = await db.query("SELECT 1 FROM xp_transactions WHERE player_id = 'test-oyuncu'");
    expect(rows).toHaveLength(0);
  });
});

describe("Rozet seed'i", () => {
  it("badges.ts'teki 8 rozeti ekler, tekrar çalışınca çoğaltmaz", async () => {
    await seedBadges(db);
    await seedBadges(db);
    const rows = await db.query<{ id: string }>("SELECT id FROM badges ORDER BY sort_order");
    expect(rows.map((r) => r.id)).toEqual(BADGES.map((b) => b.id));
  });
});

describe("Bağlantı adresi (prisma/connection.ts)", () => {
  it("Supabase transaction havuzu (6543) migration için session moduna (5432) çevrilir", () => {
    const url = migrationUrl({ POSTGRES_URL: "postgresql://u:p@aws-0-eu.pooler.supabase.com:6543/postgres?supa=x&sslmode=require" });
    expect(url).toBe("postgresql://u:p@aws-0-eu.pooler.supabase.com:5432/postgres?sslmode=require");
  });

  it("DATABASE_URL önceliklidir; yerel adreste SSL kapalıdır; adres yoksa undefined", () => {
    expect(migrationUrl({ DATABASE_URL: "postgresql://a@127.0.0.1:5432/db", POSTGRES_URL: "postgresql://b@x:5432/y" })).toBe(
      "postgresql://a@127.0.0.1:5432/db?sslmode=disable",
    );
    expect(migrationUrl({})).toBeUndefined();
  });

  it("pg sürücüsüne sslmode adreste değil ayar olarak verilir (Supabase sertifikası için)", () => {
    expect(pgConfig("postgresql://u:p@x.pooler.supabase.com:5432/postgres?sslmode=require")).toEqual({
      connectionString: "postgresql://u:p@x.pooler.supabase.com:5432/postgres",
      ssl: { rejectUnauthorized: false },
    });
    expect(pgConfig("postgresql://u@127.0.0.1:5432/db?sslmode=disable").ssl).toBe(false);
  });
});

describe("ER diyagramı", () => {
  it("şemadaki 20 modelin hepsi diyagramda, ilişkiler bire-çok", () => {
    const models = parseSchema(readFileSync("prisma/schema.prisma", "utf8"));
    expect(models).toHaveLength(20);
    const mermaid = toMermaid(models);
    expect(mermaid).toContain('players ||--o{ xp_transactions : "player_id"');
    expect(mermaid).toContain('matches o|--o{ xp_transactions : "match_id"');
  });
});
