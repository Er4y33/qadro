import Link from "next/link";
import { LEGAL_UPDATED_AT } from "@/lib/legal";

/**
 * Gizlilik politikası, hesap silme ve kullanım koşulları sayfalarının ortak çerçevesi (sunucu bileşeni).
 * Uygulama menüsü yok: bu sayfalar Play Store'dan ve tarayıcıdan, giriş yapmadan açılır.
 */
export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
      <Link href="/hosgeldin" className="flex items-center gap-2 text-xl font-black tracking-tight">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm text-on-primary">Q</span>
        QADRO
      </Link>
      <h1 className="mt-8 text-3xl font-bold">{title}</h1>
      <p className="mt-2 text-xs text-muted">Son güncelleme: {LEGAL_UPDATED_AT}</p>
      <div className="mt-8 space-y-8 text-sm leading-relaxed [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_ul]:ml-5 [&_ul]:list-disc [&_ul]:space-y-1">
        {children}
      </div>
      <footer className="mt-12 flex gap-4 border-t border-line pt-6 text-xs text-muted">
        <Link href="/gizlilik" className="hover:text-fg">Gizlilik Politikası</Link>
        <Link href="/hesap-sil" className="hover:text-fg">Hesabı Silme</Link>
        <Link href="/kosullar" className="hover:text-fg">Kullanım Koşulları</Link>
      </footer>
    </main>
  );
}
