// Ziyaretçi istatistiği: sitenin ayarı (yalnızca SITE.adres'in alan adında açık), kapalıyken hiçbir istek gitmediği,
// açıkken gönderilen veride form değeri, il/ilçe veya adliye/tapu parametresi bulunmadığı (src/lib/istatistik.js).
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { SITE, istatistik as siteAyari } from '../src/data/site.js';
import { alanAdlari, gelisKaynagi, olay, olayAdi, sayfaGoruntulendi, sayimAcik, takipIstenmiyor, temizYol } from '../src/lib/istatistik.js';
import { istatistikNotu } from '../src/render/kabuk.js';
import veri from '../src/data/islemler.json';

const ACIK = { saglayici: 'goatcounter', kimlik: 'cekismesiz', alanAdlari: ['cekismesiz.example'] };
const KAPALI = { ...siteAyari, alanAdlari: [] }; // sitenin kodu, boş liste

// Kullanıcının dilekçeye yazdığı ve adres çubuğunda taşınan değerler: hiçbiri gönderilmemeli
const KISISEL = ['Ayşe', 'Yılmaz', '10000000146', 'İstanbul', 'Anadolu', 'Nilüfer', 'Kadıköy', '1990-05-01', 'Bursa'];
const ADRES = 'https://cekismesiz.example/dilekce.html?tur=tapu&adliye=%C4%B0stanbul+Anadolu&tapu=Nil%C3%BCfer+Tapu+M%C3%BCd%C3%BCrl%C3%BC%C4%9F%C3%BC&ad=Ay%C5%9Fe+Y%C4%B1lmaz&tc=10000000146#Kad%C4%B1k%C3%B6y';

function ortam({ href = ADRES, navigator = {}, window = {}, referrer = '' } = {}) {
  const fetch = vi.fn(() => Promise.resolve());
  return { fetch, navigator, window, location: new URL(href), document: { referrer } };
}
const gonderilen = (o) => o.fetch.mock.calls.map(([adres, secenek]) => ({ adres: decodeURIComponent(adres), secenek }));

describe('sitenin ayarı', () => {
  const ALAN = new URL(SITE.adres).hostname;
  const proje = ALAN.split('.')[0];
  const hesap = SITE.github.split('/')[0];

  it('açık: GoatCounter kodu yazılı; alan adı listesi yalnızca SITE.adres\'in alan adı', () => {
    expect(siteAyari).toMatchObject({ saglayici: 'goatcounter', kimlik: 'cekismesiz-yargi' });
    expect(siteAyari.alanAdlari).toEqual([ALAN]);
    // Listedeki her ad geçerli sayılmalı (yazım hatası olan ad sessizce sayım dışı kalırdı); tünel ve önizleme adresi girmemeli
    expect(alanAdlari(siteAyari)).toEqual(siteAyari.alanAdlari);
    for (const a of siteAyari.alanAdlari) expect(a).not.toMatch(/trycloudflare|ngrok|-git-|localhost/);
  });

  it('sitenin adresinde sayılır', () => {
    const o = ortam({ href: `${SITE.adres}/dilekce.html?tur=veraset&adliye=Kad%C4%B1k%C3%B6y` });
    expect(sayfaGoruntulendi(siteAyari, o)).toBe(true);
    expect(gonderilen(o).map((g) => g.adres)).toEqual(['https://cekismesiz-yargi.goatcounter.com/count?p=/dilekce.html?tur=veraset']);
  });

  it.each([
    ['Vercel önizlemesi (dal)', `https://${proje}-git-main-${hesap}.vercel.app/`],
    ['Vercel önizlemesi (dağıtım kimliği)', `https://${proje}-k3j9x2a1b-${hesap}.vercel.app/`],
    ['Vercel önizlemesi (hesap adıyla)', `https://${proje}-${hesap}.vercel.app/`],
    ['www\'li hâli', `https://www.${ALAN}/`],
    ['Cloudflare tüneli', 'https://brave-sky-1.trycloudflare.com/'],
    ['yerel önizleme', 'http://127.0.0.1:4173/'],
  ])('birebir eşleşmeyen adreste sayılmaz: %s', (_, href) => {
    const o = ortam({ href });
    expect(sayimAcik(siteAyari, o)).toBe(false);
    expect(sayfaGoruntulendi(siteAyari, o)).toBe(false);
    expect(olay('pdf-indir', 'veraset', siteAyari, o)).toBe(false);
    expect(o.fetch).not.toHaveBeenCalled();
  });

  it('Hakkımızda\'daki istatistik açıklaması build\'e girer', () => {
    expect(istatistikNotu(siteAyari)).toContain('Ziyaretçi istatistiği:');
  });
});

describe('istatistik kapalıyken', () => {
  it('boş listede hiçbir istek gitmez (sayfa görüntüleme ve bütün olaylar, hangi adreste olursa olsun)', () => {
    for (const href of [ADRES, 'https://cekismesiz-yargi.example/', `${SITE.adres}/`, 'http://localhost:4173/']) {
      const o = ortam({ href });
      expect(sayimAcik(KAPALI, o)).toBe(false);
      expect(sayfaGoruntulendi(KAPALI, o)).toBe(false);
      for (const i of veri.islemler) {
        for (const ad of ['islem-ac', 'pdf-indir', 'bos-form-indir', 'sihirbaz-sonuc']) expect(olay(ad, i.id, KAPALI, o)).toBe(false);
      }
      expect(o.fetch).not.toHaveBeenCalled();
    }
  });

  it('kodda dış betik yükleme yok (script etiketi veya count.js eklenmez)', () => {
    const kod = readFileSync('src/lib/istatistik.js', 'utf8');
    expect(kod).not.toMatch(/createElement\(\s*['"]script/);
    expect(kod).not.toMatch(/count\.js['"]/);
    expect(kod).not.toMatch(/localStorage|sessionStorage|document\.cookie/);
  });

  it('GoatCounter betiği (gc.zgo.at/count.js) hiçbir sayfada ve kodda yok', () => {
    for (const f of readdirSync('.').filter((x) => x.endsWith('.html'))) expect(readFileSync(f, 'utf8'), f).not.toMatch(/gc\.zgo\.at|goatcounter/i);
    for (const f of ['src/lib/istatistik.js', 'src/data/site.js', 'src/render/kabuk.js', 'src/components/layout.js']) expect(readFileSync(f, 'utf8'), f).not.toContain('gc.zgo.at');
  });

  it('Hakkımızda sayfasında istatistik açıklaması yalnızca kod VE en az bir alan adı varsa görünür', () => {
    expect(istatistikNotu(KAPALI)).toBe('');
    expect(istatistikNotu({ ...ACIK, alanAdlari: undefined })).toBe('');
    expect(istatistikNotu({ ...ACIK, alanAdlari: ['https://cekismesiz.example/'] }), 'geçersiz ad').toBe('');
    expect(istatistikNotu({ ...ACIK, kimlik: null })).toBe('');
    expect(istatistikNotu({ ...ACIK, saglayici: null })).toBe('');
    expect(istatistikNotu(ACIK)).not.toBe('');
  });

  const L = ['cekismesiz.example'];
  it.each([
    [{ saglayici: null, kimlik: null }],
    [{ saglayici: null, kimlik: null, alanAdlari: L }],
    [{ saglayici: 'goatcounter', kimlik: '', alanAdlari: L }],
    [{ saglayici: 'goatcounter', kimlik: 'kotu.example/x', alanAdlari: L }],
    [{ saglayici: 'goatcounter', kimlik: 'a?b', alanAdlari: L }],
    [{ saglayici: 'bilinmeyen', kimlik: 'cekismesiz', alanAdlari: L }],
    [{ saglayici: '__proto__', kimlik: 'cekismesiz', alanAdlari: L }],
    [{ saglayici: 'goatcounter', kimlik: 'cekismesiz' }],
    [{ saglayici: 'goatcounter', kimlik: 'cekismesiz', alanAdlari: null }],
    [{ saglayici: 'goatcounter', kimlik: 'cekismesiz', alanAdlari: 'cekismesiz.example' }],
    [{ saglayici: 'goatcounter', kimlik: 'cekismesiz', alanAdlari: ['*'] }],
    [{ saglayici: 'goatcounter', kimlik: 'cekismesiz', alanAdlari: ['*.example', 'https://cekismesiz.example', 'cekismesiz.example/', 'CEKISMESIZ.example', '', null, 5] }],
    [null],
  ])('geçersiz ayar (%j) sayımı açmaz', (ayar) => {
    const o = ortam();
    expect(sayfaGoruntulendi(ayar, o)).toBe(false);
    expect(olay('pdf-indir', 'veraset', ayar, o)).toBe(false);
    expect(o.fetch).not.toHaveBeenCalled();
  });
});

describe('alan adı listesi', () => {
  const LISTE = { ...ACIK, alanAdlari: ['cekismesiz.example', 'www.cekismesiz.example'] };

  it.each([
    ['Cloudflare tüneli', 'https://brave-sky-1.trycloudflare.com/index.html'],
    ['Vercel önizlemesi', 'https://cekismesiz-git-main-hesap.vercel.app/'],
    ['başka bir site', `${SITE.adres}/`],
    ['yerel geliştirme', 'http://localhost:5173/index.html'],
    ['yerel ağ adresi', 'http://192.168.1.20:4173/index.html'],
    ['başka alt alan adı', 'https://deneme.cekismesiz.example/'],
    ['sonuna eklenmiş ad', 'https://cekismesiz.example.kotu.example/'],
    ['başına eklenmiş ad', 'https://xcekismesiz.example/'],
    ['sondaki nokta', 'https://cekismesiz.example./'],
    ['üst alan adı', 'https://example/'],
  ])('listede yoksa istek yok: %s', (_, href) => {
    const o = ortam({ href });
    expect(sayimAcik(LISTE, o)).toBe(false);
    expect(sayfaGoruntulendi(LISTE, o)).toBe(false);
    expect(olay('pdf-indir', 'veraset', LISTE, o)).toBe(false);
    expect(o.fetch).not.toHaveBeenCalled();
  });

  it.each([['https://cekismesiz.example'], ['https://www.cekismesiz.example']])('listede birebir varsa (%s) yalnızca izin verilen veri gider', (kok) => {
    const o = ortam({ href: ADRES.replace('https://cekismesiz.example', kok) });
    expect(sayfaGoruntulendi(LISTE, o)).toBe(true);
    expect(olay('pdf-indir', 'tapu', LISTE, o)).toBe(true);
    const adresler = gonderilen(o).map((g) => g.adres);
    expect(adresler).toEqual(['https://cekismesiz.goatcounter.com/count?p=/dilekce.html?tur=tapu', 'https://cekismesiz.goatcounter.com/count?p=pdf-indir:tapu&e=1']);
    for (const deger of KISISEL) for (const a of adresler) expect(a).not.toContain(deger);
    for (const g of gonderilen(o)) expect(g.secenek).toMatchObject({ method: 'GET', credentials: 'omit', referrerPolicy: 'strict-origin' });
  });

  it('yerel ve otomasyon kuralları liste doluyken de geçerli', () => {
    const yerel = { ...ACIK, alanAdlari: ['localhost', '127.0.0.1', 'site.test', 'cekismesiz.example'] };
    expect(alanAdlari(yerel)).toEqual(['cekismesiz.example']);
    for (const href of ['http://localhost:5173/', 'http://127.0.0.1:4173/', 'http://site.test/']) {
      const o = ortam({ href });
      expect(sayfaGoruntulendi(yerel, o)).toBe(false);
      expect(o.fetch).not.toHaveBeenCalled();
    }
    for (const ek of [{ navigator: { webdriver: true } }, { navigator: { doNotTrack: '1' } }, { navigator: { globalPrivacyControl: true } }]) {
      const o = ortam(ek);
      expect(sayfaGoruntulendi(yerel, o)).toBe(false);
      expect(o.fetch).not.toHaveBeenCalled();
    }
  });
});

describe('istatistik açıkken', () => {
  it('404 sayfası: bulunamayan adres gitmez, yalnızca sabit "/404.html" sayılır', () => {
    const o = ortam({ href: 'https://cekismesiz.example/Ay%C5%9Fe-Y%C4%B1lmaz/10000000146?tur=tapu' });
    expect(sayfaGoruntulendi(ACIK, o, { yol: '/404.html' })).toBe(true);
    const [{ adres }] = gonderilen(o);
    expect([...new URL(adres).searchParams]).toEqual([['p', '/404.html']]);
    for (const deger of ['Ayşe', 'Yılmaz', '10000000146', 'tapu']) expect(adres).not.toContain(deger);
    expect(readFileSync('src/pages/bulunamadi.js', 'utf8')).toContain("sayfaHazirla({ sayimYolu: '/404.html' })");
  });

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
    expect(not).toMatch(/Sayılanlar:<\/strong>[^<]*hangi siteden gelindiği \(yalnızca sitenin adı\)/);
    expect(not).toMatch(/Sayılmayanlar/);
    expect(not).toMatch(/çerez/i);
    expect(not).toMatch(/Do Not Track/);
  });
});

describe('geliş kaynağı: yalnızca başka bir sitenin kökü', () => {
  const LISTE = { ...ACIK, alanAdlari: ['cekismesiz.example', 'www.cekismesiz.example'] };
  const parametreler = (o) => gonderilen(o).map((g) => [...new URL(g.adres).searchParams]);

  it.each([
    ['https://www.linkedin.com/feed/update/urn:li:activity:71/?ad=Ay%C5%9Fe+Y%C4%B1lmaz&tc=10000000146#Kad%C4%B1k%C3%B6y', 'https://www.linkedin.com'],
    ['https://www.google.com/search?q=Ay%C5%9Fe+Y%C4%B1lmaz+veraset', 'https://www.google.com'],
    ['http://forum.ornek.com.tr/konu/10000000146', 'http://forum.ornek.com.tr'],
    ['https://t.co/', 'https://t.co'],
    ['https://WWW.Ornek.COM/Yol', 'https://www.ornek.com'],
    ['https://ayse:parola@ornek.com:8443/gizli?x=1', 'https://ornek.com'],
    ['https://cekismesiz.example.baska.com/sayfa', 'https://cekismesiz.example.baska.com'],
  ])('tam adres verilse de yalnızca kök gider: %s', (referrer, kok) => {
    const o = ortam({ referrer });
    expect(sayfaGoruntulendi(LISTE, o)).toBe(true);
    expect(parametreler(o)).toEqual([[['p', '/dilekce.html?tur=tapu'], ['r', kok]]]);
    const [{ adres, secenek }] = gonderilen(o);
    for (const deger of [...KISISEL, 'parola', 'ayse', 'feed', 'search', 'gizli', 'konu']) expect(adres).not.toContain(deger);
    // Mevcut gizlilik kuralları aynen
    expect(secenek).toMatchObject({ method: 'GET', mode: 'no-cors', credentials: 'omit', referrerPolicy: 'strict-origin' });
  });

  it.each([
    ['boş', ''],
    ['tanımsız', undefined],
    ['metin değil', { toString: () => 'https://www.linkedin.com' }],
    ['kendi sitemiz', 'https://cekismesiz.example/islemler.html?islem=veraset'],
    ['kendi sitemizin www\'li hâli', 'https://www.cekismesiz.example/'],
    ['kendi sitemiz, http ve port', 'http://cekismesiz.example:8080/'],
    ['kendi sitemiz, büyük harf', 'https://CEKISMESIZ.example/'],
    ['Android uygulaması', 'android-app://com.linkedin.android/'],
    ['iOS uygulaması', 'ios-app://123/'],
    ['about', 'about:blank'],
    ['javascript', 'javascript:alert(1)'],
    ['data', 'data:text/html,x'],
    ['dosya', 'file:///C:/Users/Ayse/dilekce.html'],
    ['ftp', 'ftp://ornek.com/'],
    ['blob', 'blob:https://www.linkedin.com/1-2-3'],
    ['adres değil', 'linkedin'],
    ['şemasız', '//www.linkedin.com/feed'],
    ['bozuk', 'https://'],
    ['boşluk', '   '],
    ['IP adresi', 'http://192.168.1.20/'],
    ['IPv6', 'http://[2001:db8::1]/'],
    ['yerel ad', 'http://localhost:3000/'],
    ['noktasız iç ağ adı', 'http://intranet/Ayse'],
    ['sondaki nokta', 'https://www.linkedin.com./'],
    ['alt çizgili ad', 'https://ayse_yilmaz.ornek.com/'],
    ['çok uzun', `https://${'a'.repeat(60)}.${'b'.repeat(60)}.com/`],
    ['aşırı uzun', `https://${'a.'.repeat(5000)}com/`],
  ])('gönderilmez: %s', (_, referrer) => {
    const o = ortam();
    o.document.referrer = referrer;
    expect(gelisKaynagi(LISTE, o)).toBeNull();
    expect(sayfaGoruntulendi(LISTE, o)).toBe(true);
    expect(parametreler(o)).toEqual([[['p', '/dilekce.html?tur=tapu']]]);
  });

  it('en çok 100 karakter: sınırdaki ad gider, bir fazlası gitmez', () => {
    const kok = (n) => `https://${'a'.repeat(60)}.${'b'.repeat(n - 8 - 60 - 1 - 4)}.com`;
    for (const [n, beklenen] of [[100, kok(100)], [101, null]]) {
      expect(kok(n)).toHaveLength(n);
      expect(gelisKaynagi(LISTE, ortam({ referrer: `${kok(n)}/yol` }))).toBe(beklenen);
    }
  });

  it('olaylarda geliş kaynağı yok', () => {
    const o = ortam({ referrer: 'https://www.linkedin.com/feed/' });
    for (const ad of ['islem-ac', 'pdf-indir', 'bos-form-indir', 'sihirbaz-sonuc', 'sihirbaz-bilgi']) expect(olay(ad, 'veraset', LISTE, o)).toBe(true);
    for (const p of parametreler(o)) expect(p.map(([k]) => k)).toEqual(['p', 'e']);
    for (const g of gonderilen(o)) expect(g.adres).not.toContain('linkedin');
  });

  it.each([
    ['boş liste', KAPALI, {}],
    ['listede olmayan adres', LISTE, { href: 'https://brave-sky-1.trycloudflare.com/' }],
    ['Do Not Track', LISTE, { navigator: { doNotTrack: '1' } }],
    ['Global Privacy Control', LISTE, { navigator: { globalPrivacyControl: true } }],
    ['otomasyon tarayıcısı', LISTE, { navigator: { webdriver: true } }],
  ])('%s: geliş kaynağı olsa da hiçbir istek gitmez', (_, ayar, ek) => {
    const o = ortam({ referrer: 'https://www.linkedin.com/feed/', ...ek });
    expect(sayfaGoruntulendi(ayar, o)).toBe(false);
    expect(o.fetch).not.toHaveBeenCalled();
  });

  it('document olmayan ortamda da sayım çalışır', () => {
    const { document, ...o } = ortam();
    expect(document.referrer).toBe('');
    expect(sayfaGoruntulendi(LISTE, o)).toBe(true);
    expect(parametreler(o)).toEqual([[['p', '/dilekce.html?tur=tapu']]]);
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
