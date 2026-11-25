// Yazı tipi dosyalarında (TrueType/OpenType, sfnt) 'name' tablosundaki adları değiştirir.
// SIL Open Font License'ta "ayrılmış yazı tipi adı" (Reserved Font Name) olan yazı tiplerinin alt kümeleri
// bu adı taşıyamaz (OFL madde 3); alt küme üreten betikler (font-uret.mjs, ikon-uret.mjs) bunu kullanır.
// Telif, sürüm ve lisans kayıtları olduğu gibi korunur.

// ---------- 'name' tablosunda yazı tipi adını değiştirme (TrueType/OpenType biçimi) ----------
// Değişen kayıtlar: 1 aile, 3 benzersiz kimlik, 4 tam ad, 6 PostScript adı, 16 tipografik aile.
// Korunan kayıtlar: 0 telif, 5 sürüm, 13–14 lisans ve diğerleri.
const DEGISEN_KAYITLAR = new Set([1, 3, 4, 6, 16]);

/**
 * @param sfnt      TrueType biçiminde yazı tipi (Buffer)
 * @param yeniAd    yeni aile adı (ör. "Dilekce Serif Onizleme")
 * @param kalinlik  'Regular' | 'Bold' | 'Solid' ...
 * @param kaynakAdi benzersiz kimliğe eklenecek açıklama (ör. "Liberation Serif alt kümesi")
 */
export function adlariDegistir(sfnt, yeniAd, kalinlik, kaynakAdi) {
  const v = new DataView(sfnt.buffer, sfnt.byteOffset, sfnt.byteLength);
  const tabloSayisi = v.getUint16(4);
  const tablolar = [];
  for (let i = 0; i < tabloSayisi; i++) {
    const k = 12 + i * 16;
    const etiket = String.fromCharCode(...sfnt.subarray(k, k + 4));
    tablolar.push({ etiket, veri: sfnt.subarray(v.getUint32(k + 8), v.getUint32(k + 8) + v.getUint32(k + 12)) });
  }
  const name = tablolar.find((t) => t.etiket === 'name');
  name.veri = yeniNameTablosu(name.veri, yeniAd, kalinlik, kaynakAdi);
  return sfntYaz(v.getUint32(0), tablolar);
}

function yeniNameTablosu(eski, yeniAd, kalinlik, kaynakAdi) {
  const v = new DataView(eski.buffer, eski.byteOffset, eski.byteLength);
  const sayi = v.getUint16(2);
  const metinBasi = v.getUint16(4);
  const yeniDeger = {
    1: yeniAd,
    3: `${yeniAd} ${kalinlik} (${kaynakAdi})`,
    4: kalinlik === 'Regular' ? yeniAd : `${yeniAd} ${kalinlik}`,
    6: `${yeniAd.replace(/\s+/g, '')}-${kalinlik}`,
    16: yeniAd,
  };
  const kayitlar = [];
  for (let i = 0; i < sayi; i++) {
    const k = 6 + i * 12;
    const [platform, kodlama, dil, adNo, uzunluk, konum] = [0, 2, 4, 6, 8, 10].map((o) => v.getUint16(k + o));
    let bayt = eski.subarray(metinBasi + konum, metinBasi + konum + uzunluk);
    if (DEGISEN_KAYITLAR.has(adNo)) {
      // Platform 1 (Mac) tek baytlık, 0 ve 3 (Unicode/Windows) UTF-16BE kodlanır
      const metin = yeniDeger[adNo];
      bayt = platform === 1 ? Buffer.from(metin, 'latin1') : Buffer.from(metin, 'utf16le').swap16();
    }
    kayitlar.push({ platform, kodlama, dil, adNo, bayt });
  }
  const basBoyu = 6 + kayitlar.length * 12;
  const cikti = Buffer.alloc(basBoyu + kayitlar.reduce((t, r) => t + r.bayt.length, 0));
  cikti.writeUInt16BE(0, 0);
  cikti.writeUInt16BE(kayitlar.length, 2);
  cikti.writeUInt16BE(basBoyu, 4);
  let konum = 0;
  kayitlar.forEach((r, i) => {
    const k = 6 + i * 12;
    [r.platform, r.kodlama, r.dil, r.adNo, r.bayt.length, konum].forEach((deger, j) => cikti.writeUInt16BE(deger, k + j * 2));
    Buffer.from(r.bayt).copy(cikti, basBoyu + konum);
    konum += r.bayt.length;
  });
  return cikti;
}

function saglamaToplami(bayt) {
  const dolgulu = Buffer.alloc(Math.ceil(bayt.length / 4) * 4);
  Buffer.from(bayt).copy(dolgulu);
  let toplam = 0;
  for (let i = 0; i < dolgulu.length; i += 4) toplam = (toplam + dolgulu.readUInt32BE(i)) >>> 0;
  return toplam;
}

function sfntYaz(surum, tablolar) {
  tablolar.sort((a, b) => (a.etiket < b.etiket ? -1 : 1));
  const n = tablolar.length;
  const ustBoyu = 12 + n * 16;
  const boy = ustBoyu + tablolar.reduce((t, x) => t + Math.ceil(x.veri.length / 4) * 4, 0);
  const cikti = Buffer.alloc(boy);
  const ust2 = 2 ** Math.floor(Math.log2(n));
  cikti.writeUInt32BE(surum, 0);
  cikti.writeUInt16BE(n, 4);
  cikti.writeUInt16BE(ust2 * 16, 6);
  cikti.writeUInt16BE(Math.log2(ust2), 8);
  cikti.writeUInt16BE(n * 16 - ust2 * 16, 10);
  let konum = ustBoyu;
  let headKonum = -1;
  tablolar.forEach((t, i) => {
    const veri = Buffer.from(t.veri);
    if (t.etiket === 'head') {
      veri.writeUInt32BE(0, 8); // checkSumAdjustment hesaplanırken sıfır olmalı
      headKonum = konum;
    }
    const k = 12 + i * 16;
    cikti.write(t.etiket, k, 'latin1');
    cikti.writeUInt32BE(saglamaToplami(veri), k + 4);
    cikti.writeUInt32BE(konum, k + 8);
    cikti.writeUInt32BE(veri.length, k + 12);
    veri.copy(cikti, konum);
    konum += Math.ceil(veri.length / 4) * 4;
  });
  cikti.writeUInt32BE((0xb1b0afba - saglamaToplami(cikti)) >>> 0, headKonum + 8);
  return cikti;
}
