// Sayfa iskeleti: yer işaretleri (landmark) ve adları, sekme/ana ekran ikonları.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { prosedurIcerik } from '../src/render/icerik.js';

const SAYFALAR = ['index', 'yardim', 'prosedurler', 'islemler', 'hakkimizda', 'dilekce', '404'];
const html = (s) => readFileSync(`${s}.html`, 'utf8').replace(/\r\n/g, '\n');
const veri = JSON.parse(readFileSync('src/data/islemler.json', 'utf8'));

describe('"Dikkat edilmesi gerekenler" kutularının erişilebilir adı', () => {
  // Kutunun adı aria-labelledby ile kendi başlığından gelir; görünmeyen kısım (sr-only) da ada katılır
  const kutular = [...prosedurIcerik(veri).matchAll(/<aside id="([\w-]+)-dikkat"[^>]*aria-labelledby="([\w-]+)"[\s\S]*?<h3 id="([\w-]+)"[^>]*>([\s\S]*?)<\/h3>/g)].map(
    ([, bolumId, ad, baslikId, ic]) => ({ bolumId, ad, baslikId, metin: ic.replace(/<[^>]+>/g, ''), gorunen: ic.replace(/<span class="sr-only">[\s\S]*?<\/span>/g, '').replace(/<[^>]+>/g, '') }),
  );

  it('her işlemin kutusu var ve adını kendi başlığından alır', () => {
    expect(kutular.map((k) => k.bolumId)).toEqual(veri.islemler.map((i) => i.bolumId));
    for (const k of kutular) expect(k.ad, k.bolumId).toBe(k.baslikId);
  });

  it('adlar birbirinden farklıdır ve işlem adıyla başlar; görünen başlık aynıdır', () => {
    expect(kutular.map((k) => k.metin)).toEqual(veri.islemler.map((i) => `${i.kisaBaslik}: Dikkat edilmesi gerekenler`));
    expect(new Set(kutular.map((k) => k.metin)).size).toBe(kutular.length);
    for (const k of kutular) expect(k.gorunen, k.bolumId).toBe('Dikkat edilmesi gerekenler');
  });
});

describe('yer işaretleri', () => {
  it.each(SAYFALAR.map((s) => [s]))('%s: gövdede menü, hero, <main>, iletişim kutusu ve footer dışında açıkta içerik yok', (s) => {
    const h = html(s);
    expect(h.match(/<main[ >]/g)).toHaveLength(1);
    const govde = h.slice(h.indexOf('<body'), h.indexOf('</body>')).replace(/^<body[^>]*>/, '');
    const disi = govde
      .replace(/<main[ >][\s\S]*<\/main>/, '')
      .replace(/<header[ >][\s\S]*?<\/header>/, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<script[ >][\s\S]*?<\/script>/g, '');
    // Geriye yalnızca İşlemler sayfasındaki pencere kalabilir (role="dialog" kendi başına yer işareti sayılır)
    if (s === 'islemler') expect(disi.trim()).toMatch(/^<div id="islem-modal"[^>]*role="dialog"[\s\S]*<\/div>$/);
    else expect(disi.trim()).toBe('');
    expect(disi).not.toMatch(/<section[ >]/);
  });
});

describe('sekme ve ana ekran ikonları', () => {
  it.each(SAYFALAR.map((s) => [s]))('%s: <head> içinde favicon.ico, terazi.svg ve apple-touch-icon bağlantıları', (s) => {
    const bas = html(s).slice(0, html(s).indexOf('</head>'));
    const ikonlar = [...bas.matchAll(/<link rel="(icon|apple-touch-icon)" href="([^"]+)"/g)].map(([, rel, href]) => `${rel} ${href}`);
    expect(ikonlar).toEqual(['icon /favicon.ico', 'icon /images/terazi.svg', 'apple-touch-icon /apple-touch-icon.png']);
    for (const i of ikonlar) expect(existsSync(`public${i.split(' ')[1]}`), i).toBe(true);
  });

  it('apple-touch-icon.png 180×180 ve saydam değil (iOS saydam zemini siyah gösterir)', () => {
    const b = readFileSync('public/apple-touch-icon.png');
    expect(b.subarray(1, 4).toString('latin1')).toBe('PNG');
    expect([b.readUInt32BE(16), b.readUInt32BE(20)]).toEqual([180, 180]);
    expect(b[25], 'renk türü 2: alfa kanalı yok').toBe(2);
    expect(b.includes('tRNS')).toBe(false);
  });

  it('favicon.ico 16, 32 ve 48 px boylarını içerir', () => {
    const b = readFileSync('public/favicon.ico');
    expect([b.readUInt16LE(0), b.readUInt16LE(2)]).toEqual([0, 1]);
    const boylar = Array.from({ length: b.readUInt16LE(4) }, (_, i) => {
      const k = 6 + 16 * i;
      const png = b.subarray(b.readUInt32LE(k + 12), b.readUInt32LE(k + 12) + b.readUInt32LE(k + 8));
      expect(png.subarray(1, 4).toString('latin1')).toBe('PNG');
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([b[k], b[k + 1]]);
      return b[k];
    });
    expect(boylar).toEqual([16, 32, 48]);
  });
});
