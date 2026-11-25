// Sitenin iletişim ayarları. Hata bildirimleri bu adreslere gider.
export const SITE = {
  eposta: 'umuthaktantopur@gmail.com',
  github: 'umuthktn/cekismesiz-yargi',
};

export const githubRepoUrl = `https://github.com/${SITE.github}`;

// Ziyaretçi istatistiği. VARSAYILAN: KAPALI. İkisi de null iken hiçbir dış betik yüklenmez, hiçbir istek gitmez.
// Açmak için GoatCounter'da hesap açıp site kodunu yazın: { saglayici: 'goatcounter', kimlik: 'site-kodu' }
// ("site-kodu".goatcounter.com). Ne gönderildiği: src/lib/istatistik.js. Açılınca Hakkımızda sayfasındaki
// Gizlilik bölümüne açıklama kendiliğinden eklenir (build sırasında).
export const istatistik = { saglayici: null, kimlik: null };
