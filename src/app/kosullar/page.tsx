import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { CONTACT_EMAIL } from "@/lib/legal";
import { AUTO_HIDE_REPORTERS, REPORT_REASONS } from "@/lib/safety";

export const metadata: Metadata = { title: "Kullanım Koşulları | Qadro" };

/**
 * /kosullar: Kullanım Koşulları. Google Play'in kullanıcı içeriği (UGC) politikası, sohbet gibi kullanıcı içeriği olan
 * uygulamalarda gizlilik politikasından AYRI bir koşullar metni ve kayıtta bunun kabul edilmesini ister.
 * Statik (SSG), giriş gerektirmez. Bildirme ve engelleme kuralları src/lib/safety.ts ile aynı olmalı.
 */
export default function TermsPage() {
  return (
    <LegalPage title="Kullanım Koşulları">
      <p>
        Qadro&apos;ya kayıt olarak bu koşulları kabul etmiş olursun. Amaç, maçların ve takım sohbetlerinin herkes için güvenli ve keyifli
        kalması.
      </p>

      <section>
        <h2>Yasak olan davranışlar</h2>
        <ul>
          <li>Küfür, hakaret, aşağılama ya da nefret söylemi</li>
          <li>Taciz, tehdit, ısrarla rahatsız etme</li>
          <li>Müstehcen, şiddet içeren ya da yasa dışı içerik paylaşmak</li>
          <li>Spam, reklam ya da dolandırıcılık amaçlı mesajlar</li>
          <li>Sahte maç açmak, başkası adına hesap açmak ya da oylarla oynamak</li>
          <li>Başkalarının kişisel bilgilerini izinsiz paylaşmak</li>
        </ul>
      </section>

      <section>
        <h2>Bildirme</h2>
        <p>
          Kurallara uymayan bir mesajı sohbette mesajın yanındaki <strong>Bildir</strong> düğmesiyle, bir oyuncuyu da profilindeki{" "}
          <strong>Bildir</strong> düğmesiyle bize iletebilirsin. Sebepler: {REPORT_REASONS.map((r) => r.label.toLocaleLowerCase("tr-TR")).join(", ")}.
          Bildirimleri ekibimiz inceler. Bir oyuncu {AUTO_HIDE_REPORTERS} farklı kişiden bildirim alırsa, inceleme bitene kadar mesajları
          otomatik olarak gizlenir.
        </p>
      </section>

      <section>
        <h2>Engelleme</h2>
        <p>
          Bir oyuncuyu profilindeki <strong>Engelle</strong> düğmesiyle engelleyebilirsin. Engellediğin oyuncunun mesajlarını sohbetlerde
          görmezsin ve senin kurduğun maçlara katılamaz. Engeli aynı yerden istediğin an kaldırabilirsin. Engellenen oyuncuya bildirim gitmez.
        </p>
      </section>

      <section>
        <h2>Kurallara uyulmazsa</h2>
        <p>
          Kuralları ihlal eden içerikleri silebilir, ihlalin ağırlığına göre hesabı geçici ya da kalıcı olarak kapatabiliriz. Yasa dışı
          içerikleri yetkili makamlara bildirebiliriz.
        </p>
      </section>

      <section>
        <h2>Maçlar ve sorumluluk</h2>
        <p>
          Qadro, oyuncuların maç bulmasına ve takım kurmasına aracılık eder. Sahaların kendisini işletmez; saha ücreti ve ödemeler oyuncular
          arasında yapılır. Maçlara katılırken kendi sağlığından ve güvenliğinden sen sorumlusun.
        </p>
      </section>

      <section>
        <h2>Verilerin</h2>
        <p>
          Hangi verileri topladığımızı <Link href="/gizlilik" className="text-primary underline">Gizlilik Politikası</Link>&apos;nda,
          hesabını nasıl sileceğini <Link href="/hesap-sil" className="text-primary underline">Hesabı Silme</Link> sayfasında bulabilirsin.
        </p>
      </section>

      <section>
        <h2>İletişim</h2>
        <p>
          Bu koşullarla ilgili soruların için <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary underline">{CONTACT_EMAIL}</a>{" "}
          adresine yazabilirsin. Koşullar değişirse güncel hâli bu sayfada yayımlanır.
        </p>
      </section>
    </LegalPage>
  );
}
