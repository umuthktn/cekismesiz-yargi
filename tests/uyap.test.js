// "Adliyeye gitmeden de başvurabilirsiniz" kutusu (UYAP Vatandaş Portalı): tek veri parçası (islemler.json → uyap),
// mahkemeye başvurulan 11 işlemin başvuru bilgisinde; yalnızca doğrulanmış bilgi (HMK m. 445/2, 445/4, Adalet
// Bakanlığı kullanım kılavuzu).
import { describe, expect, it } from 'vitest';
import veri from '../src/data/islemler.json';
import { atiflariTopla } from '../scripts/lib/mevzuat-atif.mjs';
import { basvuruBloklari, uyapKutusu } from '../src/lib/bloklar.js';

const { uyap, mevzuat } = veri;
const ortak = { uyap, mevzuat };
const adliye = { ad: 'Of', il: 'Trabzon', site: 'trabzon', kendi: false, ilce: 'Hayrat', ilceIl: 'Trabzon' };
const kutuSayisi = (html) => (html.match(/class="uyap-kutusu /g) ?? []).length;

describe('içerik: yalnızca doğrulanmış bilgi', () => {
  it('metin: e-imzayla dava açma ve harç (445/2), e-Devlet ile yalnızca görüntüleme, süre gün sonunda biter (445/4), ön büroya teyit', () => {
    expect(uyap.baslik).toBe('Adliyeye gitmeden de başvurabilirsiniz');
    expect(uyap.html).toBe(
      "UYAP Vatandaş Portalı'nda güvenli elektronik imzayla (e-imza) giriş yaparak elektronik ortamda dava açılabilir ve harç ödenebilir (HMK m. 445/2). e-Devlet şifresiyle giriş yaptığınızda dosyalarınızı görebilirsiniz, ama dava açamaz ve evrak gönderemezsiniz. Elektronik ortamdaki işlemlerde süre gün sonunda biter (HMK m. 445/4). Başvurunuzun portalda hangi seçenekle yapılacağını adliyenin ön bürosundan teyit edin.",
    );
  });

  it('doğrulanmamış konular yazılmaz: portaldaki seçenek veya menü adı, mobil imza, dosya biçimi', () => {
    const hepsi = JSON.stringify(uyap).toLocaleLowerCase('tr-TR');
    for (const yasak of ['mobil imza', 'menü', 'menüsü', 'udf', 'değişik iş', 'yükle', 'tıklay', 'sekme', '→']) expect(hepsi, yasak).not.toContain(yasak);
  });

  it('bağlantı ve kaynaklar resmî adresler: portal, HMK m. 445 (mevzuat.gov.tr), Adalet Bakanlığı kılavuzu', () => {
    expect(uyap.baglanti).toEqual({ metin: 'UYAP Vatandaş Portalı', url: 'https://vatandas.uyap.gov.tr' });
    expect(uyap.kaynaklar).toEqual([
      { kanun: 'HMK', madde: 'm. 445' },
      { metin: 'Adalet Bakanlığı Bilgi İşlem Genel Müdürlüğü, UYAP Vatandaş Portal kullanım kılavuzu', url: 'https://vatandas.uyap.gov.tr/main/destek/uyap-kullanim-kilavuzu-ve-yasanan-problemler.pdf' },
    ]);
    const html = uyapKutusu(uyap, mevzuat);
    expect(html).toContain('href="https://vatandas.uyap.gov.tr" target="_blank" rel="noopener noreferrer"');
    expect(html).toContain(`href="${mevzuat.HMK.url.replaceAll('&', '&amp;')}"`);
    expect(html).toContain('>HMK m. 445<');
    expect(html).toContain('href="https://vatandas.uyap.gov.tr/main/destek/uyap-kullanim-kilavuzu-ve-yasanan-problemler.pdf"');
    // Kutudaki bütün bağlantılar resmî adreslere gider
    for (const a of html.match(/<a [^>]+>/g)) expect(a).toMatch(/href="https:\/\/(vatandas\.uyap\.gov\.tr|www\.mevzuat\.gov\.tr)[/"]/);
  });

  it('kaynak testi ve bekçi m. 445\'i izler (atıf toplayıcı kutunun metnini ve kaynaklarını okur)', () => {
    const atiflar = atiflariTopla(veri).filter((a) => a.kimlik === 'uyap');
    expect(atiflar.map((a) => `${a.kanun} ${a.madde} · ${a.bolum}`).sort()).toEqual(['HMK m. 445 · Başvuru yeri (kaynak)', 'HMK m. 445/2 · Başvuru yeri', 'HMK m. 445/4 · Başvuru yeri']);
    for (const a of atiflar) expect(a.maddeler).toEqual(['445']);
  });
});

describe('yer: mahkemeye başvurulan her işlem', () => {
  it.each(veri.islemler.map((i) => [i.id, i]))('%s: başvuru bilgisinde tam bir kutu', (_, i) => {
    expect(i.basvuru.filter((b) => b.tip === 'uyap')).toEqual([{ tip: 'uyap' }]);
    const html = basvuruBloklari(i.basvuru, 'Hayrat / Trabzon', i.basvuru.some((b) => b.tip === 'adliye') ? adliye : null, { ad: 'HSK', tarih: 'x' }, null, ortak);
    expect(kutuSayisi(html)).toBe(1);
  });

  it('veraset: kutu yalnızca mahkeme yolunda (2. Seçenek), noter yolunda değil', () => {
    const i = veri.islemler.find((x) => x.id === 'veraset');
    const html = basvuruBloklari(i.basvuru, 'Hayrat / Trabzon', adliye, null, null, ortak);
    const noter = html.indexOf('1. Seçenek – Noter');
    const mahkeme = html.indexOf('2. Seçenek – Sulh Hukuk Mahkemesi');
    const kutu = html.indexOf('class="uyap-kutusu');
    expect(noter).toBeGreaterThanOrEqual(0);
    expect(mahkeme).toBeGreaterThan(noter);
    expect(kutu).toBeGreaterThan(mahkeme);
  });

  it('tapu: kutu mahkeme adımından (2. Adım) sonra; tapu müdürlüğü adımının içinde değil', () => {
    const i = veri.islemler.find((x) => x.id === 'tapu');
    const tipler = i.basvuru.map((b) => b.tip);
    expect(tipler.indexOf('uyap')).toBe(tipler.indexOf('adliye') + 1);
    expect(i.basvuru[tipler.indexOf('adliye') - 1].html).toContain('2. Adım – Sulh Hukuk Mahkemesi');
  });

  it('kıymetli evrakta da var (asliye ticaret mahkemesi)', () => {
    const i = veri.islemler.find((x) => x.id === 'kiymetli-evrak');
    expect(i.dilekce.mahkeme).toBe('ASLİYE TİCARET');
    expect(kutuSayisi(basvuruBloklari(i.basvuru, 'Bornova / İzmir', null, null, null, ortak))).toBe(1);
  });

  it('mirasın reddinde süre uyarısına m. 445/4 ayrıca eklenmez (genel kutu yeterli)', () => {
    const i = veri.islemler.find((x) => x.id === 'mirasin-reddi');
    for (const b of i.basvuru.filter((x) => x.tip !== 'uyap')) expect(JSON.stringify(b)).not.toContain('445');
  });

  it('kutunun içeriği tek yerde: işlemlerde kopyası yok', () => {
    const kopya = JSON.stringify(veri.islemler);
    expect(kopya).not.toContain('UYAP Vatandaş Portalı');
    expect(kopya).not.toContain('445');
  });
});
