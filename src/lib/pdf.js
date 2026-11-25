// Dilekçe PDF motoru (pdf-lib). Sayfanın görüntüsünü almak yerine metni gerçek bir belge olarak dizer:
// A4, 2,5 cm kenar boşluğu, 12 punto Liberation Serif (Times New Roman ile aynı ölçüler), seçilebilir metin,
// otomatik sayfa geçişi ve sayfa numarası. İki kip vardır:
//   - dolu:    kullanıcının girdiği bilgilerle imzaya hazır dilekçe
//   - bosForm: aynı düzende, boşlukları bilgisayarda doldurulabilen (AcroForm) ya da çıktı alınıp elle yazılabilen form
//
// Otomatik sığdırma: dilekçe önce normal düzenle ölçülür. Tek sayfayı aşıyorsa DUZENLER listesindeki daha sıkı
// düzenler sırayla denenir ve tek sayfaya sığan ilki kullanılır. Hiçbiri sığmazsa normal düzenle çok sayfalı üretilir.
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb } from 'pdf-lib';

const A4 = { gen: 595.28, yuk: 841.89 };
const CM = 28.3465;
const ALT_BOSLUK = 60; // sayfa numarası için
const SIYAH = rgb(0, 0, 0);
const GRI = rgb(0.45, 0.45, 0.45);
const CIZGI = rgb(0.3, 0.3, 0.3);
// Boş formda satır içi alanların genişliği (pt)
const ALAN_GEN = { tc: 100, date: 82, tarih: 82, adliye: 140, text: 165 };
const BOS_YER_GEN = 110; // dolu kipte boş bırakılmış alan için elle doldurma boşluğu

/**
 * Dizgi düzenleri. İlki normal düzendir; sonrakiler, dilekçe tek sayfayı aşınca sırayla denenen sıkı düzenlerdir:
 * önce satır aralığı ve bölüm boşlukları azalır, sonra yazı 11,5 punto olur, en son kenar boşluğu daralır.
 * Alt sınırlar (değiştirmeyin; tests/dilekce.test.js denetler): yazı 11 pt, satır aralığı 14 pt, kenar 2 cm.
 *   punto: yazı boyu, satir: satır aralığı (pt), kenar: dört kenar boşluğu (pt), bosluk: bölüm boşluklarının çarpanı
 */
export const DUZENLER = Object.freeze([
  { ad: 'normal', punto: 12, satir: 18, kenar: 2.5 * CM, bosluk: 1 },
  { ad: 'sık 1', punto: 12, satir: 16.5, kenar: 2.5 * CM, bosluk: 0.75 },
  { ad: 'sık 2', punto: 12, satir: 15, kenar: 2.5 * CM, bosluk: 0.5 },
  { ad: 'sık 3', punto: 11.5, satir: 14.5, kenar: 2.5 * CM, bosluk: 0.5 },
  { ad: 'sık 4', punto: 11.5, satir: 14, kenar: 2.25 * CM, bosluk: 0.4 },
  { ad: 'sık 5', punto: 11, satir: 14, kenar: 2 * CM, bosluk: 0.4 },
]);
export const ALT_SINIR = Object.freeze({ punto: 11, satir: 14, kenar: 2 * CM });

// Ölçüm kipinde (yalnızca sayfa sayısı hesaplanırken) çizim yapılmaz
const HAYALET_SAYFA = { drawText() {}, drawLine() {} };

class Dizgi {
  /**
   * @param secenek { bosForm, degerler, alanTanim }
   * @param duzen   DUZENLER'den biri
   * @param olcum   true ise sayfa eklenmez, çizim ve form alanı yapılmaz; yalnızca sayfa sayısı hesaplanır
   */
  constructor(doc, fontlar, secenek, duzen, olcum = false) {
    this.doc = doc;
    this.f = fontlar;
    this.s = secenek;
    this.olcum = olcum;
    this.form = olcum ? null : doc.getForm();
    this.alanlar = new Map();
    this.secimSayac = 0;
    this.sayfaSayisi = 0;
    // Düzenden türeyen ölçüler
    this.punto = duzen.punto;
    this.satir = duzen.satir;
    this.kenar = duzen.kenar;
    this.boslukCarpani = duzen.bosluk;
    this.icerikGen = A4.gen - 2 * duzen.kenar;
    this.etiketSutun = (138 * duzen.punto) / 12; // "HUKUKİ NEDENLER :" sütunu
    this.alt = Math.min(duzen.kenar, ALT_BOSLUK + 10); // tek sayfada sayfa numarası yok; alt kenar yeterli
    this.sayfaIci = A4.yuk - duzen.kenar - this.alt; // bir sayfaya sığan içerik yüksekliği
    this.imzaYuk = duzen.satir * (4 + duzen.bosluk); // üst boşluk + tarih, sıfat, ad, imza
    this.yeniSayfa();
  }

  yeniSayfa() {
    this.sayfaSayisi++;
    this.sayfa = this.olcum ? HAYALET_SAYFA : this.doc.addPage([A4.gen, A4.yuk]);
    this.y = A4.yuk - this.kenar;
  }

  /** h kadar dikey yer yoksa yeni sayfaya geç */
  yerAc(h) {
    if (this.y - h < this.alt) this.yeniSayfa();
  }

  /** Bölüm boşluğu (n satır; sıkı düzenlerde çarpanla küçülür) */
  bosluk(n = 1) {
    this.y -= this.satir * n * this.boslukCarpani;
  }

  genislik(metin, kalin = false, punto = this.punto) {
    return (kalin ? this.f.kalin : this.f.normal).widthOfTextAtSize(metin, punto);
  }

  // ---------- Parçaları satırlara bölme ----------
  /** Parçaları dizgi birimlerine çevirir: sözcük, alan yuvası, zorunlu satır sonu */
  birimler(parcalar, kalin) {
    const out = [];
    // Önceki birime boşluksuz bitişen birim (ör. alan + "),") aynı satırda kalmalı
    const ekle = (b) => {
      const onceki = out[out.length - 1];
      if (onceki && onceki.tip !== 'sonu' && b.tip !== 'sonu' && !b.cokSatir && !onceki.cokSatir
        && !(onceki.tip === 'metin' && /\s$/.test(onceki.metin))
        && !(b.tip === 'metin' && /^\s/.test(b.metin))) b.yapisik = true;
      out.push(b);
    };
    const sozcukler = (metin) => {
      for (const satir of metin.split('\n').flatMap((s, i) => (i ? ['\n', s] : [s]))) {
        if (satir === '\n') ekle({ tip: 'sonu' });
        else for (const m of satir.matchAll(/\S+\s*|\s+/g)) ekle({ tip: 'metin', metin: m[0], kalin });
      }
    };
    for (const p of parcalar) {
      if (p.metin !== undefined) sozcukler(p.metin);
      else {
        const tanim = this.s.alanTanim[p.alan] ?? { tip: p.alan === 'tarih' ? 'tarih' : 'text' };
        if (this.s.bosForm) {
          if (tanim.tip === 'textarea') [{ tip: 'sonu' }, { tip: 'yuva', alan: p.alan, tanim, cokSatir: 3 }, { tip: 'sonu' }].forEach(ekle);
          else ekle({ tip: 'yuva', alan: p.alan, tanim, gen: ALAN_GEN[p.alan] ?? ALAN_GEN[tanim.tip] ?? ALAN_GEN.text });
        } else {
          const deger = this.s.degerler[p.alan];
          if (deger) sozcukler(deger);
          else ekle({ tip: 'bosYer', gen: BOS_YER_GEN });
        }
      }
    }
    return out;
  }

  /** Birimleri verilen genişliğe göre satırlara dizer */
  satirlara(birimler, gen) {
    const satirlar = [];
    let satir = [];
    let w = 0;
    const bitir = () => {
      satirlar.push(satir);
      satir = [];
      w = 0;
    };
    for (const b of birimler) {
      if (b.tip === 'sonu') {
        if (satir.length) bitir();
        continue;
      }
      if (b.cokSatir) {
        if (satir.length) bitir();
        satirlar.push([{ ...b, gen }]);
        continue;
      }
      let bw = b.tip === 'metin' ? this.genislik(b.metin, b.kalin) : b.gen;
      const bosluksuz = b.tip === 'metin' ? this.genislik(b.metin.trimEnd(), b.kalin) : b.gen;
      if (w + bosluksuz > gen && satir.length) {
        // Bitişik zinciri (ör. alan + "),") bölmeden yeni satıra taşı
        const tasi = [];
        let u = b;
        while (u.yapisik && satir.length > 1) {
          u = satir.pop();
          tasi.unshift(u);
        }
        bitir();
        for (const t of tasi) {
          satir.push(t);
          w += t.tip === 'metin' ? this.genislik(t.metin, t.kalin) : t.gen;
        }
      }
      // Tek başına satıra sığmayan çok uzun sözcük: harf harf böl
      if (b.tip === 'metin' && bosluksuz > gen) {
        let parca = '';
        for (const harf of b.metin) {
          if (this.genislik(parca + harf, b.kalin) > gen) {
            satir.push({ ...b, metin: parca });
            bitir();
            parca = '';
          }
          parca += harf;
        }
        b.metin = parca;
        bw = this.genislik(parca, b.kalin);
      }
      satir.push(b);
      w += bw;
    }
    if (satir.length) bitir();
    return satirlar;
  }

  // ---------- Çizim ----------
  satirCiz(satir, x0, hiza, gen) {
    const toplam = satir.reduce((t, b, i) => {
      const son = i === satir.length - 1;
      if (b.tip === 'metin') return t + this.genislik(son ? b.metin.trimEnd() : b.metin, b.kalin);
      return t + (b.gen ?? 0);
    }, 0);
    let x = hiza === 'orta' ? x0 + (gen - toplam) / 2 : hiza === 'sag' ? x0 + gen - toplam : x0;
    const taban = this.y - this.punto;
    for (const b of satir) {
      if (b.tip === 'metin') {
        this.sayfa.drawText(b.metin, { x, y: taban, size: this.punto, font: b.kalin ? this.f.kalin : this.f.normal, color: SIYAH });
        x += this.genislik(b.metin, b.kalin);
      } else if (b.tip === 'bosYer') {
        this.noktali(x, taban - 2, b.gen);
        x += b.gen;
      } else if (b.tip === 'yuva') {
        this.yuva(b, x, taban);
        x += b.gen;
      }
    }
  }

  noktali(x, y, gen) {
    this.sayfa.drawLine({ start: { x, y }, end: { x: x + gen, y }, thickness: 0.8, color: CIZGI, dashArray: [2, 2] });
  }

  /** Boş formda doldurulabilir alan (aynı adlı alanlar tek değeri paylaşır) */
  yuva(b, x, taban) {
    if (this.olcum) return;
    const cok = b.cokSatir ?? 0;
    const h = cok ? this.satir * cok : 15;
    const y = cok ? taban - this.satir * (cok - 1) - 4 : taban - 3;
    if (cok) for (let i = 0; i < cok; i++) this.noktali(x, taban - 2 - this.satir * i, b.gen);
    else this.noktali(x, taban - 2, b.gen);
    let alan = this.alanlar.get(b.alan);
    if (!alan) {
      alan = this.form.createTextField(b.alan);
      if (cok) alan.enableMultiline();
      this.alanlar.set(b.alan, alan);
    }
    // backgroundColor/borderColor anahtarları açıkça undefined verilmezse pdf-lib beyaz zemin ve siyah çerçeve çizer
    alan.addToPage(this.sayfa, { x, y, width: b.gen, height: h, font: this.f.normal, borderWidth: 0, borderColor: undefined, textColor: SIYAH, backgroundColor: undefined });
    alan.setFontSize(11);
  }

  // ---------- Ölçüm (sayfa geçişi kararları için) ----------
  /** Parçaların verilen genişlikte kaplayacağı yükseklik */
  yukseklik(parcalar, gen) {
    return this.satirlara(this.birimler(parcalar, false), gen).reduce((t, s) => t + this.satir * (s[0]?.cokSatir ?? 1), 0);
  }

  maddelerYuksekligi(ogeler, numarali) {
    const girinti = 6 + (numarali ? 20 : 0) + (this.s.bosForm && ogeler.some((o) => o.secim) ? 16 : 0);
    return ogeler.reduce((t, o) => t + this.yukseklik(o.parcalar, this.icerikGen - girinti), 0);
  }

  bolumYuksekligi(b) {
    if (!b.ogeler.length) return 0;
    if (!b.numarali && b.ogeler.length === 1 && b.etiket) return Math.max(this.satir, this.yukseklik(b.ogeler[0].parcalar, this.icerikGen - this.etiketSutun));
    return (b.etiket ? this.satir : 0) + this.maddelerYuksekligi(b.ogeler, b.numarali && b.ogeler.length > 1);
  }

  /** EKLER bloğunun yüksekliği (üst boşluk + başlık + maddeler) */
  eklerYuksekligi(ekler) {
    if (!ekler.length) return 0;
    return this.satir * this.boslukCarpani + this.satir + this.maddelerYuksekligi(ekler, true);
  }

  /** İçerik bu sayfada kalan yere sığmıyor ama tek sayfaya sığıyorsa, bütün olarak yeni sayfaya taşı */
  birlikteTut(h) {
    if (h <= this.sayfaIci) this.yerAc(h);
  }

  /** Parçaları verilen sütuna yazar; dönen değer kullanılan satır sayısı */
  yaz(parcalar, { x = this.kenar, gen = this.icerikGen, kalin = false, hiza = 'sol', ilkSatirX = null } = {}) {
    const satirlar = this.satirlara(this.birimler(parcalar, kalin), gen);
    satirlar.forEach((satir, i) => {
      const cok = satir[0]?.cokSatir ?? 1;
      this.yerAc(this.satir * cok);
      this.satirCiz(satir, i === 0 && ilkSatirX !== null ? ilkSatirX : x, hiza, gen);
      this.y -= this.satir * cok;
    });
    return satirlar.length;
  }

  /** "ETİKET   : değer" düzeni (değer etiket sütununun sağında, asılı girintiyle) */
  etiketli(etiket, satirlarListesi) {
    this.yerAc(this.satir * 2);
    const ust = this.y;
    this.sayfa.drawText(etiket, { x: this.kenar, y: ust - this.punto, size: this.punto, font: this.f.kalin });
    this.sayfa.drawText(':', { x: this.kenar + this.etiketSutun - 8, y: ust - this.punto, size: this.punto, font: this.f.kalin });
    for (const parcalar of satirlarListesi) this.yaz(parcalar, { x: this.kenar + this.etiketSutun, gen: this.icerikGen - this.etiketSutun });
  }

  baslikSatiri(etiket) {
    this.yerAc(this.satir * 3); // başlık sayfa sonunda yalnız kalmasın
    this.sayfa.drawText(`${etiket} :`, { x: this.kenar, y: this.y - this.punto, size: this.punto, font: this.f.kalin });
    this.y -= this.satir;
  }

  /** Numaralı (veya numarasız) madde listesi; boş formda seçimli maddelerin başına onay kutusu */
  maddeler(ogeler, numarali) {
    const numaraGen = 20;
    const kutuGen = this.s.bosForm && ogeler.some((o) => o.secim) ? 16 : 0;
    ogeler.forEach((o, i) => {
      this.yerAc(this.satir);
      const ust = this.y;
      let x = this.kenar + 6;
      if (numarali) {
        this.sayfa.drawText(`${i + 1}.`, { x, y: ust - this.punto, size: this.punto, font: this.f.normal });
        x += numaraGen;
      }
      if (kutuGen) {
        if (o.secim && !this.olcum) {
          const kutu = this.form.createCheckBox(`secim_${++this.secimSayac}`);
          kutu.addToPage(this.sayfa, { x, y: ust - this.punto - 1, width: 10, height: 10, borderWidth: 1, borderColor: SIYAH });
        }
        x += kutuGen;
      }
      this.yaz(o.parcalar, { x, gen: this.kenar + this.icerikGen - x });
    });
  }

  imzalar(imzalar, tarih) {
    const blokGen = 200;
    this.yerAc(this.imzaYuk);
    this.bosluk(1);
    const ust = this.y;
    let enAlt = ust;
    imzalar.forEach((imza, i) => {
      // sağdan sola yerleştir: ilk imza en sağda
      const x = this.kenar + this.icerikGen - blokGen * (i + 1) - 20 * i;
      this.y = ust;
      this.yaz(tarih, { x, gen: blokGen, hiza: 'orta' });
      this.yaz([{ metin: imza.etiket }], { x, gen: blokGen, hiza: 'orta', kalin: true });
      this.yaz(imza.ad, { x, gen: blokGen, hiza: 'orta' });
      this.yaz([{ metin: 'İmza' }], { x, gen: blokGen, hiza: 'orta' });
      enAlt = Math.min(enAlt, this.y);
    });
    this.y = enAlt;
  }

  sayfaNumaralari() {
    const sayfalar = this.doc.getPages();
    if (sayfalar.length < 2) return;
    sayfalar.forEach((s, i) => {
      const metin = `Sayfa ${i + 1} / ${sayfalar.length}`;
      s.drawText(metin, { x: (A4.gen - this.genislik(metin, false, 9)) / 2, y: 35, size: 9, font: this.f.normal, color: GRI });
    });
  }
}

/** Modeli verilen dizgiye yazar (ölçüm ve gerçek çizim aynı adımları izler) */
function diz(d, model) {
  // Mahkeme başlığı
  d.yaz(model.baslik, { kalin: true, hiza: 'orta' });
  d.bosluk(1.5);

  for (const t of model.taraflar) {
    d.etiketli(t.etiket, t.satirlar);
    d.bosluk(0.5);
  }

  model.bolumler.forEach((b, i) => {
    if (!b.ogeler.length) return;
    const sonraki = model.bolumler[i + 1];
    if (sonraki?.devam) {
      // "Sonuç ve istem", tarih/imza ve ekler birlikte kalır: son sayfa yalnızca eklerden ya da birkaç satırdan oluşmaz.
      // Bu üçü birlikte bir sayfayı aşıyorsa yalnızca sonuç ve imza birlikte tutulur.
      const sonBlok = d.bolumYuksekligi(b) + d.bolumYuksekligi(sonraki) + d.satir * 0.5 * d.boslukCarpani + d.imzaYuk;
      const tamami = sonBlok + d.eklerYuksekligi(model.ekler);
      if (tamami <= d.sayfaIci) d.yerAc(tamami);
      else d.birlikteTut(sonBlok);
    } else if (!b.devam) {
      const h = d.bolumYuksekligi(b);
      // Kısa bölümler bölünmez; uzun bölümlerde başlık en az iki satırla birlikte kalır
      if (h <= d.satir * 8) d.birlikteTut(h);
      else d.yerAc(d.satir * 3);
    }
    const tekSatirlik = !b.numarali && b.ogeler.length === 1 && b.etiket;
    if (tekSatirlik) d.etiketli(b.etiket, [b.ogeler[0].parcalar]);
    else {
      if (b.etiket) d.baslikSatiri(b.etiket);
      d.maddeler(b.ogeler, b.numarali && b.ogeler.length > 1);
    }
    // "Sonuç ve istem" maddeleri kendi başlığının hemen altında devam eder
    if (!model.bolumler[i + 1]?.devam) d.bosluk(0.5);
  });

  d.imzalar(model.imzalar, model.tarih);

  if (model.ekler.length) {
    d.bosluk(1);
    d.birlikteTut(d.satir + d.maddelerYuksekligi(model.ekler, true));
    d.baslikSatiri('EKLER');
    d.maddeler(model.ekler, true);
  }
}

/** Tek sayfaya sığan ilk düzen; hiçbiri sığmazsa normal düzen ve onunla oluşacak sayfa sayısı */
function duzenSec(doc, fontlar, ayar, model) {
  for (const duzen of DUZENLER) {
    const d = new Dizgi(doc, fontlar, ayar, duzen, true);
    diz(d, model);
    if (d.sayfaSayisi === 1) return { duzen, sayfa: 1 };
  }
  const d = new Dizgi(doc, fontlar, ayar, DUZENLER[0], true);
  diz(d, model);
  return { duzen: DUZENLER[0], sayfa: d.sayfaSayisi };
}

async function belgeAc(fontNormal, fontKalin, bosForm) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  // Doldurulabilir formda kullanıcı her harfi yazabilsin diye yazı tipi tam gömülür
  const normal = await doc.embedFont(fontNormal, { subset: !bosForm });
  const kalin = await doc.embedFont(fontKalin, { subset: true });
  return { doc, fontlar: { normal, kalin } };
}

const ayarlar = (alanlar, degerler, bosForm) => ({ bosForm, degerler, alanTanim: Object.fromEntries(alanlar.map((a) => [a.id, a])) });

/**
 * @param model      dilekceModeli() çıktısı
 * @param secenek    { fontNormal, fontKalin: ArrayBuffer|Uint8Array, alanlar: JSON alan tanımları,
 *                     degerler: biçimlenmiş değerler, bosForm: boolean, baslik: belge başlığı }
 * @returns Uint8Array (PDF)
 */
export async function dilekcePdf(model, { fontNormal, fontKalin, alanlar = [], degerler = {}, bosForm = false, baslik = 'Dilekçe' }) {
  const { doc, fontlar } = await belgeAc(fontNormal, fontKalin, bosForm);
  doc.setTitle(baslik);
  doc.setLanguage('tr-TR');
  doc.setCreator('Çekişmesiz Yargı Rehberi');
  doc.setProducer('Çekişmesiz Yargı Rehberi (pdf-lib)');

  const ayar = ayarlar(alanlar, degerler, bosForm);
  const { duzen } = duzenSec(doc, fontlar, ayar, model);
  const d = new Dizgi(doc, fontlar, ayar, duzen);
  diz(d, model);

  if (bosForm) d.form.updateFieldAppearances(fontlar.normal);
  d.sayfaNumaralari();
  return doc.save();
}

// Ölçüm belgeleri yazı tipi başına bir kez hazırlanır (önizleme her değişiklikte yeniden ölçer)
const olcumBelgeleri = new WeakMap();

/**
 * PDF oluşturmadan, dilekçenin hangi düzenle ve kaç sayfa olacağını hesaplar (dilekcePdf ile aynı karar).
 * @returns {Promise<{ duzen: object, sayfa: number }>}
 */
export async function pdfDuzeni(model, { fontNormal, fontKalin, alanlar = [], degerler = {}, bosForm = false }) {
  let hazir = olcumBelgeleri.get(fontNormal);
  if (!hazir) {
    hazir = belgeAc(fontNormal, fontKalin, false);
    olcumBelgeleri.set(fontNormal, hazir);
  }
  const { doc, fontlar } = await hazir;
  return duzenSec(doc, fontlar, ayarlar(alanlar, degerler, bosForm), model);
}
