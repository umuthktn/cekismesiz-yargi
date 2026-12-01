import { describe, expect, it } from 'vitest';
import iller from '../src/data/il-ilce.json';
import adliyeler from '../src/data/adliyeler.json';
import veri from '../src/data/islemler.json';
import { adliyeAdiDogrula, adliyeBul, haritaSorgusu, resmiSite } from '../src/lib/adliye.js';
import { adliyeOtomatikMi, dilekceBaglantisi } from '../src/lib/dilekce-baglantisi.js';
import { uret } from '../scripts/adliye-uret.mjs';

const bul = (ilAd, ilce) => {
  const il = iller.find((i) => i.ad === ilAd);
  return adliyeBul(adliyeler, il.plaka, ilce, il.ad);
};

describe('İlçe → bağlı adliye (HSK Adli Yargı Rehberi)', () => {
  it('veri dosyası kaynak dosyalarla birebir aynı (üretici yeniden çalıştırıldığında değişmez)', () => {
    const { sonuc, eslesmeyen } = uret();
    expect(eslesmeyen).toEqual([]);
    expect(sonuc).toEqual(adliyeler.iller);
  });

  it('81 ilin 973 ilçesinin hepsi bir adliyeye bağlı', () => {
    let sayi = 0;
    for (const il of iller) for (const ilce of il.ilceler) {
      expect(adliyeler.iller[il.plaka][ilce], `${il.ad}/${ilce}`).toBeTruthy();
      sayi++;
    }
    expect(sayi).toBe(973);
  });

  it('bağlanılan her adliye gerçekten faal bir adliye (kendi ilçesinde "kendi adliyesi" olarak geçer)', () => {
    const faal = new Set();
    for (const p of Object.values(adliyeler.iller)) for (const [ad, il, , kendi] of Object.values(p)) if (kendi) faal.add(`${ad}|${il}`);
    faal.add('İstanbul|İstanbul').add('İstanbul Anadolu|İstanbul').add('Bakırköy|İstanbul'); // il/adliye adıyla geçen merkezler
    for (const p of Object.values(adliyeler.iller)) for (const [ad, il] of Object.values(p)) {
      if (!faal.has(`${ad}|${il}`)) {
        // Büyükşehir merkez adliyeleri ilçe değil il adıyla geçer (ör. Adana Adliyesi); il adına eşit olmalı
        expect(ad, `${ad}|${il}`).toBe(il);
      }
    }
  });

  it.each([
    ['İstanbul', 'Kadıköy', 'İstanbul Anadolu', false],
    ['İstanbul', 'Şişli', 'İstanbul', false],
    ['İstanbul', 'Beylikdüzü', 'Büyükçekmece', false],
    ['Trabzon', 'Of', 'Of', true],
    ['Trabzon', 'Hayrat', 'Of', false],
    ['Trabzon', 'Ortahisar', 'Trabzon', false],
    ['Ankara', 'Sincan', 'Ankara Batı', true],
    ['Ankara', 'Etimesgut', 'Ankara Batı', false],
    ['Adıyaman', 'Merkez', 'Adıyaman', true],
    ['Adıyaman', 'Tut', 'Gölbaşı', false],
    ['Bursa', 'Nilüfer', 'Bursa', false],
  ])('%s / %s → %s Adliyesi', (il, ilce, adliye, kendi) => {
    const a = bul(il, ilce);
    expect(a.ad).toBe(adliye);
    expect(a.kendi).toBe(kendi);
  });

  it('aynı adlı adliyeler doğru ile bağlanır (Ereğli: Konya ve Zonguldak)', () => {
    expect(bul('Konya', 'Ereğli')).toMatchObject({ ad: 'Ereğli', il: 'Konya', site: 'eregli' });
    expect(bul('Zonguldak', 'Ereğli')).toMatchObject({ ad: 'Ereğli', il: 'Zonguldak', site: 'karadenizeregli' });
  });

  it('harita sorgusu ve resmî site', () => {
    const of = bul('Trabzon', 'Of');
    expect(haritaSorgusu(of)).toBe('Of Adliyesi Trabzon');
    expect(haritaSorgusu(bul('Trabzon', 'Ortahisar'))).toBe('Trabzon Adliyesi');
    expect(resmiSite(of)).toBe('https://trabzon.adalet.gov.tr');
    expect(resmiSite(bul('İstanbul', 'Kadıköy'))).toBe('https://istanbulanadolu.adalet.gov.tr'); // listede "ADALET SARAYI" diye geçer
    expect(resmiSite(bul('Afyonkarahisar', 'Sandıklı'))).toBeNull(); // Bakanlık listesinde sitesi yok: bağlantı gösterilmez
  });

  it('bilinmeyen ilçe için null döner', () => {
    expect(adliyeBul(adliyeler, '61', 'Yok')).toBeNull();
  });
});

describe('Adres çubuğundan gelen adliye adı (?adliye=) HSK listesinde doğrulanır', () => {
  it('973 ilçenin bağlı olduğu her adliye adı kabul edilir ve listedeki yazılışıyla döner', () => {
    for (const il of iller)
      for (const ilce of il.ilceler) {
        const { ad } = adliyeBul(adliyeler, il.plaka, ilce, il.ad);
        expect(adliyeAdiDogrula(adliyeler, ad), `${il.ad}/${ilce}`).toBe(ad);
      }
  });

  it('harf büyüklüğü ve fazla boşluk farklı olsa da listedeki yazılış döner', () => {
    expect(adliyeAdiDogrula(adliyeler, '  istanbul   ANADOLU ')).toBe('İstanbul Anadolu');
    expect(adliyeAdiDogrula(adliyeler, 'of')).toBe('Of');
  });

  it.each([
    ['listede olmayan ad', 'Uydurma'],
    ['ilçe adı, adliye değil (Hayrat Of Adliyesine bağlı)', 'Hayrat'],
    ['"Adliyesi" ekli', 'Of Adliyesi'],
    ['HTML', '<img src=x onerror=alert(1)>'],
    ['çok uzun', 'A'.repeat(200)],
    ['boş', ''],
    ['eksik parametre', null],
  ])('geçersiz değer reddedilir: %s', (_, deger) => {
    expect(adliyeAdiDogrula(adliyeler, deger)).toBeNull();
  });

  // Adliyesi otomatik bulunmayan işlem (kıymetli evrak) adliyeyi adreste taşımaz; bkz. tests/yeni-islemler.test.js
  it.each(veri.islemler.filter(adliyeOtomatikMi).map((i) => [i.id, i]))('%s: işlem penceresindeki bağlantıdan gelen adliye doğrulanıp geri okunur', (_, i) => {
    const ad = bul('İstanbul', 'Kadıköy').ad;
    const gelen = new URL(dilekceBaglantisi(i, { adliye: ad }), 'https://ornek.test/').searchParams.get('adliye');
    expect(adliyeAdiDogrula(adliyeler, gelen)).toBe('İstanbul Anadolu');
  });
});
