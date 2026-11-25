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

/**
 * Dışarıdan (ör. adres çubuğundaki ?adliye=...) gelen adliye adı HSK listesinde gerçekten var mı?
 * Varsa listedeki yazılışıyla döner ("istanbul anadolu" → "İstanbul Anadolu"), yoksa null.
 * Harf büyüklüğü ve fazla boşluk önemsenmez.
 */
export function adliyeAdiDogrula(veri, ad) {
  if (typeof ad !== 'string' || !ad.trim() || ad.length > 60) return null;
  const k = (s) => s.trim().replace(/\s+/g, ' ').toLocaleUpperCase('tr-TR');
  const aranan = k(ad);
  for (const il of Object.values(veri?.iller ?? {})) for (const [resmi] of Object.values(il)) if (k(resmi) === aranan) return resmi;
  return null;
}

/** Haritada aranacak metin: adliyenin resmî adı ve ili (ör. "Of Adliyesi Trabzon") */
export function haritaSorgusu(a) {
  return a.ad === a.il ? `${a.ad} Adliyesi` : `${a.ad} Adliyesi ${a.il}`;
}

/** Adalet Bakanlığı'nın ilgili ağır ceza merkezi adliye sitesi (yoksa null) */
export function resmiSite(a) {
  return a.site ? `https://${a.site}.adalet.gov.tr` : null;
}
