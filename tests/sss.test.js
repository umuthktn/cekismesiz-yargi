// Sık Sorulan Sorular: her işlem için en az bir soru; yeni dört işlemin cevapları yalnızca o işlemin sitedeki içeriğinden
// (atıfları işlemin kendi metninde geçen maddelerdir) ve sonunda işlemin rehberine bağlantı var.
import { describe, expect, it } from 'vitest';
import veri from '../src/data/islemler.json';
import { atiflariTopla } from '../scripts/lib/mevzuat-atif.mjs';

const atiflar = atiflariTopla(veri);
const YENI = {
  gaiplik: 'Kaybolan bir yakınım için ne zaman gaiplik kararı isteyebilirim?',
  'kiymetli-evrak': 'Çekim veya senedim kayboldu ya da çalındı. Ne yapmalıyım?',
  vesayet: 'Bir yakınım için vasi atanmasını nasıl isteyebilirim?',
  vasiyetname: 'Vefat eden yakınımın vasiyetnamesini buldum. Ne yapmalıyım?',
};
const sss = (soru) => veri.sss.find((s) => s.soru === soru);

describe('SSS', () => {
  it('12 soru; yeni dört işlemin her biri için bir soru', () => {
    expect(veri.sss).toHaveLength(12);
    for (const soru of Object.values(YENI)) expect(sss(soru), soru).toBeDefined();
    expect(new Set(veri.sss.map((s) => s.soru)).size).toBe(veri.sss.length);
  });

  it('mevcut SSS biçimi: soru "?" ile biter, cevap düz cümleler ve parantez içinde atıf', () => {
    for (const s of veri.sss) {
      expect(s.soru).toMatch(/\?$/);
      expect(s.cevap).not.toMatch(/<(?!a |\/a>)/); // bağlantı dışında HTML yok
    }
  });

  it.each(Object.entries(YENI))('%s: cevabın sonunda işlemin rehberine bağlantı', (id, soru) => {
    const i = veri.islemler.find((x) => x.id === id);
    expect(sss(soru).cevap).toMatch(new RegExp(`Ayrıntılar: <a href="#${i.bolumId}" class="text-lacivert-600 underline">${i.kisaBaslik.replace(/[/()]/g, '\\$&')}</a>$`));
  });

  it.each(Object.entries(YENI))('%s: cevaptaki her atıf, işlemin sitedeki kendi içeriğinde zaten geçiyor', (id, soru) => {
    const islemdeki = new Set(atiflar.filter((a) => a.kimlik === id).flatMap((a) => a.maddeler.map((m) => `${a.kanun} ${m}`)));
    const cevaptaki = atiflar.filter((a) => a.kimlik === 'sss' && a.bolum === soru).flatMap((a) => a.maddeler.map((m) => `${a.kanun} ${m}`));
    expect(cevaptaki.length, soru).toBeGreaterThan(0);
    for (const m of cevaptaki) expect(islemdeki, `${soru}: ${m}`).toContain(m);
  });

  it('istenen atıflar cevaplarda', () => {
    const cevap = (id) => sss(YENI[id]).cevap;
    expect(cevap('gaiplik')).toMatch(/TMK m\. 33/);
    expect(cevap('gaiplik')).toMatch(/TMK m\. 32/);
    expect(cevap('gaiplik')).toContain('ölüm karinesi');
    expect(cevap('kiymetli-evrak')).toMatch(/TTK m\. [\d, ]*757/);
    expect(cevap('kiymetli-evrak')).toMatch(/TTK m\. 759/);
    expect(cevap('kiymetli-evrak')).toContain('asliye ticaret mahkemesine');
    for (const m of ['405', '409', '411']) expect(cevap('vesayet')).toContain(`TMK m. ${m}`);
    expect(cevap('vasiyetname')).toContain('geçerli olup olmadığına bakmadan hemen sulh hâkimine teslim');
    for (const m of ['595', '596']) expect(cevap('vasiyetname')).toContain(`TMK m. ${m}`);
  });
});
