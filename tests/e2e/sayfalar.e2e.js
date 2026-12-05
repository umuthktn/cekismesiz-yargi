// a) Sayfalar, menüler, "İçeriğe geç", ana sayfa kartları · b) JavaScript kapalıyken · j) istatistik: yerel adreste istek
// yok, sitenin kendi adresinde sayfa başına bir sayım · yayın durumu (beta: noindex, rozet, beta cümlesi)
import { SITE } from '../../src/data/site.js';
import { BETA_CUMLESI } from '../../src/render/yayin.js';
import { SAYFALAR, SAYIM_KOKU, SITE_KOKU, expect, otomasyonuGizle, sayimlariYakala, test, veri, yereleYonlendir } from './yardimci.js';

const MENU = ['Ana Sayfa', 'İşlem Bul', 'Nasıl Yapılır?', 'Başvuru ve Dilekçe', 'Hakkımızda'];
const adres = (s) => (s === 'dilekce' ? 'dilekce.html?tur=veraset' : `${s}.html`);

test.describe('sayfalar', () => {
  for (const s of SAYFALAR) {
    test(`${s}: açılıyor, başlık ve içerik var; konsolda hata yok`, { tag: '@temel' }, async ({ page }) => {
      const yanit = await page.goto(adres(s));
      expect(yanit.status()).toBe(200);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('#icerik')).toBeAttached();
      await expect(page).toHaveTitle(/Çekişmesiz Yargı/);
      // Son otomatik denetim tarihi footer'da (src/data/denetim.json'dan build sırasında)
      await expect(page.locator('footer')).toContainText(/Mevzuat, adliye ve tapu bilgileri en son \d{1,2} \S+ \d{4}'(de|da|te|ta) otomatik olarak denetlendi\./);
    });
  }

  test(`yayın durumu "${SITE.yayinDurumu}": arama motoru etiketi, menüdeki rozet, yasal şerit ve Hakkımızda`, { tag: '@temel' }, async ({ page }) => {
    const beta = SITE.yayinDurumu === 'beta';
    for (const s of SAYFALAR) {
      await page.goto(adres(s));
      const robots = page.locator('head meta[name="robots"]');
      if (beta) await expect(robots, s).toHaveAttribute('content', 'noindex, nofollow');
      else await expect(robots, s).toHaveCount(0);
      const logo = page.getByRole('navigation', { name: 'Ana menü' }).locator('a[href="index.html"]').first();
      await expect(logo).toHaveText(beta ? 'Çekişmesiz YargıBeta' : 'Çekişmesiz Yargı');
    }
    await page.goto('islemler.html?islem=veraset');
    const serit = page.locator('#yasal-serit');
    await expect(serit).toBeVisible();
    if (beta) await expect(serit).toContainText(BETA_CUMLESI);
    else await expect(serit).not.toContainText('beta');
    await page.goto('hakkimizda.html');
    const not = page.locator('[data-beta-notu]');
    if (beta) await expect(not).toHaveText(BETA_CUMLESI);
    else await expect(not).toHaveCount(0);
  });

  test('istatistik: yerel adreste (listede yok) hiçbir sayfada GoatCounter isteği yok', async ({ page }) => {
    await otomasyonuGizle(page); // sayılmamasının nedeni adres olsun, otomasyon tarayıcısı değil
    const istekler = [];
    page.on('request', (r) => istekler.push(r.url()));
    for (const s of SAYFALAR) {
      await page.goto(adres(s));
      await page.waitForLoadState('networkidle');
    }
    // İşlem penceresi ve sihirbaz sonucu da olay saymaz
    await page.goto('islemler.html?islem=veraset');
    await expect(page.locator('#islem-modal')).toBeVisible();
    await page.goto('yardim.html');
    await page.getByRole('button', { name: /Çekim, senedim/ }).click();
    await expect(page.locator('#sihirbaz-baslik')).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect(istekler.length).toBeGreaterThan(20);
    expect(istekler.filter((u) => /goatcounter\.com|gc\.zgo\.at/.test(u))).toEqual([]);
  });

  test.describe('sitenin kendi adresinde', () => {
    test.use({ izinliKokler: [SITE_KOKU, SAYIM_KOKU] });

    test('istatistik açık: her sayfa bir kez, yalnızca yoluyla sayılır; Hakkımızda\'da istatistik açıklaması görünür', { tag: '@temel' }, async ({ page }) => {
      await otomasyonuGizle(page);
      await yereleYonlendir(page, SITE_KOKU);
      const sayimlar = await sayimlariYakala(page);
      for (const [i, s] of SAYFALAR.entries()) {
        await page.goto(`${SITE_KOKU}/${adres(s)}`);
        await expect.poll(() => sayimlar.length, s).toBe(i + 1);
      }
      expect(sayimlar.map((u) => [...new URL(u).searchParams])).toEqual(SAYFALAR.map((s) => [['p', `/${adres(s)}`]]));
      await page.goto(`${SITE_KOKU}/hakkimizda.html`);
      await expect(page.getByText('Ziyaretçi istatistiği:')).toBeVisible();
      await expect(page.getByText(/Sayılmayanlar:.*dilekçeye yazdığınız hiçbir bilgi/)).toBeVisible();
    });
  });

  test('masaüstü menü: beş bağlantı, bulunulan sayfa işaretli, her biri doğru sayfaya gider', async ({ page, isMobile }) => {
    test.skip(isMobile, 'masaüstü menüsü');
    await page.goto('index.html');
    const menu = page.getByRole('navigation', { name: 'Ana menü' });
    await expect(menu.getByRole('button', { name: 'Menüyü aç' })).toBeHidden();
    for (const [i, ad] of MENU.entries()) {
      await menu.getByRole('link', { name: ad, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${SAYFALAR[i]}\\.html$`));
      // Stil dosyası uygulanmadan önceki kısa anda mobil menü de "görünür" sayılır; önce gizlendiği beklenir
      // (yük altında aksi hâlde iki bağlantı bulunup strict mode hatası veriyordu)
      await expect(page.locator('#mobile-menu')).toBeHidden();
      await expect(page.getByRole('navigation', { name: 'Ana menü' }).locator('[aria-current="page"]:visible')).toHaveText(ad);
    }
  });

  test('mobil menü: düğme açar ve kapatır, bağlantılar çalışır', { tag: '@temel' }, async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobil menü');
    await page.goto('index.html');
    const dugme = page.locator('#menu-toggle');
    const menu = page.locator('#mobile-menu');
    await expect(menu).toBeHidden();
    await dugme.click();
    await expect(menu).toBeVisible();
    await expect(dugme).toHaveAttribute('aria-expanded', 'true');
    await expect(dugme).toHaveAccessibleName('Menüyü kapat');
    await dugme.click();
    await expect(menu).toBeHidden();
    await expect(dugme).toHaveAttribute('aria-expanded', 'false');
    await dugme.click();
    await menu.getByRole('link', { name: 'Hakkımızda' }).click();
    await expect(page).toHaveURL(/hakkimizda\.html$/);
    await expect(page.locator('#mobile-menu')).toBeHidden();
  });

  test('"İçeriğe geç": ilk Tab ile görünür, ana içeriğe götürür', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Safari Tab ile bağlantılara gitmez (sistem ayarı)');
    for (const s of ['index', 'prosedurler', 'islemler']) {
      await page.goto(`${s}.html`);
      await page.keyboard.press('Tab');
      const atla = page.getByRole('link', { name: 'İçeriğe geç' });
      await expect(atla).toBeFocused();
      await expect(atla).toBeInViewport();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#icerik$/);
    }
  });

  test('ana sayfa: 11 işlem kartı; kartın boş bir köşesine tıklamak da bölüme götürür', { tag: '@temel' }, async ({ page }) => {
    await page.goto('index.html');
    const kartlar = page.locator('#hizmet-kartlari > li');
    await expect(kartlar).toHaveCount(veri.islemler.length);
    expect(veri.islemler).toHaveLength(11);
    for (const [i, islem] of veri.islemler.entries()) {
      await expect(kartlar.nth(i).getByRole('link')).toHaveText(islem.kisaBaslik);
      await expect(kartlar.nth(i).getByRole('link')).toHaveAttribute('href', `prosedurler.html#${islem.bolumId}`);
    }
    const kart = kartlar.nth(3);
    await kart.scrollIntoViewIfNeeded();
    const kutu = await kart.boundingBox();
    await page.mouse.click(kutu.x + kutu.width - 6, kutu.y + kutu.height - 6); // başlığın dışı, sağ alt köşe
    await expect(page).toHaveURL(new RegExp(`prosedurler\\.html#${veri.islemler[3].bolumId}$`));
  });
});

// Not: Otomasyonda JavaScript kapatıldığında tarayıcı <noscript> içeriğini yine de çizmiyor (Chromium ve WebKit;
// gerçek kullanıcı ayarından farklı). Bu yüzden <noscript> uyarıları görünürlükle değil, sayfadaki varlıklarıyla
// denetlenir; geri kalan içeriğin JavaScript olmadan okunduğu ise gerçekten denenir.
const noscriptMetni = (page) => page.locator('noscript').evaluateAll((l) => l.map((n) => n.textContent).join(' '));

test.describe('JavaScript kapalıyken', () => {
  test.use({ javaScriptEnabled: false });

  test('Nasıl Yapılır?: bütün bölümler ve metinleri okunuyor', async ({ page }) => {
    await page.goto('prosedurler.html');
    const bolumler = page.locator('#prosedur-icerik section[id]');
    await expect(bolumler).toHaveCount(13);
    for (const i of veri.islemler) {
      const b = page.locator(`#${i.bolumId}`);
      await expect(b.getByRole('heading', { level: 2 })).toHaveText(i.baslik);
      await expect(b.getByText('Dikkat edilmesi gerekenler')).toBeVisible();
    }
    await expect(page.locator('#sss details')).toHaveCount(veri.sss.length);
  });

  test('Başvuru ve Dilekçe: 11 işlem kartı okunuyor', async ({ page }) => {
    await page.goto('islemler.html');
    const kartlar = page.locator('#islem-kartlari article');
    await expect(kartlar).toHaveCount(11);
    for (const [n, i] of veri.islemler.entries()) await expect(kartlar.nth(n).getByRole('heading')).toHaveText(i.kisaBaslik);
  });

  test('dilekçe sayfası: "JavaScript gerektirir" uyarısı', async ({ page }) => {
    await page.goto('dilekce.html?tur=veraset');
    expect(await noscriptMetni(page)).toContain('Bu sayfa JavaScript gerektirir.');
    expect(await noscriptMetni(page)).toContain('“Nasıl Yapılır?” sayfasından JavaScript olmadan da ulaşabilirsiniz');
    await expect(page.locator('#dilekce-form .dk-alan')).toHaveCount(0); // JavaScript gerçekten çalışmadı
  });

  test('İşlem Bul: ilk soru ve yönlendirme okunuyor', async ({ page }) => {
    await page.goto('yardim.html');
    await expect(page.getByText(veri.sihirbaz.sorular[veri.sihirbaz.baslangic].soru)).toBeVisible();
    expect(await noscriptMetni(page)).toContain('Seçeneklerin çalışması için JavaScript gerekir.');
  });
});
