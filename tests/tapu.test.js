import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import iller from '../src/data/il-ilce.json';
import tapu from '../src/data/tapu-mudurlukleri.json';
import { tapuBul } from '../src/lib/tapu.js';
import { basvuruBloklari, tapuKutusu } from '../src/lib/bloklar.js';
import { uret } from '../scripts/tapu-uret.mjs';

const ham = JSON.parse(readFileSync('scripts/kaynak/tkgm-tapu-mudurlukleri.json', 'utf8'));
const bul = (ilAd, ilce) => {
  const il = iller.find((i) => i.ad === ilAd);
  return tapuBul(tapu, il.plaka, ilce, il.ad);
};

describe('İlçe → tapu müdürlüğü (TKGM Bağlı Müdürlükler listesi)', () => {
  it('ham kaynak: 81 ilde 973 tapu müdürlüğü, kaynak adresi ve tarihiyle', () => {
    expect(ham.kayitlar).toHaveLength(973);
    expect(new Set(ham.kayitlar.map((k) => k.il)).size).toBe(81);
    expect(ham.kaynak.url).toMatch(/^https:\/\/www\.tkgm\.gov\.tr\//);
    expect(ham.kaynak.tarih).toMatch(/^\d{2}\.\d{2}\.\d{4}$/);
    for (const s of ham.kaynak.sayfalar) expect(s.url).toMatch(/^https:\/\/www\.tkgm\.gov\.tr\/[a-z-]+-bm\/bagli-mudurlukler$/);
  });

  it('il-ilçe listesindeki 973 ilçenin her biri tam olarak bir tapu müdürlüğüne eşleniyor; artan müdürlük yok', () => {
    const { eslesmeyen, artan, ilceSayisi } = uret();
    expect(eslesmeyen).toEqual([]);
    expect(artan).toEqual([]);
    expect(ilceSayisi).toBe(973);
    expect(iller.reduce((t, il) => t + il.ilceler.length, 0)).toBe(973);
  });

  it('veri dosyası ham kaynakla birebir aynı (üretici yeniden çalıştırıldığında değişmez)', () => {
    expect(uret().veri).toEqual(tapu);
  });

  it('81 ilin her biri bir bölge müdürlüğüne bağlı', () => {
    for (const il of iller) {
      const b = tapu.iller[il.plaka];
      expect(b, il.ad).toBeTruthy();
      expect(b[0], il.ad).toMatch(/Bölge Müdürlüğü$/);
      expect(b[1], il.ad).toMatch(/^[a-z-]+-bm$/);
    }
  });

  it.each([
    ['Ankara', 'Akyurt', 'Akyurt Tapu Müdürlüğü', 'ankara-bm'],
    ['Bolu', 'Merkez', 'Bolu Tapu Müdürlüğü', 'ankara-bm'],
    ['Malatya', 'Hekimhan', 'Hekimhan Tapu Müdürlüğü', 'elazig-bm'],
    ['Burdur', 'Kemer', 'Kemer Tapu Müdürlüğü', 'antalya-bm'],
    ['Antalya', 'Kemer', 'Kemer Tapu Müdürlüğü', 'antalya-bm'],
    ['Zonguldak', 'Ereğli', 'Ereğli Tapu Müdürlüğü', 'kastamonu-bm'],
  ])('%s / %s → %s (%s)', (il, ilce, ad, slug) => {
    const t = bul(il, ilce);
    expect(t.ad).toBe(ad);
    expect(t.liste).toBe(`https://www.tkgm.gov.tr/${slug}/bagli-mudurlukler`);
  });

  it('kutu: müdürlük adı, resmî liste bağlantısı ve kaynak notu; adres/telefon yazılmaz', () => {
    const html = tapuKutusu(bul('Ankara', 'Akyurt'), tapu.kaynak);
    expect(html).toContain('Akyurt Tapu Müdürlüğü');
    expect(html).toContain('href="https://www.tkgm.gov.tr/ankara-bm/bagli-mudurlukler"');
    expect(html).toContain(`Kaynak: TKGM Bağlı Müdürlükler listesi (${tapu.kaynak.tarih})`);
    expect(html).not.toMatch(/Tel|312 551/);
  });

  it('"tapu" bloğu yalnızca tapu bilgisi verilince kutu üretir', () => {
    expect(basvuruBloklari([{ tip: 'tapu' }], 'Akyurt / Ankara')).toBe('');
    expect(basvuruBloklari([{ tip: 'tapu' }], 'Akyurt / Ankara', null, null, { bilgi: bul('Ankara', 'Akyurt'), kaynak: tapu.kaynak })).toContain('Akyurt Tapu Müdürlüğü');
  });
});
