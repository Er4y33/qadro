import type { Metadata } from "next";
import Link from "next/link";
import { ScreenHeader } from "@/components/ui";
import { listReports } from "@/lib/report-admin";
import { AUTO_HIDE_REPORTERS } from "@/lib/safety";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Şikâyetler | Qadro" };

/** Oyuncu şikâyetleri (SSR, yalnızca yönetici; oyuncuya 404) */
export const dynamic = "force-dynamic";

const dateFmt = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function ReportsPage() {
  await requireAdmin();
  const reports = await listReports();

  return (
    <main className="flex-1 pb-12 lg:mx-auto lg:w-full lg:max-w-3xl lg:px-6">
      <ScreenHeader title="Şikâyetler" backHref="/yonetim" />
      <div className="space-y-4 px-5">
        <p className="text-sm text-muted">
          Oyuncuların gönderdiği son 50 şikâyet. {AUTO_HIDE_REPORTERS} farklı kişinin şikâyet ettiği oyuncunun mesajları herkese otomatik gizlenir.
        </p>
        {reports.length === 0 && (
          <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">Henüz şikâyet yok.</p>
        )}
        <ul className="space-y-3">
          {reports.map((r) => (
            <li key={r.id} className="rounded-2xl border border-line bg-surface p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-md bg-danger/15 px-2 py-0.5 text-[11px] font-semibold text-danger">{r.reason}</span>
                <time dateTime={r.at} className="text-xs text-muted">
                  {dateFmt.format(new Date(r.at))}
                </time>
              </div>
              <p className="mt-2">
                <span className="text-muted">Şikâyet edilen: </span>
                <Link href={`/oyuncu/${r.target.id}`} className="font-semibold hover:underline">
                  {r.target.name}
                </Link>
                <span className="text-xs text-muted">
                  {" "}
                  · {r.reporters} farklı kişi{r.hidden && " · mesajları gizli"}
                </span>
              </p>
              {r.message && (
                <blockquote className="mt-2 rounded-lg bg-surface-2 px-3 py-2 break-words">
                  {r.message.body}
                  <span className="mt-1 block text-xs text-muted">{r.message.match} sohbeti</span>
                </blockquote>
              )}
              {r.note && <p className="mt-2 break-words">Açıklama: {r.note}</p>}
              <p className="mt-2 text-xs text-muted">Bildiren: {r.reporter.name}</p>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
