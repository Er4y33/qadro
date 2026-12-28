import { Crown, Flame, Handshake, LifeBuoy, UserX, type LucideIcon } from "lucide-react";
import type { GamificationMetrics } from "@/lib/dashboard";
import { SectionTitle } from "./ui";

/**
 * Oyunlaştırmanın işe yarayıp yaramadığı: D6'nın 1. adımında tanımlanan ölçütler.
 * Hem yönetici panelinde (/panel) hem demo turunun son ekranında (/olcum) kullanılır; yalnızca toplamlar, kişi bilgisi yoktur.
 */
export function GamificationMetricsSection({ metrics }: { metrics: GamificationMetrics }) {
  return (
    <section aria-label="Oyunlaştırma ölçütleri">
      <SectionTitle>Oyunlaştırma Ölçütleri</SectionTitle>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 lg:gap-4">
        <Kpi
          icon={UserX}
          value={metrics.noShowRate === null ? "–" : `%${metrics.noShowRate}`}
          label={`Gelmeme oranı (${metrics.decidedAttendances} kesin, ${metrics.pendingAttendances} oy bekliyor)`}
        />
        <Kpi
          icon={LifeBuoy}
          value={metrics.sos.avgResponseMinutes === null ? "–" : `${metrics.sos.avgResponseMinutes.toLocaleString("tr-TR")} dk`}
          label={`S.O.S yanıt süresi (${metrics.sos.answered} / ${metrics.sos.total} çağrı yanıtlandı)`}
        />
        <Kpi
          icon={Handshake}
          value={metrics.reviewParticipation === null ? "–" : `%${metrics.reviewParticipation}`}
          label="Maç sonu değerlendirme katılımı"
        />
        <Kpi icon={Crown} value={metrics.mvpVotes} label="MVP oyu" />
        <Kpi icon={Flame} value={metrics.activeStreaks} label="2+ haftalık serisi süren oyuncu" />
      </div>
      <p className="mt-2 text-xs text-muted">
        Hedef: gelmeme oranını düşürmek ve S.O.S yanıt süresini kısaltmak. Gelmeme kararı en az 3 oy ve çoğunlukla verilir.
      </p>
    </section>
  );
}

export function Kpi({ icon: Icon, value, label }: { icon: LucideIcon; value: React.ReactNode; label: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <Icon size={18} className="text-muted" />
      <p className="mt-2 text-3xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}
