// Prisma CLI ayarları (migrate, generate, seed, studio).
// Uygulamanın kendisi bağlantıyı src/lib/db/index.ts'ten alır; bu dosya yalnızca komut satırı araçları içindir.
import "dotenv/config";
import { defineConfig } from "prisma/config";
import { migrationUrl } from "./prisma/connection";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Bağlantı yoksa (CI'da `prisma generate` gibi) sahte bir adres verilir; generate veritabanına bağlanmaz.
    url: migrationUrl() ?? "postgresql://qadro:qadro@localhost:5432/qadro",
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
});
