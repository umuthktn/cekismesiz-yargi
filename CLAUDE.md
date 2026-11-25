# Çekişmesiz Yargı Rehberi — Claude Code için proje notları

Bu dosyayı her oturumun başında oku. Projenin geçmişi ve ayrıntılı yol haritası `PLAN.md`'de,
kullanıcıya dönük özet `README.md`'de.

## Proje ne?
Çekişmesiz yargı işleri (veraset ilamı, mirasın reddi, isim değişikliği, tapuda kimlik düzeltme,
ergin kılınma, evlenme izni, bekleme süresinin kaldırılması) için **kaynaklı bilgilendirme rehberi**
ve **örnek dilekçe hazırlayıcı**. Kullanıcı işlemini ve il/ilçesini seçer; bağlı olduğu adliyeyi,
gereken belgeleri görür, dilekçesini doldurup resmî formatta PDF indirir.
Umut'un (umuthktn) portfolyo projesi. Hukuki tavsiye vermez (Avukatlık Kanunu m. 35).

## Kullanıcı ve çalışma düzeni
- **Dil:** Türkçe.
- **İş bölümü:** Fikirler ve kararlar ayrı bir Claude sohbetinde (claude.ai) konuşuluyor.
  Umut oradan çıkan talimatları buraya getirir; sen kodlar, test eder, commit edersin.
  O sohbet de aynı klasörü okuyabilir. Bu yüzden:
  - İşe başlamadan `git status` ve `git log --oneline -5` ile son durumu kontrol et.
  - Her işi bitirince **commit et** (yarım iş bırakma). Commit mesajları Türkçe.
  - İstenmeyen işi yapma. Emin olmadığın kararı sor.
- **Faz 4'e (deploy, GitHub push, yayın) Umut açıkça istemeden geçme.** `git push` yapma.

## Komutlar
```bash
npm install          # ilk kurulumda
npm run dev          # geliştirme sunucusu: http://localhost:5173
npm run build        # dist/ üretir
npm test             # Vitest birim testleri (181 test, hepsi geçmeli)
npm run veri:il-ilce # il-ilçe verisini yeniden üretir
npm run veri:adliye  # ilçe → bağlı adliye verisini HSK kaynağından üretir
npm run veri:font    # önizleme için WOFF2 yazı tipi alt kümesini üretir
npm run veri:tapu    # ilçe → tapu müdürlüğü verisini TKGM ham kaynağından üretir (--indir ile günceller)
```
Her değişiklikten sonra en az `npm test` ve `npm run build` çalıştır.

## Teknik yapı
- **Vite 8** çok sayfalı site, **Tailwind CSS v3**, vanilla JS (ES modülleri). Framework yok.
- Sayfalar (menüdeki adıyla): `index.html` (Ana Sayfa), `yardim.html` (İşlem Bul sihirbazı),
  `prosedurler.html` (Nasıl Yapılır?), `islemler.html` (Başvuru ve Dilekçe), `hakkimizda.html`,
  `dilekce.html?tur=<id>`. Dosya adları ve URL'ler eski hâliyle kalıyor; yalnızca görünen adlar değişti.
- **Build sırasında HTML üretimi:** `vite.config.js` içindeki `parcaEkle` eklentisi
  `<!--@menu:aktif-->`, `<!--@footer-->`, `<!--@islemKartlari-->`, `<!--@prosedurIcerik-->`,
  `<!--@hataBildir:sayfa-->`, `<!--@repoUrl-->` gibi işaretleri `src/render/*.js` çıktısıyla değiştirir.
- **Tüm içerik veride:** `src/data/islemler.json` (prosedür metinleri, başvuru blokları, belgeler,
  dilekçe şablonları, sihirbaz ağacı, SSS, mevzuat kaynakları). Yeni işlem eklemek çoğunlukla JSON işidir.
- `src/data/il-ilce.json`: 81 il, 973 ilçe.
- `src/data/adliyeler.json`: 973 ilçenin bağlı olduğu faal adliye. **Elle düzenleme**;
  kaynağı `scripts/kaynak/hsk-adli-yargi-rehberi.txt` (HSK Adli Yargı Rehberi, 21.10.2026) ve
  `scripts/kaynak/adalet-acm-siteleri.txt`, üretici `scripts/adliye-uret.mjs`.
- `src/data/tapu-mudurlukleri.json`: il → TKGM bölge müdürlüğü ("Bağlı Müdürlükler" listesi). Ham kaynak
  `scripts/kaynak/tkgm-tapu-mudurlukleri.json` (973 tapu müdürlüğü, 25.11.2026), üretici `scripts/tapu-uret.mjs`.
  Ham listedeki adres/telefonlar sitede gösterilmiyor (bazı kayıtlar hatalı, bkz. PLAN.md).
- `src/data/site.js`: iletişim ayarları (hata bildirimi e-postası, GitHub repo adı).
- **Dilekçe/PDF:** `src/lib/dilekce-model.js` (şablon → bölümler; önizleme ve PDF aynı modeli kullanır),
  `src/lib/pdf.js` (pdf-lib + fontkit, A4, 2,5 cm kenar, 12 pt Liberation Serif, doldurulabilir AcroForm
  boş form). Dilekçeler HMK m. 119 düzeninde: başlık, taraflar, KONU, AÇIKLAMALAR, DELİLLER,
  HUKUKİ NEDENLER, SONUÇ VE İSTEM, tarih/imza, EKLER.
- **Doğrulama:** `src/lib/dogrulama.js` (T.C. no algoritması, yaş kuralları, süre uyarıları,
  alanlar arası çelişki/koşullu zorunluluk).
- Diğer: `src/lib/adliye.js`, `bloklar.js`, `hata-bildir.js` (e-posta + GitHub issue), `odak.js`
  (pencerelerde odak hapsi), `metin.js` (HTML kaçışı, Türkçe büyük harf).

## Kurallar (bozma)
- **Doğruluk kritik.** Hukuki içerik kaynaklı olmalı (TMK, HMK, 4787, 5490, Noterlik Kanunu...).
  Emin olmadığın hukuki bilgiyi yazma; Umut'a sor ve avukat kontrolü öner.
- **Adres uydurma.** Adliye bilgisi yalnızca HSK verisinden gelir.
- **Gizlilik:** Dilekçe verisi (T.C. no dahil) yalnızca tarayıcıda işlenir; hiçbir yere gönderme,
  localStorage'a yazma.
- **Erişilebilirlik:** WCAG AA kontrast, klavyeyle kullanım, görünür odak, `prefers-reduced-motion`.
  Kullanıcı girdisini HTML'e eklemeden önce `kacis()` kullan.
- Türkçe büyük harf için `toLocaleUpperCase('tr-TR')` (İstanbul → İSTANBUL, i → İ).
- Renkler: `lacivert` (#1E3A8A) ana renk, `bakir` (#B38B6D) vurgu. Bakır yalnızca dekoratif;
  beyaz yazılı butonlarda `bakir-700`.
- Yeni Font Awesome ikonu kullanırsan yalnızca "solid" setten seç (ikon testi kontrol eder).
- Dilekçe şablonlarında `{alan}'` gibi ek-kesme kalıbı kullanma (test kontrol eder).

## Bekleyen işler (öncelik sırası Umut'ta)
1. Tapu kutusunda adres/telefon gösterilsin mi? (Umut'un kararı bekleniyor.) TKGM ham listesinde
   veri var ama 40 müdürlük (Bingöl, Elazığ, Malatya, Tunceli) aynı telefonu paylaşıyor ve birkaç kayıtta
   il/adres hatalı. Şu an kutuda müdürlük adı + TKGM'nin resmî listesi var.
2. Yeni işlemler: vesayet, kıymetli evrak iptali, gaiplik, vasiyetnamenin açılması.
3. Küçük adliyelerde ayrı sulh hukuk / aile mahkemesi olmayabilir; dilekçe başlığı yine
   "SULH HUKUK MAHKEMESİ'NE" diyor (adliye yönlendirir ama ideal değil; güvenilir veri yok).
4. Yayın öncesi: 404 sayfası, GitHub reposu, git e-postası, dilekçelerin avukat kontrolü.
5. Sonraya: yapay zekâ yönlendirme asistanı (sunucu gerekir), site içi arama (işlem sayısı 10'u geçince).
6. Site genelinde Lighthouse (yerel, mobil) 90–92: kalan gecikme ortak CSS ve Font Awesome yazı tipinden
   (155 KB). İstenirse ikon alt kümesi çıkarılabilir.
7. **Faz 4 (deploy) yalnızca Umut isteyince.**
