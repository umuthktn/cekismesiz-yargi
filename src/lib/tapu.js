// İlçe → tapu müdürlüğü bilgisi. Veri: src/data/tapu-mudurlukleri.json (TKGM'nin "Bağlı Müdürlükler"
// listelerinden üretilir, bkz. scripts/tapu-uret.mjs). Saf fonksiyonlar; veri dışarıdan verilir.
//
// TKGM'ye göre her ilçede bir tapu müdürlüğü var. Üretici, il-ilçe listesindeki 973 ilçenin her birinin
// TKGM listesinde tam bir karşılığı olduğunu denetler (tests/tapu.test.js). Müdürlük adı TKGM listesindeki
// addır (kendimiz türetmeyiz). Ham listede şüpheli görünen iletişim alanları (ortak telefon, hatalı e-posta vb.)
// veride null'dır ve sitede gösterilmez.

/**
 * @returns {{ad: string, il: string, bolge: string, liste: string, adres: string|null, telefon: string|null,
 *            ePosta: string|null, gizlenen: string[]} | null}
 *   ad: TKGM'deki adı ("Hayrat Tapu Müdürlüğü"); bolge: bağlı olduğu bölge müdürlüğü; liste: resmî
 *   "Bağlı Müdürlükler" sayfası; gizlenen: şüpheli olduğu için gösterilmeyen alanlar ('adres' | 'telefon' | 'ePosta')
 */
export function tapuBul(veri, plaka, ilce, ilAd) {
  const il = veri?.iller?.[plaka];
  const kayit = il?.ilceler?.[ilce];
  if (!kayit) return null;
  const [bolge, slug] = il.bolge;
  const [ad, ...iletisim] = kayit;
  const [adres, telefon, ePosta] = iletisim;
  return {
    ad,
    il: ilAd,
    bolge,
    liste: `https://www.tkgm.gov.tr/${slug}/bagli-mudurlukler`,
    adres,
    telefon,
    ePosta,
    gizlenen: ['adres', 'telefon', 'ePosta'].filter((_, i) => iletisim[i] === null),
  };
}

/**
 * Dışarıdan (ör. adres çubuğundaki ?tapu=...) gelen müdürlük adı TKGM listesinde gerçekten var mı?
 * Varsa listedeki yazılışıyla döner, yoksa null. Harf büyüklüğü ve fazla boşluk önemsenmez.
 */
export function tapuAdiDogrula(veri, ad) {
  if (typeof ad !== 'string' || !ad.trim() || ad.length > 80) return null;
  const k = (s) => s.trim().replace(/\s+/g, ' ').toLocaleUpperCase('tr-TR');
  const aranan = k(ad);
  for (const il of Object.values(veri?.iller ?? {})) for (const [resmi] of Object.values(il.ilceler)) if (k(resmi) === aranan) return resmi;
  return null;
}
