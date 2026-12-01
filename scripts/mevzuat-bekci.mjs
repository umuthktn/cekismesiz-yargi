// Mevzuat bekçisi: sitenin atıf yaptığı kanun maddeleri mevzuat.gov.tr'de değişti mi?
//
// Çalıştırma: npm run bekci
//             node scripts/mevzuat-bekci.mjs --kaynak <klasör>   (kayıtlı metinleri başka klasörden oku)
//             node scripts/mevzuat-bekci.mjs --rapor <dosya>     (varsayılan: bekci-raporu.md)
// Çıkış kodu: 0 değişiklik yok · 1 değişiklik var · 2 hata (indirme veya biçim)
//
// Kayıtlı metinleri (scripts/kaynak/mevzuat/) ASLA değiştirmez; yazdığı tek dosya rapordur. Taban metni güncellemek
// ayrı ve bilinçli bir adımdır (npm run veri:mevzuat). Asıl iş: scripts/lib/mevzuat-bekci.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { MEVZUAT_KLASORU } from './lib/mevzuat-metin.mjs';
import { CIKIS, bekciCalistir, hataRaporu } from './lib/mevzuat-bekci.mjs';

const kok = resolve(import.meta.dirname, '..');
let raporYolu = resolve(kok, 'bekci-raporu.md');

async function calistir() {
  const { values } = parseArgs({ options: { kaynak: { type: 'string' }, rapor: { type: 'string' } } });
  if (values.rapor) raporYolu = resolve(values.rapor);
  const veri = JSON.parse(readFileSync(resolve(kok, 'src/data/islemler.json'), 'utf8'));
  return bekciCalistir({ veri, kok, kaynak: values.kaynak ? resolve(values.kaynak) : MEVZUAT_KLASORU });
}

// Beklenmeyen bir hata da 2 ile bitmeli: Node yakalanmayan hatada 1 döndürür, o da "değişiklik var" demek olurdu
let s;
try {
  s = await calistir();
} catch (hata) {
  s = { sonuc: 'hata', cikis: CIKIS.hata, rapor: hataRaporu([hata.message]), sonuclar: [], hatalar: [hata.message] };
}
try {
  writeFileSync(raporYolu, s.rapor);
} catch (hata) {
  s = { ...s, sonuc: 'hata', cikis: CIKIS.hata, hatalar: [...s.hatalar, `Rapor yazılamadı: ${hata.message}`] };
}

const degisen = s.sonuclar.filter((x) => x.durum !== 'ayni');
if (s.sonuc === 'hata') for (const h of s.hatalar) console.error(`HATA: ${h}`);
else console.log(`${s.sonuclar.length} madde denetlendi: ${degisen.length ? `${degisen.length} maddede değişiklik var` : 'değişiklik yok'}.`);
for (const x of degisen) console.log(`  ${x.kanun} m. ${x.no}: ${x.durum === 'kalkmis' ? 'yürürlükten kalkmış' : 'değişti'}`);
console.log(`Rapor: ${raporYolu}`);
process.exitCode = s.cikis;
