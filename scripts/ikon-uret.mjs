// Sitede kullanılan Font Awesome ikonlarının alt kümesini üretir: küçük bir WOFF2 yazı tipi ve yalnızca bu
// ikonları tanımlayan CSS. Çalıştırma: npm run veri:ikon (yeni bir ikon kullanınca yeniden çalıştırın;
// tests/ikonlar.test.js unutulan ikonu yakalar).
//
// Neden: Font Awesome'ın tam "solid" yazı tipi 158 KB, CSS'i 57 KB. Sitede 40 kadar ikon kullanılıyor.
// Tam dosyalar telefonda ilk boyamayı (FCP) ve dilekçe sayfasının LCP'sini geciktiriyordu.
//
// Lisans: Font Awesome Free yazı tipi SIL Open Font License 1.1 ile dağıtılır ve "Font Awesome" ayrılmış
// yazı tipi adıdır (Reserved Font Name). Alt küme değiştirilmiş sürüm sayıldığı için bu adı taşıyamaz
// (OFL madde 3). Bu yüzden yazı tipinin iç adı ve CSS'teki aile adı "Site Ikonlari" yapılır. Telif ve lisans
// kayıtları korunur. İkonlar CC BY 4.0, CSS MIT lisanslıdır (bkz. node_modules/@fortawesome/fontawesome-free/LICENSE.txt).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import fontverter from 'fontverter';
import subsetFont from 'subset-font';
import { adlariDegistir } from './lib/font-adi.mjs';
import { ikonKodlari, kullanilanSiniflar } from './lib/ikon-tara.mjs';

const require = createRequire(import.meta.url);
const kok = resolve(import.meta.dirname, '..');
const faKok = resolve(require.resolve('@fortawesome/fontawesome-free/package.json'), '..');
const faSurum = JSON.parse(readFileSync(resolve(faKok, 'package.json'), 'utf8')).version;
const faCss = readFileSync(resolve(faKok, 'css/fontawesome.css'), 'utf8');

export const AILE = 'Site Ikonlari';
const FONT_DOSYASI = 'src/assets/fonts/ikonlar/SiteIkonlari-Solid.woff2';
const CSS_DOSYASI = 'src/styles/ikonlar.css';

// İkon olmayan, CSS'i elle tanımlanan yardımcı sınıflar (Font Awesome'daki tanımlarının aynısı)
const YARDIMCILAR = {
  'fa-solid': '',
  'fa-spin': `.fa-spin {
  animation-name: fa-spin;
  animation-duration: 2s;
  animation-iteration-count: infinite;
  animation-timing-function: linear;
}
@keyframes fa-spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
@media (prefers-reduced-motion: reduce) {
  .fa-spin {
    animation-delay: -1ms;
    animation-duration: 1ms;
    animation-iteration-count: 1;
  }
}`,
};

const kodlar = ikonKodlari(faCss);
const siniflar = kullanilanSiniflar(kok);
const ikonlar = siniflar.filter((s) => !(s in YARDIMCILAR));
const bilinmeyen = ikonlar.filter((s) => !kodlar.has(s));
if (bilinmeyen.length) {
  console.error(`Font Awesome ${faSurum} içinde bulunamayan sınıflar: ${bilinmeyen.join(', ')}`);
  process.exit(1);
}

// ---------- Yazı tipi alt kümesi ----------
const karakterler = [...new Set(ikonlar.map((s) => String.fromCodePoint(parseInt(kodlar.get(s), 16))))].join('');
const altKume = await subsetFont(readFileSync(resolve(faKok, 'webfonts/fa-solid-900.ttf')), karakterler, { targetFormat: 'truetype' });
const woff2 = await fontverter.convert(adlariDegistir(altKume, AILE, 'Solid', `Font Awesome Free ${faSurum} alt kümesi`), 'woff2', 'truetype');
mkdirSync(resolve(kok, 'src/assets/fonts/ikonlar'), { recursive: true });
writeFileSync(resolve(kok, FONT_DOSYASI), woff2);

// ---------- CSS ----------
const css = `/* OTOMATİK ÜRETİLDİ: npm run veri:ikon (scripts/ikon-uret.mjs). Elle düzenlemeyin.
 * Sitede kullanılan ${ikonlar.length} Font Awesome ikonu. Kaynak: Font Awesome Free ${faSurum} by @fontawesome - https://fontawesome.com
 * Lisans: https://fontawesome.com/license/free (İkonlar: CC BY 4.0, Yazı tipi: SIL OFL 1.1, Kod: MIT). Telif: Fonticons, Inc.
 * Yazı tipi alt kümedir; "Font Awesome" ayrılmış yazı tipi adı olduğundan aile adı "${AILE}" yapıldı (OFL madde 3).
 */
@font-face {
  font-family: '${AILE}';
  font-style: normal;
  font-weight: 900;
  font-display: block;
  src: url('../assets/fonts/ikonlar/SiteIkonlari-Solid.woff2') format('woff2');
}
.fas,
.fa-solid {
  -moz-osx-font-smoothing: grayscale;
  -webkit-font-smoothing: antialiased;
  display: var(--fa-display, inline-block);
  font-family: '${AILE}';
  font-style: normal;
  font-variant: normal;
  font-weight: 900;
  line-height: 1;
  text-rendering: auto;
}
.fas::before,
.fa-solid::before {
  content: var(--fa);
}
${siniflar
  .map((s) => YARDIMCILAR[s])
  .filter(Boolean)
  .join('\n')}
${ikonlar.map((s) => `.${s} { --fa: "\\${kodlar.get(s)}"; }`).join('\n')}
`;
writeFileSync(resolve(kok, CSS_DOSYASI), css);

console.log(`${ikonlar.length} ikon (${karakterler.length} karakter): ${FONT_DOSYASI} ${(woff2.length / 1024).toFixed(1)} KB, ${CSS_DOSYASI} ${(css.length / 1024).toFixed(1)} KB`);
console.log(`Önceki: fa-solid-900.woff2 158 KB, fontawesome.min.css 57 KB`);
