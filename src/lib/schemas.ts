/**
 * Zod şemaları: API'ye ve Server Action'lara gelen verinin "şekli" tek yerde tanımlanır.
 *
 * TypeScript tipleri yalnızca yazım anında denetler; istemciden gelen gövde çalışma anında bu şemalarla denetlenir.
 * Aynı şema hem Route Handler'da (POST /api/teams) hem Server Action'da (takım formu) kullanılır: kural tek yerde değişir.
 * Şema yalnızca biçimi denetler (tip, uzunluk, aralık). Veritabanına bakmayı gerektiren kurallar
 * ("bu oyuncuyla birlikte oynadın mı?", "maç dolu mu?") src/lib'deki iş fonksiyonlarında kalır.
 *
 * Bu dosya "server-only" değildir: içinde gizli bilgi ya da veritabanı yoktur; istemci bileşenleri de import edebilir.
 */
import * as z from "zod";
import { FORMATS, capacityFor } from "./sports";
import { getVenue } from "./venues";
import { praiseById } from "./praise";
import { REPORT_REASONS } from "./report-reasons";
import type { Sport } from "./types";

// Şemalarda özel mesaj yazılmamış durumlar için Zod'un Türkçe varsayılan mesajları
z.config(z.locales.tr());

export const TEAM_MAX_MEMBERS = 30;
export const MAX_MESSAGE_LENGTH = 500;
export const MAX_REPORT_NOTE = 300;

const SPORTS = Object.keys(FORMATS) as [Sport, ...Sport[]];
const sport = z.enum(SPORTS, "Geçersiz branş.");
/** Kimlikler (oyuncu, maç, takım) metin: boş olamaz, makul uzunlukta */
const id = (mesaj: string) => z.string(mesaj).trim().min(1, mesaj).max(64, mesaj);

// ── Takım ───────────────────────────────────────────────────────────────
export const TeamSchema = z.object({
  name: z.string("Takım adı 2–40 karakter olmalı.").trim().min(2, "Takım adı 2–40 karakter olmalı.").max(40, "Takım adı 2–40 karakter olmalı."),
  sport,
  memberIds: z
    .array(z.string(), "Takıma en az bir oyuncu ekle.")
    .transform((ids) => [...new Set(ids)]) // aynı oyuncu iki kez seçilmişse bir kez sayılır
    .pipe(
      z
        .array(z.string())
        .min(1, "Takıma en az bir oyuncu ekle.")
        .max(TEAM_MAX_MEMBERS - 1, `Bir takımda en fazla ${TEAM_MAX_MEMBERS} kişi olabilir.`),
    ),
});
export type TeamInput = z.infer<typeof TeamSchema>;

// ── Maç oluşturma ───────────────────────────────────────────────────────
export const CreateMatchSchema = z
  .object({
    title: z.string("Başlık 3–60 karakter olmalı.").trim().min(3, "Başlık 3–60 karakter olmalı.").max(60, "Başlık 3–60 karakter olmalı."),
    sport,
    format: z.string("Bu branş için geçersiz format."),
    venueId: z.string("Saha bulunamadı."),
    startsAt: z.iso.datetime({ offset: true, error: "Geçersiz tarih." }),
    price: z.coerce.number("Ücret 0–10.000 ₺ arasında olmalı.").int("Ücret 0–10.000 ₺ arasında olmalı.").min(0, "Ücret 0–10.000 ₺ arasında olmalı.").max(10_000, "Ücret 0–10.000 ₺ arasında olmalı."),
    minLevel: z.coerce.number("Minimum seviye 1–100 arasında olmalı.").int("Minimum seviye 1–100 arasında olmalı.").min(1, "Minimum seviye 1–100 arasında olmalı.").max(100, "Minimum seviye 1–100 arasında olmalı."),
    isPublic: z.boolean().default(true),
    requiresApproval: z.boolean().default(false),
    note: z.string().trim().max(300, "Not en fazla 300 karakter olabilir.").default(""),
    teamId: z.string().nullish(), // sihirbaz takım seçilmediyse null gönderir
  })
  // Birden fazla alana bakan kurallar: format branşa, saha branşa uymalı; geçmişe maç açılamaz
  .superRefine((m, ctx) => {
    if (!capacityFor(m.sport, m.format)) ctx.addIssue({ code: "custom", path: ["format"], message: "Bu branş için geçersiz format." });
    const venue = getVenue(m.venueId);
    if (!venue) ctx.addIssue({ code: "custom", path: ["venueId"], message: "Saha bulunamadı." });
    else if (!venue.sports.includes(m.sport)) ctx.addIssue({ code: "custom", path: ["venueId"], message: "Bu sahada seçilen branş oynanamıyor." });
    if (new Date(m.startsAt).getTime() < Date.now() - 5 * 60_000) {
      ctx.addIssue({ code: "custom", path: ["startsAt"], message: "Geçmiş bir saate maç oluşturulamaz." });
    }
  })
  .transform((m) => ({ ...m, startsAt: new Date(m.startsAt).toISOString() }));
/** teamId isteğe bağlıdır: maçın alanı değil, route takım üyelerine davet göndermek için kullanır */
export type CreateMatchInput = z.infer<typeof CreateMatchSchema>;

// ── Hesap ───────────────────────────────────────────────────────────────
const password = z.string("Şifre en az 8 karakter olmalı.").min(8, "Şifre en az 8 karakter olmalı.").max(72, "Şifre en fazla 72 karakter olabilir.");
const displayName = z
  .string("Ad Soyad 2–40 karakter olmalı.")
  .transform((s) => s.trim().replace(/\s+/g, " ")) // fazla boşluklar tek boşluğa iner
  .pipe(z.string().min(2, "Ad Soyad 2–40 karakter olmalı.").max(40, "Ad Soyad 2–40 karakter olmalı."));

export const RegisterSchema = z.object({
  name: displayName,
  email: z
    .string("Geçerli bir e-posta adresi gir.")
    .transform((s) => s.trim().toLowerCase())
    .pipe(z.email("Geçerli bir e-posta adresi gir.").max(120, "Geçerli bir e-posta adresi gir.")),
  password,
  // Google Play kullanıcı içeriği politikası: koşullar kayıtta açıkça kabul edilmeli. Yalnızca true geçer ("on", "true" geçmez)
  acceptTerms: z.literal(true, "Kayıt olmak için Kullanım Koşulları'nı kabul etmelisin."),
});

export const LoginSchema = z.object({
  email: z.string("E-posta ve şifre gerekli.").trim().min(1, "E-posta ve şifre gerekli."),
  password: z.string("E-posta ve şifre gerekli.").min(1, "E-posta ve şifre gerekli."),
});

export const ChangePasswordSchema = z.object({
  current: z.string("Mevcut şifreni gir.").min(1, "Mevcut şifreni gir."),
  next: password,
});

export const UpdateNameSchema = z.object({ name: displayName });
export const DeleteAccountSchema = z.object({ password: z.string("Şifreni gir.").min(1, "Şifreni gir.") });

// ── Maç içi işlemler ────────────────────────────────────────────────────
export const MessageSchema = z.object({
  body: z
    .string(`Mesaj 1–${MAX_MESSAGE_LENGTH} karakter olmalı.`)
    .trim()
    .min(1, `Mesaj 1–${MAX_MESSAGE_LENGTH} karakter olmalı.`)
    .max(MAX_MESSAGE_LENGTH, `Mesaj 1–${MAX_MESSAGE_LENGTH} karakter olmalı.`),
});

/** Katılırken sahada seçilen bölge (isteğe bağlı). Koordinatlar saha görselinde yüzde olarak 0–100 */
export const JoinSlotSchema = z
  .object({
    position: z.string().trim().min(1).max(8),
    x: z.number().min(0).max(100),
    y: z.number().min(0).max(100),
  })
  .optional();

export const DecisionSchema = z.object({ decision: z.enum(["approve", "decline"], "Karar approve ya da decline olmalı.") });

export const ReviewsSchema = z.object({
  reviews: z
    .array(
      z
        .object({
          playerId: id("Değerlendirme listesi geçersiz."),
          attended: z.boolean("Değerlendirme listesi geçersiz."),
          late: z.boolean().optional(),
          praiseId: z.string().nullish(),
        })
        // Gelmeyen oyuncuya övgü ve "geç kaldı" verilmez; övgü bilinen bir övgü olmalı
        .transform((r) => ({
          playerId: r.playerId,
          attended: r.attended,
          late: r.attended && r.late === true,
          praiseId: r.attended && r.praiseId ? r.praiseId : null,
        }))
        .refine((r) => r.praiseId === null || Boolean(praiseById(r.praiseId)), "Bilinmeyen övgü."),
      "Değerlendirme listesi geçersiz.",
    )
    .min(1, "Değerlendirme listesi geçersiz.")
    .max(30, "Değerlendirme listesi geçersiz."),
  mvpId: z.string("MVP seçimi geçersiz.").nullish().transform((v) => v ?? null),
});

// ── S.O.S, güvenlik, paylaşım ───────────────────────────────────────────
export const SosSchema = z.object({
  matchId: id("Maç ve mevki gerekli."),
  position: z.string("Maç ve mevki gerekli.").trim().min(1, "Maç ve mevki gerekli.").max(30, "Maç ve mevki gerekli."),
});

export const BlockSchema = z.object({ playerId: id("Engellenecek oyuncu belirtilmedi.") });

const reportReason = z.enum(
  REPORT_REASONS.map((r) => r.id) as [string, ...string[]],
  "Bir bildirim sebebi seç.",
);
export const ReportSchema = z
  .object({
    targetId: z.string().trim().min(1).optional(),
    messageId: z.number().int().positive().optional(),
    reason: reportReason,
    note: z.string().trim().max(MAX_REPORT_NOTE, `Açıklama en fazla ${MAX_REPORT_NOTE} karakter olabilir.`).default(""),
  })
  .refine((r) => r.targetId || r.messageId, { message: "Bildirilecek oyuncu ya da mesaj belirtilmedi.", path: ["targetId"] });

export const SharePathSchema = z.object({ path: z.string().startsWith("/").transform((p) => p.slice(0, 100)) });

// ── Yönetim: rozet tanımları ────────────────────────────────────────────
export const BADGE_STATS = [
  "matchesPlayed",
  "onTimeStreak",
  "sosAnswered",
  "ratingsGiven",
  "matchesOrganized",
  "venuesVisited",
  "sportsPlayed",
  "mvpAwards",
] as const;
export const BADGE_ICONS = ["Flag", "ShieldCheck", "LifeBuoy", "Handshake", "ClipboardList", "Compass", "Shapes", "Trophy"] as const;
export const HEXAD_TYPES = ["Achiever", "Socialiser", "Philanthropist", "Free Spirit", "Player"] as const;

const badgeFields = {
  name: z.string("Rozet adı 2–40 karakter olmalı.").trim().min(2, "Rozet adı 2–40 karakter olmalı.").max(40, "Rozet adı 2–40 karakter olmalı."),
  description: z.string("Açıklama 3–120 karakter olmalı.").trim().min(3, "Açıklama 3–120 karakter olmalı.").max(120, "Açıklama 3–120 karakter olmalı."),
  icon: z.enum(BADGE_ICONS, "Listeden bir simge seç."),
  hexad: z.enum(HEXAD_TYPES, "Listeden bir oyuncu tipi seç."),
  stat: z.enum(BADGE_STATS, "Listeden bir koşul seç."),
  // Formdan metin gelir: "5" → 5
  target: z.coerce.number("Hedef bir sayı olmalı.").int("Hedef tam sayı olmalı.").min(1, "Hedef en az 1 olmalı.").max(1000, "Hedef en fazla 1000 olabilir."),
  active: z.boolean().default(true),
};

/** Yeni rozet: kimlik adres dostu olmalı (küçük harf, rakam, tire), ör. "ilk-yardim" */
export const BadgeCreateSchema = z.object({
  id: z
    .string("Kimlik 3–40 karakter: küçük harf, rakam ve tire.")
    .trim()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Kimlik 3–40 karakter: küçük harf, rakam ve tire.")
    .min(3, "Kimlik 3–40 karakter: küçük harf, rakam ve tire.")
    .max(40, "Kimlik 3–40 karakter: küçük harf, rakam ve tire."),
  ...badgeFields,
});
/** Güncelleme: kimlik değişmez, diğer alanlar isteğe bağlı (yalnızca gönderilenler değişir; varsayılan yok) */
export const BadgeUpdateSchema = z.object({ ...badgeFields, active: z.boolean() }).partial();
export type BadgeCreateInput = z.infer<typeof BadgeCreateSchema>;
export type BadgeUpdateInput = z.infer<typeof BadgeUpdateSchema>;

// ── Yönetim: XP düzeltme ────────────────────────────────────────────────
export const MAX_XP_ADJUST = 500;
const adjustRange = `-${MAX_XP_ADJUST} ile ${MAX_XP_ADJUST} arasında, sıfırdan farklı bir tam sayı yaz.`;
export const XpAdjustSchema = z.object({
  playerId: id("Oyuncu belirtilmedi."),
  amount: z
    .string(adjustRange)
    .trim()
    .regex(/^[+-]?\d{1,3}$/, adjustRange)
    .transform(Number)
    .refine((n) => n !== 0 && Math.abs(n) <= MAX_XP_ADJUST, adjustRange),
  reason: z.string("Sebep yaz.").trim().min(5, "Sebep en az 5 karakter olmalı.").max(200, "Sebep en fazla 200 karakter olabilir."),
  /** Formun tek kullanımlık numarası: aynı form iki kez gönderilirse puan bir kez yazılır */
  requestId: z.uuid("Form geçersiz; sayfayı yenile."),
});
export type XpAdjustInput = z.infer<typeof XpAdjustSchema>;

// ── Yardımcı ────────────────────────────────────────────────────────────
export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: string[]; fields: Partial<Record<string, string[]>> };

/**
 * Şemayla doğrular; hata fırlatmaz. Başarısızsa iki biçim döner:
 * errors: kullanıcıya liste olarak gösterilecek mesajlar (aynı mesaj bir kez), fields: alan adına göre gruplanmış mesajlar (formlar için).
 */
export function parseInput<S extends z.ZodType>(schema: S, input: unknown): ParseResult<z.output<S>> {
  const result = schema.safeParse(input);
  if (result.success) return { ok: true, value: result.data };
  const errors = [...new Set(result.error.issues.map((i) => i.message))];
  return { ok: false, errors, fields: z.flattenError(result.error).fieldErrors as Partial<Record<string, string[]>> };
}
