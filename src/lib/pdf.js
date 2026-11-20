// Dilekçe PDF motoru (pdf-lib). Sayfanın görüntüsünü almak yerine metni gerçek bir belge olarak dizer:
// A4, 2,5 cm kenar boşluğu, 12 punto Liberation Serif (Times New Roman ile aynı ölçüler), seçilebilir metin,
// otomatik sayfa geçişi ve sayfa numarası. İki kip vardır:
//   - dolu:    kullanıcının girdiği bilgilerle imzaya hazır dilekçe
//   - bosForm: aynı düzende, boşlukları bilgisayarda doldurulabilen (AcroForm) ya da çıktı alınıp elle yazılabilen form
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb } from 'pdf-lib';

const A4 = { gen: 595.28, yuk: 841.89 };
const KENAR = 70.87; // 2,5 cm
const ALT_BOSLUK = 60; // sayfa numarası için
const PUNTO = 12;
const SATIR = 18; // 1,5 satır aralığı
const ICERIK_GEN = A4.gen - 2 * KENAR;
const ETIKET_SUTUN = 138; // "HUKUKİ NEDENLER :" sütunu
const SIYAH = rgb(0, 0, 0);
const GRI = rgb(0.45, 0.45, 0.45);
const CIZGI = rgb(0.3, 0.3, 0.3);
const SAYFA_ICI = A4.yuk - KENAR - ALT_BOSLUK - 10; // bir sayfaya sığan içerik yüksekliği
// Boş formda satır içi alanların genişliği (pt)
const ALAN_GEN = { tc: 100, date: 82, tarih: 82, adliye: 140, text: 165 };
const BOS_YER_GEN = 110;
const IMZA_YUK = SATIR * 5; // tarih, sıfat, ad, imza + üst boşluk // dolu kipte boş bırakılmış alan için elle doldurma boşluğu

class Dizgi {
  constructor(doc, fontlar, secenek) {
    this.doc = doc;
    this.f = fontlar;
    this.s = secenek; // { bosForm, degerler, alanTanim }
    this.form = doc.getForm();
    this.alanlar = new Map();
    this.secimSayac = 0;
    this.yeniSayfa();
  }

  yeniSayfa() {
    this.sayfa = this.doc.addPage([A4.gen, A4.yuk]);
    this.y = A4.yuk - KENAR;
  }

  /** h kadar dikey yer yoksa yeni sayfaya geç */
  yerAc(h) {
    if (this.y - h < ALT_BOSLUK + 10) this.yeniSayfa();
  }

  bosluk(n = 1) {
    this.y -= SATIR * n;
  }

  genislik(metin, kalin = false, punto = PUNTO) {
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
      // satır sonundaki boşluğu genişlikten düş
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
    const taban = this.y - PUNTO;
    for (const b of satir) {
      if (b.tip === 'metin') {
        this.sayfa.drawText(b.metin, { x, y: taban, size: PUNTO, font: b.kalin ? this.f.kalin : this.f.normal, color: SIYAH });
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
    const cok = b.cokSatir ?? 0;
    const h = cok ? SATIR * cok : 15;
    const y = cok ? taban - SATIR * (cok - 1) - 4 : taban - 3;
    if (cok) for (let i = 0; i < cok; i++) this.noktali(x, taban - 2 - SATIR * i, b.gen);
    else this.noktali(x, taban - 2, b.gen);
    let alan = this.alanlar.get(b.alan);
    if (!alan) {
      alan = this.form.createTextField(b.alan);
      if (cok) alan.enableMultiline();
      this.alanlar.set(b.alan, alan);
    }
    // backgroundColor/borderColor anahtarları açıkça undefined verilmezse pdf-lib beyaz zemin ve siyah çerçeve çizer
    alan.addToPage(this.sayfa, { x, y, width: b.gen, height: h, font: this.f.normal, borderWidth: 0, borderColor: undefined, textColor: SIYAH, backgroundColor: undefined });
    alan.setFontSize(cok ? 11 : 11);
  }

  // ---------- Ölçüm (sayfa geçişi kararları için) ----------
  /** Parçaların verilen genişlikte kaplayacağı yükseklik */
  yukseklik(parcalar, gen) {
    return this.satirlara(this.birimler(parcalar, false), gen).reduce((t, s) => t + SATIR * (s[0]?.cokSatir ?? 1), 0);
  }

  maddelerYuksekligi(ogeler, numarali) {
    const girinti = 6 + (numarali ? 20 : 0) + (this.s.bosForm && ogeler.some((o) => o.secim) ? 16 : 0);
    return ogeler.reduce((t, o) => t + this.yukseklik(o.parcalar, ICERIK_GEN - girinti), 0);
  }

  bolumYuksekligi(b) {
    if (!b.ogeler.length) return 0;
    if (!b.numarali && b.ogeler.length === 1 && b.etiket) return Math.max(SATIR, this.yukseklik(b.ogeler[0].parcalar, ICERIK_GEN - ETIKET_SUTUN));
    return (b.etiket ? SATIR : 0) + this.maddelerYuksekligi(b.ogeler, b.numarali && b.ogeler.length > 1);
  }

  /** İçerik bu sayfada kalan yere sığmıyor ama tek sayfaya sığıyorsa, bütün olarak yeni sayfaya taşı */
  birlikteTut(h) {
    if (h <= SAYFA_ICI) this.yerAc(h);
  }

  /** Parçaları verilen sütuna yazar; dönen değer kullanılan satır sayısı */
  yaz(parcalar, { x = KENAR, gen = ICERIK_GEN, kalin = false, hiza = 'sol', ilkSatirX = null } = {}) {
    const satirlar = this.satirlara(this.birimler(parcalar, kalin), gen);
    satirlar.forEach((satir, i) => {
      const cok = satir[0]?.cokSatir ?? 1;
      this.yerAc(SATIR * cok);
      this.satirCiz(satir, i === 0 && ilkSatirX !== null ? ilkSatirX : x, hiza, gen);
      this.y -= SATIR * cok;
    });
    return satirlar.length;
  }

  /** "ETİKET   : değer" düzeni (değer etiket sütununun sağında, asılı girintiyle) */
  etiketli(etiket, satirlarListesi) {
    this.yerAc(SATIR * 2);
    const ust = this.y;
    this.sayfa.drawText(etiket, { x: KENAR, y: ust - PUNTO, size: PUNTO, font: this.f.kalin });
    this.sayfa.drawText(':', { x: KENAR + ETIKET_SUTUN - 8, y: ust - PUNTO, size: PUNTO, font: this.f.kalin });
    for (const parcalar of satirlarListesi) this.yaz(parcalar, { x: KENAR + ETIKET_SUTUN, gen: ICERIK_GEN - ETIKET_SUTUN });
  }

  baslikSatiri(etiket) {
    this.yerAc(SATIR * 3); // başlık sayfa sonunda yalnız kalmasın
    this.sayfa.drawText(`${etiket} :`, { x: KENAR, y: this.y - PUNTO, size: PUNTO, font: this.f.kalin });
    this.y -= SATIR;
  }

  /** Numaralı (veya numarasız) madde listesi; boş formda seçimli maddelerin başına onay kutusu */
  maddeler(ogeler, numarali) {
    const numaraGen = 20;
    const kutuGen = this.s.bosForm && ogeler.some((o) => o.secim) ? 16 : 0;
    ogeler.forEach((o, i) => {
      this.yerAc(SATIR);
      const ust = this.y;
      let x = KENAR + 6;
      if (numarali) {
        this.sayfa.drawText(`${i + 1}.`, { x, y: ust - PUNTO, size: PUNTO, font: this.f.normal });
        x += numaraGen;
      }
      if (kutuGen) {
        if (o.secim) {
          const kutu = this.form.createCheckBox(`secim_${++this.secimSayac}`);
          kutu.addToPage(this.sayfa, { x, y: ust - PUNTO - 1, width: 10, height: 10, borderWidth: 1, borderColor: SIYAH });
        }
        x += kutuGen;
      }
      this.yaz(o.parcalar, { x, gen: KENAR + ICERIK_GEN - x });
    });
  }

  imzalar(imzalar, tarih) {
    const blokGen = 200;
    this.yerAc(IMZA_YUK);
    this.bosluk(1);
    const ust = this.y;
    let enAlt = ust;
    imzalar.forEach((imza, i) => {
      // sağdan sola yerleştir: ilk imza en sağda
      const x = KENAR + ICERIK_GEN - blokGen * (i + 1) - 20 * i;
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

/**
 * @param model      dilekceModeli() çıktısı
 * @param secenek    { fontNormal, fontKalin: ArrayBuffer|Uint8Array, alanlar: JSON alan tanımları,
 *                     degerler: biçimlenmiş değerler, bosForm: boolean, baslik: belge başlığı }
 * @returns Uint8Array (PDF)
 */
export async function dilekcePdf(model, { fontNormal, fontKalin, alanlar = [], degerler = {}, bosForm = false, baslik = 'Dilekçe' }) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  // Doldurulabilir formda kullanıcı her harfi yazabilsin diye yazı tipi tam gömülür
  const normal = await doc.embedFont(fontNormal, { subset: !bosForm });
  const kalin = await doc.embedFont(fontKalin, { subset: true });
  doc.setTitle(baslik);
  doc.setLanguage('tr-TR');
  doc.setCreator('Çekişmesiz Yargı Rehberi');
  doc.setProducer('Çekişmesiz Yargı Rehberi (pdf-lib)');

  const alanTanim = Object.fromEntries(alanlar.map((a) => [a.id, a]));
  const d = new Dizgi(doc, { normal, kalin }, { bosForm, degerler, alanTanim });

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
      // "Sonuç ve istem" ile imza bloğu ayrılmasın
      d.birlikteTut(d.bolumYuksekligi(b) + d.bolumYuksekligi(sonraki) + IMZA_YUK);
    } else if (!b.devam) {
      const h = d.bolumYuksekligi(b);
      // Kısa bölümler bölünmez; uzun bölümlerde başlık en az iki satırla birlikte kalır
      if (h <= SATIR * 8) d.birlikteTut(h);
      else d.yerAc(SATIR * 3);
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
    d.birlikteTut(SATIR + d.maddelerYuksekligi(model.ekler, true));
    d.baslikSatiri('EKLER');
    d.maddeler(model.ekler, true);
  }

  if (bosForm) d.form.updateFieldAppearances(normal);
  d.sayfaNumaralari();
  return doc.save();
}
