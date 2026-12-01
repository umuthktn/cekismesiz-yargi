// Adliye bekçisi (scripts/lib/adliye-bekci.mjs) ve HSK/ACM indiricisi (scripts/lib/adliye-kaynak.mjs): ağ kullanmadan.
// "Güncel" kaynaklar sahte indirme fonksiyonundan gelir; HSK PDF'i testte pdf-lib ile üretilir.
import { readFileSync } from 'node:fs';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it, vi } from 'vitest';
import { uret } from '../scripts/adliye-uret.mjs';
import { adliyeBekcisi, adliyeTabani } from '../scripts/lib/adliye-bekci.mjs';
import { ACM_SAYFA, HSK_SAYFA, acmMetni, adliyeKaynaklariniIndir, pdfSatirlari, rehberBaglantisi, rehberMetni, satirlariDenetle } from '../scripts/lib/adliye-kaynak.mjs';
import { RAPOR_SINIRI } from '../scripts/lib/bekci-rapor.mjs';

const SIMDI = new Date('2026-12-03T05:23:00Z');
const GERCEK = adliyeTabani('.');

// ---- Sahte, küçük bir yargı çevresi
const iller = [
  { plaka: '01', ad: 'Adana', ilceler: ['Feke', 'Karataş', 'Kozan', 'Saimbeyli', 'Seyhan'] },
  { plaka: '42', ad: 'Konya', ilceler: ['Akören', 'Altınekin', 'Çumra', 'Ereğli', 'Hadim', 'Ilgın', 'Karapınar', 'Kulu', 'Meram', 'Selçuklu'] },
];
const HSK = [
  '@Adana',
  '#Adana:Adana,Karataş,Seyhan>Adana',
  '#Kozan:Kozan,Feke,Saimbeyli>Feke',
  '@Konya',
  '#Konya:Konya,Çumra,Hadim,Ilgın,Kulu,Akören>Konya,Altınekin>Konya,Meram>Konya,Selçuklu>Konya',
  '#Ereğli (Konya):Ereğli (Konya),Karapınar',
].join('\n');
const ACM = ['ADANA=adana', 'EREĞLİ=eregli', 'KONYA=konya', 'KOZAN=kozan', ...Array.from({ length: 8 }, (_, i) => `BAŞKA ${i}=baska${i}`)].join('\n');
const taban = { iller, hsk: HSK, acm: ACM, veri: { kaynak: { tarih: '21.10.2026' }, iller: uret({ hsk: HSK, acm: ACM, iller }).sonuc } };

async function calistir({ hsk = HSK, acm = ACM, tarih = '21.10.2026' } = {}, ek = {}) {
  const once = JSON.stringify(taban);
  const indir = vi.fn(async () => {
    if (hsk instanceof Error) throw hsk;
    return { hsk: { metin: hsk, tarih, adres: 'https://www.hsk.gov.tr/Eklentiler/sahte.pdf' }, acm: { metin: acm } };
  });
  const s = await adliyeBekcisi({ taban, indir, simdi: SIMDI, ...ek });
  expect(JSON.stringify(taban), 'taban değişmez').toBe(once);
  return s;
}
const degistir = (metin, ...ciftler) => ciftler.reduce((m, [a, b]) => {
  if (!m.includes(a)) throw new Error(`Testte aranan metin yok: ${a}`);
  return m.replace(a, b);
}, metin);

describe('değişiklik yok → 0', () => {
  it('güncel kaynaktan üretilen eşleme sitedekiyle aynı', async () => {
    const s = await calistir();
    expect([s.sonuc, s.cikis, s.hatalar, s.satirlar]).toEqual(['ayni', 0, [], []]);
    expect(s.rapor).toMatch(/^<!-- bekci-sonuc: ayni -->\n# Adliye bekçisi raporu\n/);
    expect(s.rapor).toContain('3 Aralık 2026');
    expect(s.rapor).toContain('15 ilçenin hepsi sitedeki veriyle aynı');
  });

  it('yalnızca rehberin tarihi veya satırların sırası değiştiyse ses çıkarmaz; iki tarih de raporda', async () => {
    const s = await calistir({ hsk: degistir(HSK, ['Kozan,Feke,', 'Feke,Kozan,']), tarih: '15.02.2027' });
    expect(s.cikis).toBe(0);
    expect(s.rapor).toContain('HSK Adli Yargı Rehberi 21.10.2026. Güncel rehber: 15.02.2027');
  });

  it('gerçek veri: kayıtlı kaynaklar sitedeki veriyle karşılaştırılınca değişiklik yok', async () => {
    const s = await adliyeBekcisi({ kok: '.', indir: async () => ({ hsk: { metin: GERCEK.hsk, tarih: null, adres: HSK_SAYFA }, acm: { metin: GERCEK.acm } }), simdi: SIMDI });
    expect([s.cikis, s.satirlar]).toEqual([0, []]);
    expect(s.rapor).toContain('973 ilçenin hepsi');
    expect(s.rapor).toContain('tarihi belirlenemedi');
  });
});

describe('önemli değişiklik → 1', () => {
  it('ilçenin adliyesi değişti: "Saimbeyli: Feke → Kozan"', async () => {
    const s = await calistir({ hsk: degistir(HSK, ['Saimbeyli>Feke', 'Saimbeyli>Kozan']) });
    expect([s.sonuc, s.cikis]).toEqual(['degisti', 1]);
    expect(s.satirlar).toEqual(['Saimbeyli (Adana): Feke → Kozan']);
    expect(s.rapor).toMatch(/^<!-- bekci-sonuc: degisti -->/);
    expect(s.rapor).toContain('## Önemli: ilçenin bağlı olduğu adliye değişti (1)\n\n- Saimbeyli (Adana): Feke → Kozan\n');
    expect(s.rapor).toContain('1 önemli değişiklik, 0 bilgi');
    expect(s.rapor).not.toContain('## Bilgi');
  });

  it('adliye kapandı / açıldı: kendi adliyesi olma durumu yazar', async () => {
    const kapandi = await calistir({ hsk: degistir(HSK, ['Feke,Saimbeyli>Feke', 'Feke>Kozan,Saimbeyli>Kozan']) });
    expect(kapandi.satirlar).toEqual(['Feke (Adana): Feke (kendi adliyesi) → Kozan', 'Saimbeyli (Adana): Feke → Kozan']);
    const acildi = await calistir({ hsk: degistir(HSK, ['Akören>Konya', 'Akören']) });
    expect(acildi.satirlar).toEqual(['Akören (Konya): Konya → Akören (kendi adliyesi)']);
  });

  it('adliyenin adı aynı kalıp yalnızca "kendi adliyesi" durumu değişse de önemli', async () => {
    const veri = structuredClone(taban.veri);
    veri.iller['01'].Kozan[3] = 0;
    const s = await calistir({}, { taban: { ...taban, veri } });
    expect(s.fark.degisen).toEqual(['Kozan (Adana): Kozan → Kozan (kendi adliyesi)']);
  });

  it('adliye başka ildeyse il de yazar', async () => {
    const s = await calistir({ hsk: degistir(HSK, ['Saimbeyli>Feke', 'Saimbeyli>Ereğli (Konya)']) });
    expect(s.satirlar).toEqual(['Saimbeyli (Adana): Feke (Adana) → Ereğli (Konya)']);
  });

  it('rehbere yeni giren ilçe', async () => {
    const s = await calistir({ hsk: degistir(HSK, ['Selçuklu>Konya', 'Selçuklu>Konya,Yenikent>Kulu']) });
    expect(s.cikis).toBe(1);
    expect(s.fark.yeni).toEqual(['Yenikent (Konya): rehberde yeni, sitedeki ilçe listesinde karşılığı yok (bağlı olduğu adliye Kulu)']);
    expect(s.rapor).toContain('## Önemli: rehbere yeni giren yerler (1)');
  });

  it('rehberden kalkan ilçe', async () => {
    const s = await calistir({ hsk: degistir(HSK, [',Meram>Konya', '']) });
    expect(s.cikis).toBe(1);
    expect(s.fark.kalkan).toEqual(['Meram (Konya): rehberde artık yok (kaldırılmış veya adı değişmiş)']);
  });

  it('adı değişen ilçe hem kalkan hem yeni olarak görünür; iki kez geçen ilçe belirsizdir', async () => {
    const ad = await calistir({ hsk: degistir(HSK, ['Meram>Konya', 'Yeni Meram>Konya']) });
    expect([ad.fark.kalkan.length, ad.fark.yeni.length]).toEqual([1, 1]);
    const iki = await calistir({ hsk: degistir(HSK, ['Meram>Konya', 'Meram>Konya,Meram>Kulu']) });
    expect(iki.fark.kalkan).toEqual(['Meram (Konya): rehberde 2 kez geçiyor, hangisi olduğu belirsiz']);
  });

  it('il merkezinin satırı kalkarsa da yazar', async () => {
    const s = await calistir({ hsk: degistir(HSK, ['#Kozan:Kozan', '#Kozan:Merkezköy,Kozan']) });
    expect(s.fark.yeni[0]).toMatch(/^Merkezköy \(Adana\): .*kendi adliyesi faal/);
    const eski = { ...taban, hsk: degistir(HSK, ['#Kozan:Kozan', '#Kozan:Merkezköy,Kozan']) };
    const s2 = await calistir({}, { taban: eski });
    expect(s2.fark.kalkan).toEqual(['Merkezköy (Adana): rehberdeki bu satır kalkmış (sitede ilçe olarak kullanılmıyordu)']);
  });

  it('rapor sınırına sığar; sığmayan satır sayısı yazar', async () => {
    const hepsi = GERCEK.hsk.replace(/>[^,\n]+/g, '>Adana');
    const s = await adliyeBekcisi({ kok: '.', indir: async () => ({ hsk: { metin: hepsi, tarih: null, adres: HSK_SAYFA }, acm: { metin: GERCEK.acm } }), simdi: SIMDI, sinir: 4000 });
    expect(s.cikis).toBe(1);
    expect(s.rapor.length).toBeLessThanOrEqual(4000);
    expect(s.rapor).toMatch(/\d+ satır rapor sınırına sığmadı; tamamı için: `npm run bekci:adliye`/);
    expect(RAPOR_SINIRI).toBeLessThan(65_536);
  });
});

describe('bilgi: adliye sitesi bağlantısı', () => {
  it('site değişti, eklendi veya kalktı: ilçeleriyle birlikte, önemli sayılmadan', async () => {
    const s = await calistir({ acm: degistir(ACM, ['KOZAN=kozan', 'KOZAN=kozanadliyesi']) });
    expect([s.sonuc, s.cikis]).toEqual(['degisti', 1]);
    expect(s.satirlar).toEqual([
      'Feke Adliyesi (Adana): kozan.adalet.gov.tr → kozanadliyesi.adalet.gov.tr (2 ilçe: Feke, Saimbeyli)',
      'Kozan Adliyesi (Adana): kozan.adalet.gov.tr → kozanadliyesi.adalet.gov.tr (1 ilçe: Kozan)',
    ]);
    expect(s.rapor).toContain('0 önemli değişiklik, 2 bilgi');
    const kalkti = await calistir({ acm: degistir(ACM, ['KOZAN=kozan\n', '']) });
    expect(kalkti.fark.site[0]).toContain('kozan.adalet.gov.tr → bağlantı yok');
  });

  it('adliyesi değişen ilçenin sitesi ayrıca yazılmaz', async () => {
    const s = await calistir({ hsk: degistir(HSK, ['Saimbeyli>Feke', 'Saimbeyli>Karataş']) });
    expect(s.fark.site).toEqual([]);
    expect(s.fark.degisen).toHaveLength(1);
  });
});

describe('hata → 2 (hiçbir zaman "değişti" değil)', () => {
  it('kaynak indirilemedi', async () => {
    const s = await calistir({ hsk: new Error('HSK rehberi (PDF): HTTP 503') });
    expect([s.sonuc, s.cikis, s.satirlar]).toEqual(['hata', 2, []]);
    expect(s.hatalar).toEqual(['HSK rehberi (PDF): HTTP 503']);
    expect(s.rapor).toMatch(/^<!-- bekci-sonuc: hata -->/);
    expect(s.rapor).toContain('kaynakta bir şeyin değiştiği anlamına gelmez');
    expect(s.rapor).toContain('npm run bekci:adliye');
  });

  it.each([
    ['rehber eksik inmiş', { hsk: HSK.split('\n').slice(0, 4).join('\n') }, /^HSK rehberi: güncel listede 6 satır, kayıtlı listede 17/],
    ['site listesi eksik', { acm: ACM.split('\n').slice(0, 5).join('\n') }, /^ACM site listesi: güncel listede 5 adliye, kayıtlı listede 12/],
    ['bağlı olunan adliye faal değil', { hsk: degistir(HSK, ['Saimbeyli>Feke', 'Saimbeyli>Olmayan']) }, /Bağlı adliye faal listesinde yok: Olmayan/],
    ['biçim bozuk', { hsk: `${HSK}\nBakım çalışması` }, /Tanınmayan satır/],
  ])('%s', async (_, guncel, beklenen) => {
    const s = await calistir(guncel);
    expect(s.cikis).toBe(2);
    expect(s.hatalar[0]).toMatch(beklenen);
    expect(s.satirlar).toEqual([]);
  });
});

// ---- İndirici: HSK sayfası, PDF, ACM sayfası

const SUTUN_X = { sira: 49.5, mahal: 112, bolge: 170.5, teskilat: 207, durum: 273, bagli: 360, acm: 447, il: 534 };
const font = readFileSync('src/assets/fonts/LiberationSerif-Regular.ttf');

/** HSK'nın PDF'ine benzeyen sahte PDF: satırlar [{ mahal, bagli, acm, il, durum? }] */
async function sahtePdf(satirlar, { baslik = 'Adli Rehber_21.10.2026.xlsx', sutunAdi = {}, altYazi = '- Hâkimler ve Savcılar Kurulu -', ekYazi } = {}) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(baslik);
  const f = await pdf.embedFont(font, { subset: true });
  const SAYFADA = 42;
  for (let bas = 0; bas < satirlar.length; bas += SAYFADA) {
    const sayfa = pdf.addPage([595.32, 841.92]);
    const yaz = (metin, x, y) => metin && sayfa.drawText(metin, { x: x - f.widthOfTextAtSize(metin, 8) / 2, y, size: 8, font: f });
    yaz('ADLİ YARGI REHBER', 109, 810);
    const adlar = { sira: 'Sıra No', mahal: 'Mahal / İlçe', bolge: 'Bölge', teskilat: 'Teşkilatı', durum: 'Faaliyet Durumu', acm: 'ACM', il: 'İli', ...sutunAdi };
    for (const [k, ad] of Object.entries(adlar)) yaz(ad, SUTUN_X[k], 771);
    yaz(sutunAdi.bagli ?? 'İlçenin Bağlı Olduğu', SUTUN_X.bagli, 776);
    yaz('Adliye', SUTUN_X.bagli, 765);
    satirlar.slice(bas, bas + SAYFADA).forEach((s, i) => {
      const y = 751 - i * 17;
      const iki = s.mahal.length > 20 && s.mahal.includes(' ('); // uzun ad iki satıra taşar
      const hucreler = { sira: String(s.sira ?? bas + i + 1), bolge: s.bagli ? '' : '3', teskilat: s.bagli ? '' : 'Mülhakat', durum: s.durum ?? (s.bagli ? 'Birleştirildi' : 'Faal'), bagli: s.bagli, acm: s.acm, il: s.il };
      for (const [k, v] of Object.entries(hucreler)) yaz(v, SUTUN_X[k], k === 'bagli' ? y - 1 : y);
      if (iki) s.mahal.split(/ (?=\()/).forEach((p, j) => yaz(p, SUTUN_X.mahal, y + 5.5 - j * 11));
      else yaz(s.mahal, SUTUN_X.mahal, y);
    });
    yaz(altYazi, 297, 12);
    yaz(`${bas / SAYFADA + 1} / 24`, 529, 12);
    if (ekYazi) yaz(ekYazi, 297, 40);
  }
  return pdf.save();
}

/** Kayıtlı metin → satırlar */
function satirlaraCevir(metin) {
  const satirlar = [];
  let il;
  for (const s of metin.split('\n')) {
    if (s.startsWith('@')) il = s.slice(1);
    else {
      const i = s.indexOf(':');
      for (const p of s.slice(i + 1).split(',')) satirlar.push({ il, acm: s.slice(1, i), mahal: p.split('>')[0], bagli: p.split('>')[1] ?? '' });
    }
  }
  return satirlar;
}

const hskHtml = (href = '/Eklentiler/221020261449adli-rehber-21102026pdf.pdf') =>
  `<p><a href=${href} target=_blank><strong>Ağır Ceza Merkezleri</strong></a>&nbsp;<a href=/Eklentiler/190620261402cumhuriyet-bassavciliklaripdf.pdf><strong>Cumhuriyet Başsavcılıkları</strong></a><a href=/Eklentiler/281120241137cumhuriyet-bassavciliklaripdf.pdf>&nbsp;</a><a href=/Eklentiler/180920261016idari-rehberpdf.pdf>İdari Yargı Merkezleri</a>`;
const acmKart = (ad, altalan, tur = '<span>ADLİYESİ</span>') => `<a href="https://${altalan}.adalet.gov.tr" target="_blank" class="ab-announcement"><div><h6 class=" text-primary">\n ${ad} ${tur}\n</h6></div></a>`;
const acmHtml = (metin) => `<a href="https://aloadalet.adalet.gov.tr/">135</a>${metin.split('\n').map((s) => acmKart(...s.split('='))).join('\n')}`;

describe('HSK indiricisi', () => {
  it('1004 satırlık, HSK biçiminde bir PDF\'ten kayıtlı metin birebir üretilir (iki satıra taşan adlar dahil)', async () => {
    const satirlar = satirlaraCevir(GERCEK.hsk);
    expect(satirlar).toHaveLength(1004);
    expect(satirlar.some((s) => s.mahal.length > 20)).toBe(true);
    const pdf = await sahtePdf(satirlar);
    const istekler = [];
    const al = async (ad, adres, { bicim } = {}) => {
      istekler.push([adres, bicim]);
      if (adres === HSK_SAYFA) return hskHtml();
      if (adres === ACM_SAYFA) return acmHtml(GERCEK.acm);
      return Buffer.from(pdf);
    };
    const s = await adliyeKaynaklariniIndir({ al });
    expect(s.hsk.metin).toBe(GERCEK.hsk);
    expect(s.acm.metin).toBe(GERCEK.acm);
    expect(s.hsk).toMatchObject({ tarih: '21.10.2026', satirSayisi: 1004, adres: 'https://www.hsk.gov.tr/Eklentiler/221020261449adli-rehber-21102026pdf.pdf' });
    expect(istekler).toEqual([[HSK_SAYFA, undefined], [s.hsk.adres, 'bayt'], [ACM_SAYFA, undefined]]);
  }, 30_000);

  it('rehber bağlantısı: adından veya yazısından bulunur, tarihi adından okunur', () => {
    expect(rehberBaglantisi(hskHtml())).toEqual({ adres: 'https://www.hsk.gov.tr/Eklentiler/221020261449adli-rehber-21102026pdf.pdf', tarih: '21.10.2026' });
    expect(rehberBaglantisi(hskHtml('"/Eklentiler/150220271000yeni-liste.pdf"'))).toEqual({ adres: 'https://www.hsk.gov.tr/Eklentiler/150220271000yeni-liste.pdf', tarih: null });
    expect(rehberBaglantisi('<a href="/Eklentiler/adli-yargi-rehberi-15022027.pdf">Liste</a>').tarih).toBe('15.02.2027');
  });

  it.each([
    ['bağlantı yok', '<a href="/x.pdf">Başka</a>', 'bulunamadı'],
    ['iki ayrı bağlantı', `${hskHtml()}<a href="/Eklentiler/adli-rehber-01012027.pdf">Eski</a>`, 'belirsiz'],
    ['başka siteye giden bağlantı', '<a href="https://ornek.test/adli-rehber-21102026.pdf">x</a>', 'başka bir siteye'],
  ])('rehber bağlantısı, hata: %s', (_, html, beklenen) => expect(() => rehberBaglantisi(html)).toThrow(beklenen));

  const kucuk = satirlaraCevir(HSK);
  it.each([
    ['sütun adı değişmiş', kucuk, { sutunAdi: { acm: 'Ağır Ceza' } }, '"ACM" sütunu bulunamadı'],
    ['tablo başlığı yok', kucuk, { sutunAdi: { sira: 'No' } }, 'tablo başlığı bulunamadı'],
    ['sıra atlamış', kucuk.map((s, i) => ({ ...s, sira: i > 3 ? i + 2 : i + 1 })), {}, 'sıra numarası 6; satır kayması var'],
    ['tanınmayan faaliyet durumu', kucuk.map((s, i) => (i === 2 ? { ...s, durum: 'Askıda' } : s)), {}, 'tanınmayan faaliyet durumu "Askıda"'],
    ['faal ama bağlı adliyesi yazılı', kucuk.map((s) => ({ ...s, durum: 'Faal' })), {}, 'durumu "Faal", bağlı olduğu adliye "Adana"'],
    ['kapalı ama bağlı adliyesi boş', kucuk.map((s) => ({ ...s, durum: 'Birleştirildi' })), {}, 'durumu "Birleştirildi", bağlı olduğu adliye "boş"'],
    ['mahal boş', kucuk.map((s, i) => (i === 1 ? { ...s, mahal: '' } : s)), {}, '"Mahal / İlçe" boş'],
    ['tabloya ait olmayan yazı', kucuk, { ekYazi: 'Taslaktır' }, 'hiçbir satıra ait olmayan yazı "Taslaktır"'],
    ['biçimi bozan işaret', kucuk.map((s, i) => (i === 1 ? { ...s, mahal: 'A,B' } : s)), {}, 'beklenmeyen bir işaret'],
  ])('PDF, tahmin yürütmek yerine hata: %s', async (_, satirlar, secenek, beklenen) => {
    const pdf = await sahtePdf(satirlar, secenek);
    await expect(pdfSatirlari(pdf, 1)).rejects.toThrow(beklenen);
  });

  it('eksik inmiş PDF hatadır; tarih PDF adından okunur, yoksa null', async () => {
    await expect(pdfSatirlari(await sahtePdf(kucuk))).rejects.toThrow(`yalnızca ${kucuk.length} satır bulundu`);
    expect((await pdfSatirlari(await sahtePdf(kucuk, { baslik: 'Rehber' }), 1)).tarih).toBeNull();
    expect(rehberMetni((await pdfSatirlari(await sahtePdf(kucuk), 1)).satirlar)).toBe(HSK);
    expect(() => satirlariDenetle([], 1)).toThrow('yalnızca 0 satır');
    await expect(pdfSatirlari(Buffer.from('<html>Bakım</html>'), 1)).rejects.toThrow();
  });
});

describe('ACM site listesi', () => {
  it('kartlar Türkçe ada göre sıralanır; "ADALET SARAYI" da tanınır; kapanmamış etiket sorun değil', () => {
    const html = acmKart('ZONGULDAK', 'zonguldak') + acmKart('İSTANBUL ANADOLU', 'istanbulanadolu', '<span>ADALET SARAYI</span>') + acmKart('ÇORUM', 'corum', '<span>ADLİYESİ') + acmKart('CİZRE', 'cizre');
    expect(acmMetni(html, 1)).toBe('CİZRE=cizre\nÇORUM=corum\nİSTANBUL ANADOLU=istanbulanadolu\nZONGULDAK=zonguldak');
  });

  it.each([
    ['tanınmayan kart', acmKart('ANKARA', 'ankara', 'BÖLGE İDARE'), 'tanınmayan kart "ANKARA BÖLGE İDARE"'],
    ['adalet.gov.tr dışı adres', '<a href="https://ornek.test" class="ab-announcement">ADANA ADLİYESİ</a>', 'tanınmayan kart'],
    ['aynı ad iki kez', acmKart('ADANA', 'adana') + acmKart('ADANA', 'adana2'), 'iki kez'],
    ['boş sayfa', '<p>Bakım</p>', 'yalnızca 0 adliye'],
  ])('hata: %s', (_, html, beklenen) => expect(() => acmMetni(html, 1)).toThrow(beklenen));
});
