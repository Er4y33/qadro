import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { CONTACT_EMAIL } from "@/lib/legal";

export const metadata: Metadata = { title: "Hesabı Silme | Qadro" };

/**
 * /hesap-sil: Google Play'in istediği "hesap silme web bağlantısı".
 * Uygulamayı yüklemeden de erişilebilmeli; bu yüzden statik (SSG) ve giriş gerektirmiyor.
 * Silme işleminin kendisi /ayarlar'da (DELETE /api/auth/me → src/lib/auth.ts deleteAccount). Buradaki liste o fonksiyonla aynı olmalı.
 */
export default function DeleteAccountPage() {
  return (
    <LegalPage title="Qadro Hesabını Silme">
      <p>Qadro hesabını ve hesabına bağlı kişisel verilerini istediğin an silebilirsin.</p>

      <section>
        <h2>Uygulamadan silmek</h2>
        <ol className="ml-5 list-decimal space-y-1">
          <li>
            Qadro&apos;ya <Link href="/giris" className="text-primary underline">giriş yap</Link>.
          </li>
          <li><strong>Profil</strong> sekmesini aç ve sol üstteki dişli simgesiyle <strong>Ayarlar</strong>&apos;a gir.</li>
          <li>En alttaki <strong>Hesabı Sil</strong> bölümünde şifreni yaz ve onayla.</li>
        </ol>
        <p className="mt-2">Silme işlemi hemen gerçekleşir ve geri alınamaz.</p>
      </section>

      <section>
        <h2>Giriş yapamıyorsan</h2>
        <p>
          Şifreni unuttuysan ya da uygulamaya erişemiyorsan, hesabına kayıtlı e-posta adresinden{" "}
          <a href={`mailto:${CONTACT_EMAIL}?subject=Hesap%20silme%20talebi`} className="text-primary underline">{CONTACT_EMAIL}</a> adresine
          &quot;Hesap silme talebi&quot; konulu bir e-posta gönder. Talebin en geç 30 gün içinde işleme alınır.
        </p>
      </section>

      <section>
        <h2>Silinen veriler</h2>
        <ul>
          <li>E-posta adresin ve şifren</li>
          <li>Adın (yerine &quot;Silinmiş Oyuncu&quot; yazılır) ve profil görünümün</li>
          <li>Tüm açık oturumların</li>
          <li>Organizatörü olduğun ileri tarihli maçlar ve katıldığın ileri tarihli maçlardaki yerin</li>
          <li>Engellediğin oyuncuların listesi ve seni engelleyen oyuncuların kayıtları</li>
        </ul>
      </section>

      <section>
        <h2>Anonim olarak kalan veriler</h2>
        <p>
          Oynanmış maçlardaki kaydın, bu maçlardaki değerlendirmeler ve takım sohbetlerine yazdığın mesajlar silinmez; ancak artık seninle
          ilişkilendirilemeyecek şekilde &quot;Silinmiş Oyuncu&quot; adıyla görünür. Bunun sebebi, takım arkadaşlarının maç geçmişinin,
          puanlarının ve sohbetlerinin bozulmamasıdır. Uygulama kullanım kayıtları ile yaptığın ve hakkında yapılan bildirimler de (güvenlik
          incelemesi için) bu anonim hesaba bağlı kalır.
        </p>
      </section>

      <p className="text-xs text-muted">
        Ayrıntılar için <Link href="/gizlilik" className="underline">Gizlilik Politikası</Link>&apos;na bakabilirsin.
      </p>
    </LegalPage>
  );
}
