# Çekişmesiz Yargı Rehberi — Claude Code için proje notları

Bu dosyayı her oturumun başında oku. Projenin geçmişi ve ayrıntılı yol haritası `PLAN.md`'de,
kullanıcıya dönük özet `README.md`'de.

## Proje ne?
Çekişmesiz yargı işleri (veraset ilamı, mirasın reddi, isim değişikliği, tapuda kimlik düzeltme,
ergin kılınma, evlenme izni, bekleme süresinin kaldırılması, vasi atanması, kıymetli evrak iptali,
gaiplik kararı, vasiyetnamenin açılması; 11 işlem) için **kaynaklı bilgilendirme rehberi**
ve **örnek dilekçe hazırlayıcı**. Kullanıcı işlemini ve il/ilçesini seçer; bağlı olduğu adliyeyi,
gereken belgeleri görür, dilekçesini doldurup resmî formatta PDF indirir.
Umut'un (umuthktn) portfolyo projesi. Hukuki tavsiye vermez (Avukatlık Kanunu m. 35).

## Çalışma düzeni
- **Dil:** içerik, kod içi açıklamalar ve commit mesajları Türkçe.
- **İş bölümü:** Fikirler ve kararlar ayrı bir Claude sohbetinde (claude.ai) konuşuluyor.
  Umut oradan çıkan talimatları buraya getirir; sen kodlar, test eder, commit edersin.
  O sohbet de aynı klasörü okuyabilir. Bu yüzden:
  - İşe başlamadan `git status` ve `git log --oneline -5` ile son durumu kontrol et.
  - Her işi bitirince **commit et** (yarım iş bırakma).
  - İstenmeyen işi yapma. Emin olmadığın kararı sor.
- **Deploy ve yayına Umut açıkça istemeden geçme.** `git push` yalnızca Umut isteyince ve onayıyla: her push'ta izin
  sorulur (`.claude/settings.json` → `ask`). Repo şimdilik özel; herkese açmak Umut'un kararı.
- Commit kimliği bu repoda GitHub'ın noreply adresi (`git config user.email`, yalnızca bu repo). Geçmiş 6 Aralık 2026'da
  `git filter-repo` ile temizlendi (PLAN.md → yayın günü kontrol listesi, B).

## Komutlar
```bash
npm install          # ilk kurulumda
npm run dev          # geliştirme sunucusu: http://localhost:5173
npm run build        # dist/ üretir
npm test             # Vitest birim testleri (1225 test, hepsi geçmeli)
npm run test:e2e     # Playwright tarayıcı testleri (build + önizleme kendiliğinden; ilk kurulumda: npx playwright install chromium firefox webkit)
npm run veri:il-ilce # il-ilçe verisini yeniden üretir
npm run veri:adliye  # ilçe → bağlı adliye verisini kayıtlı HSK kaynağından üretir (kaynağı güncellemek: node scripts/adliye-uret.mjs --indir)
npm run veri:font    # önizleme için WOFF2 yazı tipi alt kümesini üretir
npm run veri:tapu    # ilçe → tapu müdürlüğü verisini TKGM ham kaynağından üretir (--indir ile günceller)
npm run veri:ikon    # kullanılan Font Awesome ikonlarının alt kümesini üretir (yeni ikon ekleyince çalıştır)
npm run veri:mevzuat # TMK, TTK, HMK, NK, NHK, 4787, Tapu Sicili Tüzüğü metnini mevzuat.gov.tr'den indirir
npm run bekci        # resmî kaynaklar değişti mi? mevzuat + adliye (HSK) + tapu (TKGM) → bekci-raporu.md (çıkış 0 aynı, 1 değişti, 2 hata)
                     # tek denetim: npm run bekci:mevzuat | bekci:adliye | bekci:tapu
```
Performans ölçümü: `npm run build` + `npm run preview` (4173), `npx lighthouse <adres>` (mobil) ve `--preset=desktop`.
Her değişiklikten sonra en az `npm test` ve `npm run build` çalıştır.
CI (`.github/workflows/testler.yml`): npm ci → npm test → npm run build → tarayıcı testleri → ağsız üreticiler + `git diff --exit-code`. Üretilen bir
dosyayı elle düzenlersen veya kaynağı değiştirip yeniden üretmezsen CI düşer. Node sürümü `.nvmrc`'de (iki iş akışı da oradan okur).

## Teknik yapı
- **Vite 8** çok sayfalı site, **Tailwind CSS v3**, vanilla JS (ES modülleri). Framework yok.
- Sayfalar (menüdeki adıyla): `index.html` (Ana Sayfa), `yardim.html` (İşlem Bul sihirbazı),
  `prosedurler.html` (Nasıl Yapılır?), `islemler.html` (Başvuru ve Dilekçe), `hakkimizda.html`,
  `dilekce.html?tur=<id>`, `404.html`. Dosya adları ve URL'ler eski hâliyle kalıyor; yalnızca görünen adlar değişti.
- **Build sırasında HTML üretimi:** `vite.config.js` içindeki `parcaEkle` eklentisi
  `<!--@menu:aktif-->`, `<!--@footer-->`, `<!--@islemKartlari-->`, `<!--@prosedurIcerik-->`,
  `<!--@hataBildir:sayfa-->`, `<!--@repoUrl-->`, `<!--@sihirbazIlkSoru-->` (İşlem Bul'un ilk sorusu),
  `<!--@dilekceOnBilgi-->` (dilekçe başlığı ve notunu ilk boyamadan önce yazan satır içi betik),
  `<!--@istatistikNotu-->` gibi işaretleri `src/render/*.js` çıktısıyla değiştirir.
- **Performans ve kayma (CLS):** Dilekçe sayfasında başlık, not ve form kutusu (`dk-hemen`) ilk boyamada görünür;
  form, düğmeler ve önizleme JS kurulana kadar `visibility: hidden` ile yer ayırır. Poppins gelene kadar ölçüsü
  ona uydurulmuş Arial kullanılır ("Poppins Yedek", `main.css`). Font Awesome'ın yalnızca kullanılan ikonları
  yüklenir (`src/styles/ikonlar.css` + 4 KB WOFF2, üretici `scripts/ikon-uret.mjs`; aile adı "Site Ikonlari",
  çünkü "Font Awesome" OFL'de ayrılmış ad). Sayfa sonradan JS ile çizilecekse yerini baştan ayır veya HTML'e göm.
- **Sayfa geçişi:** izin her sayfanın `<head>`'inde, stil dosyasından önce `<!--@gecis-->` (CSS'te dursa geçiş bazen iptal olur).
  Adlı olan yalnızca menü ve işlem penceresidir; hareket `root`'tadır: hero dahil her şey tek parça kayar; içeriğe ayrı ad verme (`tests/gecis.test.js`).
- **Yayın, arama motoru ve Vercel.** Adres ve yayın durumu tek yerde: `src/data/site.js` → `SITE.adres`, `SITE.yayinDurumu`
  (`'beta'` | `'acik'`).
  - `src/render/yayin.js`: beta iken her sayfada noindex (`<!--@robots:sayfa-->`), menüde "Beta" rozeti, yasal şeritte ve
    Hakkımızda'da beta cümlesi (`<!--@betaNotu:serit|hakkimizda-->`); `'acik'` olunca hepsi kalkar. 404 her zaman noindex.
  - `src/render/arama-motoru.js`: `<!--@paylasim:sayfa-->` (canonical, og:url, tam adresli og:image, boyutları PNG'nin
    kendisinden, twitter:card); robots.txt (Disallow yok) ve sitemap.xml (6 sayfa) build'de çıktı köküne yazılır.
    Adres kaynakta yalnızca `site.js`'te yazılıdır (test denetler).
  - `404.html`: Vercel, çıktı kökündeki 404.html'i kendiliğinden kullanır. Her derinlikteki adreste açılabileceği için menü,
    footer ve sayfa bağlantıları köke göre (`/…`, `kabuk.js → kokYolu`). Sayım adresle değil sabit `/404.html` yoluyla.
  - `vercel.json` ÜRETİLİR, elle düzenleme: build sonunda `vercelYaz` (`scripts/lib/vercel-ayari.mjs`) yazar. İçinde güvenlik
    başlıkları, zorunlu `frame-ancestors 'none'`, CSP Report-Only (satır içi betik ve stil yalnızca sha256 hash'iyle; hash'ler
    çıktıdaki HTML'den), `/assets/` için bir yıl önbellek ve beta'da X-Robots-Tag var. Node sürümü `package.json` → `engines`
    (Vercel .nvmrc'yi okumaz; test aynı ana sürümü denetler). Yeni satır içi `<script>`/`<style>` sorun değil (hash'i build
    hesaplar); `style="…"` özniteliği, `onclick=` gibi işleyiciler ve `document.write` kullanma (build veya test düşer).
    Tarayıcı testlerindeki `chromium-csp` projesi CSP'yi zorunlu modda uygular; @temel ve @csp testlerinde ihlal sıfır olmalı.
- **Tüm içerik veride:** `src/data/islemler.json` (prosedür metinleri, başvuru blokları, belgeler,
  dilekçe şablonları, sihirbaz ağacı, SSS, mevzuat kaynakları, her işlemin "Dikkat edilmesi gerekenler"
  maddeleri `sikHatalar`). Yeni işlem eklemek çoğunlukla JSON işidir. `sikHatalar` maddesinin dayanağı
  `mevzuat` listesindeki bir kanuna bağlı olmalı (test denetler); mevzuat kaydında `ad`, `kisa`, `url` var.
  `uyap`: "Adliyeye gitmeden de başvurabilirsiniz" kutusu (UYAP Vatandaş Portalı); içerik tek yerde, işlemlerin başvuru
  bloklarında yalnızca `{ "tip": "uyap" }` işareti. Yalnızca HMK m. 445/2, 445/4 ve Bakanlığın kılavuzundaki bilgi yazılır;
  portaldaki seçenek/menü adı, mobil imza, dosya biçimi doğrulanmadı, yazma (`tests/uyap.test.js`).
  `harcHesaplama`: belge listesindeki harç satırlarının yanındaki not ("Harcı UYAP Vatandaş Portalı'ndaki harç hesaplama
  hizmetiyle de hesaplayabilirsiniz."); satırlarda yalnızca `"harcNotu": true`. Giriş şekli, menü yolu ve tutar yazılmaz (`tests/harc.test.js`).
- **Resmî mevzuat metinleri:** `scripts/kaynak/mevzuat/*.txt` (mevzuat.gov.tr'den indirilip düz metne
  çevrilmiş; başında kaynak adresi ve indirme tarihi). Ayrıştırma `scripts/lib/mevzuat-metin.mjs`, indirme
  `mevzuat-indir.mjs`, verideki bütün atıfların toplanması `mevzuat-atif.mjs` (metin içi atıflar ve dilekçe hukuki
  nedenleri dahil; biçim yalnızca "TMK m. 598"). `tests/mevzuat-kaynak.test.js` her atfı kanun bazında bu metinlerde arar.
  Yeni bir kanuna atıf yapacaksan önce `KANUNLAR` listesine ekle ve `npm run veri:mevzuat` çalıştır.
  Yeni işlemlerin dayandığı maddeler aynen: `scripts/kaynak/yeni-islemler-alintilar.md`.
- **SSS** (`islemler.json` → `sss`, 12 soru): cevap yalnızca ilgili işlemin sitedeki içeriğinden; sonunda
  `Ayrıntılar: <a href="#<bölüm>" ...>` bağlantısı. `tests/sss.test.js` cevaptaki atıfların işlemin kendi metninde geçtiğini denetler.
- `src/data/il-ilce.json`: 81 il, 973 ilçe.
- `src/data/adliyeler.json`: 973 ilçenin bağlı olduğu faal adliye. **Elle düzenleme**;
  kaynağı `scripts/kaynak/hsk-adli-yargi-rehberi.txt` (HSK Adli Yargı Rehberi; tarihi ve PDF adresi yanındaki
  `.kaynak.json`'da, şu an 21.10.2026) ve `scripts/kaynak/adalet-acm-siteleri.txt`, üretici `scripts/adliye-uret.mjs`,
  indirip PDF'ten çeviren `scripts/lib/adliye-kaynak.mjs` (`--indir`; denemek için `--indir --yazmadan`).
  PDF'te beklenmeyen bir şey görülürse çevirici tahmin yürütmez, hata verir. Dilekçe sayfası `?adliye=`
  değerini bu listede doğrular (`adliyeAdiDogrula`); listede yoksa alana yazmaz.
- `src/data/tapu-mudurlukleri.json`: il → TKGM bölge müdürlüğü ve ilçe → tapu müdürlüğünün TKGM'deki adı
  (tamamı büyük harfse yalnızca harf büyüklüğü düzeltilir, `resmiAd`) ve adres/telefon/e-postası.
  Ham kaynak `scripts/kaynak/tkgm-tapu-mudurlukleri.json` (973 tapu müdürlüğü, 11.12.2026), üretici
  `scripts/tapu-uret.mjs`. Ham listede şüpheli görünen alanlar (ortak telefon, hatalı e-posta, yanlış il)
  veride `null` yazılır ve sitede gizlenir; kurallar `supheliAlanlar` fonksiyonunda. İşlemler sayfası bu
  dosyayı yalnızca tapu işlemi açılınca yükler (~150 KB). Dilekçe sayfası `?tapu=` değerini bu listede
  doğrular (`tapuAdiDogrula`); listede yoksa alana yazmaz.
- `src/data/denetim.json`: bekçinin her denetimi (mevzuat, adliye, tapu) değişiklik bulmadan en son ne zaman tamamladı. Footer'daki
  "en son … otomatik olarak denetlendi" satırı build sırasında bundan gelir (en eski tarih; biri boşsa satır yok; `src/lib/denetim.js`).
  Elle değiştirme; bekçi iş akışının "tarih" işi yazar (`scripts/denetim-tarihi.mjs`). Bu tarih "Son kontrol" (insan) değildir.
- `src/data/site.js`: iletişim ayarları (hata bildirimi e-postası, GitHub repo adı) ve ziyaretçi istatistiği
  ayarı `istatistik` (GoatCounter; AÇIK: `alanAdlari` = `SITE.adres`'in alan adı. Sayım yalnızca alan adı listede birebir
  varsa yapılır: Vercel önizleme adresleri, tünel ve yerel adresler sayılmaz. Kapatmak: `alanAdlari: []`; Hakkımızda'daki not
  da build sırasında aynı ayara bağlıdır). Gönderim `src/lib/istatistik.js`:
  GoatCounter, betik yüklemeden, çerezsiz; yalnızca sayfa yolu (+ ?tur/?islem), sayfa görüntülemede başka siteden
  gelindiyse o sitenin kökü (`gelisKaynagi`; yol, sorgu, port gitmez, olaylarda hiç yok) ve işlem kimlikli olaylar
  (`islem-ac`, `pdf-indir`, `bos-form-indir`, `sihirbaz-sonuc`, `sihirbaz-bilgi`, "Anlaşılır mıydı?" oyları `anlasilir-evet|hayir`,
  `dilekce-kolay-evet|hayir`, Paylaş düğmesi `paylas`). DNT/GPC açıksa sayım yok.
- **Paylaş düğmesi** (`src/lib/paylas.js`): Nasıl Yapılır?'da her işlem başlığının yanında ve işlem penceresinde. Paylaşılan adres
  yalnızca `location.origin + "/prosedurler.html#<bölüm>"`; sorgu (il, ilçe, adliye, tapu, form) asla girmez. Sıra: `navigator.share`
  → pano ("Bağlantı kopyalandı") → seçilebilir alan; menü kapatılırsa (AbortError) mesaj yok. Metin: işlemin `paylasimSorusu` +
  "Çekişmesiz Yargı Rehberi". JavaScript kapalıyken düğmeler gizli (`<noscript>` stil).
- **"Anlaşılır mıydı?" satırı** (`src/render/geri-bildirim.js`, davranış `src/lib/geri-bildirim.js`): Nasıl Yapılır?'da her işlem
  bölümünde ve dilekçede PDF indirilince. YALNIZCA sayım bu ziyarette açıksa görünür: istatistik ayarı kapalıyken HTML'i hiç
  üretilmez; açıkken `<head>`'deki `<!--@sayimKarari-->` betiği sayfa çizilmeden `<html class="sayim-acik">` der (koşullar
  `sayimAcik` ile aynı, test karşılaştırır). Dilekçede satırın yeri baştan ayrılır (CLS yok). Tarayıcıda hiçbir şey saklanmaz.
  Tarayıcı testleri tek build'le (üretim build'i, test kapısı yok) çalışır: görünür hâl, sitenin adresi ağ yakalamayla yerel
  sunucuya yönlendirilerek denenir (`istatistikAcikAc`, `tests/e2e/yardimci.js`); gerçek siteye ve GoatCounter'a istek gitmez.
- **Dilekçe/PDF:** `src/lib/dilekce-model.js` (şablon → bölümler; önizleme ve PDF aynı modeli kullanır),
  `src/lib/pdf.js` (pdf-lib + fontkit, A4, 2,5 cm kenar, 12 pt Liberation Serif, doldurulabilir AcroForm
  boş form). Dilekçeler HMK m. 119 düzeninde: başlık, taraflar, KONU, AÇIKLAMALAR, DELİLLER,
  HUKUKİ NEDENLER, SONUÇ VE İSTEM, tarih/imza, EKLER.
  **Otomatik sığdırma:** tek sayfayı aşan dilekçe için `DUZENLER` sırayla denenir (alt sınır 11 pt,
  14 pt satır aralığı, 2 cm kenar); hiçbiri sığmazsa normal düzenle çok sayfa ve sonuç–imza–ekler aynı
  sayfada. `pdfDuzeni` PDF üretmeden sayfa sayısını verir (önizlemenin altındaki "PDF 2 sayfa olacak" bilgisi).
- **Alan açıklamaları:** her dilekçe alanında `ipucu` (alanın altındaki tek satır) ve "Bu alana ne
  yazmalıyım?" kutusu için `aciklama`, `nereden`, `ornek`. Yeni alan eklerken üçü de zorunlu (test kontrol eder).
- **Dilekçe veri kuralları** (koşullar tek yerde: `src/lib/kosul.js`): satır `kosul`, `gerekliEger` ve
  `gizleEger` biçimleri `{alan, deger}`, `{alan, degerler: [...]}` veya `{alan, dolu: true}`. `gizleEger` olan
  alan seçime göre formdan gizlenir, denetlenmez ve dilekçeye girmez. `ekTaraf.kosul` (ek taraf seçime bağlı),
  `konu` koşullu satır listesi olabilir. Tarih alanında `ileriOlabilir` (vade gibi), `oncesiOlamaz`,
  `sureUyarisi`, `enAzGecmis` (seçime göre en az N yıl geçmiş olmalı; **engelleyicidir**, PDF hazırlanmaz).
  T.C. alanında `ayniOlabilir` (talep eden kendini vasi önerebilir). İşlemde `"adliyeOtomatik": false`
  (kıymetli evrak): adliye yardımcısı yok, `?adliye=` yok sayılır (`dilekce-baglantisi.js → adliyeOtomatikMi`).
- PDF'te taraf etiketi 138 pt sütuna sığmalı (test kontrol eder; ör. "VESAYET İSTENEN", "GAİP").
- **Otomatik doldurma:** `src/lib/dilekce-baglantisi.js` işlem penceresinden dilekçeye `?adliye=` ve
  (tapu işleminde) `?tapu=` taşır; dilekçe sayfasında ilçeye göre bulan yardımcılar var.
- **Doğrulama:** `src/lib/dogrulama.js` (T.C. no algoritması, yaş kuralları, süre uyarıları,
  alanlar arası çelişki/koşullu zorunluluk).
- Diğer: `src/lib/adliye.js`, `bloklar.js`, `hata-bildir.js` (e-posta + GitHub issue formu `.github/ISSUE_TEMPLATE/icerik-hatasi.yml`;
  bağlantı sayfa/bölüm/adres alanlarını doldurur, parametre adları formdaki `id`'lerle aynı; adresten yalnızca yol, ?tur/?islem ve #bölüm), `odak.js`
  (pencerelerde odak hapsi), `metin.js` (HTML kaçışı, Türkçe büyük harf).

## Kurallar (bozma)
- **Doğruluk kritik.** Hukuki içerik kaynaklı olmalı (TMK, TTK, HMK, 4787, 5490, Noterlik Kanunu...).
  Tek kaynak resmî mevzuat metnidir (`scripts/kaynak/mevzuat/`); blog veya avukat sitelerinden bilgi alma.
  Emin olmadığın hukuki bilgiyi yazma; PLAN.md'deki avukat listesine ekle ve Umut'a söyle.
  Harç ve masraf tutarı yazma ("güncel tutarı adliyeden öğrenin").
- **Adres uydurma.** Adliye bilgisi yalnızca HSK verisinden, tapu müdürlüğü bilgisi yalnızca TKGM verisinden gelir.
- **Otomatik doldurma ilkesi:** Yalnızca resmî listeden kesin çıkarılabilen alanlar otomatik dolar (adliye,
  tapu müdürlüğü). Kişisel bilgiler (ad, T.C. no, adres, tarihler, yakınlık, açıklamalar) asla otomatik
  dolmaz. İsim davasındaki nüfus müdürlüğü de doldurulmaz (uygulama farklı olabiliyor; avukat kontrolünde).
- e-Devlet hizmet adı yazacaksan turkiye.gov.tr'den doğrula; doğrulayamazsan yalnızca "e-Devlet" de.
- **Gizlilik:** Dilekçe verisi (T.C. no dahil) yalnızca tarayıcıda işlenir; hiçbir yere gönderme,
  localStorage'a yazma.
- **Erişilebilirlik:** WCAG AA kontrast, klavyeyle kullanım, görünür odak, `prefers-reduced-motion`.
  Kullanıcı girdisini HTML'e eklemeden önce `kacis()` kullan.
- Türkçe büyük harf için `toLocaleUpperCase('tr-TR')` (İstanbul → İSTANBUL, i → İ).
- Renkler: `lacivert` (#1E3A8A) ana renk, `bakir` (#B38B6D) vurgu. Bakır yalnızca dekoratif;
  beyaz yazılı butonlarda `bakir-700`.
- Yeni Font Awesome ikonu kullanırsan yalnızca "solid" setten seç ve `npm run veri:ikon` çalıştır
  (ikon testi, kullanılan her ikonun alt kümede olduğunu kontrol eder).
- **İstatistik:** olay adına yalnızca işlem/bilgi kimliği girer (`olay('pdf-indir', islem.id)`). Form değeri,
  il/ilçe, adliye/tapu adı asla gönderilmez (test kontrol eder). İstatistik ayarını (açma, kapama, alan adı) Umut değiştirir; kendin değiştirme.
- Dilekçe formu tek sütun; alan parçaları arasındaki boşluk `.dk-alan` kuralından gelir. 13 px altı yazı kullanma
  (`text-xs` dilekçe sayfasında yok; test kontrol eder). Dokunma alanları en az 24 px.
- Dilekçe şablonlarında `{alan}'` gibi ek-kesme kalıbı kullanma (test kontrol eder).

## Bekçi issue açarsa yapılacaklar
Bekçi (`scripts/bekci.mjs`, çekirdeği `scripts/lib/*-bekci.mjs`, ayda bir `.github/workflows/mevzuat-bekcisi.yml`) üç
bağımsız denetim yapar ve her biri kendi etiketiyle issue açar. Taban metni, kaynak dosyalarını, veriyi ve içeriği hiçbir
zaman kendisi değiştirmez (tek istisna: "değişiklik yok" diyen denetimin tarihini `src/data/denetim.json`'a yazan "tarih" işi).
Her durumda sıra aynı: raporu oku → kaynağı güncelle → yeniden üret → test → commit.

**"mevzuat-degisikligi"** (atıf yapılan bir kanun maddesi değişti)
1. Raporu oku: hangi madde, hangi kelimeler, sitede hangi işlem ve bölümler (Prosedür / Dikkat / Dilekçe).
2. Etkilenen içeriği yeni resmî metne göre güncelle. Doğruluk kuralları geçerli: tek kaynak resmî metin; emin
   olunamayan nokta siteye yazılmaz, PLAN.md'deki avukat listesine eklenir ve Umut'a söylenir. "Yürürlükten kalkmış"
   maddede atıf kaldırılır veya yerine gelen maddeye çevrilir.
3. `npm run veri:mevzuat` ile taban metni güncelle (diff'te rapordaki değişiklik görünmeli).
4. `npm run bekci:mevzuat` (çıkış 0), `npm test`, `npm run build`.
5. Commit: içerik ve taban metin birlikte.

**"adliye-degisikligi"** (HSK rehberi veya Bakanlığın adliye sitesi listesi değişti)
1. Raporu oku. "Önemli": ilçenin adliyesi, rehberden kalkan veya rehbere giren yer. "Bilgi": adliyenin site bağlantısı.
2. `node scripts/adliye-uret.mjs --indir --yazmadan` ile farkı gör; önemli değişikliği HSK'nın PDF'inde gözle doğrula.
3. `node scripts/adliye-uret.mjs --indir` ile kaynak dosyaları güncelle (git diff'te yalnızca rapordaki değişiklik görünmeli).
4. `npm run veri:adliye`. "Eşleşmeyen ilçeler" derse: ilçenin adı değişmişse üreticideki eşleme tablosuna ekle; yeni ilçe
   kurulmuşsa il-ilçe listesi de değişmeli, Umut'a sor.
5. `npm run bekci:adliye` (çıkış 0), `npm test` (elle yazılmış örnekler değiştiyse testleri resmî veriye göre düzelt), `npm run build`.
6. Commit: kaynak ve `adliyeler.json` birlikte. README ve bu dosyadaki rehber tarihini güncelle.

**"tapu-degisikligi"** (TKGM listesi değişti)
1. Raporu oku. "Önemli": ilçenin müdürlüğü veya ilin bölge müdürlüğü. "Bilgi": adres, telefon, e-posta, gizlenen ve gizlemesi kalkan alanlar.
2. `node scripts/tapu-uret.mjs --indir` ile ham listeyi güncelle, sonra `npm run veri:tapu`. Eşleşmeyen ilçe veya artan müdürlük
   çıkarsa üretim durur: eşleme tablosuna yalnızca resmî listede açıkça karşılığı görülen kaydı ekle.
3. Gizlenen alanı elle açma, açılanı elle gizleme; kurallar `supheliAlanlar`'da. Kural yanlış sonuç veriyorsa Umut'a sor.
4. `npm run bekci:tapu` (çıkış 0), `npm test` (örnekler değiştiyse düzelt), `npm run build`.
5. Commit: ham liste ve `tapu-mudurlukleri.json` birlikte.

**"bekci-hatasi"** değişiklik demek değildir: indirme veya biçim sorunudur. Önce ilgili denetim yerelde çalıştırılır
(`npm run bekci:…`); yerelde de hata veriyorsa kaynak sitenin sayfa (veya HSK'nın PDF) biçimi değişmiş olabilir.

## Bekleyen işler (öncelik sırası Umut'ta)
1. Avukat kontrolü (PLAN.md → "Avukat kontrolü listesi"): dilekçe metinleri, alan açıklamaları, "Dikkat
   edilmesi gerekenler" maddeleri ve dört yeni işlemde doğrulanamayan noktalar (kıymetli evrakta asliye ticaret
   yargı çevresi ve bankaya bildirim, vesayet kararına itiraz yolu, vasiyetname başvuru pratiği, gaiplik
   nedeniyle evliliğin feshinde görevli mahkeme ve diğerleri).
2. Küçük adliyelerde ayrı sulh hukuk / aile mahkemesi olmayabilir; dilekçe başlığı yine
   "SULH HUKUK MAHKEMESİ'NE" diyor (adliye yönlendirir ama ideal değil; güvenilir veri yok).
3. Yayın günü: PLAN.md → "Yayın günü kontrol listesi" (B geçmiş temizliği, C GitHub, D Vercel, E canlı kontroller,
   yayından sonra). Kod hazırlıkları (bölüm A) bitti.
4. Ziyaretçi istatistiği açık (yalnızca `SITE.adres`'te sayar). Yayından sonra GoatCounter panelinde sayımın geldiği kontrol edilecek (PLAN.md).
5. Kararlar (PLAN.md → "Kararlar"): lisans yok (tüm hakları saklı, LICENSE ekleme), site içi arama iptal, yapay zekâ
   yönlendirme asistanı ertelendi.
6. Boş formda tapu dilekçesi tek sayfaya en sıkı düzenlerden biriyle sığıyor; elle yazma satırları
   14 pt (yaklaşık 5 mm) aralıklı. Elle doldurma zor gelirse boş formda alt sınır yükseltilebilir.
7. **Faz 4 (deploy) yalnızca Umut isteyince.**
