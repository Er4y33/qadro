/**
 * Demo hesaplarının kimlikleri (sunucuya özel değil: örnek veri betiği de kullanır).
 * Bu hesapların adı, şifresi ve varlığı herkes için ortak olduğundan ad değiştirme, şifre değiştirme
 * ve hesap silme kapalıdır (src/lib/auth.ts → isDemo).
 */
export const DEMO_PLAYER_ID = "atahan";
export const DEMO_ADMIN_ID = "demo-yonetici";
export const DEMO_IDS: ReadonlySet<string> = new Set([DEMO_PLAYER_ID, DEMO_ADMIN_ID]);
