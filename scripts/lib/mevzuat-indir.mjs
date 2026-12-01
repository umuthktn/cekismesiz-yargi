// Bir kanunun güncel metnini mevzuat.gov.tr'den indirir ve düz metne çevirir. npm run veri:mevzuat (taban metni
// kaydeder) ve npm run bekci (yalnızca karşılaştırır) aynı indirmeyi kullanır. Hiçbir dosyaya yazmaz.
import { sayfaAl } from './indir.mjs';
import { htmlDenMetne, iframeAdresi, maddeleriAyir } from './mevzuat-metin.mjs';

export const EN_AZ_MADDE = 10;

/** İndirilemeyen veya madde bulunamayan sayfada hata verir; yarım sonuç dönmez. */
export async function indir(ad, k, fetchFn, beklemeler) {
  const adres = iframeAdresi(k);
  const metin = htmlDenMetne(await sayfaAl(ad, adres, { fetchFn, beklemeler }));
  const maddeSayisi = maddeleriAyir(metin).size;
  if (maddeSayisi < EN_AZ_MADDE) throw new Error(`${ad}: sayfada madde bulunamadı (${maddeSayisi}); sayfa biçimi değişmiş olabilir`);
  return { adres, metin, maddeSayisi };
}
