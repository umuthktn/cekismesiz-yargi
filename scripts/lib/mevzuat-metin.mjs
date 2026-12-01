// Resmî mevzuat metinleri: mevzuat.gov.tr'den indirilen HTML'i düz metne çevirir ve maddelere ayırır.
// İndirme: mevzuat-indir.mjs (npm run veri:mevzuat ve npm run bekci). Atıfların çözülmesi: mevzuat-atif.mjs.
// Kaynak testi: tests/mevzuat-kaynak.test.js.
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

// Cümle sonu: noktalama; ardından dipnot işareti gelebilir ("…karar verir.[3]")
const CUMLE_SONU = /[.:;)](?:\s*\[\d+\])*$/;

/**
 * Metni maddelere ayırır: madde numarası → madde metni ("Madde 32-" satırından bir sonraki madde başına kadar).
 * Aynı numara ikinci kez geçerse (metnin sonundaki değiştiren kanunların maddeleri) ilki tutulur.
 * Sonraki maddenin kenar başlığı (ör. "III. Düzeltme") önceki maddenin sonuna düşmesin diye, madde
 * sonundaki noktalama ile bitmeyen kısa satırlar atılır.
 */
export function maddeleriAyir(metin) {
  // Bazı metinlerde madde başı kenar başlığıyla aynı satırdadır ("Karşı dava açılabilmesinin şartlarıMADDE 132-")
  const satirlar = metin.replace(/\r\n/g, '\n').replace(MADDE_ICINDE, '$1\n$2').split('\n');
  const maddeler = new Map();
  let no = null;
  let govde = [];
  const kapat = () => {
    if (no === null) return;
    while (govde.length > 1 && govde.at(-1).length < 120 && !CUMLE_SONU.test(govde.at(-1))) govde.pop();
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
 * Kayıtlı metni okur (başlık bölümü atılır). Dosya yoksa null. Git, Windows'ta satır sonlarını CRLF yapabilir;
 * maddelere ayırma satır sonuna baktığı için LF'ye çevrilir.
 */
export function kayitliMetin(kok, kanun, klasor = MEVZUAT_KLASORU) {
  const k = KANUNLAR[kanun];
  const yol = k && resolve(kok, klasor, k.dosya);
  if (!yol || !existsSync(yol)) return null;
  const metin = readFileSync(yol, 'utf8').replace(/\r\n/g, '\n');
  const ayrac = metin.indexOf('\n----\n');
  return ayrac >= 0 ? metin.slice(ayrac + 6) : metin;
}

/** Kayıtlı metnin başında yazan indirme tarihi (YYYY-AA-GG); yoksa null. */
export function indirmeTarihi(kok, kanun, klasor = MEVZUAT_KLASORU) {
  const yol = resolve(kok, klasor, KANUNLAR[kanun].dosya);
  if (!existsSync(yol)) return null;
  return readFileSync(yol, 'utf8').match(/^İndirme tarihi: (\d{4}-\d{2}-\d{2})/m)?.[1] ?? null;
}
