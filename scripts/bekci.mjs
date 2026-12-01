// Bekçi: sitenin dayandığı resmî kaynaklar değişti mi? Üç denetim yapar:
//   mevzuat  sitenin atıf yaptığı kanun maddeleri (mevzuat.gov.tr)
//   adliye   ilçelerin bağlı olduğu adliye (HSK Adli Yargı Rehberi) ve adliye siteleri (Adalet Bakanlığı)
//   tapu     ilçelerin tapu müdürlüğü ve iletişim bilgileri (TKGM)
//
// Çalıştırma: npm run bekci                                 (üçü birden)
//             npm run bekci:mevzuat | bekci:adliye | bekci:tapu   (tek denetim; node scripts/bekci.mjs --yalniz adliye)
//             --rapor <dosya>     rapor dosyası (varsayılan: bekci-raporu.md)
//             --kaynak <klasör>   mevzuat: kayıtlı metinleri başka klasörden oku
// Çıkış kodu: 0 değişiklik yok · 1 değişiklik var · 2 hata (en az bir denetim yapılamadı; diğerleri yine yapılır)
//
// Kayıtlı kaynakları ve veriyi ASLA değiştirmez; yazdığı tek dosya rapordur. Asıl iş: scripts/lib/bekci.mjs
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { DENETIMLER, bekcileriCalistir } from './lib/bekci.mjs';
import { hataSonucu } from './lib/bekci-rapor.mjs';

const kok = resolve(import.meta.dirname, '..');
// Rapor yolu seçeneklerden önce okunur: tanınmayan bir seçenekte hata raporu da istenen dosyaya yazılmalı
const { rapor } = parseArgs({ options: { rapor: { type: 'string' } }, strict: false }).values;
const raporYolu = typeof rapor === 'string' ? resolve(rapor) : resolve(kok, 'bekci-raporu.md');

function bildir(ad, s) {
  console.log(`${ad}: ${s.ozet}`);
  for (const h of s.hatalar) console.error(`  HATA: ${h}`);
  for (const x of s.satirlar.slice(0, 40)) console.log(`  ${x}`);
  if (s.satirlar.length > 40) console.log(`  … ve ${s.satirlar.length - 40} satır daha (rapora bakın)`);
}

// Beklenmeyen bir hata da 2 ile bitmeli: Node yakalanmayan hatada 1 döndürür, o da "değişiklik var" demek olurdu
let s;
try {
  const { values } = parseArgs({ options: { yalniz: { type: 'string', multiple: true }, kaynak: { type: 'string' }, rapor: { type: 'string' } } });
  const bilinmeyen = (values.yalniz ?? []).filter((id) => !Object.hasOwn(DENETIMLER, id));
  if (bilinmeyen.length) throw new Error(`Bilinmeyen denetim: ${bilinmeyen.join(', ')} (seçenekler: ${Object.keys(DENETIMLER).join(', ')})`);
  s = await bekcileriCalistir({ secilen: values.yalniz, kok, kaynak: values.kaynak && resolve(values.kaynak), bildir });
} catch (hata) {
  s = hataSonucu([hata.message], new Date(), 'Bekçi raporu');
  bildir('Bekçi', s);
}
try {
  writeFileSync(raporYolu, s.rapor);
  console.log(`Rapor: ${raporYolu}`);
} catch (hata) {
  console.error(`HATA: Rapor yazılamadı: ${hata.message}`);
  s.cikis = 2;
}
process.exitCode = s.cikis;
