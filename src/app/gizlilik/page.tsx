import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { CONTACT_EMAIL } from "@/lib/legal";

export const metadata: Metadata = { title: "Gizlilik Politikası | Qadro" };

/**
 * /gizlilik: Google Play mağaza girişinde istenen gizlilik politikası.
 * Statik (SSG): metin build anında üretilir, giriş gerektirmez.
 * Metin veritabanı şemasına (prisma/schema.prisma) göre yazıldı; yeni bir veri toplanırsa burası da güncellenmeli.
 */
export default function PrivacyPage() {
  return (
    <LegalPage title="Gizlilik Politikası">
      <p>
        Qadro, çevrendeki halı saha, basketbol, voleybol ve tenis maçlarını bulup takım kurmanı sağlayan bir uygulamadır. Bu sayfa hangi
        verileri neden topladığımızı, nasıl sakladığımızı ve hesabını nasıl silebileceğini anlatır.
      </p>

      <section>
        <h2>Topladığımız veriler</h2>
        <ul>
          <li><strong>Hesap bilgileri:</strong> adın ve e-posta adresin. Şifren düz metin olarak değil, geri çözülemeyen bir özet (hash) olarak saklanır.</li>
          <li><strong>Uygulama içi etkinlik:</strong> açtığın veya katıldığın maçlar, sahada seçtiğin mevki, takımların, katılma istekleri, S.O.S çağrıları.</li>
          <li><strong>Mesajlar:</strong> maç kadrosunun takım sohbetine yazdığın mesajlar. Yalnızca o maçın kadrosu görebilir.</li>
          <li><strong>Değerlendirmeler:</strong> maç sonrası verdiğin ve aldığın &quot;Geldi / Gelmedi&quot;, &quot;geç kaldı&quot;, övgü ve MVP oyları. Seviye, puan ve sıralamalar bunlardan hesaplanır.</li>
          <li><strong>Bildirimler ve engellemeler:</strong> bir oyuncuyu ya da mesajını bildirdiğinde seçtiğin sebep ve açıklama; engellediğin oyuncuların listesi. Bildirimleri yalnızca ekip görür, bildirilen oyuncuya kimin bildirdiği söylenmez.</li>
          <li><strong>Kullanım koşulları onayı:</strong> Kullanım Koşulları&apos;nı kabul ettiğin tarih.</li>
          <li><strong>Kullanım kayıtları:</strong> uygulamayı geliştirmek için hangi işlemleri yaptığına dair kayıtlar (ör. maça katılma, mesaj gönderme).</li>
          <li><strong>Güvenlik kayıtları:</strong> hatalı giriş denemelerinde e-posta ve IP adresi; kaba kuvvetle şifre denemeyi engellemek için tutulur ve bir gün içinde silinir.</li>
        </ul>
        <p className="mt-2">
          Konumunu (GPS) toplamıyoruz. Haritada gördüğün yerler sahaların sabit adresleridir. Reklam göstermiyor, verilerini satmıyor ve
          reklam amacıyla kimseyle paylaşmıyoruz.
        </p>
      </section>

      <section>
        <h2>Çerezler</h2>
        <p>
          Giriş yaptığında tarayıcına yalnızca oturumunu açık tutan bir çerez yerleştirilir. Sunucuda bu çerezin kendisi değil, özeti saklanır.
          Takip ya da reklam çerezi kullanmıyoruz. Tema tercihin cihazında saklanır.
        </p>
      </section>

      <section>
        <h2>Verilerin saklandığı yer</h2>
        <p>
          Uygulama Vercel üzerinde çalışır; veriler Supabase&apos;in yönettiği bir PostgreSQL veritabanında saklanır. Bağlantılar HTTPS ile
          şifrelenir. Bu hizmet sağlayıcılar verileri yalnızca uygulamayı çalıştırmak için işler.
        </p>
      </section>

      <section>
        <h2>Kimler görebilir?</h2>
        <ul>
          <li>Adın, seviyen ve herkese açık profilin (<code>/oyuncu/…</code>) diğer oyuncular tarafından görülebilir.</li>
          <li>E-posta adresin hiçbir oyuncuya gösterilmez.</li>
          <li>Takım sohbeti mesajları yalnızca ilgili maçın kadrosuna açıktır.</li>
          <li>Kimi engellediğin ve kimi bildirdiğin diğer oyunculara gösterilmez.</li>
        </ul>
      </section>

      <section>
        <h2>Hesabını silmek</h2>
        <p>
          Hesabını uygulamadaki <strong>Profil → Ayarlar → Hesabı Sil</strong> bölümünden istediğin an silebilirsin. Ne silindiği ve ne kaldığı{" "}
          <Link href="/hesap-sil" className="text-primary underline">Hesabı Silme</Link> sayfasında ayrıntılı yazıyor.
        </p>
      </section>

      <section>
        <h2>Çocuklar</h2>
        <p>Qadro 13 yaşından küçük çocuklara yönelik değildir ve bilerek onlardan veri toplamaz.</p>
      </section>

      <section>
        <h2>İletişim</h2>
        <p>
          Verilerinle ilgili soruların ve talepler için <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary underline">{CONTACT_EMAIL}</a>{" "}
          adresine yazabilirsin. Bu politika değişirse güncel hâli bu sayfada yayımlanır.
        </p>
      </section>
    </LegalPage>
  );
}
