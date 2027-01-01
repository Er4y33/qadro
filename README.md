# Qadro

[![CI](https://github.com/Er4y33/qadro/actions/workflows/ci.yml/badge.svg)](https://github.com/Er4y33/qadro/actions/workflows/ci.yml)

**Eksik oyuncu derdine son.** Qadro; futbol, basketbol, voleybol ve teniste eksik oyuncu ya da oynanacak maç bulmayı sağlayan, oyunlaştırılmış bir spor eşleştirme uygulamasıdır.

Bu depo, **Web Programlama** ve **Oyunlaştırma Uygulamaları** derslerinin ortak dönem projesidir.

🔗 **Canlı site:** [qadro-three.vercel.app](https://qadro-three.vercel.app/) · 🎓 **Oyunlaştırma demosu:** [qadro-three.vercel.app/demo](https://qadro-three.vercel.app/demo) · 🎨 **Tasarım:** [Figma dosyası](https://www.figma.com/design/Cp8Y3CEBaEeAWEdOOd1ikx/) ve [tıklanabilir prototip](https://www.figma.com/proto/Cp8Y3CEBaEeAWEdOOd1ikx/?node-id=1-30&starting-point-node-id=1-30)

## Amaç ve hedef kullanıcı

**Sorun:** Halı saha maçları son dakika iptalleri ve gelmeyen oyuncular yüzünden yarım kalıyor. **Amaç:** Eksik oyuncuyu hızlı bulmak ve söz veren oyuncunun gerçekten gelmesini sağlamak.

| Hedef kullanıcı | İhtiyacı | Qadro'da karşılığı |
|---|---|---|
| Maç arayan oyuncu | Takımı olmasa da yakınında oynayacak maç bulmak | Maç listesi, filtreler, harita, minimum seviye |
| Maçı düzenleyen organizatör | Kadroyu doldurmak, güvenilir oyuncu seçmek | Maç oluşturma, onaylı katılım, S.O.S çağrısı, takımla davet |
| Düzenli oynayan arkadaş grubu | Kadroyu ve sohbeti tek yerde tutmak | Takımlarım, takım sohbeti, maç sonu değerlendirme |

Uygulama futbol, basketbol, voleybol ve tenisi kapsar; örnek sahalar Kahramanmaraş ve Elbistan'dadır.

## Ekran görüntüleri

Görüntüler örnek veriyle alındı; canlı sitedeki sayılar farklı olabilir.

### Telefon

| Profil (koyu tema) | Profil (açık tema) | Yeni rozet |
|---|---|---|
| <img src="docs/ekranlar/telefon-profil-koyu.png" width="240" alt="Telefonda koyu temalı profil ekranı"> | <img src="docs/ekranlar/telefon-profil-acik.png" width="240" alt="Telefonda açık temalı profil ekranı"> | <img src="docs/ekranlar/telefon-rozet.png" width="240" alt="Telefonda İlk Yardım rozeti penceresi"> |

### Bilgisayar

**Ana sayfa, koyu tema**

![Bilgisayarda koyu temalı ana sayfa](docs/ekranlar/masaustu-ana-koyu.png)

**Ana sayfa, açık tema**

![Bilgisayarda açık temalı ana sayfa](docs/ekranlar/masaustu-ana-acik.png)

**Yönetim sayfası** (yalnızca yönetici)

![Bilgisayarda yönetim sayfası](docs/ekranlar/masaustu-yonetim.png)

## Teknolojiler

| Katman | Seçim |
|---|---|
| Çatı | Next.js 15 (App Router), Node.js |
| Dil | TypeScript |
| Stil | Tailwind CSS 4 (Figma'dan alınan tasarım token'larıyla) |
| İkonlar | lucide-react |
| Harita | Leaflet + OpenStreetMap (ücretsiz, API anahtarı gerekmez) |
| Yayın | Vercel |
| Veritabanı | PostgreSQL: yerelde gömülü **PGlite**, canlıda **Supabase** |
| ORM ve migration | **Prisma 7** (`prisma/schema.prisma`, `prisma/migrations/`) |
| Girdi doğrulama | **Zod 4** (`src/lib/schemas.ts`); hata yanıtları tek biçimde (`src/lib/api.ts`) |
| API | Next.js Route Handlers ile REST (`/api/...`) |
| Testler | Vitest + GitHub Actions |

## Kurulum

```bash
git clone https://github.com/Er4y33/qadro.git
cd qadro
npm install
npm run dev
```

Ayrı bir veritabanı kurmaya gerek yoktur: ilk açılışta proje klasöründe `.qadro-db/` oluşur, `prisma/migrations` uygulanır ve örnek maçlar eklenir. Sıfırlamak için bu klasörü silmek yeterlidir. `npm install` Prisma Client'ı da üretir (`prisma generate`).

### Veritabanı komutları (Prisma)

Bir PostgreSQL bağlantısı (`DATABASE_URL`, `.env` dosyasında) gerektiren komutlar:

| Komut | Ne yapar |
|---|---|
| `npm run db:migrate` | Şema değişikliğinden yeni migration üretir ve uygular (`prisma migrate dev`) |
| `npx prisma migrate deploy` | Bekleyen migration'ları uygular (canlıda build sırasında otomatik) |
| `npm run db:seed` | Örnek veriyi ekler (`prisma/seed.ts`); tekrar çalıştırmak çoğaltmaz |
| `npm run db:studio` | Tabloları tarayıcıda gösterir (Prisma Studio) |
| `npm run er` | ER diyagramını şemadan yeniden üretir → [docs/er-diyagrami.md](docs/er-diyagrami.md) |

Tarayıcıda `http://localhost:3000` adresini açın. Arayüz responsive: telefonda tek kolon ve alt menü, bilgisayarda kenar menülü tam ekran düzen. Telefon görünümünü bilgisayarda denemek için F12 → cihaz simgesi.

## Veritabanı şeması (ER diyagramı)

20 tablo. Diyagram `npm run er` ile `prisma/schema.prisma` dosyasından üretilir ([docs/er-diyagrami.md](docs/er-diyagrami.md)). PK: birincil anahtar, FK: yabancı anahtar, UK: tekil.

```mermaid
erDiagram
  players {
    String id PK
    String name
    String initials
    String color
    Int level
    Float rating
    Int overall
    String email UK "boş olabilir"
    String password_hash "boş olabilir"
    enum role
    DateTime notifications_seen_at "boş olabilir"
    DateTime terms_accepted_at "boş olabilir"
    DateTime created_at
  }
  matches {
    String id PK
    String venue_id
    String title
    String sport
    String format
    DateTime starts_at
    Int price
    Int capacity
    Int min_level
    Boolean is_public
    Boolean requires_approval
    String note
    String organizer_id FK
    DateTime created_at
  }
  match_participants {
    String match_id PK, FK
    String player_id PK, FK
    String position "boş olabilir"
    Float x "boş olabilir"
    Float y "boş olabilir"
    DateTime joined_at
  }
  join_requests {
    String match_id PK, FK
    String player_id PK, FK
    String status
    String position "boş olabilir"
    Float x "boş olabilir"
    Float y "boş olabilir"
    DateTime created_at
    DateTime decided_at "boş olabilir"
  }
  match_reviews {
    String match_id PK, FK
    String reviewer_id PK, FK
    String target_id PK, FK
    Boolean attended
    Boolean late
    String praise_id "boş olabilir"
    DateTime created_at
  }
  match_mvp_votes {
    String match_id PK, FK
    String voter_id PK, FK
    String target_id FK
    DateTime created_at
  }
  sos_calls {
    BigInt id PK
    String match_id FK
    String position
    String created_by FK
    DateTime created_at
    DateTime expires_at
    String answered_by FK "boş olabilir"
    DateTime answered_at "boş olabilir"
  }
  messages {
    BigInt id PK
    String match_id FK
    String sender_id FK
    String body
    DateTime created_at
  }
  chat_reads {
    String match_id PK, FK
    String player_id PK, FK
    BigInt last_read_id
  }
  teams {
    String id PK
    String owner_id FK
    String name
    String sport
    DateTime created_at
  }
  team_members {
    String team_id PK, FK
    String player_id PK, FK
  }
  match_invites {
    String match_id PK, FK
    String player_id PK, FK
    String invited_by FK
    String team_id FK "boş olabilir"
    DateTime created_at
  }
  reports {
    BigInt id PK
    String reporter_id FK
    String target_id FK
    BigInt message_id FK "boş olabilir"
    String reason
    String note
    DateTime created_at
  }
  blocks {
    String blocker_id PK, FK
    String blocked_id PK, FK
    DateTime created_at
  }
  sessions {
    String token_hash PK
    String player_id FK
    DateTime created_at
    DateTime expires_at
  }
  login_attempts {
    BigInt id PK
    String email
    String ip
    DateTime created_at
  }
  user_events {
    BigInt id PK
    String player_id FK "boş olabilir"
    String type
    String match_id "boş olabilir"
    Json payload
    DateTime created_at
  }
  xp_transactions {
    BigInt id PK
    String player_id FK
    String action
    Int amount
    String match_id FK "boş olabilir"
    String ref_key
    DateTime created_at
  }
  badges {
    String id PK
    String name
    String description
    String icon
    String hexad
    String stat
    Int target
    Boolean active
    Int sort_order
    DateTime created_at
    DateTime updated_at
  }
  user_badges {
    String player_id PK, FK
    String badge_id PK, FK
    DateTime earned_at
  }
  players ||--o{ matches : "organizer_id"
  matches ||--o{ match_participants : "match_id"
  players ||--o{ match_participants : "player_id"
  matches ||--o{ join_requests : "match_id"
  players ||--o{ join_requests : "player_id"
  matches ||--o{ match_reviews : "match_id"
  players ||--o{ match_reviews : "reviewer_id"
  players ||--o{ match_reviews : "target_id"
  matches ||--o{ match_mvp_votes : "match_id"
  players ||--o{ match_mvp_votes : "voter_id"
  players ||--o{ match_mvp_votes : "target_id"
  matches ||--o{ sos_calls : "match_id"
  players ||--o{ sos_calls : "created_by"
  players o|--o{ sos_calls : "answered_by"
  matches ||--o{ messages : "match_id"
  players ||--o{ messages : "sender_id"
  matches ||--o{ chat_reads : "match_id"
  players ||--o{ chat_reads : "player_id"
  players ||--o{ teams : "owner_id"
  teams ||--o{ team_members : "team_id"
  players ||--o{ team_members : "player_id"
  matches ||--o{ match_invites : "match_id"
  players ||--o{ match_invites : "player_id"
  players ||--o{ match_invites : "invited_by"
  teams o|--o{ match_invites : "team_id"
  players ||--o{ reports : "reporter_id"
  players ||--o{ reports : "target_id"
  messages o|--o{ reports : "message_id"
  players ||--o{ blocks : "blocker_id"
  players ||--o{ blocks : "blocked_id"
  players ||--o{ sessions : "player_id"
  players o|--o{ user_events : "player_id"
  players ||--o{ xp_transactions : "player_id"
  matches o|--o{ xp_transactions : "match_id"
  players ||--o{ user_badges : "player_id"
  badges ||--o{ user_badges : "badge_id"
```

## Testler

```bash
npm test
```

214 otomatik test (`tests/` klasörü):

| Dosya | Ne test ediliyor |
|---|---|
| `gamification.test.ts`, `rules.test.ts`, `filters.test.ts` | Oyun kuralları: seviye/XP, güvenilirlik, çoğunluk oyu, zamanında gelme ve Demir Adam serisi, MVP, haftalık seri, sezonlar, radar değerleri, branşa özel saha bölgeleri ve övgüler, güvenilirlik kademesi, başarımlar, liderlik tablosu, maç filtreleri (Türkiye saatiyle), form doğrulama, şifre özetleme |
| `database.test.ts`, `features.test.ts` | Bellekte çalışan gerçek PostgreSQL (PGlite) üzerinde senaryolar: kontenjan, değerlendirme yetkisi (403/409), S.O.S, işlem (transaction) geri alma, takım sohbeti yetkisi ve okunmamış sayısı, onaylı katılım (istek, onay, ret, kadrodan çıkarma), giriş deneme sınırı (429), hesap silme, oylardan şehir sıralaması, yanlış branş övgüsünün reddi, Maç Geçmişi, takımlar ve takımla davet |
| `schemas.test.ts` | Zod şemaları: alan alan hata gruplama, takım üyelerinin tekilleştirilmesi, birden çok alana bakan maç kuralları, metin gelen sayıların çevrilmesi, değerlendirme ve bildirim gövdeleri; tek biçimli hata yanıtı (bozuk JSON, nesne olmayan gövde, `{ error, fields }`), Türkçe varsayılan mesajlar |
| `migrations.test.ts` | Prisma migration'ları boş veritabanına uygulanır: 20 tablo, ikinci çalıştırmada değişiklik yok, varsayılan rol, aynı XP kazancının iki kez yazılamaması, CHECK kuralları, rozet seed'i, bağlantı adresi dönüşümü ve SSL ayarı, ER diyagramı |
| `roles.test.ts` | Roller: girişsiz `401`, oyuncuya `403`, yöneticiye izin (API ve Server Action yardımcıları), demo hesaplarının kurulması ve tekrar çalıştırmada değişmemesi, yönetici e-posta listesiyle rol verme, kazanılmış rozetin silinememesi |
| `match-list.test.ts` | Başlamış maç yalnızca kadrosuna görünür; demo turunun hiçbir adımı yönetici sayfasına gitmez |
| `match-rules.test.ts` | Minimum seviye (S.O.S, davet ve onay istisnaları); maç iptali: yetki, bildirimler, S.O.S puanının geri alınması |
| `standings.test.ts` | Hafta sınırı (Türkiye saatiyle pazartesi 00:00), dönemlere göre XP sıralaması, ilk 10 dışındaki oyuncunun satırı ve hedefi |
| `admin-panel.test.ts` | XP düzeltme: rol kontrolü, çift gönderim, eş zamanlı istekte toplamın eksiye düşmemesi; puan geçmişi ve şikâyet listesi |
| `xp-toast.test.ts`, `level-up.test.ts`, `badge-unlocked.test.ts`, `reward-feedback.test.ts` | Ödül geri bildirimi: XP metni, seviye özeti, rozet ikonları ve pencerelerin sırası |
| `xp-ledger.test.ts` | Puan geçmişi: toplamların oylardan sıfırdan yapılan hesapla her oyuncuda aynı çıkması, eski maçların aktarılması, kararın değişince XP'nin geri alınması, çift gönderim, S.O.S puanının maç başına bir kez verilmesi, demo sıfırlamada puan birikmemesi, veritabanı rozetleri |
| `security.test.ts` | Güvenlik incelemesinde bulunan açıklar: başlamış maçın kadrosu, eş zamanlı giriş denemeleri, şifre yeniden sorma sınırı, girişsiz maç bilgisi, S.O.S ile onay atlama, eş zamanlı demo ve kayıt, GET ile çıkış |

GitHub'a her push'ta **GitHub Actions** lint, tip kontrolü, testler ve build'i otomatik çalıştırır (`.github/workflows/ci.yml`). Yukarıdaki rozet son durumu gösterir.

## Ekranlar

| Yol | Ekran | Render stratejisi |
|---|---|---|
| `/hosgeldin` | Tanıtım (3 adım) | Statik (SSG) |
| `/giris`, `/kayit` | Giriş ve kayıt ("Sahaya Adım At!") | Statik (SSG) + form istemcide |
| `/` | Ana sayfa: branş seçimi (seçili branşın **tema rengi** tüm uygulamaya yansır), **Filtreler** (tarih, ücret, boş yer, seviye), maç listesi, okunmamış bildirim sayısı | **SSR** + filtreler istemcide (CSR) |
| `/mac/[id]` | Maç detayı: katıl / ayrıl / katılma isteği gönder, paylaş | **SSR**: kontenjan her istekte veritabanından |
| `/mac/[id]/dizilim` | Branşa özel saha dizilimi (futbol sahası, basketbol yarım saha, voleybol filesi, tenis kortu), yer seçerek katılma | SSR + CSR |
| `/mac/[id]/istekler` | **İstekleri Yönet** ve **Onaylanan Kadro** (organizatöre özel) | **SSR** + CSR |
| `/mac/olustur` | 3 adımlı maç oluşturma (branş/format → zaman/saha → kurallar, onaylı katılım) | Sunucu bileşeni + CSR form |
| `/sohbetler` | Takım grupları (okunmamış mesaj sayısıyla) ve birlikte oynanan kişiler | **SSR** + arama istemcide |
| `/sohbetler/[id]` | Takım sohbeti: kadroya özel, 4 saniyede bir yeni mesaj sorgusu, IBAN kartı, mesaj bildirme, engellenen/bildirilen oyuncunun mesajı gizli | SSR + CSR |
| `/profil` | Kendi profilin: XP, seviye, güvenilirlik, seri, sezon, övgüler, başarımlar, oylardan radar grafiği, son maçlar, **Başarını Paylaş** | **SSR** |
| `/takimlar` | **Takımlarım**: kayıtlı kadrolar; takımla maç açınca üyelere davet gider ve sohbete katılırlar | **SSR** + CSR |
| `/profil/gecmis` | **Maç Geçmişi**: aylara göre maçlar, Oynandı / Gidilmedi durumu, alınan övgüler, branş filtresi | **SSR** |
| `/oyuncu/[id]` | Herkese açık oyuncu profili (**Qadro Profilin**), paylaşım önizleme görseli (`opengraph-image`), giriş yapana ⋯ menüsünde bildir/engelle | **SSR**, giriş gerektirmez |
| `/ayarlar` | **Ayarlar**: ad, şifre değiştirme, tema, çıkış, hesabı silme | **SSR** + CSR |
| `/kesfet` | Haritada açık maçlar (Leaflet + OpenStreetMap) | SSR + harita istemcide (CSR) |
| `/saha/[id]` | Saha Konumu, yol tarifi | **SSG**: `generateStaticParams` ile her tesis build anında üretilir |
| `/siralama` | Şehrin En İyileri (takım arkadaşlarının oylarından) ve XP sıralaması: Bu Hafta / Bu Sezon / Tüm Zamanlar, ilk 10 ve kendi satırın | **ISR**: 5 dakikada bir arka planda yenilenir; XP sıralaması istemcide canlı okunur |
| `/mac/[id]/degerlendir` | Takımı Değerlendir: Geldi/Gelmedi, geç kaldı, övgü, MVP | SSR + CSR |
| `/sos` | S.O.S çağrısı başlatma | SSR + CSR |
| `/bildirimler` | S.O.S çağrıları, katılma istekleri ve sonuçları, okunmamış mesajlar, değerlendirme hatırlatması, övgüler, MVP | **SSR** |
| `/yonetim` | Yönetim: rozet ekleme, hedef değiştirme, pasifleştirme ve silme (yalnızca yönetici; oyuncu `404` görür) | **SSR** + form istemcide |
| `/yonetim/puanlar` | Oyuncunun puan geçmişi ve sebep yazarak XP düzeltme (yalnızca yönetici) | **SSR** + form istemcide |
| `/yonetim/sikayetler` | Oyuncuların gönderdiği şikâyetler (yalnızca yönetici) | **SSR** |
| `/olcum` | Oyunlaştırma ölçütlerinin toplamları, kişi bilgisi yok (demo turunun son ekranı) | **SSR** |
| `/panel` | Kullanıcı davranışı dashboard'u (`user_events`) ve oyunlaştırma ölçütleri (yalnızca yönetici) | **SSR** |
| `/demo` | Rehberli oyunlaştırma demo turu (9 adım, demo verisini sıfırlar) | SSR + rehber kartı istemcide |
| `/gizlilik` | Gizlilik Politikası (Google Play mağaza girişi için) | Statik (SSG), giriş gerektirmez |
| `/hesap-sil` | Hesabı silme adımları ve silinen/anonim kalan veriler (Google Play hesap silme bağlantısı) | Statik (SSG), giriş gerektirmez |
| `/offline` | İnternet yokken service worker'ın (`public/sw.js`) gösterdiği "Bağlantı yok" ekranı | Statik (SSG), giriş gerektirmez |
| `/kosullar` | Kullanım Koşulları: yasak davranışlar, bildirme, engelleme (Google Play kullanıcı içeriği politikası; kayıtta onay zorunlu) | Statik (SSG), giriş gerektirmez |

Uygulamadaki tüm sayılar veritabanından hesaplanır. Kodda tutulan tek veri saha kataloğudur (`src/lib/venues.ts`): sahalar nadiren değişir ve sayfaları build anında üretilir. Boş bir veritabanında ekranlar anlamlı görünsün diye ilk açılışta örnek oyuncular, son 8 haftanın maçları ve oyları eklenir (`src/lib/db/seed*.ts`); sayılar bu oylardan, uygulamanın kendi kurallarıyla hesaplanır.

## Kimlik doğrulama: kendi oturum katmanımız, neden

Ders üç yolu da kabul ediyor (Auth.js, Better Auth, kendi oturum katmanı). Qadro **kendi oturum katmanını** kullanıyor.

**Neden:**

| Gerekçe | Açıklama |
|---|---|
| Zaten çalışıyordu | Kayıt, giriş, çıkış, şifre değiştirme ve hesap silme Ekim'den beri canlıda. Auth.js'e geçmek tüm kullanıcıların oturumunu kapatırdı |
| Oturum veritabanında | `sessions` tablosu oturum anahtarının yalnızca özetini tutar. Şifre değişince diğer cihazlardaki oturumlar tek sorguyla kapatılır; JWT ile bu yapılamaz |
| Kurallar bizim | Giriş deneme sınırı (`429`), hesap silmede anonimleştirme ve demo hesabı kısıtları tek yerde, test edilebilir hâlde |
| Ders konusu | scrypt, `timingSafeEqual`, HttpOnly çerez ve DAL'ı kendimiz yazdığımız için kod incelemesinde her satırı açıklayabiliyoruz |

Bedeli: Google/GitHub ile giriş yok ve güvenlik hatalarının sorumluluğu bizde. Bu yüzden kuralların her biri testli (`tests/database.test.ts`, `tests/roles.test.ts`).

**Katmanlar:**

| Katman | Dosya | Görevi |
|---|---|---|
| Şifre | `src/lib/password.ts` | scrypt + rastgele tuz, `timingSafeEqual` ile karşılaştırma |
| Oturum ve DAL | `src/lib/auth.ts` | Çerezdeki anahtarın özetini `sessions` tablosunda arar; oyuncuyu ve **rolünü veritabanındaki kayıttan** okur (çereze rol yazılmaz) |
| Yetki | `src/lib/session.ts` | `requireViewer` / `requireAdmin` (sayfalar), `requireApiRole` (Route Handler: `401` / `403`), `requireActionRole` (Server Action) |
| Ön kontrol | `src/middleware.ts` | Yalnızca iyimser yönlendirme; asıl karar her uçta yeniden verilir |

**Roller:** `players.role` sütunu `PLAYER` (varsayılan) veya `ADMIN`. Yönetici `/yonetim` (alt sayfalarıyla) ve `/panel` sayfalarını görür, XP düzeltebilir (kendi puanını düzeltemez), rozet API'sinde (`POST/PATCH/DELETE /api/badges`) yazma yetkisi vardır. Oyuncu bu sayfalarda `404`, API'de `403` alır; giriş yapmamış ziyaretçi `401`.

**Demo hesapları:** Şifreler koda yazılmaz; ortam değişkenlerinden okunur ve her seed'de (tekrar çalıştırılınca değişmeden) kurulur. Giriş bilgileri hocaya ayrıca iletilir.

| Değişken | Hesap |
|---|---|
| `QADRO_DEMO_PLAYER_EMAIL`, `QADRO_DEMO_PLAYER_PASSWORD` | Oyuncu (Figma'daki örnek oyuncu Atahan) |
| `QADRO_DEMO_ADMIN_EMAIL`, `QADRO_DEMO_ADMIN_PASSWORD` | Yönetici ("Demo Yönetici") |
| `QADRO_ADMIN_EMAILS` (isteğe bağlı, virgülle) | Bu e-postalarla kayıtlı hesaplar yönetici yapılır |

Demo hesaplarında ad, şifre değiştirme ve hesap silme kapalıdır (`403`), böylece ortak kullanılan hesap bozulmaz. Giriş ekranındaki "Demo hesabıyla dene" düğmesi şifresiz olarak demo oyuncusuyla açar.

## Güvenlik incelemesi (Aralık 2026)

27 Route Handler dosyası ve iki Server Action dosyası, Web Programlama 13. hafta ders notundaki kontrol listesiyle tek tek incelendi. Aşağıdaki açıklar gerçek PostgreSQL'le çalışan iki sunucuda denenerek doğrulandı, düzeltildi ve aynı denemeler tekrarlandı. Her düzeltmenin testi var (`tests/security.test.ts`).

| Açık | Önce | Şimdi |
|---|---|---|
| Bitmiş maça katılma | Oynamamış biri 10 gün önceki maça girip oy verebiliyor ve XP alıyordu | Başlamış maçın kadrosu kilitli: `409` |
| Maçtan sonra ayrılma | "Gelmedi" oyu alan oyuncu maçtan ayrılınca kaydı siliniyordu; organizatör de geçmiş maçtan oyuncu çıkarabiliyordu | İkisi de `409` |
| Eş zamanlı giriş denemeleri | Deneme, şifre kontrolünden sonra sayılıyordu; aynı anda gönderilen 20 deneme de işleniyordu | Deneme önce kaydedilir, sonra sayılır: en fazla 5'i şifre kontrolüne ulaşır |
| Next.js 15.5.27'de bilinen açıklar | `npm audit --omit=dev`: 2 kritik (`next`, `cross-spawn`) | 15.5.31; sitenin paketlerinde kritik uyarı kalmadı |
| Maç bilgisi girişsiz okunuyordu | `GET /api/matches/[id]` gizli maçın kadrosunu da veriyordu | `401`; gizli maçı bağlantısını bilen, giriş yapmış oyuncu görür |
| S.O.S organizatör onayını atlıyordu | Onaylı katılımlı maçta çağrıya yanıt veren doğrudan kadroya giriyordu | Bu maçlarda çağrıyı yalnızca organizatör açabilir |
| Şifre yeniden sorulurken sınır yoktu | Şifre değiştirme ve hesap silmede sınırsız deneme | 5 hatalı denemeden sonra `429`; giriş sayacından ayrı |
| Eş zamanlı demo ve kayıt | Aynı anda gelen isteklerin biri dışında hepsi `500` alıyordu | Demo tek işlem ve kilitle kurulur; kayıtta tekrarı `UNIQUE` engeller (`409`) |
| `GET` ile çıkış | Başka sitedeki bir bağlantı kullanıcıyı çıkarabiliyordu | `GET` yalnızca geçersiz çerezi temizler; çıkış `POST` |
| Hata ekranı ve `.env.example` yoktu | Hata olunca Next.js'in genel sayfası | `error.tsx` yalnızca hata kodunu gösterir; `.env.example` eklendi |

**Bilerek bırakılanlar:** `npm audit`'te kalan uyarılar (Prisma aracı, test aracı Vitest ve Next.js'in içindeki `postcss`; düzeltmeleri Prisma 8, Vitest 5 ve Next.js 16'ya geçmek) ve arkadaş grubunun sahte maç kurup birbirine oy vererek XP toplaması (kural değişikliği gerekir; `docs/oyunlastirma-rotasi.md`, Riskler).

## Klasör yapısı

```
prisma/
├── schema.prisma        # Veritabanı modelleri (tek kaynak)
├── migrations/          # Sıralı SQL migration'ları (0_init, puan geçmişi ve rozetler…)
├── seed.ts              # Örnek veri (npm run db:seed)
└── connection.ts        # Prisma komutlarının bağlantı adresi
scripts/
├── migrate.ts           # Build öncesi: baseline + prisma migrate deploy (yalnızca Vercel'de)
└── er-diagram.ts        # schema.prisma → Mermaid ER diyagramı
src/
├── app/                 # Sayfalar (her klasör bir URL)
│   ├── api/matches/     # REST API
│   ├── (tabs)/          # Alt menülü sekmeler: /, /kesfet, /sohbetler, /profil (+ açılış ekranı)
│   ├── mac/             # Maç detayı, dizilim, oluşturma
│   ├── sohbetler/[id]/  # Sohbet odası
│   ├── saha/[id]/       # Saha Konumu (harita)
│   ├── hosgeldin/       # Tanıtım ekranları
│   ├── giris/           # Giriş ekranı
│   ├── yonetim/         # Yönetim sayfası ve Server Action'ları (yalnızca yönetici)
│   └── globals.css      # Tasarım token'ları: renkler, açık/koyu tema
├── components/          # Tekrar kullanılan bileşenler
│   └── map/             # Harita (yalnızca tarayıcıda yüklenir)
└── lib/
    ├── types.ts         # Veri tipleri
    ├── auth.ts, password.ts, session.ts  # Oturum (DAL), şifre özetleme, rol kontrolü
    ├── badge-admin.ts   # Rozet ekleme / güncelleme / silme
    ├── xp-admin.ts      # Yönetici: puan geçmişi ve XP düzeltme
    ├── report-admin.ts  # Yönetici: şikâyet listesi
    ├── db/              # Veritabanı bağlantısı, migration çalıştırıcı (PGlite) ve örnek veri
    ├── matches.ts       # Maç sorguları (listele, oluştur, katıl, ayrıl)
    ├── requests.ts      # Onaylı katılım: istek, onay/ret, kadrodan çıkarma
    ├── chat.ts          # Takım sohbeti: mesajlar, okunmamış sayısı, kişiler
    ├── notifications.ts # Bildirimler (veritabanındaki olaylardan üretilir)
    ├── filters.ts       # Ana sayfa maç filtreleri (saf fonksiyon)
    ├── players.ts       # Profil verisi (kendi profilin ve herkese açık profil)
    ├── leaderboard*.ts  # Şehrin En İyileri: sıralama kuralları ve veritabanı sorgusu
    ├── venues.ts        # Saha kataloğu (kodda tutulan tek veri)
    ├── gamification.ts  # XP, seviye, güvenilirlik, MVP, haftalık seri ve sezon kuralları
    ├── xp.ts            # Puan geçmişi (xp_transactions): XP yazma, oylarla eşitleme, eski maçları aktarma
    ├── player-badges.ts # Kazanılan rozetleri kaydetme (user_badges) ve listeleme
    ├── rewards.ts       # İşlem sonrası ödül özeti: XP, seviye, yeni rozetler (API yanıtı)
    ├── progress.ts      # Onaylı maçlar, MVP ödülleri, seri ve sezon sıralaması (veritabanı)
    ├── sos.ts           # S.O.S çağrıları: başlat, listele, kabul et
    ├── demo.ts          # Demo turu verisi (yalnızca "demo-" maçları)
    └── demo-steps.ts    # Demo turunun adımları ve kuram notları
```

## Belgeler

| Belge | Ders |
|---|---|
| [Oyunlaştırma entegrasyon rotası](docs/oyunlastirma-rotasi.md) | Oyunlaştırma Uygulamaları |
| [Web mimarisi](docs/web-mimarisi.md) | Web Programlama |
| [ER diyagramı (Mermaid)](docs/er-diyagrami.md) | Web Programlama |
| [1. hafta: İlk Git deposu](docs/hafta-01-ilk-git-deposu.md) | Web Programlama |
| [23 Ekim güncellemesi ve olay raporu](docs/23-ekim-guncellemesi.md) | Web Programlama |
| [Rakip analizi ve çıkış planı](docs/rakip-analizi.md) | Oyunlaştırma |
| [Kasım 2026: branşa özel tasarım](docs/kasim-tasarim-guncellemesi.md) | Web Programlama, Oyunlaştırma |

## Oyunlaştırma

Oyunlaştırma kuralları `src/lib/gamification.ts` dosyasındadır ve **D6 çerçevesine** göre tasarlanmıştır:

- **İş hedefi:** Maç dolma oranını artırmak, maça gelmeme (no-show) oranını düşürmek.
- **Hedef davranışlar:** Maça gelmek, zamanında gelmek, maç sonu değerlendirme yapmak, S.O.S çağrısına yanıt vermek. Her biri XP kazandırır.
- **Qadro Puanı (güvenilirlik):** Harcanabilir bir para birimi değil, itibar ölçüsüdür. Aşırı gerekçelendirme etkisinden kaçınmak için bilinçli olarak böyle tasarlandı.
- **Sahte maç engeli:** Maç XP'si, katılım en az 3 takım arkadaşının oyuyla onaylandığında verilir.
- **MVP, haftalık seri, sezonlar ve S.O.S** veritabanında çalışır; ayrıntılar ve kuramsal gerekçeler [rota belgesinde](docs/oyunlastirma-rotasi.md).
- **Demo:** [`/demo`](https://qadro-three.vercel.app/demo) sayfasındaki rehberli tur, her ekrandaki mekaniği ve dayandığı kuramı gösterir.

### Puan kuralları

| Eylem | Puan | Koşul |
|---|---|---|
| Maça gelmek | 50 XP | En az 3 oy verilmiş ve "Gelmedi" oyları yarıyı geçmemiş |
| Zamanında gelmek | 15 XP | Maça gelmiş sayılmak ve "Geç kaldı" oylarının yarıyı geçmemesi |
| Takım arkadaşını değerlendirmek | 10 XP | Değerlendirilen her oyuncu için |
| S.O.S çağrısına yanıt vermek | 40 XP | Çağrıyı kabul edip kadroya girmek; maç başına bir kez |
| Maçın oyuncusu (MVP) seçilmek | 25 XP | En az 2 oy almak ve tek başına önde olmak |

Her kazanç `xp_transactions` tablosuna bir satır olarak yazılır. Oyuncu, eylem ve maç birlikte tekil olduğu için aynı puan iki kez yazılamaz.

### Rozetler

| Rozet | Koşul |
|---|---|
| İlk Düdük | İlk maçını oyna |
| İlk Yardım | İlk S.O.S çağrısına yanıt ver |
| Kurtarıcı | 5 S.O.S çağrısına yanıt ver |
| Demir Adam | Üst üste 10 maça zamanında gel |
| Adil Oyuncu | 20 maç sonunda takım arkadaşlarını değerlendir |
| Organizatör | 5 maç organize et |
| Saha Kaşifi | 5 farklı tesiste oyna |
| Çok Yönlü | 3 farklı branşta maç oyna |
| Maçın Yıldızı | 10 kez MVP seçil |

Bunlar başlangıç değerleridir; yönetici hedefleri `/yonetim` sayfasından değiştirebilir. Rozetler XP vermez.

### Seviye eşikleri

Bir sonraki seviye için gereken XP: `100 × seviye^1,35` (yuvarlanır).

| Geçiş | Gereken XP | Toplam XP |
|---|---|---|
| 1 → 2 | 100 | 100 |
| 2 → 3 | 255 | 355 |
| 3 → 4 | 441 | 796 |
| 4 → 5 | 650 | 1.446 |
| 5 → 6 | 878 | 2.324 |

Üst seviye sınırı yoktur.

## Tasarım

Arayüz, Melih Atahan Akgün'ün Figma tasarımlarından birebir koda aktarıldı. Ayarlar, Filtreler, İstekleri Yönet, Onaylanan Kadro, Başarını Paylaş ve oyuncu profili ekranları, Figma tasarımları gelmeden mevcut tasarım diliyle (aynı renkler ve bileşenler) yapıldı; tasarımlar gelince görünümleri güncellenecek. Renkler `src/app/globals.css` içinde CSS değişkeni olarak tanımlı; tema değiştirmek için yalnızca bu dosyayı güncellemek yeterli.

## Yol haritası

- [x] Proje iskeleti, Git deposu ([1. hafta](docs/hafta-01-ilk-git-deposu.md))
- [x] Figma ekranlarının koda aktarılması
- [x] PostgreSQL veritabanı (PGlite / Supabase) ve REST API: maç oluşturma, katılma, ayrılma
- [x] Olay günlüğü (`user_events`)
- [x] Maç sonu değerlendirmesi: çoğunluk oyuyla güvenilirlik, övgüler, XP
- [x] Kayıt / giriş / çıkış (şifre özetleme, HttpOnly oturum çerezi, 401)
- [x] Harita (Leaflet + OpenStreetMap), Saha Konumu ekranı
- [x] Başarım (rozet) sistemi, Takımı Değerlendir, Şehrin En İyileri (ISR), S.O.S, Bildirimler
- [x] Kullanıcı davranışı dashboard'u (`/panel`)
- [x] 3 adımlı Maç Oluştur, Tenis branşı
- [x] Gerçek S.O.S çağrıları, MVP oylaması, haftalık seri ve sezonlar, onaylı maç XP'si
- [x] Panelde oyunlaştırma ölçütleri ve rehberli demo turu (`/demo`)
- [x] Responsive masaüstü düzeni (kenar menü, iki kolonlu sayfalar, bölünmüş giriş ekranı)
- [x] PWA bildirimi ve ikonlar (ana ekrana ekleme)
- [x] Gerçek takım sohbeti, gerçek bildirimler, oylardan şehir sıralaması ve radar grafiği
- [x] Onaylı katılım (İstekleri Yönet, Onaylanan Kadro), Filtreler, Ayarlar, herkese açık profil ve Başarını Paylaş
- [x] Sağlamlık: işlem (transaction) ve satır kilidiyle kontenjan, giriş deneme sınırı (429), zamanında gelme XP'si
- [x] Roller (oyuncu / yönetici), yönetim sayfası, rozet API'si ve demo hesapları
- [x] Puan geçmişi (`xp_transactions`), veritabanından yönetilen rozetler ve "İlk Yardım" rozeti
- [x] Haftalık / sezonluk / tüm zamanlar XP sıralaması; yönetici panelinde şikâyetler, puan geçmişi ve XP düzeltme
- [x] İşlem sonrası XP bildirimi, seviye atlama ve yeni rozet pencereleri
- [x] Katılırken minimum seviye kontrolü ve organizatörün maçı iptal etmesi
- [x] Çevrimdışı ekranı ve service worker
- [ ] Gerçek zamanlı sohbet (şimdilik 4 saniyede bir yeni mesaj sorgusu)
- [ ] Şifremi unuttum (e-posta gönderim servisi gerektirir)
- [ ] Anlık bildirim (Web Push)

## Yapay zekâ kullanımı

Projede yapay zekâ desteği kullandık. Kodun, testlerin ve belgelerin büyük bölümü **Claude** (Anthropic) ile yazıldı; bazı görevlerin tarifini hazırlarken **Antigravity** kullanıldı. Kararlar, denemeler ve ana dala alma ekibin sorumluluğundadır.

| İş | Yapay zekânın payı | Ekibin payı |
|---|---|---|
| Fikir ve kapsam | – | Problem, hedef kitle, branşlar, hangi özelliğin yapılacağı |
| Arayüz | Figma ekranlarının koda aktarılması | Figma tasarımları (Melih) |
| Oyunlaştırma | Kuralların kodlanması, kuram bağlantılarının belgeye yazılması | Hangi davranışın ödüllendirileceği ve kural değişikliklerinin onayı |
| Kod | Plan önerisi, kod ve testler | Planın onayı ya da değiştirilmesi, yerelde ve canlıda deneme, hataların bildirilmesi |
| Güvenlik incelemesi | Açıkların aranması, denenmesi ve düzeltme önerisi | Hangi önerinin uygulanacağı |
| Git | Dal adı, commit bölümleri ve mesaj önerisi | Commit, push, PR ve merge |

**Çalışma biçimi:** Önce plan istenir, onaydan sonra kod yazılır. Tip kontrolü, lint ve testlerden geçen kod yerelde denenir, ayrı bir dalda PR ile birleştirilir; her PR'da CI yeniden çalışır. Ekim, kasım ve aralık başındaki 9 commit'te yazar adı olarak doğrudan "Claude" görünür.

**Yapay zekâya verilmeyenler:** Canlı veritabanı bağlantısı, şifreler ve `.env.local` içeriği paylaşılmaz.

## Ekip ve katkı

| Kişi | Rol | Katkı |
|---|---|---|
| Eray Çocuk ([@Er4y33](https://github.com/Er4y33)) | Geliştirme, oyunlaştırma tasarımı | Aşağıdaki PR'lar, oyunlaştırma rotası, test ve yayın (Vercel, Supabase, Google Play kapalı testi) |
| Melih Atahan Akgün | UI/UX tasarım | Figma ekranları, Kasım 2026 branşa özel tasarım, geri bildirim bileşenleri, rakip analizi |

| Katkı | Kim | Nerede |
|---|---|---|
| Ekran tasarımları, renkler ve tıklanabilir prototip | Melih | [Figma](https://www.figma.com/design/Cp8Y3CEBaEeAWEdOOd1ikx/) → `src/app/globals.css`, `src/components/` |
| Branş temaları, branşa özel saha, övgü ve Maç Geçmişi tasarımı | Melih | [Kasım güncellemesi](docs/kasim-tasarim-guncellemesi.md) |
| XP bildirimi, seviye atlama ve rozet pencereleri | Melih | [#15](https://github.com/Er4y33/qadro/pull/15): `XpToast`, `LevelUpDialog`, `BadgeUnlocked` |
| Boş durum ekranları, S.O.S sayacı, maç saatleri | Melih | [#18](https://github.com/Er4y33/qadro/pull/18), [#19](https://github.com/Er4y33/qadro/pull/19), [#22](https://github.com/Er4y33/qadro/pull/22) |
| Rakip analizi ve çıkış planı | Melih | [#16](https://github.com/Er4y33/qadro/pull/16): [Rakip analizi](docs/rakip-analizi.md) |
| Oyunlaştırma rotası, maç, S.O.S, değerlendirme ve sohbet akışları | Eray | [Rota belgesi](docs/oyunlastirma-rotasi.md), `src/lib/` |
| Google Play hazırlığı: yasal sayfalar, bildirme ve engelleme, çevrimdışı ekran | Eray | [#1](https://github.com/Er4y33/qadro/pull/1), [#2](https://github.com/Er4y33/qadro/pull/2), [#3](https://github.com/Er4y33/qadro/pull/3), [#4](https://github.com/Er4y33/qadro/pull/4), [#5](https://github.com/Er4y33/qadro/pull/5) |
| Prisma, migration'lar ve Zod doğrulama | Eray | [#6](https://github.com/Er4y33/qadro/pull/6), [#7](https://github.com/Er4y33/qadro/pull/7) |
| Roller, yönetim sayfası, puan geçmişi ve rozetler | Eray | [#8](https://github.com/Er4y33/qadro/pull/8), [#9](https://github.com/Er4y33/qadro/pull/9) |
| Güvenlik incelemesi | Eray | [#10](https://github.com/Er4y33/qadro/pull/10) |
| Yönetici paneli, XP sıralaması ve demo turu düzeltmesi | Eray | [#11](https://github.com/Er4y33/qadro/pull/11), [#12](https://github.com/Er4y33/qadro/pull/12), [#13](https://github.com/Er4y33/qadro/pull/13) |
| Ödül pencerelerinin gerçek puana bağlanması, minimum seviye ve maç iptali | Eray | [#17](https://github.com/Er4y33/qadro/pull/17), [#20](https://github.com/Er4y33/qadro/pull/20) |
