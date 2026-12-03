// d) Nasıl Yapılır?: bölümler, kaynaklar, yan menü, mobil Bölümler paneli, Başa dön, SSS
import { expect, test, veri } from './yardimci.js';

test('13 bölüm; her işlem bölümünde mevzuat bağlantısı, "Son kontrol" tarihi ve hata bildir', { tag: '@temel' }, async ({ page }) => {
  await page.goto('prosedurler.html');
  await expect(page.locator('#prosedur-icerik > section[id]')).toHaveCount(13);
  for (const i of veri.islemler) {
    const b = page.locator(`section#${i.bolumId}`);
    await expect(b.getByRole('heading', { level: 2 })).toHaveText(i.baslik);
    const mevzuat = b.locator('a[href^="https://www.mevzuat.gov.tr/mevzuat?"]');
    expect(await mevzuat.count(), i.id).toBeGreaterThan(0);
    await expect(b.getByText(`Son kontrol: ${veri.sonKontrol}`)).toBeVisible();
    await expect(b.locator('[data-hata-bildir]')).toHaveAttribute('data-bolum', i.baslik);
    await expect(b.getByRole('link', { name: 'Başvuru yerini gör ve dilekçe hazırla' })).toHaveAttribute('href', `islemler.html?islem=${i.id}`);
  }
});

test('yan menü bölüme götürür ve okunan bölümü işaretler', async ({ page, isMobile }) => {
  test.skip(isMobile, 'yan menü masaüstünde');
  await page.goto('prosedurler.html');
  const menu = page.locator('#prosedur-menu');
  await expect(menu.locator('a')).toHaveCount(13);
  for (const i of [veri.islemler[0], veri.islemler[6], veri.islemler[10]]) {
    await menu.locator(`a[href="#${i.bolumId}"]`).click();
    await expect(page).toHaveURL(new RegExp(`#${i.bolumId}$`));
    await expect(page.locator(`section#${i.bolumId} h2`)).toBeInViewport();
    await expect(menu.locator(`a[href="#${i.bolumId}"]`)).toHaveAttribute('aria-current', 'location');
    await expect(menu.locator('a[aria-current]')).toHaveCount(1);
  }
});

test('mobil: Bölümler paneli bölüme götürür; Başa dön en üste çıkar', { tag: '@temel' }, async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobil gezinme');
  await page.goto('prosedurler.html');
  const gezinme = page.locator('#gezinme');
  await expect(gezinme).toHaveClass(/opacity-0/); // en üstte gizli
  await page.evaluate(() => window.scrollTo(0, 1500));
  await expect(gezinme).not.toHaveClass(/opacity-0/);

  await page.locator('#bolumler-ac').click();
  const panel = page.locator('#bolumler-panel');
  await expect(panel).toBeVisible();
  const hedef = veri.islemler[8];
  await panel.getByRole('link', { name: hedef.kisaBaslik }).click();
  await expect(panel).toBeHidden();
  await expect(page.locator(`section#${hedef.bolumId} h2`)).toBeInViewport();
  await expect(page.locator('#aktif-bolum')).toHaveText(hedef.kisaBaslik);

  await page.locator('#basa-don').click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(gezinme).toHaveClass(/opacity-0/);
});

test('SSS: yeni işlemlerin cevabındaki bağlantı işlemin rehberine götürür', async ({ page }) => {
  await page.goto('prosedurler.html#sss');
  await expect(page.locator('#sss details')).toHaveCount(veri.sss.length);
  for (const [soru, id] of [['Kaybolan bir yakınım', 'gaiplik'], ['Vefat eden yakınımın vasiyetnamesini', 'vasiyetname']]) {
    const i = veri.islemler.find((x) => x.id === id);
    const s = page.locator('#sss details').filter({ hasText: soru });
    await s.locator('summary').click();
    await s.getByRole('link', { name: i.kisaBaslik }).click();
    await expect(page).toHaveURL(new RegExp(`#${i.bolumId}$`));
    await expect(page.locator(`section#${i.bolumId} h2`)).toBeInViewport();
  }
});

test('SSS: soru tıklanınca açılır, tekrar tıklanınca kapanır', async ({ page }) => {
  await page.goto('prosedurler.html#sss');
  const ilk = page.locator('#sss details').first();
  await expect(ilk).not.toHaveAttribute('open');
  await ilk.locator('summary').click();
  await expect(ilk).toHaveAttribute('open');
  await expect(ilk.locator('p')).toHaveText(veri.sss[0].cevap.replace(/<[^>]+>/g, ''));
  await ilk.locator('summary').click();
  await expect(ilk).not.toHaveAttribute('open');
});
