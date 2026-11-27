// Resmî mevzuat metinlerini mevzuat.gov.tr'den indirir, düz metne çevirir ve scripts/kaynak/mevzuat/ altına
// kaydeder. Ardından yeni işlemlerin dayandığı maddeleri bu metinlerden aynen ayıklayıp
// scripts/kaynak/yeni-islemler-alintilar.md dosyasına yazar.
//
// Çalıştırma: npm run veri:mevzuat          (indir + alıntıları üret)
//             node scripts/mevzuat-al.mjs --yalniz-alinti   (indirmeden, kayıtlı metinlerden alıntıları üret)
//
// İndirme başarısız olursa betik durur ve hiçbir dosyayı değiştirmez. Metin asla elle yazılmaz.
// Kaynak testi (tests/mevzuat-kaynak.test.js) islemler.json'daki her madde atfını bu metinlerde arar.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { KANUNLAR, MEVZUAT_KLASORU, htmlDenMetne, iframeAdresi, kayitliMetin, maddeleriAyir, resmiAdres } from './lib/mevzuat-metin.mjs';

const kok = resolve(import.meta.dirname, '..');
const bugun = new Date().toISOString().slice(0, 10);

// Yeni işlemlerin (vesayet, kıymetli evrak, gaiplik, vasiyetname) atıf yaptığı maddeler
const ALINTILAR = [
  { baslik: 'Ortak: Çekişmesiz yargı (HMK)', kanun: 'HMK', maddeler: ['382', '383', '384'] },
  { baslik: 'Vasi atanması (vesayet)', kanun: 'TMK', maddeler: ['397', '404', '405', '406', '407', '408', '409', '410', '411', '413', '414', '415', '420', '432', '438'] },
  { baslik: 'Kıymetli evrak iptali', kanun: 'TTK', maddeler: ['4', '5', '35', '651', '652', '757', '758', '759', '760', '761', '762', '763', '764', '765', '778', '818'] },
  { baslik: 'Gaiplik kararı', kanun: 'TMK', maddeler: ['31', '32', '33', '34', '35', '588'] },
  { baslik: 'Vasiyetnamenin açılması', kanun: 'TMK', maddeler: ['532', '538', '539', '540', '541', '559', '576', '595', '596', '597', '598'] },
];

async function indir(ad, k) {
  const adres = iframeAdresi(k);
  let yanit;
  try {
    yanit = await fetch(adres, { headers: { 'User-Agent': 'Mozilla/5.0 (cekismesiz-yargi-rehberi mevzuat-al)' } });
  } catch (hata) {
    throw new Error(`${ad}: bağlantı kurulamadı (${hata.message})`);
  }
  if (!yanit.ok) throw new Error(`${ad}: HTTP ${yanit.status}`);
  const metin = htmlDenMetne(await yanit.text());
  const madde = maddeleriAyir(metin);
  if (madde.size < 10) throw new Error(`${ad}: sayfada madde bulunamadı (${madde.size}); sayfa biçimi değişmiş olabilir`);
  return { adres, metin, maddeSayisi: madde.size };
}

async function hepsiniIndir() {
  const sonuclar = {};
  // Önce hepsi indirilir; biri bile başarısızsa hiçbir dosya yazılmaz
  for (const [ad, k] of Object.entries(KANUNLAR)) sonuclar[ad] = await indir(ad, k);
  mkdirSync(resolve(kok, MEVZUAT_KLASORU), { recursive: true });
  for (const [ad, k] of Object.entries(KANUNLAR)) {
    const { adres, metin, maddeSayisi } = sonuclar[ad];
    const baslik = [
      `Kaynak: ${adres}`,
      `Resmî sayfa: ${resmiAdres(k)}`,
      `İndirme tarihi: ${bugun}`,
      'Üretici: scripts/mevzuat-al.mjs (npm run veri:mevzuat). Elle düzenlemeyin; metin mevzuat.gov.tr HTML çıktısından otomatik çevrilmiştir.',
      '----',
    ].join('\n');
    writeFileSync(resolve(kok, MEVZUAT_KLASORU, k.dosya), `${baslik}\n${metin}\n`);
    console.log(`${ad} (${k.no}): ${maddeSayisi} madde → ${MEVZUAT_KLASORU}/${k.dosya}`);
  }
}

function alintilariYaz() {
  const parcalar = [
    '# Yeni işlemlerin dayandığı maddeler (resmî metinden aynen)',
    '',
    `Üretici: \`scripts/mevzuat-al.mjs\` (npm run veri:mevzuat). Elle düzenlemeyin. Metinler \`${MEVZUAT_KLASORU}/\` altındaki`,
    'kayıtlı dosyalardan ayıklanmıştır; her dosyanın başında kaynak adresi ve indirme tarihi yazar.',
    '',
  ];
  for (const g of ALINTILAR) {
    const metin = kayitliMetin(kok, g.kanun);
    if (!metin) throw new Error(`${g.kanun} metni kayıtlı değil; önce npm run veri:mevzuat çalıştırın`);
    const maddeler = maddeleriAyir(metin);
    parcalar.push(`## ${g.baslik} — ${g.kanun} (${KANUNLAR[g.kanun].no})`, '');
    for (const no of g.maddeler) {
      const m = maddeler.get(no);
      if (!m) throw new Error(`${g.kanun} m. ${no} kayıtlı metinde bulunamadı`);
      parcalar.push(`### ${g.kanun} m. ${no}`, '', ...m.split('\n').map((s) => `> ${s}`), '');
    }
  }
  writeFileSync(resolve(kok, 'scripts/kaynak/yeni-islemler-alintilar.md'), parcalar.join('\n'));
  console.log(`Alıntılar: scripts/kaynak/yeni-islemler-alintilar.md (${ALINTILAR.reduce((t, g) => t + g.maddeler.length, 0)} madde)`);
}

try {
  if (!process.argv.includes('--yalniz-alinti')) await hepsiniIndir();
  alintilariYaz();
} catch (hata) {
  console.error(`DURDU: ${hata.message}\nMetin elle yazılmadı; indirmeyi daha sonra tekrar deneyin.`);
  process.exit(1);
}
