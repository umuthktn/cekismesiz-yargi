// Kullanılan her Font Awesome ikonunun yüklü sürümde gerçekten var olduğunu denetler
// (ör. sürüm değişince adı değişen bir ikon boş kare olarak görünmesin).
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const css = readFileSync(require.resolve('@fortawesome/fontawesome-free/css/fontawesome.css'), 'utf8');
const tanimli = (ad) => css.includes(`.${ad} {`) || css.includes(`.${ad},`) || css.includes(`.${ad}{`);

const dosyalar = [
  ...readdirSync('.').filter((f) => f.endsWith('.html')),
  ...['src/data/islemler.json'],
  ...readdirSync('src/pages').map((f) => `src/pages/${f}`),
  ...readdirSync('src/render').map((f) => `src/render/${f}`),
];
const ikonlar = new Set(dosyalar.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/\bfa-[a-z0-9-]+/g)].map((m) => m[0])));
const yardimci = new Set(['fa-solid']);

describe('Font Awesome ikonları', () => {
  it.each([...ikonlar].filter((i) => !yardimci.has(i)).map((i) => [i]))('%s tanımlı', (ikon) => {
    expect(tanimli(ikon)).toBe(true);
  });
});
