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
npm test             # Vitest birim testleri (323 test, hepsi geçmeli)
npm run veri:il-ilce # il-ilçe verisini yeniden üretir
npm run veri:adliye  # ilçe → bağlı adliye verisini HSK kaynağından üretir
npm run veri:font    # önizleme için WOFF2 yazı tipi alt kümesini üretir
npm run veri:tapu    # ilçe → tapu müdürlüğü verisini TKGM ham kaynağından üretir (--indir ile günceller)
npm run veri:ikon    # kullanılan Font Awesome ikonlarının alt kümesini üretir (yeni ikon ekleyince çalıştır)
```
Performans ölçümü: `npm run build` + `npm run preview` (4173), `npx lighthouse <adres>` (mobil) ve `--preset=desktop`.
Her değişiklikten sonra en az `npm test` ve `npm run build` çalıştır.

## Teknik yapı
- **Vite 8** çok sayfalı site, **Tailwind CSS v3**, vanilla JS (ES modülleri). Framework yok.
- Sayfalar (menüdeki adıyla): `index.html` (Ana Sayfa), `yardim.html` (İşlem Bul sihirbazı),
  `prosedurler.html` (Nasıl Yapılır?), `islemler.html` (Başvuru ve Dilekçe), `hakkimizda.html`,
  `dilekce.html?tur=<id>`. Dosya adları ve URL'ler eski hâliyle kalıyor; yalnızca görünen adlar değişti.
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
- **Tüm içerik veride:** `src/data/islemler.json` (prosedür metinleri, başvuru blokları, belgeler,
  dilekçe şablonları, sihirbaz ağacı, SSS, mevzuat kaynakları, her işlemin "Dikkat edilmesi gerekenler"
  maddeleri `sikHatalar`). Yeni işlem eklemek çoğunlukla JSON işidir. `sikHatalar` maddesinin dayanağı
  `mevzuat` listesindeki bir kanuna bağlı olmalı (test denetler); mevzuat kaydında `ad`, `kisa`, `url` var.
- `src/data/il-ilce.json`: 81 il, 973 ilçe.
- `src/data/adliyeler.json`: 973 ilçenin bağlı olduğu faal adliye. **Elle düzenleme**;
  kaynağı `scripts/kaynak/hsk-adli-yargi-rehberi.txt` (HSK Adli Yargı Rehberi, 21.10.2026) ve
  `scripts/kaynak/adalet-acm-siteleri.txt`, üretici `scripts/adliye-uret.mjs`. Dilekçe sayfası `?adliye=`
  değerini bu listede doğrular (`adliyeAdiDogrula`); listede yoksa alana yazmaz.
- `src/data/tapu-mudurlukleri.json`: il → TKGM bölge müdürlüğü ve ilçe → tapu müdürlüğünün TKGM'deki adı
  (tamamı büyük harfse yalnızca harf büyüklüğü düzeltilir, `resmiAd`) ve adres/telefon/e-postası.
  Ham kaynak `scripts/kaynak/tkgm-tapu-mudurlukleri.json` (973 tapu müdürlüğü, 25.11.2026), üretici
  `scripts/tapu-uret.mjs`. Ham listede şüpheli görünen alanlar (ortak telefon, hatalı e-posta, yanlış il)
  veride `null` yazılır ve sitede gizlenir; kurallar `supheliAlanlar` fonksiyonunda. İşlemler sayfası bu
  dosyayı yalnızca tapu işlemi açılınca yükler (~150 KB). Dilekçe sayfası `?tapu=` değerini bu listede
  doğrular (`tapuAdiDogrula`); listede yoksa alana yazmaz.
- `src/data/site.js`: iletişim ayarları (hata bildirimi e-postası, GitHub repo adı) ve ziyaretçi istatistiği
  ayarı `istatistik` (varsayılan `{ saglayici: null, kimlik: null }` = KAPALI). Gönderim `src/lib/istatistik.js`:
  GoatCounter, betik yüklemeden, çerezsiz; yalnızca sayfa yolu (+ ?tur/?islem) ve işlem kimlikli olaylar
  (`islem-ac`, `pdf-indir`, `bos-form-indir`, `sihirbaz-sonuc`, `sihirbaz-bilgi`). DNT/GPC açıksa sayım yok.
- **Dilekçe/PDF:** `src/lib/dilekce-model.js` (şablon → bölümler; önizleme ve PDF aynı modeli kullanır),
  `src/lib/pdf.js` (pdf-lib + fontkit, A4, 2,5 cm kenar, 12 pt Liberation Serif, doldurulabilir AcroForm
  boş form). Dilekçeler HMK m. 119 düzeninde: başlık, taraflar, KONU, AÇIKLAMALAR, DELİLLER,
  HUKUKİ NEDENLER, SONUÇ VE İSTEM, tarih/imza, EKLER.
  **Otomatik sığdırma:** tek sayfayı aşan dilekçe için `DUZENLER` sırayla denenir (alt sınır 11 pt,
  14 pt satır aralığı, 2 cm kenar); hiçbiri sığmazsa normal düzenle çok sayfa ve sonuç–imza–ekler aynı
  sayfada. `pdfDuzeni` PDF üretmeden sayfa sayısını verir (önizlemenin altındaki "PDF 2 sayfa olacak" bilgisi).
- **Alan açıklamaları:** her dilekçe alanında `ipucu` (alanın altındaki tek satır) ve "Bu alana ne
  yazmalıyım?" kutusu için `aciklama`, `nereden`, `ornek`. Yeni alan eklerken üçü de zorunlu (test kontrol eder).
- **Otomatik doldurma:** `src/lib/dilekce-baglantisi.js` işlem penceresinden dilekçeye `?adliye=` ve
  (tapu işleminde) `?tapu=` taşır; dilekçe sayfasında ilçeye göre bulan yardımcılar var.
- **Doğrulama:** `src/lib/dogrulama.js` (T.C. no algoritması, yaş kuralları, süre uyarıları,
  alanlar arası çelişki/koşullu zorunluluk).
- Diğer: `src/lib/adliye.js`, `bloklar.js`, `hata-bildir.js` (e-posta + GitHub issue), `odak.js`
  (pencerelerde odak hapsi), `metin.js` (HTML kaçışı, Türkçe büyük harf).

## Kurallar (bozma)
- **Doğruluk kritik.** Hukuki içerik kaynaklı olmalı (TMK, HMK, 4787, 5490, Noterlik Kanunu...).
  Emin olmadığın hukuki bilgiyi yazma; Umut'a sor ve avukat kontrolü öner.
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
  il/ilçe, adliye/tapu adı asla gönderilmez (test kontrol eder). İstatistiği Umut açar; kendin açma.
- Dilekçe formu tek sütun; alan parçaları arasındaki boşluk `.dk-alan` kuralından gelir. 13 px altı yazı kullanma
  (`text-xs` dilekçe sayfasında yok; test kontrol eder). Dokunma alanları en az 24 px.
- Dilekçe şablonlarında `{alan}'` gibi ek-kesme kalıbı kullanma (test kontrol eder).

## Bekleyen işler (öncelik sırası Umut'ta)
1. Yeni işlemler: vesayet, kıymetli evrak iptali, gaiplik, vasiyetnamenin açılması.
2. Küçük adliyelerde ayrı sulh hukuk / aile mahkemesi olmayabilir; dilekçe başlığı yine
   "SULH HUKUK MAHKEMESİ'NE" diyor (adliye yönlendirir ama ideal değil; güvenilir veri yok).
3. Yayın öncesi: 404 sayfası, GitHub reposu, git e-postası, avukat kontrolü
   (soru listesi PLAN.md → "Avukat kontrolü listesi": dilekçe metinleri, alan açıklamaları, "Dikkat edilmesi
   gerekenler" maddeleri, isim davasında davalı nüfus müdürlüğü, tapu davasında Hazine'nin de davalı olup olmadığı).
4. Ziyaretçi istatistiği: Umut GoatCounter hesabı açıp site kodunu `src/data/site.js`'e yazacak (altyapı hazır, kapalı).
5. Sonraya: yapay zekâ yönlendirme asistanı (sunucu gerekir), site içi arama (işlem sayısı 10'u geçince).
6. Boş formda tapu dilekçesi tek sayfaya en sıkı düzenlerden biriyle sığıyor; elle yazma satırları
   14 pt (yaklaşık 5 mm) aralıklı. Elle doldurma zor gelirse boş formda alt sınır yükseltilebilir.
7. **Faz 4 (deploy) yalnızca Umut isteyince.**
