/**
 * Zod şemaları ve tek biçimli API hata yanıtı (src/lib/schemas.ts, src/lib/api.ts, src/lib/api-errors.ts).
 */
import { describe, expect, it } from "vitest";
import {
  CreateMatchSchema,
  JoinSlotSchema,
  RegisterSchema,
  ReportSchema,
  ReviewsSchema,
  TeamSchema,
  parseInput,
} from "@/lib/schemas";
import { INVALID_JSON, NOT_AN_OBJECT, apiError, parseBody } from "@/lib/api";
import { errorMessages } from "@/lib/api-errors";

const post = (body: string) => new Request("http://test/api", { method: "POST", body, headers: { "Content-Type": "application/json" } });

describe("Takım şeması", () => {
  it("adı kırpar, aynı oyuncuyu bir kez sayar", () => {
    const r = parseInput(TeamSchema, { name: "  Cuma Tayfası ", sport: "futbol", memberIds: ["emre", "emre", "oguz"] });
    expect(r).toEqual({ ok: true, value: { name: "Cuma Tayfası", sport: "futbol", memberIds: ["emre", "oguz"] } });
  });

  it("hataları alan adına göre gruplar (form her mesajı kendi alanının altında gösterir)", () => {
    const r = parseInput(TeamSchema, { name: "A", sport: "kriket", memberIds: [] });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.fields.name).toEqual(["Takım adı 2–40 karakter olmalı."]);
      expect(r.fields.sport).toEqual(["Geçersiz branş."]);
      expect(r.fields.memberIds).toEqual(["Takıma en az bir oyuncu ekle."]);
    }
  });

  it("FormData'dan gelen yalnızca boşluktan oluşan ad reddedilir", () => {
    expect(parseInput(TeamSchema, { name: "   ", sport: "futbol", memberIds: ["emre"] }).ok).toBe(false);
  });
});

describe("Maç şeması", () => {
  const valid = {
    title: "Pazar Tenisi",
    sport: "tenis",
    format: "Tekler",
    venueId: "elbistan-tenis",
    startsAt: `${new Date(Date.now() + 86_400_000).toISOString().slice(0, 16)}:00+03:00`,
    price: 0,
    minLevel: 1,
  };

  it("sihirbazın gönderdiği saat dilimli tarih kabul edilir, takım seçilmemişse teamId null olabilir", () => {
    const r = parseInput(CreateMatchSchema, { ...valid, teamId: null });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.startsAt.endsWith("Z")).toBe(true); // veritabanına UTC yazılır
  });

  it("birden fazla alana bakan kural hatayı doğru alana yazar (branş–format, branş–saha)", () => {
    const r = parseInput(CreateMatchSchema, { ...valid, format: "5v5", venueId: "elbistan-sentetik" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.fields.format).toEqual(["Bu branş için geçersiz format."]);
      expect(r.fields.venueId).toEqual(["Bu sahada seçilen branş oynanamıyor."]);
    }
  });

  it("sayılar metin gelse de çevrilir, ondalıklı ücret reddedilir", () => {
    expect(parseInput(CreateMatchSchema, { ...valid, price: "150", minLevel: "3" }).ok).toBe(true);
    expect(parseInput(CreateMatchSchema, { ...valid, price: 12.5 }).ok).toBe(false);
  });
});

describe("Kayıt şeması", () => {
  it("e-postayı küçük harfe çevirir, adlardaki fazla boşluğu teke indirir", () => {
    const r = parseInput(RegisterSchema, { name: " Eray   Çocuk ", email: " Eray@Test.COM ", password: "12345678", acceptTerms: true });
    expect(r).toMatchObject({ ok: true, value: { name: "Eray Çocuk", email: "eray@test.com" } });
  });
});

describe("Diğer gövdeler", () => {
  it("gelmeyen oyuncuya övgü ve 'geç kaldı' yazılmaz; MVP verilmezse null", () => {
    const r = parseInput(ReviewsSchema, { reviews: [{ playerId: "emre", attended: false, late: true, praiseId: "taktiksel" }] });
    expect(r).toEqual({ ok: true, value: { reviews: [{ playerId: "emre", attended: false, late: false, praiseId: null }], mvpId: null } });
  });

  it("bilinmeyen övgü ve boş liste reddedilir", () => {
    expect(parseInput(ReviewsSchema, { reviews: [{ playerId: "emre", attended: true, praiseId: "uydurma" }] }).ok).toBe(false);
    expect(parseInput(ReviewsSchema, { reviews: [] }).ok).toBe(false);
  });

  it("bildirimde oyuncu ya da mesajdan biri ve geçerli bir sebep gerekir", () => {
    expect(parseInput(ReportSchema, { targetId: "emre", reason: "spam" }).ok).toBe(true);
    expect(parseInput(ReportSchema, { messageId: 42, reason: "kufur" }).ok).toBe(true);
    expect(parseInput(ReportSchema, { reason: "spam" }).ok).toBe(false);
    expect(parseInput(ReportSchema, { targetId: "emre", reason: "sevmedim" }).ok).toBe(false);
  });

  it("katılırken saha bölgesi isteğe bağlı, koordinat 0–100 dışında olamaz", () => {
    expect(JoinSlotSchema.safeParse(undefined).success).toBe(true);
    expect(JoinSlotSchema.safeParse({ position: "OS", x: 50, y: 40 }).success).toBe(true);
    expect(JoinSlotSchema.safeParse({ position: "OS", x: 150, y: 40 }).success).toBe(false);
  });
});

describe("Tek biçimli hata yanıtı", () => {
  it("bozuk JSON 400 ve sabit mesajla döner", async () => {
    const r = await parseBody(post("{bozuk"), TeamSchema);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.response.status).toBe(400);
      expect(await r.response.json()).toEqual({ error: INVALID_JSON });
    }
  });

  it("JSON olsa bile nesne olmayan gövde (metin, dizi) 400 döner", async () => {
    for (const body of ['"metin"', "[1,2]", "42", "null"]) {
      const r = await parseBody(post(body), TeamSchema);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(await r.response.json()).toEqual({ error: NOT_AN_OBJECT });
    }
  });

  it("şemada özel mesajı olmayan hatalar da Türkçe döner", () => {
    const r = parseInput(JoinSlotSchema, { position: 5, x: 1, y: 1 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[0]).toMatch(/Geçersiz/);
  });

  it("doğrulama hatası: error'da ilk mesaj, fields'ta alan alan mesajlar", async () => {
    const r = await parseBody(post(JSON.stringify({ name: "A", sport: "futbol", memberIds: ["emre"] })), TeamSchema);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.response.status).toBe(400);
      expect(await r.response.json()).toEqual({
        error: "Takım adı 2–40 karakter olmalı.",
        fields: { name: ["Takım adı 2–40 karakter olmalı."] },
      });
    }
  });

  it("diğer hatalarda yalnızca error alanı vardır; başlık eklenebilir", async () => {
    const res = apiError(429, "Çok fazla deneme.", { headers: { "Retry-After": "900" } });
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("900");
    expect(await res.json()).toEqual({ error: "Çok fazla deneme." });
  });

  it("istemci yardımcısı alan mesajlarını, yoksa error'u, o da yoksa yedek mesajı gösterir", () => {
    expect(errorMessages({ error: "x", fields: { a: ["A"], b: ["B", "A"] } }, "yedek")).toEqual(["A", "B"]);
    expect(errorMessages({ error: "Maç dolu." }, "yedek")).toEqual(["Maç dolu."]);
    expect(errorMessages(null, "yedek")).toEqual(["yedek"]);
  });
});
