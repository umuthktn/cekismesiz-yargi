import { describe, expect, it } from 'vitest';
import { alanDenetle, alanlarArasiDenetle, ayEkle, celiskiDenetle, gelecekteMi, istegeBagliMi, tcGecerliMi, yasHesapla } from '../src/lib/dogrulama.js';
import veri from '../src/data/islemler.json';

describe('tcGecerliMi', () => {
  it('algoritmaya uyan numarayı kabul eder', () => {
    expect(tcGecerliMi('10000000146')).toBe(true);
  });
  it.each([
    ['10000000145', 'son hane yanlış'],
    ['01234567890', 'sıfırla başlıyor'],
    ['1234567890', '10 hane'],
    ['123456789012', '12 hane'],
    ['1000000014a', 'harf içeriyor'],
    ['', 'boş'],
  ])('%s reddedilir (%s)', (tc) => {
    expect(tcGecerliMi(tc)).toBe(false);
  });
});

describe('yasHesapla', () => {
  const bugun = new Date(2026, 10, 20); // 20 Kasım 2026
  it('doğum günü geçmişse tam yaşı verir', () => expect(yasHesapla('2010-11-19', bugun)).toBe(16));
  it('doğum günü bugünse yaş dolmuştur', () => expect(yasHesapla('2010-11-20', bugun)).toBe(16));
  it('doğum günü gelmemişse bir eksik', () => expect(yasHesapla('2010-11-21', bugun)).toBe(15));
});

describe('gelecekteMi', () => {
  const bugun = new Date(2026, 10, 20);
  it('yarın gelecektir', () => expect(gelecekteMi('2026-11-21', bugun)).toBe(true));
  it('bugün gelecek değildir', () => expect(gelecekteMi('2026-11-20', bugun)).toBe(false));
});

describe('alanDenetle', () => {
  const bugun = new Date(2026, 10, 20);
  const ergin = { id: 'dogumTarihi', etiket: 'Doğum Tarihi', tip: 'date', yasKurali: { min: 15, ustSinir: 18, altMesaj: 'küçük', ustMesaj: 'büyük' } };
  it('zorunlu boş alan için mesaj döner', () => expect(alanDenetle({ etiket: 'Ad Soyad' }, '  ')).toMatch(/boş/));
  it('isteğe bağlı boş alan sorun değildir', () => expect(alanDenetle({ etiket: 'Tereke', istege: true }, '')).toBeNull());
  it('geçersiz T.C. no için mesaj döner', () => expect(alanDenetle({ etiket: 'T.C.', tip: 'tc' }, '12345678901')).toMatch(/geçerli/));
  it('ileri tarih reddedilir', () => expect(alanDenetle({ etiket: 'Ölüm Tarihi', tip: 'date' }, '2027-01-01', bugun)).toMatch(/ileri/));
  it('yaş alt sınırı', () => expect(alanDenetle(ergin, '2012-01-01', bugun)).toBe('küçük'));
  it('yaş üst sınırı', () => expect(alanDenetle(ergin, '2008-01-01', bugun)).toBe('büyük'));
  it('uygun yaş', () => expect(alanDenetle(ergin, '2010-06-01', bugun)).toBeNull());
});

describe('ayEkle ve süre uyarısı', () => {
  it('ay sonuna sabitler', () => expect(ayEkle('2026-01-31', 1).getDate()).toBe(28));
  it('normal ekleme', () => expect(ayEkle('2026-08-20', 3).toDateString()).toBe(new Date(2026, 10, 20).toDateString()));
  const alan = { etiket: 'Öğrenme', tip: 'date', sureUyarisi: { ay: 3, mesaj: 'geçmiş' } };
  const bugun = new Date(2026, 10, 20);
  it('3 aydan fazla geçtiyse uyarır', () => expect(alanDenetle(alan, '2026-08-01', bugun)).toBe('geçmiş'));
  it('3 ay dolmadıysa uyarmaz', () => expect(alanDenetle(alan, '2026-09-01', bugun)).toBeNull());
});

describe('seçim alanı', () => {
  it('boş seçim zorunluysa uyarır', () => expect(alanDenetle({ etiket: 'Sebep', tip: 'secim' }, '')).toMatch(/boş/));
});

describe('celiskiDenetle (bekleme süresi)', () => {
  const alan = veri.islemler.find((i) => i.id === 'bekleme').dilekce.alanlar.find((a) => a.id === 'kaldirmaSebebi');
  const yenidenEvlenme = alan.celiski.secenek;
  it('eş vefat ettiyse "eşle yeniden evlenme" sebebini reddeder', () => {
    expect(celiskiDenetle(alan, { kaldirmaSebebi: yenidenEvlenme, sonaErme: 'eşin vefatı' })).toMatch(/vefat/);
  });
  it('boşanmada aynı sebebe izin verir', () => {
    expect(celiskiDenetle(alan, { kaldirmaSebebi: yenidenEvlenme, sonaErme: 'boşanma' })).toBeNull();
  });
  it('vefatta sağlık raporu sebebine izin verir', () => {
    expect(celiskiDenetle(alan, { kaldirmaSebebi: alan.secenekler[0], sonaErme: 'eşin vefatı' })).toBeNull();
  });
  it('çelişki tanımı gerçek seçenekleri gösterir', () => {
    const sonaErme = veri.islemler.find((i) => i.id === 'bekleme').dilekce.alanlar.find((a) => a.id === 'sonaErme');
    expect(alan.secenekler).toContain(yenidenEvlenme);
    expect(sonaErme.secenekler).toContain(alan.celiski.deger);
  });
});

describe('alanlarArasiDenetle', () => {
  const islem = (id) => veri.islemler.find((i) => i.id === id).dilekce.alanlar;
  it('ölümü öğrenme tarihi ölüm tarihinden önce olamaz', () => {
    const alanlar = islem('mirasin-reddi');
    const a = alanlar.find((x) => x.id === 'ogrenmeTarihi');
    expect(alanlarArasiDenetle(a, alanlar, { olumTarihi: '2026-05-10', ogrenmeTarihi: '2026-05-01' })).toMatch(/önce olamaz/);
    expect(alanlarArasiDenetle(a, alanlar, { olumTarihi: '2026-05-10', ogrenmeTarihi: '2026-05-10' })).toBeNull();
  });
  it('iki farklı kişiye aynı T.C. kimlik numarası yazılamaz', () => {
    const alanlar = islem('veraset');
    const a = alanlar.find((x) => x.id === 'muteveffaTcNo');
    expect(alanlarArasiDenetle(a, alanlar, { tcNo: '10000000146', muteveffaTcNo: '10000000146' })).toMatch(/aynı olamaz/);
    expect(alanlarArasiDenetle(alanlar.find((x) => x.id === 'tcNo'), alanlar, { tcNo: '10000000146', muteveffaTcNo: '10000000146' })).toBeNull();
  });
});

describe('sureDoldu (bekleme süresi)', () => {
  const alan = veri.islemler.find((i) => i.id === 'bekleme').dilekce.alanlar.find((a) => a.id === 'sonaErmeTarihi');
  const bugun = new Date(2026, 10, 20);
  it('300 gün geçtiyse başvuruya gerek olmadığını söyler', () => {
    expect(alanDenetle(alan, '2026-01-01', bugun)).toMatch(/300 gün/); // 323 gün
  });
  it('300 gün dolmadıysa uyarı yok', () => {
    expect(alanDenetle(alan, '2026-03-01', bugun)).toBeNull(); // 264 gün
  });
});

describe('gerekliEger (tapu: mirasçı başvurusu)', () => {
  const alanlar = veri.islemler.find((i) => i.id === 'tapu').dilekce.alanlar;
  const malik = alanlar.find((a) => a.id === 'malikAdSoyad');
  it('mirasçı seçildiyse miras bırakanın adı zorunlu', () => {
    expect(alanlarArasiDenetle(malik, alanlar, { sifat: malik.gerekliEger.deger, malikAdSoyad: '' })).toMatch(/miras bırakanın/);
  });
  it('malik seçildiyse boş bırakılabilir', () => {
    expect(alanlarArasiDenetle(malik, alanlar, { sifat: 'taşınmazın maliki', malikAdSoyad: '' })).toBeNull();
  });
  it('etiketteki "(isteğe bağlı)" seçime göre: mirasçı seçiliyse yok, malik seçiliyse veya seçim yoksa var', () => {
    expect(istegeBagliMi(malik, { sifat: 'taşınmazın maliki olan kişinin mirasçısı' })).toBe(false);
    expect(istegeBagliMi(malik, { sifat: 'taşınmazın maliki' })).toBe(true);
    expect(istegeBagliMi(malik, { sifat: '' })).toBe(true);
    expect(istegeBagliMi(malik, {})).toBe(true);
  });
  it('zorunlu alan hiçbir seçimde isteğe bağlı görünmez', () => {
    const tc = alanlar.find((a) => a.id === 'tcNo');
    expect(istegeBagliMi(tc, {})).toBe(false);
  });
  it('koşula bağlı zorunlu her alan isteğe bağlı olarak tanımlı (etiket eki seçime göre değişebilsin)', () => {
    for (const a of veri.islemler.flatMap((i) => i.dilekce.alanlar).filter((x) => x.gerekliEger)) expect(a.istege, a.id).toBe(true);
  });
});

describe('tapu müdürlüğü ipucu', () => {
  it('otomatik dolan değerle çelişen belirli bir örnek ad yerine genel ifade kullanır', () => {
    const alan = veri.islemler.find((i) => i.id === 'tapu').dilekce.alanlar.find((a) => a.id === 'tapuMudurlugu');
    expect(alan.ipucu).toMatch(/^taşınmazın bulunduğu ilçenin tapu müdürlüğü/);
    expect(alan.ipucu).not.toMatch(/Nilüfer/);
  });
});
