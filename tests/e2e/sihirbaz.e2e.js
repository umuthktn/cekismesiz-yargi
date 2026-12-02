// c) İşlem Bul sihirbazı: ağacın bütün yolları bir sonuca çıkar; geri tuşu ve "Baştan başla"
import { expect, islemBul, test, veri } from './yardimci.js';

const { sorular, bilgiler, baslangic } = veri.sihirbaz;

/** Ağacı dolaşarak bütün yollar: [{ secimler: [0, 1], sorular: ['konu', 'miras'], sonuc: { islem } | { bilgi } }] */
function yollar(id = baslangic, secimler = [], gecilen = []) {
  return sorular[id].secenekler.flatMap((s, i) => {
    const y = { secimler: [...secimler, i], sorular: [...gecilen, id] };
    if (s.sonraki) return yollar(s.sonraki, y.secimler, y.sorular);
    return [{ ...y, sonuc: s.islem ? { islem: s.islem } : { bilgi: s.bilgi } }];
  });
}
const YOLLAR = yollar();
const secenek = (page, i) => page.locator(`#sihirbaz [data-secenek="${i}"]`);
const baslik = (page) => page.locator('#sihirbaz-baslik');

test('ağaçta en az 20 yol var ve her işleme en az bir yoldan ulaşılıyor', async () => {
  expect(YOLLAR.length).toBeGreaterThanOrEqual(20);
  const ulasilan = new Set(YOLLAR.map((y) => y.sonuc.islem).filter(Boolean));
  expect([...ulasilan].sort()).toEqual(veri.islemler.map((i) => i.id).sort());
});

for (const y of YOLLAR) {
  const ad = `${y.secimler.join('.')} → ${y.sonuc.islem ?? `bilgi: ${y.sonuc.bilgi}`}`;
  test(`yol ${ad}`, async ({ page }) => {
    await page.goto('yardim.html');
    for (const [n, i] of y.secimler.entries()) {
      await expect(baslik(page)).toHaveText(sorular[y.sorular[n]].soru);
      await secenek(page, i).click();
    }
    if (y.sonuc.islem) {
      const islem = islemBul(y.sonuc.islem);
      await expect(baslik(page)).toHaveText(islem.kisaBaslik);
      const kap = page.locator('#sihirbaz');
      await expect(kap.getByRole('link', { name: /Nasıl yapılır/ })).toHaveAttribute('href', `prosedurler.html#${islem.bolumId}`);
      await expect(kap.getByRole('link', { name: /Nereye başvurulur/ })).toHaveAttribute('href', `islemler.html?islem=${islem.id}`);
      await expect(kap.getByRole('link', { name: /Dilekçeyi hazırla/ })).toHaveAttribute('href', `dilekce.html?tur=${islem.id}`);
    } else {
      await expect(baslik(page)).toHaveText(bilgiler[y.sonuc.bilgi].baslik);
    }
  });
}

test('tarayıcının geri tuşu önceki soruya, ileri tuşu sonraki ekrana döner; "Baştan başla" ilk soruya', { tag: '@temel' }, async ({ page }) => {
  const yol = YOLLAR.find((x) => x.secimler.length === 3 && x.sonuc.islem); // üç soru, sonunda işlem
  await page.goto('yardim.html');
  for (const i of yol.secimler) await secenek(page, i).click();
  const sonuc = islemBul(yol.sonuc.islem).kisaBaslik;
  await expect(baslik(page)).toHaveText(sonuc);

  await page.goBack();
  await expect(baslik(page)).toHaveText(sorular[yol.sorular[2]].soru);
  await expect(page.getByText('Soru 3')).toBeVisible();
  await page.goBack();
  await expect(baslik(page)).toHaveText(sorular[yol.sorular[1]].soru);
  await page.goForward();
  await expect(baslik(page)).toHaveText(sorular[yol.sorular[2]].soru);

  // Sayfadaki "Geri" düğmesi de aynı geçmişi kullanır
  await page.locator('#sihirbaz [data-geri]').click();
  await expect(baslik(page)).toHaveText(sorular[yol.sorular[1]].soru);

  await secenek(page, yol.secimler[1]).click();
  await secenek(page, yol.secimler[2]).click();
  await expect(baslik(page)).toHaveText(sonuc);
  await page.getByRole('button', { name: 'Baştan başla' }).click();
  await expect(baslik(page)).toHaveText(sorular[baslangic].soru);
  await expect(page.getByText('Soru 1')).toBeVisible();
  // İlk sorudan sonra geri gidilecek sihirbaz adımı kalmaz
  await expect(page.locator('#sihirbaz [data-geri]')).toHaveCount(0);
});

test('bilgi sonucunda da "Geri" ve "Baştan başla" çalışır', async ({ page }) => {
  const yol = YOLLAR.find((x) => x.sonuc.bilgi && x.secimler.length === 2);
  await page.goto('yardim.html');
  for (const i of yol.secimler) await secenek(page, i).click();
  await expect(baslik(page)).toHaveText(bilgiler[yol.sonuc.bilgi].baslik);
  await page.getByRole('button', { name: 'Geri' }).click();
  await expect(baslik(page)).toHaveText(sorular[yol.sorular[1]].soru);
  await secenek(page, yol.secimler[1]).click();
  await page.getByRole('button', { name: 'Baştan başla' }).click();
  await expect(baslik(page)).toHaveText(sorular[baslangic].soru);
});
