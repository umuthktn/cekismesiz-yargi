// Resmî mevzuat metinleri: mevzuat.gov.tr'den indirilen HTML'i düz metne çevirir, maddelere ayırır ve
// islemler.json'daki "m. 382–384" gibi atıfları madde numaralarına çözer. İndirme: scripts/mevzuat-al.mjs
// (npm run veri:mevzuat). Kaynak testi: tests/mevzuat-kaynak.test.js.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const MEVZUAT_KLASORU = 'scripts/kaynak/mevzuat';

// islemler.json → mevzuat anahtarları. tur: mevzuat.gov.tr'deki MevzuatTur (1 kanun, 2 tüzük)
export const KANUNLAR = {
  TMK: { no: 4721, tur: 1, dosya: 'tmk-4721.txt' },
  TTK: { no: 6102, tur: 1, dosya: 'ttk-6102.txt' },
  HMK: { no: 6100, tur: 1, dosya: 'hmk-6100.txt' },
  NK: { no: 1512, tur: 1, dosya: 'nk-1512.txt' },
  NHK: { no: 5490, tur: 1, dosya: 'nhk-5490.txt' },
  AMK: { no: 4787, tur: 1, dosya: 'amk-4787.txt' },
  TST: { no: 20135150, tur: 2, dosya: 'tst-20135150.txt' },
};

export const iframeAdresi = (k) => `https://www.mevzuat.gov.tr/anasayfa/MevzuatFihristDetayIframe?MevzuatTur=${k.tur}&MevzuatNo=${k.no}&MevzuatTertip=5`;
export const resmiAdres = (k) => `https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=${k.no}&MevzuatTur=${k.tur}&MevzuatTertip=5`;

const ADLI_VARLIKLAR = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", shy: '' };

/** mevzuat.gov.tr sayfasının HTML'ini düz metne çevirir: her paragraf bir satır. */
export function htmlDenMetne(html) {
  return html
    .replace(/<head[\s\S]*?<\/head>/gi, ' ')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/\s+/g, ' ') // kaynaktaki satır sonları paragraf içindedir
    .replace(/<br\s*\/?>|<\/(p|div|tr|li|h[1-6]|table)>/gi, '\n')
    .replace(/<\/t[dh]>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (v, ad) => ADLI_VARLIKLAR[ad.toLowerCase()] ?? v)
    .split('\n')
    .map((s) => s.replace(/[\s ]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

// Madde başı: satır başında "Madde 32-", "MADDE 757-", "Madde 71/A –" (TMK ve NK küçük, diğerleri büyük harf)
const MADDE_BASI = /^(?:Ek )?(?:Madde|MADDE)\s+(\d+(?:\/[A-ZÇĞİÖŞÜ])?)\s*[-–—]/;
const MADDE_ICINDE = /(\S)[ \t]*((?:Ek )?(?:Madde|MADDE)\s+\d+(?:\/[A-ZÇĞİÖŞÜ])?\s*[-–—]\s*(?:\(|[A-ZÇĞİÖŞÜ]))/g;

/**
 * Metni maddelere ayırır: madde numarası → madde metni ("Madde 32-" satırından bir sonraki madde başına kadar).
 * Aynı numara ikinci kez geçerse (metnin sonundaki değiştiren kanunların maddeleri) ilki tutulur.
 * Sonraki maddenin kenar başlığı (ör. "III. Düzeltme") önceki maddenin sonuna düşmesin diye, madde
 * sonundaki noktalama ile bitmeyen kısa satırlar atılır.
 */
export function maddeleriAyir(metin) {
  // Bazı metinlerde madde başı kenar başlığıyla aynı satırdadır ("Karşı dava açılabilmesinin şartlarıMADDE 132-")
  const satirlar = metin.replace(MADDE_ICINDE, '$1\n$2').split('\n');
  const maddeler = new Map();
  let no = null;
  let govde = [];
  const kapat = () => {
    if (no === null) return;
    while (govde.length > 1 && govde.at(-1).length < 120 && !/[.:;)]$/.test(govde.at(-1))) govde.pop();
    if (!maddeler.has(no)) maddeler.set(no, govde.join('\n'));
  };
  for (const s of satirlar) {
    const m = s.match(MADDE_BASI);
    if (m) {
      kapat();
      no = m[1];
      govde = [s];
    } else if (no !== null) govde.push(s);
  }
  kapat();
  return maddeler;
}

/**
 * islemler.json'daki madde atfını kontrol edilecek madde numaralarına çevirir.
 *   "m. 598" → ["598"]; "m. 382–384" → ["382","383","384"]; "m. 71/A–71/C" → ["71/A","71/C"];
 *   "m. 382/2-b-19" → ["382"] (fıkra ve bent atılır); "m. 2, 4" ve "m. 2 ve 4" → ["2","4"]
 * Aralık yalnızca uzun tire (–) ile yazılır; kısa tire fıkra/bent ayıracıdır.
 */
export function atifMaddeleri(madde) {
  const govde = madde.replace(/^m\.\s*/, '');
  const sonuc = [];
  for (const parca of govde.split(/\s*(?:,|\bve\b)\s*/).filter(Boolean)) {
    const uclar = parca.split('–').map((u) => u.trim().match(/^(\d+)(\/[A-ZÇĞİÖŞÜ](?![\w]))?/));
    if (uclar.some((u) => !u)) throw new Error(`Çözülemeyen madde atfı: "${madde}"`);
    const [bas, son] = uclar;
    if (!son) sonuc.push(bas[1] + (bas[2] ?? ''));
    else if (!bas[2] && !son[2]) for (let n = Number(bas[1]); n <= Number(son[1]); n++) sonuc.push(String(n));
    else sonuc.push(bas[1] + (bas[2] ?? ''), son[1] + (son[2] ?? ''));
  }
  return sonuc;
}

/** Kayıtlı metni okur (başlık bölümü atılır). Dosya yoksa null. */
export function kayitliMetin(kok, kanun) {
  const k = KANUNLAR[kanun];
  const yol = k && resolve(kok, MEVZUAT_KLASORU, k.dosya);
  if (!yol || !existsSync(yol)) return null;
  const metin = readFileSync(yol, 'utf8');
  const ayrac = metin.indexOf('\n----\n');
  return ayrac >= 0 ? metin.slice(ayrac + 6) : metin;
}
