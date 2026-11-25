// İlçe → tapu müdürlüğü bilgisi. Veri: src/data/tapu-mudurlukleri.json (TKGM'nin "Bağlı Müdürlükler"
// listelerinden üretilir, bkz. scripts/tapu-uret.mjs). Saf fonksiyonlar; veri dışarıdan verilir.
//
// TKGM'ye göre her ilçede bir tapu müdürlüğü var. Üretici, il-ilçe listesindeki 973 ilçenin her birinin
// TKGM listesinde tam bir karşılığı olduğunu denetler (tests/tapu.test.js). Ham listede şüpheli görünen
// alanlar (ortak telefon, hatalı e-posta vb.) veride null'dır ve sitede gösterilmez.

/**
 * @returns {{ad: string, il: string, bolge: string, liste: string, adres: string|null, telefon: string|null,
 *            ePosta: string|null, gizlenen: string[]} | null}
 *   ad: "Akyurt Tapu Müdürlüğü"; bolge: bağlı olduğu bölge müdürlüğü; liste: resmî "Bağlı Müdürlükler" sayfası;
 *   gizlenen: şüpheli olduğu için gösterilmeyen alanlar ('adres' | 'telefon' | 'ePosta')
 */
export function tapuBul(veri, plaka, ilce, ilAd) {
  const il = veri?.iller?.[plaka];
  const iletisim = il?.ilceler?.[ilce];
  if (!iletisim) return null;
  const [bolge, slug] = il.bolge;
  const [adres, telefon, ePosta] = iletisim;
  return {
    ad: `${ilce === 'Merkez' ? ilAd : ilce} Tapu Müdürlüğü`,
    il: ilAd,
    bolge,
    liste: `https://www.tkgm.gov.tr/${slug}/bagli-mudurlukler`,
    adres,
    telefon,
    ePosta,
    gizlenen: ['adres', 'telefon', 'ePosta'].filter((_, i) => iletisim[i] === null),
  };
}
