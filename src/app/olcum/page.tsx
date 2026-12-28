import type { Metadata } from "next";
import { GamificationMetricsSection } from "@/components/GamificationMetrics";
import { ScreenHeader } from "@/components/ui";
import { getGamificationMetrics } from "@/lib/dashboard";
import { requireViewer } from "@/lib/session";

export const metadata: Metadata = { title: "Oyunlaştırma Ölçütleri | Qadro" };

/**
 * Demo turunun son ekranı (SSR). Tur oyuncu hesabıyla (Atahan) yapıldığı için yönetici paneli (/panel) ona 404 verir.
 * Burada yalnızca toplam ölçütler gösterilir; oyuncuların tek tek hareketleri yönetici panelinde kalır.
 */
export const dynamic = "force-dynamic";

export default async function MetricsPage() {
  await requireViewer();
  const metrics = await getGamificationMetrics();

  return (
    <main className="flex-1 pb-12 lg:mx-auto lg:w-full lg:max-w-5xl lg:px-6">
      <ScreenHeader title="Ölçüm" backHref="/profil" />
      <div className="space-y-5 px-5">
        <p className="text-sm text-muted">
          Bütün oyuncuların toplamı, her açılışta veritabanından hesaplanır. Kişi bazındaki ayrıntılar yalnızca yönetici panelindedir.
        </p>
        <GamificationMetricsSection metrics={metrics} />
      </div>
    </main>
  );
}
