/**
 * Kullanıcı içeriği güvenliği (Google Play UGC politikası): Kullanım Koşulları onayı, bildirme, engelleme.
 * Örnek veri: "elbistan-basket" kadrosu Ahmet (organizatör), Furkan, Barış, Enes.
 */
import { describe, expect, it } from "vitest";
import { deleteAccount, registerPlayer, type Viewer } from "@/lib/auth";
import { getMessages, listChats, sendMessage, TERMS_REQUIRED_ERROR } from "@/lib/chat";
import { getDb } from "@/lib/db";
import { acceptTerms, AUTO_HIDE_REPORTERS, blockedByOrganizer, blockPlayer, hasAcceptedTerms, isBlocked, reportPlayer, unblockPlayer } from "@/lib/safety";

const MATCH = "elbistan-basket";

const send = async (player: string, body: string) => {
  const r = await sendMessage(MATCH, player, body);
  if (!r.ok) throw new Error(r.error);
  return r.message.id;
};

describe("Kullanım Koşulları", () => {
  it("kayıt olan oyuncu koşulları kabul etmiş sayılır", async () => {
    const id = (await registerPlayer("Yeni Oyuncu", "yeni@qadro.app", "sifre12345"))!;
    expect(await hasAcceptedTerms(id)).toBe(true);
  });

  it("koşulları kabul etmemiş eski hesap sohbete yazamaz (403); kabul edince yazabilir", async () => {
    const db = await getDb();
    await db.query("INSERT INTO players (id, name, initials, email, password_hash) VALUES ('eski', 'Eski Hesap', 'EH', 'eski@qadro.app', 'x')");
    await db.query("INSERT INTO match_participants (match_id, player_id) VALUES ($1, 'eski')", [MATCH]);
    expect(await sendMessage(MATCH, "eski", "selam")).toEqual({ ok: false, status: 403, error: TERMS_REQUIRED_ERROR });
    await acceptTerms("eski");
    expect(await sendMessage(MATCH, "eski", "selam")).toMatchObject({ ok: true });
  });
});

describe("Bildirme", () => {
  it("kadrodaki oyuncu bir mesajı bildirebilir, aynı mesajı ikinci kez bildiremez (409)", async () => {
    const id = await send("enes", "spam mesaj");
    expect(await reportPlayer("furkan", { messageId: id, reason: "spam" })).toEqual({ ok: true });
    expect(await reportPlayer("furkan", { messageId: id, reason: "kufur" })).toMatchObject({ ok: false, status: 409 });
  });

  it("sohbeti göremeyen oyuncu mesaj bildiremez (403); geçersiz sebep, kendini bildirme ve olmayan oyuncu reddedilir", async () => {
    const id = await send("enes", "başka mesaj");
    expect(await reportPlayer("oguz", { messageId: id, reason: "spam" })).toMatchObject({ ok: false, status: 403 });
    expect(await reportPlayer("furkan", { messageId: id, reason: "kotu" })).toMatchObject({ ok: false, status: 400 });
    expect(await reportPlayer("enes", { messageId: id, reason: "spam" })).toMatchObject({ ok: false, status: 400 });
    expect(await reportPlayer("furkan", { targetId: "olmayan", reason: "taciz" })).toMatchObject({ ok: false, status: 404 });
    expect(await reportPlayer("furkan", { targetId: "enes", reason: "diger", note: "x".repeat(301) })).toMatchObject({ ok: false, status: 400 });
  });

  it(`${AUTO_HIDE_REPORTERS} farklı kişiden bildirim alan oyuncunun mesajları herkes için gizlenir, kendisi görür`, async () => {
    const id = await send("enes", "kötü söz");
    // Furkan önceki testte bildirdi; aynı kişinin ikinci bildirimi sayıyı artırmaz
    expect(await reportPlayer("furkan", { targetId: "enes", reason: "kufur" })).toEqual({ ok: true });
    let seen = await getMessages(MATCH, "ahmet", id - 1);
    expect(seen.ok && seen.messages[0].hidden).toBeNull();

    await reportPlayer("ahmet", { messageId: id, reason: "kufur" });
    await reportPlayer("baris", { targetId: "enes", reason: "taciz" });
    seen = await getMessages(MATCH, "ahmet", id - 1);
    expect(seen.ok && seen.messages[0]).toMatchObject({ hidden: "reported", body: "" });

    const own = await getMessages(MATCH, "enes", id - 1);
    expect(own.ok && own.messages[0]).toMatchObject({ hidden: null, body: "kötü söz" });
    expect((await listChats("ahmet")).find((c) => c.matchId === MATCH)?.lastMessage).toBe("Gizlenen mesaj");
  });
});

describe("Engelleme", () => {
  it("engellenen oyuncunun mesajları yalnızca engelleyene gizlenir; engel kaldırılınca görünür", async () => {
    expect(await blockPlayer("furkan", "baris")).toEqual({ ok: true });
    expect(await blockPlayer("furkan", "baris")).toEqual({ ok: true }); // tekrar engellemek zararsız
    const id = await send("baris", "selam takım");

    const furkan = await getMessages(MATCH, "furkan", id - 1);
    expect(furkan.ok && furkan.messages[0]).toMatchObject({ hidden: "blocked", body: "" });
    const ahmet = await getMessages(MATCH, "ahmet", id - 1);
    expect(ahmet.ok && ahmet.messages[0]).toMatchObject({ hidden: null, body: "selam takım" });

    await unblockPlayer("furkan", "baris");
    const again = await getMessages(MATCH, "furkan", id - 1);
    expect(again.ok && again.messages[0].hidden).toBeNull();
  });

  it("kendini ya da olmayan oyuncuyu engelleyemezsin", async () => {
    expect(await blockPlayer("furkan", "furkan")).toMatchObject({ ok: false, status: 400 });
    expect(await blockPlayer("furkan", "olmayan")).toMatchObject({ ok: false, status: 404 });
  });

  it("organizatörün engellediği oyuncu o maça katılamaz", async () => {
    expect(await blockedByOrganizer(MATCH, "kerem")).toBe(false);
    await blockPlayer("ahmet", "kerem");
    expect(await blockedByOrganizer(MATCH, "kerem")).toBe(true);
    // Engel tek yönlü: Kerem'in kurduğu maçlar Ahmet'e kapanmaz
    expect(await isBlocked("kerem", "ahmet")).toBe(false);
    await unblockPlayer("ahmet", "kerem");
    expect(await blockedByOrganizer(MATCH, "kerem")).toBe(false);
  });

  it("hesap silinince engelleme kayıtları iki yönde de silinir", async () => {
    const id = (await registerPlayer("Gidecek Kişi", "gidecek@qadro.app", "sifre12345"))!;
    await blockPlayer(id, "emre");
    await blockPlayer("can", id);
    const db = await getDb();
    const [me] = await db.query<Viewer>("SELECT id, name, initials, color, level, rating, email FROM players WHERE id = $1", [id]);
    expect(await deleteAccount(me, "sifre12345")).toEqual({ ok: true });
    expect(await isBlocked(id, "emre")).toBe(false);
    expect(await isBlocked("can", id)).toBe(false);
  });
});
