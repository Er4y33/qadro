/**
 * Şifre özeti (scrypt). auth.ts'ten ayrıldı: örnek veri betiği (prisma/seed.ts) demo hesaplarının şifresini
 * özetlerken "server-only" olan auth.ts'i yükleyemiyor. Davranış değişmedi.
 *
 * - Şifre asla düz metin saklanmaz: her kullanıcıya rastgele 16 baytlık tuz (salt) + scrypt (bilerek yavaş).
 * - Biçim: "scrypt$<tuz>$<özet>" (ikisi de hex).
 * - Karşılaştırma timingSafeEqual ile sabit sürede yapılır (zamanlama saldırısına karşı).
 */
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, saltHex, hashHex] = stored.split("$");
  if (algo !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}
