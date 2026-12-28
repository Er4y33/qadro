"use server";

import { revalidatePath } from "next/cache";
import { createBadge, deleteBadge, updateBadge } from "@/lib/badge-admin";
import { BadgeCreateSchema, parseInput, XpAdjustSchema } from "@/lib/schemas";
import { requireActionRole } from "@/lib/session";
import { adjustXp } from "@/lib/xp-admin";

/**
 * Yönetici paneli Server Action'ları. Sayfa yalnızca yöneticiye açılsa da her eylem rolü YENİDEN kontrol eder:
 * Server Action dışarıdan da çağrılabilen herkese açık bir uçtur; formu gizlemek güvenlik değildir.
 * POST/PATCH/DELETE /api/badges ile aynı şemayı ve aynı veri fonksiyonlarını kullanır.
 */
export type BadgeFormState = {
  fields?: Partial<Record<string, string[]>>;
  error?: string;
  savedAt?: number;
  /** Hata olunca yazılanlar forma geri döner (React, form eyleminden sonra alanları sıfırlar) */
  values?: Record<string, string>;
  /** Her denemede değişir: form yeniden kurulur ve seçim kutuları da geri yazılan değeri gösterir */
  attempt?: number;
};

export async function createBadgeAction(_prev: BadgeFormState, formData: FormData): Promise<BadgeFormState> {
  const auth = await requireActionRole("ADMIN");
  if ("error" in auth) return { error: auth.error };

  const values = Object.fromEntries(
    ["id", "name", "description", "icon", "hexad", "stat", "target"].map((k) => [k, String(formData.get(k) ?? "")]),
  );
  const parsed = parseInput(BadgeCreateSchema, { ...values, active: true });
  if (!parsed.ok) return { fields: parsed.fields, values, attempt: Date.now() };

  const badge = await createBadge(parsed.value);
  if (!badge) return { fields: { id: ["Bu kimlikle bir rozet zaten var."] }, values, attempt: Date.now() };
  revalidatePath("/yonetim");
  return { savedAt: Date.now() };
}

/** Aktif ↔ pasif (pasif rozet kazanılamaz, mevcut sahiplerinde kalır) */
export async function toggleBadgeAction(id: string, active: boolean): Promise<{ error?: string }> {
  const auth = await requireActionRole("ADMIN");
  if ("error" in auth) return { error: auth.error };
  const badge = await updateBadge(id, { active });
  if (!badge) return { error: "Rozet bulunamadı." };
  revalidatePath("/yonetim");
  return {};
}

export async function updateTargetAction(id: string, target: number): Promise<{ error?: string }> {
  const auth = await requireActionRole("ADMIN");
  if ("error" in auth) return { error: auth.error };
  const parsed = parseInput(BadgeCreateSchema.shape.target, target);
  if (!parsed.ok) return { error: parsed.errors[0] };
  const badge = await updateBadge(id, { target: parsed.value });
  if (!badge) return { error: "Rozet bulunamadı." };
  revalidatePath("/yonetim");
  return {};
}

export async function deleteBadgeAction(id: string): Promise<{ error?: string }> {
  const auth = await requireActionRole("ADMIN");
  if ("error" in auth) return { error: auth.error };
  const result = await deleteBadge(id);
  if (result === "not_found") return { error: "Rozet bulunamadı." };
  if (result === "in_use") return { error: "Bu rozeti kazanan oyuncular var; silmek yerine pasifleştir." };
  revalidatePath("/yonetim");
  return {};
}

export type XpFormState = Pick<BadgeFormState, "fields" | "error" | "values" | "attempt"> & { saved?: string };

/** Oyuncunun puan geçmişine sebebiyle birlikte artı ya da eksi bir satır ekler */
export async function adjustXpAction(_prev: XpFormState, formData: FormData): Promise<XpFormState> {
  const auth = await requireActionRole("ADMIN");
  if ("error" in auth) return { error: auth.error };

  const values = Object.fromEntries(["playerId", "amount", "reason", "requestId"].map((k) => [k, String(formData.get(k) ?? "")]));
  const failed = (state: XpFormState): XpFormState => ({ ...state, values, attempt: Date.now() });
  const parsed = parseInput(XpAdjustSchema, values);
  if (!parsed.ok) {
    const hidden = parsed.fields.playerId?.[0] ?? parsed.fields.requestId?.[0]; // gizli alanların hatası formun altında görünür
    return failed({ fields: parsed.fields, error: hidden });
  }
  if (parsed.value.playerId === auth.viewer.id) return failed({ error: "Kendi puanını düzeltemezsin." });

  const result = await adjustXp(auth.viewer.id, parsed.value);
  if (result === "not_found") return failed({ error: "Oyuncu bulunamadı." });
  if (result === "below_zero") return failed({ error: "Oyuncunun toplam XP'si sıfırın altına düşemez." });
  revalidatePath("/yonetim/puanlar"); // liste ve formun numarası yenilenir
  return { saved: result === "duplicate" ? "Bu düzeltme zaten kaydedilmişti." : "Düzeltme kaydedildi.", attempt: Date.now() };
}
