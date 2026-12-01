// Tapu bekçisi (scripts/lib/tapu-bekci.mjs) ve TKGM indirmesi (scripts/tapu-uret.mjs → hamIndir): ağ kullanmadan.
import { describe, expect, it, vi } from 'vitest';
import { hamIndir, uret } from '../scripts/tapu-uret.mjs';
import { tapuBekcisi, tapuTabani } from '../scripts/lib/tapu-bekci.mjs';

const SIMDI = new Date('2026-12-03T05:23:00Z');

// ---- Sahte, küçük bir liste: iki il, 12 ilçe
const iller = [
  { plaka: '01', ad: 'Adana', ilceler: ['Aladağ', 'Ceyhan', 'Feke', 'Kozan', 'Pozantı', 'Saimbeyli'] },
  { plaka: '42', ad: 'Konya', ilceler: ['Bozkır', 'Çumra', 'Hadim', 'Ilgın', 'Kulu', 'Meram'] },
];
const BOLGE = { Adana: ['Hatay Bölge Müdürlüğü', 'hatay-bm'], Konya: ['Konya Bölge Müdürlüğü', 'konya-bm'] };
const kayit = (il, ilce, sira) => ({
  ad: `${ilce.toLocaleUpperCase('tr-TR')} TAPU MÜDÜRLÜĞÜ`,
  il: il.toLocaleUpperCase('tr-TR'),
  adres: `${ilce} Hükümet Konağı`,
  telefon: `${il === 'Adana' ? '322' : '332'} 280 10 ${10 + sira}`,
  ePosta: `${sira}-${il === 'Adana' ? 'a' : 'k'}-tsm@tkgm.gov.tr`,
  bolge: BOLGE[il][0],
  sayfa: `https://www.tkgm.gov.tr/${BOLGE[il][1]}/bagli-mudurlukler/${sira}`,
});
const hamUret = () => ({
  kaynak: { ad: 'TKGM', url: 'https://www.tkgm.gov.tr/tasra', tarih: '25.11.2026', sayfalar: [] },
  kayitlar: iller.flatMap(({ ad, ilceler }) => ilceler.map((ilce, i) => kayit(ad, ilce, i))),
});
const tabanUret = (degistir = () => {}) => {
  const ham = hamUret();
  degistir(ham.kayitlar);
  return { ham, iller, veri: uret({ ham, iller }).veri };
};
const bul = (kayitlar, ilce) => kayitlar.find((k) => k.adres.startsWith(`${ilce} `));

/** guncelle: güncel listenin kayıtlarını değiştirir; hata ise indirme başarısız olur */
async function calistir(guncelle = () => {}, { taban = tabanUret(), ...ek } = {}) {
  const once = JSON.stringify(taban);
  const indir = vi.fn(async () => {
    if (guncelle instanceof Error) throw guncelle;
    const ham = structuredClone(taban.ham);
    return { ...ham, kayitlar: guncelle(ham.kayitlar) ?? ham.kayitlar };
  });
  const s = await tapuBekcisi({ taban, indir, simdi: SIMDI, ...ek });
  expect(JSON.stringify(taban), 'taban değişmez').toBe(once);
  return s;
}

describe('değişiklik yok → 0', () => {
  it('güncel listeden üretilen veri sitedekiyle aynı', async () => {
    const s = await calistir();
    expect([s.sonuc, s.cikis, s.hatalar, s.satirlar]).toEqual(['ayni', 0, [], []]);
    expect(s.rapor).toMatch(/^<!-- bekci-sonuc: ayni -->\n# Tapu bekçisi raporu\n/);
    expect(s.rapor).toContain('12 ilçenin tapu müdürlüğü ve iletişim bilgileri sitedeki veriyle aynı');
    expect(s.rapor).toContain('25.11.2026');
  });

  it('kayıtların sırası veya zaten gizli olan bir alanın değeri değişirse ses çıkarmaz (sitede görünmüyor)', async () => {
    expect((await calistir((k) => k.reverse())).cikis).toBe(0);
    const taban = tabanUret((k) => (bul(k, 'Feke').ePosta = 'feke@hotmail.com'));
    expect(taban.veri.iller['01'].ilceler.Feke[3]).toBeNull();
    const s = await calistir((k) => void (bul(k, 'Feke').ePosta = 'feke2@hotmail.com'), { taban });
    expect([s.cikis, s.satirlar]).toEqual([0, []]);
  });

  it('gerçek veri: kayıtlı liste sitedeki veriyle karşılaştırılınca değişiklik yok', async () => {
    const taban = tapuTabani('.');
    const s = await tapuBekcisi({ kok: '.', indir: async () => taban.ham, simdi: SIMDI });
    expect([s.cikis, s.satirlar]).toEqual([0, []]);
    expect(s.rapor).toContain('973 ilçenin');
  });
});

describe('bilgi: iletişim bilgisi → 1', () => {
  it.each([
    ['telefon', '322 280 10 99', 'Feke (Adana), Telefon: 322 280 10 12 → 322 280 10 99'],
    ['adres', 'Feke Yeni Bina', 'Feke (Adana), Adres: Feke Hükümet Konağı → Feke Yeni Bina'],
    ['ePosta', 'feke-tsm@tkgm.gov.tr', 'Feke (Adana), E-posta: 2-a-tsm@tkgm.gov.tr → feke-tsm@tkgm.gov.tr'],
  ])('%s değişti', async (alan, deger, satir) => {
    const s = await calistir((k) => void (bul(k, 'Feke')[alan] = deger));
    expect([s.sonuc, s.cikis, s.satirlar]).toEqual(['degisti', 1, [satir]]);
    expect(s.rapor).toContain('0 önemli değişiklik, 1 bilgi');
    expect(s.rapor).toContain('## Bilgi: iletişim bilgisi değişti (1)');
    expect(s.rapor).not.toContain('## Önemli');
  });

  it('rapordaki e-posta adresi @anma oluşturmaz', async () => {
    const s = await calistir((k) => void (bul(k, 'Feke').ePosta = 'feke-tsm@tkgm.gov.tr'));
    expect(s.rapor).toContain('feke-tsm@\u2060tkgm.gov.tr');
    expect(s.rapor).not.toMatch(/@tkgm/);
  });
});

describe('bilgi: şüpheli alan gizleme kuralları güncel listeye de uygulanır', () => {
  it('yeni gizlenen: e-posta tkgm.gov.tr dışına taşındı, telefon başka ilin alan kodunu kullanıyor', async () => {
    const s = await calistir((k) => {
      bul(k, 'Feke').ePosta = 'feke@hotmail.com';
      bul(k, 'Kulu').telefon = '416 280 10 10';
    });
    expect(s.fark.gizlenen).toEqual([
      'Feke (Adana), E-posta: 2-a-tsm@tkgm.gov.tr → gizlenecek (listedeki yeni değer: feke@hotmail.com)',
      'Kulu (Konya), Telefon: 332 280 10 14 → gizlenecek (listedeki yeni değer: 416 280 10 10)',
    ]);
    expect(s.fark.iletisim).toEqual([]);
    expect(s.rapor).toContain('## Bilgi: şüpheli olduğu için gizlenecek alanlar (şu an gösteriliyor) (2)');
  });

  it('bir müdürlüğün numarası başka ildekilerle aynı olursa, numarası değişmeyen müdürlükte de gizlenir', async () => {
    const s = await calistir((k) => void (bul(k, 'Feke').telefon = bul(k, 'Kulu').telefon));
    expect(s.fark.gizlenen.map((x) => x.split(',')[0])).toEqual(['Feke (Adana)', 'Kulu (Konya)']);
  });

  it('boşalan alan gizlenir', async () => {
    const s = await calistir((k) => void (bul(k, 'Feke').adres = ''));
    expect(s.fark.gizlenen).toEqual(['Feke (Adana), Adres: Feke Hükümet Konağı → gizlenecek (listedeki yeni değer: boş)']);
  });

  it('gizlemesi kalkan: hatalı e-posta düzeltilmiş', async () => {
    const taban = tabanUret((k) => (bul(k, 'Feke').ePosta = 'feke@hotmail.com'));
    const s = await calistir((k) => void (bul(k, 'Feke').ePosta = 'feke-tsm@tkgm.gov.tr'), { taban });
    expect([s.cikis, s.satirlar]).toEqual([1, ['Feke (Adana), E-posta: gizliydi → feke-tsm@tkgm.gov.tr']]);
    expect(s.rapor).toContain('## Bilgi: gizlemesi kalkacak alanlar (şu an gizli) (1)');
  });
});

describe('önemli değişiklik → 1', () => {
  it('ilçenin tapu müdürlüğü değişti', async () => {
    const s = await calistir((k) => void (bul(k, 'Feke').ad = 'ADANA/FEKE TAPU MÜDÜRLÜĞÜ'));
    expect([s.sonuc, s.cikis]).toEqual(['degisti', 1]);
    expect(s.satirlar).toEqual(['Feke (Adana): Feke Tapu Müdürlüğü → Adana/Feke Tapu Müdürlüğü']);
    expect(s.rapor).toContain('## Önemli: ilçenin tapu müdürlüğü değişti (1)');
  });

  it('listeden kalkan ve listeye yeni giren müdürlük', async () => {
    const s = await calistir((k) => void (bul(k, 'Feke').ad = 'YENİKENT TAPU MÜDÜRLÜĞÜ'));
    expect(s.fark.kalkan).toEqual(['Feke (Adana): listede karşılığı yok (kaldırılmış, adı veya ili değişmiş)']);
    expect(s.fark.yeni).toEqual(['YENİKENT TAPU MÜDÜRLÜĞÜ (ADANA): listede yeni, hiçbir ilçeye eşlenmedi']);
  });

  it('bir ilçeye iki müdürlük düşerse belirsiz', async () => {
    const s = await calistir((k) => [...k, { ...bul(k, 'Feke'), ePosta: 'x-tsm@tkgm.gov.tr', telefon: '322 280 10 88' }]);
    expect(s.fark.kalkan).toEqual(['Feke (Adana): listede 2 tapu müdürlüğü var, hangisi olduğu belirsiz']);
  });

  it('ilin bölge müdürlüğü değişti veya ilçeleri ikiye bölündü', async () => {
    const tasi = (k) => Object.assign(k, { bolge: 'Adana Bölge Müdürlüğü', sayfa: k.sayfa.replace('hatay-bm', 'adana-bm') });
    const hepsi = await calistir((k) => void k.filter((x) => x.il === 'ADANA').forEach(tasi));
    expect(hepsi.satirlar).toEqual(['Adana: Hatay Bölge Müdürlüğü → Adana Bölge Müdürlüğü']);
    const biri = await calistir((k) => void tasi(bul(k, 'Feke')));
    expect(biri.satirlar).toEqual(['Adana: ilçeleri 2 ayrı bölge müdürlüğünün listesinde']);
  });

  it('rapor sınırına sığar; sığmayan satır sayısı yazar', async () => {
    const s = await calistir((k) => k.forEach((x, i) => (x.adres = `${x.adres} ${'uzun '.repeat(60)}${i}`)), { sinir: 4000 });
    expect(s.rapor.length).toBeLessThanOrEqual(4000);
    expect(s.rapor).toMatch(/\d+ satır rapor sınırına sığmadı; tamamı için: `npm run bekci:tapu`/);
  });
});

describe('hata → 2 (hiçbir zaman "değişti" değil)', () => {
  it('kaynak indirilemedi', async () => {
    const s = await calistir(new Error('TKGM /konya-bm/bagli-mudurlukler: HTTP 500'));
    expect([s.sonuc, s.cikis, s.satirlar]).toEqual(['hata', 2, []]);
    expect(s.rapor).toMatch(/^<!-- bekci-sonuc: hata -->[\s\S]*HTTP 500/);
  });

  it('liste eksik inmiş (müdürlüklerin onda birinden fazlası yok)', async () => {
    const s = await calistir((k) => k.slice(0, 10));
    expect(s.cikis).toBe(2);
    expect(s.hatalar[0]).toBe('TKGM: güncel listede 10 tapu müdürlüğü, kayıtlı listede 12; liste eksik inmiş veya sayfa biçimi değişmiş olabilir');
  });
});

describe('TKGM indirmesi', () => {
  const gomulu = (k, tip = 'Tapu') =>
    JSON.stringify({ faks: '', slug: k.sayfa.split('/').slice(3).join('/'), mudurlukTipi: tip, mudurlukAdi: k.ad, sehir: k.il, adres: `${k.adres}\\r\\n`, telefon: k.telefon, ePosta: k.ePosta, bolgeMudurlugu: k.bolge, __isCompanyOnly: false }).replace(/"/g, '\\"');
  const sayfalar = () => {
    const { kayitlar } = hamUret();
    return {
      '/tasra': '<a href="/hatay-bm">x</a>',
      '/': '\\"/konya-bm\\"',
      ...Object.fromEntries(Object.values(BOLGE).map(([, slug]) => [`/${slug}/bagli-mudurlukler`, kayitlar.filter((k) => k.sayfa.includes(slug)).map((k) => gomulu(k)).join(',') + gomulu({ ...kayitlar[0], sayfa: 'https://x/kadastro/a/b' }, 'Kadastro')])),
    };
  };
  const sahteAl = (s) => vi.fn(async (ad, adres) => s[new URL(adres).pathname]);

  it('bölge müdürlüğü sayfalarındaki tapu müdürlüklerini toplar; dosyaya yazmaz', async () => {
    const al = sahteAl(sayfalar());
    const ham = await hamIndir({ al });
    expect(ham.kayitlar).toHaveLength(12);
    expect(ham.kayitlar.find((k) => k.ad.startsWith('FEKE'))).toEqual(bul(hamUret().kayitlar, 'Feke'));
    expect(al.mock.calls.map(([, a]) => new URL(a).pathname)).toEqual(['/tasra', '/', '/hatay-bm/bagli-mudurlukler', '/konya-bm/bagli-mudurlukler']);
    expect((await tapuBekcisi({ taban: tabanUret(), indir: () => hamIndir({ al: sahteAl(sayfalar()) }), simdi: SIMDI })).cikis).toBe(0);
  });

  it('bölge listesi yoksa veya bir sayfada hiç tapu müdürlüğü yoksa hata', async () => {
    await expect(hamIndir({ al: sahteAl({ '/tasra': '', '/': '' }) })).rejects.toThrow('bölge müdürlüğü listesi bulunamadı');
    await expect(hamIndir({ al: sahteAl({ ...sayfalar(), '/konya-bm/bagli-mudurlukler': '<p>Bakım</p>' }) })).rejects.toThrow('/konya-bm/bagli-mudurlukler: sayfada tapu müdürlüğü bulunamadı');
  });
});
