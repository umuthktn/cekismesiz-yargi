// Arama motoru ve paylaşım: canonical, og:url, og:image, robots.txt ve sitemap.xml. Hepsi build sırasında
// SITE.adres'ten (src/data/site.js) üretilir; adres değişirse yalnızca o satır değişir.
//  - Dizine girecek sayfalar yalnızca bu 6 sayfadır. 404 sayfası her zaman noindex'tir; canonical'ı ve sitemap'te yeri yoktur.
//  - Sorgu parametreli adresler (dilekce.html?tur=…) sitemap'e girmez; canonical'ları sorgusuz adrestir.
//  - robots.txt hiçbir yolu engellemez: beta aşamasındaki noindex etiketini arama motoru ancak sayfayı tarayınca görür.
import { SITE } from '../data/site.js';

/** Sayfa → sitedeki yolu. Ana sayfanın canonical adresi kökün kendisi. */
export const SAYFA_YOLLARI = {
  index: '/',
  yardim: '/yardim.html',
  prosedurler: '/prosedurler.html',
  islemler: '/islemler.html',
  hakkimizda: '/hakkimizda.html',
  dilekce: '/dilekce.html',
};

/** Paylaşım görseli (public/og-gorsel.png). Boyutları build sırasında dosyanın kendisinden okunur. */
export const OG_GORSEL = {
  yol: '/og-gorsel.png',
  tur: 'image/png',
  alt: 'Çekişmesiz Yargı Rehberi: Nereye başvurulur, neler gerekir? Kaynaklı bilgi, 81 il için başvuru yeri ve örnek dilekçe.',
};

/** Adres "https://alan.adi" biçiminde olmalı: sonda eğik çizgi, yol veya sorgu yok. Yanlışsa build durur. */
export function siteAdresi(site = SITE) {
  if (typeof site.adres !== 'string' || !/^https:\/\/[a-z0-9.-]+$/.test(site.adres)) {
    throw new Error(`Geçersiz site adresi: ${JSON.stringify(site.adres)} (beklenen: https://alan.adi, sonda / olmadan)`);
  }
  return site.adres;
}

export function sayfaAdresi(sayfa, site = SITE) {
  if (!Object.hasOwn(SAYFA_YOLLARI, sayfa)) throw new Error(`Dizine girecek sayfalar arasında yok: ${sayfa}`);
  return siteAdresi(site) + SAYFA_YOLLARI[sayfa];
}

/** PNG dosyasının genişlik ve yüksekliği (IHDR başlığından). */
export function pngBoyutu(veri) {
  const imza = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (veri.length < 24 || imza.some((b, i) => veri[i] !== b) || veri.toString('latin1', 12, 16) !== 'IHDR') {
    throw new Error('Paylaşım görseli geçerli bir PNG değil');
  }
  return { genislik: veri.readUInt32BE(16), yukseklik: veri.readUInt32BE(20) };
}

const ozellik = (metin) => String(metin).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * Bir sayfanın <head>'ine giren canonical ve paylaşım etiketleri. og:title ve og:description sayfaya özgü olduğu
 * için HTML'de kalır; burada yalnızca adrese ve görsele bağlı olanlar üretilir.
 */
export function paylasimEtiketleri(sayfa, gorselBoyutu, site = SITE) {
  const adres = sayfaAdresi(sayfa, site);
  const { genislik, yukseklik } = gorselBoyutu;
  return [
    `<link rel="canonical" href="${adres}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:locale" content="tr_TR">',
    '<meta property="og:site_name" content="Çekişmesiz Yargı Rehberi">',
    `<meta property="og:url" content="${adres}">`,
    `<meta property="og:image" content="${siteAdresi(site)}${OG_GORSEL.yol}">`,
    `<meta property="og:image:type" content="${OG_GORSEL.tur}">`,
    `<meta property="og:image:width" content="${genislik}">`,
    `<meta property="og:image:height" content="${yukseklik}">`,
    `<meta property="og:image:alt" content="${ozellik(OG_GORSEL.alt)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
  ].join('\n    ');
}

export function robotsTxt(site = SITE) {
  return `User-agent: *\nAllow: /\n\nSitemap: ${siteAdresi(site)}/sitemap.xml\n`;
}

export function sitemapXml(site = SITE) {
  const satirlar = Object.keys(SAYFA_YOLLARI).map((s) => `  <url><loc>${sayfaAdresi(s, site)}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${satirlar.join('\n')}\n</urlset>\n`;
}
