// CSP doğrulaması (yalnızca chromium-csp projesi): vercel.json'daki politika zorunlu modda gerçekten uygulanıyor mu?
// Sıfır ihlal sonucunun anlamlı olması için izinsiz bir satır içi betik ve izinsiz bir adrese istek bilerek denenir;
// ikisi de engellenmeli ve ihlal olarak yakalanmalı. Sitenin kendi akışları @temel testlerinde aynı projede çalışır.
import { SAYIM_KOKU, SITE_KOKU, expect, istatistikAcikAc, test } from './yardimci.js';

test.describe('zorunlu CSP', () => {
  test.beforeEach(({ cspZorunlu }) => test.skip(!cspZorunlu, 'Yalnızca chromium-csp projesinde'));

  test('politika belgeye ekleniyor; izinsiz satır içi betik ve dış istek engellenip yakalanıyor', { tag: '@csp' }, async ({ page, cspIhlalleri, konsolHatalari }) => {
    const yanit = await page.goto('index.html');
    const politika = (await yanit.allHeaders())['content-security-policy'];
    expect(politika).toMatch(/^default-src 'self'; script-src 'self' 'sha256-/);
    expect(politika).not.toMatch(/unsafe-inline|unsafe-eval/);

    // Hash'i politikada olmayan satır içi betik çalışmaz
    await page.evaluate(() => {
      const s = document.createElement('script');
      s.textContent = 'window.__izinsiz = true';
      document.head.append(s);
    });
    // İzin verilmeyen bir adrese istek (connect-src) engellenir; .example gerçek bir siteye gitmez
    const sonuc = await page.evaluate(() => fetch('https://ornek.example/').then(() => 'gitti', () => 'engellendi'));
    expect(sonuc).toBe('engellendi');
    expect(await page.evaluate(() => window.__izinsiz)).toBeUndefined();

    await expect.poll(() => cspIhlalleri.filter((i) => i.startsWith('script-src-elem: inline')).length).toBe(1);
    await expect.poll(() => cspIhlalleri.filter((i) => i.startsWith('connect-src: https://ornek.example')).length).toBe(1);
    // Konsoldaki karşılıkları da gelene kadar beklenir (ikisi de konsola hata olarak yazılır)
    await expect.poll(() => konsolHatalari.some((m) => /inline script/i.test(m)) && konsolHatalari.some((m) => /ornek\.example/.test(m))).toBe(true);
    // Bilerek yapılan iki ihlal ve konsoldaki karşılıkları listeden çıkarılır; başka her ihlal testi düşürür
    const beklenen = (m) => /script-src-elem: inline|connect-src: https:\/\/ornek\.example|Content.Security.Policy|ornek\.example/.test(m);
    for (const liste of [cspIhlalleri, konsolHatalari]) {
      for (let i = liste.length - 1; i >= 0; i--) if (beklenen(liste[i])) liste.splice(i, 1);
    }
  });

  test.describe('istatistik açık adreste', () => {
    test.use({ izinliKokler: [SITE_KOKU, SAYIM_KOKU] });
    test('satır içi karar betiği hash\'le çalışır, sayım isteği connect-src\'ye takılmaz', { tag: '@csp' }, async ({ page }) => {
      const sayimlar = await istatistikAcikAc(page, 'prosedurler.html');
      await expect(page.locator('html')).toHaveClass(/\bsayim-acik\b/); // <head>'deki satır içi betik çalıştı
      await expect.poll(() => sayimlar.length).toBe(1);
    });
  });
});
