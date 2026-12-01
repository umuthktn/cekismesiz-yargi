// Bir kanunun güncel metnini mevzuat.gov.tr'den indirir ve düz metne çevirir. npm run veri:mevzuat (taban metni
// kaydeder) ve npm run bekci (yalnızca karşılaştırır) aynı indirmeyi kullanır. Hiçbir dosyaya yazmaz.
import { get } from 'node:https';
import { htmlDenMetne, iframeAdresi, maddeleriAyir } from './mevzuat-metin.mjs';

export const EN_AZ_MADDE = 10;
const ZAMAN_ASIMI = 60_000;
// Yalnızca geçici olabilecek sorunlarda (bağlantı hatası, HTTP 429 ve 5xx) yeniden denenir
const BEKLEMELER = [2_000, 10_000];

/**
 * fetch benzeri basit indirme, yalnızca IPv4 ile. mevzuat.gov.tr'nin IPv6 adresi yok; bazı DNS sunucuları olmayan
 * IPv6 kaydını ancak ~12 sn sonra yanıtlıyor, Node'un fetch'i ise 10 saniyede bağlanmaktan vazgeçiyor.
 */
function ipv4Al(adres, { headers, signal }) {
  return new Promise((coz, reddet) => {
    get(adres, { headers, signal, family: 4 }, (yanit) => {
      const parcalar = [];
      yanit.on('data', (p) => parcalar.push(p));
      yanit.on('error', reddet);
      yanit.on('end', () => {
        const metin = Buffer.concat(parcalar).toString('utf8');
        coz({ ok: yanit.statusCode === 200, status: yanit.statusCode, text: async () => metin });
      });
    }).on('error', reddet);
  });
}

/** İndirilemeyen veya madde bulunamayan sayfada hata verir; yarım sonuç dönmez. */
export async function indir(ad, k, fetchFn = ipv4Al, beklemeler = BEKLEMELER) {
  const adres = iframeAdresi(k);
  let html;
  for (let deneme = 0; html === undefined; deneme++) {
    let sorun;
    let gecici = true;
    try {
      const yanit = await fetchFn(adres, { headers: { 'User-Agent': 'Mozilla/5.0 (mevzuat metni)' }, signal: AbortSignal.timeout(ZAMAN_ASIMI) });
      if (yanit.ok) html = await yanit.text();
      else {
        sorun = `${ad}: HTTP ${yanit.status}`;
        gecici = yanit.status === 429 || yanit.status >= 500;
      }
    } catch (hata) {
      sorun = `${ad}: bağlantı kurulamadı (${hata.cause?.code ?? hata.code ?? hata.message})`;
    }
    if (!sorun) break;
    if (!gecici || deneme >= beklemeler.length) throw new Error(sorun);
    await new Promise((r) => setTimeout(r, beklemeler[deneme]));
  }
  const metin = htmlDenMetne(html);
  const maddeSayisi = maddeleriAyir(metin).size;
  if (maddeSayisi < EN_AZ_MADDE) throw new Error(`${ad}: sayfada madde bulunamadı (${maddeSayisi}); sayfa biçimi değişmiş olabilir`);
  return { adres, metin, maddeSayisi };
}
