import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import iller from '../src/data/il-ilce.json';
import tapu from '../src/data/tapu-mudurlukleri.json';
import veri from '../src/data/islemler.json';
import { tapuAdiDogrula, tapuBul } from '../src/lib/tapu.js';
import { basvuruBloklari, ePostaHtml, tapuKutusu } from '../src/lib/bloklar.js';
import { dilekceBaglantisi } from '../src/lib/dilekce-baglantisi.js';
import { degerleriBicimle, dilekceModeli } from '../src/lib/dilekce-model.js';
import { dilekcePdf } from '../src/lib/pdf.js';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { resmiAd, uret } from '../scripts/tapu-uret.mjs';
import { gercekciOrnekler } from './dilekce-ornekleri.js';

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

  it('81 ilin her biri bir bölge müdürlüğüne, her ilçesi bir iletişim kaydına bağlı', () => {
    for (const il of iller) {
      const b = tapu.iller[il.plaka];
      expect(b?.bolge[0], il.ad).toMatch(/Bölge Müdürlüğü$/);
      expect(b.bolge[1], il.ad).toMatch(/^[a-z-]+-bm$/);
      expect(Object.keys(b.ilceler).sort(), il.ad).toEqual([...il.ilceler].sort());
    }
  });

  it.each([
    ['Ankara', 'Akyurt', 'Akyurt Tapu Müdürlüğü', 'ankara-bm'],
    ['Bolu', 'Merkez', 'Bolu Tapu Müdürlüğü', 'ankara-bm'],
    ['Trabzon', 'Hayrat', 'Hayrat Tapu Müdürlüğü', 'trabzon-bm'],
    ['Malatya', 'Hekimhan', 'Hekimhan Tapu Müdürlüğü', 'elazig-bm'],
    // Aynı adlı iki ilçe: TKGM adları il ile ayırır, bu ayrım korunur
    ['Burdur', 'Kemer', 'Burdur/Kemer Tapu Müdürlüğü', 'antalya-bm'],
    ['Antalya', 'Kemer', 'Kemer/Antalya Tapu Müdürlüğü', 'antalya-bm'],
    ['Zonguldak', 'Ereğli', 'Kdz. Ereğli Tapu Müdürlüğü', 'kastamonu-bm'],
    ['Konya', 'Ereğli', 'Ereğli Tapu Müdürlüğü', 'konya-bm'],
  ])('%s / %s → %s (%s)', (il, ilce, ad, slug) => {
    const t = bul(il, ilce);
    expect(t.ad).toBe(ad);
    expect(t.liste).toBe(`https://www.tkgm.gov.tr/${slug}/bagli-mudurlukler`);
  });
});

describe('Tapu müdürlüğü iletişim bilgisi: şüpheli alanlar gizlenir', () => {
  it('sorunsuz kayıt: adres, telefon ve e-posta TKGM listesindeki gibi', () => {
    expect(bul('Ankara', 'Akyurt')).toMatchObject({ adres: 'Hükümet Konağı', telefon: '312 551 2756', ePosta: 'akyurt-tsm@tkgm.gov.tr', gizlenen: [] });
  });

  it.each([
    ['Malatya', 'Akçadağ', ['telefon']], // 40 müdürlükte ortak "(424) 2801204-2801205"
    ['Tunceli', 'Pertek', ['telefon']],
    ['Malatya', 'Hekimhan', ['adres', 'telefon']], // TKGM'de il alanı "ELAZIĞ"
    ['Bingöl', 'Karlıova', ['adres', 'telefon']],
    ['Tokat', 'Sulusaray', ['telefon']], // alan kodu (346) Tokat'taki başka hiçbir kayıtta yok
    ['Burdur', 'Kemer', ['ePosta']], // burdur-tsm@ iki kayıtta ortak
    ['Burdur', 'Merkez', ['ePosta']],
    ['Tekirdağ', 'Kapaklı', ['ePosta']], // cerkezkoy-tsm@ iki kayıtta ortak
    ['Yozgat', 'Boğazlıyan', ['ePosta']], // sonuna "yazdır" eklenmiş
    ['Konya', 'Bozkır', ['ePosta']], // tkgm.gov.tr dışı adres
    ['Kahramanmaraş', 'Onikişubat', ['ePosta']], // Türkçe karakterli adres
  ])('%s / %s: gizlenen %j', (il, ilce, gizlenen) => {
    const t = bul(il, ilce);
    expect(t.gizlenen).toEqual(gizlenen);
    for (const a of gizlenen) expect(t[a]).toBeNull();
  });

  it('aynı binadaki iki müdürlüğün ortak telefonu gizlenmez (Denizli: Merkezefendi ve Pamukkale)', () => {
    expect(bul('Denizli', 'Pamukkale').telefon).toBe('0258 280 1648');
    expect(bul('Denizli', 'Merkezefendi').telefon).toBe('0258 280 1648');
  });

  it('gösterilen hiçbir telefon farklı illerde geçmiyor; gösterilen e-postalar biçimce doğru ve tekil', () => {
    const telefonIlleri = new Map();
    const epostalar = [];
    for (const il of iller)
      for (const [, , telefon, ePosta] of Object.values(tapu.iller[il.plaka].ilceler)) {
        if (telefon) telefonIlleri.set(telefon, new Set([...(telefonIlleri.get(telefon) ?? []), il.ad]));
        if (ePosta) epostalar.push(ePosta);
      }
    for (const [telefon, iller_] of telefonIlleri) expect(iller_.size, telefon).toBe(1);
    for (const e of epostalar) expect(e).toMatch(/^[a-z0-9._-]+@tkgm\.gov\.tr$/i);
    expect(new Set(epostalar).size).toBe(epostalar.length);
  });

  it('kutu: bilgiler ve kaynak notu; gizlenen alan için resmî listeye yönlendiren not', () => {
    const tam = tapuKutusu(bul('Ankara', 'Akyurt'), tapu.kaynak);
    expect(tam).toContain('Akyurt Tapu Müdürlüğü');
    expect(tam).toContain('312 551 2756');
    expect(tam).toContain('href="mailto:akyurt-tsm@tkgm.gov.tr"');
    expect(tam).toContain('href="https://www.tkgm.gov.tr/ankara-bm/bagli-mudurlukler"');
    expect(tam).toContain(`Kaynak: TKGM Bağlı Müdürlükler listesi (${tapu.kaynak.tarih})`);
    expect(tam).not.toContain('tutarsız');

    const eksik = tapuKutusu(bul('Malatya', 'Hekimhan'), tapu.kaynak);
    expect(eksik).toContain('Bu müdürlüğün adresi ve telefonu TKGM listesinde tutarsız göründüğü için');
    expect(eksik).not.toContain('2801204');
    expect(eksik).toContain('hekimhan-tsm@tkgm.gov.tr');
  });

  it('e-posta dar ekranda kelimenin ortasından bölünmez: yalnızca @ işaretinden bölünebilir', () => {
    expect(ePostaHtml('hayrat-tsm@tkgm.gov.tr')).toBe('<span class="whitespace-nowrap">hayrat-tsm</span><wbr><span class="whitespace-nowrap">@tkgm.gov.tr</span>');
    const kutu = tapuKutusu(bul('Trabzon', 'Hayrat'), tapu.kaynak);
    expect(kutu).toContain('href="mailto:hayrat-tsm@tkgm.gov.tr"');
    expect(kutu.match(/<dd[^>]*>(?:(?!<\/dd>).)*mailto:/s)[0]).not.toContain('break-words');
  });

  it('"tapu" bloğu yalnızca tapu bilgisi verilince kutu üretir', () => {
    expect(basvuruBloklari([{ tip: 'tapu' }], 'Akyurt / Ankara')).toBe('');
    expect(basvuruBloklari([{ tip: 'tapu' }], 'Akyurt / Ankara', null, null, { bilgi: bul('Ankara', 'Akyurt'), kaynak: tapu.kaynak })).toContain('Akyurt Tapu Müdürlüğü');
  });
});

describe('Tapu müdürlüğü adı: TKGM listesindeki ad, otomatik doldurma', () => {
  const { eslesmeler } = uret();

  it('973 ilçenin her birinde bulunan ad, TKGM listesindeki adla aynı (yalnızca BÜYÜK harfle yazılmışsa harf büyüklüğü düzeltilir)', () => {
    expect(eslesmeler).toHaveLength(973);
    const buyuk = (s) => s.toLocaleUpperCase('tr-TR');
    for (const { plaka, ilce, tkgmAdi } of eslesmeler) {
      const il = iller.find((x) => x.plaka === plaka);
      const { ad } = tapuBul(tapu, plaka, ilce, il.ad);
      expect(buyuk(ad), `${il.ad}/${ilce}`).toBe(buyuk(tkgmAdi.trim()));
      // TKGM'de karışık harfle yazılmış adlar hiç değişmeden kullanılır
      if (tkgmAdi !== buyuk(tkgmAdi)) expect(ad, `${il.ad}/${ilce}`).toBe(tkgmAdi.trim());
      expect(ad).toMatch(/ Tapu Müdürlüğü$/);
      // Adres çubuğundan gelen bu ad kabul edilir
      expect(tapuAdiDogrula(tapu, ad)).toBe(ad);
    }
  });

  it('harf büyüklüğü düzeltmesi Türkçe kurala uyar', () => {
    expect(resmiAd('HAYRAT TAPU MÜDÜRLÜĞÜ')).toBe('Hayrat Tapu Müdürlüğü');
    expect(resmiAd('İMAMOĞLU TAPU MÜDÜRLÜĞÜ')).toBe('İmamoğlu Tapu Müdürlüğü');
    expect(resmiAd('KDZ. EREĞLİ TAPU MÜDÜRLÜĞÜ')).toBe('Kdz. Ereğli Tapu Müdürlüğü');
    expect(resmiAd('BURDUR/KEMER TAPU MÜDÜRLÜĞÜ')).toBe('Burdur/Kemer Tapu Müdürlüğü');
    expect(resmiAd('Çamlıdere Tapu Müdürlüğü')).toBe('Çamlıdere Tapu Müdürlüğü');
  });

  it.each([
    ['listede olmayan ad', 'Uydurma Tapu Müdürlüğü'],
    ['ilçe adı tek başına', 'Hayrat'],
    ['HTML', '<img src=x onerror=alert(1)> Tapu Müdürlüğü'],
    ['çok uzun', 'A'.repeat(200)],
    ['boş', ''],
    ['eksik parametre', null],
  ])('adres çubuğundan gelen geçersiz değer reddedilir: %s', (_, deger) => {
    expect(tapuAdiDogrula(tapu, deger)).toBeNull();
  });

  it('harf büyüklüğü ve fazla boşluk farklı olsa da listedeki yazılış döner', () => {
    expect(tapuAdiDogrula(tapu, '  hayrat   TAPU müdürlüğü ')).toBe('Hayrat Tapu Müdürlüğü');
  });

  it('işlem penceresindeki bağlantı tapu müdürlüğünü yalnızca tapu dilekçesine ekler; değer dilekçede doğrulanıp geri okunur', () => {
    const tapuIslemi = veri.islemler.find((i) => i.id === 'tapu');
    const ad = bul('Trabzon', 'Hayrat').ad;
    const adres = new URL(dilekceBaglantisi(tapuIslemi, { adliye: 'Of', tapu: ad }), 'https://ornek.test/');
    expect(adres.pathname).toBe('/dilekce.html');
    expect(adres.searchParams.get('tur')).toBe('tapu');
    expect(adres.searchParams.get('adliye')).toBe('Of');
    expect(tapuAdiDogrula(tapu, adres.searchParams.get('tapu'))).toBe('Hayrat Tapu Müdürlüğü');
    for (const i of veri.islemler.filter((x) => x.id !== 'tapu')) {
      expect(new URL(dilekceBaglantisi(i, { adliye: 'Of', tapu: ad }), 'https://ornek.test/').searchParams.has('tapu'), i.id).toBe(false);
    }
  });

  it("tapu dilekçesinin PDF'inde DAVALI satırında TKGM'deki müdürlük adı yazar", async () => {
    const d = veri.islemler.find((i) => i.id === 'tapu').dilekce;
    const degerler = degerleriBicimle(d, { ...gercekciOrnekler.tapu, tapuMudurlugu: bul('Antalya', 'Kemer').ad });
    const bayt = await dilekcePdf(dilekceModeli(d, degerler, { bugun: new Date(2026, 10, 20) }), {
      fontNormal: readFileSync('src/assets/fonts/LiberationSerif-Regular.ttf'),
      fontKalin: readFileSync('src/assets/fonts/LiberationSerif-Bold.ttf'),
      alanlar: d.alanlar,
      degerler,
    });
    const pdf = await getDocument({ data: new Uint8Array(bayt), useSystemFonts: false, disableFontFace: true }).promise;
    const icerik = await (await pdf.getPage(1)).getTextContent();
    const metin = icerik.items.map((x) => x.str + (x.hasEOL ? '\n' : '')).join('').replace(/[ \t]+/g, ' ');
    expect(metin).toMatch(/DAVALI\s*:\s*Kemer\/Antalya Tapu Müdürlüğü/);
  });
});
