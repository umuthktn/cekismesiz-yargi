// Tarayıcı testlerinin ortak parçaları. Her testte kendiliğinden denetlenir:
//  - konsolda hata ve yakalanmamış JavaScript hatası yok
//  - site, kendi sunucusu dışında hiçbir adrese istek göndermiyor (istatistik kapalı; yazı tipleri ve ikonlar yerel)
import { readFileSync } from 'node:fs';
import { expect, test as temel } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export { expect };
export const veri = JSON.parse(readFileSync('src/data/islemler.json', 'utf8'));
export const islemBul = (id) => veri.islemler.find((i) => i.id === id);
export const SAYFALAR = ['index', 'yardim', 'prosedurler', 'islemler', 'hakkimizda', 'dilekce'];

// Algoritmaya uyan test numaraları (gerçek kişilere ait değil)
export const TC = ['10000000146', '10000000214', '10000002058', '10000002126'];

// Dilekçelerdeki tarih kuralları (ileri tarih, "en az bir yıl" vb.) bugüne göre çalışır; testler her gün aynı sonucu
// versin diye tarayıcının saati sabitlenir. Örnek değerler (tests/dilekce-ornekleri.js) bu güne göre geçerlidir:
// ör. mirasın reddinde ölümü öğrenmenin üzerinden henüz üç ay geçmemiştir.
export const BUGUN = new Date('2026-11-10T10:00:00+03:00');

export const test = temel.extend({
  // Her testin sonunda: konsol hatası yok
  konsolHatalari: [
    async ({ page }, use) => {
      const hatalar = [];
      page.on('console', (m) => m.type() === 'error' && hatalar.push(`console: ${m.text()}`));
      page.on('pageerror', (e) => hatalar.push(`pageerror: ${e.message}`));
      await use(hatalar);
      expect(hatalar, 'konsolda hata olmamalı').toEqual([]);
    },
    { auto: true },
  ],
  // Her testin sonunda: dış adrese istek yok (bağlantılara tıklayıp siteden çıkan testler bu listeyi kendisi boşaltır)
  disIstekler: [
    async ({ page, baseURL }, use) => {
      const disarisi = [];
      page.on('request', (r) => {
        const u = new URL(r.url());
        if (!['blob:', 'data:'].includes(u.protocol) && u.origin !== new URL(baseURL).origin) disarisi.push(r.url());
      });
      await use(disarisi);
      expect(disarisi, 'site dış adrese istek göndermemeli').toEqual([]);
    },
    { auto: true },
  ],
});

/** Dilekçe sayfası: JavaScript formu kurana kadar bekler */
export async function dilekceAc(page, adres) {
  await page.clock.setFixedTime(BUGUN);
  await page.goto(adres);
  await expect(page.locator('#dilekce-kok')).not.toHaveClass(/dk-hazirlaniyor/);
}

/** Formu doldurur: görünür alanlara sırayla değer yazar veya seçer (gizlenen alanlar atlanır) */
export async function formuDoldur(page, islem, degerler) {
  for (const a of islem.dilekce.alanlar) {
    const deger = degerler[a.id];
    const alan = page.locator(`#${a.id}`);
    if (deger === undefined || !(await alan.isVisible())) continue;
    if (a.tip === 'secim') await alan.selectOption({ label: deger });
    else await alan.fill(deger);
  }
}

/** Düğmeye basar, inen dosyanın baytlarını döner */
export async function indir(page, secici) {
  const [dosya] = await Promise.all([page.waitForEvent('download'), page.locator(secici).click()]);
  return readFileSync(await dosya.path());
}

/** PDF'in sayfa sayısı, metni (sayfa başına) ve form alanı sayısı */
export async function pdfOku(bayt) {
  const pdf = await getDocument({ data: new Uint8Array(bayt), useSystemFonts: false, disableFontFace: true, verbosity: 0 }).promise;
  const sayfalar = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const { items } = await (await pdf.getPage(i)).getTextContent();
    sayfalar.push(items.map((x) => x.str + (x.hasEOL ? '\n' : '')).join('').replace(/[ \t]+/g, ' '));
  }
  const alanSayisi = (await PDFDocument.load(bayt)).getForm().getFields().length;
  const metin = sayfalar.join('\n');
  // duz: satır sonları boşluğa çevrilmiş metin; satıra sığmayıp bölünen ifadeler (adres gibi) bununla aranır
  return { sayfa: pdf.numPages, metin, duz: metin.replace(/\s+/g, ' '), alanSayisi };
}
