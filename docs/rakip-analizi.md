# Qadro — Rakip Analizi ve Çıkış Planı

5 Aralık 2026 · Melih Atahan Akgün

Qadro'nun asıl rakibi başka bir uygulama değil, mevcut WhatsApp maç grupları. Türkiye'deki rakipler çoğunlukla ilan panosu gibi çalışıyor ve iletişimi WhatsApp'a bırakıyor. Qadro'nun en güçlü farkı, maça gerçekten gelindiğini takım arkadaşlarının oyuyla doğrulaması ve bunun üstüne kurduğu güvenilirlik puanı.

En büyük risk ise boş ekran: kullanıcı ilk açılışta yakında katılabileceği bir maç görmezse geri gelmez. Bu yüzden tutma oranını özelliklerden çok bir bölgedeki oyuncu yoğunluğu belirleyecek. Önerilen çıkış: tek şehir, tek kampüs, tek branşla, önce organizatörleri kazanarak ve asıl tanıtımı bahar döneminin başına (Şubat 2027) bırakarak.

## Rakipler

Bulduğumuz Türk rakiplerin hepsi yalnızca futbol / halı saha odaklı; hiçbiri katılım doğrulaması ya da güvenilirlik puanı sunmuyor. Yurt dışındaki uygulamalar karşılaştırma ölçüsü olarak alındı.

| Uygulama | Pazar | Ne yapıyor | Qadro'dan farkı |
| --- | --- | --- | --- |
| [Altıpas](https://play.google.com/store/apps/details?id=com.altipas.app&hl=en_US) | Türkiye | Tek maçlık eksik oyuncu ilanı, ilçe ve mevki seçimi, çevredeki oyunculara bildirim, rakip bulma | En yakın rakip; eksik oyuncuya bildirim fikri S.O.S'a benziyor |
| [Rakibimsin](https://rakibimsin.com/) | Türkiye | Eksik oyuncu ve rakip takım ilanı, 81 il, ücretsiz | İlan panosu; doğrulama ve oyunlaştırma yok |
| [TakımBul](https://takimbul.com.tr/) | Türkiye | Eksik oyuncu ve rakip bulma, maç organizasyonu | İlan panosu |
| [Sahadayım](https://www.sahadayimapp.com/) | Türkiye | Ücretsiz ilan; iletişim WhatsApp, Instagram ya da site içi mesajla | İletişimi uygulama dışına bırakıyor |
| [Halısahavar](https://apps.apple.com/tr/app/hal%C4%B1sahavar/id1583998724?l=tr) | Türkiye | Yakındaki oyuncular için ilan, eksik mevkiye oyuncu arama | İlan panosu |
| [Sahasenin](https://sahasenin.com/) | Türkiye | Saha rezervasyonu + oyuncu ve rakip bulma | Para akışı ve saha ilişkisi var, Qadro'da yok |
| [Bizim Saha](https://www.bizimsaha.net/sikca-sorulan-sorular) | Türkiye | Rezervasyon + sosyal özellikler (üyelik şart) | Saha ilişkisi var |
| SahaGO, Akıllı Saha | Türkiye | QR kodla puan, lig tablosu, bireysel istatistik | Oyunlaştırma deniyorlar ama sahaya bağlı |
| [Plei](https://apps.apple.com/us/app/id1225575821) | ABD | Organize futbol maçları, beceri seviyesi, saha bilgisi | Organize ve çoğunlukla ücretli maç |
| Footy Addicts | Birleşik Krallık | Maç kurma ya da katılma, katılanları görme | Organize maç modeli |
| [Playtomic](https://apps.apple.com/us/app/-/id1242321076) | Avrupa | Raket sporları: rezervasyon, seviye eşleştirme, sosyal özellikler; 1–2 milyon oyuncu | Bazı kullanıcılar sosyal katmanı fazla buluyor ([yorum](https://sourceforge.net/app/playtomic/iphone/)) |
| [Spond](https://apps.apple.com/gb/app/spond/id755596884) | Avrupa | Takım yönetimi, katılım takibi, cevap vermeyenlere otomatik hatırlatma | Eşleştirme değil, mevcut takımı yönetiyor |
| [OpenSports](https://opensports.ca/blog/how-do-i-minimize-the-amount-of-no-shows-at-my-events) | Kuzey Amerika | Organizatör aracı: RSVP, ön ödeme | Ön ödemenin no-show'u ciddi biçimde düşürdüğünü söylüyor (firma iddiası) |
| CT Pickup, [Xsyte](https://xsyte.zendesk.com/hc/en-us/articles/15297801024143-Pickup-Player-Pools-Stats-Risk-Score-Invite-Controls) | ABD | Katılıma dayalı güvenilirlik / risk puanı | Fikir dünyada var, Türkiye'de bulunamadı |

## Güçlü yönler

Qadro'nun farkı, organizatörün en büyük sorusu olan "bu kişi gerçekten gelecek mi?" sorusunu cevaplaması.

1. **Katılım doğrulaması.** Maç XP'si için en az 3 takım arkadaşının "Geldi" oyu gerekiyor. Rakiplerde puan ya hiç yok ya da kolayca şişirilebiliyor. Bu tasarım, iş hedefi olan no-show oranını doğrudan ölçüyor.
2. **İtibar olarak güvenilirlik puanı.** Bir oyuncunun söz verdiği maçlara gelme oranı organizatöre görünüyor. Bulduğumuz Türk ilan panolarının hiçbirinde bu yok.
3. **S.O.S ile son dakika doldurma.** Halı sahada asıl sorun, maçtan 2–3 saat önce birinin düşmesi. Rakipler arasında bu anı net çözen yalnızca Altıpas'ın bildirim özelliği var.
4. **Dört branş.** Yerli rakipler yalnızca futbol. Tenis ve voleybol yerelde boş alan.
5. **Tek akış.** Mevkiye göre katılım, takım sohbeti ve maç sonrası değerlendirme aynı yerde. WhatsApp'ta bunlar üç ayrı iş.
6. **Kuramsal temelli, sade oyunlaştırma.** Rozetler XP vermiyor, puan harcanabilir bir para birimi değil. Playtomic'te görülen "çok fazla şey var" şikâyetine karşı doğru bir sadelik.

## Zayıf yönler ve riskler

En büyük risk teknik değil: bir bölgede yeterli oyuncu yoksa uygulama boş görünür ve kullanıcı geri gelmez.

1. **Boş ekran (yoğunluk) sorunu.** Eşleştirme uygulamaları yoğunluk olmadan çalışmaz. Dört branşı aynı anda açmak bu yoğunluğu dörde böler.
2. **WhatsApp alışkanlığı.** Mevcut grupların taşınması için somut bir sebep gerekir; "daha iyi uygulama" tek başına sebep değildir.
3. **Para akışı ve saha ilişkisi yok.** Sahasenin ve Bizim Saha rezervasyonla sahaya bağlanıyor. Qadro'da ön ödeme gibi güçlü bir no-show aracı yok.
4. **Oylar kötüye kullanılabilir.** 4 arkadaş sahte bir maç açıp birbirine "Geldi" oyu vererek XP toplayabilir. Rakip uygulamalarda oyuncuların birbirini puanlamasının tarafı olduğu yönünde şikâyetler var ([GoodRec yorumları](https://justuseapp.com/en/app/1510554246/just-play-sports/reviews)).
5. **Push bildirimi henüz yok.** S.O.S'un işe yaraması anında bildirime bağlı. Uygulama Android'de TWA olarak çalışıyor; iOS'ta mağaza sürümü yok ve web bildirimleri yalnızca ana ekrana eklenmiş PWA'larda çalışıyor. Uygulama içi bildirimler `/bildirimler` ekranında var, ancak push bildirimi henüz yok; uygulamayı açmayan oyuncu S.O.S çağrısını göremez.
6. **13 yaş ve üstü kitle.** Yabancılarla buluşma ve sohbet birleşince güvenlik ve KVKK açısından hassas bir durum oluşuyor; mağaza incelemesi bu konuya dikkat edebilir.
7. **Çıkış zamanlaması.** Final tesliminin ardından 11–22 Ocak sınavlar, sonra yarıyıl tatili geliyor. Öğrenciler kampüsten ayrılınca pilot bölge boşalır.

## Tutma odaklı çıkış planı

Ana hedef, ilk ay boyunca pilot bölgede her akşam katılınabilecek 3–5 açık maç olması.

### Ne ölçülecek

Qadro her gün açılacak bir uygulama değil, haftada bir maç uygulaması. Genel mobil ölçütlerde 30. gün tutma oranı %3–7 civarında ([Adjust](https://www.adjust.com/blog/what-makes-a-good-retention-rate/), [UXCam](https://uxcam.com/blog/mobile-app-retention-benchmarks/)); Kuzey Amerika'daki spor uygulamaları için yaklaşık %8,9'luk bir aktivasyon verisi var ama tanımı farklı olabilir ([eMarketer](https://www.emarketer.com/content/industry-kpis--utility-driven-apps-outperform-entertainment-on-day-30-engagement)).

| Ölçü | Neden |
| --- | --- |
| Son 4 haftada en az 2 maça gelen oyuncu oranı (ana ölçü) | Haftalık maç alışkanlığını doğrudan ölçer |
| İlk 7 günde ilk maça gelme oranı | Kullanıcı ilk hafta oynamazsa büyük olasılıkla kaybolur |
| Maçların dolma oranı | Yoğunluğun göstergesi |
| No-show oranı (`/panel`'de var) | Uygulamanın iş hedefi |
| S.O.S yanıt süresi (`/panel`'de var) | Son dakika doldurmanın çalışıp çalışmadığı |

### Adımlar

1. **Dar başla.** Tek şehir (Kahramanmaraş), tek kampüs (KSÜ), tek branş (halı saha futbolu). Diğer branşlar uygulamada kalsın ama tanıtım tek alana odaklansın.
2. **Önce organizatörleri kazan.** Her organizatör 10–14 kişi getirir. Halihazırda düzenli maç yapan 10–15 WhatsApp grubunun organizatörü birebir ikna edilsin. Onlara üç somut fayda sunulsun:
   - **Tekrarlayan maç** ("her salı 21:00"): maçı her hafta yeniden açmaya gerek kalmaz. Tutmayı en çok artıracak tek özellik.
   - **Otomatik hatırlatmalar** (Spond'daki gibi 24 saat ve 2 saat önce): cevap vermeyenleri organizatör takip etmek zorunda kalmaz.
   - **Güvenilirlik puanı:** organizatör kimin gerçekten geleceğini önceden görür.
3. **WhatsApp'la savaşma, onu dağıtım kanalı yap.** Maç linki WhatsApp grubuna paylaşılsın; linke tıklayan kişi en az adımla maça katılabilsin. Gruplar WhatsApp'ta kalsın, maç yönetimi Qadro'da yapılsın.
4. **Yeni kullanıcı ilk 7 günde maça gelsin.** Kayıtta yalnızca branş, mevki ve semt sorulsun, hemen yakındaki maçlar gösterilsin. Yakında maç yoksa "S.O.S listesine gir, maç olunca haber verelim" seçeneği sunulsun. İlk maçtan sonra "İlk Düdük" rozeti ve seviye ilerlemesi gösterilsin.
5. **No-show'u düşür.** Maçtan 2 saat önce "Geliyor musun?" onayı istensin; onay vermeyenin yeri S.O.S'a açılsın. Güvenilirlik puanı ve gelmediği maç sayısı katılım isteklerinde organizatöre zaten görünüyor; bu bilgi tanıtımda öne çıkarılsın. Orta vadede sahalarla anlaşıp ön ödeme ya da kapora eklensin.
6. **Oyunlaştırmayı sağlamlaştır.**
   - **Sahte maç koruması:** oylar oy verenlerin güvenilirliğine göre ağırlıklandırılsın; aynı küçük grup sürekli birbirine oy veriyorsa XP sınırlansın.
   - **Seri koruması:** haftalık seriye ayda bir "seri dondurma" hakkı eklensin; bir hafta kaçıran kullanıcı tamamen kopmasın.
   - **Yeni gelenlere şans:** sıralamalar kampüs ve sezon bazında olsun; yeni gelen tablonun dibinde kalıp vazgeçmesin.
7. **Saha sahiplerini ortak yap.** Saha sahipleri boş saatlerini doldurmak istiyor. "Bu akşam 22:00 boş" ilanlarını Qadro'da açabilsinler. Bu hem yoğunluk sağlar hem de ileride gelir modelinin temeli olur.
8. **Zamanlamayı doğru seç.** Final teslimi ve sınavlar gerçek çıkıştan ayrılsın. Kapalı test 18 Aralık'ta bitip üretime erişim başvurusu yapıldıktan sonra asıl tanıtım bahar döneminin başında (Şubat 2027) yapılsın; öğrenciler o dönemde kampüste ve yeni dönem için haftalık düzen kurmaya açık olur.

## Öncelik sırası

Final teslimi ile gerçek çıkış ayrı hedefler; işler üç döneme bölündü.

1. **Final tesliminden önce (4–10 Ocak 2027'ye kadar), notu da artırır:** S.O.S'u demoda göstermek, `/panel` dashboard'una ilk maça gelme oranını eklemek. No-show (gelmeme) oranı ve S.O.S yanıt süresi `/panel`'de zaten var.
2. **Bahar dönemi başında (Şubat 2027), çıkış için:** push bildirimi, tekrarlayan maç, maç öncesi hatırlatma ve onay, WhatsApp linkiyle tek adımda katılım, ilk 10–15 organizatörün birebir kazanılması.
3. **Sonrasında:** saha ortaklıkları, ön ödeme ya da kapora, oylarda sahte maç koruması, ikinci branşın tanıtımı.

## Araştırmanın sınırları

Rakiplerin tutma oranlarına dair kamuya açık veri bulunamadı. Yerli uygulamaların özellikleri yalnızca mağaza sayfalarından ve kendi sitelerinden derlendi; popülerlikleri ve gerçek kullanımları doğrulanmadı. Önerilen ölçüler ve hedefler deneyime dayalı başlangıç noktaları; ilk ayın verisiyle güncellenmeli.

## Kaynaklar

- [Altıpas – Google Play](https://play.google.com/store/apps/details?id=com.altipas.app&hl=en_US)
- [Rakibimsin](https://rakibimsin.com/)
- [TakımBul](https://takimbul.com.tr/)
- [Sahadayım](https://www.sahadayimapp.com/)
- [Halısahavar – App Store](https://apps.apple.com/tr/app/hal%C4%B1sahavar/id1583998724?l=tr)
- [Sahasenin](https://sahasenin.com/)
- [Bizim Saha – SSS](https://www.bizimsaha.net/sikca-sorulan-sorular)
- [Plei – App Store](https://apps.apple.com/us/app/id1225575821)
- [Playtomic – App Store](https://apps.apple.com/us/app/-/id1242321076)
- [Playtomic kullanıcı yorumu](https://sourceforge.net/app/playtomic/iphone/)
- [Spond – App Store](https://apps.apple.com/gb/app/spond/id755596884)
- [Spond – ücretsiz ve ücretli takım uygulamaları](https://www.spond.com/en-us/news-and-blog/free-vs-paid-sports-team-apps/)
- [OpenSports – no-show azaltma](https://opensports.ca/blog/how-do-i-minimize-the-amount-of-no-shows-at-my-events)
- [Xsyte – risk puanı](https://xsyte.zendesk.com/hc/en-us/articles/15297801024143-Pickup-Player-Pools-Stats-Risk-Score-Invite-Controls)
- [GoodRec – kullanıcı yorumları](https://justuseapp.com/en/app/1510554246/just-play-sports/reviews)
- [eMarketer – 30. gün verisi](https://www.emarketer.com/content/industry-kpis--utility-driven-apps-outperform-entertainment-on-day-30-engagement)
- [UXCam – tutma ölçütleri](https://uxcam.com/blog/mobile-app-retention-benchmarks/)
- [Adjust – tutma ölçütleri](https://www.adjust.com/blog/what-makes-a-good-retention-rate/)
