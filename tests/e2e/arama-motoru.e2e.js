// Build çıktısındaki arama motoru ve paylaşım dosyaları: robots.txt, sitemap.xml ve her sayfanın canonical/og etiketleri.
// Üretimleri birim testlerinde (tests/arama-motoru.test.js); burada sunulan dosyaların aynı olduğu ve görselin gerçekten
// sunulduğu denenir.
import { SITE } from '../../src/data/site.js';
import { pngBoyutu, robotsTxt, sayfaAdresi, sitemapXml } from '../../src/render/arama-motoru.js';
import { SAYFALAR, expect, test } from './yardimci.js';

test('robots.txt ve sitemap.xml çıktı kökünde, SITE.adres\'ten', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toBe(robotsTxt());
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()['content-type']).toMatch(/xml/);
  expect(await sitemap.text()).toBe(sitemapXml());
});

for (const s of SAYFALAR) {
  test(`${s}: canonical, og:url ve tam adresli og:image; görsel sunuluyor ve boyutları doğru`, async ({ page, request }) => {
    await page.goto(s === 'dilekce' ? 'dilekce.html?tur=veraset' : `${s}.html`);
    const meta = (ozellik) => page.locator(`head meta[property="${ozellik}"]`);
    await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute('href', sayfaAdresi(s));
    await expect(meta('og:url')).toHaveAttribute('content', sayfaAdresi(s));
    await expect(meta('og:image')).toHaveAttribute('content', `${SITE.adres}/og-gorsel.png`);
    await expect(page.locator('head meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
    // Görsel, yayındaki adresle aynı yolda bu build'de de var; boyutları etiketle aynı
    const gorsel = await request.get(new URL(await meta('og:image').getAttribute('content')).pathname);
    expect(gorsel.status()).toBe(200);
    expect(gorsel.headers()['content-type']).toBe('image/png');
    const { genislik, yukseklik } = pngBoyutu(await gorsel.body());
    await expect(meta('og:image:width')).toHaveAttribute('content', String(genislik));
    await expect(meta('og:image:height')).toHaveAttribute('content', String(yukseklik));
  });
}

test('404 sayfasında canonical ve paylaşım etiketi yok', async ({ page }) => {
  await page.goto('404.html');
  await expect(page.locator('head link[rel="canonical"], head meta[property^="og:"]')).toHaveCount(0);
});
