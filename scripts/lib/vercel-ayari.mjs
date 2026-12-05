// vercel.json'un içeriği. Elle düzenlenmez: üretim build'i (npm run build, vite.config.js → vercelYaz) her seferinde
// bu fonksiyonun çıktısını repo kökündeki vercel.json'a yazar. CI build'den sonra `git diff --exit-code` ile
// dosyanın güncel olduğunu denetler.
import { SITE } from '../../src/data/site.js';
import { betaMi } from '../../src/render/yayin.js';

export function vercelAyari({ site = SITE } = {}) {
  const genel = [];
  // Beta: arama motorlarına kapalı (sayfalardaki <meta name="robots"> ile aynı karar, src/render/yayin.js)
  if (betaMi(site)) genel.push({ key: 'X-Robots-Tag', value: 'noindex, nofollow' });
  return {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    headers: genel.length ? [{ source: '/(.*)', headers: genel }] : [],
  };
}

export const vercelJson = (secenekler) => `${JSON.stringify(vercelAyari(secenekler), null, 2)}\n`;
