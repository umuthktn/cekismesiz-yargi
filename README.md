[![Testler](https://github.com/umuthktn/cekismesiz-yargi/actions/workflows/testler.yml/badge.svg)](https://github.com/umuthktn/cekismesiz-yargi/actions/workflows/testler.yml)

# Çekişmesiz Yargı Rehberi

Çekişmesiz yargı işleri için **kaynaklı bilgilendirme rehberi** ve **örnek dilekçe hazırlayıcı**.
Kullanıcı işlemini ve il/ilçesini seçer; nereye başvuracağını, hangi belgelere ihtiyaç duyduğunu görür ve
dilekçesini tarayıcıda doldurup yazdırabilir veya PDF olarak indirebilir.

> Bu site bağımsız bir öğrenci projesidir. Hiçbir resmî kurum, baro veya hukuk bürosuyla bağlantısı yoktur.
> İçerik genel bilgilendirme amaçlıdır ve hukuki tavsiye yerine geçmez.

## Kapsanan işlemler

| İşlem | Görevli merci | Dayanak |
|---|---|---|
| Veraset ilamı (mirasçılık belgesi) | Noter veya sulh hukuk mahkemesi | TMK m. 598, Noterlik K. m. 71/A |
| İsim değişikliği | Asliye hukuk mahkemesi (davalı: nüfus müdürlüğü) | TMK m. 27, NHK m. 36 |
| Tapuda kimlik bilgisi düzeltme | Önce tapu müdürlüğü, sonra sulh hukuk mahkemesi | TMK m. 1027 |
| Ergin kılınma | Sulh hukuk mahkemesi | TMK m. 12, HMK m. 383 |
| Evlenme izni (16 yaş) | Aile mahkemesi | TMK m. 124/2, 4787 s. K. m. 4 |
| Mirasın reddi | Sulh hukuk mahkemesi (mirasbırakanın son yerleşim yeri) | TMK m. 605–610 |
| Kadın için bekleme süresinin kaldırılması | Aile mahkemesi | TMK m. 132 |
| Vasi atanması (kısıtlama) | Sulh hukuk mahkemesi (vesayet makamı) | TMK m. 397, 404–415; HMK m. 382/2-b-19 |
| Kıymetli evrak (çek / senet) iptali | Asliye ticaret mahkemesi | TTK m. 4, 5, 651–652, 757–765, 778, 818 |
| Gaiplik kararı | Sulh hukuk mahkemesi | TMK m. 32–35; HMK m. 382/2-a-4, 383 |
| Vasiyetnamenin açılması | Sulh hâkimi (mirasbırakanın yerleşim yeri) | TMK m. 595–598 |

Mahkemeye başvurulan her işlemin başvuru bilgisinde, UYAP Vatandaş Portalı'ndan e-imzayla elektronik başvuru yapılabileceğini anlatan kısa bir kutu vardır (HMK m. 445/2, 445/4 ve Adalet Bakanlığı'nın portal kullanım kılavuzu). Portalda hangi seçenekle başvurulacağı doğrulanamadığı için yazılmaz; adliyenin ön bürosuna sorulması önerilir. Belge listelerindeki harç satırlarının yanında, harcın portaldaki harç hesaplama hizmetiyle de hesaplanabileceği yazar (tutar yazılmaz).

Her prosedürün altında kanun maddesi kaynakları ve son kontrol tarihi yer alır. Atıf yapılan kanunların resmî
metni mevzuat.gov.tr'den indirilip repoda saklanır (`scripts/kaynak/mevzuat/`, `npm run veri:mevzuat`); verideki
her madde atfının bu metinlerde gerçekten bulunduğu testle denetlenir.

## Öne çıkan özellikler

- **Yönlendirme sihirbazı:** Kullanıcı birkaç soruyu cevaplar, site ona hangi işlem için geldiğini ve sonraki adımları gösterir. Soru ağacı veride tanımlı; her yolun geçerli bir sonuca çıktığı testlerle denetlenir.

- **İçerik veriden üretilir:** Tüm prosedür metinleri, başvuru bilgileri ve dilekçe şablonları tek bir JSON dosyasında (`src/data/islemler.json`). Yeni bir işlem eklemek kod yazmayı gerektirmez.
- **Tek dilekçe motoru:** Beş ayrı dilekçe sayfası yerine `dilekce.html?tur=...` şablonu. Form alanları ve dilekçe metni JSON'dan üretilir; şablondaki her `{alan}` için formda karşılık olup olmadığı veri üretilirken kontrol edilir.
- **İçerikte hata bildir:** Her bölümde, sayfa ve bölüm bilgisi hazır doldurulmuş bir e-posta taslağı veya GitHub'daki "İçerik hatası" formunu açan bağlantı (sayfa, bölüm ve adres alanları dolu gelir; form herkese açık olduğu için kişisel bilgi yazılmaması uyarısıyla başlar; adres çubuğundaki adliye, tapu gibi bilgiler bağlantıya girmez). JavaScript kapalıyken de e-posta bağlantısı olarak çalışır.
- **Gizlilik:** Dilekçe bilgileri (T.C. kimlik no dahil) yalnızca tarayıcıda işlenir; hiçbir sunucuya gönderilmez, kaydedilmez.
- **Güvenlik:** Kullanıcı girdisi önizlemeye eklenmeden önce HTML kaçışından geçirilir.
- **81 il, 973 ilçe → bağlı adliye:** Her ilçenin hangi adliyenin yargı çevresinde olduğu, HSK'nın resmî *Adli Yargı Rehberi*'nden (21.10.2026) üretilir (`npm run veri:adliye`, indirmek için `node scripts/adliye-uret.mjs --indir`). Örneğin Kadıköy → İstanbul Anadolu Adliyesi. Harita bağlantısı bu resmî adliye adına, "Resmî site" bağlantısı Adalet Bakanlığı'nın adliye sitesine gider. Dilekçedeki adliye alanı seçilen ilçeye göre dolar; adres çubuğundan gelen ad HSK listesinde yoksa alana yazılmaz.
- **973 ilçe → tapu müdürlüğü:** Tapu işleminde ilçenin tapu müdürlüğü, adresi, telefonu, e-postası ve TKGM'nin o ili kapsayan resmî "Bağlı Müdürlükler" listesi gösterilir. TKGM listesinde kendi içinde çelişen alanlar (ör. 40 müdürlükte ortak telefon, hatalı e-posta) gösterilmez; yerine resmî listeye yönlendiren bir not çıkar. Dilekçedeki "Davalı Tapu Müdürlüğü" alanı, seçilen ilçeye göre müdürlüğün TKGM'deki adıyla dolar; adres çubuğundan gelen ad listede yoksa alana yazılmaz. Veri TKGM'nin 23 bölge müdürlüğü sayfasından alınır (`npm run veri:tapu`, indirmek için `node scripts/tapu-uret.mjs --indir`); 973 ilçenin her birinin listede tam bir karşılığı olduğu testle denetlenir. Noter için Türkiye Noterler Birliği'nin resmî *Noter Bul* sayfasına bağlanılır.
- **Build sırasında HTML üretimi:** Menü, footer ve veriden üretilen içerik küçük bir Vite eklentisiyle HTML'e gömülür. Sayfa titremeden açılır, JavaScript kapalıyken de içerik okunur.
- **Form doğrulama:** T.C. kimlik no algoritma kontrolü, zorunlu alanlar, ileri tarih ve işleme özel yaş kuralları.
- **Sayfa geçişleri:** View Transitions API ile yumuşak geçiş; desteklemeyen tarayıcılarda normal açılış.
- **Resmî dilekçe düzeni:** Her işlemin kendine özel dilekçesi var ve HMK m. 119'daki unsurları içerir: mahkeme başlığı, taraflar (T.C. kimlik no ve adres), konu, numaralı açıklamalar, deliller, hukuki nedenler, sonuç ve istem, tarih, imza, ekler. Görevli mahkeme (sulh hukuk, asliye hukuk, aile) işleme göre seçilir.
- **Gerçek PDF:** Dilekçe ekran görüntüsü olarak değil, [pdf-lib](https://pdf-lib.js.org/) ile vektör PDF olarak üretilir: A4, 2,5 cm kenar boşluğu, 12 punto, Times New Roman ölçülerinde Liberation Serif yazı tipi (Türkçe karakterler gömülü). Metin seçilebilir, sayfa bölünmesinde başlık ile içeriği ve imza bloğu birlikte tutulur. Tek sayfayı az farkla aşan dilekçe, satır aralığı ve boşluklar azaltılarak (gerekirse 11,5–11 punto, en az 2 cm kenar) tek sayfaya sığdırılır; sığmazsa sonuç, imza ve ekler son sayfada birlikte kalır.
- **Doldurulabilir boş form:** Her işlem için Acrobat ve tarayıcıda doldurulabilen form alanlı PDF; koşullu satırlar için onay kutuları.
- **Çelişki denetimi:** Birlikte seçilemeyecek seçenekler (ör. eş vefat ettiyse "eşle yeniden evlenme" sebebi) formda uyarılır.
- **Alan açıklamaları:** Dilekçedeki her alanın altında "Bu alana ne yazmalıyım?" kutusu: alanın ne olduğu (hukuki terimler sade dille), bilginin nereden bulunacağı (doğrulanmış e-Devlet hizmet adlarıyla) ve bir örnek. Form tek sütun; yardım metinleri en az 14 px, dokunma alanları en az 24 px.
- **Dikkat edilmesi gerekenler:** Her işlemin "Nasıl Yapılır?" bölümünün sonunda, o işlemde sık karşılaşılan yanlışları anlatan 3–5 madde (ör. mirasın reddinde 3 aylık süre, ret beyanının notere değil mahkemeye yapılması). Her maddenin dayanağı bir kanun maddesine bağlıdır ve mevzuat.gov.tr'ye bağlanır; dayanaksız madde testten geçmez.
- **Performans:** PDF kütüphanesi ve yazı tipleri ilk açılışta yüklenmez; kullanıcı forma yazmaya başlayınca (PDF'in kaç sayfa olacağını hesaplamak için) arka planda iner. Font Awesome'ın yalnızca kullanılan 45 ikonu yüklenir (158 KB yerine 4 KB; `npm run veri:ikon`). Poppins gelene kadar ölçüsü ona uydurulmuş Arial kullanılır, bu yüzden yazı tipi değişince sayfa kaymaz. Dilekçe başlığı ve notu ilk boyamada görünür; İşlem Bul'un ilk sorusu HTML'e gömülüdür.
- **"Anlaşılır mıydı?" (istatistikle birlikte açılır):** Nasıl Yapılır?'da her işlem bölümünün sonunda ve dilekçede PDF indirildikten sonra küçük bir evet/hayır satırı. Yalnızca evet/hayır ve işlem kimliği sayılır; serbest metin yoktur. "Hayır" deyince o bölümün bilgisiyle "İçerikte hata bildir" bağlantısı çıkar. Satır yalnızca sayım o ziyarette gerçekten açıksa görünür (karar sayfa çizilmeden verilir, kayma olmaz); istatistik kapalı olduğu için şu an sitede görünmez.
- **Paylaş:** Nasıl Yapılır?'da her işlem başlığının yanında ve işlem penceresinde. Telefonda paylaşım menüsü açılır; yoksa bağlantı panoya kopyalanır. Paylaşılan adres yalnızca o işlemin rehberidir (`/prosedurler.html#bölüm`); seçilen il/ilçe, adliye veya form bilgisi girmez.
- **Gizliliğe saygılı istatistik (kapalı):** GoatCounter ile çerezsiz sayım; GoatCounter'ın betiği yüklenmez, isteği sitenin kendi kodu gönderir. Yalnızca `src/data/site.js`'teki alan adlarında sayılır (tünel, önizleme ve yerel adresler sayılmaz). Yalnızca sayfa yolu, başka bir siteden gelindiyse o sitenin adı (ör. "https://www.linkedin.com"; gelinen sayfanın yolu ve sorgusu gitmez) ve işlem kimlikli olaylar (ör. "pdf-indir:veraset") gider. Form değerleri, il/ilçe ve adres çubuğundaki adliye/tapu adı gitmez. "Do Not Track" veya "Global Privacy Control" açıksa hiç sayım yapılmaz. Alan adı listesi şu an boş; hiçbir istek gitmez.
- **Erişilebilirlik:** Anlamsal HTML, odak hapsi, görünür odak çerçevesi, WCAG AA kontrastı, hareket azaltma tercihine uyum.

## Bekçi

Sitenin dayandığı resmî kaynaklar değişirse bunu fark eden üç bağımsız denetim (`npm run bekci`; tek tek: `npm run bekci:mevzuat`, `bekci:adliye`, `bekci:tapu`). Biri hata verirse diğerleri yine yapılır.

- **Mevzuat:** İçerikteki bütün madde atıflarını toplar (prosedürler, "Dikkat" maddeleri, dilekçelerin hukuki nedenleri), güncel metni mevzuat.gov.tr'den indirir ve kayıtlı metinle karşılaştırır. Dipnot numarası ve boşluk farkı sayılmaz; "(Değişik: …)" ve "(Mülga: …)" notları sayılır.
  Rapor: değişen madde, resmî bağlantı, sitede geçtiği işlem ve bölümler, eski ve yeni metin (değişen kelimeler işaretli).
- **Adliye:** HSK'nın sayfasından güncel Adli Yargı Rehberi PDF'ini bulur, indirir, satır satır denetleyerek çevirir ve ilçe → adliye eşlemesini sitedekiyle karşılaştırır. Adliye sitelerinin bağlantıları Adalet Bakanlığı'nın listesiyle karşılaştırılır.
- **Tapu:** TKGM'nin güncel listesini indirir; ilçe → tapu müdürlüğü eşlemesini ve adres, telefon, e-posta bilgilerini karşılaştırır. Şüpheli alan gizleme kuralları güncel listeye de uygulanır.
- Rapor (`bekci-raporu.md`) sade Türkçedir: "Saimbeyli (Adana): Feke → Kozan". Bir kaynak bile inmezse veya eksik görünürse o denetimin sonucu "değişti" değil "hata"dır. Çıkış kodu: 0 aynı, 1 değişti, 2 hata.
- GitHub Actions ayda bir çalıştırır ([mevzuat-bekcisi.yml](.github/workflows/mevzuat-bekcisi.yml)); her denetim kendi etiketiyle issue açar. Bekçi hiçbir kaynağı, veriyi veya içeriği kendisi değiştirmez.
- "Değişiklik yok" diyen denetimin tarihi `src/data/denetim.json`'a yazılır ve commit edilir (depoya yazma izni yalnızca bu adımda). Sitenin footer'ında en eskisi görünür: "Mevzuat, adliye ve tapu bilgileri en son 2 Aralık 2026'da otomatik olarak denetlendi." Hakkımızda sayfası bu otomatik denetimi, içeriğin insan tarafından yapılan "Son kontrol"ünden ayırarak anlatır.

## Kalite

- **Otomatik testler (CI):** main'e her push'ta ve pull request'te GitHub Actions birim testlerini, build'i, tarayıcı testlerini ve veri tutarlılığını denetler; tarayıcı testi düşerse Playwright raporu iş akışına eklenir ([testler.yml](.github/workflows/testler.yml)). Veri tutarlılığı: repodaki üretilmiş dosyalar (il-ilçe, adliye, tapu, ikon, yazı tipi, kanun alıntıları) kaynaklarından yeniden üretilir ve birebir aynı çıkmalıdır. Node sürümü `.nvmrc` dosyasındadır.
- **Bağımlılık güncellemeleri:** Dependabot npm paketlerini ve GitHub Actions sürümlerini ayda bir denetler; küçük güncellemeler tek pull request'te toplanır, yeni yayımlanan sürüm 14 gün beklenir. Her güncelleme PR'ında bütün testler çalışır.
- **Tarayıcı testleri** (Playwright, `tests/e2e/`): sitede gerçekten tıklayan senaryolar. Chromium masaüstü (1280×800) ve mobil (390×844) ile Firefox masaüstü bütün senaryoları, WebKit (iPhone) temel akışları çalıştırır (sayfa geçişi yalnızca Chromium'da; Firefox'ta sayfaların geçişsiz, normal açıldığı denetlenir): altı sayfa ve menüler, JavaScript kapalıyken içerik, İşlem Bul'un bütün yolları, Nasıl Yapılır? gezinmesi, 11 işlemin penceresi ve dilekçesi (indirilen PDF okunup denetlenir), özel dilekçe kuralları, sayfa geçişleri, axe erişilebilirlik taraması, gizlilik (form verisi hiçbir isteğe girmiyor, tarayıcıda saklanmıyor) ve dış adrese istek olmaması. Rastgelelik yok; tarih kuralları için tarayıcı saati sabit.
- **1144 birim testi** (Vitest): bekçi (mevzuat, adliye, tapu), doğrulama, metin yardımcıları, içerik verisinin tutarlılığı, sihirbaz ağacı, ikon alt kümesi, istatistik gizliliği, her madde atfının resmî metinde bulunması ve her işlemin dolu/boş PDF'i (üretilen PDF'in metni pdf.js ile geri okunup denetlenir)
- **Lighthouse (yerel sunucu, 26 Kasım 2026):** bütün sayfalarda erişilebilirlik 100. Performans mobilde 98–100, masaüstünde 100. Kayma (CLS) her sayfada 0,03'ün altında; dilekçe sayfasında mobil LCP 1,4–1,7 sn

## Teknolojiler

- [Vite](https://vite.dev/) (çok sayfalı yapı)
- [Tailwind CSS](https://tailwindcss.com/) v3
- Vanilla JavaScript (ES modülleri)
- [pdf-lib](https://pdf-lib.js.org/) + @pdf-lib/fontkit (PDF), Poppins (@fontsource)
- Font Awesome Free 6 (ikonlar CC BY 4.0, yazı tipi SIL OFL 1.1): yalnızca kullanılan ikonların alt kümesi (`scripts/ikon-uret.mjs`). Lisanstaki ayrılmış ad kuralı gereği alt kümenin adı "Site Ikonlari"dir.
- [Liberation Serif](https://github.com/liberationfonts/liberation-fonts) yazı tipi (SIL Open Font License 1.1, `src/assets/fonts/`). PDF tam TTF dosyalarını kullanır. Ekrandaki önizleme önce cihazdaki Times New Roman'ı dener, yoksa `npm run veri:font` ile üretilen hafif WOFF2 alt kümesini (`src/assets/fonts/onizleme/`, iki dosya toplam ~44 KB) indirir. Lisanstaki ayrılmış ad kuralı gereği alt kümenin iç adı "Dilekce Serif Onizleme"dir.

## Kurulum

Node.js 20 veya üzeri gerekir.

```bash
npm install
npm run dev       # geliştirme sunucusu: http://localhost:5173
npm run build     # yayın için dist/ klasörü
npm run preview   # build çıktısını yerelde önizle
npm test          # birim testleri
npx playwright install chromium firefox webkit   # tarayıcı testleri için, bir kez
npm run test:e2e  # tarayıcı testleri (build + önizleme sunucusu kendiliğinden açılır)
npm run bekci     # atıf yapılan kanun maddeleri değişmiş mi?
```

## Proje yapısı

```
├── index.html              # Ana Sayfa
├── yardim.html             # İşlem Bul (yönlendirme sihirbazı)
├── prosedurler.html        # Nasıl Yapılır? (işlem adımları, kaynaklar, SSS)
├── islemler.html           # Başvuru ve Dilekçe (il/ilçeye göre başvuru yeri, belgeler)
├── hakkimizda.html         # Hakkımızda
├── dilekce.html            # dilekçe hazırlayıcı (?tur=<işlem>)
├── public/images/          # statik görseller
├── scripts/                # veri üreticileri (npm run veri:*) ve bekçi (npm run bekci)
├── tests/                  # Vitest birim testleri
└── src/
    ├── components/layout.js  # ortak menü ve footer
    ├── data/
    │   ├── islemler.json     # tüm içerik: prosedürler, başvuru bilgileri, belgeler, dilekçe şablonları, sihirbaz, SSS
    │   └── il-ilce.json      # 81 il, 973 ilçe
    ├── lib/
    │   ├── bloklar.js        # JSON içerik bloklarını HTML'e çevirir
    │   ├── dilekce-model.js  # dilekçe şablonunu bölümlere ayırır (HTML önizleme ve PDF aynı modeli kullanır)
    │   ├── dogrulama.js      # T.C. no, yaş, tarih ve çelişki kontrolleri
    │   ├── istatistik.js     # gizliliğe saygılı ziyaretçi istatistiği (alan adı listesi boşken kapalı)
    │   ├── metin.js          # HTML kaçışı, Türkçe büyük harf, şablon doldurma
    │   ├── odak.js           # pencerelerde odak hapsi
    │   ├── pdf.js            # pdf-lib ile dizgi: satır kırma, sayfa bölme, form alanları
    │   └── veri.js
    ├── render/               # build sırasında HTML'e gömülen menü, footer ve içerik
    ├── pages/                # her sayfanın kendi modülü (davranış)
    └── styles/               # main.css (Tailwind) ve ikonlar.css (üretilen ikon alt kümesi)
```

## Veri kaynakları

- İl ve ilçe listesi: [memleketim-tr-cities](https://www.npmjs.com/package/memleketim-tr-cities) (MIT)
- Hukuki içerik: Türk Medeni Kanunu, Hukuk Muhakemeleri Kanunu, Noterlik Kanunu, Nüfus Hizmetleri Kanunu ve 4787 sayılı Kanun ([mevzuat.gov.tr](https://www.mevzuat.gov.tr)); Anayasa Mahkemesi'nin 2024/233 E., 2025/181 K. sayılı kararı

## Yol haritası

Ayrıntılı plan ve durum için [PLAN.md](PLAN.md) dosyasına bakın.

## Lisans

MIT
