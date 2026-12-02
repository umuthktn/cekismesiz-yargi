// Son otomatik denetim tarihini yazar: src/data/denetim.json. Bekçi iş akışı (.github/workflows/mevzuat-bekcisi.yml)
// yalnızca "değişiklik yok" sonucunu veren denetimlerin adını verir; değişiklik veya hata varsa o denetimin tarihi
// eski hâliyle kalır.
//
// Kullanım: node scripts/denetim-tarihi.mjs mevzuat tapu       (bugünün tarihi, Türkiye saatiyle)
//           node scripts/denetim-tarihi.mjs adliye --tarih 2027-01-03 --dosya <yol>
// Ad verilmezse hiçbir şey yazılmaz. Dosya yalnızca bir tarih değişirse yazılır.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { DENETIM_ADLARI, tarihCoz } from '../src/lib/denetim.js';

const { values, positionals } = parseArgs({ options: { tarih: { type: 'string' }, dosya: { type: 'string' } }, allowPositionals: true });
const bugun = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const tarih = values.tarih ?? bugun;
const dosya = resolve(values.dosya ?? resolve(import.meta.dirname, '../src/data/denetim.json'));

const bilinmeyen = positionals.filter((ad) => !DENETIM_ADLARI.includes(ad));
if (bilinmeyen.length) throw new Error(`Bilinmeyen denetim: ${bilinmeyen.join(', ')} (seçenekler: ${DENETIM_ADLARI.join(', ')})`);
if (!tarihCoz(tarih)) throw new Error(`Geçersiz tarih: ${tarih} (YYYY-AA-GG)`);

const eski = readFileSync(dosya, 'utf8');
const denetim = JSON.parse(eski);
for (const ad of positionals) denetim[ad] = tarih;
const yeni = `${JSON.stringify(denetim, null, 2)}\n`;
if (yeni !== eski.replace(/\r\n/g, '\n')) {
  writeFileSync(dosya, yeni);
  console.log(`Son denetim tarihi yazıldı (${positionals.join(', ')}): ${tarih}`);
} else console.log('Son denetim tarihi değişmedi.');
