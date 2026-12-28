import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, ChevronRight, Flag, History } from "lucide-react";
import { ScreenHeader, SectionTitle } from "@/components/ui";
import { BadgeAdmin } from "@/components/BadgeAdmin";
import { listBadges } from "@/lib/badge-admin";
import { countReports } from "@/lib/report-admin";
import { BADGE_ICONS, BADGE_STATS, HEXAD_TYPES } from "@/lib/schemas";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Yönetim | Qadro" };

/**
 * Yönetici paneli (SSR). Yalnızca ADMIN rolü: giriş yoksa girişe yönlendirilir, oyuncuya 404 gösterilir (requireAdmin).
 * Rozet tanımları veritabanından okunur; ekleme, hedef değiştirme, pasifleştirme ve silme Server Action'larla yapılır.
 */
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const viewer = await requireAdmin();
  const [badges, reports] = await Promise.all([listBadges(), countReports()]);
  const links = [
    { href: "/panel", label: "Kullanıcı Davranışı Paneli", icon: BarChart3 },
    { href: "/yonetim/puanlar", label: "Puan Geçmişi ve XP Düzeltme", icon: History },
    { href: "/yonetim/sikayetler", label: `Şikâyetler (${reports})`, icon: Flag },
  ];

  return (
    <main className="flex-1 pb-12 lg:mx-auto lg:w-full lg:max-w-3xl lg:px-6">
      <ScreenHeader title="Yönetim" backHref="/profil" />
      <div className="space-y-6 px-5">
        <p className="text-sm text-muted">
          Yönetici olarak giriş yaptın: <span className="font-semibold text-fg">{viewer.name}</span>. Bu sayfa ve buradaki
          her işlem sunucuda yönetici rolü ister.
        </p>

        <nav className="space-y-2" aria-label="Yönetim sayfaları">
          {links.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
              <Icon size={20} className="text-primary" />
              <span className="flex-1 text-sm font-semibold">{label}</span>
              <ChevronRight size={16} className="text-muted" />
            </Link>
          ))}
        </nav>

        <section className="space-y-3">
          <SectionTitle>Rozetler ({badges.length})</SectionTitle>
          <BadgeAdmin
            badges={badges}
            options={{ icons: [...BADGE_ICONS], stats: [...BADGE_STATS], hexads: [...HEXAD_TYPES] }}
          />
        </section>
      </div>
    </main>
  );
}
