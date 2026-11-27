// İşlem penceresinden dilekçe sayfasına giden bağlantı. Seçilen ilçeye göre resmî listeden bulunan adlar
// (adliye: HSK, tapu müdürlüğü: TKGM) adrese eklenir; dilekçe sayfası bunları ilgili alana yazar.
// Yalnızca dilekçesinde o alan bulunan işlemler için eklenir. Kişisel bilgi hiçbir zaman adrese yazılmaz.

/**
 * @param islem   islemler.json'daki işlem
 * @param adliye  ilçenin bağlı olduğu adliyenin adı (ör. "İstanbul Anadolu")
 * @param tapu    ilçenin tapu müdürlüğünün TKGM'deki adı (ör. "Hayrat Tapu Müdürlüğü")
 */
/**
 * Bu işlemde adliye otomatik bulunur mu? Varsayılan evet. "adliyeOtomatik": false olan işlemde (kıymetli evrak:
 * görevli asliye ticaret mahkemesinin yargı çevresi HSK listemizde yok) dilekçede "Adliyemi bilmiyorum"
 * yardımcısı gösterilmez, işlem penceresinden adliye taşınmaz ve adres çubuğundaki ?adliye= yok sayılır.
 */
export const adliyeOtomatikMi = (islem) => islem?.adliyeOtomatik !== false;

export function dilekceBaglantisi(islem, { adliye = null, tapu = null } = {}) {
  const alanlar = new Set(islem.dilekce.alanlar.map((a) => a.id));
  const p = new URLSearchParams({ tur: islem.id });
  if (adliye && alanlar.has('adliye') && adliyeOtomatikMi(islem)) p.set('adliye', adliye);
  if (tapu && alanlar.has('tapuMudurlugu')) p.set('tapu', tapu);
  return `dilekce.html?${p}`;
}
