// İlçe → tapu müdürlüğü bilgisi. Veri: src/data/tapu-mudurlukleri.json (TKGM'nin "Bağlı Müdürlükler"
// listelerinden üretilir, bkz. scripts/tapu-uret.mjs). Saf fonksiyonlar; veri dışarıdan verilir.
//
// TKGM'ye göre her ilçede bir tapu müdürlüğü var. Üretici, il-ilçe listesindeki 973 ilçenin her birinin
// TKGM listesinde tam bir karşılığı olduğunu denetler (tests/tapu.test.js).

/**
 * @returns {{ad: string, il: string, bolge: string, liste: string} | null}
 *   ad: "Akyurt Tapu Müdürlüğü"; bolge: bağlı olduğu bölge müdürlüğü; liste: resmî "Bağlı Müdürlükler" sayfası
 */
export function tapuBul(veri, plaka, ilce, ilAd) {
  const b = veri?.iller?.[plaka];
  if (!b || !ilce) return null;
  const [bolge, slug] = b;
  return {
    ad: `${ilce === 'Merkez' ? ilAd : ilce} Tapu Müdürlüğü`,
    il: ilAd,
    bolge,
    liste: `https://www.tkgm.gov.tr/${slug}/bagli-mudurlukler`,
  };
}
