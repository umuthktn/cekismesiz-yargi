// 404 sayfası: Vercel, bulunamayan her adreste çıktı kökündeki 404.html'i 404 durum koduyla gösterir. Önizleme sunucusu
// bunu yapmadığı için derin bir adres ağ yakalamayla aynı şekilde yanıtlanır; sayfa o adreste de stilli, bağlantıları çalışır.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './yardimci.js';

const ETIKETLER = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

/** Derin bir adresi Vercel gibi yanıtlar: 404 durum kodu ve 404.html'in içeriği */
async function vercelGibi(page, yol) {
  await page.route(`**${yol}`, async (route) => {
    const yanit = await route.fetch({ url: new URL('/404.html', route.request().url()).href });
    await route.fulfill({ status: 404, headers: { 'content-type': 'text/html; charset=utf-8' }, body: await yanit.text() });
  });
}

test('404.html: başlık, Ana Sayfa ve İşlem Bul bağlantıları, noindex', { tag: '@temel' }, async ({ page }) => {
  await page.goto('404.html');
  await expect(page).toHaveTitle('Sayfa bulunamadı | Çekişmesiz Yargı Rehberi');
  await expect(page.locator('h1')).toHaveText('Aradığınız sayfa bulunamadı');
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  const main = page.locator('main');
  await expect(main.getByRole('link', { name: 'Ana Sayfa' })).toHaveAttribute('href', '/index.html');
  await expect(main.getByRole('link', { name: 'İşlem Bul' })).toHaveAttribute('href', '/yardim.html');
  await expect(page.locator('footer')).toBeVisible();
  await main.getByRole('link', { name: 'İşlem Bul' }).click();
  await expect(page).toHaveURL(/\/yardim\.html$/);
  await expect(page.locator('h1')).toHaveText('Size Uygun İşlemi Bulalım');
});

test('derin bir adreste (Vercel gibi): stiller yüklenir, menü ve footer bağlantıları köke gider', async ({ page, isMobile, konsolHatalari }) => {
  await vercelGibi(page, '/olmayan/derin/sayfa');
  const yanit = await page.goto('olmayan/derin/sayfa');
  expect(yanit.status()).toBe(404);
  // Tarayıcı, belgenin kendisinin 404 durum koduyla gelmesini konsola yazar (beklenen; Vercel de böyle yanıtlar).
  // Yalnızca bu tek satır listeden çıkarılır; başka her hata testi yine düşürür.
  const durum = konsolHatalari.findIndex((m) => /status of 404/.test(m));
  if (durum >= 0) konsolHatalari.splice(durum, 1);
  await expect(page.locator('h1')).toHaveText('Aradığınız sayfa bulunamadı');
  // Stil dosyası köke göre yüklendi: menü lacivert
  await expect(page.getByRole('navigation', { name: 'Ana menü' })).toHaveCSS('background-color', 'rgb(30, 58, 138)');
  for (const a of await page.locator('nav a[href], footer a[href]').all()) {
    const href = await a.getAttribute('href');
    if (!/^(https?:|mailto:|#)/.test(href)) expect(href, href).toMatch(/^\//);
  }
  if (isMobile) {
    await page.locator('#menu-toggle').click();
    await page.locator('#mobile-menu').getByRole('link', { name: 'Nasıl Yapılır?' }).click();
  } else {
    await page.getByRole('navigation', { name: 'Ana menü' }).getByRole('link', { name: 'Nasıl Yapılır?' }).click();
  }
  await expect(page).toHaveURL(/\/prosedurler\.html$/);
  await expect(page.locator('h1')).toHaveText('Çekişmesiz Yargı İşleri Nasıl Yapılır?');
});

test('axe: 404 sayfası', async ({ page }) => {
  await page.goto('404.html');
  const { violations } = await new AxeBuilder({ page }).withTags(ETIKETLER).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
});
