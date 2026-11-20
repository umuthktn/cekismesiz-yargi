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

describe('belgeler', () => {
  it.each(veri.islemler.map((i) => [i.id, i]))('%s işleminin en az bir belgesi var', (_, i) => {
    expect(i.belgeler.length).toBeGreaterThan(0);
    for (const b of i.belgeler) expect(b.metin).toBeTruthy();
  });
});

describe('dilekçe alanları', () => {
  const tipler = new Set(['text', 'tc', 'date', 'textarea', 'secim']);
  it.each(veri.islemler.map((i) => [i.id, i.dilekce]))('%s: alan tipleri geçerli, seçim alanlarının seçenekleri var', (_, d) => {
    for (const a of d.alanlar) {
      expect(tipler.has(a.tip), `${a.id}: ${a.tip}`).toBe(true);
      if (a.tip === 'secim') expect(a.secenekler?.length).toBeGreaterThan(1);
    }
  });
});

describe('yönlendirme sihirbazı', () => {
  const { sorular, bilgiler, baslangic } = veri.sihirbaz;
  const islemler = new Set(veri.islemler.map((i) => i.id));

  it('her seçenek var olan bir soruya, işleme veya bilgiye gider', () => {
    for (const [id, s] of Object.entries(sorular)) {
      for (const sec of s.secenekler) {
        const hedefler = [sec.sonraki, sec.islem, sec.bilgi].filter(Boolean);
        expect(hedefler, `${id}: ${sec.metin}`).toHaveLength(1);
        if (sec.sonraki) expect(sorular[sec.sonraki], sec.sonraki).toBeDefined();
        if (sec.islem) expect(islemler.has(sec.islem), sec.islem).toBe(true);
        if (sec.bilgi) expect(bilgiler[sec.bilgi], sec.bilgi).toBeDefined();
      }
    }
  });

  it('bütün sorulara başlangıçtan ulaşılabilir ve her işleme bir yol var', () => {
    const ulasilan = new Set();
    const ulasilanIslem = new Set();
    const sira = [baslangic];
    while (sira.length) {
      const id = sira.pop();
      if (ulasilan.has(id)) continue;
      ulasilan.add(id);
      for (const sec of sorular[id].secenekler) {
        if (sec.sonraki) sira.push(sec.sonraki);
        if (sec.islem) ulasilanIslem.add(sec.islem);
      }
    }
    expect([...ulasilan].sort()).toEqual(Object.keys(sorular).sort());
    expect([...ulasilanIslem].sort()).toEqual([...islemler].sort());
  });

  it('bilgi sonuçlarındaki ilgili işlemler tanımlı', () => {
    for (const b of Object.values(bilgiler)) if (b.islem) expect(islemler.has(b.islem), b.islem).toBe(true);
  });
});
