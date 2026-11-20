# Çekişmesiz Yargı Rehberi

Çekişmesiz yargı işleri için **kaynaklı bilgilendirme rehberi** ve **örnek dilekçe hazırlayıcı**.
Kullanıcı işlemini ve il/ilçesini seçer; nereye başvuracağını, hangi belgelere ihtiyaç duyduğunu görür ve
dilekçesini tarayıcıda doldurup yazdırabilir veya PDF olarak indirebilir.

> Bu site bağımsız bir öğrenci projesidir. Hiçbir resmi kurum, baro veya hukuk bürosuyla bağlantısı yoktur.
> İçerik genel bilgilendirme amaçlıdır ve hukuki tavsiye yerine geçmez.

## Kapsanan işlemler

| İşlem | Görevli merci | Dayanak |
|---|---|---|
| Veraset ilamı (mirasçılık belgesi) | Noter veya sulh hukuk mahkemesi | TMK m. 598, Noterlik K. m. 71/A |
| İsim değişikliği | Asliye hukuk mahkemesi (davalı: nüfus müdürlüğü) | TMK m. 27, NHK m. 36 |
| Tapuda kimlik bilgisi düzeltme | Önce tapu müdürlüğü, sonra sulh hukuk mahkemesi | TMK m. 1027 |
| Ergin kılınma | Sulh hukuk mahkemesi | TMK m. 12, HMK m. 383 |
| Evlenme izni (16 yaş) | Aile mahkemesi | TMK m. 124/2, 4787 s. K. m. 4 |

Her prosedürün altında kanun maddesi kaynakları ve son kontrol tarihi yer alır.

## Öne çıkan özellikler

- **İçerik veriden üretilir:** Tüm prosedür metinleri, başvuru bilgileri ve dilekçe şablonları tek bir JSON dosyasında (`src/data/islemler.json`). Yeni bir işlem eklemek kod yazmayı gerektirmez.
- **Tek dilekçe motoru:** Beş ayrı dilekçe sayfası yerine `dilekce.html?tur=...` şablonu. Form alanları ve dilekçe metni JSON'dan üretilir; şablondaki her `{alan}` için formda karşılık olup olmadığı veri üretilirken kontrol edilir.
- **Gizlilik:** Dilekçe bilgileri (T.C. kimlik no dahil) yalnızca tarayıcıda işlenir; hiçbir sunucuya gönderilmez, kaydedilmez.
- **Güvenlik:** Kullanıcı girdisi önizlemeye eklenmeden önce HTML kaçışından geçirilir.
- **81 il, 973 ilçe:** Adres uydurmamak için başvuru yerleri harita aramasına bağlanır.
- **Performans:** PDF kütüphanesi (~900 kB) yalnızca "PDF İndir"e basıldığında yüklenir.
- **Erişilebilirlik:** Anlamsal HTML, `aria` etiketleri, klavye ile kapatılabilen pencereler, hareket azaltma tercihine uyum.

## Teknolojiler

- [Vite](https://vite.dev/) (çok sayfalı yapı)
- [Tailwind CSS](https://tailwindcss.com/) v3
- Vanilla JavaScript (ES modülleri)
- [html2pdf.js](https://github.com/eKoopmans/html2pdf.js), Font Awesome, Poppins (@fontsource)

## Kurulum

Node.js 20 veya üzeri gerekir.

```bash
npm install
npm run dev       # geliştirme sunucusu: http://localhost:5173
npm run build     # yayın için dist/ klasörü
npm run preview   # build çıktısını yerelde önizle
```

## Proje yapısı

```
├── index.html, prosedurler.html, islemler.html, hakkimizda.html, dilekce.html
├── public/images/          # statik görseller
├── scripts/il-ilce-uret.mjs  # il-ilçe verisini üretir (npm run veri:il-ilce)
└── src/
    ├── components/layout.js  # ortak menü ve footer
    ├── data/
    │   ├── islemler.json     # tüm içerik: prosedürler, başvuru bilgileri, dilekçe şablonları, SSS
    │   └── il-ilce.json      # 81 il, 973 ilçe
    ├── lib/
    │   ├── bloklar.js        # JSON içerik bloklarını HTML'e çevirir
    │   ├── metin.js          # HTML kaçışı, Türkçe büyük harf, şablon doldurma
    │   └── veri.js
    ├── pages/                # her sayfanın kendi modülü
    └── styles/main.css
```

## Veri kaynakları

- İl ve ilçe listesi: [memleketim-tr-cities](https://www.npmjs.com/package/memleketim-tr-cities) (MIT)
- Hukuki içerik: Türk Medeni Kanunu, Hukuk Muhakemeleri Kanunu, Noterlik Kanunu, Nüfus Hizmetleri Kanunu ve 4787 sayılı Kanun ([mevzuat.gov.tr](https://www.mevzuat.gov.tr))

## Yol haritası

Ayrıntılı plan ve durum için [PLAN.md](PLAN.md) dosyasına bakın.

## Lisans

MIT
