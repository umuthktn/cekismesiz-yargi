// İşlem penceresinden dilekçe sayfasına giden bağlantı. Seçilen ilçeye göre resmî listeden bulunan adlar
// (adliye: HSK, tapu müdürlüğü: TKGM) adrese eklenir; dilekçe sayfası bunları ilgili alana yazar.
// Yalnızca dilekçesinde o alan bulunan işlemler için eklenir. Kişisel bilgi hiçbir zaman adrese yazılmaz.

/**
 * @param islem   islemler.json'daki işlem
 * @param adliye  ilçenin bağlı olduğu adliyenin adı (ör. "İstanbul Anadolu")
 * @param tapu    ilçenin tapu müdürlüğünün TKGM'deki adı (ör. "Hayrat Tapu Müdürlüğü")
 */
export function dilekceBaglantisi(islem, { adliye = null, tapu = null } = {}) {
  const alanlar = new Set(islem.dilekce.alanlar.map((a) => a.id));
  const p = new URLSearchParams({ tur: islem.id });
  // adliyeOtomatik: false olan işlemde (ör. kıymetli evrak: asliye ticaret mahkemesinin yargı çevresi HSK
  // listemizde yok) adliye adresle taşınmaz
  if (adliye && alanlar.has('adliye') && islem.adliyeOtomatik !== false) p.set('adliye', adliye);
  if (tapu && alanlar.has('tapuMudurlugu')) p.set('tapu', tapu);
  return `dilekce.html?${p}`;
}
