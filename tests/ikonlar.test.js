// Kullanılan her Font Awesome ikonunun (1) yüklü Font Awesome sürümünde gerçekten var olduğunu ve
// (2) sitenin ikon alt kümesinde (src/styles/ikonlar.css, npm run veri:ikon) tanımlı olduğunu denetler.
// Yeni bir ikon kullanıp alt kümeyi yeniden üretmeyi unutursanız ikon boş kare görünür; bu test yakalar.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { ikonKodlari, kullanilanSiniflar } from '../scripts/lib/ikon-tara.mjs';

const require = createRequire(import.meta.url);
const faKodlari = ikonKodlari(readFileSync(require.resolve('@fortawesome/fontawesome-free/css/fontawesome.css'), 'utf8'));
const altKume = readFileSync('src/styles/ikonlar.css', 'utf8');
const altKumeKodlari = ikonKodlari(altKume);

const yardimci = new Set(['fa-solid', 'fa-spin']);
const ikonlar = kullanilanSiniflar('.').filter((i) => !yardimci.has(i));

describe('Font Awesome ikonları', () => {
  it('kaynakta ikon bulunuyor (tarama çalışıyor)', () => {
    expect(ikonlar.length).toBeGreaterThan(20);
    expect(ikonlar).toContain('fa-bars'); // menü düğmesi (src/render/kabuk.js)
    expect(ikonlar).toContain('fa-map-marker-alt'); // adliye kutusu (src/lib/bloklar.js)
  });

  it.each(ikonlar.map((i) => [i]))('%s Font Awesome\'da tanımlı ve alt kümede aynı kodla var', (ikon) => {
    expect(faKodlari.has(ikon), 'Font Awesome sürümünde yok').toBe(true);
    expect(altKumeKodlari.get(ikon), 'alt kümede yok: npm run veri:ikon').toBe(faKodlari.get(ikon));
  });

  it('kullanılan yardımcı sınıflar (fa-spin) alt kümede tanımlı', () => {
    expect(altKume).toMatch(/\.fa-spin \{/);
    expect(altKume).toMatch(/@keyframes fa-spin/);
    expect(altKume).toMatch(/prefers-reduced-motion/);
  });

  it('alt küme yazı tipi var, küçük ve lisans gereği "Font Awesome" adını taşımıyor', () => {
    const dosya = 'src/assets/fonts/ikonlar/SiteIkonlari-Solid.woff2';
    expect(existsSync(dosya)).toBe(true);
    expect(statSync(dosya).size).toBeLessThan(15 * 1024);
    expect(altKume).toMatch(/font-family: 'Site Ikonlari'/);
    expect(altKume).not.toMatch(/font-family:[^;]*Font Awesome/);
  });

  it('tam Font Awesome CSS\'i artık sayfalara yüklenmiyor', () => {
    expect(readFileSync('src/styles/main.css', 'utf8')).not.toMatch(/@fortawesome\/fontawesome-free\/css/);
  });
});
