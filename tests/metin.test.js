import { describe, expect, it } from 'vitest';
import { basHarfBuyuk, haritaLinki, kacis, sablonDoldur, tarihTr } from '../src/lib/metin.js';

describe('kacis', () => {
  it('HTML özel karakterlerini kaçırır', () => {
    expect(kacis('<img src=x onerror="alert(1)">')).toBe('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
  });
  it('null/undefined için boş metin döner', () => expect(kacis(undefined)).toBe(''));
});

describe('basHarfBuyuk', () => {
  it('Türkçe i/ı harflerini doğru büyütür', () => {
    expect(basHarfBuyuk('istanbul')).toBe('İstanbul');
    expect(basHarfBuyuk('ISPARTA')).toBe('Isparta');
    expect(basHarfBuyuk('şanlıurfa merkez')).toBe('Şanlıurfa Merkez');
  });
});

describe('sablonDoldur', () => {
  it('yer tutucuları kaçırılmış değerlerle doldurur', () => {
    expect(sablonDoldur('Sayın {ad}', { ad: '<b>Ali</b>' })).toBe('Sayın &lt;b&gt;Ali&lt;/b&gt;');
  });
  it('boş değerler için yedek fonksiyonu çağırır', () => {
    expect(sablonDoldur('{a} ve {b}', { a: 'x', b: '' }, (k) => `[${k}?]`)).toBe('x ve [b?]');
  });
});

describe('diğer', () => {
  it('tarihTr', () => expect(tarihTr('2026-11-20')).toBe('20.11.2026'));
  it('haritaLinki sorguyu kodlar', () => expect(haritaLinki('Of / Trabzon adliyesi')).toContain('Of%20%2F%20Trabzon%20adliyesi'));
});
