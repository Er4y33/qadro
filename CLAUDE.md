# Qadro

Ekip projesi: Web Programlama + Oyunlastirma Uygulamalari ortak donem projesi.
Eray: kod. Melih Atahan Akgun: UI/UX tasarim (Figma).
Teknoloji: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, PostgreSQL (yerelde PGlite, canlida Supabase), Vercel, Vitest.

## Git ve ekip kurallari
- **`main`'e dogrudan push yok.** Her is icin ayri dal ac (`feat/...`, `fix/...`, `docs/...`), PR gonder.
- PR'dan once yerelde: `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`. GitHub Actions ayni adimlari calistirir (`.github/workflows/ci.yml`).
- Commit mesaji: `feat(kapsam): ...`, `fix(veri): ...`, `docs: ...`, Turkce. Ekipte karar verilen isler sonuna `(ekip karari)`.
- Commit'i ben atarim; sen ancak acik iznimle commit at.
- Kod kalitesi belge ve kod inceleme sorulariyla notlanacak: yaptigin her degisikligi bana anlatabilecegim sekilde acikla.

## Yapi
- `src/app/`: sayfalar (`(tabs)/` alt menulu ekranlar), `src/app/api/`: REST route handler'lar.
- `src/components/`: arayuz bilesenleri. `src/lib/`: is kurallari ve veri erisimi; `src/lib/db/` sema ve seed.
- `tests/`: Vitest testleri. Yeni bir oyun kurali veya API davranisi eklersen testini de yaz.
- `docs/`: `web-mimarisi.md`, `oyunlastirma-rotasi.md` ve guncelleme notlari. Mimari degisirse ilgili belgeyi ve README'deki ekran tablosunu guncelle.

## Kurallar
- Degisiklikten once ne yapacagini anlat ve onay al.
- Tasarim: renkler ve tema `src/app/globals.css` icindeki CSS degiskenleri; Melih'in Figma tasarimina uy, yeni renk uydurma.
- Uygulamadaki sayilar veritabanindan hesaplanir. Kodda sabit veri yalnizca saha katalogu (`src/lib/venues.ts`).
- Her ekranin render stratejisi (SSG/SSR/ISR/CSR) README'de yazili; degistireceksen sor.
- Gizli bilgi: `.env*` dosyalarini okuma, yazdirma, commit'leme. Supabase baglanti bilgisi koda yazilmaz.
- Dokunma: `node_modules/`, `.next/`, `.qadro-db/` (yerel veritabani; sifirlamak icin silinir, once sor).
- Antigravity'den gelen bir uygulama prompt'u varsa once depoya karsi kontrol et, uyusmayan yeri bana soyle.
- Her gorevin sonunda "Ne yaptim" listesi yaz.
