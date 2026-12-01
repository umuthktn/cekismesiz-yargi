// İlçe → bağlı adliye verisini üretir: src/data/adliyeler.json
// Kaynaklar (resmî), indirme ve çevirme: scripts/lib/adliye-kaynak.mjs
//  - HSK "Adli Yargı Rehberi" (PDF): https://www.hsk.gov.tr/adli-ve-idari-yargi-listesi
//    → scripts/kaynak/hsk-adli-yargi-rehberi.txt (rehberin tarihi ve adresi: hsk-adli-yargi-rehberi.kaynak.json)
//    Biçim: "@İl" satırı; "#ACM:mahal,mahal>bağlıAdliye,..." (">" yoksa ilçenin kendi adliyesi faal)
//  - Adalet Bakanlığı ağır ceza merkezi adliye siteleri: https://www.adalet.gov.tr/Birimler/ACM
//    → scripts/kaynak/adalet-acm-siteleri.txt ("AD=altalan" → https://altalan.adalet.gov.tr)
// Kullanım:
//   node scripts/adliye-uret.mjs                     kayıtlı kaynaklardan src/data/adliyeler.json'ı üretir (ağ gerekmez)
//   node scripts/adliye-uret.mjs --indir             güncel kaynakları indirir → scripts/kaynak/ (sonra yeniden üretin)
//   node scripts/adliye-uret.mjs --indir --yazmadan  indirir, kayıtlı dosyalarla farkı gösterir; hiçbir dosyaya yazmaz
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const kok = resolve(import.meta.dirname, '..');
const oku = (p) => readFileSync(resolve(kok, p), 'utf8').replace(/\r\n/g, '\n');

export const DOSYALAR = {
  hsk: 'scripts/kaynak/hsk-adli-yargi-rehberi.txt',
  hskKaynak: 'scripts/kaynak/hsk-adli-yargi-rehberi.kaynak.json',
  acm: 'scripts/kaynak/adalet-acm-siteleri.txt',
};
const HSK_URL = 'https://www.hsk.gov.tr/adli-ve-idari-yargi-listesi';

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

/** Varsayılan: kayıtlı kaynaklar. Bekçi, güncel metinleri vererek aynı eşlemeyi geçici olarak üretir. */
export function uret({ hsk = oku(DOSYALAR.hsk), acm: acmListesi = oku(DOSYALAR.acm), iller = JSON.parse(oku('src/data/il-ilce.json')) } = {}) {
  // 1) HSK satırları
  const satirlar = []; // { il, acm, mahal, bagli|null }
  let il = null;
  for (const satir of hsk.split('\n')) {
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
    acmListesi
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
  const sonuc = {};
  const eslesmeyen = []; // { il, ilce, sayi: HSK listesinde kaç karşılığı bulundu }
  const eslesen = new Set();
  for (const { plaka, ad: ilAd, ilceler } of iller) {
    sonuc[plaka] = {};
    const ildeki = satirlar.filter((s) => anahtar(s.il) === anahtar(ilAd));
    for (const ilce of ilceler) {
      const aranan = ilce === 'Merkez' ? anahtar(ilAd) : anahtar(ADLIYE_ILCESI[`${ilAd}/${ilce}`] ?? ESANLAM[anahtar(ilce)] ?? ilce);
      const bulunan = ildeki.filter((s) => anahtar(s.mahal) === aranan);
      if (bulunan.length !== 1) {
        eslesmeyen.push({ il: ilAd, ilce, sayi: bulunan.length });
        continue;
      }
      const s = bulunan[0];
      eslesen.add(s);
      const adliyeTam = s.bagli ?? s.mahal;
      const a = faal.get(adliyeTam);
      if (!a) throw new Error(`Bağlı adliye faal listesinde yok: ${adliyeTam}`);
      // [adliye adı, adliyenin ili, resmî site alt alanı, ilçenin kendi adliyesi mi]
      sonuc[plaka][ilce] = [gosterim(adliyeTam), a.il, siteBul(a.acm), s.bagli ? 0 : 1];
    }
  }
  // Hiçbir ilçeye eşlenmeyen satırlar: il merkezinin adıyla geçen adliyeler (ör. "Adana")
  const artan = satirlar.filter((s) => !eslesen.has(s)).map((s) => ({ il: s.il, mahal: s.mahal, bagli: s.bagli }));
  return { sonuc, eslesmeyen, artan, satirSayisi: satirlar.length, faalSayisi: faal.size, sitesiz: [...sitesiz] };
}

async function indir(yazmadan) {
  const { adliyeKaynaklariniIndir } = await import('./lib/adliye-kaynak.mjs');
  const { hsk, acm } = await adliyeKaynaklariniIndir();
  console.log(`HSK rehberi: ${hsk.tarih ?? 'tarihi belirlenemedi'}, ${hsk.satirSayisi} satır (${hsk.adres})`);
  const yeni = { [DOSYALAR.hsk]: hsk.metin, [DOSYALAR.acm]: acm.metin };
  for (const [dosya, metin] of Object.entries(yeni)) {
    const eski = oku(dosya);
    if (eski === metin) {
      console.log(`${dosya}: kayıtlı dosyayla birebir aynı`);
      continue;
    }
    const [a, b] = [eski.split('\n'), metin.split('\n')];
    console.log(`${dosya}: FARKLI`);
    for (const s of a.filter((x) => !b.includes(x))) console.log(`  - ${s}`);
    for (const s of b.filter((x) => !a.includes(x))) console.log(`  + ${s}`);
  }
  if (yazmadan) return;
  if (!hsk.tarih) throw new Error('HSK rehberinin tarihi belirlenemedi; hiçbir dosya yazılmadı');
  for (const [dosya, metin] of Object.entries(yeni)) writeFileSync(resolve(kok, dosya), metin);
  writeFileSync(resolve(kok, DOSYALAR.hskKaynak), JSON.stringify({ tarih: hsk.tarih, pdf: hsk.adres }, null, 1) + '\n');
  console.log('Kaynak dosyalar yazıldı. Şimdi: npm run veri:adliye');
}

if (process.argv[1]?.endsWith('adliye-uret.mjs') && process.argv.includes('--indir')) await indir(process.argv.includes('--yazmadan'));
else if (process.argv[1]?.endsWith('adliye-uret.mjs')) {
  const { sonuc, eslesmeyen, satirSayisi, faalSayisi, sitesiz } = uret();
  if (eslesmeyen.length) {
    console.error('Eşleşmeyen ilçeler:\n' + eslesmeyen.map((e) => `${e.il}/${e.ilce} (${e.sayi} eşleşme)`).join('\n'));
    process.exit(1);
  }
  const kaynak = { ad: 'HSK Adli Yargı Rehberi', tarih: JSON.parse(oku(DOSYALAR.hskKaynak)).tarih, url: HSK_URL };
  writeFileSync(resolve(kok, 'src/data/adliyeler.json'), JSON.stringify({ kaynak, iller: sonuc }) + '\n');
  const ilceSayisi = Object.values(sonuc).reduce((t, x) => t + Object.keys(x).length, 0);
  console.log(`HSK satırı: ${satirSayisi}, faal adliye: ${faalSayisi}, eşlenen ilçe: ${ilceSayisi}`);
  if (sitesiz.length) console.log(`Bakanlık listesinde sitesi olmayan ACM: ${sitesiz.join(', ')}`);
}
