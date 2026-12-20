/**
 * API yanıt yardımcıları: bütün hata yanıtları tek biçimde döner.
 *
 *   { "error": "İnsanın okuyacağı tek cümle", "fields"?: { "alan": ["mesaj", ...] } }
 *
 * - `error` her hata yanıtında vardır; istemci bileşenleri yalnızca bunu göstererek çalışabilir.
 * - `fields` yalnızca doğrulama hatalarında (400) gelir; formlar hatayı ilgili alanın altında gösterebilir.
 * Beklenmeyen hatalarda ayrıntı (stack, SQL) istemciye gönderilmez, sunucu günlüğüne yazılır.
 */
import { NextResponse } from "next/server";
import type * as z from "zod";
import { parseInput, type ParseResult } from "./schemas";

export type ApiError = { error: string; fields?: Partial<Record<string, string[]>> };

export function apiError(status: number, message: string, extra: { fields?: ApiError["fields"]; headers?: HeadersInit } = {}) {
  const body: ApiError = extra.fields ? { error: message, fields: extra.fields } : { error: message };
  return NextResponse.json(body, { status, headers: extra.headers });
}

/** Zod doğrulaması başarısız: 400, ilk mesaj `error`'da, tümü alan alan `fields`'ta */
export function validationError(result: Extract<ParseResult<unknown>, { ok: false }>) {
  return apiError(400, result.errors[0] ?? "Geçersiz girdi.", { fields: result.fields });
}

export const INVALID_JSON = "İstek gövdesi geçerli JSON olmalı.";
export const NOT_AN_OBJECT = "İstek gövdesi bir JSON nesnesi olmalı ({ ... }).";

/** İstek gövdesini okur. Bozuk ya da boş JSON'da hata fırlatmak yerine undefined döner. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

/**
 * Gövdeyi okur ve şemayla doğrular. Hata varsa doğrudan döndürülecek yanıtı verir:
 *   const parsed = await parseBody(request, TeamSchema);
 *   if (!parsed.ok) return parsed.response;
 */
export async function parseBody<S extends z.ZodType>(
  request: Request,
  schema: S,
): Promise<{ ok: true; value: z.output<S> } | { ok: false; response: NextResponse }> {
  const json = await readJson(request);
  if (json === undefined) return { ok: false, response: apiError(400, INVALID_JSON) };
  // "metin", 42 ya da [ ] geçerli JSON'dur ama bir form gövdesi değildir
  if (typeof json !== "object" || json === null || Array.isArray(json)) return { ok: false, response: apiError(400, NOT_AN_OBJECT) };
  const result = parseInput(schema, json);
  if (!result.ok) return { ok: false, response: validationError(result) };
  return { ok: true, value: result.value };
}
