// Dilekçe önizlemesi için hafif yazı tipi üretir: Liberation Serif'in WOFF2 alt kümesi.
// Çalıştırma: npm run veri:font
//
// - PDF üretimi (src/lib/pdf.js) tam TTF dosyalarını kullanmaya devam eder; bu dosyalar yalnızca
//   ekrandaki önizleme içindir. Alt kümede olmayan bir karakter yazılırsa tarayıcı onu
//   font-family listesindeki sonraki yazı tipiyle (Times New Roman / serif) gösterir.
// - Lisans: SIL Open Font License 1.1 (src/assets/fonts/LICENSE-LiberationSerif.txt).
//   "Liberation" bu lisansta ayrılmış yazı tipi adıdır (Reserved Font Name). Alt küme lisansa göre
//   değiştirilmiş sürüm sayıldığı için bu adı taşıyamaz (OFL madde 3). Bu yüzden yazı tipinin iç adı
//   "Dilekce Serif Onizleme" olarak değiştirilir. Telif ve lisans kayıtları olduğu gibi korunur.
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import fontverter from 'fontverter';
import subsetFont from 'subset-font';
import { adlariDegistir } from './lib/font-adi.mjs';

const kok = resolve(import.meta.dirname, '..');
const kaynakKlasor = resolve(kok, 'src/assets/fonts');
const hedefKlasor = resolve(kok, 'src/assets/fonts/onizleme');
const YENI_AD = 'Dilekce Serif Onizleme';

const aralik = (bas, son) => Array.from({ length: son - bas + 1 }, (_, i) => String.fromCodePoint(bas + i)).join('');

const KARAKTERLER = [
  aralik(0x20, 0x7e), // temel Latin: harfler, rakamlar, noktalama
  aralik(0xa0, 0xff), // Latin-1 eki: § « » ° · gibi işaretler
  'ÇçĞğİıÖöŞşÜüÂâÎîÛû', // Türkçe karakterler (şapkalılar dahil)
  '‘’“”–—…•€₺', // tipografik tırnak, tire, üç nokta, para birimleri
].join('');

const dosyalar = [
  ['LiberationSerif-Regular.ttf', 'DilekceSerif-Regular.woff2', 'Regular'],
  ['LiberationSerif-Bold.ttf', 'DilekceSerif-Bold.woff2', 'Bold'],
];

// ---------- Üretim ----------
mkdirSync(hedefKlasor, { recursive: true });
let toplam = 0;
for (const [kaynak, hedef, kalinlik] of dosyalar) {
  const girdi = readFileSync(resolve(kaynakKlasor, kaynak));
  const altKume = await subsetFont(girdi, KARAKTERLER, { targetFormat: 'truetype' });
  const cikti = await fontverter.convert(adlariDegistir(altKume, YENI_AD, kalinlik, 'Liberation Serif alt kümesi'), 'woff2', 'truetype');
  writeFileSync(resolve(hedefKlasor, hedef), cikti);
  toplam += cikti.length;
  console.log(`${hedef}: ${(statSync(resolve(kaynakKlasor, kaynak)).size / 1024).toFixed(0)} KB (TTF) → ${(cikti.length / 1024).toFixed(1)} KB (WOFF2)`);
}
console.log(`Toplam: ${(toplam / 1024).toFixed(1)} KB, ${[...new Set(KARAKTERLER)].length} karakter`);
