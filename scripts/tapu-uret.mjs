// İlçe → tapu müdürlüğü verisini üretir: src/data/tapu-mudurlukleri.json
//
// Kaynak (resmî): Tapu ve Kadastro Genel Müdürlüğü (TKGM), bölge müdürlüklerinin "Bağlı Müdürlükler" sayfaları
//   https://www.tkgm.gov.tr/<bolge>-bm/bagli-mudurlukler  (bölge listesi: https://www.tkgm.gov.tr/tasra)
// Bu sayfalar her müdürlüğün adını, ilini, adresini, telefonunu ve e-postasını yayımlar.
// Ham liste olduğu gibi scripts/kaynak/tkgm-tapu-mudurlukleri.json dosyasında saklanır.
//
// Sitede gösterilen: ilçenin tapu müdürlüğünün adı ve ilin bağlı olduğu bölge müdürlüğünün resmî listesi
// (o listede her müdürlüğün adresi, telefonu ve e-postası var).
// Adres ve telefon şimdilik sitede gösterilmiyor: ham listede bazı kayıtlar hatalı (ör. Bingöl, Elazığ, Malatya
// ve Tunceli'deki 40 müdürlük aynı telefonu paylaşıyor). Ayrıntı: PLAN.md.
//
// Kullanım:
//   node scripts/tapu-uret.mjs --indir   TKGM'den güncel listeyi indirir → scripts/kaynak/tkgm-tapu-mudurlukleri.json
//   node scripts/tapu-uret.mjs           ham kaynaktan src/data/tapu-mudurlukleri.json'ı üretir (ağ gerekmez)
import { get } from 'node:https';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { anahtar } from './adliye-uret.mjs';

const kok = resolve(import.meta.dirname, '..');
const HAM = 'scripts/kaynak/tkgm-tapu-mudurlukleri.json';
const SITE = 'https://www.tkgm.gov.tr';

// TKGM listesindeki ad/il ile il-ilçe verisindeki ad arasındaki bilinen farklar.
// Anahtar: "İl/İlçe" (il-ilçe verisindeki hâli). Değer: TKGM listesindeki il ve müdürlük adı ("Tapu Müdürlüğü" öncesi).
// Eşleşmeyen bir ilçe çıkarsa üretim durur; buraya yalnızca resmî listede açıkça karşılığı görülen kayıtlar eklenir.
const ESANLAM = {
  'Kırıkkale/Bahşılı': ['KIRIKKALE', 'Bahşili'], // TKGM'de "Bahşili" yazılmış
  'Tokat/Başçiftlik': ['TOKAT', 'Başçiflik'], // TKGM'de "Başçiflik" yazılmış
  'Zonguldak/Ereğli': ['ZONGULDAK', 'Kdz. Ereğli'],
  'Malatya/Hekimhan': ['ELAZIĞ', 'Hekimhan'], // TKGM'de il alanı "ELAZIĞ" girilmiş (Elazığ Bölge Müdürlüğü listesinde)
  'Bingöl/Karlıova': ['ELAZIĞ', 'Karlıova'], // aynı durum
};

/** Sayfadaki kaçış artıklarını (yazı olarak "\r\n") ve fazla boşlukları temizler */
const temizle = (s) => (s ?? '').replace(/\\[rnt]/g, ' ').replace(/\s+/g, ' ').trim();

/** TKGM sayfasındaki gömülü veriden müdürlük kayıtlarını çıkarır */
function kayitlariAyikla(html) {
  const duz = html.replace(/\\"/g, '"');
  const kayitlar = new Map();
  for (const m of duz.matchAll(/\{"faks":(?:(?!\{"faks").)*?"__isCompanyOnly":(?:true|false)\}/g)) {
    const k = JSON.parse(m[0]);
    kayitlar.set(k.slug, k);
  }
  return [...kayitlar.values()];
}

/** Sayfayı indirir. (Node'un fetch'i bu sunucuda bağlantı zaman aşımına düşebildiği için https modülü kullanılır.) */
function al(yol) {
  return new Promise((tamam, hata) => {
    const istek = get(SITE + yol, { headers: { 'User-Agent': 'Mozilla/5.0 (veri uretici)' }, timeout: 60_000 }, (yanit) => {
      if (yanit.statusCode !== 200) return hata(new Error(`${yol}: HTTP ${yanit.statusCode}`));
      yanit.setEncoding('utf8');
      let govde = '';
      yanit.on('data', (parca) => (govde += parca));
      yanit.on('end', () => tamam(govde));
    });
    istek.on('timeout', () => istek.destroy(new Error(`${yol}: zaman aşımı`)));
    istek.on('error', hata);
  });
}

async function indir() {
  // Bölge müdürlükleri: TKGM'nin taşra teşkilatı haritası ve ana sayfa menüsü
  const sluglar = new Set();
  for (const yol of ['/tasra', '/']) for (const m of (await al(yol)).replace(/\\"/g, '"').matchAll(/["/]([a-z-]+-bm)["/]/g)) sluglar.add(m[1]);
  const sayfalar = [];
  const kayitlar = [];
  for (const slug of [...sluglar].sort()) {
    const yol = `/${slug}/bagli-mudurlukler`;
    const bulunan = kayitlariAyikla(await al(yol)).filter((k) => k.mudurlukTipi === 'Tapu');
    sayfalar.push({ url: SITE + yol, tapuMudurlugu: bulunan.length });
    for (const k of bulunan)
      kayitlar.push({
        ad: k.mudurlukAdi.trim(),
        il: k.sehir.trim(),
        adres: temizle(k.adres),
        telefon: k.telefon?.trim() ?? '',
        ePosta: k.ePosta?.trim() ?? '',
        bolge: k.bolgeMudurlugu?.trim() ?? '',
        sayfa: `${SITE}/${k.slug}`,
      });
    console.log(`${slug}: ${bulunan.length} tapu müdürlüğü`);
  }
  const tarih = new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Istanbul' });
  kayitlar.sort((a, b) => a.il.localeCompare(b.il, 'tr') || a.ad.localeCompare(b.ad, 'tr'));
  const ham = {
    kaynak: {
      ad: 'TKGM bölge müdürlükleri, Bağlı Müdürlükler sayfaları',
      url: `${SITE}/tasra`,
      tarih,
      not: 'Sayfalara gömülü müdürlük verisinden yalnızca tapu müdürlükleri alınmıştır. Alanlar olduğu gibi aktarılmış, yalnızca adreslerdeki satır sonu ve fazla boşluklar temizlenmiştir.',
      sayfalar,
    },
    kayitlar,
  };
  writeFileSync(resolve(kok, HAM), JSON.stringify(ham, null, 1) + '\n');
  console.log(`Toplam ${kayitlar.length} tapu müdürlüğü, ${new Set(kayitlar.map((k) => k.il)).size} il → ${HAM}`);
}

/** "BURDUR/KEMER TAPU MÜDÜRLÜĞÜ" → "kemer": ad kökü, il adıyla yapılan ayrım ("/İL") atılır */
function adKoku(k) {
  const parcalar = k.ad.replace(/\s*Tapu Müdürlüğü\s*$/i, '').split('/');
  return anahtar(parcalar.length > 1 ? parcalar.filter((p) => anahtar(p) !== anahtar(k.il)).join('/') : parcalar[0]);
}

/**
 * Ham kaynaktaki tapu müdürlüklerini il-ilçe listesindeki ilçelere eşler.
 * Her ilçenin TKGM listesinde tam olarak bir tapu müdürlüğü olmalı; yoksa "eslesmeyen" listesine düşer.
 * Sonuç (sitede kullanılan): her il için bağlı olduğu bölge müdürlüğü → [ad, sayfa kısa adı].
 * İlçenin müdürlüğü sitede "{İlçe} Tapu Müdürlüğü" olarak gösterilir (Merkez ilçede il adıyla).
 */
export function uret() {
  const ham = JSON.parse(readFileSync(resolve(kok, HAM), 'utf8'));
  const iller = JSON.parse(readFileSync(resolve(kok, 'src/data/il-ilce.json'), 'utf8'));
  // "il|ad kökü" → kayıtlar (her ilçe için tüm listeyi taramamak için)
  const dizin = new Map();
  for (const k of ham.kayitlar) {
    const a = `${anahtar(k.il)}|${adKoku(k)}`;
    dizin.set(a, [...(dizin.get(a) ?? []), k]);
  }
  const kullanilan = new Set();
  const eslesmeyen = [];
  const sonuc = {};
  for (const { plaka, ad: ilAd, ilceler } of iller) {
    const bolgeler = new Map();
    for (const ilceAd of ilceler) {
      const [aranIl, aranAd] = ESANLAM[`${ilAd}/${ilceAd}`] ?? [ilAd, ilceAd === 'Merkez' ? ilAd : ilceAd];
      const bulunan = dizin.get(`${anahtar(aranIl)}|${anahtar(aranAd)}`) ?? [];
      if (bulunan.length !== 1) {
        eslesmeyen.push(`${ilAd}/${ilceAd} (${bulunan.length} eşleşme)`);
        continue;
      }
      const k = bulunan[0];
      kullanilan.add(k);
      const slug = new URL(k.sayfa).pathname.split('/')[1];
      bolgeler.set(slug, k.bolge);
    }
    if (bolgeler.size !== 1) eslesmeyen.push(`${ilAd}: ${bolgeler.size} bölge müdürlüğü`);
    const [[slug, bolge] = []] = bolgeler;
    sonuc[plaka] = [bolge, slug];
  }
  const artan = ham.kayitlar.filter((k) => !kullanilan.has(k)).map((k) => `${k.il}/${k.ad}`);
  const { url, tarih } = ham.kaynak;
  return { veri: { kaynak: { ad: 'TKGM Bağlı Müdürlükler listesi', url, tarih }, iller: sonuc }, eslesmeyen, artan, kayitSayisi: ham.kayitlar.length, ilceSayisi: kullanilan.size };
}

if (process.argv[1]?.endsWith('tapu-uret.mjs')) {
  if (process.argv.includes('--indir')) await indir();
  else {
    const { veri, eslesmeyen, artan, kayitSayisi, ilceSayisi } = uret();
    if (eslesmeyen.length || artan.length) {
      if (eslesmeyen.length) console.error(`Eşleşmeyenler:\n${eslesmeyen.join('\n')}`);
      if (artan.length) console.error(`Hiçbir ilçeye eşlenmeyen müdürlükler:\n${artan.join('\n')}`);
      process.exit(1);
    }
    writeFileSync(resolve(kok, 'src/data/tapu-mudurlukleri.json'), JSON.stringify(veri) + '\n');
    console.log(`Ham kayıt: ${kayitSayisi}, eşlenen ilçe: ${ilceSayisi}, il: ${Object.keys(veri.iller).length}`);
  }
}
