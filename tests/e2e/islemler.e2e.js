// e) İşlem penceresi: 11 işlem, sabit örnek ilçelerle adliye, harita, resmî site, dilekçe bağlantısı; tapu ve
//    kıymetli evrak özel durumları; Esc; yasal şerit · f) Hata bildir penceresi
import { expect, islemBul, test, veri } from './yardimci.js';

// Beklenen sonuçlar src/data/adliyeler.json (HSK) ve tapu-mudurlukleri.json'dan (TKGM) elle doğrulandı
const ORNEKLER = {
  veraset: { il: 'Trabzon', ilce: 'Hayrat', adliye: 'Of', adliyeIli: 'Trabzon', site: 'trabzon', kendi: false },
  'mirasin-reddi': { il: 'İstanbul', ilce: 'Kadıköy', adliye: 'İstanbul Anadolu', adliyeIli: 'İstanbul', site: 'istanbulanadolu', kendi: false },
  isim: { il: 'Afyonkarahisar', ilce: 'Sandıklı', adliye: 'Sandıklı', adliyeIli: 'Afyonkarahisar', site: null, kendi: true },
  tapu: { il: 'Bursa', ilce: 'Nilüfer', adliye: 'Bursa', adliyeIli: 'Bursa', site: 'bursa', kendi: false, tapu: 'Nilüfer Tapu Müdürlüğü' },
  ergin: { il: 'Ankara', ilce: 'Sincan', adliye: 'Ankara Batı', adliyeIli: 'Ankara', site: 'ankarabati', kendi: true },
  evlenme: { il: 'Adıyaman', ilce: 'Tut', adliye: 'Gölbaşı', adliyeIli: 'Adıyaman', site: 'adiyaman', kendi: false },
  bekleme: { il: 'Konya', ilce: 'Ereğli', adliye: 'Ereğli', adliyeIli: 'Konya', site: 'eregli', kendi: true },
  vesayet: { il: 'Zonguldak', ilce: 'Ereğli', adliye: 'Ereğli', adliyeIli: 'Zonguldak', site: 'karadenizeregli', kendi: true },
  'kiymetli-evrak': { il: 'İzmir', ilce: 'Bornova', adliye: null },
  gaiplik: { il: 'İstanbul', ilce: 'Şişli', adliye: 'İstanbul', adliyeIli: 'İstanbul', site: 'istanbul', kendi: false },
  vasiyetname: { il: 'Ankara', ilce: 'Etimesgut', adliye: 'Ankara Batı', adliyeIli: 'Ankara', site: 'ankarabati', kendi: false },
};
const TEMEL = new Set(['mirasin-reddi', 'tapu', 'kiymetli-evrak']);

async function pencereAc(page, id) {
  await page.goto('islemler.html');
  await page.locator(`[data-islem="${id}"]`).click();
  const pencere = page.locator('#islem-modal');
  await expect(pencere).toBeVisible();
  return pencere;
}
async function yerSec(page, il, ilce) {
  await page.locator('#il').selectOption({ label: il });
  await page.locator('#ilce').selectOption({ label: ilce });
  await expect(page.locator('#basvuru-bilgisi')).toBeVisible();
}

test('11 işlemin her biri için örnek var', () => expect(Object.keys(ORNEKLER).sort()).toEqual(veri.islemler.map((i) => i.id).sort()));

for (const [id, o] of Object.entries(ORNEKLER)) {
  test(`${id}: ${o.il} / ${o.ilce}${o.adliye ? ` → ${o.adliye} Adliyesi` : ' → adliye bulunmaz'}`, TEMEL.has(id) ? { tag: '@temel' } : {}, async ({ page, browserName }) => {
    const islem = islemBul(id);
    const pencere = await pencereAc(page, id);
    await expect(pencere.locator('#islem-baslik')).toHaveText(islem.kisaBaslik);
    await expect(pencere.locator('#yasal-serit')).toBeVisible();
    await expect(pencere.locator('#yasal-serit')).toContainText('hukuki tavsiye değildir');
    await expect(pencere.locator('#yer-secimi')).toHaveText(islem.yerSecimi);
    await expect(page.locator('#il')).toBeFocused();
    await yerSec(page, o.il, o.ilce);
    const detay = page.locator('#basvuru-detay');
    const dilekce = page.locator('#dilekce-link');

    if (o.adliye) {
      await expect(detay.getByText(`Bağlı olduğunuz adliye: ${o.adliye} Adliyesi (${o.adliyeIli})`)).toBeVisible();
      if (o.kendi) await expect(detay.getByText('yargı çevresindedir')).toHaveCount(0);
      else await expect(detay.getByText(`${o.ilce} ilçesi, ${o.adliye} Adliyesinin yargı çevresindedir.`)).toBeVisible();
      const harita = detay.getByRole('link', { name: /Haritada gör/ });
      const sorgu = o.adliye === o.adliyeIli ? `${o.adliye} Adliyesi` : `${o.adliye} Adliyesi ${o.adliyeIli}`;
      await expect(harita).toHaveAttribute('href', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sorgu)}`);
      const site = detay.getByRole('link', { name: /Resmî site/ });
      if (o.site) await expect(site).toHaveAttribute('href', `https://${o.site}.adalet.gov.tr`);
      else await expect(site).toHaveCount(0);
      expect(new URL(await dilekce.getAttribute('href'), 'http://x/').searchParams.get('adliye')).toBe(o.adliye);
    } else {
      // Kıymetli evrak: adliye kutusu yok; asliye ticaret uyarısı ve HSK bağlantısı var; dilekçeye adliye taşınmaz
      await expect(detay.getByText('Bağlı olduğunuz adliye')).toHaveCount(0);
      await expect(detay.getByText(/asliye ticaret mahkemesi olmayabilir/)).toBeVisible();
      await expect(detay.getByRole('link', { name: /HSK Adli Yargı Rehberi/ })).toHaveAttribute('href', 'https://www.hsk.gov.tr/adli-ve-idari-yargi-listesi');
      expect(await dilekce.getAttribute('href')).toBe(`dilekce.html?tur=${id}`);
    }

    if (o.tapu) {
      await expect(detay.getByText(`Başvuracağınız tapu müdürlüğü: ${o.tapu}`)).toBeVisible();
      expect(new URL(await dilekce.getAttribute('href'), 'http://x/').searchParams.get('tapu')).toBe(o.tapu);
    } else {
      await expect(detay.getByText('Başvuracağınız tapu müdürlüğü')).toHaveCount(0);
    }
    // Harç satırı olan işlemde: UYAP harç hesaplama notu, resmî bağlantıyla
    const harcSatirlari = islem.belgeler.filter((b) => b.harcNotu).length;
    await expect(detay.locator('.harc-notu')).toHaveCount(harcSatirlari);
    if (harcSatirlari) {
      await expect(detay.locator('.harc-notu').first()).toContainText('harç hesaplama hizmetiyle de hesaplayabilirsiniz');
      await expect(detay.locator('.harc-notu').first().getByRole('link', { name: /UYAP Vatandaş Portalı/ })).toHaveAttribute('href', 'https://vatandas.uyap.gov.tr');
    }
    // Online başvuru kutusu (UYAP): mahkeme yolunun bilgisinde, resmî portal bağlantısıyla
    const uyap = detay.locator('.uyap-kutusu');
    await expect(uyap).toHaveCount(1);
    await expect(uyap).toContainText('Adliyeye gitmeden de başvurabilirsiniz');
    await expect(uyap).toContainText('(HMK m. 445/2)');
    await expect(uyap.getByRole('link', { name: /UYAP Vatandaş Portalı/ })).toHaveAttribute('href', 'https://vatandas.uyap.gov.tr');
    if (id === 'veraset') {
      // Noter yolunda değil: kutu "2. Seçenek – Sulh Hukuk Mahkemesi" paragrafından sonra gelir
      const sira = await detay.evaluate((d) => {
        const mahkeme = [...d.querySelectorAll('p')].find((p) => p.textContent.includes('2. Seçenek'));
        return mahkeme.compareDocumentPosition(d.querySelector('.uyap-kutusu')) & Node.DOCUMENT_POSITION_FOLLOWING;
      });
      expect(sira).toBeTruthy();
    }
    expect(new URL(await dilekce.getAttribute('href'), 'http://x/').searchParams.get('tur')).toBe(id);
    await expect(page.locator('#prosedur-link')).toHaveAttribute('href', `prosedurler.html#${islem.bolumId}`);
    await expect(page.locator('#dikkat-link')).toHaveAttribute('href', `prosedurler.html#${islem.bolumId}-dikkat`);

    await page.keyboard.press('Escape');
    await expect(pencere).toBeHidden();
    // Odak pencereyi açan düğmeye döner. Safari'de tıklanan düğme odak almadığı için dönülecek yer yoktur.
    if (browserName !== 'webkit') await expect(page.locator(`[data-islem="${id}"]`)).toBeFocused();
  });
}

test('?islem= ile gelince pencere doğrudan açılır; ilçe seçimi temizlenince bilgi gizlenir', async ({ page }) => {
  await page.goto('islemler.html?islem=gaiplik');
  await expect(page.locator('#islem-baslik')).toHaveText(islemBul('gaiplik').kisaBaslik);
  await yerSec(page, 'Trabzon', 'Of');
  await page.locator('#ilce').selectOption('');
  await expect(page.locator('#basvuru-bilgisi')).toBeHidden();
  await expect(page.locator('#dilekce-link')).toHaveAttribute('href', 'dilekce.html?tur=gaiplik');
});

test.describe('hata bildir', () => {
  test('işlem penceresinden: e-posta ve GitHub bağlantıları bölümle dolu; Esc yalnızca hata penceresini kapatır', { tag: '@temel' }, async ({ page }) => {
    const islem = islemBul('vesayet');
    await pencereAc(page, 'vesayet');
    await page.locator('#islem-hata [data-hata-bildir]').click();
    const hata = page.locator('dialog#hata-bildir');
    await expect(hata).toBeVisible();
    await expect(hata.getByText(`Bölüm: ${islem.kisaBaslik}`)).toBeVisible();

    const eposta = new URL(await hata.locator('[data-eposta]').getAttribute('href'));
    expect(eposta.protocol).toBe('mailto:');
    expect(eposta.searchParams.get('subject')).toBe(`[Hata bildirimi] Başvuru ve Dilekçe – ${islem.kisaBaslik}`);
    expect(eposta.searchParams.get('body')).toContain(`Sayfa: ${new URL('islemler.html', page.url()).href}?islem=vesayet`);
    expect(eposta.searchParams.get('body')).toContain(`Bölüm: ${islem.kisaBaslik}`);

    const github = new URL(await hata.locator('[data-github]').getAttribute('href'));
    expect(github.origin + github.pathname).toBe('https://github.com/umuthktn/cekismesiz-yargi/issues/new');
    expect([...github.searchParams.values()].join(' ')).toContain(islem.kisaBaslik);

    await page.keyboard.press('Escape');
    await expect(hata).toBeHidden();
    await expect(page.locator('#islem-modal')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#islem-modal')).toBeHidden();
  });

  test('dilekçe sayfasından: adres çubuğundaki adliye ve tapu adı bağlantılara girmez; GitHub bağlantısı formu açar', { tag: '@temel' }, async ({ page }) => {
    await page.goto(`dilekce.html?tur=tapu&adliye=Of&tapu=${encodeURIComponent('Nilüfer Tapu Müdürlüğü')}`);
    await expect(page.locator('#tapuMudurlugu')).toHaveValue('Nilüfer Tapu Müdürlüğü');
    await page.locator('#adSoyad').fill('Zeynep Gizlitestoğlu');
    await page.locator('#dilekce-hata [data-hata-bildir]').click();
    const hata = page.locator('dialog#hata-bildir');
    await expect(hata).toBeVisible();
    const github = new URL(await hata.locator('[data-github]').getAttribute('href'));
    expect(github.searchParams.get('template')).toBe('icerik-hatasi.yml');
    expect(github.searchParams.get('sayfa')).toBe('Dilekçe');
    expect(github.searchParams.get('adres')).toBe(new URL('dilekce.html?tur=tapu', page.url()).href);
    const eposta = await hata.locator('[data-eposta]').getAttribute('href');
    for (const b of [decodeURIComponent(github.href), decodeURIComponent(eposta)]) {
      for (const x of ['adliye', 'Nilüfer', 'Gizlitestoğlu']) expect(b).not.toContain(x);
    }
  });

  test('Nasıl Yapılır? bölümünden: bölüm adı ve bölüm adresi', async ({ page }) => {
    const islem = islemBul('gaiplik');
    await page.goto('prosedurler.html');
    await page.locator(`section#${islem.bolumId} [data-hata-bildir]`).click();
    const hata = page.locator('dialog#hata-bildir');
    await expect(hata.getByText(`Bölüm: ${islem.baslik}`)).toBeVisible();
    const govde = new URL(await hata.locator('[data-eposta]').getAttribute('href')).searchParams.get('body');
    expect(govde).toContain(`prosedurler.html#${islem.bolumId}`);
    await hata.getByRole('button', { name: 'Kapat' }).click();
    await expect(hata).toBeHidden();
  });
});
