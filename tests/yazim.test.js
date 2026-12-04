// Yazım birliği: sitede "mirasbırakan" Medeni Kanun'daki gibi bitişik (ekli hâller dahil), "velâyet" ve "resmî kurum"
// düzeltme işaretiyle yazılır. Denetlenen: sayfalar (*.html), src/ altındaki bütün metin dosyaları (içerik verisi, build'de
// HTML üreten kod, sayfa betikleri) ve örnek dilekçe değerleri.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import veri from '../src/data/islemler.json';

const METIN = /\.(html|js|mjs|json|css)$/;
const dosyalar = (dizin) =>
  readdirSync(dizin, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? dosyalar(join(dizin, d.name)) : METIN.test(d.name) ? [join(dizin, d.name)] : []));
const SITE = [...readdirSync('.').filter((f) => f.endsWith('.html')), ...dosyalar('src'), 'tests/dilekce-ornekleri.js'];

/** Kalıbın geçtiği yerler (dosya:satır); büyük/küçük harf Türkçe kurala göre eşitlenir (MİRAS BIRAKAN → miras bırakan) */
function bul(kalip) {
  const yerler = [];
  for (const f of SITE) {
    readFileSync(f, 'utf8')
      .split('\n')
      .forEach((satir, i) => {
        if (kalip.test(satir.toLocaleLowerCase('tr-TR'))) yerler.push(`${f}:${i + 1}`);
      });
  }
  return yerler;
}

describe('yazım birliği', () => {
  it('denetlenen dosyalar: altı sayfa, içerik verisi ve build kodu', () => {
    for (const f of ['index.html', 'dilekce.html', join('src', 'data', 'islemler.json'), join('src', 'render', 'kabuk.js')]) expect(SITE).toContain(f);
  });

  it('"mirasbırakan" bitişik: ayrı yazılmış "miras bırakan" (ekli hâlleri, büyük harfli başlıklar dahil) yok', () => {
    expect(bul(/miras\s+bırak/)).toEqual([]);
    expect(JSON.stringify(veri)).toMatch(/Mirasbırakanın Ad Soyadı/); // büyük harfle başlayan etiket
  });

  it('veraset: mirası kalan kişinin açıklaması', () => {
    const alan = veri.islemler.find((i) => i.id === 'veraset').dilekce.alanlar.find((a) => a.id === 'muteveffaAdSoyad');
    expect(alan.aciklama).toBe('Vefat eden kişinin adı ve soyadı. Hukukta mirası kalan bu kişiye “mirasbırakan” (eski dilde müteveffa) denir.');
  });

  it('"velâyet" ve "resmî kurum" düzeltme işaretiyle', () => {
    expect(bul(/velayet/)).toEqual([]);
    expect(bul(/resmi kurum/)).toEqual([]);
  });
});
