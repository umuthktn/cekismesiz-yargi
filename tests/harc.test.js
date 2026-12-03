// Harç hesaplama notu (islemler.json → harcHesaplama): harç satırı olan her işlemde, tek veri parçasından; yalnızca
// doğrulanmış bilgi (hizmetin UYAP Vatandaş Portalı'nda bulunması). Tutar, giriş şekli ve menü yolu yazılmaz.
import { describe, expect, it } from 'vitest';
import veri from '../src/data/islemler.json';
import { belgeListesi, harcNotu } from '../src/lib/bloklar.js';

const { harcHesaplama } = veri;
const harcSatiri = (b) => /^Harç ve gider avansı/.test(b.metin);
const notSayisi = (html) => (html.match(/class="harc-notu /g) ?? []).length;

describe('içerik', () => {
  it('metin ve resmî bağlantı', () => {
    expect(harcHesaplama.html).toBe("Harcı UYAP Vatandaş Portalı'ndaki harç hesaplama hizmetiyle de hesaplayabilirsiniz.");
    expect(harcHesaplama.baglanti).toEqual({ metin: 'UYAP Vatandaş Portalı', url: 'https://vatandas.uyap.gov.tr' });
  });

  it('kaynak: UYAP kutusundaki kılavuzla aynı', () => {
    const kilavuz = veri.uyap.kaynaklar.find((k) => !k.kanun);
    expect(harcHesaplama.kaynaklar).toEqual([kilavuz]);
    expect(kilavuz.url).toBe('https://vatandas.uyap.gov.tr/main/destek/uyap-kullanim-kilavuzu-ve-yasanan-problemler.pdf');
  });

  it('doğrulanmayanlar yazılmaz: tutar, giriş şekli, menü yolu', () => {
    const metin = JSON.stringify(harcHesaplama).toLocaleLowerCase('tr-TR');
    for (const yasak of ['e-devlet', 'giriş', 'şifre', 'e-imza', 'menü', 'tıklay', '→', 'tl', '₺', 'lira', 'ücretsiz']) expect(metin, yasak).not.toContain(yasak);
    expect(harcHesaplama.html).not.toMatch(/\d/);
  });
});

describe('yer: harç satırı olan her işlem', () => {
  it('her harç satırında işaret var, başka satırda yok; içerik işlemlere kopyalanmamış', () => {
    let sayi = 0;
    for (const i of veri.islemler)
      for (const b of i.belgeler) {
        expect(Boolean(b.harcNotu), `${i.id}: ${b.metin}`).toBe(harcSatiri(b));
        sayi += b.harcNotu ? 1 : 0;
      }
    expect(sayi).toBe(7);
    expect(JSON.stringify(veri.islemler)).not.toContain('harç hesaplama hizmetiyle');
  });

  it.each(veri.islemler.map((i) => [i.id, i]))('%s: belge listesinde not, harç satırının hemen yanında', (_, i) => {
    const html = belgeListesi(i.belgeler, { harcHesaplama });
    const beklenen = i.belgeler.filter(harcSatiri).length;
    expect(notSayisi(html)).toBe(beklenen);
    if (beklenen) {
      expect(html).toMatch(/<li>Harç ve gider avansı[^<]*<span class="harc-notu /);
      expect(html).toContain('href="https://vatandas.uyap.gov.tr" target="_blank" rel="noopener noreferrer"');
    }
  });

  it('veri verilmezse not çizilmez (eski çağrılar bozulmaz)', () => {
    expect(harcNotu(undefined)).toBe('');
    expect(notSayisi(belgeListesi(veri.islemler[0].belgeler))).toBe(0);
  });
});
