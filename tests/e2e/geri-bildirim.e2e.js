// "Anlaşılır mıydı?" geri bildirimi. Satır yalnızca sayımın açık olduğu adreste (SITE.adres) görünür: sitenin adresi ağ
// yakalamayla yerel build'e yönlendirilir ve sayım istekleri yakalanır; gerçek siteye ve GoatCounter'a hiçbir şey gitmez.
// Listede olmayan adreslerde (yerel sunucu, Vercel önizleme adresleri) satırın kaldırıldığı ve sayım olmadığı ayrıca denetlenir.
import AxeBuilder from '@axe-core/playwright';
import { gercekciOrnekler } from '../dilekce-ornekleri.js';
import { SITE } from '../../src/data/site.js';
import {
  BUGUN,
  SAYIM_KOKU,
  SITE_KOKU,
  expect,
  formuDoldur,
  indir,
  islemBul,
  istatistikAcikAc,
  otomasyonuGizle,
  sayimlariYakala,
  sayimParametreleri,
  test,
  veri,
  yereleYonlendir,
} from './yardimci.js';

test.use({ izinliKokler: [SITE_KOKU, SAYIM_KOKU] });

const satir = (page, islemId) => page.locator(`.geri-bildirim[data-geri-bildirim="${islemId}"]`);
const olaylar = (sayimlar) => sayimlar.map((s) => new URL(s).searchParams).filter((p) => p.get('e') === '1').map((p) => p.get('p'));

/** Her sayım isteği yalnızca izinli veriyi taşır: p (yol veya olay adı), olaysa e=1; başka parametre yok */
function izinliVeri(sayimlar) {
  for (const s of sayimlar) {
    const u = new URL(s);
    expect(u.origin + u.pathname).toBe(`${SAYIM_KOKU}/count`);
    const p = sayimParametreleri(s);
    expect(p.map(([k]) => k)).toEqual(p.length === 2 ? ['p', 'e'] : ['p']);
    expect(p[0][1]).toMatch(/^(\/[a-z]+\.html(\?(tur|islem)=[a-z-]+)?|[a-z-]+:[a-z-]+)$/);
  }
}

/**
 * Satırın yerleşimi: ✕ sağda ve en az 44 × 44 px; metinle çakışmaz; kutuda boş satır kalmaz. Telefonda ✕ sağ üst
 * köşede, geniş ekranda satırın ortasındadır.
 */
async function yerlesimiDenetle(s, telefon) {
  const y = await s.evaluate((e) => {
    const k = e.getBoundingClientRect();
    const olc = (x) => {
      const b = x.getBoundingClientRect();
      return { sol: b.left - k.left, ust: b.top - k.top, sag: k.right - b.right, alt: b.bottom - k.top, gen: b.width, yuk: b.height };
    };
    const icerik = e.querySelector('[data-soru]') ?? e.querySelector('[data-tesekkur]');
    const metinler = [...icerik.querySelectorAll('p, button, a')].concat(icerik.matches('p') ? [icerik] : []).map(olc);
    return { yuk: k.height, kapat: olc(e.querySelector('[data-kapat]')), icerik: olc(icerik), metinler };
  });
  expect(y.kapat.gen).toBeGreaterThanOrEqual(44);
  expect(y.kapat.yuk).toBeGreaterThanOrEqual(44);
  expect(y.kapat.sag, '✕ sağ kenarda').toBeLessThanOrEqual(16);
  for (const m of y.metinler) expect(m.sol + m.gen, 'metin ve düğmeler ✕ ile çakışmamalı').toBeLessThanOrEqual(y.kapat.sol);
  // Boş satır yok: kutu, içerikle ✕'in en alt noktasından en fazla iç boşluk (8 px) ve kenarlık kadar uzun
  expect(y.yuk, 'kutuda boş satır kalmamalı').toBeLessThanOrEqual(Math.max(y.icerik.alt, y.kapat.alt) + 10);
  if (telefon) expect(y.kapat.ust, '✕ sağ üst köşede').toBeLessThanOrEqual(12);
  else expect(Math.abs(y.kapat.ust + y.kapat.yuk / 2 - y.yuk / 2), '✕ satırın ortasında').toBeLessThanOrEqual(2);
}

test.describe('Nasıl Yapılır?', () => {
  test('yerleşim: telefonda ✕ sağ üst köşede, masaüstünde satırın ortasında; metinle çakışmaz, boş satır yok', { tag: '@temel' }, async ({ page, isMobile }) => {
    await istatistikAcikAc(page, 'prosedurler.html');
    for (const id of ['veraset', 'kiymetli-evrak']) {
      const s = satir(page, id);
      await s.scrollIntoViewIfNeeded();
      await yerlesimiDenetle(s, isMobile);
    }
    // Teşekkür mesajında da aynı düzen ("Hayır" mesajı uzundur, telefonda birkaç satıra iner)
    await satir(page, 'veraset').getByRole('button', { name: 'Hayır' }).click();
    await expect(satir(page, 'veraset').getByRole('status')).toContainText('Teşekkürler.');
    await yerlesimiDenetle(satir(page, 'veraset'), isMobile);
    await satir(page, 'kiymetli-evrak').getByRole('button', { name: 'Evet' }).click();
    await expect(satir(page, 'kiymetli-evrak').getByRole('status')).toHaveText('Teşekkürler!');
    await yerlesimiDenetle(satir(page, 'kiymetli-evrak'), isMobile);
  });

  test('istatistik açıkken her işlem bölümünde satır görünür; Evet → teşekkür, yalnızca izinli veri, ikinci oy yok', { tag: '@temel' }, async ({ page, isMobile }) => {
    const sayimlar = await istatistikAcikAc(page, 'prosedurler.html');
    await expect(page.locator('html')).toHaveClass(/\bsayim-acik\b/);
    await expect(page.locator('.geri-bildirim')).toHaveCount(veri.islemler.length);
    for (const i of veri.islemler) await expect(satir(page, i.id)).toBeVisible();

    const s = satir(page, 'veraset');
    await s.scrollIntoViewIfNeeded();
    await expect(s.getByText('Bu anlatım anlaşılır mıydı?')).toBeVisible();
    // Dokunma alanları en az 44 × 44 px
    for (const d of await s.locator('button').all()) {
      const k = await d.boundingBox();
      expect(k.width).toBeGreaterThanOrEqual(44);
      expect(k.height).toBeGreaterThanOrEqual(44);
    }
    await s.getByRole('button', { name: 'Evet' }).click();
    await expect(s.getByRole('status')).toHaveText('Teşekkürler!');
    await expect(s.locator('[data-oy]')).toHaveCount(0);
    await expect.poll(() => olaylar(sayimlar)).toEqual(['anlasilir-evet:veraset']);
    // Sayfa görüntüleme ve oy dışında istek yok; hepsi izinli veri
    expect(sayimlar).toHaveLength(2);
    izinliVeri(sayimlar);
    if (!isMobile) await expect(page.locator('#prosedur-menu')).toBeVisible();
  });

  test('klavyeyle: Tab ile "Hayır"a gelinir, Enter ile oy verilir; hata bildir bağlantısı o bölümle açılır', async ({ page }) => {
    const sayimlar = await istatistikAcikAc(page, 'prosedurler.html');
    const islem = islemBul('gaiplik');
    const s = satir(page, 'gaiplik');
    await s.getByRole('button', { name: 'Evet' }).focus();
    await page.keyboard.press('Tab');
    await expect(s.getByRole('button', { name: 'Hayır' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(s.getByRole('status')).toContainText('Teşekkürler. Neyin anlaşılmadığını yazarsanız düzeltiriz:');
    await expect.poll(() => olaylar(sayimlar)).toEqual(['anlasilir-hayir:gaiplik']);

    await s.getByRole('link', { name: /İçerikte hata bildir/ }).click();
    const hata = page.locator('dialog#hata-bildir');
    await expect(hata.getByText(`Bölüm: ${islem.baslik}`)).toBeVisible();
    const github = new URL(await hata.locator('[data-github]').getAttribute('href'));
    expect(github.searchParams.get('sayfa')).toBe('Nasıl Yapılır?');
    expect(github.searchParams.get('bolum')).toBe(islem.baslik);
    expect(github.searchParams.get('adres')).toBe(`${SITE_KOKU}/prosedurler.html#${islem.bolumId}`);
    izinliVeri(sayimlar);
  });

  test('✕ yalnızca o satırı kapatır ve hiçbir istek göndermez', async ({ page }) => {
    const sayimlar = await istatistikAcikAc(page, 'prosedurler.html');
    await expect.poll(() => sayimlar.length).toBe(1); // sayfa görüntüleme
    await satir(page, 'isim').getByRole('button', { name: 'Kapat' }).click();
    await expect(satir(page, 'isim')).toBeHidden();
    await expect(satir(page, 'tapu')).toBeVisible();
    // Sabit bekleme yerine: ✕'ten sonra bilinen bir oy verilir; ✕ bir istek göndermiş olsaydı ondan önce sırada olurdu
    await satir(page, 'tapu').getByRole('button', { name: 'Evet' }).click();
    await expect.poll(() => sayimlar.length).toBe(2);
    expect(sayimlar.map((s) => new URL(s).searchParams.get('p'))).toEqual(['/prosedurler.html', 'anlasilir-evet:tapu']);
  });

  test('"Do Not Track" açıksa satır görünmez ve sayım yapılmaz', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { get: () => '1' }));
    const sayimlar = await istatistikAcikAc(page, 'prosedurler.html');
    await expect(page.locator('html')).not.toHaveClass(/sayim-acik/);
    await expect(page.locator('.geri-bildirim')).toHaveCount(0); // JavaScript satırları kaldırır
    await page.waitForLoadState('networkidle');
    expect(sayimlar).toEqual([]);
  });

  test('axe: satırlar görünürken ihlal yok', async ({ page }) => {
    await istatistikAcikAc(page, 'prosedurler.html');
    await satir(page, 'veraset').getByRole('button', { name: 'Hayır' }).click();
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
});

test.describe('dilekçe', () => {
  const ac = async (page, sayimlar) => {
    await page.clock.setFixedTime(BUGUN);
    await istatistikAcikAc(page, 'dilekce.html?tur=veraset', { sayimlar });
    await expect(page.locator('#dilekce-kok')).not.toHaveClass(/dk-hazirlaniyor/);
  };

  test('satır yalnızca PDF indirilince çıkar, sayfayı kaydırmaz; bir kez sorulur; Evet → izinli olay', { tag: '@temel' }, async ({ page, isMobile }) => {
    const sayimlar = [];
    await ac(page, sayimlar);
    const yer = page.locator('#dilekce-geri-bildirim');
    const s = yer.locator('.geri-bildirim');
    await expect(yer).toBeAttached();
    await expect(s).toBeHidden(); // yer ayrılmış ama içi görünmez
    await formuDoldur(page, islemBul('veraset'), gercekciOrnekler.veraset);
    const onizlemeUstu = () => page.locator('#dilekce-onizleme').evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
    const once = await onizlemeUstu();
    await indir(page, '#pdf-indir');
    await expect(s).toBeVisible();
    await expect(s.getByText('Dilekçeyi hazırlamak kolay ve anlaşılır mıydı?')).toBeVisible();
    expect(await onizlemeUstu(), 'satır belirince önizleme kaymamalı').toBe(once);
    expect(await s.evaluate((e) => e.offsetHeight)).toBeLessThanOrEqual(await yer.evaluate((e) => e.offsetHeight));
    await yerlesimiDenetle(s, isMobile); // telefonda ✕ sağ üst köşede, boş satır yok

    await s.getByRole('button', { name: 'Evet' }).click();
    await expect(s.getByRole('status')).toHaveText('Teşekkürler!');
    await yerlesimiDenetle(s, isMobile);
    await expect.poll(() => olaylar(sayimlar)).toEqual(['pdf-indir:veraset', 'dilekce-kolay-evet:veraset']);
    // İkinci indirmede yeniden sorulmaz
    await indir(page, '#pdf-indir');
    await expect(s.locator('[data-oy]')).toHaveCount(0);
    await expect.poll(() => olaylar(sayimlar)).toEqual(['pdf-indir:veraset', 'dilekce-kolay-evet:veraset', 'pdf-indir:veraset']);
    izinliVeri(sayimlar);
    // Form değerleri hiçbir sayım isteğine girmez
    for (const deger of ['Ayşe', 'Yılmazoğlu', '10000000146', 'Caferağa']) for (const x of sayimlar) expect(decodeURIComponent(x)).not.toContain(deger);
  });

  test('Hayır → hata bildir dilekçe bilgisiyle açılır; ✕ satırı kapatır', async ({ page }) => {
    const sayimlar = [];
    await ac(page, sayimlar);
    await formuDoldur(page, islemBul('veraset'), gercekciOrnekler.veraset);
    await indir(page, '#pdf-indir');
    const s = page.locator('#dilekce-geri-bildirim .geri-bildirim');
    await s.getByRole('button', { name: 'Hayır' }).click();
    await expect.poll(() => olaylar(sayimlar)).toEqual(['pdf-indir:veraset', 'dilekce-kolay-hayir:veraset']);
    await s.getByRole('link', { name: /İçerikte hata bildir/ }).click();
    const github = new URL(await page.locator('dialog#hata-bildir [data-github]').getAttribute('href'));
    expect(github.searchParams.get('sayfa')).toBe('Dilekçe');
    expect(github.searchParams.get('bolum')).toBe(islemBul('veraset').dilekce.baslik);
    expect(github.searchParams.get('adres')).toBe(`${SITE_KOKU}/dilekce.html?tur=veraset`);
    await page.keyboard.press('Escape');
    const { violations } = await new AxeBuilder({ page }).include('#dilekce-geri-bildirim').analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
    await s.getByRole('button', { name: 'Kapat' }).click();
    await expect(page.locator('#dilekce-geri-bildirim')).toBeHidden();
    expect(olaylar(sayimlar)).toHaveLength(2);
  });
});

/** Listede olmayan adreste: karar betiği sınıf eklemez, JavaScript satırları ve dilekçedeki yeri kaldırır, sayım yok */
async function sayimYok(page, kok) {
  const sayimlar = await sayimlariYakala(page);
  await otomasyonuGizle(page); // otomasyon olduğu için değil, adres listede olmadığı için sayılmadığı görülsün
  for (const yol of ['prosedurler.html', 'dilekce.html?tur=veraset']) {
    await page.goto(`${kok}/${yol}`);
    await expect(page.locator('html'), yol).not.toHaveClass(/sayim-acik/);
    await expect(page.locator('.geri-bildirim, #dilekce-geri-bildirim'), yol).toHaveCount(0);
    await page.waitForLoadState('networkidle');
  }
  expect(sayimlar).toEqual([]);
}

test.describe('sayım yalnızca sitenin kendi adresinde', () => {
  test('yerel sunucuda: satır yok, sayım yok', { tag: '@temel' }, async ({ page, baseURL }) => {
    await sayimYok(page, new URL(baseURL).origin);
  });

  // Vercel önizleme adresleri: <proje>-git-<dal>-<hesap>.vercel.app ve <proje>-<kimlik>-<hesap>.vercel.app.
  // Sitenin adıyla başlasalar da birebir eşleşmedikleri için sayılmazlar.
  const proje = new URL(SITE.adres).hostname.split('.')[0];
  const hesap = SITE.github.split('/')[0];
  const ONIZLEMELER = [`https://${proje}-git-main-${hesap}.vercel.app`, `https://${proje}-k3j9x2a1b-${hesap}.vercel.app`];
  test.describe('Vercel önizlemesi', () => {
    test.use({ izinliKokler: [...ONIZLEMELER, SAYIM_KOKU] });
    for (const kok of ONIZLEMELER) {
      test(`${new URL(kok).hostname}: satır yok, sayım yok`, async ({ page }) => {
        await yereleYonlendir(page, kok);
        await sayimYok(page, kok);
      });
    }
  });
});
