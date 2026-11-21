// İlçe → bağlı adliye verisini üretir: src/data/adliyeler.json
// Kaynaklar (resmî):
//  - HSK "Adli Yargı Rehberi" (21.10.2026): https://www.hsk.gov.tr/adli-ve-idari-yargi-listesi
//    → scripts/kaynak/hsk-adli-yargi-rehberi.txt
//    Biçim: "@İl" satırı; "#ACM:mahal,mahal>bağlıAdliye,..." (">" yoksa ilçenin kendi adliyesi faal)
//  - Adalet Bakanlığı ağır ceza merkezi adliye siteleri: https://www.adalet.gov.tr/Birimler/ACM
//    → scripts/kaynak/adalet-acm-siteleri.txt ("AD=altalan" → https://altalan.adalet.gov.tr)
// Kullanım: node scripts/adliye-uret.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const kok = resolve(import.meta.dirname, '..');
const oku = (p) => readFileSync(resolve(kok, p), 'utf8');

export const KAYNAK = {
  ad: 'HSK Adli Yargı Rehberi',
  tarih: '21.10.2026',
  url: 'https://www.hsk.gov.tr/adli-ve-idari-yargi-listesi',
};

/** Karşılaştırma anahtarı: Türkçe küçük harf, şapkasız, parantezsiz */
export const anahtar = (s) =>
  s
    .replace(/\s*\(.*?\)\s*/g, '')
    .toLocaleLowerCase('tr-TR')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u')
    .replace(/\s+/g, ' ')
    .trim();

/** "Gölbaşı (Ankara)" → "Gölbaşı" (gösterim adı) */
const gosterim = (s) => s.replace(/\s*\(.*?\)\s*/g, '').trim();

// il-ilçe verisindeki adlarla HSK adları arasındaki bilinen yazım farkları
const ESANLAM = { '19 mayıs': 'ondokuz mayıs' };
// HSK listesinde adliyenin adıyla geçen ilçeler (Ankara Batı Adliyesi Sincan ilçesindedir)
const ADLIYE_ILCESI = { 'Ankara/Sincan': 'Ankara Batı' };

// ACM adı → site; çakışan adlar elle eşlenir
const ACM_OZEL = { 'Ereğli (Konya)': 'eregli', 'Ereğli (Zonguldak)': 'karadenizeregli' };

export function uret() {
  // 1) HSK satırları
  const satirlar = []; // { il, acm, mahal, bagli|null }
  let il = null;
  for (const satir of oku('scripts/kaynak/hsk-adli-yargi-rehberi.txt').split('\n')) {
    if (!satir.trim()) continue;
    if (satir.startsWith('@')) il = satir.slice(1).trim();
    else if (satir.startsWith('#')) {
      const i = satir.indexOf(':');
      const acm = satir.slice(1, i);
      for (const parca of satir.slice(i + 1).split(',')) {
        const [mahal, bagli] = parca.split('>');
        satirlar.push({ il, acm, mahal: mahal.trim(), bagli: bagli?.trim() ?? null });
      }
    } else throw new Error(`Tanınmayan satır: ${satir}`);
  }

  // 2) Faal adliyeler: tam ad (parantezli) → { il, acm }
  const faal = new Map();
  for (const s of satirlar) if (!s.bagli) faal.set(s.mahal, { il: s.il, acm: s.acm });

  // 3) ACM siteleri
  const siteler = new Map(
    oku('scripts/kaynak/adalet-acm-siteleri.txt')
      .trim()
      .split('\n')
      .map((l) => l.split('='))
      .map(([ad, alt]) => [anahtar(ad), alt.trim()]),
  );
  const sitesiz = new Set();
  const siteBul = (acm) => {
    const alt = ACM_OZEL[acm] ?? siteler.get(anahtar(acm));
    if (!alt) sitesiz.add(acm); // Bakanlık listesinde sitesi olmayan ağır ceza merkezi: bağlantı gösterilmez
    return alt ?? null;
  };

  // 4) il-ilçe listesindeki her ilçeyi eşle
  const iller = JSON.parse(oku('src/data/il-ilce.json'));
  const sonuc = {};
  const eslesmeyen = [];
  for (const { plaka, ad: ilAd, ilceler } of iller) {
    sonuc[plaka] = {};
    const ildeki = satirlar.filter((s) => anahtar(s.il) === anahtar(ilAd));
    for (const ilce of ilceler) {
      const aranan = ilce === 'Merkez' ? anahtar(ilAd) : anahtar(ADLIYE_ILCESI[`${ilAd}/${ilce}`] ?? ESANLAM[anahtar(ilce)] ?? ilce);
      const bulunan = ildeki.filter((s) => anahtar(s.mahal) === aranan);
      if (bulunan.length !== 1) {
        eslesmeyen.push(`${ilAd}/${ilce} (${bulunan.length} eşleşme)`);
        continue;
      }
      const s = bulunan[0];
      const adliyeTam = s.bagli ?? s.mahal;
      const a = faal.get(adliyeTam);
      if (!a) throw new Error(`Bağlı adliye faal listesinde yok: ${adliyeTam}`);
      // [adliye adı, adliyenin ili, resmî site alt alanı, ilçenin kendi adliyesi mi]
      sonuc[plaka][ilce] = [gosterim(adliyeTam), a.il, siteBul(a.acm), s.bagli ? 0 : 1];
    }
  }
  return { sonuc, eslesmeyen, satirSayisi: satirlar.length, faalSayisi: faal.size, sitesiz: [...sitesiz] };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('adliye-uret.mjs')) {
  const { sonuc, eslesmeyen, satirSayisi, faalSayisi, sitesiz } = uret();
  if (eslesmeyen.length) {
    console.error('Eşleşmeyen ilçeler:\n' + eslesmeyen.join('\n'));
    process.exit(1);
  }
  writeFileSync(resolve(kok, 'src/data/adliyeler.json'), JSON.stringify({ kaynak: KAYNAK, iller: sonuc }) + '\n');
  const ilceSayisi = Object.values(sonuc).reduce((t, x) => t + Object.keys(x).length, 0);
  console.log(`HSK satırı: ${satirSayisi}, faal adliye: ${faalSayisi}, eşlenen ilçe: ${ilceSayisi}`);
  if (sitesiz.length) console.log(`Bakanlık listesinde sitesi olmayan ACM: ${sitesiz.join(', ')}`);
}
