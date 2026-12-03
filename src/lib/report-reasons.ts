/**
 * Bildirim sebepleri. Hem sunucuda (src/lib/safety.ts doğrulaması) hem istemcide (ReportDialog) kullanıldığı için
 * "server-only" olmayan ayrı bir dosyada durur. Veritabanındaki CHECK kısıtı (schema.ts → reports.reason) ile aynı olmalı.
 */
export const REPORT_REASONS = [
  { id: "kufur", label: "Küfür veya hakaret" },
  { id: "taciz", label: "Taciz veya tehdit" },
  { id: "spam", label: "Spam veya reklam" },
  { id: "sahte-mac", label: "Sahte maç veya dolandırıcılık" },
  { id: "diger", label: "Diğer" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["id"];
