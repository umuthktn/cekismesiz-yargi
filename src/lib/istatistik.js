// Gizliliğe saygılı ziyaretçi istatistiği. Ayar: src/data/site.js → istatistik. Alan adı listesi boşken KAPALIDIR.
//
// Sağlayıcı: GoatCounter (https://www.goatcounter.com). Çerez kullanmaz, tarayıcıda hiçbir şey saklamaz,
// IP adresini ve tam User-Agent'ı veritabanına yazmaz; kaynak kodu açıktır; kişisel ve küçük siteler için ücretsizdir.
// Sağlayıcının betiği (count.js) yüklenmez: sayım isteğini bu dosya kendisi gönderir. Böylece neyin
// gönderildiği tamamen buradaki koda bağlıdır ve testlerle denetlenir (tests/istatistik.test.js).
//
// Gönderilen YALNIZCA:
//   - sayfa görüntüleme: sayfanın yolu; sorgu parametrelerinden yalnızca ?tur= ve ?islem= (işlem kimliği) kalır
//   - sayfa görüntülemede geliş kaynağı: ziyaretçi BAŞKA bir siteden geldiyse yalnızca o sitenin kökü
//     ("https://www.linkedin.com"). Olaylarda gönderilmez.
//   - olaylar: "islem-ac:<işlem>", "pdf-indir:<işlem>", "bos-form-indir:<işlem>", "sihirbaz-sonuc:<işlem>",
//     "sihirbaz-bilgi:<bilgi>" (kimlikler islemler.json'daki sabit adlardır)
//   - "Anlaşılır mıydı?" oyları: "anlasilir-evet|hayir:<işlem>" (Nasıl Yapılır?), "dilekce-kolay-evet|hayir:<işlem>"
//     (dilekçe). Yalnızca evet/hayır ve işlem kimliği; serbest metin yok. Satır yalnızca sayım açıkken görünür.
//   - "paylas:<işlem>": Paylaş düğmesine basıldı (paylaşılan adres ve paylaşımın tamamlanıp tamamlanmadığı gönderilmez).
// Gönderilmeyen: dilekçeye yazılan hiçbir değer, seçilen il/ilçe, adres çubuğundaki adliye/tapu parametreleri,
// sayfa başlığı, ekran boyutu; gelinen sayfanın yolu, sorgusu ve # kısmı; site içi geçişte önceki sayfa. İstek,
// çerezsiz ve tam adres yerine yalnızca sitemizin kökünü bildiren "Referer" başlığıyla gider.
// Sayım yalnızca sayfanın alan adı ayardaki listede (alanAdlari) birebir varsa yapılır: tünel, önizleme ve yerel
// adresler sayılmaz. Tarayıcıda "Do Not Track" veya "Global Privacy Control" açıksa hiçbir sayım yapılmaz.
// Otomasyon tarayıcıları (Lighthouse vb.) da sayılmaz.

import { istatistik as varsayilanAyar } from '../data/site.js';

/** Desteklenen sağlayıcılar: kimlik (site kodu) → sayım adresi */
export const SAGLAYICILAR = {
  goatcounter: (kimlik) => `https://${kimlik}.goatcounter.com/count`,
};

export const OLAYLAR = [
  'islem-ac',
  'pdf-indir',
  'bos-form-indir',
  'sihirbaz-sonuc',
  'sihirbaz-bilgi',
  'anlasilir-evet',
  'anlasilir-hayir',
  'dilekce-kolay-evet',
  'dilekce-kolay-hayir',
  'paylas',
];

// Site kodu: harf, rakam ve tire (alan adına başka bir şey eklenemesin)
const KIMLIK = /^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/;
// İşlem ve bilgi kimlikleri yalnızca küçük harf ve tireden oluşur (ör. "mirasin-reddi"). Rakam kabul edilmez:
// böylece yanlışlıkla bir T.C. kimlik numarası veya tarih olay adına giremez.
const ISLEM_KIMLIGI = /^[a-z]+(?:-[a-z]+)*$/;
const IZINLI_PARAMETRELER = ['tur', 'islem'];
// Tam alan adı: küçük harf, en az bir nokta; şema, yol, port, yıldız ve boşluk kabul edilmez
const ALAN_ADI = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const YEREL = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost|.+\.test)$/;
const KAYNAK_SINIRI = 100; // geliş kaynağı en çok bu kadar karakter; uzunsa hiç gönderilmez

const tarayici = () => ({
  fetch: globalThis.fetch?.bind(globalThis),
  navigator: globalThis.navigator,
  location: globalThis.location,
  document: globalThis.document,
  window: globalThis.window,
});

/** "Do Not Track" veya "Global Privacy Control" açık mı? */
export function takipIstenmiyor({ navigator: n, window: w } = tarayici()) {
  const dnt = [n?.doNotTrack, w?.doNotTrack, n?.msDoNotTrack];
  return dnt.some((d) => d === '1' || d === 'yes') || n?.globalPrivacyControl === true;
}

/** Sayım yapılacak alan adları: listedeki biçimi doğru ve yerel olmayan adlar. */
export function alanAdlari(ayar) {
  if (!Array.isArray(ayar?.alanAdlari)) return [];
  return ayar.alanAdlari.filter((a) => typeof a === 'string' && ALAN_ADI.test(a) && !YEREL.test(a));
}

/** Ayar geçerli mi (sağlayıcı destekleniyor, kimlik biçimi doğru ve en az bir alan adı var mı)? Değilse = kapalı. */
export function ayarGecerli(ayar) {
  return Boolean(ayar && Object.hasOwn(SAGLAYICILAR, ayar.saglayici ?? '') && KIMLIK.test(ayar.kimlik ?? '') && alanAdlari(ayar).length);
}

/** Bu ziyarette sayım yapılacak mı? */
export function sayimAcik(ayar = varsayilanAyar, ortam = tarayici()) {
  if (!ayarGecerli(ayar) || typeof ortam.fetch !== 'function') return false;
  if (takipIstenmiyor(ortam) || ortam.navigator?.webdriver) return false;
  return alanAdlari(ayar).includes(ortam.location?.hostname);
}

/**
 * Sayfa adresinin gönderilecek hâli: yol + yalnızca ?tur= ve ?islem= (değeri bir işlem kimliğiyse).
 * Diğer bütün parametreler (adliye, tapu, ...) ve # sonrası atılır.
 */
export function temizYol(adres) {
  const u = new URL(adres);
  const kalan = new URLSearchParams();
  for (const ad of IZINLI_PARAMETRELER) {
    const deger = u.searchParams.get(ad);
    if (deger && ISLEM_KIMLIGI.test(deger) && deger.length <= 40) kalan.set(ad, deger);
  }
  const sorgu = kalan.toString();
  return u.pathname + (sorgu ? `?${sorgu}` : '');
}

/**
 * Geliş kaynağı: ziyaretçinin geldiği BAŞKA sitenin kökü ("https://www.linkedin.com"). Yol, sorgu, #, port ve
 * kullanıcı bilgisi hiçbir zaman alınmaz. Kendi sitemizden gelişte, boş veya http/https olmayan (android-app:// vb.)
 * referrer'da, gerçek bir alan adı olmayan adreste (IP, yerel ad) ve çok uzun adlarda null.
 */
export function gelisKaynagi(ayar, { document: d, location: l } = tarayici()) {
  if (typeof d?.referrer !== 'string' || !d.referrer) return null;
  let u;
  try {
    u = new URL(d.referrer);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (!ALAN_ADI.test(u.hostname) || YEREL.test(u.hostname)) return null;
  if (u.hostname === l?.hostname || alanAdlari(ayar).includes(u.hostname)) return null;
  const kok = `${u.protocol}//${u.hostname}`;
  return kok.length <= KAYNAK_SINIRI ? kok : null;
}

/** Olay adı: "pdf-indir:veraset". Tanımsız olay veya kimlik biçimine uymayan değer için null. */
export function olayAdi(olay, kimlik) {
  if (!OLAYLAR.includes(olay) || typeof kimlik !== 'string' || kimlik.length > 40 || !ISLEM_KIMLIGI.test(kimlik)) return null;
  return `${olay}:${kimlik}`;
}

/** GoatCounter /count adresi: p (yol veya olay adı), olaysa e=1, sayfaysa varsa r (geliş kaynağı). Başka parametre eklenmez. */
export function sayimAdresi(ayar, { yol, olay, kaynak }) {
  const u = new URL(SAGLAYICILAR[ayar.saglayici](ayar.kimlik));
  u.searchParams.set('p', olay ?? yol);
  if (olay) u.searchParams.set('e', '1');
  else if (kaynak) u.searchParams.set('r', kaynak);
  return u.toString();
}

function gonder(ayar, ortam, veri) {
  try {
    ortam.fetch(sayimAdresi(ayar, veri), {
      method: 'GET',
      mode: 'no-cors',
      credentials: 'omit', // çerez gönderilmez
      cache: 'no-store',
      keepalive: true, // PDF indirilirken veya sayfadan çıkarken de gider
      referrerPolicy: 'strict-origin', // Referer'da yalnızca site kökü; yol ve parametreler gitmez
    }).catch(() => {});
  } catch {
    // istatistik hiçbir zaman sayfanın çalışmasını engellemez
  }
}

/**
 * Sayfa görüntülemesini sayar (her sayfada bir kez, src/components/layout.js). yol verilirse adres yerine o sayılır
 * (404 sayfası: bulunamayan adres kullanıcının yazdığı herhangi bir şey olabilir, gönderilmez).
 */
export function sayfaGoruntulendi(ayar = varsayilanAyar, ortam = tarayici(), { yol } = {}) {
  if (!sayimAcik(ayar, ortam)) return false;
  gonder(ayar, ortam, { yol: yol ?? temizYol(ortam.location.href), kaynak: gelisKaynagi(ayar, ortam) });
  return true;
}

/** Olay sayar: olay('pdf-indir', 'veraset'). İkinci değer yalnızca işlem/bilgi kimliği olabilir. */
export function olay(ad, kimlik, ayar = varsayilanAyar, ortam = tarayici()) {
  const olayAd = olayAdi(ad, kimlik);
  if (!olayAd || !sayimAcik(ayar, ortam)) return false;
  gonder(ayar, ortam, { olay: olayAd });
  return true;
}
