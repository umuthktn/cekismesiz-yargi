// İçerik verisinin tutarlılık testleri: hukuki içerik JSON'da durduğu için
// yapısal hatalar (eksik alan, tanımsız kaynak, kırık şablon) burada yakalanır.
import { describe, expect, it } from 'vitest';
import iller from '../src/data/il-ilce.json';
import veri from '../src/data/islemler.json';
import { ustMenu } from '../src/render/kabuk.js';
import { islemKartlari, prosedurIcerik } from '../src/render/icerik.js';

describe('islemler.json', () => {
  it.each(veri.islemler.map((i) => [i.id, i]))('%s işleminde gerekli alanlar var', (_, i) => {
    for (const k of ['bolumId', 'baslik', 'kisaBaslik', 'ikon', 'ozet', 'prosedur', 'basvuru', 'dilekce']) expect(i[k], k).toBeTruthy();
    expect(i.prosedur.kaynaklar.length).toBeGreaterThan(0);
  });

  it('her kaynak tanımlı bir kanuna işaret eder', () => {
    const tum = [...veri.genel.kaynaklar, ...veri.islemler.flatMap((i) => i.prosedur.kaynaklar)];
    for (const k of tum) expect(veri.mevzuat[k.kanun], k.kanun).toBeDefined();
  });

  it.each(veri.islemler.map((i) => [i.id, i.dilekce]))('%s dilekçesindeki her {alan} formda tanımlı', (_, d) => {
    const alanlar = new Set(d.alanlar.map((a) => a.id));
    const metin = [d.davali ?? '', d.sonuc, ...d.aciklamalar].join(' ');
    const kullanilan = [...metin.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
    for (const k of kullanilan) expect(alanlar.has(k), `{${k}} tanımsız`).toBe(true);
  });

  it('işlem kimlikleri ve bölüm kimlikleri benzersiz', () => {
    const ids = veri.islemler.map((i) => i.id);
    const bolumler = veri.islemler.map((i) => i.bolumId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(bolumler).size).toBe(bolumler.length);
  });
});

describe('il-ilce.json', () => {
  it('81 il ve 973 ilçe içerir', () => {
    expect(iller).toHaveLength(81);
    expect(iller.reduce((t, il) => t + il.ilceler.length, 0)).toBe(973);
  });
});

describe('build sırasında üretilen HTML', () => {
  it('prosedür sayfası her işlem için bir bölüm içerir', () => {
    const html = prosedurIcerik(veri);
    for (const i of veri.islemler) expect(html).toContain(`id="${i.bolumId}"`);
  });
  it('işlem kartları her işlem için bir buton içerir', () => {
    const html = islemKartlari(veri);
    for (const i of veri.islemler) expect(html).toContain(`data-islem="${i.id}"`);
  });
  it('menüde aktif sayfa işaretlenir', () => {
    expect(ustMenu('prosedurler')).toMatch(/href="prosedurler\.html" aria-current="page"/);
  });
});
