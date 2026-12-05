// Yayın durumu (src/data/site.js → SITE.yayinDurumu): 'beta' iken noindex (meta + X-Robots-Tag), "Beta" rozeti ve beta
// cümlesi; 'acik' iken hiçbiri. İki durum da burada denenir; sitenin bugünkü durumu tarayıcı testlerinde.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SITE, YAYIN_DURUMLARI } from '../src/data/site.js';
import { BETA_CUMLESI, betaMi, betaNotu, betaRozeti, robotsMeta } from '../src/render/yayin.js';
import { altBilgi, ustMenu } from '../src/render/kabuk.js';
import { vercelAyari } from '../scripts/lib/vercel-ayari.mjs';

const SAYFALAR = ['index', 'yardim', 'prosedurler', 'islemler', 'hakkimizda', 'dilekce'];
const BETA = { ...SITE, yayinDurumu: 'beta' };
const ACIK = { ...SITE, yayinDurumu: 'acik' };
const NOINDEX = '<meta name="robots" content="noindex, nofollow">';
const html = (s) => readFileSync(`${s}.html`, 'utf8').replace(/\r\n/g, '\n');
const HASHLER = { betik: [], stil: [] };
const robotsBasligi = (ayar) => ayar.headers.flatMap((h) => h.headers).filter((b) => b.key === 'X-Robots-Tag');

describe('yayın durumu ayarı', () => {
  it('tek ayar, iki değer; bugünkü değer geçerli', () => {
    expect(YAYIN_DURUMLARI).toEqual(['beta', 'acik']);
    expect(YAYIN_DURUMLARI).toContain(SITE.yayinDurumu);
  });
  it('tanımsız değer siteyi yanlışlıkla açmaz: build hata verir', () => {
    for (const d of ['', 'Beta', 'yayinda', undefined]) expect(() => betaMi({ ...SITE, yayinDurumu: d }), String(d)).toThrow(/Geçersiz yayın durumu/);
  });
});

describe("'beta'", () => {
  it('her sayfada noindex, nofollow; vercel.json\'da X-Robots-Tag', () => {
    for (const s of [...SAYFALAR, '404']) expect(robotsMeta(s, BETA), s).toBe(NOINDEX);
    expect(robotsBasligi(vercelAyari({ site: BETA, hashler: HASHLER }))).toEqual([{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]);
  });
  it('rozet ve beta cümlesi', () => {
    expect(betaRozeti(BETA)).toBe('<span class="beta-rozet">Beta</span>');
    expect(betaNotu('serit', BETA)).toContain(BETA_CUMLESI);
    expect(betaNotu('hakkimizda', BETA)).toBe(`<p data-beta-notu class="beta-notu">${BETA_CUMLESI}</p>`);
    expect(BETA_CUMLESI).toBe('Site deneme (beta) aşamasındadır. İçerik resmî kaynaklarla doğrulandı; bir hukukçu tarafından henüz gözden geçirilmedi.');
  });
});

describe("'acik'", () => {
  it('sayfalarda robots etiketi yok, 404 yine noindex; vercel.json\'da X-Robots-Tag yok', () => {
    for (const s of SAYFALAR) expect(robotsMeta(s, ACIK), s).toBe('');
    expect(robotsMeta('404', ACIK)).toBe(NOINDEX);
    expect(robotsBasligi(vercelAyari({ site: ACIK, hashler: HASHLER }))).toEqual([]);
  });
  it('rozet ve beta cümlesi kalkar', () => {
    expect(betaRozeti(ACIK)).toBe('');
    expect(betaNotu('serit', ACIK)).toBe('');
    expect(betaNotu('hakkimizda', ACIK)).toBe('');
  });
});

describe('sayfalara bağlantı', () => {
  it.each([...SAYFALAR, '404'].map((s) => [s]))('%s: <head> içinde kendi robots işareti bir kez', (s) => {
    const h = html(s);
    expect(h.match(/<!--@robots:\w+-->/g)).toEqual([`<!--@robots:${s}-->`]);
    expect(h.indexOf(`<!--@robots:${s}-->`)).toBeLessThan(h.indexOf('</head>'));
  });
  it('rozet menüde, logo bağlantısının içinde', () => {
    expect(ustMenu('index')).toMatch(new RegExp(`<a href="index.html" class="flex items-center[^"]*">[\\s\\S]*?Çekişmesiz Yargı</span>${betaRozeti().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*</a>`));
  });
  it('beta cümlesi işlem penceresinin yasal şeridinde ve Hakkımızda\'nın "Biz Kimiz?" bölümünde', () => {
    expect(html('islemler').match(/<p id="yasal-serit"[\s\S]*?<\/p>/)[0]).toContain('<!--@betaNotu:serit-->');
    expect(html('hakkimizda')).toMatch(/Biz Kimiz\?<\/h2>\s*<!--@betaNotu:hakkimizda-->/);
  });
  it('vercel.json\'daki X-Robots-Tag bugünkü yayın durumuyla aynı (dosyanın tamamı: tests/vercel.test.js)', () => {
    const dosya = JSON.parse(readFileSync('vercel.json', 'utf8'));
    expect(robotsBasligi(dosya)).toEqual(betaMi() ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] : []);
  });
});

describe('404 sayfası', () => {
  const bag = (h) => [...h.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^(https?:|mailto:|#)/.test(u));
  it('herhangi bir derinlikteki adreste çalışır: menü, footer ve sayfadaki bağlantılar köke göre', () => {
    const yollar = [...bag(ustMenu('404')), ...bag(altBilgi({ sayfa: '404' })), ...bag(html('404'))];
    expect(yollar.length).toBeGreaterThan(15);
    for (const u of yollar) expect(u, u).toMatch(/^\//);
    expect(html('404')).toContain('<!--@footer:404-->');
    expect(html('404')).toMatch(/<script type="module" src="\/src\/pages\/bulunamadi\.js"><\/script>/);
  });
  it('diğer sayfaların bağlantıları değişmedi (göreli)', () => {
    expect(ustMenu('index')).toContain('<a href="yardim.html"');
    expect(altBilgi({})).toContain('<a href="hakkimizda.html"');
  });
  it('Vite girişlerinde; menüde değil', () => {
    expect(readFileSync('vite.config.js', 'utf8')).toMatch(/const sayfalar = \[[^\]]*'404'\]/);
    expect(ustMenu('index')).not.toContain('404');
  });
});
