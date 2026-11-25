// Gizliliğe saygılı ziyaretçi istatistiği. VARSAYILAN OLARAK KAPALI (src/data/site.js → istatistik).
//
// Sağlayıcı: GoatCounter (https://www.goatcounter.com). Çerez kullanmaz, tarayıcıda hiçbir şey saklamaz,
// IP adresini ve tam User-Agent'ı veritabanına yazmaz; kaynak kodu açıktır; kişisel ve küçük siteler için ücretsizdir.
// Sağlayıcının betiği (count.js) yüklenmez: sayım isteğini bu dosya kendisi gönderir. Böylece neyin
// gönderildiği tamamen buradaki koda bağlıdır ve testlerle denetlenir (tests/istatistik.test.js).
//
// Gönderilen YALNIZCA:
//   - sayfa görüntüleme: sayfanın yolu; sorgu parametrelerinden yalnızca ?tur= ve ?islem= (işlem kimliği) kalır
//   - olaylar: "islem-ac:<işlem>", "pdf-indir:<işlem>", "bos-form-indir:<işlem>", "sihirbaz-sonuc:<işlem>",
//     "sihirbaz-bilgi:<bilgi>" (kimlikler islemler.json'daki sabit adlardır)
// Gönderilmeyen: dilekçeye yazılan hiçbir değer, seçilen il/ilçe, adres çubuğundaki adliye/tapu parametreleri,
// sayfa başlığı, önceki sayfa (referrer), ekran boyutu. İstek, çerezsiz ve tam adres yerine yalnızca site
// kökünü bildiren "Referer" ile gider.
// Tarayıcıda "Do Not Track" veya "Global Privacy Control" açıksa hiçbir sayım yapılmaz. Otomasyon
// tarayıcıları (Lighthouse vb.) ve yerel geliştirme adresleri de sayılmaz.

import { istatistik as varsayilanAyar } from '../data/site.js';

/** Desteklenen sağlayıcılar: kimlik (site kodu) → sayım adresi */
export const SAGLAYICILAR = {
  goatcounter: (kimlik) => `https://${kimlik}.goatcounter.com/count`,
};

export const OLAYLAR = ['islem-ac', 'pdf-indir', 'bos-form-indir', 'sihirbaz-sonuc', 'sihirbaz-bilgi'];

// Site kodu: harf, rakam ve tire (alan adına başka bir şey eklenemesin)
const KIMLIK = /^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/;
// İşlem ve bilgi kimlikleri yalnızca küçük harf ve tireden oluşur (ör. "mirasin-reddi"). Rakam kabul edilmez:
// böylece yanlışlıkla bir T.C. kimlik numarası veya tarih olay adına giremez.
const ISLEM_KIMLIGI = /^[a-z]+(?:-[a-z]+)*$/;
const IZINLI_PARAMETRELER = ['tur', 'islem'];
const YEREL = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost|.+\.test)$/;

const tarayici = () => ({
  fetch: globalThis.fetch?.bind(globalThis),
  navigator: globalThis.navigator,
  location: globalThis.location,
  window: globalThis.window,
});

/** "Do Not Track" veya "Global Privacy Control" açık mı? */
export function takipIstenmiyor({ navigator: n, window: w } = tarayici()) {
  const dnt = [n?.doNotTrack, w?.doNotTrack, n?.msDoNotTrack];
  return dnt.some((d) => d === '1' || d === 'yes') || n?.globalPrivacyControl === true;
}

/** Ayar geçerli mi (sağlayıcı destekleniyor ve kimlik biçimi doğru mu)? Boş ayar = kapalı. */
export function ayarGecerli(ayar) {
  return Boolean(ayar && Object.hasOwn(SAGLAYICILAR, ayar.saglayici ?? '') && KIMLIK.test(ayar.kimlik ?? ''));
}

/** Bu ziyarette sayım yapılacak mı? */
export function sayimAcik(ayar = varsayilanAyar, ortam = tarayici()) {
  if (!ayarGecerli(ayar) || typeof ortam.fetch !== 'function') return false;
  if (takipIstenmiyor(ortam) || ortam.navigator?.webdriver) return false;
  return !YEREL.test(ortam.location?.hostname ?? 'localhost');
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

/** Olay adı: "pdf-indir:veraset". Tanımsız olay veya kimlik biçimine uymayan değer için null. */
export function olayAdi(olay, kimlik) {
  if (!OLAYLAR.includes(olay) || typeof kimlik !== 'string' || kimlik.length > 40 || !ISLEM_KIMLIGI.test(kimlik)) return null;
  return `${olay}:${kimlik}`;
}

/** GoatCounter /count adresi: p (yol veya olay adı), olaysa e=1. Başka hiçbir parametre eklenmez. */
export function sayimAdresi(ayar, { yol, olay }) {
  const u = new URL(SAGLAYICILAR[ayar.saglayici](ayar.kimlik));
  u.searchParams.set('p', olay ?? yol);
  if (olay) u.searchParams.set('e', '1');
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

/** Sayfa görüntülemesini sayar (her sayfada bir kez, src/components/layout.js) */
export function sayfaGoruntulendi(ayar = varsayilanAyar, ortam = tarayici()) {
  if (!sayimAcik(ayar, ortam)) return false;
  gonder(ayar, ortam, { yol: temizYol(ortam.location.href) });
  return true;
}

/** Olay sayar: olay('pdf-indir', 'veraset'). İkinci değer yalnızca işlem/bilgi kimliği olabilir. */
export function olay(ad, kimlik, ayar = varsayilanAyar, ortam = tarayici()) {
  const olayAd = olayAdi(ad, kimlik);
  if (!olayAd || !sayimAcik(ayar, ortam)) return false;
  gonder(ayar, ortam, { olay: olayAd });
  return true;
}
