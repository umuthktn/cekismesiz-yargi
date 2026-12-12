# Çekişmesiz Yargı Rehberi — Portfolyo Planı

> Hedef: Yarım kalmış statik siteyi; doğru içerikli, düzgün mimarili, yayında ve
> GitHub/LinkedIn'de gösterilebilir bir portfolyo projesine dönüştürmek.
> Konum: Bilgilendirme rehberi + örnek dilekçe hazırlayıcı. Hukuki tavsiye vermez.

Durum işaretleri: [x] bitti · [ ] yapılacak · (!) kritik

---

## Mevcut durum analizi (19 Kasım 2026)

### Güçlü yanlar
- Temiz ve tutarlı görsel tasarım, mobil uyumlu menü
- Yasal uyarı modalı (checkbox onayı) iyi düşünülmüş
- Dilekçe formu → canlı önizleme → PDF/yazdırma akışı çalışıyor
- Düzenli README

### (!) Güven ve doğruluk sorunları
1. Hakkımızda: "Adalet Bakanlığı ve TBB ortak projesi" ifadesi → resmi kurum taklidi. **[x] Kaldırıldı**
2. Yanıltıcı metinler: "Tüm süreçler dijital ortamda", "sisteme giriş yapın" (giriş sistemi yok), "blockchain". **[x] Düzeltildi**
3. SSS: "E-Devlet üzerinden veraset ilamı alınabilir" → yanlış; e-Devlet sadece önceden alınmış belgeyi gösterir. **[x] Düzeltildi**
4. Veraset ilamında **noter yolu yok**. Oysa nüfus kayıtları açıksa en hızlı yol noter.
5. Veraset belgelerinde "veraset ve intikal vergisi ilişik kesme belgesi" ön şart gibi gösterilmiş; vergi dairesi adımı yanlış sırada.
6. **Mahkeme tutarsızlığı:** 5 dilekçenin hepsi "SULH HUKUK MAHKEMESİ"ne hitaben yazılmış; prosedürler sayfası ise isim değişikliği, tapu, ergin kılınma ve evlenme izni için "Asliye Hukuk" diyor. Her işlem için görevli merci resmi kaynaktan doğrulanmalı.
7. **Kapsam sorunu:** İsim değişikliği (nüfus müdürlüğüne karşı açılan dava) ve tapu iptal/tescil davası çekişmesiz yargı işi değil. "Kayıp tapu" ise mahkeme değil tapu müdürlüğü işlemi. Bu işlemler ya çıkarılmalı ya da "çekişmeli/idari işlem" diye ayrıca etiketlenmeli.
8. **Uydurma veriler:** İşlemler sayfasındaki adres "<İl> Adalet Sarayı, <İlçe>" diye otomatik üretiliyor; çalışma saatleri sabit "09:00-17:00". Gerçek veri değil → resmi adliye arama linkiyle değiştirilmeli.
9. Süre bilgileri ("6 ay–2 yıl", "1-3 ay") kaynaksız.
10. Hiçbir sayfada kaynak linki ve "son kontrol tarihi" yok.

### Teknik sorunlar
- Git yoktu. **[x] Kuruldu, orijinal hal ilk commit'te**
- Not: `npm install` Windows'ta kullanıcının kendi bilgisayarında çalıştırılmalı (node_modules repoda yok)
- Tailwind CDN üzerinden geliyor (production için uygun değil), Font Awesome ve Google Fonts da CDN
- Header/footer 4 sayfada + 5 dilekçe sayfasında kopyala-yapıştır (9 kopya)
- 5 dilekçe sayfası neredeyse aynı kod → tek şablon + veri dosyası olmalı
- Mobil menü kodu 3 yerde tekrar ediyor (main.js içinde 2 kez + her sayfada inline); şans eseri çalışıyor
- İl-ilçe listesi sadece 5 il, JS içine gömülü
- Form validasyonu yok: TC kimlik no doğrulaması, zorunlu alanlar, tarih kontrolü
- SEO yok: meta description, Open Graph, favicon, sitemap, robots.txt
- Erişilebilirlik: hiç aria etiketi yok, sosyal medya linkleri `href="#"`
- KVKK notu yok: kullanıcı TC no giriyor; verinin tarayıcıdan çıkmadığı açıkça yazılmalı
- Dilekçe sayfaları formu (TC no dahil) localStorage'a kaydediyor → ortak bilgisayarda risk; Faz 3'te kaldırılmalı veya kullanıcıya sorulmalı
- Lisans yok, deploy yok, test yok

---

## Yol haritası

### Faz 0 — Altyapı (~30 dk)
- [x] git init + orijinal halin commit'i
- [x] Acil güven düzeltmeleri (sahte kurum ifadesi, yanıltıcı metinler)
- [ ] GitHub'da repo aç, push et (git e-posta ayarını gerçek GitHub e-postanla değiştir) → "Yayın günü kontrol listesi", B ve C
- [x] ~~LICENSE (MIT) ekle~~ → karar (5 Aralık 2026): lisans verilmiyor, tüm hakları saklı ("Kararlar")

### Faz 1 — İçerik doğruluğu (~2-3 saat) (!)
- [x] Her işlem için kaynak bulundu (TMK, HMK, Noterlik Kanunu, 4787 s. Kanun)
- [x] Veraset ilamı: noter yolu + mahkeme yolu, ne zaman hangisi
- [x] Görevli mahkeme düzeltildi: veraset ve ergin kılınma → sulh hukuk, evlenme izni → aile mahkemesi; dilekçelerde "Davacı" → "Talep eden"
- [x] Kapsam kararı: önce çıkarıldı, sonra doğru bilgiyle geri eklendi
  - İsim değişikliği: HMK 382'de çekişmesiz sayılıyor; uygulamada asliye hukuk, davalı nüfus müdürlüğü (TMK 27, NHK 36)
  - Tapu: yalnızca "tapu kaydında kimlik bilgisi düzeltme" (TMK 1027, sulh hukuk, davalı tapu müdürlüğü). Kayıp tapu ve tapu iptal-tescil kapsam dışı
- [x] Uydurma adres/saat kaldırıldı → harita araması + TNB bağlantısı
- [x] Kaynaksız süre bilgileri kaldırıldı
- [x] Her prosedüre "Kaynaklar" + "Son kontrol" eklendi
- [ ] Kaynak linklerini tarayıcıda tek tek tıklayıp kontrol et (mevzuat.gov.tr)
- [x] Evlenme izni: tutulmasına karar verildi (çekişmesiz yargı işi)
- [ ] Bonus: bir hukuk öğrencisi/avukata içeriği kontrol ettir ve README'de belirt (çok değerli)

### Faz 2 — Mimari ✅ (20 Kasım 2026)
- [x] Vite (çok sayfalı) + Tailwind v3 (PostCSS); tüm CDN'ler kaldırıldı, paketler npm'den
- [x] İçerik veriye taşındı: `src/data/islemler.json` (prosedür blokları, kaynaklar, başvuru blokları, dilekçe şablonları, SSS)
- [x] Prosedürler, işlemler ve ana sayfa kartları JSON'dan render ediliyor
- [x] 5 dilekçe sayfası → tek `dilekce.html?tur=...` şablonu (şablon/alan tutarlılığı veri üretilirken kontrol edildi)
- [x] Ortak header/footer tek kaynaktan (`src/components/layout.js`)
- [x] 81 il / 973 ilçe (`scripts/il-ilce-uret.mjs`, kaynak: memleketim-tr-cities, MIT)
- [x] Inline JS'ler sayfa modüllerine ayrıldı, tekrar eden menü kodu temizlendi
- [x] CodePen logosu olan `justice.svg` kaldırıldı → özgün terazi illüstrasyonu (`public/images/terazi.svg`)
- [x] Hakkımızda: abartılı/yanlış ifadeler ("en üst düzey güvenlik", "dijital dönüşüm") yerine dürüst metin
- [x] Footer: sahte e-posta ve `href="#"` sosyal medya linkleri kaldırıldı
- [x] Prosedürlerden "Başvuru yerini gör" butonu → `islemler.html?islem=...` ile doğrudan işlem açılıyor
- [x] Tarayıcı testi (Playwright/Chrome): 4 sayfa, 5 işlem akışı, 5 dilekçe, PDF indirme, mobil menü, HTML kaçışı — hatasız

### Faz 3 — Kalite ✅ (20 Kasım 2026)
- [x] Renk sistemi: tek lacivert skalası (mor tonlu indigo kaldırıldı), erişilebilir bakır tonu (beyaz/bakır 3.07 → 4.94), gradient başlıklar sadeleştirildi
- [x] Sayfa geçişleri: View Transitions API (menü sabit, içerik kayarak gelir), `prefers-reduced-motion` desteği
- [x] Menü, footer ve veriden üretilen içerik build sırasında HTML'e gömülüyor (Vite eklentisi `parcaEkle`): titreme/kayma yok, JS kapalıyken de okunuyor
- [x] Form doğrulama: T.C. kimlik no algoritması, zorunlu/isteğe bağlı alanlar, ileri tarih ve yaş kuralları (ergin kılınma 15+, evlenme izni 16)
- [x] Eksik alan varsa PDF/yazdır öncesi özet; "Yine de indir" seçeneği (boş alanlar elle doldurulabilir)
- [x] Gizlilik notu; dilekçe verisi hiçbir yere kaydedilmiyor
- [x] Erişilebilirlik: odak hapsi (focus trap), kapanınca odağın geri dönmesi, Escape ve arka plana tıklama ile kapatma, görünür odak çerçevesi, `aria-invalid`/`aria-describedby`
- [x] SEO: meta description, favicon, Open Graph görseli (`public/og-gorsel.png`), theme-color
- [x] Ölü linkler (`href="#"`) kaldırıldı
- [x] Birim testleri (Vitest, 42 test): T.C. doğrulama, yaş/tarih, HTML kaçışı, Türkçe büyük harf, veri tutarlılığı, build HTML'i
- [x] Lighthouse (mobil, yerel sunucu): Erişilebilirlik 100, En İyi Uygulamalar 100, SEO 100, Performans 89–93
  - Performanstaki kayıp yerel test sunucusundan (sıkıştırma/önbellek yok); Vercel/Netlify bunları otomatik sağlar → Faz 4'te tekrar ölçülecek
- [x] sitemap.xml, robots.txt ve og:image'ın tam adresi (5 Aralık 2026, `SITE.adres`'ten build sırasında)

### Faz 3.5 — İçerik ve özellik genişletme ✅ (20 Kasım 2026)
- [x] Yeni işlem: **Mirasın reddi** (TMK 605–610, 615; sulh hukuk; 3 aylık süre; hükmen ret kapsam dışı olarak açıklandı)
- [x] Yeni işlem: **Kadın için bekleme süresinin kaldırılması** (TMK 132; aile mahkemesi; AYM 2025/181 ile kural yürürlükte)
- [x] **Yönlendirme sihirbazı** (`yardim.html`, menüde "İşlem Bul"): sorular → "Bu işlem için gelmişsiniz" veya bilgi sonucu; veri `islemler.json > sihirbaz`
- [x] ~~Belge kontrol listesi~~ → Umut'un kararıyla kaldırıldı (20 Kasım 2026). Belgeler işlem penceresinde bilgi olarak gösterilmeye devam ediyor.
- [x] Belgeler başvuru metinlerinden ayrıldı → `belgeler` alanı
- [x] Dilekçe motoru: seçim (açılır liste) alanı, boş isteğe bağlı alanın satırı otomatik çıkar, 3 aylık süre için **uyarı** (kesin hesap değil)
- [x] Testler 42 → 100 (sihirbaz ağacı bütünlüğü, belgeler, alan tipleri, Font Awesome ikonlarının varlığı)
- [x] Menü 768/1024/1280 genişlikte taşmıyor

### ✅ Dilekçe ve PDF yenilemesi (20 Kasım 2026)
- [x] 7 dilekçenin hepsi işleme özel olarak HMK m. 119 düzeninde yeniden yazıldı: "{ADLİYE} NÖBETÇİ ... MAHKEMESİ'NE" başlığı, taraflar, KONU, AÇIKLAMALAR, DELİLLER, HUKUKİ NEDENLER, SONUÇ VE İSTEM, tarih/imza, EKLER
- [x] Görevli mahkeme ve taraf sıfatı işleme göre: talep eden (sulh/aile) veya davacı–davalı (isim: nüfus müdürlüğü, tapu: tapu müdürlüğü); ergin kılınmada veli bilgisi ve iki imza
- [x] html2pdf.js (ekran görüntüsü) kaldırıldı → pdf-lib ile vektör PDF: A4, 2,5 cm kenar, 12 pt Liberation Serif (OFL), seçilebilir metin, sayfa numarası, başlık/imza/ekler bölünmez
- [x] Her işlem için doldurulabilir boş form (AcroForm alanları + koşullu satırlar için onay kutuları)
- [x] Önizleme PDF ile aynı modelden üretiliyor (A4 kâğıt görünümü); Yazdır düğmesi PDF'i yeni sekmede açıyor
- [x] Alan ile bitişik noktalama ("…),") satır başına düşmüyor
- [x] Bekleme süresi: vefat + "eşle yeniden evlenme" çelişkisi formda uyarılıyor; boşanma kararı satırı yalnızca boşanmada çıkıyor
- [x] Testler 100 → 133 → 163 → 167
- [x] (22 Kasım 2026) Dilekçe: PDF İndir/Yazdır formun altında, doldururken ekranın altında sabit çubuk; eksik alan özeti düğmelerin hemen üstünde
- [x] Prosedürler: mobilde "Bölümler" düğmesi (alttan açılan panel, okunan bölüm adıyla) ve "Başa dön"; yan menüde okunan bölüm vurgulanıyor
- [x] Mobilde sayfa başlıkları küçüldü, ana sayfadaki terazi görseli yalnızca geniş ekranda
- [x] Sihirbaz adımları tarayıcı geçmişine işleniyor: geri/ileri tuşları sorular arasında gezer
- [x] Ortak sayfa genişliği: kenar boşluğu ekranla artar (16→40 px), çok geniş ekranda içerik 1280 px'te durur; evlenme izni ikonu kalp oldu
- [x] Yasal uyarı: onay penceresi kaldırıldı; işlem penceresinin başında sade, kalıcı bir şerit (24 Kasım 2026) (her işlemin dolu ve boş PDF'i metin olarak geri okunup denetleniyor)
- [x] (25 Kasım 2026) Dilekçe sayfası performansı: içerik JS hazırlanana kadar görünmez (CLS 0,75 → 0,02); önizleme yazı tipi 750 KB TTF → 44 KB WOFF2 alt kümesi (`npm run veri:font`), önce cihazdaki Times New Roman. Lighthouse mobil (yerel): performans 38–61 → 91, LCP 6,5 → 2,9 sn. Aynı ortamda ana sayfa 92, işlemler 90
- [ ] Dilekçe metinlerini bir avukata okutmak → aşağıdaki "Avukat kontrolü listesi"

### ✅ Dilekçe: sığdırma, alan açıklamaları, otomatik doldurma (25 Kasım 2026)
- [x] **PDF otomatik sığdırma:** önce normal düzen (12 pt, 18 pt satır, 2,5 cm kenar); tek sayfayı aşarsa sırayla sıkı düzenler (önce satır aralığı ve bölüm boşlukları, sonra 11,5 pt, en son kenar). Alt sınırlar 11 pt, 14 pt satır, 2 cm kenar. Hiçbiri sığmazsa normal düzenle çok sayfa; sonuç ve istem, imza ve ekler son sayfada birlikte
  - Gerçekçi örneklerle (tests/dilekce-ornekleri.js) önce: dolu 1, 2, 2, 2, 2, 2, 2 sayfa; boş form 7 × 2 sayfa → sonra hepsi 1 sayfa
  - En sıkı düzen normal sayfanın yaklaşık 1,5 katı metin alır; daha uzun dilekçe 2 sayfa olur
  - Önizlemenin altında, PDF birden fazla sayfa olacaksa "Metin tek sayfaya sığmadığı için PDF 2 sayfa olacak." bilgisi (PDF motorunun kendi ölçümü; motor ve yazı tipleri forma yazmaya başlayınca arka planda iner)
- [x] **Alan açıklamaları (yedi dilekçe, 62 alan):** her alanda `aciklama`, `nereden`, `ornek`; formda kapalı başlayan "Bu alana ne yazmalıyım?" kutusu. e-Devlet hizmet adları turkiye.gov.tr'den doğrulandı: Nüfus Kayıt Örneği Belgesi Sorgulama, Yerleşim Yeri (İkametgâh) ve Diğer Adres Belgesi Sorgulama, Tapu Bilgileri Sorgulama, Tapu Bilgileri Sorgulama (Mirasçısı Olduğunuz Kişi Adına). e-Devlet'te yurt içi "ölüm belgesi" hizmeti bulunamadı; ölüm tarihi için yalnızca "ölüm belgesi / nüfus kayıt örneği" deniyor
- [x] **Tapu müdürlüğü otomatik doldurma:** işlem penceresi `&tapu=` ekler; dilekçe adı TKGM listesinde doğrular. Dilekçede "Tapu müdürlüğümü bilmiyorum, taşınmazın ilçesine göre bul" yardımcısı. Ad TKGM'deki addır (21 ad birden fazla ilde aynı, ör. Yenişehir; TKGM de il eklemeden yazıyor)
- [x] İsim davasındaki nüfus müdürlüğü otomatik doldurulmuyor; yalnızca açıklama var
- [x] İşlem penceresi: telefonda alt çubukta yalnızca düğme (375 px'te 173 → 65 px); tapu kutusunda e-posta yalnızca @ işaretinden bölünüyor
- [x] Adres çubuğundan gelen adliye adı da (`?adliye=`) HSK listesinde doğrulanıyor; listede yoksa alana yazılmıyor (Umut'un kararıyla)
- [x] Testler 195 → 243 → 259

### ✅ Performans, erişilebilirlik, form düzeni, "Dikkat" kutuları, istatistik altyapısı (26 Kasım 2026)
Ölçüm: `npm run build` + `npm run preview`, `npx lighthouse` (mobil ve `--preset=desktop`), yerel makinede.
- [x] **İş 1: Dilekçe sayfası masaüstünde kaymıyor.** Neden: Poppins gelince uzun başlık genişliyor, "Boş Form" düğmesi alt satıra düşüyor, form 60 px aşağı kayıyordu. Başlık + düğme ızgaraya alındı; Poppins gelene kadar ölçüsü Poppins'e uydurulmuş Arial ("Poppins Yedek", size-adjust). Masaüstü CLS 0,27 → 0,014, performans 86 → 100 (yedi dilekçede CLS en fazla 0,028)
- [x] **İş 2: İşlem Bul.** Sihirbazın ilk sorusu build sırasında HTML'e gömülü (`src/render/sihirbaz.js`); JS kapalıyken de görünür. Masaüstü CLS 0,141 → 0,002, performans 94 → 100
- [x] **İş 3: Dilekçe sayfası telefonda.** LCP öğesi `#dilekce-not` (notu olmayan işlemde başlık veya gizlilik satırı); JS'i (içerik gizliydi) ve yazı tiplerini bekliyordu (Font Awesome 158 KB, Lighthouse ilk boyamadan önce inen yazı tipini engelleyici sayıyor). Font Awesome yerine 45 ikonluk alt küme (4 KB yazı tipi + 3 KB CSS, `npm run veri:ikon`); başlık ve not satır içi betikle ilk boyamada. Mobil LCP 2,87 → 1,36–1,67 sn, performans 91 → 99–100. Diğer sayfalarda mobil FCP 2,7 → 1,4–1,8 sn
- [x] **İş 4:** Mobil menü düğmesi 18×28 → 44×44 px (ikon yerinde, menü yüksekliği aynı)
- [x] **İş 5:** "Bu alana ne yazmalıyım?" ve "…bilmiyorum" bağlantıları 28 px; alt düğme çubuğu kullanıcı forma girince yapışıyor (açılışta form alanını örtüyordu). Mobil erişilebilirlik dört dilekçede 96 → 100, yedisinde 100
- [x] **İş 6:** "Nasıl Yapılır?" gövde metni geniş ekranda 70ch. 1440 px'te en uzun satır 110 → 75 karakter (ortanca 99 → 67). İçerik değişmedi
- [x] **İş 7:** Dilekçe formu tek sütun (en fazla 640 px); kısa alanların (T.C. no, tarih) kutusu kısa. Yardım metinleri 12 → 14 px (13 px altı yazı 69 → 0); sıra etiket–kutu–hata–ipucu–yardım, aralar 6 px, alanlar arası 28 px
- [x] **İş 8:** Tapu: "(isteğe bağlı)" eki seçime göre (mirasçı seçilince kalkar, aria-required eklenir); tapu müdürlüğü ipucu genel ifade
- [x] **İş 9: "Dikkat edilmesi gerekenler"** (yedi işlem, 24 madde, `islemler.json` → `sikHatalar`): her madde mevzuat.gov.tr'deki güncel metinle karşılaştırılan bir dayanağa bağlı. Mevzuata Tapu Sicili Tüzüğü eklendi. "Nasıl Yapılır?" bölümlerinin sonunda kutu, işlem penceresinde bağlantı
- [x] **İş 10: Ziyaretçi istatistiği altyapısı (KAPALI).** GoatCounter; `src/data/site.js` → `istatistik` boşken hiçbir istek yok. Açılınca yalnızca sayfa yolu (+ ?tur/?islem) ve işlem kimlikli olaylar gider; DNT/GPC açıksa hiç sayım yok. Hakkımızda'daki açıklama istatistik açılınca build sırasında eklenir
  - (1 Aralık 2026) GoatCounter kodu `site.js`'e yazıldı; sayım alan adı listesine bağlandı, liste boş (kapalı). Yayından sonra panelde bir sayımın göründüğünü kontrol et (istek tam adres yerine yalnızca site kökünü Referer olarak gönderiyor)
- [x] Testler 259 → 323

### ✅ Dört yeni işlem ve resmî mevzuat metinleri (27 Kasım 2026)
- [x] **İş 0:** `npm run veri:mevzuat` → TMK, TTK, HMK (istenen) ile NK, NHK, 4787 sayılı Kanun ve Tapu Sicili
  Tüzüğü (eski işlemlerin atıfları için) mevzuat.gov.tr'den indirilip `scripts/kaynak/mevzuat/` altında; dört yeni
  işlemin 51 maddesi `scripts/kaynak/yeni-islemler-alintilar.md`'de aynen. Kaynak testi: verideki her atıf, kanun
  bazında kayıtlı metinde aranıyor. Eski 7 işlemin 50 atfının hepsi bulundu (geçemeyen yok). mevzuat'a TTK eklendi
- [x] **Vasi Atanması (Kısıtlama)** — TMK m. 397, 403–415, 419–420, 438; m. 407 güncel (7499 s. K., 2024).
  Dilekçe: 5 sebep; "kendi isteğim" (m. 408) seçilince vesayet istenen kişinin alanları gizlenir
- [x] **Kıymetli Evrak (Çek / Senet) İptali** — TTK m. 4–5, 645, 651–652, 757–765, 778, 818; asliye ticaret.
  Adliye otomatik doldurma yok (`adliyeOtomatik: false`), yerine uyarı ve HSK bağlantısı
- [x] **Gaiplik Kararı** — TMK m. 31–35, 44–45, 131, 588; HMK m. 382/2-a-4, 383. Süre (1 yıl / 5 yıl) dolmadıysa
  PDF hazırlanmıyor (yeni `enAzGecmis` kuralı)
- [x] **Vasiyetnamenin Açılması** — TMK m. 531–532, 538–541, 559–560, 576, 595–598; veraset bölümüyle karşılıklı bağlantı
- [x] Sihirbaz: ana ekranda en fazla 4 konu; "Evlilik" ile "18 yaşından küçüğüm" birleşti, yeni "Kaybolan bir yakınım var
  veya vasi atanması gerekiyor" konusu; gaiplikte süre ara sorusu
- [x] Motor: koşullar tek yerde (`src/lib/kosul.js`: değer listesi, "alan dolu", alan gizleme), koşullu ek taraf ve konu,
  `ileriOlabilir`, `ayniOlabilir`, `enAzGecmis`, `adliyeOtomatik`
- [x] sonKontrol 27 Kasım 2026; testler 323 → 536

### ✅ Mevzuat bekçisi (1 Aralık 2026)
- [x] `npm run bekci`: verideki bütün madde atıfları (318 atıf, 94 farklı madde, 7 kanun) güncel metinle karşılaştırılır; rapor `bekci-raporu.md`. Çıkış 0/1/2. Taban metni değiştirmez
- [x] Atıf ayrıştırıcısı testle ortak (`scripts/lib/mevzuat-atif.mjs`); kaynak testi artık metin içi atıfları ve dilekçe hukuki nedenlerini de denetliyor
- [x] Aylık iş akışı `.github/workflows/mevzuat-bekcisi.yml` (issue açar; açık issue varsa yorum ekler)
- [x] İlk sonuç (1 Aralık 2026): 27 Kasım'daki taban metne göre değişiklik yok
  - Bilinen sınır: "m. 382 ve devamı" yalnızca 382 sayılır (HMK 383–388 genel kaynak listesinde ayrıca denetleniyor; TMK 426, 432 ve 438'in devamı denetlenmiyor). Maddenin kenar başlığı karşılaştırılmaz
  - Bilinen durum: mevzuat.gov.tr'nin IPv6 adresi yok; bazı DNS'lerde Node'un `fetch`'i zaman aşımına uğruyor. İndirme bu yüzden IPv4 ile

### ✅ Otomatik testler (CI) ve bekçinin genişletilmesi (2 Aralık 2026)
- [x] CI: `.github/workflows/testler.yml` (npm ci, testler, build, ağsız üreticiler + `git diff --exit-code`); Node sürümü `.nvmrc`
- [x] HSK indiricisi (`scripts/lib/adliye-kaynak.mjs`): HSK sayfasından güncel PDF'i bulur, indirir, çevirir. 21.10.2026 tarihli
  PDF'ten kayıtlı `hsk-adli-yargi-rehberi.txt` **birebir** üretildi (1004 satır). Adalet Bakanlığı site listesi de otomatik indiriliyor
- [x] Bekçi üç bağımsız denetim: mevzuat, adliye, tapu (`scripts/bekci.mjs`; `npm run bekci`, `bekci:mevzuat`, `bekci:adliye`, `bekci:tapu`).
  Ham metni değil sitede kullanılan sonucu karşılaştırır; her denetim kendi etiketiyle issue açar
- [x] Veri güncelliği artık elle takip edilmez: adliye ve tapu verisini ayda bir bekçi denetler. Değişiklik çıkınca veri elle ve
  bilinçli güncellenir (adımlar: CLAUDE.md → "Bekçi issue açarsa yapılacaklar"). İl-ilçe listesi için otomatik denetim yok;
  yeni veya kalkan ilçe HSK rehberinden fark edilir
- [x] İstatistikte geliş kaynağı (hâlâ KAPALI): sayfa görüntülemede yalnızca gelinen sitenin kökü; site içi geçişte, uygulamadan
  gelişte (android-app://), IP/yerel adreste ve olaylarda gönderilmez. Hakkımızda'daki not güncellendi
- [x] **İlk gerçek çalıştırmanın bulguları (2 Aralık 2026; Umut'un onayıyla aynı gün veriye işlendi):**
  - Adliye eşlemesi: 973 ilçede değişiklik yok
  - Adliye sitesi: Bakanlık listesinde İstanbul Anadolu Adliyesi'nin sitesi var (`istanbulanadolu.adalet.gov.tr`), bizde yok. Yeni
    değil, bizim eksiğimiz: listede "ADLİYESİ" yerine "ADALET SARAYI" yazdığı için 21 Kasım'daki aktarımda atlanmış (arşivdeki
    Mart 2026 ve 17 Kasım 2026 kopyalarında da var). Düzeltildi: 14 ilçede "Resmî site" bağlantısı çıkıyor
  - TKGM, 25 Kasım'dan sonra üç iletişim bilgisini değiştirmiş: Adıyaman Merkez telefonu, Polatlı adresi, Mudurnu telefonu.
    Ham liste 02.12.2026 tarihli hâliyle yenilendi
  - Bakanlık listesinde sitesi olmayan tek ağır ceza merkezi artık Sandıklı

### ✅ Tarayıcı testleri, son denetim tarihi, Dependabot, issue şablonu, UYAP kutusu (2 Aralık 2026)
- [x] **Tarayıcı testleri (Playwright, `tests/e2e/`, `npm run test:e2e`):** Chromium masaüstü ve mobil bütün senaryolar, WebKit
  (iPhone) `@temel` etiketli akışlar. CI'da build'den sonra çalışır; düşerse rapor yüklenir. Yeniden deneme yok (kararsız test gizlenmesin)
  - Testin bulduğu hata (düzeltildi): telefonda ekranın altındaki "Bu alana ne yazmalıyım?" kutusuna ilk dokunuş boşa gidiyordu.
    Alt düğme çubuğu odaklanma anında yapışıp dokunulan yerin üstüne geliyordu. Çubuk artık kullanıcı forma ilk kez yazınca yapışıyor
  - Otomasyonun sınırları: JavaScript kapatılınca tarayıcı `<noscript>` içeriğini yine de çizmiyor (gerçek kullanıcı ayarından farklı);
    uyarılar sayfadaki varlıklarıyla denetleniyor. Yazdırma penceresi denetlenemiyor; "Yazdır"ın PDF'i yeni sekmede açtığı deneniyor
    (ekransız Chromium'da sekme PDF'i dosya olarak alıyor, test onu okuyor)
- [x] **Issue şablonu** (`.github/ISSUE_TEMPLATE/icerik-hatasi.yml`, issue formu): sayfa, bölüm, adres, ne yanlış, doğrusu ne, kaynak;
  en üstte "herkese açıktır, kişisel bilgi yazmayın" uyarısı; boş issue kapalı, e-posta iletişim bağlantısı. Sitedeki GitHub bağlantısı
  bu formu açıp sayfa/bölüm/adres alanlarını doldurur; adresteki adliye, tapu ve diğer parametreler atılır
- [x] **Online başvuru kutusu (UYAP Vatandaş Portalı):** işlem penceresindeki başvuru bilgisinde, mahkemeye başvurulan 11 işlemin
  hepsinde (verasette yalnızca mahkeme yolunda, kıymetli evrakta da). İçerik tek veri parçası (`islemler.json` → `uyap`); işlemlerde
  yalnızca `{ "tip": "uyap" }` işareti. Kaynak: HMK m. 445 (kaynak testi ve bekçi izliyor; bekçi artık 95 madde) ve Adalet
  Bakanlığı'nın portal kullanım kılavuzu. Doğrulanamayan noktalar avukat listesinde
- [x] **Dependabot** (`.github/dependabot.yml`): npm ve GitHub Actions ayda bir; minor/patch tek PR'da; en çok 3 (Actions 2) açık PR;
  yeni sürüm 14 gün beklenir (cooldown). Dependabot PR'larında testler.yml (tarayıcı testleri dahil) çalışır
- [x] **Son otomatik denetim tarihi:** `src/data/denetim.json` (mevzuat, adliye, tapu). İlk değer 2 Aralık 2026 (yerelde `npm run bekci`:
  üçü de değişiklik yok). Footer'da en eskisi yazılır ("… en son 2 Aralık 2026'da otomatik olarak denetlendi."); Hakkımızda'da
  bekçinin ne yaptığı ve "Son kontrol" (insan) ile farkı anlatılır. Bekçi iş akışının ikinci işi ("tarih") yalnızca "değişiklik yok"
  diyen denetimin tarihini yazar ve commit eder; depoya yazma izni yalnızca o iştedir

### ✅ Geri bildirim, paylaş, harç hesaplama notu, yeni SSS (3 Aralık 2026)
- [x] **"Anlaşılır mıydı?"** Nasıl Yapılır?'da 11 işlem bölümünde ve dilekçede (PDF indirilince, bir kez). Olaylar
  `anlasilir-evet|hayir:<işlem>`, `dilekce-kolay-evet|hayir:<işlem>`; ✕ için olay yok. Yalnızca sayım açıksa görünür; istatistik
  kapalı olduğu için şu an sitede yok. Görünür hâl, tarayıcı testlerinde ayrı bir build'le (`dist-e2e`, deneme alan adı
  `rehber.example`, ağ yakalama) deneniyor; gerçek GoatCounter'a istek gitmiyor
  - Düzeltme: telefonda ✕ kendi satırına düşüp kutuda boş alan bırakıyordu. Satır artık iki sütunlu grid: içerik solda, ✕ sağda
    (telefonda üst köşede, geniş ekranda ortada). Kutu telefonda 142 → 90 px; masaüstü aynı. e2e yerleşimi ölçüyor
  - Düzeltme: e2e "yazdır" testi indirmeyi yeni sekme açıldıktan sonra dinlediği için yük altında kaçırabiliyordu; dinleyici artık
    tıklamadan önce kuruluyor (dilekçe testleri chromium-mobil'de 5 tekrar, 220/220)
- [x] **Paylaş düğmesi:** Nasıl Yapılır? başlıklarında ve işlem penceresinde. Adres yalnızca rehberin bölümü; `navigator.share` →
  pano → seçilebilir alan. Metin her işlemin `paylasimSorusu`'ndan ("Veraset İlamı (Mirasçılık Belgesi) nasıl alınır? Çekişmesiz
  Yargı Rehberi"). İstatistik açıksa `paylas:<işlem>` olayı
- [x] **Harç hesaplama notu:** harç satırı olan 7 işlemin belge listesinde ("Harcı UYAP Vatandaş Portalı'ndaki harç hesaplama
  hizmetiyle de hesaplayabilirsiniz."). Tek veri parçası (`harcHesaplama`); kaynak, UYAP kutusundaki kılavuzla aynı. Doğrulanan:
  portalın "Tüm Hizmetler" listesinde "Harç Hesaplama – Avukat, Vatandaş Portal" (3 Aralık 2026). Giriş şekli, menü yolu ve tutar yazılmadı
- [x] **SSS: yeni dört işlem** (gaiplik, çek/senet iptali, vasi atanması, vasiyetname); SSS 8 → 12. Cevaplar yalnızca işlemin
  sitedeki içeriğinden; test, her cevaptaki atıfın işlemin kendi metninde zaten geçtiğini denetler. Her cevabın sonunda rehbere bağlantı

### ✅ Geçmiş taraması, Firefox, son okuma (5 Aralık 2026)
- [x] **Git geçmişi taraması:** sonuç ve yayın günü yapılacaklar Faz 4'te ("Git geçmişi, yayın günü"). Geçmiş değiştirilmedi
- [x] **Firefox masaüstü** (`firefox-masaustu`, 1280×800) bütün senaryoları çalıştırır: dilekçe PDF'i, sihirbaz, işlem penceresi,
  paylaş (pano yedeği dahil), axe. Sayfa geçişi testleri yalnızca Chromium'da; Firefox'ta sayfaların geçişsiz ve tam görünür açıldığı
  ayrıca denetleniyor. "Yazdır" (yeni sekmedeki PDF) yalnızca Chromium'da. CI üç tarayıcıyı da kurar
  - [x] Yerelde çalıştırılamadı (Windows, Playwright'ın firefox.exe'sini başlatmıyor: `spawn UNKNOWN`). İlk sonuç CI'da (Linux,
    6 Aralık 2026): iki test altyapısı sorunu düzeltildi, Firefox 145 geçti, 0 düştü (ayrıntı: "Yayın günü kontrol listesi", C)
- [x] **Son okuma:** "mirasbırakan" bitişik (Medeni Kanun'daki yazım; sitede 59 yer + test ve belgeler), ergin kılınmada "velâyet"
  (2 yer), yasal uyarıda "resmî kurum" (footer, Hakkımızda, README). Son kontrol tarihi 5 Aralık 2026. `tests/yazim.test.js`
  - Not: resmî TMK metninin kendisinde de 2 yerde ayrı yazım var (m. 25 ve m. 505); kaynak metne dokunulmadı

### ✅ Yayın günü, bölüm A: kod hazırlıkları (5 Aralık 2026)
Git geçmişine dokunulmadı; push ve deploy yok. Her madde ayrı commit.
- [x] **Tek ayar:** `src/data/site.js` → `SITE.adres` (https://cekismesiz-yargi.vercel.app) ve `SITE.yayinDurumu` (`'beta'` | `'acik'`).
  Canonical, og:url, og:image, sitemap.xml, robots.txt ve istatistiğin alan adı yalnızca buradan okunur; adres kaynakta başka hiçbir
  yerde yazılı değil (test denetler)
- [x] **CLAUDE.md:** kişisel satırlar çıkarıldı (ad, lakap, sınıf, iletişim ve üslup tercihleri, e-posta). Proje kuralları kaldı
- [x] **Beta:** her sayfada `noindex, nofollow` ve vercel.json'da `X-Robots-Tag`; menüde "Beta" rozeti; yasal şeritte ve Hakkımızda'da
  "Site deneme (beta) aşamasındadır. İçerik resmî kaynaklarla doğrulandı; bir hukukçu tarafından henüz gözden geçirilmedi."
  `'acik'` olunca hepsi kalkar (iki durum da testli). Rozet 768 px'te menüye sığmadığı için md–lg arasında logo ikonu gizleniyor
- [x] **404 sayfası:** sitenin menüsü, footer'ı ve tasarımıyla; Ana Sayfa ve İşlem Bul bağlantıları; her zaman noindex. Vercel bulunamayan
  her adreste çıktı kökündeki 404.html'i gösterir; sayfa her derinlikte (`/a/b/c`) çalışsın diye bağlantılar köke göre. Sayım adresle
  değil sabit `/404.html` yoluyla (yazılan adres kişisel bilgi içerebilir)
- [x] **Arama motoru ve paylaşım:** robots.txt (Disallow yok: noindex görülebilsin), sitemap.xml (6 sayfa), her sayfada canonical,
  og:url, tam adresli og:image (1200 × 630, boyutlar dosyadan okunur) ve twitter:card. 404'te canonical yok
- [x] **vercel.json (build sırasında üretilir):** build ve çıktı, güvenlik başlıkları, zorunlu `frame-ancestors 'none'`, hash'li
  CSP (Report-Only), `/assets/` için bir yıl önbellek. Node sürümü `package.json` → `engines` (22.x)
  - CSP doğrulaması: tarayıcı testlerindeki `chromium-csp` projesi politikayı zorunlu modda uygular. @temel akışlar (dilekçe PDF'i,
    sihirbaz, işlem penceresi, paylaş, istatistik açık adreste geri bildirim satırı), sayfa geçişi ve Yazdır'da ihlal **sıfır**.
    Bir yem testi, izinsiz satır içi betiğin ve izinsiz dış isteğin gerçekten engellendiğini gösterir
  - `data:` ve `blob:` izni gerekmedi. `object-src 'none'` ile Chrome'un PDF görüntüleyicisi blob sekmesinde PDF'i yine açıyor
    (kurulu Chrome ile ayrıca denendi). Bulunan tek ihlal kaynağı düzeltildi: Yazdır'ın yeni sekmesindeki `style="…"`lı bekleme yazısı
- [x] **İstatistik açık:** `alanAdlari` = `SITE.adres`'in alan adı. Vercel önizleme adresleri (`…-git-…`, dağıtım kimlikli), www'li hâl,
  tünel ve yerel adresler sayılmaz (testli). Hakkımızda'daki istatistik notu görünüyor. Tarayıcı testlerindeki ayrı istatistik build'i
  (dist-e2e) kaldırıldı; tek build, sitenin adresi ağ yakalamayla yerel sunucuya yönlendiriliyor
- [x] **README son hâli** (ekran görüntüleri için yer tutucu: `docs/ekran/`), `package.json` lisansı `UNLICENSED`
- [x] **Lighthouse (yerel üretim build'i, 6 sayfa ve 404, mobil ve masaüstü):** Performans, Erişilebilirlik ve En iyi uygulamalar
  bölüm A'dan önceki ölçümle aynı (mobil performans 98–100, masaüstü 100; diğerleri 100). SEO 91–92 → 63–69: beta'daki `noindex`
  yüzünden bilerek ("dizine eklenebilir mi" denetimi); önceden düşen robots.txt denetimi artık geçiyor.
  Tek fark: dilekçe sayfası mobil performans 100 → 99 (simüle LCP 1,51 → 1,56–1,67 sn; tarayıcının gerçekte ölçtüğü LCP iki build'de
  de ~0,13 sn). Nedeni ölçüldü: beta rozeti ve notunun CSS'i (sıkıştırılmış ~100 bayt) Lighthouse'un yavaş ağ simülasyonunda bir
  gidiş-dönüş fazladan hesaplatıyor; eski CSS'le aynı sayfa 100'e dönüyor, yalnızca beta notunun kuralını çıkarmak yetmiyor.
  Bayt kırpılmadı (eşik birkaç on bayt, sonraki her değişiklikte yeniden kayar). Canlıda (HTTP/2) yeniden ölçülecek

### 🧭 Kararlar (5 Aralık 2026)
- **Lisans yok.** "Bu projenin kodu ve içeriği için bir lisans verilmemiştir; tüm hakları saklıdır. Kodu inceleyebilirsiniz; izinsiz
  kopyalanamaz ve kullanılamaz." LICENSE dosyası eklenmez; `package.json` → `"license": "UNLICENSED"`
- **Repo herkese açık** (`umuthktn/cekismesiz-yargi`). Bu yüzden CLAUDE.md'den kişisel satırlar çıkarıldı; geçmiş B'de temizlenecek
- **Adres:** https://cekismesiz-yargi.vercel.app (alan adı alınmadı). Değişirse yalnızca `SITE.adres` değişir, build vercel.json'u yeniler
- **Site içi arama iptal.** Neden (repodaki duruma göre): 11 işleme menü, ana sayfadaki kartlar, Nasıl Yapılır?'daki bölüm listesi ve
  İşlem Bul sihirbazı zaten götürüyor; arama ayrı bir dizin ve arayüz bakımı demek
- **Yapay zekâ yönlendirme asistanı ertelendi** (Faz 5 duruyor). Neden (repodaki notlara göre): site tamamen statik ve kişisel veri
  tarayıcıdan çıkmıyor; asistan sunucu, gizli API anahtarı, istek ve maliyet sınırı ister; cevapların yalnızca doğrulanmış içerikten
  gelmesi ve Avukatlık Kanunu m. 35 sınırı ayrı tasarım ve test gerektirir
  - Not: bu iki kararın gerekçesi claude.ai sohbetinde farklı konuşulduysa burası düzeltilecek

### 🚀 Yayın günü kontrol listesi
Sıra: B → C → D → E. Her adımdan sonra durum buraya işlenir.

**B. Git geçmişi temizliği** (tarama ve ayrıntı: Faz 4 → "Git geçmişi, yayın günü")
- [x] (6 Aralık 2026) Yedek: `git bundle create … --all` → `cekismesiz-yargi-yedek-2026-12-05.bundle` (Masaüstünde, proje klasörünün
  dışında; tam geçmiş, eski HEAD cfa786f; `git bundle verify` geçti). Yeniden yazım önce bu yedekten açılan bir klonda denendi
- [x] `git filter-repo` (tek seferde): yazar ve işleyen `umzi@local` → `212724184+umuthktn@users.noreply.github.com` (`--mailmap`);
  6 commit'teki `Claude-Session:` satırı silindi, boş satır artığı yok; 78581dc'nin mesajındaki "Claude-Session satırı" ifadesi
  "oturum bağlantısı satırı" oldu (`--message-callback`); `tools/__pycache__/` çıkarıldı (`--path … --invert-paths`)
- [x] Karar: CLAUDE.md'nin eski 27 sürümündeki 4 kişisel satır da silindi (`--replace-text`; "Dil: Türkçe." kuralı kaldı)
- [x] Doğrulama: HEAD'in ağacı aynı (6ae38a2), commit sayısı 81 (silinen yok), tek kimlik noreply, "Claude-Session" 0, pycache yok,
  tarama (81 commit): mesaj bulgusu 0, içerik bulguları yalnızca zararsızlar (+ PLAN.md'nin bu taramayı anlatan metni). `user.email`
  bu repoda noreply. Not: PLAN.md'de geçen eski commit kimlikleri (30a433c, 7f68342, beec7c1, d64fb98…) yeniden yazımdan önceki geçmişe ait
**C. GitHub**
- [x] (6 Aralık 2026) Repo `umuthktn/cekismesiz-yargi` (ad `SITE.github` ile aynı: hata bildir bağlantıları ve rozet buna gider), ilk
  push (`main`). Repo şimdilik **özel**; herkese açmak Umut'un kararı (açılınca README'deki rozet ve issue bağlantıları herkese çalışır)
- [x] Actions → "Testler" yeşil (6 Aralık 2026, üçüncü çalıştırma, 66299fa): birim testleri, build, tarayıcı testleri ve veri
  tutarlılığı geçti. Tarayıcı testleri 514 geçti, 0 düştü, 22 atlandı: Chromium masaüstü 147/0/6, Chromium mobil 148/0/5,
  **Firefox 145/0/8**, WebKit 36/0/0, CSP 38/0/3 (geçen/düşen/atlanan; atlananlar yalnızca mobil, yalnızca Chromium veya yalnızca
  CSP projesine ait testler). Oraya kadar:
  İlk çalıştırma (Linux): birim testleri ve build geçti; tarayıcı testlerinde Chromium masaüstü 147,
  Chromium mobil 148, WebKit 36, CSP 38 test geçti, düşen yok. **Firefox (ilk sonuç): 136 geçti, 9 düştü, 8 atlandı.** Düşenlerin
  hepsi istatistik açık adresteki testler; neden testin yönlendirme yardımcısı: Firefox özgün Host başlığını da gönderiyor, yerel
  vite preview onu engelliyordu (sitenin hatası değil). Bu çalıştırmada "Veri tutarlılığı" adımı önceki adım düştüğü için çalışmadı.
  İkinci çalıştırma (düzeltmeyle): o 9 test geçti; Firefox 144 geçti, 1 düştü (ilk çalıştırmada geçen "yerel sunucuda: satır yok,
  sayım yok"). Neden yine test: ağ yakalama açıkken bütün istekler bittiği hâlde Firefox "networkidle"a hiç geçmedi (60 sn).
  "Sayım yapılmadı" denetimleri `sayimYapilmadi` yardımcısına alındı (load + bir görev turu; sayım load'dan önce gönderilir).
  Bu beklemenin sayımı yakaladığı Chromium ve WebKit'te 150 denemede doğrulandı; üçüncü çalıştırmada Firefox'ta da geçti
- [ ] Dependabot ilk gün 2 PR açtı: Tailwind 3 → 4 (build düşüyor) ve Font Awesome 6 → 7 (tarayıcı testleri düşüyor). İkisi de büyük
  sürüm geçişi; birleştirilmedi, karar Umut'ta
- [x] "New issue" sayfasında "İçerik hatası" formu görünüyor (Umut, 11 Aralık 2026)
- [ ] Issues → Labels: `icerik-hatasi` etiketi oluşturulacak (12 Aralık 2026'da GitHub'da yoktu; yoksa formdan gelen issue etiketsiz kalır)
- [ ] Settings → Code security: "Dependabot alerts" ve "Dependabot security updates" açık
- [x] Actions → "Bekçi (mevzuat, adliye, tapu)": ilk çalıştırma GitHub'da 6 Aralık 2026. Mevzuat ve adliyede değişiklik yok (bot son
  denetim tarihini commit'ledi: 8db0e71, yani bot'un push'u çalışıyor). Tapu bekçisi TKGM listesinde 3 iletişim bilgisi değişikliği
  yakaladı (#3: Hınıs adresi, Silifke ve Arsin telefonu; önemli değişiklik yok) ve bunlar veriye işlendi (11 Aralık 2026). İşlenirken
  TKGM'de #3'ten sonra gelen bir değişiklik daha vardı (Bağcılar telefonu); Umut'un onayıyla o da işlendi. Ham liste 11.12.2026
**D. Vercel** ✅ (6 Aralık 2026): site yayında, https://cekismesiz-yargi.vercel.app; `main`'e her push'ta Vercel siteyi yeniden yayınlıyor
- [x] GitHub reposu içe aktarıldı; proje adı `cekismesiz-yargi` (adres `SITE.adres` ile aynı)
- [x] Ayarlar vercel.json'dan: `npm run build` → `dist`; Node 22.x (`engines`). Ortam değişkeni yok
- [x] Önizleme dağıtımları (her PR/dal) istatistikte sayılmaz (testli)
**E. Canlı kontroller** (sonuçlar Claude'un canlı sitedeki kontrolünden, 6 Aralık 2026)
- [x] Güvenlik başlıkları bütün sayfalarda ve dosyalarda var. Aynı siteden bile çerçeve içinde açılma engelli
- [x] noindex hem `X-Robots-Tag` başlığında hem meta etiketinde var
- [x] Olmayan adres 404 durum koduyla sitenin özel 404 sayfasını gösteriyor
- [x] robots.txt ve sitemap.xml (6 sayfa) canlı adresi gösteriyor. canonical ve og:url doğru, og-gorsel.png açılıyor
- [x] `/assets/` dosyaları `Cache-Control: … max-age=31536000, immutable` ile geliyor
- [x] Konsolda CSP ihlali yok. Sayfalarda localhost, rehber.example veya gc.zgo.at izi yok
- [x] "Anlaşılır mıydı?" satırları görünüyor
- [x] GoatCounter (cekismesiz-yargi.goatcounter.com): ziyaretler panelde görünüyor (Umut, 11 Aralık 2026). Önizleme adreslerinin
  sayılmadığı testli
- [x] iPhone kontrolü (dilekçe doldurma, PDF indirme, Yazdır, paylaş menüsü): çalışıyor (Umut, 11 Aralık 2026)
- [x] Paylaşım önizlemesi: WhatsApp'ta paylaşım görseli çıkıyor (Umut, 11 Aralık 2026)
- [ ] (İsteğe bağlı) Lighthouse'u canlı adresten çalıştır (6 sayfa ve 404, mobil ve masaüstü) → README'deki tabloyu güncelle
**Yayından sonra**
- [ ] Kullanıcı testi: 3–5 kişiye gerçek bir senaryo verip (ör. "babanız vefat etti, ne yapmalısınız?") izlemek; takıldıkları yerler not edilir
- [ ] Avukat kontrolü ("Avukat kontrolü listesi"); bitince README'deki ve beta cümlesindeki "gözden geçirilmedi" ifadesi güncellenir
- [ ] Beta'yı kaldırma: `SITE.yayinDurumu = 'acik'` → build → test → commit (noindex, X-Robots-Tag, rozet ve beta cümlesi kalkar)
- [ ] CSP: canlıda birkaç hafta "Report Only" uyarısı görülmezse zorunlu moda geçirmek (`scripts/lib/vercel-ayari.mjs`, başlık adı)
- [ ] Google Search Console: mülkü doğrula (vercel.app alt adresi için HTML etiketi veya dosya), sitemap.xml'i gönder (beta kalktıktan sonra)
- [ ] LinkedIn paylaşımı (ekran görüntüleri ve tanıtım animasyonu hazır: `docs/ekran/`)

### ⚖️ Avukat kontrolü listesi (yayın öncesi) — "Avukata sorulacaklar"
- [ ] Yedi dilekçenin metni (HMK m. 119 düzeni, talep cümleleri, deliller, ekler)
- [ ] Alan açıklamaları, "nereden bulunur" ve örnek metinleri (`islemler.json` → her alanın `aciklama`, `nereden`, `ornek`)
- [ ] İsim davasında davalı olarak hangi nüfus müdürlüğünün yazılacağı (nüfus kaydının bulunduğu yer mi, davacının yerleşim yeri mi; uygulama farklı olabiliyor). Şu an alan boş geliyor, açıklama "adliyenin ön bürosuna sorun" diyor
- [ ] Tapu davasında davalının yalnızca tapu müdürlüğü mü, yoksa Hazine ile birlikte mi gösterileceği
- [ ] (Claude'un önerisi) Ergin kılınmada velayet anne ve babada birlikteyse ikisinin de rızası ve imzası gerekir mi? Dilekçede tek veli alanı var
- [ ] (Claude'un önerisi) Evlenme izni dilekçesindeki "olağanüstü durum" örneğinin (birlikte yaşama ve beklenen çocuk) uygun olup olmadığı
- [ ] "Dikkat edilmesi gerekenler" maddeleri (24 madde, `islemler.json` → `sikHatalar`); özellikle tapu maddeleri (Tapu Sicili Tüzüğü m. 75/1 yalnızca kadastrodan kaynaklanan ad/soyad/baba adı hatalarını kapsıyor; m. 74/4'te ilgililerin yazılı oluru alınamazsa 659 sayılı KHK'ya göre işlem yapılacağı yazıyor, mahkeme kararından söz etmiyor)
- [ ] (Claude'un önerisi, eklenmedi) Mirasın reddinde "reddettiğiniz pay çocuklarınıza geçer" uyarısı: TMK m. 611'e göre pay, reddeden önceden ölmüş gibi geçer; ama en yakın yasal mirasçıların tamamı reddederse miras iflas hükümlerine göre tasfiye edilir (m. 612). İki maddenin birlikte nasıl yazılacağından emin olmadığım için madde eklemedim
- **Dört yeni işlem (27 Kasım 2026)**
  - [ ] (a) Kıymetli evrak: asliye ticaret mahkemesinin yargı çevresi pratiği (bazı asliye ticaret mahkemeleri birden
    çok ilçeye bakıyor; HSK verimizde yok) ve çekte bankaya bildirim (kanunda doğrulanabilen bir hüküm bulunamadığı için
    sitede bir şey yazılmadı)
  - [ ] (a') TTK m. 5/4 metni "ticari dava" diyor; kıymetli evrak iptali gibi ticari nitelikteki çekişmesiz yargı
    işlerinde de asliye hukuk mahkemesi bakar mı? Asliye ticaret olmayan yerde dilekçe başlığı "ASLİYE TİCARET" mi
    kalmalı, yoksa "ASLİYE HUKUK (TİCARET MAHKEMESİ SIFATIYLA)" mı olmalı?
  - [ ] (a'') Bonoda muhatap olmadığı için ödeme yasağının kime yöneltileceği; dilekçede genel olarak "senedin
    ödenmesinin yasaklanmasına" yazıldı (TTK m. 757, 778)
  - [ ] (b) Vesayet (kısıtlama) kararına itiraz yolu ve süresi: TMK m. 461/2 "vesayet makamının kararlarına karşı
    tebliğden itibaren 10 gün içinde denetim makamına itiraz" diyor; HMK m. 387 çekişmesiz yargı kararlarına karşı
    "öğrenmeden itibaren iki hafta içinde istinaf" diyor (özel düzenlemeler saklı). Kısıtlama kararına hangisi
    uygulanır? Sitede yazılmadı
  - [ ] (b') Yakınların (eş, çocuk, kardeş) kısıtlama talep etme hakkının açık dayanağı; dilekçede "TALEP EDEN"
    sıfatı uygun mu? Sitede yalnızca "durumu bilen yakın dilekçeyle mahkemeye iletebilir" yazıldı (TMK m. 419)
  - [ ] (b'') Hükümlünün kendi isteğiyle başvurusu (TMK m. 407/1) formda ayrı seçenek değil; ana babanın ergin çocuğu
    için başvurusunda "velâyet altında bırakılma" (TMK m. 419/3) dilekçede ayrıca istenmeli mi?
  - [ ] (c) Vasiyetnamenin açılması için başvuru dilekçesi pratiği: teslim dilekçeyle mi, tutanakla mı yapılıyor;
    vasiyetname noterde saklanıyorsa talep edenin dilekçesi yeterli mi?
  - [ ] (d) Gaiplik nedeniyle evliliğin feshinde görevli mahkeme. Metinden okunabilen: TMK m. 131 eşin feshi gaiplik
    başvurusuyla birlikte veya ayrı davayla isteyebileceğini, ayrı davada davacının yerleşim yeri mahkemesini söylüyor;
    4787 s. K. m. 4 TMK İkinci Kitap'taki aile hukuku işlerini aile mahkemesine veriyor. Sitede mahkeme adı yazılmadı
  - [ ] (e) TMK m. 588 (Hazinenin istemiyle gaiplik): talimatta "asliye hukukta görülür" denmişti; kayıtlı metinden
    doğrulanamadığı için sitede mahkeme adı yazılmadı
  - [ ] (e) Gaiplikte kişi Türkiye'de hiç yerleşmemişse dilekçedeki "son yerleşim yeri mahkemenizin yargı
    çevresindedir" cümlesi uygun değil; ayrı bir seçenek gerekir mi?
  - [ ] (e) Dört yeni dilekçenin metni, alan açıklamaları ve 20 yeni "Dikkat" maddesi
- **Online başvuru, UYAP Vatandaş Portalı (2 Aralık 2026)** — sitede yalnızca HMK m. 445/2, 445/4 ve Adalet Bakanlığı'nın portal
  kullanım kılavuzundaki bilgi yazıldı; aşağıdakiler yazılmadı
  - [ ] (a) Mirasın reddinin UYAP'tan e-imzalı dilekçeyle yapılması uygulamada kabul görüyor mu?
  - [ ] (b) Çekişmesiz işler (değişik iş) Vatandaş Portalı'ndan hangi seçenekle açılır?
  - [ ] (c) Bu sitedeki PDF dilekçe portala yüklenip e-imzayla imzalanabilir mi?

### ⏳ Bekleyenler ve hatırlatmalar (Umut'un istekleri)
- [x] **İçerikte hata bildir** (20 Kasım 2026): her prosedür bölümünde, işlem penceresinde, dilekçe önizlemesinin altında ve footer'da. E-posta (umuthaktantopur@gmail.com) veya GitHub Issues (umuthktn/cekismesiz-yargi; repo açılınca çalışır). Ayar: `src/data/site.js`
- [x] "İçeriğe geç" (skip link) bağlantısı eklendi
- [ ] **Yapay zekâ yönlendirme asistanı** → ertelendi (5 Aralık 2026, "Kararlar"); Faz 5 duruyor
- [x] ~~**Site içi arama**~~ → iptal (5 Aralık 2026, "Kararlar")
- [ ] **Süre hesaplayıcı** → eklenmedi: sürenin başlangıcı kişiye göre değişiyor, son günün tatile denk gelmesi kuralı kaynaklarda farklı yorumlanıyor; %100 tutarlılık sağlanamadığı için yalnızca uyarı var
- [x] **İşlemler kartları sıkılaştı (25 Kasım 2026):** telefonda yatay kart; 375 px'te 7 kartın yüksekliği 2728 → 1266 px
- [x] **Menü isimleri (25 Kasım 2026):** "Prosedürler" → "Nasıl Yapılır?", "İşlemler" → "Başvuru ve Dilekçe" (dosya adları ve URL'ler aynı)
- [x] **Tapu ve noter bağlantıları (25 Kasım 2026):** noter → TNB resmî "Noter Bul" sayfası; tapu → ilçenin tapu müdürlüğü + TKGM'nin resmî "Bağlı Müdürlükler" listesi (973 ilçe, `scripts/tapu-uret.mjs`, `tests/tapu.test.js`)
- [x] **Tapu kutusunda adres/telefon/e-posta (25 Kasım 2026, Umut'un kararıyla: şüphelileri gizleyerek göster).** TKGM ham listesinde 973 müdürlüğün hepsinde adres, telefon ve e-posta var. Gizleme kuralları yalnızca listenin kendi içindeki çelişkilere bakar (`scripts/tapu-uret.mjs` → `supheliAlanlar`):
  - Telefon: aynı numara farklı illerde veya 3+ kayıtta geçiyorsa (Bingöl, Elazığ, Malatya ve Tunceli'deki 40 müdürlükte ortak "(424) 2801204-2801205"); alan kodunu o ildeki başka hiçbir kayıt kullanmıyorsa (Tokat/Sulusaray'da Sivas kodu 346)
  - E-posta: "…@tkgm.gov.tr" biçiminde değilse (hotmail/windowslive adresleri, sonuna "yazdır" eklenmiş, yarım veya Türkçe karakterli adresler) ya da iki kayıtta ortaksa (Burdur–Kemer, Çerkezköy–Kapaklı)
  - Adres ve telefon: kaydın il alanı hatalıysa (Hekimhan ve Karlıova'da "ELAZIĞ")
  - Sonuç: 973 müdürlükte 41 telefon, 16 e-posta, 2 adres gizlendi. Gizlenen alan varsa kutuda resmî listeye yönlendiren not çıkar
  - Düzeltme: ilk raporda "Burdur/Kemer kaydının adresi de Burdur merkezle aynı" denmişti; yanlıştı, yalnızca e-postası aynı
  - Aynı binadaki iki müdürlüğün ortak telefonu gizlenmez (Denizli: Merkezefendi–Pamukkale, Eskişehir: Odunpazarı–Tepebaşı). 96 kaydın adresi yalnızca "Hükümet Konağı"; TKGM'deki gibi gösteriliyor
- [x] Bekleyen çekişmesiz işler: vesayet (vasi atanması), kıymetli evrakın iptali, gaiplik kararı, vasiyetnamenin açılması (27 Kasım 2026)
- [x] **Adliye eşlemesi (21 Kasım 2026):** 973 ilçenin hepsi HSK Adli Yargı Rehberi'ne (21.10.2026) göre bağlı olduğu faal adliyeye eşlendi; kapanmış/birleştirilmiş adliyelere giden harita linkleri kaldırıldı. Kaynak dosyalar `scripts/kaynak/`, üretici `scripts/adliye-uret.mjs`, test `tests/adliye.test.js`
- [x] Dilekçede "Adliyemi bilmiyorum, ilçeme göre bul"; işlemler penceresinden gelince adliye alanı dolu gelir
- [x] Ana sayfa: "Hizmetlerimiz" → "Hangi işlem için buradasınız?"; karusel yerine 7 işlemin tamamı ızgarada
- [x] Geliştirme sunucusunda sayfa geçişlerinde stilsiz görünme (FOUC) giderildi: CSS artık HTML'den yükleniyor
- [x] İşlem penceresi: hangi il/ilçenin seçileceği yazıyor; dilekçe düğmesi mobilde altta sabit; formda yapılacak seçimler belirtiliyor
- [x] Mantık taraması düzeltmeleri: 300 günlük bekleme yalnızca kadınlar için (SSS + sihirbaz), 4787 m. 2 atfı, ölümü öğrenme < ölüm tarihi, 300 gün dolmuşsa uyarı, iki kişiye aynı T.C. no, tapuda mirasçı başvurusunda mirasbırakan adı zorunlu, kapsam dışı sonucunda işlem listesi

### Faz 4 — Yayın ve vitrin (~1-2 saat)
- [ ] Vercel deploy, GitHub'a bağla (her push'ta otomatik yayın) → "Yayın günü kontrol listesi", D
- [x] **İstatistik** (5 Aralık 2026): `alanAdlari` = `SITE.adres`'in alan adı; CSP `connect-src`'de GoatCounter izni var
- [ ] **Dependabot, repo açılınca:** Settings → Code security → "Dependabot alerts" ve "Dependabot security updates" açılacak
  (sürüm güncellemeleri `.github/dependabot.yml` ile kendiliğinden gelir: npm ve Actions ayda bir, küçükler tek PR'da, yeni sürüm
  14 gün beklenir). Bir paket güncellemesi yazı tipi veya ikon çıktısını değiştirirse CI'daki veri tutarlılığı adımı düşer;
  o PR'da `npm run veri:font` / `npm run veri:ikon` çalıştırılıp çıktı commit edilir
- [ ] **Issue şablonu, repo açılınca:** Issues → Labels'ta `icerik-hatasi` etiketi oluşturulacak (etiket yoksa GitHub formdan
  gelen issue'ya eklemez; 12 Aralık 2026'da henüz yoktu). "New issue" sayfasında "İçerik hatası" formu görünüyor (Umut, 11 Aralık 2026);
  "E-posta ile bildir" bağlantısı görünmeli
  (`mailto:` bağlantısının iletişim bağlantılarında çalıştığı GitHub belgelerinde açıkça yazmıyor; görünmezse sitenin Hakkımızda sayfasına bağlanır)
- [x] **CI, ilk çalıştırma:** Actions → "Testler" yeşil (6 Aralık 2026; ayrıntı: "Yayın günü kontrol listesi", C). README'deki rozet
  repo herkese açılınca herkese görünür
- [x] **Bekçi, ilk çalıştırma** (6 Aralık 2026; sonuç: "Yayın günü kontrol listesi", C). GitHub sunucuları bu sitelerden birine (mevzuat.gov.tr, hsk.gov.tr, adalet.gov.tr, tkgm.gov.tr) erişemezse o denetim "bekci-hatasi" açar; yedek plan: bekçi ayda bir yerelde çalıştırılır (`npm run bekci`)
  - Herkese açık repoda 60 gün hareket olmazsa GitHub zamanlanmış işi kapatır. Bekçi "değişiklik yok" dedikçe son denetim tarihini
    commit ettiği için (ayda bir bot commit'i) repo hareketli kalır. Üç denetim de iki ay üst üste değişiklik bulur veya hata verirse
    commit olmaz; o durumda GitHub e-postayla uyarır, iş Actions sayfasından tek tıkla açılır
  - main dalına koruma (branch protection) konursa github-actions bot'unun doğrudan push'una izin verilmeli; yoksa tarih işi düşer
- [ ] **Git geçmişi, yayın günü (tarama 5 Aralık 2026; geçmiş bu tarihte değiştirilmedi).** Kapsam: `git rev-list --all` ile ulaşılan
  69 commit, her commit'teki her dosyanın tam içeriği (599 blob, 15'i ikili; ikililerde yazdırılabilir dizgiler), bütün commit mesajları ve
  kimlikleri. gitleaks kurulu değil; aynı kapsamda tek seferlik betik kullanıldı (repoya eklenmedi). Gizli anahtar (BEGIN … PRIVATE KEY,
  sk-ant-, sk-, ghp_, github_pat_, gho_, AIza, AKIA, xox, eyJ…) **yok**. Öğrenci numarası **yok**. Bu bilgisayarın yerel yolları **yok**.
  Temizlenecekler:
  - Commit kimliği: 69 commit'in hepsi `Umut Haktan Toprucak <umzi@local>`. Yazar/işleyen e-postası gerçek adrese veya GitHub'ın
    noreply adresine çevrilmeli (`git filter-repo --mailmap`); sonra `git config user.email` de değişir
  - Commit mesajı: 6 commit'te `Claude-Session: https://claude.ai/code/session_…` satırı (d64fb98, d5e9cb6, d5f1618, 4480754,
    98efc4b, 8bdfc34). Bağlantı girişsiz açılmaz ama oturum kimliğini gösterir → satır silinmeli (`--message-callback`)
  - Dosya: `tools/__pycache__/sablon.cpython-310.pyc` (30a433c'de eklendi, 7f68342'de silindi). Python derleme artığı; içinde bulut
    oturumunun yolu var (`/sessions/rcw-…/mnt/cursorproje/tools/sablon.py`, aynı oturum kimliği) → geçmişten çıkarılmalı
    (`--path tools/__pycache__ --invert-paths`)
  - CLAUDE.md'deki kişisel satırlar 5 Aralık 2026'da dosyadan çıkarıldı; geçmişteki eski sürümleri için karar B'de ("Yayın günü kontrol listesi")
  Zararsız (dokunulmayacak):
  - `GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}` (mevzuat-bekcisi.yml): gizli değer değil, GitHub'ın kendi değişkenine atıf
  - E-postalar: 975 TKGM tapu müdürlüğü adresi (970 @tkgm.gov.tr, 1 @tkgm.gov, 4 hotmail, 1 windowslive; hepsi TKGM'nin herkese
    açık listesinden, sitede şüpheliler gizli), Liberation yazı tipi lisansındaki 5 adres, testlerdeki uydurma `parola@ornek.com`,
    ilk commit'teki (beec7c1) sahte `info@cekismesizyargi.com` (7f68342'de kaldırıldı)
  - T.C.: bilinen dört numara dışında algoritmaya uyan yalnızca `10000000078` (tests/dilekce-ornekleri.js; dosya başında "test numarası" diye yazıyor)
  - Yol: tests/istatistik.test.js'teki `file:///C:/Users/Ayse/dilekce.html` uydurma deneme adresi
  - public/og-gorsel.png'de C2PA içerik bilgisi ("Claude provided this file…"); kişisel bilgi yok
  - `.claude/launch.json` (npm run dev 5173, preview 4173) ve `.claude/settings.json` (izin listesi, git push yasak): kişisel yol veya bilgi yok
  - Dosyalar: geçmişte 156 yol, 19'u yalnızca geçmişte (eski statik site: css/, js/, documents/*.html, kontrol-listesi.html,
    tools/*.py ve yukarıdaki .pyc). .env, .tar, .zip, .pdf, settings.local.json **hiç yok**; 1 MiB'ı aşan blob yok (en büyüğü
    TTK metni, 1.047.132 bayt ≈ 0,999 MiB)
  Yayın günü sıra: yedek klon → filter-repo (kimlik, mesaj, .pyc) → aynı taramayı tekrar çalıştır → ilk push
- [x] README: canlı link, mimari şeması, Lighthouse skorları, "neden bu proje" (5 Aralık 2026). Ekran görüntüleri ve tanıtım animasyonu README'de (12 Aralık 2026, `docs/ekran/`)
- [ ] LinkedIn paylaşımı → "Yayın günü kontrol listesi", yayından sonra

### Faz 5 — Yapay zeka yönlendirme asistanı (opsiyonel, 2-3 gün)
- [ ] Kullanıcı durumunu anlatır → asistan hangi işlem, hangi merci, hangi belgeler diye yönlendirir
- [ ] Sadece sitenin doğrulanmış içeriğinden cevap verir (RAG), dilekçe yazmaz, hukuki görüş vermez
- [ ] Serverless backend (Azure Functions veya Vercel Functions), API anahtarı gizli
- [ ] İstek limiti (rate limit) ve maliyet sınırı
- [ ] Her cevapta kaynak linki + yasal uyarı

---

## Notlar
- Hukuki risk: Avukatlık Kanunu m. 35 nedeniyle kişiye özel hukuki görüş/strateji üreten bir şey yapılmayacak. Site genel bilgi ve boş şablon sunar.
- Dilekçeler "örnek şablon"dur; kullanıcıyı mahkemeye/notere yönlendirir.
