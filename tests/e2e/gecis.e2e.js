// h) Sayfa geçişleri (View Transitions; yalnızca Chromium): her iç geçişte pagereveal olayında viewTransition var;
//    hareket azaltma tercihi açıkken geçiş animasyonsuz. Belgeler arası geçişi desteklemeyen Firefox'ta sayfa normal açılır.
import { expect, test } from './yardimci.js';

test.describe('Chromium', () => {
  test.beforeEach(async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Belgeler arası View Transitions yalnızca Chromium\'da denetlenir');
    await page.addInitScript(() => {
      addEventListener('pagereveal', (e) => {
        const g = { var: Boolean(e.viewTransition), animasyon: null };
        window.__gecis = g;
        e.viewTransition?.ready
          .then(() => {
            g.animasyon = document.documentElement.getAnimations({ subtree: true }).filter((a) => a.effect?.pseudoElement?.startsWith('::view-transition')).length;
          })
          .catch(() => (g.animasyon = 'iptal'));
      });
    });
  });

  /** Bir geçişin sonucu: önceki sayfanın kaydı silinir ki geri tuşunda eski değer okunmasın */
  async function gecis(page, eylem, beklenenAdres) {
    await page.evaluate(() => (window.__gecis = null));
    await eylem();
    await expect(page).toHaveURL(beklenenAdres);
    await expect.poll(() => page.evaluate(() => window.__gecis?.var ?? null)).toBe(true);
    await expect.poll(() => page.evaluate(() => window.__gecis.animasyon)).not.toBeNull();
    return page.evaluate(() => window.__gecis);
  }

  test('logo, menü, footer bağlantısı ve geri tuşu: her iç geçişte viewTransition var ve animasyonlu', { tag: '@csp' }, async ({ page, isMobile }) => {
    await page.goto('yardim.html');
    expect(await page.evaluate(() => window.__gecis.var)).toBe(false); // ilk açılışta geçiş yok

    const sonuclar = [];
    sonuclar.push(await gecis(page, () => page.locator('nav[aria-label="Ana menü"] a[href="index.html"]').first().click(), /index\.html$/));
    if (isMobile) {
      sonuclar.push(
        await gecis(page, async () => {
          await page.locator('#menu-toggle').click();
          await page.locator('#mobile-menu').getByRole('link', { name: 'Nasıl Yapılır?' }).click();
        }, /prosedurler\.html$/),
      );
    } else {
      sonuclar.push(await gecis(page, () => page.getByRole('navigation', { name: 'Ana menü' }).getByRole('link', { name: 'Nasıl Yapılır?' }).click(), /prosedurler\.html$/));
    }
    // Aşağı kaydırılmış uzun sayfanın en altındaki footer bağlantısı
    await page.locator('footer').scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(2000);
    sonuclar.push(await gecis(page, () => page.locator('footer').getByRole('link', { name: 'Hakkımızda' }).click(), /hakkimizda\.html$/));
    sonuclar.push(await gecis(page, () => page.goBack(), /prosedurler\.html$/));

    expect(sonuclar).toHaveLength(4);
    for (const s of sonuclar) expect(s.animasyon).toBeGreaterThan(0);
  });

  test('hareket azaltma tercihi açıkken geçiş var ama animasyonsuz', { tag: '@csp' }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('index.html');
    const s = await gecis(page, () => page.locator('footer').getByRole('link', { name: 'İşlem Bul' }).click(), /yardim\.html$/);
    expect(s.animasyon).toBe(0);
    const geri = await gecis(page, () => page.goBack(), /index\.html$/);
    expect(geri.animasyon).toBe(0);
  });
});

test('Firefox: geçiş yok; logo, menü, footer bağlantısı ve geri tuşuyla sayfa normal açılır', async ({ page, browserName }) => {
  test.skip(browserName !== 'firefox', 'Belgeler arası geçişi desteklemeyen tarayıcı');
  /** Sayfa tam açık: adres doğru, başlık ve içerik görünür, kök öğe saydam veya gizli kalmamış (konsol hatası fixture'da) */
  const acik = async (adres, baslik) => {
    await expect(page).toHaveURL(adres);
    await expect(page.locator('h1').first()).toContainText(baslik);
    await expect(page.locator('main')).toBeVisible();
    expect(await page.evaluate(() => [getComputedStyle(document.documentElement).opacity, getComputedStyle(document.body).visibility])).toEqual(['1', 'visible']);
  };
  await page.goto('yardim.html');
  await acik(/yardim\.html$/, 'Size Uygun İşlemi Bulalım');
  await page.locator('nav[aria-label="Ana menü"] a[href="index.html"]').first().click();
  await acik(/index\.html$/, 'Hukuki İşlemleriniz');
  await page.getByRole('navigation', { name: 'Ana menü' }).getByRole('link', { name: 'Nasıl Yapılır?' }).click();
  await acik(/prosedurler\.html$/, 'Nasıl Yapılır?');
  await page.locator('footer').scrollIntoViewIfNeeded();
  await page.locator('footer').getByRole('link', { name: 'Hakkımızda' }).click();
  await acik(/hakkimizda\.html$/, 'Hakkımızda');
  await page.goBack();
  await acik(/prosedurler\.html$/, 'Nasıl Yapılır?');
});
