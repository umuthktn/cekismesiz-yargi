// Sitenin iletişim ayarları. Hata bildirimleri bu adreslere gider.
export const SITE = {
  eposta: 'umuthaktantopur@gmail.com',
  github: 'umuthktn/cekismesiz-yargi',
};

export const githubRepoUrl = `https://github.com/${SITE.github}`;

// Ziyaretçi istatistiği (GoatCounter; panel: https://cekismesiz-yargi.goatcounter.com). ŞU AN KAPALI: alanAdlari boş.
// Sayım YALNIZCA sayfanın alan adı alanAdlari listesinde birebir varsa yapılır; tünel (trycloudflare), önizleme
// (vercel.app) ve yerel adresler bu yüzden sayılmaz. Liste boşken hiçbir istek gitmez.
// Yayın günü: gerçek sitenin tam alan adlarını ekleyin (küçük harf, https:// ve / olmadan; www'li hâli ayrı bir addır).
// Açılınca Hakkımızda → Gizlilik bölümüne açıklama kendiliğinden eklenir (build sırasında).
// GoatCounter'ın kendi betiği (count.js) siteye EKLENMEZ; ne gönderildiği: src/lib/istatistik.js.
export const istatistik = { saglayici: 'goatcounter', kimlik: 'cekismesiz-yargi', alanAdlari: [] };
