# Çekişmesiz Yargı Rehberi

> **In English:** A source-backed guide to eleven Turkish non-contentious court procedures, such as inheritance certificates, name changes and guardianship. Users pick a procedure and their district to see the competent courthouse and the documents they need, then fill in a petition that becomes a print-ready PDF entirely in the browser. Built with Vite and vanilla JavaScript; automated tests and a monthly watcher check the legal content against the official legislation.

Çekişmesiz yargı işleri için kaynaklı bilgilendirme rehberi ve tarayıcıda çalışan örnek dilekçe hazırlayıcı.

**Canlı site (beta):** [cekismesiz-yargi.vercel.app](https://cekismesiz-yargi.vercel.app)

[![Testler](https://github.com/umuthktn/cekismesiz-yargi/actions/workflows/testler.yml/badge.svg)](https://github.com/umuthktn/cekismesiz-yargi/actions/workflows/testler.yml)

<!-- Ekran görüntüleri ve tanıtım animasyonu: dosyalar hazırlanınca bu yorum kaldırılıp aşağıdaki satırlar açılacak.
![İşlem Bul'dan dilekçeye: tanıtım animasyonu](docs/ekran/tanitim.gif)
![Başvuru ve Dilekçe: il ve ilçeye göre adliye ve belgeler](docs/ekran/basvuru.png)
![Dilekçe hazırlayıcı ve önizleme](docs/ekran/dilekce.png)
![Telefonda Nasıl Yapılır?](docs/ekran/telefon.png)
-->
> Ekran görüntüleri ve tanıtım animasyonu hazırlanıyor (`docs/ekran/`).

## Neden bu proje?

Veraset ilamı, mirasın reddi veya isim değişikliği gibi işler çoğu insanın hayatında bir iki kez karşısına çıkar.
O an üç soruya cevap aranır: Nereye başvuracağım, hangi belgeler gerekiyor, dilekçeyi nasıl yazacağım?
İnternetteki bilgi dağınıktır ve çoğu zaman kaynak göstermez. Bir ilçenin hangi adliyeye bağlı olduğu resmî
bir PDF'in içindedir. Örnek dilekçeler de genellikle düzenlenmesi gereken belge dosyaları olarak dolaşır.

Bu site o üç soruyu tek yerde ve kaynağıyla cevaplamaya çalışır. Her bilginin altında dayandığı kanun maddesi
vardır; adliye ve tapu müdürlüğü bilgisi yalnızca resmî listelerden gelir.

## Özellikler

- **11 işlem:** veraset ilamı, mirasın reddi, isim değişikliği, tapuda kimlik bilgisi düzeltme, ergin kılınma,
  evlenme izni, bekleme süresinin kaldırılması, vasi atanması, kıymetli evrak (çek/senet) iptali, gaiplik kararı,
  vasiyetnamenin açılması.
- **İşlem Bul:** Birkaç kısa soruyla hangi işleme ihtiyaç olduğunu bulan sihirbaz.
- **Nasıl Yapılır?:** Her işlem için görevli merci, adımlar, belgeler, "Dikkat edilmesi gerekenler" ve SSS.
  Her bölümün altında kanun maddesi kaynakları ve son kontrol tarihi var.
- **Başvuru yeri:** İl ve ilçe seçilince bağlı olunan adliye (973 ilçe) ve tapu işleminde ilçenin tapu müdürlüğü.
- **Dilekçe hazırlayıcı:** Her işleme özel, HMK m. 119 düzeninde dilekçe. Alanların altında "Bu alana ne
  yazmalıyım?" açıklaması, T.C. kimlik no ve tarih denetimleri, canlı önizleme. Çıktı vektör PDF veya bilgisayarda
  veya kâğıtta doldurulabilen boş form.
- **Paylaş, "Anlaşılır mıydı?" ve İçerikte hata bildir:** Rehberin bölüm adresi paylaşılır; geri bildirim yalnızca
  evet/hayır olarak sayılır; hata bildirimi e-posta veya GitHub formuyla, bölüm bilgisi hazır gelir.
- **Kişisel bilgi tarayıcıdan çıkmaz:** Dilekçeye yazılan hiçbir bilgi gönderilmez veya saklanmaz.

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

## Teknik öne çıkanlar

- **Resmî veri hattı.** İlçe → adliye eşlemesi HSK'nın *Adli Yargı Rehberi* PDF'inden üretilir; çevirici PDF'te
  beklenmedik bir şey görürse tahmin yürütmez, durur. İlçe → tapu müdürlüğü eşlemesi TKGM'nin 23 bölge
  müdürlüğü sayfasından gelir; kendi içinde çelişen alanlar (ortak telefon, hatalı e-posta) gösterilmez.
  Atıf yapılan kanunların resmî metni mevzuat.gov.tr'den indirilip repoda saklanır; içerikteki her madde atfının
  bu metinlerde gerçekten bulunduğunu testler denetler. Üreticiler `scripts/` altında (`npm run veri:*`).
- **Bekçi.** Ayda bir GitHub Actions'ta çalışan üç bağımsız denetim: mevzuat (atıf yapılan 95 madde),
  adliye (HSK rehberi ve Bakanlığın adliye siteleri) ve tapu (TKGM). Bir şey değişirse kendi etiketiyle issue açar;
  raporu sade Türkçedir ("Saimbeyli (Adana): Feke → Kozan"). Bekçi içeriği kendisi değiştirmez; footer'daki
  "en son … otomatik olarak denetlendi" satırı onun tarihinden gelir.
- **PDF motoru.** Dilekçe ekran görüntüsü değil, [pdf-lib](https://pdf-lib.js.org/) ile dizilen vektör PDF'tir:
  A4, 2,5 cm kenar, 12 punto Liberation Serif (Times New Roman ölçülerinde, Türkçe karakterler gömülü).
  Önizleme ve PDF aynı modelden üretilir. Tek sayfayı az farkla aşan dilekçe için sırayla daha sıkı düzenler
  denenir (en az 11 punto ve 2 cm kenar); hiçbiri sığmazsa sonuç, imza ve ekler aynı sayfada kalır. Önizleme
  PDF'in kaç sayfa olacağını önceden söyler. Boş form, Acrobat'ta ve tarayıcıda doldurulabilen alanlarla gelir.
- **Gizlilik tasarımı.** Dilekçe verisi yalnızca tarayıcıda işlenir; sunucuya gitmez, localStorage'a yazılmaz
  (tarayıcı testleri her istekte ve depolamada arar). Ziyaretçi istatistiği GoatCounter'la, betik yüklemeden ve
  çerezsiz yapılır: yalnızca sayfa yolu ve "pdf-indir:veraset" gibi işlem kimlikli olaylar gider. Sayım yalnızca
  sitenin kendi alan adında yapılır; "Do Not Track" veya "Global Privacy Control" açıksa hiç yapılmaz.
- **Güvenlik başlıkları.** `vercel.json` build sırasında üretilir: nosniff, Referrer-Policy, Permissions-Policy,
  çerçeveye alınmama ve şimdilik yalnızca raporlayan bir Content-Security-Policy. Satır içi betik ve stillere
  `'unsafe-inline'` yerine build çıktısından hesaplanan sha256 hash'leriyle izin verilir. Tarayıcı testlerinden
  biri bu politikayı zorunlu modda uygular ve temel akışlarda sıfır ihlal bekler.
- **Testler ve CI.** 1225 birim testi (Vitest) ve 153 tarayıcı testi senaryosu (Playwright). Senaryolar beş
  projede çalışır: Chromium masaüstü ve mobil, Firefox, WebKit/iPhone (temel akışlar) ve CSP'si zorunlu modda
  Chromium; toplam 536 çalıştırma. Tarayıcı testleri indirilen PDF'i okuyup denetler, axe ile erişilebilirlik
  taraması yapar ve sitenin dış adrese istek göndermediğini doğrular. CI her push'ta
  testleri, build'i ve tarayıcı testlerini çalıştırır; üretilen veri dosyalarını kaynaklarından yeniden üretip
  birebir aynı çıktığını denetler.
- **Erişilebilirlik.** WCAG AA kontrastı, klavyeyle kullanım, görünür odak, pencerelerde odak hapsi, hareket
  azaltma tercihine uyum, en az 24 px dokunma alanı. Menü, footer ve veriden üretilen içerik build sırasında
  HTML'e gömülür: sayfa JavaScript kapalıyken de okunur.
- **Neden React yok?** Site büyük ölçüde içerikten oluşan altı sayfa. İçerik build sırasında HTML'e yazıldığı
  için sayfa ilk boyamada hazır geliyor; etkileşimler (form, pencere, sihirbaz) küçük. Bir framework, bu
  kazancı tarayıcıda yeniden kurmak için çalışma zamanı ve yükleme maliyeti eklerdi. Vanilla ES modülleri ve
  küçük bir Vite eklentisi yetiyor.

## Rakamlar

| | |
|---|---|
| İşlem | 11 |
| İl / ilçe (adliye ve tapu müdürlüğü eşlemesi) | 81 / 973 |
| Bekçinin izlediği kanun maddesi | 95 madde, 7 kanun ve tüzük (sitede 333 atıf yeri) |
| Birim testi (Vitest) | 1225 |
| Tarayıcı testi (Playwright) | 153 senaryo, 5 projede 536 çalıştırma |
| Lighthouse, mobil (yerel ölçüm) | Performans 98–100 · Erişilebilirlik 100 · En iyi uygulamalar 100 · SEO 66* |
| Lighthouse, masaüstü (yerel ölçüm) | Performans 100 · Erişilebilirlik 100 · En iyi uygulamalar 100 · SEO 66–69* |

Lighthouse puanları yerel üretim build'inde ölçüldü (5 Aralık 2026; altı sayfa ve 404); yayından sonra canlı siteden güncellenecek.
\* SEO puanı beta süresince bilerek düşük: site arama motorlarına kapalı (`noindex`), bu yüzden Lighthouse'un
"sayfa dizine eklenebilir mi" denetimi geçmiyor. Beta kalkınca `noindex` de kalkar ve bu denetim geçer.

## Mimari

```mermaid
flowchart LR
  subgraph kaynak["Resmî kaynaklar"]
    HSK["HSK Adli Yargı Rehberi (PDF)"]
    TKGM["TKGM tapu müdürlükleri"]
    MEV["mevzuat.gov.tr"]
  end
  subgraph repo["Repo"]
    URET["scripts/: üreticiler"]
    VERI["src/data: islemler.json, adliyeler.json, tapu-mudurlukleri.json"]
    METIN["scripts/kaynak/mevzuat: kanun metinleri"]
  end
  subgraph build["Vite build"]
    HTML["HTML'e gömülü içerik, robots.txt, sitemap.xml"]
    VJ["vercel.json: başlıklar ve CSP hash'leri"]
  end
  TAR["Tarayıcı: form, doğrulama, PDF (pdf-lib)"]
  BEKCI["Bekçi: ayda bir, GitHub Actions"]

  HSK --> URET
  TKGM --> URET
  MEV --> URET
  URET --> VERI
  URET --> METIN
  VERI --> HTML
  HTML --> VJ
  HTML -->|Vercel| TAR
  METIN -.->|testler: her atıf metinde var mı| VERI
  BEKCI -.->|karşılaştırır| kaynak
  BEKCI -.->|değişiklik varsa issue| repo
```

## Yerelde çalıştırma

Node.js 22 gerekir (`.nvmrc`).

```bash
npm install
npm run dev          # geliştirme sunucusu: http://localhost:5173
npm test             # birim testleri
npm run build        # dist/ (ve vercel.json'u yeniden üretir)
npm run preview      # build çıktısı: http://localhost:4173
npx playwright install chromium firefox webkit   # tarayıcı testleri için, bir kez
npm run test:e2e     # tarayıcı testleri (build ve önizleme sunucusu kendiliğinden açılır)
npm run bekci        # resmî kaynaklar değişti mi?
```

Veri üreticileri ve diğer komutlar [CLAUDE.md](CLAUDE.md) içinde.

## Geliştirme süreci

Claude Code ile, yapay zekâ destekli geliştirildi; ürün kararları, içerik doğrulaması ve testlerin gözden geçirilmesi bana ait.

## Sorumluluk reddi

Bu site bağımsız bir öğrenci projesidir; hiçbir resmî kurum, baro veya hukuk bürosuyla bağlantısı yoktur.
İçerik genel bilgilendirme amaçlıdır ve **hukuki tavsiye değildir**. Dilekçeler örnektir; başvurmadan önce
güncel bilgiyi ilgili adliyeden veya bir avukattan teyit edin. Harç ve masraf tutarı yazılmaz.

## Üçüncü taraf bileşenler

- İl ve ilçe listesi: [memleketim-tr-cities](https://www.npmjs.com/package/memleketim-tr-cities) (MIT)
- [Liberation Serif](https://github.com/liberationfonts/liberation-fonts) (SIL OFL 1.1, `src/assets/fonts/`), Poppins
  (@fontsource, SIL OFL 1.1), Font Awesome Free 6 (ikonlar CC BY 4.0, yazı tipi SIL OFL 1.1). Lisanslardaki
  ayrılmış ad kuralı gereği alt kümelerin adları "Dilekce Serif Onizleme" ve "Site Ikonlari"dir.
- Hukuki içerik: TMK, HMK, TTK, Noterlik Kanunu, Nüfus Hizmetleri Kanunu, 4787 sayılı Kanun ve Tapu Sicili Tüzüğü
  ([mevzuat.gov.tr](https://www.mevzuat.gov.tr)); Anayasa Mahkemesi'nin 2024/233 E., 2025/181 K. sayılı kararı.

## Lisans

Bu projenin kodu ve içeriği için bir lisans verilmemiştir; tüm hakları saklıdır. Kodu inceleyebilirsiniz; izinsiz kopyalanamaz ve kullanılamaz.
