// 81 il ve ilçelerini memleketim-tr-cities (MIT) paketinden okuyup
// sitenin ihtiyaç duyduğu sade JSON'a dönüştürür: [{ plaka, ad, ilceler: [...] }]
// Kullanım: npm run veri:il-ilce
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const kaynak = require.resolve('memleketim-tr-cities/cities.json');
const iller = JSON.parse(readFileSync(kaynak, 'utf8'));

const siralama = new Intl.Collator('tr');
const veri = iller
  .map((il) => ({
    plaka: il.plate,
    ad: il.name,
    ilceler: il.districts.map((d) => d.name).sort(siralama.compare),
  }))
  .sort((a, b) => siralama.compare(a.ad, b.ad));

const ilceSayisi = veri.reduce((t, il) => t + il.ilceler.length, 0);
if (veri.length !== 81) throw new Error(`81 il bekleniyordu, ${veri.length} bulundu`);

writeFileSync(new URL('../src/data/il-ilce.json', import.meta.url), JSON.stringify(veri, null, 2) + '\n');
console.log(`${veri.length} il, ${ilceSayisi} ilçe yazıldı.`);
