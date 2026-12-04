// "Paylaş" düğmesi: paylaşım menüsü (navigator.share testte sahtelenir), pano yedeği, seçilebilir alan yedeği,
// menüyü kapatınca mesaj yok; paylaşılan adres yalnızca rehberin bölümü; istatistik açıksa "paylas:<işlem>" olayı.
import { ISTATISTIK_PORT } from './ayarlar.js';
import { DENEME_KOK, SAYIM_KOKU, expect, islemBul, istatistikAcikAc, test } from './yardimci.js';

/** navigator.share'i sahteler: çağrılar window.__paylasimlar'a yazılır; hata verilirse o adla reddeder */
const sahtePaylasim = (page, hata = null) =>
  page.addInitScript((hataAdi) => {
    window.__paylasimlar = [];
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (d) => {
        window.__paylasimlar.push(JSON.parse(JSON.stringify(d)));
        if (hataAdi) throw new DOMException('sahte', hataAdi);
      },
    });
  }, hata);
const paylasimYok = (page) => page.addInitScript(() => Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }));
const paylasimlar = (page) => page.evaluate(() => window.__paylasimlar);

test('Nasıl Yapılır?: paylaşım menüsü rehberin bölüm adresiyle açılır; sayfanın sorgusu girmez', { tag: '@temel' }, async ({ page }) => {
  await sahtePaylasim(page);
  await page.goto('prosedurler.html?il=34&adliye=Of#sss');
  const islem = islemBul('veraset');
  const dugme = page.getByRole('button', { name: `Paylaş: ${islem.kisaBaslik}` });
  await expect(dugme).toBeVisible();
  await dugme.click();
  const kok = new URL(page.url()).origin;
  await expect.poll(() => paylasimlar(page)).toEqual([
    { title: islem.baslik, text: 'Veraset İlamı (Mirasçılık Belgesi) nasıl alınır? Çekişmesiz Yargı Rehberi', url: `${kok}/prosedurler.html#veraset` },
  ]);
  await expect(page.locator('[data-paylas-durum]:visible:not(:empty)')).toHaveCount(0); // paylaşım menüsü açıldı, mesaj yok
});

test('işlem penceresi: seçilen il/ilçe değil, rehber adresi paylaşılır', { tag: '@temel' }, async ({ page }) => {
  await sahtePaylasim(page);
  await page.goto('islemler.html?islem=tapu');
  await page.locator('#il').selectOption({ label: 'Bursa' });
  await page.locator('#ilce').selectOption({ label: 'Nilüfer' });
  await expect(page.locator('#basvuru-bilgisi')).toBeVisible();
  const islem = islemBul('tapu');
  await page.locator('#islem-paylas').click();
  const [p] = await paylasimlar(page);
  expect(p).toEqual({ title: islem.baslik, text: `${islem.paylasimSorusu} Çekişmesiz Yargı Rehberi`, url: `${new URL(page.url()).origin}/prosedurler.html#${islem.bolumId}` });
  expect(JSON.stringify(p)).not.toMatch(/Bursa|Nilüfer|islem=|adliye/);
  // Başka bir işlemin penceresinde o işlemin adresi
  await page.keyboard.press('Escape');
  await page.locator('[data-islem="gaiplik"]').click();
  await page.locator('#islem-paylas').click();
  await expect.poll(async () => (await paylasimlar(page)).at(-1).url).toMatch(/\/prosedurler\.html#gaiplik-karari$/);
});

test('paylaşım menüsü kapatılırsa hata mesajı yok, pano kullanılmaz', async ({ page }) => {
  await sahtePaylasim(page, 'AbortError');
  await page.goto('prosedurler.html');
  const dugme = page.getByRole('button', { name: /^Paylaş: Gaiplik Kararı/ });
  await dugme.click();
  await expect.poll(async () => (await paylasimlar(page)).length).toBe(1);
  const kutu = dugme.locator('xpath=..');
  await expect(kutu.locator('[data-paylas-durum]')).toHaveText('');
  await expect(kutu.locator('[data-paylas-adres]')).toHaveCount(0);
});

test('paylaşım menüsü yoksa (masaüstü) adres panoya kopyalanır', async ({ page, context, browserName }) => {
  await paylasimYok(page);
  // Chromium panoya erişim için izin ister; Firefox'ta tıklamayla yazmaya izin gerekmez (izin adı da tanınmaz)
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('prosedurler.html?adliye=Of');
  const dugme = page.getByRole('button', { name: /^Paylaş: Vasi Atanması/ });
  await dugme.click();
  const kutu = dugme.locator('xpath=..');
  await expect(kutu.locator('[data-paylas-durum]')).toHaveText('Bağlantı kopyalandı');
  await expect(kutu.locator('[data-paylas-durum]')).toHaveAttribute('aria-live', 'polite');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${new URL(page.url()).origin}/prosedurler.html#vasi-atanmasi`);
});

test('pano da çalışmazsa adres seçilebilir bir alanda gösterilir', async ({ page }) => {
  await paylasimYok(page);
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('izin yok')) } }));
  await page.goto('prosedurler.html');
  const dugme = page.getByRole('button', { name: /^Paylaş: Vasiyetnamenin Açılması/ });
  await dugme.click();
  const alan = dugme.locator('xpath=..').locator('[data-paylas-adres]');
  await expect(alan).toBeVisible();
  await expect(alan).toHaveValue(`${new URL(page.url()).origin}/prosedurler.html#vasiyetnamenin-acilmasi`);
  await expect(alan).toBeFocused();
  const uzunluk = (await alan.inputValue()).length;
  expect(await alan.evaluate((e) => [e.selectionStart, e.selectionEnd])).toEqual([0, uzunluk]); // adres seçili
});

test.describe('istatistik açıkken', () => {
  test.use({ izinliKokler: [DENEME_KOK, SAYIM_KOKU, `http://127.0.0.1:${ISTATISTIK_PORT}`] });

  test('düğmeye basılınca yalnızca "paylas:<işlem>" sayılır', async ({ page }) => {
    await sahtePaylasim(page);
    const sayimlar = await istatistikAcikAc(page, 'prosedurler.html');
    await page.getByRole('button', { name: /^Paylaş: Evlenme İzni/ }).click();
    await expect.poll(() => sayimlar.map((s) => new URL(s).searchParams.get('p'))).toEqual(['/prosedurler.html', 'paylas:evlenme']);
    expect([...new URL(sayimlar[1]).searchParams.keys()]).toEqual(['p', 'e']);
  });
});
