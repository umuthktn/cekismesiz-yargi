// Yeni işlemlerin (vesayet, kıymetli evrak, gaiplik, vasiyetname) dilekçe kuralları ve motorun bunlar için
// eklenen yetenekleri: birden çok değerli koşul, seçime göre gizlenen alan, koşullu ek taraf, "en az N yıl
// geçmiş" kuralı, ileri tarih, aynı kişi olabilecek T.C. alanları.
import { readFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { describe, expect, it } from 'vitest';
import veri from '../src/data/islemler.json';
import { degerleriBicimle, dilekceModeli } from '../src/lib/dilekce-model.js';
import { alanDenetle, alanlarArasiDenetle, enAzGecmisDenetle, istegeBagliMi, yilEkle } from '../src/lib/dogrulama.js';
import { adliyeOtomatikMi, dilekceBaglantisi } from '../src/lib/dilekce-baglantisi.js';
import { alanGizliMi, gorunurDegerler, kosulSaglaniyor } from '../src/lib/kosul.js';
import { dilekcePdf } from '../src/lib/pdf.js';
import { gercekciOrnekler } from './dilekce-ornekleri.js';

const fontNormal = readFileSync('src/assets/fonts/LiberationSerif-Regular.ttf');
const fontKalin = readFileSync('src/assets/fonts/LiberationSerif-Bold.ttf');
const bugun = new Date(2026, 10, 20);
const islemBul = (id) => veri.islemler.find((i) => i.id === id);
const alan = (d, id) => d.alanlar.find((a) => a.id === id);
const metin = (m) => JSON.stringify(m);

/** Değerlerle (gizli alanlar boşaltılarak) bütün alanların sorunlarını döndürür: { alanId: mesaj } */
function sorunlar(d, ham) {
  const v = gorunurDegerler(d.alanlar, ham);
  const s = {};
  for (const a of d.alanlar) {
    if (alanGizliMi(a, v)) continue;
    const m = alanDenetle(a, v[a.id] ?? '', bugun) ?? alanlarArasiDenetle(a, d.alanlar, v, bugun);
    if (m) s[a.id] = m;
  }
  return s;
}

async function sayfaSayisi(d, ham) {
  const degerler = degerleriBicimle(d, gorunurDegerler(d.alanlar, ham));
  const bayt = await dilekcePdf(dilekceModeli(d, degerler, { bugun }), { fontNormal, fontKalin, alanlar: d.alanlar, degerler, baslik: d.baslik });
  const pdf = await getDocument({ data: new Uint8Array(bayt), useSystemFonts: false, disableFontFace: true }).promise;
  let yazi = '';
  for (let i = 1; i <= pdf.numPages; i++) yazi += (await (await pdf.getPage(i)).getTextContent()).items.map((x) => x.str).join(' ');
  return { sayfa: pdf.numPages, yazi: yazi.replace(/\s+/g, ' ') };
}

describe('koşullar (src/lib/kosul.js)', () => {
  it('tek değer, değer listesi ve "dolu" koşulu', () => {
    expect(kosulSaglaniyor({ alan: 'a', deger: 'x' }, { a: 'x' })).toBe(true);
    expect(kosulSaglaniyor({ alan: 'a', deger: 'x' }, { a: 'y' })).toBe(false);
    expect(kosulSaglaniyor({ alan: 'a', degerler: ['x', 'y'] }, { a: 'y' })).toBe(true);
    expect(kosulSaglaniyor({ alan: 'a', degerler: ['x', 'y'] }, { a: '' })).toBe(false);
    expect(kosulSaglaniyor({ alan: 'a', dolu: true }, { a: ' Ali ' })).toBe(true);
    expect(kosulSaglaniyor({ alan: 'a', dolu: true }, { a: '  ' })).toBe(false);
    expect(kosulSaglaniyor(undefined, {})).toBe(true);
    expect(kosulSaglaniyor({ alan: 'a', bos: true }, { a: '' })).toBe(true);
    expect(kosulSaglaniyor({ alan: 'a', bos: true }, {})).toBe(true);
    expect(kosulSaglaniyor({ alan: 'a', bos: true }, { a: 'x' })).toBe(false);
  });
  it('gizli alanın değeri boşaltılır', () => {
    const alanlar = [{ id: 's' }, { id: 'k', gizleEger: { alan: 's', deger: 'ben' } }];
    expect(gorunurDegerler(alanlar, { s: 'ben', k: 'eski değer' }).k).toBe('');
    expect(gorunurDegerler(alanlar, { s: 'o', k: 'değer' }).k).toBe('değer');
  });
});

describe('motor: yeni kurallar', () => {
  it('ileriOlabilir işaretli tarih alanı ileri tarih alabilir; diğerleri alamaz', () => {
    expect(alanDenetle({ etiket: 'Vade', tip: 'date', ileriOlabilir: true }, '2027-05-01', bugun)).toBeNull();
    expect(alanDenetle({ etiket: 'Ölüm Tarihi', tip: 'date' }, '2027-05-01', bugun)).toMatch(/ileri bir tarih olamaz/);
  });

  it('enAzGecmis: seçime göre en az N yıl geçmiş olmalı; 29 Şubat doğru işlenir', () => {
    const a = {
      id: 't',
      tip: 'date',
      enAzGecmis: [
        { kosul: { alan: 'd', deger: 'bir' }, yil: 1, mesaj: '1 yıl dolmadı' },
        { kosul: { alan: 'd', deger: 'bes' }, yil: 5, mesaj: '5 yıl dolmadı' },
      ],
    };
    expect(enAzGecmisDenetle(a, { d: 'bir', t: '2025-11-20' }, bugun)).toBeNull(); // tam 1 yıl
    expect(enAzGecmisDenetle(a, { d: 'bir', t: '2025-11-21' }, bugun)).toBe('1 yıl dolmadı');
    expect(enAzGecmisDenetle(a, { d: 'bes', t: '2025-11-20' }, bugun)).toBe('5 yıl dolmadı');
    expect(enAzGecmisDenetle(a, { d: 'bes', t: '2021-11-20' }, bugun)).toBeNull();
    expect(enAzGecmisDenetle(a, { d: '', t: '2026-01-01' }, bugun)).toBeNull(); // seçim yoksa kural uygulanmaz
    expect(yilEkle('2024-02-29', 1).getDate()).toBe(28);
    expect(alanlarArasiDenetle(a, [a], { d: 'bir', t: '2026-06-01' }, bugun)).toBe('1 yıl dolmadı');
  });

  it('adliyeOtomatik: false olan işlemde dilekçe bağlantısı adliyeyi taşımaz', () => {
    const islem = { id: 'x', adliyeOtomatik: false, dilekce: { alanlar: [{ id: 'adliye' }] } };
    expect(dilekceBaglantisi(islem, { adliye: 'Of' })).toBe('dilekce.html?tur=x');
    expect(dilekceBaglantisi({ ...islem, adliyeOtomatik: undefined }, { adliye: 'Of' })).toBe('dilekce.html?tur=x&adliye=Of');
  });
});

describe('vesayet (vasi atanması)', () => {
  const d = islemBul('vesayet').dilekce;
  const [S404, S405, , , S408] = alan(d, 'sebep').secenekler;
  const ornek = gercekciOrnekler.vesayet;

  it('beş sebep TMK m. 404–408 sırasıyla seçilebiliyor', () => {
    const secenekler = alan(d, 'sebep').secenekler;
    expect(secenekler).toHaveLength(5);
    ['m. 404', 'm. 405', 'm. 406', 'm. 407', 'm. 408'].forEach((m, i) => expect(secenekler[i]).toContain(m));
  });

  it('başkası için başvuruda vesayet istenen kişi taraf olarak yazılır, kişi bilgileri zorunlu', () => {
    const m = dilekceModeli(d, degerleriBicimle(d, ornek), { bugun });
    expect(m.taraflar.map((t) => t.etiket)).toEqual(['TALEP EDEN', 'VESAYET İSTENEN']);
    expect(metin(m)).toContain('isimli kişinin kısıtlanmasına ve kendisine vasi atanmasına');
    expect(sorunlar(d, { ...ornek, kisiAdSoyad: '', kisiTcNo: '' })).toMatchObject({ kisiAdSoyad: expect.any(String), kisiTcNo: expect.any(String) });
  });

  it('"kendi isteğim" (m. 408) seçilince kişi alanları gizlenir, sorulmaz ve dilekçeye girmez', () => {
    const ham = { ...ornek, sebep: S408, yakinlik: 'eski', kisiAdSoyad: 'Eski Değer', kisiTcNo: '', kisiAdres: '' };
    for (const id of ['yakinlik', 'kisiAdSoyad', 'kisiTcNo', 'kisiAdres']) expect(alanGizliMi(alan(d, id), ham), id).toBe(true);
    expect(sorunlar(d, ham)).toEqual({});
    const m = dilekceModeli(d, degerleriBicimle(d, gorunurDegerler(d.alanlar, ham)), { bugun });
    expect(m.taraflar.map((t) => t.etiket)).toEqual(['TALEP EDEN']);
    expect(metin(m)).toContain('Talep edenin kendi isteğiyle kısıtlanmasına');
    expect(metin(m)).not.toContain('Eski Değer');
    expect(metin(m)).not.toMatch(/"alan":"(kisiAdSoyad|yakinlik)"/);
  });

  it('m. 408 dışında talep eden ile vesayet istenen kişi aynı T.C. numarasını taşıyamaz', () => {
    expect(sorunlar(d, { ...ornek, sebep: S405, kisiTcNo: ornek.tcNo }).kisiTcNo).toMatch(/aynı olamaz/);
    expect(sorunlar(d, { ...ornek, sebep: S404, kisiTcNo: ornek.tcNo }).kisiTcNo).toMatch(/aynı olamaz/);
  });

  it('talep eden kendini vasi önerebilir; ama vesayet istenen kişi kendi vasisi olamaz', () => {
    expect(sorunlar(d, { ...ornek, vasiTcNo: ornek.tcNo }).vasiTcNo).toBeUndefined();
    expect(sorunlar(d, { ...ornek, vasiTcNo: ornek.kisiTcNo }).vasiTcNo).toMatch(/aynı olamaz/);
  });

  it('vasi önerilmezse vasi satırı düşer; ad yazılırsa T.C. no ve yakınlık zorunlu olur', () => {
    const vasisiz = { ...ornek, vasiAdSoyad: '', vasiTcNo: '', vasiYakinlik: '' };
    expect(sorunlar(d, vasisiz)).toEqual({});
    expect(metin(dilekceModeli(d, degerleriBicimle(d, vasisiz), { bugun }))).not.toContain('Vasi olarak şu kişinin');
    const yarim = { ...ornek, vasiTcNo: '', vasiYakinlik: '' };
    expect(istegeBagliMi(alan(d, 'vasiTcNo'), yarim)).toBe(false);
    expect(sorunlar(d, yarim)).toMatchObject({ vasiTcNo: expect.stringMatching(/T\.C\./), vasiYakinlik: expect.any(String) });
  });

  // KONU ve SONUÇ VE İSTEM seçilen sebebe göre; genel parantezler yalnızca sebep seçilmemişken (ve boş formda)
  const yazi = (o) => o.parcalar.map((p) => p.metin ?? `{${p.alan}}`).join('');
  const konuSonuc = (m) => ({
    konu: m.bolumler.find((b) => b.etiket === 'KONU').ogeler.map(yazi),
    sonuc: m.bolumler.find((b) => b.devam).ogeler.map(yazi),
  });

  it.each([
    ['m. 404 (küçük)', 0, 'Velâyet altında bulunmayan küçüğün vesayet altına alınması ve kendisine vasi atanması talebidir.', '{kisiAdSoyad} isimli küçüğün vesayet altına alınmasına ve kendisine vasi atanmasına,'],
    ['m. 405', 1, 'Kısıtlama ve vasi atanması talebidir.', '{kisiAdSoyad} isimli kişinin kısıtlanmasına ve kendisine vasi atanmasına,'],
    ['m. 406', 2, 'Kısıtlama ve vasi atanması talebidir.', '{kisiAdSoyad} isimli kişinin kısıtlanmasına ve kendisine vasi atanmasına,'],
    ['m. 407', 3, 'Kısıtlama ve vasi atanması talebidir.', '{kisiAdSoyad} isimli kişinin kısıtlanmasına ve kendisine vasi atanmasına,'],
    ['m. 408 (kendi isteği)', 4, 'Talep edenin kendi isteğiyle kısıtlanması ve kendisine vasi atanması talebidir.', 'Talep edenin kendi isteğiyle kısıtlanmasına ve kendisine vasi atanmasına,'],
  ])('sebep %s: KONU ve SONUÇ yalnızca o sebebin metni; genel parantez yok', (_, sira, konu, sonuc) => {
    const sebep = alan(d, 'sebep').secenekler[sira];
    const m = dilekceModeli(d, gorunurDegerler(d.alanlar, { ...ornek, sebep }), { bugun });
    const { konu: k, sonuc: s } = konuSonuc(m);
    expect(k).toEqual([konu]);
    expect(s[0]).toBe(sonuc);
    expect(s).toHaveLength(2); // ve "Gerekli görülmesi hâlinde ... arz ve talep ederim."
    expect(metin(m)).not.toMatch(/ergin için kısıtlama|ergin ise kısıtlanmasına/);
  });

  it('sebep seçilmemişse ve boş formda genel metin yazılır; sebebe özel satırlar ve seçim kutuları yok', () => {
    for (const m of [dilekceModeli(d, { ...ornek, sebep: '' }, { bugun }), dilekceModeli(d, {}, { bosForm: true })]) {
      const { konu, sonuc } = konuSonuc(m);
      expect(konu).toEqual(['Vesayet altına alma (ergin için kısıtlama) ve vasi atanması talebidir.']);
      expect(sonuc[0]).toBe('{kisiAdSoyad} isimli kişinin vesayet altına alınmasına (ergin ise kısıtlanmasına) ve kendisine vasi atanmasına,');
      expect(sonuc).toHaveLength(2);
    }
    const bos = dilekceModeli(d, {}, { bosForm: true });
    const ogeler = [...bos.bolumler.find((b) => b.etiket === 'KONU').ogeler, ...bos.bolumler.find((b) => b.devam).ogeler];
    expect(ogeler.some((o) => o.secim)).toBe(false);
  });

  it('akıl hastalığı sebebinde sağlık kurulu raporu delil ve ek olarak yazılır; küçükte yazılmaz', () => {
    expect(metin(dilekceModeli(d, degerleriBicimle(d, { ...ornek, sebep: S405 }), { bugun }))).toContain('Resmî sağlık kurulu raporu');
    expect(metin(dilekceModeli(d, degerleriBicimle(d, { ...ornek, sebep: S404 }), { bugun }))).not.toContain('sağlık kurulu raporu');
  });

  it('uzun açıklamayla da tek sayfa', async () => {
    const uzun = { ...ornek, sebepAciklama: `${ornek.sebepAciklama} `.repeat(2).trim() };
    const { sayfa, yazi } = await sayfaSayisi(d, uzun);
    expect(sayfa).toBe(1);
    expect(yazi).toContain('VESAYET İSTENEN');
  });
});

describe('kıymetli evrak (çek / senet) iptali', () => {
  const islem = islemBul('kiymetli-evrak');
  const d = islem.dilekce;
  const ornek = gercekciOrnekler['kiymetli-evrak'];
  const [CEK, BONO, POLICE] = alan(d, 'senetTuru').secenekler;

  it('adliye otomatik bulunmaz: bağlantı adliyeyi taşımaz, sayfa yardımcıyı ve ?adliye= değerini kullanmaz', () => {
    expect(adliyeOtomatikMi(islem)).toBe(false);
    expect(veri.islemler.filter((i) => !adliyeOtomatikMi(i)).map((i) => i.id)).toEqual(['kiymetli-evrak']);
    expect(dilekceBaglantisi(islem, { adliye: 'İstanbul Anadolu' })).toBe('dilekce.html?tur=kiymetli-evrak');
    // Dilekçe sayfası: yardımcı ancak adliye otomatikse çizilir; adres çubuğundan doldurma da aynı kontrolden geçer
    const sayfa = readFileSync('src/pages/dilekce.js', 'utf8');
    expect(sayfa).toContain("a.id === 'adliye' && adliyeOtomatikMi(islem) ? adliyeBulHtml() : ''");
    expect(sayfa).toMatch(/function adliyeBulKur\(\) \{\s*if \(!adliyeOtomatikMi\(islem\)\) return;/);
  });

  it('"Hangi mahkeme?" paragrafı TTK m. 5/4\'ü sade ve ihtiyatlı anlatır, ön büroya teyidi söyler', () => {
    const bloklar = islem.prosedur.bloklar;
    const html = bloklar[bloklar.findIndex((b) => b.metin === 'Hangi mahkeme?') + 1].html;
    expect(html).toContain('Kanun, asliye ticaret mahkemesi bulunmayan yerlerde ticari davalara asliye hukuk mahkemesinin bakacağını söyler (TTK m. 5/4).');
    expect(html).toContain('Çek ve senet iptalinde başvurunuzu hangi mahkemeye yapacağınızı adliyenin ön bürosundan teyit edin.');
    expect(html).not.toContain('görevsizlik kararı');
  });

  it('başlık asliye ticaret mahkemesine; talep ödeme yasağı ve iptali birlikte içerir', () => {
    const m = metin(dilekceModeli(d, degerleriBicimle(d, ornek), { bugun }));
    expect(d.mahkeme).toBe('ASLİYE TİCARET');
    expect(m).toContain("Senedin ödenmesinin yasaklanmasına (ödemeden men'ine) (TTK m. 757)");
    expect(m).toContain('iptaline karar verilmesini');
    expect(m).toContain('Senedi eline geçiren kişi bilinmemektedir.');
  });

  it('çekte düzenleme tarihi, bonoda muhatap sorulmaz; poliçede ikisi de sorulur', () => {
    expect(alanGizliMi(alan(d, 'duzenlemeTarihi'), { senetTuru: CEK })).toBe(true);
    expect(alanGizliMi(alan(d, 'muhatap'), { senetTuru: BONO })).toBe(true);
    expect(alanGizliMi(alan(d, 'duzenlemeTarihi'), { senetTuru: POLICE })).toBe(false);
    expect(alanGizliMi(alan(d, 'muhatap'), { senetTuru: POLICE })).toBe(false);
    expect(sorunlar(d, { ...ornek, senetTuru: CEK, duzenlemeTarihi: '' })).toEqual({});
    const bono = { ...ornek, senetTuru: BONO, duzenlemeTarihi: '2026-03-10', muhatap: 'unutulmuş değer' };
    expect(sorunlar(d, bono)).toEqual({});
    const m = metin(dilekceModeli(d, degerleriBicimle(d, gorunurDegerler(d.alanlar, bono)), { bugun }));
    expect(m).toContain('Senet bilgileri:');
    expect(m).not.toContain('unutulmuş değer');
    expect(m).not.toContain('Çek bilgileri:');
  });

  it('vade (çekte keşide) tarihi ileride olabilir ama düzenleme tarihinden önce olamaz; kaybolma tarihi ileride olamaz', () => {
    expect(sorunlar(d, { ...ornek, vadeTarihi: '2027-06-01' }).vadeTarihi).toBeUndefined();
    expect(sorunlar(d, { ...ornek, senetTuru: BONO, duzenlemeTarihi: '2026-03-10', vadeTarihi: '2026-03-01' }).vadeTarihi).toMatch(/düzenleme tarihinden önce olamaz/);
    expect(sorunlar(d, { ...ornek, kaybolmaTarihi: '2026-12-01' }).kaybolmaTarihi).toMatch(/ileri bir tarih olamaz/);
  });

  it('uzun anlatımla da tek sayfa', async () => {
    const { sayfa, yazi } = await sayfaSayisi(d, { ...ornek, olay: `${ornek.olay} `.repeat(2).trim() });
    expect(sayfa).toBe(1);
    expect(yazi).toContain("ASLİYE TİCARET MAHKEMESİ'NE");
  });
});

describe('gaiplik kararı', () => {
  const d = islemBul('gaiplik').dilekce;
  const ornek = gercekciOrnekler.gaiplik;
  const [TEHLIKE, HABER] = alan(d, 'durum').secenekler;
  const tarih = alan(d, 'olayTarihi');

  it('ölüm tehlikesinde en az 1 yıl, son haberde en az 5 yıl geçmiş olmalı (TMK m. 33)', () => {
    expect(sorunlar(d, { ...ornek, durum: TEHLIKE, olayTarihi: '2026-06-01' }).olayTarihi).toMatch(/bir yıl geçmemiş/);
    expect(sorunlar(d, { ...ornek, durum: TEHLIKE, olayTarihi: '2025-11-20' }).olayTarihi).toBeUndefined();
    expect(sorunlar(d, { ...ornek, durum: HABER, olayTarihi: '2023-01-01' }).olayTarihi).toMatch(/beş yıl geçmemiş/);
    expect(sorunlar(d, { ...ornek, durum: HABER, olayTarihi: '2021-11-20' }).olayTarihi).toBeUndefined();
  });

  it('süre dolmamışsa sorun engelleyicidir: PDF ve yazdırma için "yine de" seçeneği çıkmaz', () => {
    const v = { ...ornek, durum: HABER, olayTarihi: '2024-05-01' };
    expect(enAzGecmisDenetle(tarih, v, bugun)).toMatch(/beş yıl/);
    // Sayfa, engelleyici sorunu enAzGecmisDenetle ile ayırır ve "Yine de" düğmesini çizmez
    const sayfa = readFileSync('src/pages/dilekce.js', 'utf8');
    expect(sayfa).toContain('const engel = liste.some(({ a }) => enAzGecmisDenetle(a, v));');
    expect(sayfa).toMatch(/\$\{engel \? '' : `<button type="button" data-ozet="devam"/);
  });

  it('talep eden ile kaybolan kişi aynı T.C. numarasını taşıyamaz', () => {
    expect(sorunlar(d, { ...ornek, gaipTcNo: ornek.tcNo }).gaipTcNo).toMatch(/aynı olamaz/);
  });

  it('dilekçe seçilen duruma göre yazılır; gaip taraf olarak yer alır; tanık yoksa satırı düşer', () => {
    const haber = metin(dilekceModeli(d, degerleriBicimle(d, ornek), { bugun }));
    expect(haber).toContain('en son ');
    expect(haber).not.toContain('ölüm tehlikesi içinde kaybolmuştur');
    expect(dilekceModeli(d, degerleriBicimle(d, ornek), { bugun }).taraflar.map((t) => t.etiket)).toEqual(['TALEP EDEN', 'GAİP']);
    const tehlike = metin(dilekceModeli(d, degerleriBicimle(d, { ...ornek, durum: TEHLIKE, taniklar: '' }), { bugun }));
    expect(tehlike).toContain('ölüm tehlikesi içinde kaybolmuştur');
    expect(tehlike).not.toContain('tanıklar:');
  });

  it('uzun anlatımla da tek sayfa', async () => {
    const { sayfa, yazi } = await sayfaSayisi(d, { ...ornek, olay: `${ornek.olay} `.repeat(2).trim() });
    expect(sayfa).toBe(1);
    expect(yazi).toContain('GAİP');
  });
});

describe('vasiyetnamenin açılması', () => {
  const islem = islemBul('vasiyetname');
  const d = islem.dilekce;
  const ornek = gercekciOrnekler.vasiyetname;

  it('ölüm tarihi ileride olamaz', () => {
    expect(sorunlar(d, ornek)).toEqual({});
    expect(sorunlar(d, { ...ornek, olumTarihi: '2026-12-01' }).olumTarihi).toMatch(/ileri bir tarih olamaz/);
  });

  it('vasiyetname talep edendeyse aslı teslim edilir ve ek olarak yazılır; noterdeyse yazılmaz', () => {
    const bende = metin(dilekceModeli(d, degerleriBicimle(d, ornek), { bugun }));
    expect(bende).toContain('dilekçe ile birlikte mahkemenize teslim edilmektedir');
    expect(bende).toContain('Vasiyetnamenin aslı (teslim edilmek üzere)');
    const noterde = metin(dilekceModeli(d, degerleriBicimle(d, { ...ornek, nerede: 'noterde' }), { bugun }));
    expect(noterde).toContain('noterlikte saklanmaktadır');
    expect(noterde).not.toContain('Vasiyetnamenin aslı (teslim edilmek üzere)');
  });

  it('notta teslimin geçerliliğe bakılmaksızın zorunlu olduğu yazar (TMK m. 595)', () => {
    expect(d.not).toMatch(/geçerli olup olmadığına bakılmaksızın/);
    expect(d.not).toMatch(/TMK m\. 595/);
  });

  it('bilinen mirasçılar birden çok satır olarak yazılır ve PDF tek sayfa kalır', async () => {
    const bes = [1, 2, 3, 4, 5].map((n) => `Mirasçı ${n} Yılmazoğlu (çocuğu), Caferağa Mahallesi Moda Caddesi No: ${n} Kadıköy / İstanbul`).join('\n');
    const { sayfa, yazi } = await sayfaSayisi(d, { ...ornek, mirascilar: bes, bulunus: `${ornek.bulunus} `.repeat(2).trim() });
    expect(sayfa).toBe(1);
    for (const n of [1, 3, 5]) expect(yazi).toContain(`Mirasçı ${n} Yılmazoğlu`);
  });

  it('veraset ve vasiyetname bölümleri birbirine bağlanır', () => {
    const veraset = islemBul('veraset');
    const html = (i) => JSON.stringify(i.prosedur.bloklar);
    expect(html(veraset)).toContain(`href=\\"#${islem.bolumId}\\"`);
    expect(html(islem)).toContain(`href=\\"#${veraset.bolumId}\\"`);
    expect(JSON.stringify(veraset.prosedur.bloklar)).toMatch(/TMK m\. 598/);
  });
});
