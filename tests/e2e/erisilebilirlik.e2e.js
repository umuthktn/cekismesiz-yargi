// i) Erişilebilirlik: axe ile 6 sayfa (dilekçede üç ayrı işlem) × masaüstü ve mobil → ihlal yok
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './yardimci.js';

const ADRESLER = [
  'index.html',
  'yardim.html',
  'prosedurler.html',
  'islemler.html',
  'hakkimizda.html',
  'dilekce.html?tur=veraset',
  'dilekce.html?tur=tapu',
  'dilekce.html?tur=vesayet',
];
const ETIKETLER = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

const ozet = (ihlaller) => ihlaller.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);

for (const adres of ADRESLER) {
  test(`axe: ${adres}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'axe Chromium\'da masaüstü ve mobil olarak çalışır');
    await page.goto(adres);
    if (adres.startsWith('dilekce')) await expect(page.locator('#dilekce-kok')).not.toHaveClass(/dk-hazirlaniyor/);
    await page.waitForLoadState('networkidle');
    const { violations } = await new AxeBuilder({ page }).withTags(ETIKETLER).analyze();
    expect(ozet(violations)).toEqual([]);
  });
}

test('axe: işlem penceresi açık ve başvuru bilgisi dolu', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'axe Chromium\'da çalışır');
  await page.goto('islemler.html?islem=tapu');
  await page.locator('#il').selectOption({ label: 'Bursa' });
  await page.locator('#ilce').selectOption({ label: 'Nilüfer' });
  await expect(page.locator('#basvuru-bilgisi')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(ETIKETLER).analyze();
  expect(ozet(violations)).toEqual([]);
});
