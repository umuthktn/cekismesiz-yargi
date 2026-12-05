// Arama motoru ve paylaşım dosyaları (src/render/arama-motoru.js): canonical, og:url, og:image, robots.txt, sitemap.xml.
// Hepsi SITE.adres'ten üretilir; adres kaynakta başka hiçbir yerde yazılı değildir. Build çıktısı tarayıcı testlerinde.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE } from '../src/data/site.js';
import { OG_GORSEL, SAYFA_YOLLARI, paylasimEtiketleri, pngBoyutu, robotsTxt, sayfaAdresi, siteAdresi, sitemapXml } from '../src/render/arama-motoru.js';

const SAYFALAR = ['index', 'yardim', 'prosedurler', 'islemler', 'hakkimizda', 'dilekce'];
const html = (s) => readFileSync(`${s}.html`, 'utf8').replace(/\r\n/g, '\n');
const bas = (s) => html(s).split('</head>')[0];
const gorselDosyasi = `public${OG_GORSEL.yol}`;
const boyut = pngBoyutu(readFileSync(gorselDosyasi));
const icerik = (etiketler, ozellik) => etiketler.match(new RegExp(`<meta property="${ozellik}" content="([^"]*)">`))?.[1];

describe('site adresi', () => {
  it('https://alan.adi biçiminde; yanlış biçimde build durur', () => {
    expect(siteAdresi()).toBe(SITE.adres);
    for (const a of ['http://ornek.test', 'https://ornek.test/', 'https://ornek.test/yol', 'https://ornek.test?a=1', '', undefined]) {
      expect(() => siteAdresi({ ...SITE, adres: a }), String(a)).toThrow(/Geçersiz site adresi/);
    }
  });
  it('kaynakta başka hiçbir yerde yazılı değil (adres değişirse tek satır değişir)', () => {
    const alan = new URL(SITE.adres).hostname;
    const dosyalar = [
      ...readdirSync('.').filter((d) => /\.(html|js|mjs)$/.test(d)),
      ...readdirSync('src', { recursive: true }).map((d) => join('src', d)),
      ...readdirSync('scripts', { recursive: true }).map((d) => join('scripts', d)).filter((d) => /\.m?js$/.test(d)),
    ].filter((d) => statSync(d).isFile() && !/\.(png|ico|woff2?|ttf)$/.test(d));
    const bulunan = dosyalar.filter((d) => readFileSync(d, 'utf8').includes(alan)).map((d) => d.replaceAll('\\', '/'));
    expect(bulunan).toEqual(['src/data/site.js']);
  });
});

describe('robots.txt', () => {
  it('taramaya izin verir (Disallow yok: beta\'daki noindex görülebilsin) ve sitemap\'i gösterir', () => {
    const t = robotsTxt();
    expect(t).not.toMatch(/disallow/i);
    expect(t).toMatch(/^User-agent: \*\nAllow: \/\n/);
    expect(t).toContain(`\nSitemap: ${SITE.adres}/sitemap.xml\n`);
  });
});

describe('sitemap.xml', () => {
  const xml = sitemapXml();
  const adresler = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
  it('6 sayfa; 404 ve sorgu parametreli adresler yok', () => {
    expect(adresler).toEqual(SAYFALAR.map((s) => sayfaAdresi(s)));
    expect(adresler).toHaveLength(6);
    for (const a of adresler) {
      expect(a.startsWith(`${SITE.adres}/`), a).toBe(true);
      expect(a, a).not.toMatch(/[?#]|404/);
    }
    expect(adresler[0]).toBe(`${SITE.adres}/`); // ana sayfa kökün kendisi
  });
  it('geçerli sitemap biçimi', () => {
    expect(xml).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">\n/);
    expect(xml.trimEnd().endsWith('</urlset>')).toBe(true);
    expect(xml.match(/<url>/g)).toHaveLength(xml.match(/<\/url>/g).length);
  });
  it('sayfa listesi Vite girişleriyle aynı (404 hariç)', () => {
    const girisler = readFileSync('vite.config.js', 'utf8').match(/const sayfalar = \[([^\]]*)\]/)[1].match(/'(\w+)'/g).map((s) => s.slice(1, -1));
    expect(Object.keys(SAYFA_YOLLARI)).toEqual(girisler.filter((s) => s !== '404'));
  });
  it('404 sayfasının adresi üretilemez', () => {
    expect(() => sayfaAdresi('404')).toThrow(/Dizine girecek sayfalar arasında yok/);
  });
});

describe('paylaşım görseli', () => {
  it('1200 × 630 (1,91:1, paylaşım önizlemelerinin önerdiği boyut), PNG, 5 MB altında', () => {
    expect(boyut).toEqual({ genislik: 1200, yukseklik: 630 });
    expect(OG_GORSEL.tur).toBe('image/png');
    expect(statSync(gorselDosyasi).size).toBeLessThan(5 * 1024 * 1024);
  });
  it('PNG olmayan dosyada build durur', () => {
    expect(() => pngBoyutu(Buffer.from('<svg></svg>'))).toThrow(/geçerli bir PNG değil/);
  });
});

describe.each(SAYFALAR)('%s: canonical ve paylaşım etiketleri', (s) => {
  const e = paylasimEtiketleri(s, boyut);
  it('canonical ve og:url sayfanın tam adresi', () => {
    expect(e).toContain(`<link rel="canonical" href="${sayfaAdresi(s)}">`);
    expect(icerik(e, 'og:url')).toBe(sayfaAdresi(s));
  });
  it('og:image tam adresli; boyutları dosyanın kendisinden; twitter:card', () => {
    expect(icerik(e, 'og:image')).toBe(`${SITE.adres}/og-gorsel.png`);
    expect(icerik(e, 'og:image:width')).toBe(String(boyut.genislik));
    expect(icerik(e, 'og:image:height')).toBe(String(boyut.yukseklik));
    expect(icerik(e, 'og:image:type')).toBe('image/png');
    expect(icerik(e, 'og:image:alt')).toBeTruthy();
    expect(e).toContain('<meta name="twitter:card" content="summary_large_image">');
  });
  it('sayfada: <head> içinde işaret bir kez; adres veya görsel elle yazılmamış', () => {
    const h = bas(s);
    expect(html(s).match(/<!--@paylasim:\w+-->/g)).toEqual([`<!--@paylasim:${s}-->`]);
    expect(h).not.toMatch(/rel="canonical"|og:url|og:image|og:type|twitter:card/);
  });
  it('og:title ve og:description sayfanın başlığı ve açıklamasıyla aynı', () => {
    const h = bas(s);
    expect(icerik(h, 'og:title')).toBe(h.match(/<title>([^<]*)<\/title>/)[1]);
    expect(icerik(h, 'og:description')).toBe(h.match(/<meta name="description" content="([^"]*)">/)[1]);
  });
});

describe('tek kaynak', () => {
  it('adres değişince canonical, og:url, og:image, robots.txt ve sitemap.xml birlikte değişir', () => {
    const yeni = { ...SITE, adres: 'https://ornek.test' };
    const hepsi = [...SAYFALAR.map((s) => paylasimEtiketleri(s, boyut, yeni)), robotsTxt(yeni), sitemapXml(yeni)].join('\n');
    expect(hepsi).not.toContain(new URL(SITE.adres).hostname);
    expect(hepsi.match(/https:\/\/[^/"<\s]+/g).every((a) => a === 'https://ornek.test')).toBe(true);
  });
  it('404 sayfasında canonical ve paylaşım etiketi yok (her zaman noindex)', () => {
    expect(html('404')).not.toMatch(/@paylasim|rel="canonical"|og:/);
  });
});
