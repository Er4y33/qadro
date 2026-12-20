"use server";

import { revalidatePath } from "next/cache";
import { requireActionRole } from "@/lib/session";
import { TeamSchema, parseInput } from "@/lib/schemas";
import { createTeam } from "@/lib/teams";

/**
 * Server Action: "Yeni Takım" formu (src/components/TeamManager.tsx) bu fonksiyonu useActionState ile çağırır.
 *
 * - useActionState kullanıldığı için ilk parametre önceki durum, ikincisi form verisidir; dönen değer forma yeni durum olur.
 * - Server Action dışarıdan da çağrılabilen herkese açık bir uçtur: giriş ve doğrulama burada, sunucuda yapılır
 *   (formdaki düğmenin devre dışı olması güvenlik değildir).
 * - POST /api/teams ile aynı Zod şeması (TeamSchema) ve aynı iş fonksiyonu (createTeam) kullanılır: kural tek yerde.
 * - Başarıda revalidatePath sayfadaki takım listesini sunucudan yeniden çizer; ayrıca fetch ya da router.refresh gerekmez.
 */
export type TeamFormState = {
  /** Alan alan doğrulama hataları: { name: ["Takım adı 2–40 karakter olmalı."], memberIds: [...] } */
  fields?: Partial<Record<string, string[]>>;
  /** Alana bağlı olmayan hata (giriş yok, birlikte oynamadığın oyuncu) */
  error?: string;
  /** Başarılı kayıt anı: form bunu görünce kapanır ve temizlenir */
  savedAt?: number;
};

export async function createTeamAction(_previous: TeamFormState, formData: FormData): Promise<TeamFormState> {
  const auth = await requireActionRole(); // giriş yeterli (rol şartı yok)
  if ("error" in auth) return { error: auth.error };
  const { viewer } = auth;

  // FormData'daki her değer metindir; seçilen oyuncular aynı adla (memberIds) birden çok kez gelir
  const parsed = parseInput(TeamSchema, {
    name: String(formData.get("name") ?? ""),
    sport: String(formData.get("sport") ?? ""),
    memberIds: formData.getAll("memberIds").map(String),
  });
  if (!parsed.ok) return { fields: parsed.fields };

  const result = await createTeam(viewer.id, parsed.value);
  if (!result.ok) return { error: result.error };

  revalidatePath("/takimlar");
  return { savedAt: Date.now() };
}
