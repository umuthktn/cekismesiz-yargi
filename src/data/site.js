// Sitenin genel ayarları.
//  - adres: sitenin yayındaki adresi (https://, sonda / yok). Canonical, paylaşım (og:url, og:image), sitemap.xml,
//    robots.txt ve istatistiğin alan adı build sırasında yalnızca buradan okunur; adres değişirse yalnızca bu satır değişir.
//  - yayinDurumu: 'beta' iken her sayfada noindex (meta + vercel.json'daki X-Robots-Tag), menüde "Beta" rozeti ve yasal
//    şeritte/Hakkımızda'da beta cümlesi var. 'acik' olunca hepsi kalkar (src/render/yayin.js).
//  - eposta, github: hata bildirimlerinin gittiği adresler.
export const SITE = {
  adres: 'https://cekismesiz-yargi.vercel.app',
  yayinDurumu: 'beta',
  eposta: 'umuthaktantopur@gmail.com',
  github: 'umuthktn/cekismesiz-yargi',
};

export const YAYIN_DURUMLARI = ['beta', 'acik'];

export const githubRepoUrl = `https://github.com/${SITE.github}`;

// Ziyaretçi istatistiği (GoatCounter; panel: https://cekismesiz-yargi.goatcounter.com). ŞU AN KAPALI: alanAdlari boş.
// Sayım YALNIZCA sayfanın alan adı alanAdlari listesinde birebir varsa yapılır; tünel (trycloudflare), önizleme
// (vercel.app) ve yerel adresler bu yüzden sayılmaz. Liste boşken hiçbir istek gitmez.
// Yayın günü: gerçek sitenin tam alan adlarını ekleyin (küçük harf, https:// ve / olmadan; www'li hâli ayrı bir addır).
// Açılınca Hakkımızda → Gizlilik bölümüne açıklama kendiliğinden eklenir (build sırasında).
// GoatCounter'ın kendi betiği (count.js) siteye EKLENMEZ; ne gönderildiği: src/lib/istatistik.js.
export const istatistik = { saglayici: 'goatcounter', kimlik: 'cekismesiz-yargi', alanAdlari: [] };
