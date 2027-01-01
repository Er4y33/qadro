# Qadro Web Mimarisi

> **Ders:** Web Programlama
> **Konu:** Qadro'nun web uygulaması olarak nasıl kurulduğu ve ders kavramlarının projedeki karşılıkları

Bu belge iki amaca hizmet eder: Qadro'nun web sitesi olarak **yapılabilirliğini** gösterir ve derste işlenen kavramları **projedeki somut örneklerle** açıklar.

---

## 1. Geliştirme Ortamı Kurulumu

| Araç | Ne işe yarar? | Kurulum |
|---|---|---|
| **Node.js (LTS)** | JavaScript'i tarayıcı dışında, bilgisayarda çalıştırır. Next.js bunun üzerinde çalışır | nodejs.org → LTS sürümü |
| **npm** | Paket yöneticisi. Node.js ile birlikte gelir | – |
| **Git** | Sürüm kontrolü | git-scm.com |
| **VS Code** | Kod editörü | code.visualstudio.com |

Kurulumu kontrol etmek için:

```bash
node -v     # örn. v22.x
npm -v
git --version
```

Projeyi çalıştırmak için:

```bash
git clone https://github.com/Er4y33/qadro.git
cd qadro
npm install      # package.json'daki paketleri indirir
npm run dev      # geliştirme sunucusu: http://localhost:3000
npm run build    # yayın için derleme
```

---

## 2. HTTP: Tarayıcı ve Sunucu Nasıl Konuşur?

**HTTP (HyperText Transfer Protocol)**, tarayıcı (istemci) ile sunucu arasındaki **istek–yanıt** protokolüdür.

```
Tarayıcı (istemci)                     Sunucu (Next.js / Vercel)
     │  GET /mac/cuma-aksami-hali-saha       │
     │ ────────────────────────────────────► │
     │                                       │  Sayfayı üretir
     │  200 OK + HTML                        │
     │ ◄──────────────────────────────────── │
```

**Ders notuna küçük bir ek:** HTTP/1.1 **metin tabanlıdır**; istekler okunabilir satırlardan oluşur. Ancak günümüzde yaygın olan **HTTP/2 ve HTTP/3 ikili (binary)** çerçeveler kullanır. Anlam aynı kalır, sadece iletim biçimi değişir.

**Hypertext**, başka belgelere **bağlantı** (link) içeren metindir. Görsel, ses ve video gibi öğeleri de kapsayan genişletilmiş haline **hypermedia** denir.

### HTTP Durum Kodları

| Aralık | Anlamı | Qadro'daki örnek |
|---|---|---|
| **1xx** | Bilgilendirme | Doğrudan kullanılmıyor |
| **2xx** | Başarılı | `200 OK`: sayfa açıldı · `201 Created`: yeni maç oluşturuldu · `204 No Content`: maçtan ayrıldın |
| **3xx** | Yönlendirme (kaynak taşındı) | `307`: giriş yapmamış ziyaretçi `/hosgeldin` ekranına yönlendirilir (`src/middleware.ts`; `/gizlilik`, `/hesap-sil`, `/kosullar`, `/offline`, `/sw.js` ve `/.well-known` bu yönlendirmeden muaf) |
| **4xx** | **İstemci** hatası | `400`: eksik/hatalı form · `404`: olmayan bir maç · `409`: maç dolu, zaten kadrodasın ya da e-posta kayıtlı · `401`: giriş yapılmamış ya da şifre hatalı · `403`: giriş var ama yetki yok (oynamadığın maçı değerlendirmek) |
| **5xx** | Sunucu hatası | `500`: sunucuda beklenmeyen hata |

**Not:** Ders notunda 4xx "işlemci hatası" olarak geçiyor. Doğrusu **istemci (client) hatası**: isteği gönderen tarafın hatası, örneğin yanlış adres ya da eksik yetki.

**Projede görmek için:** `npm run dev` çalışırken terminalde her isteğin kodu yazar:

```
GET /profil 200 in 61ms
```

Olmayan bir adres denenirse, örneğin `/mac/olmayan-mac`, Next.js `notFound()` fonksiyonuyla **404** döner (`src/app/mac/[id]/page.tsx`).

---

## 3. Statik ve Dinamik Web

| | Statik | Dinamik |
|---|---|---|
| **Ne zaman üretilir?** | Önceden, bir kez | Her istekte, kişiye veya veriye göre |
| **Hız** | Çok hızlı | Daha yavaş |
| **Esneklik** | Herkese aynı içerik | Kişiye özel içerik |
| **Karmaşıklık** | Basit | Daha karmaşık |
| **Qadro'da** | Giriş, tanıtım, saha sayfaları | Ana sayfa, maç detayı, keşfet (veritabanından) |

Qadro **ikisini birlikte** kullanır. Next.js her sayfa için ayrı strateji seçmeye izin verir.

---

## 4. Render Stratejileri

| Strateji | Açılımı | Nerede, ne zaman üretilir? | Qadro'daki sayfa | Koddaki karşılığı |
|---|---|---|---|---|
| **SSG** | Static Site Generation | Sunucuda, **build anında** bir kez | `/giris`, `/hosgeldin`, `/saha/[id]`, `/gizlilik`, `/hesap-sil`, `/kosullar`, `/offline` | Varsayılan; dinamik sayfalarda `generateStaticParams()` |
| **SSR** | Server-Side Rendering | Sunucuda, **her istekte** | `/`, `/mac/[id]`, `/sohbetler`, `/profil`, `/profil/gecmis`, `/takimlar`, `/oyuncu/[id]`, `/bildirimler`, `/olcum`, `/yonetim/*`: hep güncel veri | `export const dynamic = "force-dynamic"` |
| **CSR** | Client-Side Rendering | **Tarayıcıda**, JavaScript ile | Maç oluşturma formu, harita, Filtreler, sohbet odasındaki yeni mesaj sorgusu | Dosyanın başında `"use client"` |
| **ISR** | Incremental Static Regeneration | Statik, belirli aralıklarla **arka planda yenilenir** | `/siralama`: Şehrin En İyileri (sorgu en fazla 5 dakikada bir çalışır, "Sen" satırı ve XP sıralaması tarayıcıda okunur) | `export const revalidate = 300` |

Build çıktısında hangi sayfanın hangi stratejiyle üretildiği görülür:

```
○  (Static)   prerendered as static content       → SSG
●  (SSG)      prerendered as static HTML           → generateStaticParams
ƒ  (Dynamic)  server-rendered on demand            → SSR
```

### Sunucu ve İstemci Bileşenleri

Next.js'te bileşenler **varsayılan olarak sunucuda** çalışır ve tarayıcıya hazır HTML gönderir. Etkileşim gerektiren küçük parçalar (`useState`, `onClick`) `"use client"` ile işaretlenir.

| Sunucu bileşeni | İstemci bileşeni |
|---|---|
| `src/app/mac/[id]/page.tsx` (maç detayı) | `src/components/LineupPicker.tsx` (bölge seçimi) |
| `src/app/(tabs)/profil/page.tsx` (profil) | `src/components/BadgeGrid.tsx` (rozete dokunma) |
| `src/app/(tabs)/page.tsx` (ana sayfa) | `src/components/MatchFeed.tsx` (spor filtresi) |

Bu ayrım sayesinde tarayıcıya yalnızca gereken JavaScript gönderilir.

---

### Responsive (duyarlı) tasarım

Aynı kod, ekran genişliğine göre farklı düzen üretir. Tailwind'in kırılım noktaları CSS **media query**'lerine dönüşür:
`lg:grid-cols-2` → `@media (width >= 1024px) { grid-template-columns: repeat(2, …) }`.

| Ekran | Genişlik | Düzen |
|---|---|---|
| Telefon | < 1024px | 430px tek kolon, altta sekme menüsü (`BottomNav`), eylem düğmeleri ekranın altına sabit |
| Masaüstü (`lg`) | ≥ 1024px | Solda kenar menü (`DesktopNav`), maç kartları iki sütun, maç detayı ve profil iki kolon, giriş ekranı bölünmüş |
| Geniş masaüstü (`xl`) | ≥ 1280px | Ana sayfada sağda harita ve özet kartları |

Odaklı akışlar (maç oluşturma, değerlendirme, sohbet, S.O.S) masaüstünde de ortada dar bir kolonda kalır; uzun formlar geniş ekranda okunmaz hale gelmesin diye bilinçli bir tercih (`FocusColumn`, `src/components/AppFrame.tsx`).

Kök düzen kullanıcı bilgisini sunucuda okumaz (kenar menüdeki ad istemcide `/api/auth/me` ile alınır). Okusaydı çerez okuması tüm siteyi dinamik yapar, `/giris` (SSG) ve `/siralama` (ISR) gibi sayfaların statik üretimi bozulurdu.

---

### Testler ve sürekli entegrasyon (CI)

`npm test` 138 testi çalıştırır (Vitest). Oyun kuralları saf fonksiyon olarak yazıldığı için (`src/lib/gamification.ts`) doğrudan test edilir. Veritabanı senaryoları ise bellekte açılan PGlite üzerinde koşar; gerçek veritabanına dokunmaz.

| Test edilen kural | Neden önemli |
|---|---|
| Kontenjan dolunca katılma reddedilir | Aynı yere iki kişinin girmesi engellenir (`409`) |
| Tek kişinin "Gelmedi" oyu yetmez | Kötüye kullanıma karşı oyunlaştırma kuralı |
| Oynamadığın maçı değerlendiremezsin | Yetkilendirme (`403`) |
| S.O.S çağrısını yalnızca bir kişi kabul eder | Eşzamanlılık |
| İşlemin ortasında hata olursa her şey geri alınır | Transaction (ya hepsi ya hiçbiri) |
| Kadroda olmayan takım sohbetini okuyamaz | Yetkilendirme (`403`) |
| 5 hatalı şifre denemesinden sonra giriş kilitlenir | Kaba kuvvet saldırısına karşı (`429`) |
| Onaylı katılımda istekleri yalnızca organizatör yönetir | Yetkilendirme (`403`) |
| Filtrelerde "bugün" Türkiye saatine göre hesaplanır | Saat dilimi hatası (UTC'de gece yarısı) |
| Basketbol maçında futbol övgüsü verilemez | Branşa özel kural (`400`) |
| Takıma yalnızca birlikte oynanan oyuncu eklenir; davetli sohbeti görür, davetsiz göremez | Spam engeli ve yetkilendirme (`400`, `403`) |

GitHub Actions her push'ta lint → tip kontrolü → test → build adımlarını çalıştırır. Bir adım başarısız olursa GitHub'da kırmızı işaret görünür.

---

## 5. Neden Next.js?

| Ders gereksinimi | Next.js'teki karşılığı |
|---|---|
| Node.js | Next.js, Node.js üzerinde çalışır |
| SSG / SSR / CSR / ISR | Dördü de yerleşik; sayfa bazında seçilir |
| HTTP ve sunucu tarafı | API rotaları aynı projede yazılabilir (`app/api/.../route.ts`) |
| Ücretsiz yayın | Vercel, Next.js'i geliştiren şirket; GitHub'a bağlanınca otomatik yayın |
| Dashboard | Web arayüzü ve sunucu tarafı aynı projede |

**Değerlendirilen alternatif:** Expo (React Native). Gerçek mobil uygulama için güçlü, ancak ISR desteği yok ve SSR/SSG kısıtlı. Mobil sürüm ileride aynı veritabanını kullanarak Expo ile yapılabilir. Şimdilik Qadro **PWA** olarak telefona kurulabiliyor (`src/app/manifest.ts`).

---

## 6. Yayın: GitHub → Vercel

```
git push  ──►  GitHub (Er4y33/qadro)  ──►  Vercel  ──►  canlı site
                                            │
                                            └─ her push'ta otomatik build + yayın
```

1. vercel.com'a GitHub hesabıyla giriş yapılır.
2. **Add New → Project** ile `qadro` reposu seçilir.
3. Vercel projenin Next.js olduğunu otomatik algılar, **Deploy** yeterlidir.

---

## 7. Veritabanı ve REST API

### Veritabanı

| Ortam | Veritabanı | Kurulum |
|---|---|---|
| Geliştirme (`npm run dev`) | **PGlite**: WebAssembly ile çalışan gömülü PostgreSQL. Veriler `.qadro-db/` klasöründe | Gerekmez |
| Canlı (Vercel) | **Supabase** (PostgreSQL) | `DATABASE_URL` ya da `POSTGRES_URL` ortam değişkeni |

İkisinde de **aynı SQL** çalışır (`src/lib/db/`). Boşsa örnek veri eklenir.

### Prisma ve migration'lar (Hafta 11)

Şemanın tek kaynağı **Prisma**'dır: modeller `prisma/schema.prisma`'da, her değişiklik `prisma/migrations/` altında sıralı bir SQL dosyasıdır.

| Adım | Ne olur |
|---|---|
| Şema değişikliği | `prisma/schema.prisma` düzenlenir → `npm run db:migrate` yeni migration dosyasını üretir |
| Canlıya çıkış (Vercel) | `npm run build` önce `scripts/migrate.ts` çalıştırır → `prisma migrate deploy` yalnızca uygulanmamış migration'ları uygular. Build bitmeden yeni sürüm yayına çıkmaz |
| İlk geçiş (baseline) | Canlı veritabanı Prisma'dan önce kurulduğu için ilk build'de `0_init` "uygulanmış" diye işaretlenir (`migrate resolve`); mevcut veriye dokunulmaz |
| Yerel ve testler (PGlite) | Prisma CLI gömülü veritabanına bağlanamadığı için aynı SQL dosyaları `src/lib/db/migrations.ts` ile sırayla uygulanır |
| Örnek veri | `prisma/seed.ts` (`npm run db:seed`); uygulama açılırken de aynı seed fonksiyonları çalışır |
| ER diyagramı | `npm run er` → [docs/er-diyagrami.md](er-diyagrami.md) (şemadan otomatik) |

Eskiden şema `src/lib/db/schema.ts` içinde tek bir SQL metniydi ve her soğuk başlangıçta kontrol ediliyordu. Artık şema değişiklikleri sürümlü, geri izlenebilir ve yalnızca dağıtım sırasında uygulanıyor. Prisma'nın şemada gösteremediği kurallar (CHECK kısıtları, ifade indeksi, RLS) migration SQL'inde durur. Uygulama kodu şimdilik SQL sorgularıyla çalışıyor; veri katmanı sonraki haftalarda Prisma Client'a taşınacak.

| Tablo | İçerik |
|---|---|
| `players` | Oyuncular |
| `matches` | Maçlar (branş, format, tarih, kontenjan, ücret, gizlilik) |
| `match_participants` | Kim hangi maçta, sahada hangi bölgede |
| `match_reviews` | Maç sonu oyları: kim, kimi, geldi mi, geç kaldı mı, hangi övgüyü verdi |
| `match_mvp_votes` | Maçın Oyuncusu oyları |
| `sos_calls` | Eksik oyuncu çağrıları |
| `join_requests` | Onaylı katılımlı maçlara gelen istekler (`pending` / `approved` / `declined`) |
| `messages`, `chat_reads` | Takım sohbeti mesajları ve her oyuncunun en son gördüğü mesaj (okunmamış sayısı) |
| `sessions`, `login_attempts` | Oturumlar (anahtarın özeti) ve hatalı giriş denemeleri |
| `teams`, `team_members`, `match_invites` | Takımlar (kayıtlı kadrolar), üyeleri ve takımla gönderilen maç davetleri |
| `reports`, `blocks` | Oyuncu/mesaj bildirimleri (sebep, açıklama) ve engellemeler; `players.terms_accepted_at` Kullanım Koşulları onayı |
| `user_events` | Kullanıcı davranışları: `match_created`, `match_joined`, `message_sent`… → **dashboard** |
| `xp_transactions` | Puan geçmişi: kazanılan her XP bir satır (eylem, miktar, maç, tarih). Aynı kazanç iki kez yazılamaz |
| `badges`, `user_badges` | Rozet tanımları (istatistik + hedef) ve kazanılan rozetler; `players.role` oyuncu / yönetici rolü |

**Eşzamanlılık:** Son boş yere iki kişi aynı anda tıklarsa ikisi de girmesin diye katılma bir **işlem (transaction)** içinde yapılır ve maç satırı `SELECT … FOR UPDATE` ile kilitlenir (`src/lib/matches.ts → joinMatch`). İkinci istek birincinin bitmesini bekler, güncel kayıt sayısını görür ve `409 Conflict` alır. Maç sonu oyları da tek işlemde kaydedilir: ortada hata olursa hiçbiri kaydedilmez (`src/lib/reviews.ts`). İşlem desteği `src/lib/db/index.ts → transaction()` içinde, iki sürücü için de (PGlite ve postgres.js) aynı arayüzle yazıldı.

### Puan geçmişi ve rozetler (Aralık 2026)

Eskiden XP hiçbir yere yazılmıyor, her sayfada oylardan yeniden hesaplanıyordu. Artık kazanılan her XP `xp_transactions` tablosunda bir satırdır (`src/lib/xp.ts`); profil, seviye ve sezon sıralaması bu satırları toplar.

| Konu | Nasıl |
|---|---|
| Ne zaman yazılır | Değerlendirme gönderilince o maçın XP'si, S.O.S kabul edilince 40 XP. İkisi de asıl kayıtla **aynı transaction** içinde: ya hepsi kaydedilir ya hiçbiri |
| Aynı puan iki kez yazılamaz | `UNIQUE (player_id, action, ref_key)` + `ON CONFLICT DO NOTHING`. `ref_key` = `match:<maç id>`; her eylem bir maçta en fazla bir kez puan getirir |
| Aynı anda gelen oylar | Maç satırı `FOR UPDATE` ile kilitlenir. Kilit olmasaydı 2. ve 3. oy birbirini görmez, ikisi de "henüz 3 oy yok" der ve XP hiç yazılmazdı |
| Karar değişirse | 3 oyla "Geldi" sayılan oyuncu sonraki oylarla "Gelmedi"ye dönerse maç XP'si silinir; MVP'lik eşitlenirse MVP XP'si de |
| Tarih | `created_at` kaydın değil kazancın tarihidir (maçın başlama saati). Sezon sıralaması bu tarihe bakar |
| Eski maçlar | `backfillXp` sunucu açılırken eksik satırları tamamlar. Yalnızca ekler, silmez; tekrar çalışması zararsızdır |
| Rozetler | Tanımlar `badges` tablosundan okunur; hedefe ulaşılınca `user_badges`'e yazılır ve kalıcıdır. Yönetici panelinden eklenen rozet kod değişmeden çalışır |

**Eski maçlar neden SQL migration ile aktarılmadı?** Migration, "en az 3 oy ve çoğunluk" gibi kuralları SQL'de ikinci kez yazmayı gerektirirdi. `backfillXp` ise `gamification.ts`'teki aynı kuralları kullanır. Ayrıca önizleme ve canlı sürüm aynı veritabanını kullanırsa, eski sürümün bu arada kaydettiği oylar da sonraki açılışta tamamlanır.

**Kapatılan açık:** S.O.S çağrısını kabul edip maçtan ayrılan oyuncu, yeni çağrıyı tekrar kabul ederek her turda +40 XP alabiliyordu. Artık bir maçtan S.O.S puanı bir kez alınır; "Kurtarıcı" ilerlemesi de farklı maçları sayar.

**Ödül özeti (`src/lib/rewards.ts`):** Değerlendirme ve S.O.S uçlarının yanıtı `{ xp, totalXp, level, levelUp, newBadges }` alanlarını içerir. Arayüzde `RewardFeedback` bu özeti sırayla gösterir: XP bildirimi, seviye atlama, yeni rozetler.

### REST API

| Metot ve adres | Ne yapar | Yanıtlar |
|---|---|---|
| `GET /api/matches` | Maç listesi | `200` |
| `POST /api/matches` | Maç oluşturur; gövdede `teamId` varsa takımın üyelerine davet gider (yanıtta `invited`) | `201` + `Location` başlığı · `400` doğrulama hatası |
| `GET /api/matches/[id]` | Tek maç (kadronun adlarıyla; giriş gerekir) | `200` · `401` · `404` |
| `DELETE /api/matches/[id]` | Organizatör, başlamamış maçı iptal eder; kadro, bekleyen istekler ve davetliler bildirim alır, S.O.S puanı geri alınır | `204` · `401` · `403` organizatör değilsin · `404` · `409` maç başladı |
| `POST /api/matches/[id]/participants` | Maça katılır; onaylı katılımlı maçta istek gönderir | `201` kadrodasın · `202 Accepted` istek organizatöre iletildi · `403` organizatör seni engelledi / seviyen yetmiyor · `404` · `409` başlamış / dolu / zaten kadroda / isteğin zaten var |
| `DELETE /api/matches/[id]/participants` | Maçtan ayrılır ya da bekleyen isteği geri çeker; `?player=<id>` ile organizatör birini kadrodan çıkarır | `204` · `403` · `404` · `409` maç başladı / organizatör ayrılamaz |
| `GET /api/matches/[id]/requests` | Bekleyen istekler, her oyuncunun güvenilirliğiyle | `200` · `401` · `403` organizatör değilsin · `404` |
| `PATCH /api/matches/[id]/requests/[playerId]` | İsteği onaylar ya da reddeder `{ decision }` | `200` · `400` · `403` · `404` · `409` kadro dolu |
| `GET /api/matches/[id]/messages?after=<id>` | Takım sohbeti mesajları (yalnızca yeniler) | `200` · `401` · `403` kadroda değilsin · `404` |
| `POST /api/matches/[id]/messages` | Mesaj gönderir `{ body }` | `201` · `400` boş / 500 karakterden uzun · `403` kadroda değilsin / koşullar kabul edilmedi · `404` |
| `POST /api/reports` | Oyuncuyu `{ targetId }` ya da mesajı `{ messageId }` bildirir, `reason` zorunlu | `201` · `400` · `401` · `403` sohbeti göremiyorsun · `404` · `409` zaten bildirdin |
| `POST /api/blocks` · `DELETE /api/blocks?player=<id>` | Oyuncuyu engeller · engeli kaldırır | `201` / `204` · `400` · `401` · `404` |
| `POST /api/auth/terms` | Kullanım Koşulları'nı kabul eder (kayıt onayından önce açılmış hesaplar için) | `204` · `401` |
| `GET /api/notifications` · `POST /api/notifications` | Bildirimler · tümünü okundu işaretle | `200` · `204` · `401` |
| `POST /api/share` | Paylaşımı olay günlüğüne yazar | `204` |
| `POST /api/auth/register` | Kayıt olur, oturum açar; `acceptTerms: true` zorunlu | `201` + `Set-Cookie` · `400` (koşullar kabul edilmedi dahil) · `409` e-posta kayıtlı |
| `POST /api/auth/login` | Giriş yapar | `200` + `Set-Cookie` · `400` e-posta ya da şifre boş · `401` e-posta ya da şifre hatalı · `429 Too Many Requests` + `Retry-After` |
| `POST /api/auth/logout` | Çıkış yapar | `204` |
| `GET /api/auth/me` | Giriş yapan oyuncu | `200` · `401` |
| `PATCH /api/auth/me` · `DELETE /api/auth/me` | Ad değiştirir · hesabı siler (anonimleştirir) | `200` / `204` · `400` · `401` · `403` demo hesabı · `429` |
| `POST /api/auth/password` | Şifre değiştirir, diğer cihazlardaki oturumları kapatır | `200` · `400` · `401` mevcut şifre hatalı · `403` · `429` |
| `POST /api/matches/[id]/reviews` | Maç sonu "Takımı Değerlendir" (isteğe bağlı `mvpId`: Maçın Oyuncusu oyu); yanıtta ödül özeti | `201` · `400` · `401` · `403` bu maçta oynamadın · `404` · `409` maç oynanmadı / zaten değerlendirdin |
| `GET /api/sos` | Giriş yapan oyuncuya açık S.O.S çağrıları | `200` · `401` |
| `POST /api/sos` | S.O.S çağrısı başlatır `{ matchId, position }` | `201` · `400` · `401` · `403` kadroda değilsin / onaylı maçta organizatör değilsin · `404` · `409` kadro tam / açık çağrı var |
| `POST /api/sos/[id]/answer` | Çağrıyı kabul eder, kadroya katılır; yanıtta ödül özeti | `201` · `401` · `403` organizatör seni engelledi · `404` · `409` başkası yanıtladı / maç doldu |
| `GET /api/teams` · `POST /api/teams` | Üyesi olduğun takımlar · takım kaydet `{ name, sport, memberIds }` (aynı iş formda Server Action ile de yapılır) | `200` · `201` · `400` doğrulama hatası / birlikte oynamadığın oyuncu · `401` |
| `DELETE /api/teams/[id]` | Takımı siler (yalnızca kurucu) | `204` · `403` · `404` |
| `GET /api/season?period=week\|season\|all` | Haftanın, sezonun (varsayılan) ya da tüm zamanların XP sıralaması: ilk 10, giriş yapan oyuncunun satırı (`me`) ve bir üst hedefe kalan XP (`goal`) | `200` · `400` bilinmeyen dönem |
| `GET /api/badges` | Rozet listesi (oyuncu aktifleri, yönetici hepsini görür) | `200` · `401` |
| `POST /api/badges` | Rozet ekler (yalnızca yönetici) | `201` + `Location` · `400` · `401` · `403` · `409` kimlik kullanılıyor |
| `PATCH /api/badges/[id]` · `DELETE /api/badges/[id]` | Rozeti günceller · siler (kazanılmış rozet silinmez, pasifleştirilir) | `200` · `204` · `400` · `401` · `403` · `404` · `409` |
| `POST /api/demo/start` | Demo maçlarını yeniden kurar, demo oyuncusu olarak oturum açar | `201` + `Set-Cookie` |
| `GET /api/health` | Uygulama ve veritabanı durumu (`postgres` = Supabase, `pglite` = gömülü) | `200` · `503` veritabanına ulaşılamıyor |

Denemek için (sunucu açıkken):

```bash
curl -i http://localhost:3000/api/matches/olmayan-mac          # 404
curl -i -X POST http://localhost:3000/api/matches/elbistan-basket/participants   # 201, ikinci kez 409
```

Tarayıcıda F12 → **Network** sekmesinde de "Maça Katıl" dendiğinde giden `POST` isteği ve dönen `201` görülebilir.

Maç uç noktaları giriş ister; çerez yoksa `401 Unauthorized` döner.

### Girdi doğrulama (Zod) ve tek biçimli hata yanıtı (Hafta 11)

Bir isteğin sunucudaki yolu:

| Katman | Dosya | Görevi |
|---|---|---|
| Middleware | `src/middleware.ts` | Hızlı ön kontrol: giriş yapmamış ziyaretçiyi sayfalardan `/hosgeldin`'e yönlendirir. API'ye dokunmaz; her uç kendi `401`'ini verir |
| Route Handler / Server Action | `src/app/api/**/route.ts`, `src/app/(tabs)/takimlar/actions.ts` | Gövdeyi okur, **Zod** şemasıyla doğrular, oturuma bakar |
| İş kuralı ve veri | `src/lib/*.ts` (`server-only`) | Yalnızca doğrulanmış veriyle çalışır; HTTP'den habersizdir. Aynı fonksiyonu hem API hem Server Action çağırır |

- **Şemalar tek dosyada:** `src/lib/schemas.ts`. Örnek: `TeamSchema`, `CreateMatchSchema` (branş–format ve branş–saha uyumu, geçmiş tarih gibi birden çok alana bakan kurallar `superRefine` ile), `RegisterSchema`, `ReviewsSchema`, `ReportSchema`. Şema yalnızca biçimi denetler; "birlikte oynadın mı?", "maç dolu mu?" gibi veritabanı gerektiren kurallar `src/lib`'de kalır.
- **Gövde okuma:** `parseBody(request, Şema)` (`src/lib/api.ts`) bozuk JSON'da `400 "İstek gövdesi geçerli JSON olmalı."`, nesne olmayan JSON'da (`"metin"`, `[ ]`) yine `400` döner. Eskiden bozuk JSON sessizce `{}` sayılıyordu.
- **Tek hata biçimi:** bütün hata yanıtları `apiError()` ile üretilir:

  ```json
  { "error": "Takım adı 2–40 karakter olmalı.",
    "fields": { "name": ["Takım adı 2–40 karakter olmalı."], "memberIds": ["Takıma en az bir oyuncu ekle."] } }
  ```

  `error` her hata yanıtında var (istemci yalnızca bunu göstererek çalışabilir); `fields` yalnızca doğrulama hatalarında (`400`) gelir ve formlar mesajı ilgili alanın altında gösterir (`src/lib/api-errors.ts`). Eskiden doğrulama hataları `{ errors: [...] }`, diğerleri `{ error }` biçimindeydi.
- **Türkçe mesajlar:** şemalardaki mesajlar Türkçe yazıldı; özel mesaj yazılmayan durumlar için Zod'un Türkçe dil paketi açık (`z.config(z.locales.tr())`).
- **Sayılar:** formdan ve sorgu parametresinden her şey metin gelir; `z.coerce.number()` `"150"`'yi `150`'ye çevirir, `12.5` gibi ondalıklı ücreti `int()` reddeder.

**Ders notundan farklar:** Ders notunda hata biçimi `{ hata: { mesaj, ayrinti } }`. Qadro'nun kodu İngilizce adlandırıldığı ve 11 istemci bileşeni zaten `error` alanını okuduğu için aynı fikir `{ error, fields }` adlarıyla uygulandı. Ders notundaki `proxy.ts`, Next.js 16'nın adıdır; Qadro Next.js 15'te olduğu için aynı dosyanın adı `middleware.ts`.

### Server Action: takım kaydetme formu

`Takımlarım → Yeni Takım Kaydet` formu bir **Server Action**'a bağlı ve `useActionState` ile çalışır:

| Parça | Dosya |
|---|---|
| Action (`"use server"`) | `src/app/(tabs)/takimlar/actions.ts` → `createTeamAction(öncekiDurum, formData)` |
| Form (istemci bileşeni) | `src/components/TeamManager.tsx` → `useActionState(createTeamAction, {})` |

- Düğmelerle seçilen branş ve oyuncular forma gizli alan (`<input type="hidden">`) olarak eklenir; seçilen her oyuncu `memberIds` adıyla bir kez gelir (`formData.getAll`).
- Doğrulama başarısızsa action `{ fields }` döndürür; hata takım adının ve oyuncu listesinin altında görünür. Yazılan ad ve seçimler state'te durduğu için kaybolmaz.
- Kayıt başarılıysa `revalidatePath("/takimlar")` listeyi sunucudan yeniden çizer; ayrıca `fetch` ya da `router.refresh()` gerekmez. Form kapanır.
- Server Action dışarıdan da çağrılabilen herkese açık bir uçtur: oturum ve doğrulama action'ın içinde yapılır. "Kaydet" düğmesi artık geçersiz formda devre dışı bırakılmıyor; kuralı sunucu uyguluyor ve hatayı gösteriyor.
- Aynı işi yapan `POST /api/teams` duruyor: ikisi de `TeamSchema` ile doğrular ve `createTeam` fonksiyonunu çağırır.

### Kimlik doğrulama (kayıt ve giriş)

Hazır bir servis yerine kendimiz yazdık; böylece derste işlenen HTTP kavramları kodda doğrudan görülür (`src/lib/auth.ts`).

```
Tarayıcı                                   Sunucu
   │ POST /api/auth/login {email, şifre}     │
   │ ──────────────────────────────────────► │ şifreyi scrypt özetiyle karşılaştırır
   │ 200 OK                                  │
   │ Set-Cookie: qadro_session=…; HttpOnly   │ rastgele oturum anahtarı üretir
   │ ◄────────────────────────────────────── │ (veritabanında yalnızca SHA-256 özeti)
   │                                         │
   │ GET /profil                             │
   │ Cookie: qadro_session=…                 │ çerezden oyuncuyu bulur
   │ ──────────────────────────────────────► │
```

| Güvenlik önlemi | Neden |
|---|---|
| Şifreler **scrypt** + rastgele tuz ile özetlenir | Veritabanı sızsa bile şifreler okunamaz |
| Çerez **HttpOnly**, **SameSite=Lax**, canlıda **Secure** | JavaScript çereze erişemez (XSS), başka siteden istekle kullanılamaz (CSRF), yalnızca HTTPS'te gider |
| Veritabanında oturum anahtarının yalnızca **özeti** | Sızıntıda oturumlar çalınamaz |
| Hatalı girişte "e-posta **ya da** şifre hatalı" | Hangi e-postaların kayıtlı olduğu tahmin edilemez |
| Şifre karşılaştırması `timingSafeEqual` ile | Yanıt süresinden bilgi sızmaz |
| 15 dakikada aynı e-postaya 5, aynı IP'den 20 hatalı deneme sınırı (`429`) | Kaba kuvvetle şifre denemeyi durdurur (`login_attempts` tablosu) |
| Şifre değişince diğer oturumlar kapanır | Şifre çalındıysa saldırganın açık oturumu düşer |
| Hesap silme = anonimleştirme | E-posta ve şifre silinir; geçmiş maç kayıtları takım arkadaşlarının istatistiği bozulmasın diye "Silinmiş Oyuncu" olarak kalır |
| Süresi dolan oturumlar her yeni girişte silinir | Tablo şişmez |

**Demo hesabı:** Giriş ekranındaki "Demo hesabıyla dene" düğmesi, Figma tasarımındaki örnek oyuncu (Atahan) olarak giriş yapar. Hoca ve ekip kayıt olmadan uygulamayı deneyebilir.

### Roller ve yetki (Aralık 2026)

Ara kontrol için en az iki rol istendi. `players.role` sütunu (`PLAYER` / `ADMIN`) migration ile zaten vardı; bu sürümde kullanılmaya başlandı.

```
İstek ──► middleware (iyimser: çerez yoksa /hosgeldin)
            │
            ▼
   Sayfa / Route Handler / Server Action
            │  getViewer(): çerez → sessions → players (rol buradan)
            ▼
   requireAdmin()        → oyuncuya 404 (sayfanın varlığı da gizli)
   requireApiRole("ADMIN")   → 401 giriş yok · 403 rol yetmiyor
   requireActionRole("ADMIN")→ formda "Bu işlem için yetkin yok."
```

| Karar | Neden |
|---|---|
| Rol çerezde değil, her istekte veritabanından okunur | Bir hesabın rolü geri alınırsa hemen geçerli olur; çerezle oynanarak rol yükseltilemez |
| Middleware'e güvenilmez, her uç kendi kontrolünü yapar | Server Action ve API dışarıdan doğrudan çağrılabilir |
| Yönetici sayfası oyuncuya `404` döner | Yönetim adresinin varlığı da açığa çıkmaz |
| Demo hesapları ortam değişkenlerinden kurulur | Şifre koda ve depoya yazılmaz; seed tekrar çalışınca hesap değişmez |
| Demo kısıtları e-postaya değil hesap kimliğine bağlı (`src/lib/demo-ids.ts`) | Demo hesabına e-posta verilince bile ad/şifre değiştirme ve silme kapalı kalır |
| Kazanılmış rozet silinemez (`409`), pasifleştirilir | Oyuncuların kazandığı rozet geçmişi bozulmaz |

**Yönetim sayfası (`/yonetim`):** Rozetleri listeler; hedefi satır içinde değiştirme, pasifleştirme, silme ve yeni rozet formu vardır. Form Server Action + `useActionState` ile çalışır; hata olursa yazılanlar korunur ve alan alan Zod mesajı gösterilir.

**Puan geçmişi ve XP düzeltme (`/yonetim/puanlar`, `src/lib/xp-admin.ts`):** Yönetici oyuncunun son 50 puan kaydını görür ve sebep yazarak -500 ile 500 arasında XP ekler ya da siler.

| Kural | Nasıl |
|---|---|
| Geçmiş değiştirilmez | Eski satır güncellenmez ya da silinmez; `action = 'adjustment'` olan yeni bir satır eklenir |
| Kim, neden | Yönetici ve sebep aynı transaction içinde `user_events` tablosuna yazılır (`xp_adjusted`) |
| Çift gönderim | Formun tek kullanımlık numarası `ref_key` olur (`admin:<uuid>`); aynı form ikinci kez puan yazmaz |
| Toplam eksiye düşmez | Oyuncu satırı `FOR UPDATE` ile kilitlenir, toplam kilitten sonra hesaplanır |
| Yetki | Server Action rolü yeniden kontrol eder; yönetici kendi puanını düzeltemez |

### Dashboard: kullanıcı davranışı takibi (`/panel`)

Profil → **Kullanıcı Davranışı Paneli**. Tüm sayılar `user_events` tablosundan SQL ile hesaplanır (`src/lib/dashboard.ts`), sayfa her açılışta güncel üretilir (SSR).

| Bölüm | Soru | SQL'deki karşılığı |
|---|---|---|
| Özet kartları | Kaç kayıtlı kullanıcı, kaçı son 7 günde aktif, maçlar ne kadar dolu? | `count(DISTINCT player_id)`, ortalama `katılımcı / kontenjan` |
| Günlük etkinlik | Kullanım artıyor mu? | `generate_series` ile son 14 gün; olay olmayan günler 0 |
| Dönüşüm hunisi | Kayıt olanlar gerçekten oynuyor mu? | Kayıt → başkasının maçına katılan → maç organize eden |
| Olay türleri | Kullanıcılar en çok ne yapıyor? | `GROUP BY type` |
| Branşlar | Hangi sporda maç açılıyor, hangisi doluyor? | `GROUP BY sport` + ortalama doluluk |

**Oyunlaştırma bağlantısı:** Huni ve doluluk oranı, D6 çerçevesindeki iş hedefinin (maçların dolması, oyuncuların gelmesi) ölçüsüdür. Oyun mekaniklerinin (XP, başarım, S.O.S) işe yarayıp yaramadığı bu panelden izlenir.

### Takım sohbeti: neden WebSocket değil?

Sohbet odası ilk mesajları sunucuda okur (SSR), sonra tarayıcı 4 saniyede bir `GET …/messages?after=<son id>` ile yalnızca yeni mesajları sorar (**polling**). Sekme arka plandayken sorgu yapılmaz.

| Seçenek | Artı | Eksi |
|---|---|---|
| **Polling (seçilen)** | Ek servis gerektirmez, Vercel'in sunucusuz yapısıyla uyumlu, düz REST | En fazla 4 saniye gecikme, boşuna sorgular |
| WebSocket / Supabase Realtime | Anlık | Sunucusuz ortamda açık bağlantı tutulamaz; ek servis ve yetkilendirme (RLS politikaları) gerekir |

Maç kadrosu sohbeti için birkaç saniyelik gecikme kabul edilebilir; gerçek zamanlı sürüm yol haritasında.

### Kullanıcı içeriği güvenliği: bildirme ve engelleme (Aralık 2026)

Google Play, sohbet gibi kullanıcı içeriği (UGC) olan uygulamalardan üç şey ister: kayıtta kabul edilen **kullanım koşulları**, uygulama içinden **bildirme** ve **engelleme**. Kurallar `src/lib/safety.ts` içinde:

| Kural | Nasıl |
|---|---|
| Koşullar kabul edilmeden içerik üretilemez | Kayıt formunda onay kutusu; API `acceptTerms: true` olmadan `400` verir. Önceden açılmış hesaplar sohbete ilk yazışta kabul eder (`403` + onay kutusu) |
| Bildirme | Sohbette mesajın altındaki **Bildir**, profilde ⋯ → **Oyuncuyu bildir**. Aynı şey iki kez bildirilemez (benzersiz indeks) |
| Otomatik gizleme | Yönetici şikâyetleri `/yonetim/sikayetler` sayfasında görür (sohbetin tamamı değil, yalnızca şikâyet edilen mesaj). Bir oyuncu **3 farklı kişiden** bildirim alırsa mesajları herkes için gizlenir |
| Engelleme | Profilde ⋯ → **Engelle**. Engellenenin mesajları engelleyene gizlenir; engelleyenin maçlarına katılamaz, istek atamaz, S.O.S'ine yanıt veremez (`403`) |
| Gizlilik | Gizlenen mesajın metni istemciye hiç gönderilmez (SQL'de `CASE`); kimin kimi engellediği/bildirdiği diğer oyunculara gösterilmez |
| Hesap silme | Engelleme kayıtları iki yönde silinir; bildirimler güvenlik incelemesi için anonim hesaba bağlı kalır |

### Service worker ve çevrimdışı ekran (Aralık 2026)

Google Play'deki Android sürümü (TWA) siteyi tam ekran Chrome içinde açar. İnternet yokken tarayıcının hata sayfası yerine Qadro'nun kendi ekranı görünsün diye `public/sw.js` eklendi (`src/components/ServiceWorkerRegister.tsx` yalnızca canlı derlemede kaydeder).

| Ne | Davranış |
|---|---|
| Sayfa açılışı | Her zaman **ağdan**. Ağ yoksa önbellekteki `/offline` (SSG) gösterilir |
| `/api/...` ve sayfa verileri | **Önbelleğe alınmaz**: maç, kadro ve puan her zaman güncel gelir |
| `/_next/static/...` | Önce önbellek; dosya adları içerik özeti taşıdığı için eski sürüm gösterme riski yok |
| Güncelleme | `sw.js` `Cache-Control: no-cache` ile sunulur (`next.config.ts`); önbellek adı (`VERSION`) değişince eskisi silinir |

Kurallar `tests/service-worker.test.ts` içinde dosya sahte bir tarayıcı ortamında çalıştırılarak test edilir.

**Android uygulama bağlantısı:** `public/.well-known/assetlinks.json`, Google Play'deki `com.polaris.qadro` uygulamasının bu siteye ait olduğunu kanıtlar; dosya doğruysa uygulama tarayıcı adres çubuğu olmadan tam ekran açılır. İçinde iki SHA-256 parmak izi var: Google Play'in uygulama imzalama anahtarı (kullanıcılara giden sürüm) ve yükleme anahtarı (Play Console'a yüklenen AAB). Parmak izleri herkese açıktır; imzalama anahtarının kendisi (keystore) depoda **değildir**.

### Paylaşım önizleme görseli (Open Graph)

`/oyuncu/[id]` bağlantısı WhatsApp'a yapıştırıldığında görünen kart, `src/app/oyuncu/[id]/opengraph-image.tsx` dosyasında sunucuda JSX'ten PNG olarak üretilir (`next/og`). Türkçe harfler için Inter yazı tipi projeyle gelir (`assets/fonts`, OFL lisanslı). "Başarını Paylaş" düğmesi telefonda Web Share API ile işletim sisteminin paylaşım menüsünü açar, masaüstünde bağlantıyı panoya kopyalar.

### Kasım 2026: branşa özel tasarım (Melih'in Figma güncellemesi)

Ayrıntılar: `docs/kasim-tasarim-guncellemesi.md`. Web tarafındaki karşılıkları:

| Yenilik | Nasıl yapıldı |
|---|---|
| **Branş temaları** (futbol yeşil, basketbol turuncu, voleybol mor, tenis camgöbeği) | CSS değişkenleri: `data-sport` özniteliği `--primary` rengini değiştirir (`src/app/globals.css`). Ana sayfada filtre `<html>`'e, maç sayfalarında `src/app/mac/[id]/layout.tsx` kapsayıcıya yazar (Active Context). |
| **Branşa özel saha** (basketbol yarım saha, voleybol filesi, tenis kortu) | Saha çizgileri SVG ile çizilir (`src/components/CourtLines.tsx`), bölgeler veri olarak tutulur (`src/lib/courts.ts`). |
| **6 eksenli radar** | Her branşın 6 beceri övgüsü radarın eksenleridir (`src/lib/praise.ts`); değerler takım arkadaşlarının oylarından gelir. |
| **Maç Geçmişi** (`/profil/gecmis`) | SSR; branş filtresi adres parametresiyle (`?brans=basketbol`) sunucuda uygulanır. |
| **Takımlar** (`/takimlar`) | Kayıtlı kadro → maç oluştururken davet → davetli bildirim alır ve takım sohbetine katılır (`src/lib/teams.ts`). |

## 8. Sıradaki Adımlar

- [ ] Keşfet'te arama sekmeleri: Tesisler, Oyuncular, Takımlar (Figma tasarımında var)
- [ ] Maç Oluştur ayrıntıları: süre, aranan mevkiler, tenis için kort zemini ve oyuncu tipi (Rakip / Partner)

- [ ] Şifremi unuttum (e-posta ile sıfırlama), e-posta doğrulama, Google ile giriş
- [ ] Gerçek zamanlı sohbet (Supabase Realtime) ve anlık bildirim (Web Push)
- [x] Şema değişiklikleri için migration aracı → Prisma 7 (Hafta 11)
- [ ] Panelde tarih aralığı filtresi ve yalnızca yöneticinin görmesi (rol sistemi)
