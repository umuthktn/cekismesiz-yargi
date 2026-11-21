// İlçe → bağlı adliye bilgisi. Veri: src/data/adliyeler.json (HSK Adli Yargı Rehberi'nden üretilir,
// bkz. scripts/adliye-uret.mjs). Saf fonksiyonlar; veri dışarıdan verilir ki gerektiğinde geç yüklenebilsin.

/**
 * @returns {{ad: string, il: string, site: string|null, kendi: boolean, ilce: string, ilceIl: string} | null}
 */
export function adliyeBul(veri, plaka, ilce, ilceIl = '') {
  const k = veri?.iller?.[plaka]?.[ilce];
  if (!k) return null;
  const [ad, il, site, kendi] = k;
  return { ad, il, site, kendi: Boolean(kendi), ilce, ilceIl };
}

/** Haritada aranacak metin: adliyenin resmî adı ve ili (ör. "Of Adliyesi Trabzon") */
export function haritaSorgusu(a) {
  return a.ad === a.il ? `${a.ad} Adliyesi` : `${a.ad} Adliyesi ${a.il}`;
}

/** Adalet Bakanlığı'nın ilgili ağır ceza merkezi adliye sitesi (yoksa null) */
export function resmiSite(a) {
  return a.site ? `https://${a.site}.adalet.gov.tr` : null;
}
