// Sitede kullanılan Font Awesome ikonlarını kaynak dosyalardan toplar. Hem ikon alt kümesini üreten betik
// (scripts/ikon-uret.mjs) hem de testler (tests/ikonlar.test.js) aynı listeyi kullanır.
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

function dosyalariTopla(klasor, uzantilar) {
  return readdirSync(klasor, { withFileTypes: true }).flatMap((g) => {
    const yol = join(klasor, g.name);
    if (g.isDirectory()) return dosyalariTopla(yol, uzantilar);
    return uzantilar.some((u) => g.name.endsWith(u)) ? [yol] : [];
  });
}

/** Taranan dosyalar: kök dizindeki HTML sayfaları, src altındaki bütün .js dosyaları ve içerik verisi */
export function taranacakDosyalar(kok) {
  return [
    ...readdirSync(kok).filter((f) => f.endsWith('.html')).map((f) => join(kok, f)),
    ...dosyalariTopla(join(kok, 'src'), ['.js']),
    join(kok, 'src/data/islemler.json'),
  ];
}

/** Kaynakta geçen bütün "fa-..." sınıf adları (ikonlar ve fa-spin gibi yardımcı sınıflar), alfabetik */
export function kullanilanSiniflar(kok) {
  const adlar = new Set();
  for (const f of taranacakDosyalar(kok)) {
    for (const [ad] of readFileSync(f, 'utf8').matchAll(/\bfa-[a-z0-9]+(?:-[a-z0-9]+)*/g)) adlar.add(ad);
  }
  return [...adlar].sort();
}

/** Font Awesome CSS'inden ikon sınıfı → karakter kodu ("\f015") eşlemesi */
export function ikonKodlari(faCss) {
  return new Map([...faCss.matchAll(/\.(fa-[a-z0-9-]+)\s*\{\s*--fa:\s*"\\([0-9a-f]+)"/g)].map(([, ad, kod]) => [ad, kod]));
}

export const goreceYol = (kok, f) => relative(kok, f).replaceAll('\\', '/');
