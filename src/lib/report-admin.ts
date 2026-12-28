import "server-only";
import { getDb } from "./db";
import { REPORT_REASONS } from "./report-reasons";
import { AUTO_HIDE_REPORTERS } from "./safety";

/**
 * Yönetici paneli: oyuncuların gönderdiği şikâyetler (reports tablosu), en yenisi üstte, en fazla 50.
 * Yetki kontrolü çağıran sayfada yapılır (requireAdmin). Sohbetin tamamı değil, yalnızca şikâyet edilen mesaj okunur.
 */
export interface ReportRow {
  id: string;
  at: string;
  reason: string;
  note: string;
  reporter: { id: string; name: string };
  target: { id: string; name: string };
  /** Şikâyet edilen mesaj ve maçı; oyuncunun kendisi şikâyet edildiyse null */
  message: { body: string; match: string } | null;
  /** Bu oyuncuyu şikâyet eden farklı kişi sayısı */
  reporters: number;
  /** Sınıra ulaşıldı: oyuncunun mesajları herkese otomatik gizleniyor (src/lib/chat.ts) */
  hidden: boolean;
}

export async function listReports(): Promise<ReportRow[]> {
  const db = await getDb();
  const rows = await db.query<{
    id: string; at: Date; reason: string; note: string; reporter_id: string; reporter: string; target_id: string; target: string;
    body: string | null; match: string | null; reporters: number;
  }>(
    `SELECT r.id::text AS id, r.created_at AS at, r.reason, r.note, r.reporter_id, a.name AS reporter, r.target_id, t.name AS target,
            msg.body, m.title AS match,
            (SELECT count(DISTINCT x.reporter_id)::int FROM reports x WHERE x.target_id = r.target_id) AS reporters
     FROM reports r
     JOIN players a ON a.id = r.reporter_id
     JOIN players t ON t.id = r.target_id
     LEFT JOIN messages msg ON msg.id = r.message_id
     LEFT JOIN matches m ON m.id = msg.match_id
     ORDER BY r.created_at DESC, r.id DESC LIMIT 50`,
  );
  return rows.map((r) => ({
    id: r.id,
    at: new Date(r.at).toISOString(),
    reason: REPORT_REASONS.find((x) => x.id === r.reason)?.label ?? r.reason,
    note: r.note,
    reporter: { id: r.reporter_id, name: r.reporter },
    target: { id: r.target_id, name: r.target },
    message: r.body === null ? null : { body: r.body, match: r.match ?? "" },
    reporters: r.reporters,
    hidden: r.reporters >= AUTO_HIDE_REPORTERS,
  }));
}

export async function countReports(): Promise<number> {
  const db = await getDb();
  const [row] = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM reports");
  return row.n;
}
