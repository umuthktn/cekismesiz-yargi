// Resmî kaynaklardan sayfa indirme (mevzuat.gov.tr, hsk.gov.tr, adalet.gov.tr, tkgm.gov.tr). Üreticilerin --indir
// seçeneği ve bekçi aynı kodu kullanır. Hiçbir dosyaya yazmaz.
//  - Yalnızca IPv4: bu sitelerin bazılarının IPv6 adresi yok; bazı DNS sunucuları olmayan IPv6 kaydını ancak ~12 sn
//    sonra yanıtlıyor, Node'un fetch'i ise 10 saniyede bağlanmaktan vazgeçiyor.
//  - Nazik: projeyi tanıtan User-Agent, aynı siteye iki istek arasında en az 1 saniye.
//  - Yalnızca geçici olabilecek sorunlarda (bağlantı hatası, HTTP 429 ve 5xx) en çok iki kez yeniden denenir.
import { get } from 'node:https';

export const KULLANICI_ARACI = 'Mozilla/5.0 (compatible; CekismesizYargiRehberi/1.0)';
export const BEKLEMELER = [2_000, 10_000];
const ZAMAN_ASIMI = 60_000;
const ARA = 1_000;

const uyu = (ms) => new Promise((r) => setTimeout(r, ms));

/** fetch benzeri basit indirme. Dönen: { ok, status, text(), bayt() }. Yönlendirme izlenmez. */
export function ipv4Al(adres, { headers, signal }) {
  return new Promise((coz, reddet) => {
    get(adres, { headers, signal, family: 4 }, (yanit) => {
      const parcalar = [];
      yanit.on('data', (p) => parcalar.push(p));
      yanit.on('error', reddet);
      yanit.on('end', () => {
        const bayt = Buffer.concat(parcalar);
        coz({ ok: yanit.statusCode === 200, status: yanit.statusCode, text: async () => bayt.toString('utf8'), bayt: async () => bayt });
      });
    }).on('error', reddet);
  });
}

const sonIstek = new Map(); // site → son isteğin bittiği an
async function siraBekle(adres) {
  const kalan = (sonIstek.get(new URL(adres).host) ?? 0) + ARA - Date.now();
  if (kalan > 0) await uyu(kalan);
}

/**
 * Bir sayfayı indirir: metin (varsayılan) veya bayt. İndirilemezse "ad: neden" biçiminde hata verir.
 * @param ad  hata iletisinde görünen ad ("TMK", "HSK rehber sayfası")
 */
export async function sayfaAl(ad, adres, { fetchFn = ipv4Al, beklemeler = BEKLEMELER, bicim = 'metin' } = {}) {
  for (let deneme = 0; ; deneme++) {
    let sorun;
    let gecici = true;
    if (fetchFn === ipv4Al) await siraBekle(adres);
    try {
      const yanit = await fetchFn(adres, { headers: { 'User-Agent': KULLANICI_ARACI }, signal: AbortSignal.timeout(ZAMAN_ASIMI) });
      if (yanit.ok) return bicim === 'bayt' ? await yanit.bayt() : await yanit.text();
      sorun = `${ad}: HTTP ${yanit.status}`;
      gecici = yanit.status === 429 || yanit.status >= 500;
    } catch (hata) {
      sorun = `${ad}: bağlantı kurulamadı (${hata.cause?.code ?? hata.code ?? hata.message})`;
    } finally {
      sonIstek.set(new URL(adres).host, Date.now());
    }
    if (!gecici || deneme >= beklemeler.length) throw new Error(sorun);
    await uyu(beklemeler[deneme]);
  }
}
