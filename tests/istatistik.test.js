// Ziyaretçi istatistiği: kapalıyken hiçbir istek gitmediğini, açıkken gönderilen veride form değeri,
// il/ilçe veya adliye/tapu parametresi bulunmadığını denetler (src/lib/istatistik.js).
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { istatistik as siteAyari } from '../src/data/site.js';
import { olay, olayAdi, sayfaGoruntulendi, sayimAcik, takipIstenmiyor, temizYol } from '../src/lib/istatistik.js';
import { istatistikNotu } from '../src/render/kabuk.js';
import veri from '../src/data/islemler.json';

const ACIK = { saglayici: 'goatcounter', kimlik: 'cekismesiz' };

// Kullanıcının dilekçeye yazdığı ve adres çubuğunda taşınan değerler: hiçbiri gönderilmemeli
const KISISEL = ['Ayşe', 'Yılmaz', '10000000146', 'İstanbul', 'Anadolu', 'Nilüfer', 'Kadıköy', '1990-05-01', 'Bursa'];
const ADRES = 'https://cekismesiz.example/dilekce.html?tur=tapu&adliye=%C4%B0stanbul+Anadolu&tapu=Nil%C3%BCfer+Tapu+M%C3%BCd%C3%BCrl%C3%BC%C4%9F%C3%BC&ad=Ay%C5%9Fe+Y%C4%B1lmaz&tc=10000000146#Kad%C4%B1k%C3%B6y';

function ortam({ href = ADRES, navigator = {}, window = {} } = {}) {
  const fetch = vi.fn(() => Promise.resolve());
  return { fetch, navigator, window, location: new URL(href) };
}
const gonderilen = (o) => o.fetch.mock.calls.map(([adres, secenek]) => ({ adres: decodeURIComponent(adres), secenek }));

describe('istatistik kapalıyken', () => {
  it('varsayılan ayar kapalı: sağlayıcı ve kimlik boş', () => {
    expect(siteAyari).toEqual({ saglayici: null, kimlik: null });
    expect(sayimAcik(siteAyari, ortam())).toBe(false);
  });

  it('hiçbir istek gitmez (sayfa görüntüleme ve bütün olaylar)', () => {
    const o = ortam();
    expect(sayfaGoruntulendi(siteAyari, o)).toBe(false);
    for (const i of veri.islemler) {
      olay('islem-ac', i.id, siteAyari, o);
      olay('pdf-indir', i.id, siteAyari, o);
      olay('bos-form-indir', i.id, siteAyari, o);
      olay('sihirbaz-sonuc', i.id, siteAyari, o);
    }
    expect(o.fetch).not.toHaveBeenCalled();
  });

  it('kodda dış betik yükleme yok (script etiketi veya count.js eklenmez)', () => {
    const kod = readFileSync('src/lib/istatistik.js', 'utf8');
    expect(kod).not.toMatch(/createElement\(\s*['"]script/);
    expect(kod).not.toMatch(/count\.js['"]/);
    expect(kod).not.toMatch(/localStorage|sessionStorage|document\.cookie/);
  });

  it('Hakkımızda sayfasında istatistik açıklaması görünmez', () => {
    expect(istatistikNotu(siteAyari)).toBe('');
  });

  it.each([
    [{ saglayici: 'goatcounter', kimlik: '' }],
    [{ saglayici: 'goatcounter', kimlik: 'kotu.example/x' }],
    [{ saglayici: 'goatcounter', kimlik: 'a?b' }],
    [{ saglayici: 'bilinmeyen', kimlik: 'cekismesiz' }],
    [{ saglayici: '__proto__', kimlik: 'cekismesiz' }],
    [null],
  ])('geçersiz ayar (%j) sayımı açmaz', (ayar) => {
    const o = ortam();
    expect(sayfaGoruntulendi(ayar, o)).toBe(false);
    expect(o.fetch).not.toHaveBeenCalled();
  });
});

describe('istatistik açıkken', () => {
  it('sayfa görüntülemede yalnızca yol ve ?tur= gider; adliye, tapu, kişisel değer ve # gitmez', () => {
    const o = ortam();
    expect(sayfaGoruntulendi(ACIK, o)).toBe(true);
    const [{ adres, secenek }] = gonderilen(o);
    const u = new URL(adres);
    expect(u.origin).toBe('https://cekismesiz.goatcounter.com');
    expect(u.pathname).toBe('/count');
    expect([...u.searchParams.keys()]).toEqual(['p']);
    expect(u.searchParams.get('p')).toBe('/dilekce.html?tur=tapu');
    for (const deger of KISISEL) expect(adres).not.toContain(deger);
    expect(adres).not.toMatch(/adliye|tapu=|#/);
    // Çerez yok; Referer'da tam adres (parametreler) gitmez
    expect(secenek.credentials).toBe('omit');
    expect(['no-referrer', 'strict-origin', 'origin']).toContain(secenek.referrerPolicy);
  });

  it('temizYol: yalnızca ?tur= ve ?islem= kalır; değerleri işlem kimliği biçiminde değilse atılır', () => {
    expect(temizYol('https://x.example/islemler.html?islem=veraset&il=34&ilce=Kad%C4%B1k%C3%B6y')).toBe('/islemler.html?islem=veraset');
    expect(temizYol('https://x.example/index.html')).toBe('/index.html');
    expect(temizYol('https://x.example/dilekce.html?tur=10000000146')).toBe('/dilekce.html');
    expect(temizYol('https://x.example/dilekce.html?tur=Ay%C5%9Fe%20Y%C4%B1lmaz')).toBe('/dilekce.html');
    expect(temizYol('https://x.example/dilekce.html?adliye=Of&tur=isim&tapu=Hayrat')).toBe('/dilekce.html?tur=isim');
  });

  it('olaylarda yalnızca olay adı ve işlem kimliği gider (e=1)', () => {
    const o = ortam();
    expect(olay('pdf-indir', 'veraset', ACIK, o)).toBe(true);
    expect(olay('bos-form-indir', 'tapu', ACIK, o)).toBe(true);
    expect(olay('islem-ac', 'mirasin-reddi', ACIK, o)).toBe(true);
    expect(olay('sihirbaz-sonuc', 'ergin', ACIK, o)).toBe(true);
    expect(olay('sihirbaz-bilgi', 'kapsam-disi', ACIK, o)).toBe(true);
    const adresler = gonderilen(o).map((g) => new URL(g.adres));
    expect(adresler.map((u) => u.searchParams.get('p'))).toEqual([
      'pdf-indir:veraset',
      'bos-form-indir:tapu',
      'islem-ac:mirasin-reddi',
      'sihirbaz-sonuc:ergin',
      'sihirbaz-bilgi:kapsam-disi',
    ]);
    for (const u of adresler) {
      expect([...u.searchParams.keys()]).toEqual(['p', 'e']);
      expect(u.searchParams.get('e')).toBe('1');
    }
  });

  it.each([['Ayşe Yılmaz'], ['10000000146'], ['1990-05-01'], ['İstanbul'], ['veraset?ad=x'], [''], [{}], [null]])(
    'işlem kimliği yerine verilen değer (%j) gönderilmez',
    (deger) => {
      const o = ortam();
      expect(olay('pdf-indir', deger, ACIK, o)).toBe(false);
      expect(o.fetch).not.toHaveBeenCalled();
    },
  );

  it('tanımsız olay adı gönderilmez', () => {
    expect(olayAdi('form-degeri', 'veraset')).toBeNull();
    expect(olayAdi('pdf-indir', 'veraset')).toBe('pdf-indir:veraset');
  });

  it('bütün işlem ve sihirbaz bilgi kimlikleri olay adı olarak kabul edilir', () => {
    for (const i of veri.islemler) expect(olayAdi('pdf-indir', i.id), i.id).not.toBeNull();
    for (const b of Object.keys(veri.sihirbaz.bilgiler)) expect(olayAdi('sihirbaz-bilgi', b), b).not.toBeNull();
  });

  it.each([
    ['Do Not Track (navigator)', { navigator: { doNotTrack: '1' } }],
    ['Do Not Track (window)', { window: { doNotTrack: '1' } }],
    ['Global Privacy Control', { navigator: { globalPrivacyControl: true } }],
    ['otomasyon tarayıcısı', { navigator: { webdriver: true } }],
    ['yerel geliştirme adresi', { href: 'http://localhost:5173/index.html' }],
  ])('%s açıksa sayım yapılmaz', (_, ayar) => {
    const o = ortam(ayar);
    expect(sayfaGoruntulendi(ACIK, o)).toBe(false);
    expect(olay('pdf-indir', 'veraset', ACIK, o)).toBe(false);
    expect(o.fetch).not.toHaveBeenCalled();
  });

  it('takipIstenmiyor: DNT "0" veya tanımsızsa sayım engellenmez', () => {
    expect(takipIstenmiyor({ navigator: { doNotTrack: '0' }, window: {} })).toBe(false);
    expect(takipIstenmiyor({ navigator: {}, window: {} })).toBe(false);
  });

  it('Hakkımızda: açıklama hangi servisin kullanıldığını, neyin sayılıp neyin sayılmadığını ve çerez olmadığını söyler', () => {
    const not = istatistikNotu(ACIK);
    expect(not).toMatch(/GoatCounter/);
    expect(not).toMatch(/Sayılanlar/);
    expect(not).toMatch(/Sayılmayanlar/);
    expect(not).toMatch(/çerez/i);
    expect(not).toMatch(/Do Not Track/);
  });
});

describe('sayfalardaki olay çağrıları', () => {
  // Sayfa kodunda olay() yalnızca işlem/bilgi kimliğiyle çağrılır; form değeri veya il/ilçe verilmez
  const kodlar = readdirSync('src/pages').map((f) => [f, readFileSync(`src/pages/${f}`, 'utf8')]);
  const cagrilar = kodlar.flatMap(([f, kod]) => [...kod.matchAll(/\bolay\(([^)]*)\)/g)].map((m) => [f, m[1].trim()]));

  it('beklenen olaylar sayfalara bağlı', () => {
    const adlar = cagrilar.map(([, a]) => a.split(',')[0].trim());
    for (const o of ["'islem-ac'", "'pdf-indir'", "'bos-form-indir'", "'sihirbaz-sonuc'", "'sihirbaz-bilgi'"]) expect(adlar).toContain(o);
  });

  it.each(cagrilar.map(([f, a]) => [f, a]))('%s: olay(%s) yalnızca sabit olay adı ve kimlik alır', (_, argumanlar) => {
    expect(argumanlar).toMatch(/^'[a-z-]+', (islem\.id|seciliIslem\.id|e\.id)$/);
  });
});
