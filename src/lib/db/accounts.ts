/**
 * Demo hesapları ve yönetici rolü (final yönergesi: "Demo hesapları: bir oyuncu ve bir yönetici hesabının giriş bilgileri").
 *
 * Giriş bilgileri koda yazılmaz; ortam değişkenlerinden okunur (Vercel → Environment Variables, yerelde .env.local):
 *   QADRO_DEMO_PLAYER_EMAIL / QADRO_DEMO_PLAYER_PASSWORD  → oyuncu demo hesabı = örnek oyuncu "Atahan"
 *                                                          ("Demo olarak dene" düğmesiyle de açılır)
 *   QADRO_DEMO_ADMIN_EMAIL  / QADRO_DEMO_ADMIN_PASSWORD   → yönetici demo hesabı ("demo-yonetici", rolü ADMIN)
 *   QADRO_ADMIN_EMAILS (virgülle)                          → bu e-postalarla kayıtlı hesaplar yönetici yapılır
 * Değişken yoksa ilgili adım atlanır; yeni kayıt olan herkes PLAYER (oyuncu) rolüyle başlar.
 * Uygulama her açılışta seed ile birlikte çalıştırır; tekrar çalışınca bir şey değişmez (şifre yalnızca farklıysa yeniden özetlenir).
 */
import type { Db } from "./index";
import { hashPassword, verifyPassword } from "../password";
import { DEMO_ADMIN_ID, DEMO_PLAYER_ID } from "../demo-ids";

type Env = Record<string, string | undefined>;

const clean = (v: string | undefined) => v?.trim().toLowerCase() || undefined;

async function setCredentials(db: Db, id: string, email: string, password: string) {
  const [row] = await db.query<{ email: string | null; password_hash: string | null }>(
    "SELECT email, password_hash FROM players WHERE id = $1",
    [id],
  );
  if (!row) return;
  const samePassword = row.password_hash ? await verifyPassword(password, row.password_hash) : false;
  if (row.email === email && samePassword) return;
  // Başka bir oyuncu bu e-postayı kullanıyorsa dokunma (e-posta tekil)
  const [taken] = await db.query<{ id: string }>("SELECT id FROM players WHERE email = $1 AND id <> $2", [email, id]);
  if (taken) return;
  await db.query("UPDATE players SET email = $2, password_hash = $3 WHERE id = $1", [id, email, await hashPassword(password)]);
}

export async function ensureAccounts(db: Db, env: Env = process.env) {
  const playerEmail = clean(env.QADRO_DEMO_PLAYER_EMAIL);
  if (playerEmail && env.QADRO_DEMO_PLAYER_PASSWORD) {
    await setCredentials(db, DEMO_PLAYER_ID, playerEmail, env.QADRO_DEMO_PLAYER_PASSWORD);
  }

  const adminEmail = clean(env.QADRO_DEMO_ADMIN_EMAIL);
  if (adminEmail && env.QADRO_DEMO_ADMIN_PASSWORD) {
    await db.query(
      `INSERT INTO players (id, name, initials, color, level, rating, overall, role, terms_accepted_at)
       VALUES ($1, 'Demo Yönetici', 'DY', 'bg-violet', 1, 4, 70, 'ADMIN', now())
       ON CONFLICT (id) DO UPDATE SET role = 'ADMIN'`,
      [DEMO_ADMIN_ID],
    );
    await setCredentials(db, DEMO_ADMIN_ID, adminEmail, env.QADRO_DEMO_ADMIN_PASSWORD);
  }

  const admins = (env.QADRO_ADMIN_EMAILS ?? "").split(",").map(clean).filter(Boolean) as string[];
  if (admins.length > 0) {
    await db.query("UPDATE players SET role = 'ADMIN' WHERE email = ANY($1::text[]) AND role <> 'ADMIN'", [admins]);
  }
}
