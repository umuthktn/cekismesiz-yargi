import { describe, expect, it } from 'vitest';
import { alanDenetle, ayEkle, gelecekteMi, tcGecerliMi, yasHesapla } from '../src/lib/dogrulama.js';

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
