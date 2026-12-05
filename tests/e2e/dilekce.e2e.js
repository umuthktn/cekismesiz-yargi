// g) Dilekçeler (11 işlem) ve özel kurallar · k) Gizlilik · l) Yazdır
import { readFileSync } from 'node:fs';
import { gercekciOrnekler } from '../dilekce-ornekleri.js';
import { TC, dilekceAc, expect, formuDoldur, indir, islemBul, pdfOku, test, veri } from './yardimci.js';

const BOLUMLER = ['KONU', 'AÇIKLAMALAR', 'DELİLLER', 'HUKUKİ NEDENLER', 'SONUÇ VE İSTEM', 'EKLER'];
const TEMEL = new Set(['veraset', 'tapu', 'vesayet']);
const etiket = (id) => (TEMEL.has(id) ? { tag: '@temel' } : {});
const onizleme = (page) => page.locator('#dilekce-onizleme');
/** Alanın değerini değiştirip alandan çıkar (uyarılar alandan çıkınca gösterilir) */
async function yazVeCik(page, id, deger) {
  await page.locator(`#${id}`).fill(deger);
  await page.locator(`#${id}`).blur();
}

for (const islem of veri.islemler) {
  const d = islem.dilekce;
  const ornek = gercekciOrnekler[islem.id];

  test.describe(`dilekçe: ${islem.id}`, () => {
    test('her alanda "Bu alana ne yazmalıyım?"; boş formla indirmede eksik alan özeti; geçersiz T.C. uyarısı', etiket(islem.id), async ({ page }) => {
      await dilekceAc(page, `dilekce.html?tur=${islem.id}`);
      await expect(page.locator('#dilekce-baslik')).toHaveText(d.baslik);
      const alanlar = page.locator('#dilekce-form .dk-alan');
      await expect(alanlar).toHaveCount(d.alanlar.length);
      for (const a of d.alanlar) {
        const kap = page.locator(`[data-alan="${a.id}"]`);
        await expect(kap.locator(`label[for="${a.id}"]`)).toContainText(a.etiket);
        await expect(kap.locator('details.alan-yardim summary')).toHaveText('Bu alana ne yazmalıyım?');
      }
      // Yardım kutusu açılınca açıklama, nereden bulunur ve örnek görünür
      const ilk = page.locator(`[data-alan="${d.alanlar[1].id}"] details.alan-yardim`);
      await ilk.locator('summary').click();
      await expect(ilk).toHaveAttribute('open');
      await expect(ilk.getByText(d.alanlar[1].aciklama)).toBeVisible();

      await page.locator('#pdf-indir').click();
      const ozet = page.locator('#dilekce-ozet');
      await expect(ozet).toBeVisible();
      await expect(ozet).toContainText('eksik veya hatalı alan var');
      await expect(ozet.getByRole('button', { name: 'Yine de PDF indir' })).toBeVisible();
      await ozet.getByRole('button', { name: 'Eksikleri tamamla' }).click();
      await expect(page.locator(`#${d.alanlar[0].id}`)).toBeFocused();

      await yazVeCik(page, 'tcNo', '12345678901');
      await expect(page.locator('#tcNo-hata')).toHaveText(/geçerli görünmüyor/);
      await expect(page.locator('#tcNo')).toHaveAttribute('aria-invalid', 'true');
      await page.locator('#tcNo').fill(TC[1]);
      await expect(page.locator('#tcNo-hata')).toBeHidden();
    });

    test('form doldurulunca önizleme güncellenir; dolu PDF tek sayfa, bütün bölümler, Türkçe karakterler, yer tutucu yok', etiket(islem.id), async ({ page }) => {
      await dilekceAc(page, `dilekce.html?tur=${islem.id}`);
      await expect(onizleme(page).locator('.bos-yer').first()).toBeVisible(); // boşken köşeli parantezli yer tutucular
      await formuDoldur(page, islem, ornek);
      await expect(onizleme(page)).toContainText(ornek.adSoyad);
      await expect(onizleme(page)).toContainText(ornek.tcNo);
      await expect(onizleme(page).locator('.bos-yer')).toHaveCount(0);

      const { sayfa, metin, duz } = await pdfOku(await indir(page, '#pdf-indir'));
      await expect(page.locator('#dilekce-ozet')).toBeHidden();
      expect(sayfa).toBe(1);
      for (const b of BOLUMLER) expect(metin, b).toContain(b);
      expect(metin).toContain(`${d.mahkeme} MAHKEMESİ`);
      expect(metin).toContain('Ayşe Nur Yılmazoğlu');
      expect(duz).toContain(ornek.adres);
      expect(metin).not.toMatch(/[{}]/);
      expect(metin).not.toMatch(/undefined|null|NaN|\[object/);
    });

    test('boş form PDF\'inde doldurulabilir alanlar var', async ({ page }) => {
      await dilekceAc(page, `dilekce.html?tur=${islem.id}`);
      const { alanSayisi, metin, sayfa } = await pdfOku(await indir(page, '#bos-form'));
      expect(alanSayisi).toBeGreaterThanOrEqual(d.alanlar.length - 2);
      expect(sayfa).toBeGreaterThanOrEqual(1);
      expect(metin).toContain('SONUÇ VE İSTEM');
      expect(metin).not.toMatch(/[{}]/);
    });
  });
}

test('telefon: ekranın altındaki yardım kutusuna ilk dokunuş kutuyu açar; alt çubuk ancak forma yazınca yapışır', { tag: '@temel' }, async ({ page, isMobile }) => {
  test.skip(!isMobile, 'dokunmatik ekran');
  // Önceden odaklanınca yapışan çubuk dokunulan yerin üstüne geliyor ve ilk dokunuş boşa gidiyordu
  await dilekceAc(page, 'dilekce.html?tur=mirasin-reddi&adliye=Of');
  await expect(page.locator('#adliye')).toHaveValue('Of'); // adresten otomatik doldurma çubuğu yapıştırmaz
  // Üçüncü alanın yardım kutusu, sayfa kaydırılarak ekranın en altına (çubuğun yapışacağı yere) getirilir
  const kutu = page.locator('details.alan-yardim').nth(2);
  const ekran = page.viewportSize();
  await page.evaluate(([kutu, y]) => window.scrollBy({ top: kutu.querySelector('summary').getBoundingClientRect().top - y, behavior: 'instant' }), [await kutu.elementHandle(), ekran.height - 45]);
  const k = await kutu.locator('summary').boundingBox();
  expect(k.y).toBeGreaterThan(ekran.height - 60);
  expect(k.y + k.height).toBeLessThanOrEqual(ekran.height);
  await page.touchscreen.tap(k.x + Math.min(40, k.width / 2), k.y + k.height / 2);
  await expect(kutu).toHaveAttribute('open');
  await expect(page.locator('#dilekce-eylem')).not.toHaveClass(/\bsticky\b/);
  await page.locator('#adSoyad').fill('Ayşe');
  await expect(page.locator('#dilekce-eylem')).toHaveClass(/\bsticky\b/);
});

test('önizleme HTML kaçışı yapar: yazılan etiket metin olarak görünür, çalışmaz', { tag: '@temel' }, async ({ page }) => {
  await dilekceAc(page, 'dilekce.html?tur=veraset');
  const zararli = 'Ali <img src=x onerror="window.__xss=1"> <b>Veli</b>';
  await page.locator('#adSoyad').fill(zararli);
  await expect(onizleme(page)).toContainText('Ali <img src=x onerror="window.__xss=1"> <b>Veli</b>');
  await expect(onizleme(page).locator('img, b')).toHaveCount(0);
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
});

test.describe('özel kurallar', () => {
  test('gaiplik: ölüm tehlikesinden bu yana bir yıl geçmemişse uyarı ve PDF engeli; eski tarihte engel kalkar', async ({ page }) => {
    const islem = islemBul('gaiplik');
    await dilekceAc(page, 'dilekce.html?tur=gaiplik');
    await formuDoldur(page, islem, { ...gercekciOrnekler.gaiplik, durum: 'ölüm tehlikesi içinde kayboldu', olayTarihi: '2026-06-01' });
    await page.locator('#olayTarihi').blur();
    await expect(page.locator('#olayTarihi-hata')).toContainText('en az bir yıl geçmiş olmalıdır');
    await page.locator('#pdf-indir').click();
    const ozet = page.locator('#dilekce-ozet');
    await expect(ozet).toContainText('Kanunda öngörülen süre dolmadığı için bu dilekçe henüz hazırlanamaz.');
    await expect(ozet.locator('[data-ozet="devam"]')).toHaveCount(0); // "Yine de indir" yok

    await yazVeCik(page, 'olayTarihi', '2025-06-01');
    await expect(page.locator('#olayTarihi-hata')).toBeHidden();
    const { sayfa, metin } = await pdfOku(await indir(page, '#pdf-indir'));
    expect(sayfa).toBe(1);
    expect(metin).toContain('ölüm tehlikesi');
  });

  test('vesayet: sebep değişince SONUÇ VE İSTEM değişir; "kendi isteğim" seçilince kişi alanları gizlenir', { tag: '@temel' }, async ({ page }) => {
    const islem = islemBul('vesayet');
    const [kucuk, akil, , , kendi] = islem.dilekce.alanlar.find((a) => a.id === 'sebep').secenekler;
    await dilekceAc(page, 'dilekce.html?tur=vesayet');
    await formuDoldur(page, islem, gercekciOrnekler.vesayet);
    await page.locator('#sebep').selectOption({ label: akil });
    await expect(onizleme(page)).toContainText('Fatma Yılmazoğlu isimli kişinin kısıtlanmasına ve kendisine vasi atanmasına');
    await page.locator('#sebep').selectOption({ label: kucuk });
    await expect(onizleme(page)).toContainText('Fatma Yılmazoğlu isimli küçüğün vesayet altına alınmasına');
    await expect(onizleme(page)).not.toContainText('kısıtlanmasına ve kendisine');

    await page.locator('#sebep').selectOption({ label: kendi });
    await expect(onizleme(page)).toContainText('Talep edenin kendi isteğiyle kısıtlanmasına ve kendisine vasi atanmasına');
    for (const id of ['yakinlik', 'kisiAdSoyad', 'kisiTcNo', 'kisiAdres']) await expect(page.locator(`[data-alan="${id}"]`)).toBeHidden();
    await expect(onizleme(page)).not.toContainText('Fatma Yılmazoğlu');
    const { metin } = await pdfOku(await indir(page, '#pdf-indir'));
    expect(metin).not.toContain('Fatma Yılmazoğlu');

    await page.locator('#sebep').selectOption({ label: akil });
    await expect(page.locator('[data-alan="kisiAdSoyad"]')).toBeVisible();
  });

  test('kıymetli evrak: adliye yardımcısı yok, ?adliye= yok sayılır', async ({ page }) => {
    await dilekceAc(page, 'dilekce.html?tur=kiymetli-evrak&adliye=Of');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('#ab-bul')).toHaveCount(0);
    await expect(page.locator('#adliye')).toHaveValue('');
    // Aynı parametre başka işlemde alanı doldurur (yani yukarıdaki boşluk zamanlamadan değil)
    await dilekceAc(page, 'dilekce.html?tur=veraset&adliye=Of');
    await expect(page.locator('#adliye')).toHaveValue('Of');
    await expect(page.locator('#ab-sonuc')).toHaveText('Of Adliyesi, Başvuru ve Dilekçe sayfasında seçtiğiniz ilçeye göre yazıldı.');
  });

  test('ileri tarihli ölüm ve kaybolma tarihi uyarı verir', async ({ page }) => {
    await dilekceAc(page, 'dilekce.html?tur=veraset');
    await yazVeCik(page, 'olumTarihi', '2026-12-25');
    await expect(page.locator('#olumTarihi-hata')).toContainText('ileri bir tarih olamaz');
    await dilekceAc(page, 'dilekce.html?tur=kiymetli-evrak');
    await yazVeCik(page, 'kaybolmaTarihi', '2027-01-05');
    await expect(page.locator('#kaybolmaTarihi-hata')).toContainText('ileri bir tarih olamaz');
    // Vade ileri olabilir
    await yazVeCik(page, 'vadeTarihi', '2027-01-05');
    await expect(page.locator('#vadeTarihi-hata')).toBeHidden();
  });

  test('adres çubuğundan gelen zararlı veya listede olmayan değer alana yazılmaz', async ({ page }) => {
    const bekle = async () => {
      await page.waitForLoadState('networkidle');
      await page.waitForFunction(() => ['ab-sonuc', 'tb-sonuc'].every((id) => !document.getElementById(id) || document.getElementById(id).style.visibility === ''));
    };
    await dilekceAc(page, `dilekce.html?tur=veraset&adliye=${encodeURIComponent('<img src=x onerror="window.__xss=1">')}`);
    await bekle();
    await expect(page.locator('#adliye')).toHaveValue('');
    await expect(page.locator('img[src="x"]')).toHaveCount(0);
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();

    await dilekceAc(page, `dilekce.html?tur=tapu&tapu=${encodeURIComponent('Uydurma Tapu Müdürlüğü')}&adliye=Uydurma`);
    await bekle();
    await expect(page.locator('#tapuMudurlugu')).toHaveValue('');
    await expect(page.locator('#adliye')).toHaveValue('');
    // Listede olan ad yazılır
    await dilekceAc(page, `dilekce.html?tur=tapu&tapu=${encodeURIComponent('Nilüfer Tapu Müdürlüğü')}`);
    await expect(page.locator('#tapuMudurlugu')).toHaveValue('Nilüfer Tapu Müdürlüğü');
  });

  test('bilinmeyen ?tur= için açıklayıcı mesaj', async ({ page }) => {
    await page.goto('dilekce.html?tur=olmayan-islem');
    await expect(page.locator('#dilekce-baslik')).toHaveText('Dilekçe bulunamadı');
    await expect(page.getByText('Bu adreste bir dilekçe yok.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Başvuru ve Dilekçe sayfasından' })).toHaveAttribute('href', 'islemler.html');
    await expect(page.locator('#pdf-indir')).toHaveCount(0);
  });
});

test.describe('gizlilik', () => {
  for (const id of ['veraset', 'tapu']) {
    test(`${id}: form verisi hiçbir isteğe girmez, tarayıcıda saklanmaz; yenileyince form boş`, { tag: '@temel' }, async ({ page }) => {
      const islem = islemBul(id);
      const isaretler = ['Gizlitestoğlu', 'Gizlisokak', TC[2], TC[3]];
      const degerler = { ...gercekciOrnekler[id], adSoyad: 'Zeynep Gizlitestoğlu', adres: 'Gizlisokak No: 1 Kadıköy / İstanbul', tcNo: TC[2] };
      if ('muteveffaTcNo' in degerler) degerler.muteveffaTcNo = TC[3];
      const istekler = [];
      page.on('request', (r) => istekler.push([r.url(), r.postData() ?? '', JSON.stringify(r.headers())].join(' ')));

      await dilekceAc(page, `dilekce.html?tur=${id}`);
      await formuDoldur(page, islem, degerler);
      await expect(onizleme(page)).toContainText('Zeynep Gizlitestoğlu');
      const { metin } = await pdfOku(await indir(page, '#pdf-indir'));
      expect(metin).toContain('Zeynep Gizlitestoğlu'); // veri PDF'e girdi, ama yalnızca tarayıcıda
      await page.waitForLoadState('networkidle');

      expect(istekler.length).toBeGreaterThan(5);
      for (const istek of istekler) for (const x of isaretler) for (const v of [x, encodeURIComponent(x)]) expect(istek, istek.slice(0, 120)).not.toContain(v);
      const depo = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]));
      expect(depo).toBe('[{},{},""]');

      await page.reload();
      await expect(page.locator('#dilekce-kok')).not.toHaveClass(/dk-hazirlaniyor/);
      for (const a of islem.dilekce.alanlar) await expect(page.locator(`#${a.id}`)).toHaveValue('');
      await expect(onizleme(page)).not.toContainText('Gizlitestoğlu');
    });
  }
});

test('yazdır: dilekçenin PDF\'i yeni sekmede açılır', { tag: '@csp' }, async ({ page, browserName }) => {
  // Tarayıcının yazdırma penceresi otomasyonla açılıp denetlenemez; denenen, "Yazdır" düğmesinin dilekçenin PDF'ini yeni
  // sekmede açması. Ekransız (headless) Chromium'da PDF görüntüleyicisi olmadığı için yeni sekme PDF'i dosya olarak
  // alır; test o dosyayı okur. Ekranlı tarayıcıda aynı sekmede PDF görüntüleyicisi açılır.
  test.skip(browserName !== 'chromium', 'Yeni sekmedeki PDF yalnızca Chromium\'da denetlenir');
  const islem = islemBul('ergin');
  await dilekceAc(page, 'dilekce.html?tur=ergin');
  await formuDoldur(page, islem, gercekciOrnekler.ergin);
  // İndirme dinleyicisi tıklamadan ÖNCE kurulur: yeni sekme açılır açılmaz (aynı olay döngüsünde) o sekmenin indirmesi
  // dinlenir. Sekme açıldıktan sonra dinlemeye başlamak, yük altında indirmenin kaçırılmasına yol açıyordu.
  const indirme = new Promise((coz, reddet) => {
    page.once('popup', (sekme) => sekme.waitForEvent('download').then(coz, reddet));
  });
  await page.locator('#yazdir').click();
  const dosya = await indirme;
  const { sayfa, metin } = await pdfOku(readFileSync(await dosya.path()));
  expect(sayfa).toBe(1);
  expect(metin).toContain(gercekciOrnekler.ergin.adSoyad);
  await expect(page.locator('#yazdir')).toBeEnabled();
  await expect(page.locator('#dilekce-ozet')).toBeHidden();
});
