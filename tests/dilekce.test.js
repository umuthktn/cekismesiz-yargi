// Dilekçe modeli ve PDF motoru testleri: her işlem için dolu ve boş PDF üretilir,
// içindeki metin geri okunarak denetlenir.
import { readFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { describe, expect, it } from 'vitest';
import veri from '../src/data/islemler.json';
import { degerleriBicimle, dilekceModeli, parcala } from '../src/lib/dilekce-model.js';
import { dilekcePdf } from '../src/lib/pdf.js';

const fontNormal = readFileSync('src/assets/fonts/LiberationSerif-Regular.ttf');
const fontKalin = readFileSync('src/assets/fonts/LiberationSerif-Bold.ttf');
const bugun = new Date(2026, 10, 20);

// Her alana anlamlı, Türkçe karakter içeren örnek değer
function ornekDegerler(d) {
  const v = {};
  for (const a of d.alanlar) {
    if (a.tip === 'tc') v[a.id] = '10000000146';
    else if (a.tip === 'date') v[a.id] = a.yasKurali ? `${2026 - a.yasKurali.min}-01-15` : '2026-10-02';
    else if (a.tip === 'secim') v[a.id] = a.secenekler[0];
    else if (a.id === 'adliye') v[a.id] = 'Şişli';
    else v[a.id] = `Örnek ${a.etiket} çğıöşü ÇĞİÖŞÜ`;
  }
  return v;
}

async function pdfMetni(bayt) {
  const pdf = await getDocument({ data: new Uint8Array(bayt), useSystemFonts: false, disableFontFace: true }).promise;
  let metin = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const sayfa = await pdf.getPage(i);
    const icerik = await sayfa.getTextContent();
    metin += icerik.items.map((x) => x.str + (x.hasEOL ? '\n' : '')).join('') + '\n';
  }
  return { metin: metin.replace(/[ \t]+/g, ' '), sayfa: pdf.numPages };
}

describe('parcala', () => {
  it('şablonu metin ve alan parçalarına ayırır', () => {
    expect(parcala('A {x} B')).toEqual([{ metin: 'A ' }, { alan: 'x' }, { metin: ' B' }]);
  });
});

describe('dilekceModeli', () => {
  const bekleme = veri.islemler.find((i) => i.id === 'bekleme').dilekce;
  it('koşullu satırlardan yalnızca seçilen girer', () => {
    const m = dilekceModeli(bekleme, { sonaErme: 'eşin vefatı', kaldirmaSebebi: 'evliliği sona eren eşimle yeniden evlenmek istemem' }, { bugun });
    const metin = JSON.stringify(m);
    expect(metin).toContain('vefatı ile sona ermiştir');
    expect(metin).not.toContain('boşanma kararı {');
    expect(metin).not.toContain('sağlık raporuyla sabittir');
  });
  it('isteğe bağlı alan boşsa o satır düşer', () => {
    const m = dilekceModeli(bekleme, { sonaErme: 'boşanma', bosanmaKarari: '' }, { bugun });
    expect(JSON.stringify(m)).not.toContain('Boşanma kararı:');
  });
  it('boş formda koşullu satırlar seçim kutusuyla gelir', () => {
    const m = dilekceModeli(bekleme, {}, { bosForm: true });
    expect(m.bolumler.find((b) => b.etiket === 'AÇIKLAMALAR').ogeler.filter((o) => o.secim).length).toBe(5);
  });
  it('adliye büyük harfle ve Türkçe kurala göre yazılır', () => {
    expect(degerleriBicimle(bekleme, { adliye: 'iskenderun' }).adliye).toBe('İSKENDERUN');
  });
});

describe.each(veri.islemler.map((i) => [i.id, i]))('%s dilekçe PDF', (_, islem) => {
  const d = islem.dilekce;

  it('dolu PDF: A4, tüm bölümler, Türkçe karakterler, şablon artığı yok', async () => {
    const degerler = degerleriBicimle(d, ornekDegerler(d));
    const bayt = await dilekcePdf(dilekceModeli(d, degerler, { bugun }), { fontNormal, fontKalin, alanlar: d.alanlar, degerler, baslik: d.baslik });
    const doc = await PDFDocument.load(bayt);
    const { width, height } = doc.getPage(0).getSize();
    expect([Math.round(width), Math.round(height)]).toEqual([595, 842]);
    expect(doc.getTitle()).toBe(d.baslik);

    const { metin, sayfa } = await pdfMetni(bayt);
    expect(sayfa).toBeLessThanOrEqual(3);
    expect(metin).toContain(`ŞİŞLİ NÖBETÇİ ${d.mahkeme} MAHKEMESİ'NE`);
    for (const bolum of ['KONU', 'AÇIKLAMALAR', 'DELİLLER', 'HUKUKİ NEDENLER', 'SONUÇ VE İSTEM', 'EKLER']) expect(metin, bolum).toContain(bolum);
    expect(metin).toContain(d.taraf);
    expect(metin).toContain('çğıöşü ÇĞİÖŞÜ');
    expect(metin).toContain('20.11.2026');
    expect(metin).not.toMatch(/undefined|null|\{\w+\}|\[object/);
    for (const i of d.imzalar) expect(metin).toContain(i.etiket);
  });

  it('boş form: her alan doldurulabilir, koşullu satırlarda seçim kutusu var', async () => {
    const bayt = await dilekcePdf(dilekceModeli(d, {}, { bosForm: true }), { fontNormal, fontKalin, alanlar: d.alanlar, bosForm: true, baslik: d.baslik });
    const form = (await PDFDocument.load(bayt)).getForm();
    const adlar = new Set(form.getFields().map((f) => f.getName()));
    for (const a of d.alanlar.filter((x) => x.tip !== 'secim')) expect(adlar.has(a.id), a.id).toBe(true);
    expect(adlar.has('tarih')).toBe(true);
    const kosullu = [...d.aciklamalar, ...d.deliller, ...d.ekler].filter((s) => typeof s !== 'string').length;
    expect(form.getFields().filter((f) => f.constructor.name === 'PDFCheckBox').length).toBe(kosullu);
    // Türkçe karakter yazılabiliyor mu: alanı doldurup kaydet
    form.getTextField('adSoyad').setText('Çağrı Işıl Öğüt');
    expect(form.getTextField('adSoyad').getText()).toBe('Çağrı Işıl Öğüt');
  });
});

it('çok uzun metin ve satır sonları PDF düzenini bozmaz', async () => {
  const d = veri.islemler.find((i) => i.id === 'isim').dilekce;
  const degerler = degerleriBicimle(d, { ...ornekDegerler(d), hakliSebep: 'Uzun açıklama. '.repeat(250) + '\nYeni satır', adres: 'Ç'.repeat(200) });
  const bayt = await dilekcePdf(dilekceModeli(d, degerler, { bugun }), { fontNormal, fontKalin, alanlar: d.alanlar, degerler });
  const { metin, sayfa } = await pdfMetni(bayt);
  expect(sayfa).toBeGreaterThan(1);
  expect(metin).toContain(`Sayfa ${sayfa} / ${sayfa}`);
  expect(metin).toContain('Yeni satır');
});

describe('koşullu zorunlu alan', () => {
  it('mirasçı başvurusunda miras bırakan adı boş olsa da açıklama satırı düşmez (noktalı yer kalır)', () => {
    const tapu = veri.islemler.find((i) => i.id === 'tapu').dilekce;
    const m = dilekceModeli(tapu, { sifat: 'taşınmazın maliki olan kişinin mirasçısı' });
    const ac = m.bolumler.find((b) => b.etiket === 'AÇIKLAMALAR').ogeler;
    expect(ac.some((o) => o.parcalar.some((p) => p.alan === 'malikAdSoyad'))).toBe(true);
  });
});
