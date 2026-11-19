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
- [ ] GitHub'da repo aç, push et (git e-posta ayarını gerçek GitHub e-postanla değiştir)
- [ ] LICENSE (MIT) ekle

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

### Faz 2 — Mimari (~1 akşam)
- [ ] Vite + Tailwind (build), CDN'leri kaldır
- [ ] İçeriği veriye taşı: `data/islemler.json` (başlık, açıklama, belgeler, adımlar, merci, kaynaklar)
- [ ] Prosedürler ve işlemler sayfaları JSON'dan render edilsin
- [ ] 5 dilekçe sayfası → tek `dilekce.html?tur=veraset` şablonu
- [ ] Ortak header/footer tek kaynaktan
- [ ] 81 il JSON
- [ ] Inline JS'leri modüllere ayır, tekrar eden menü kodunu temizle

### Faz 3 — Kalite (~1 akşam)
- [ ] Form validasyonu: TC algoritması, zorunlu alanlar, tarih
- [ ] KVKK/gizlilik notu: "Girdiğiniz bilgiler tarayıcınızdan çıkmaz"
- [ ] Erişilebilirlik: aria, klavye ile gezinme, kontrast
- [ ] SEO: meta, OG görseli, favicon, sitemap.xml, robots.txt
- [ ] Ölü linkleri (`href="#"`) kaldır
- [ ] Lighthouse: tüm kategorilerde 90+ hedefi
- [ ] Basit testler (örn. TC doğrulama fonksiyonu için Vitest)

### Faz 4 — Yayın ve vitrin (~1-2 saat)
- [ ] Vercel/Netlify deploy, GitHub'a bağla (her push'ta otomatik yayın)
- [ ] README: canlı link, ekran görüntüleri/GIF, teknoloji listesi, mimari şeması, Lighthouse skorları, "neden bu proje" bölümü
- [ ] LinkedIn paylaşımı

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
