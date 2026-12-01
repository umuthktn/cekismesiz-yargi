// İlçe → tapu müdürlüğü verisini üretir: src/data/tapu-mudurlukleri.json
//
// Kaynak (resmî): Tapu ve Kadastro Genel Müdürlüğü (TKGM), bölge müdürlüklerinin "Bağlı Müdürlükler" sayfaları
//   https://www.tkgm.gov.tr/<bolge>-bm/bagli-mudurlukler  (bölge listesi: https://www.tkgm.gov.tr/tasra)
// Bu sayfalar her müdürlüğün adını, ilini, adresini, telefonunu ve e-postasını yayımlar.
// Ham liste olduğu gibi scripts/kaynak/tkgm-tapu-mudurlukleri.json dosyasında saklanır.
//
// Sitede gösterilen: ilçenin tapu müdürlüğü (TKGM'deki adı, adres, telefon, e-posta) ve ilin bağlı olduğu bölge
// müdürlüğünün resmî listesi. Ham listede bazı kayıtlar hatalı olduğu için şüpheli alanlar gizlenir
// (bkz. supheliAlanlar). Kurallar yalnızca listenin kendi içindeki çelişkilere bakar; dışarıdan bilgi eklenmez.
//
// Kullanım:
//   node scripts/tapu-uret.mjs                     ham kaynaktan src/data/tapu-mudurlukleri.json'ı üretir (ağ gerekmez)
//   node scripts/tapu-uret.mjs --indir             TKGM'den güncel listeyi indirir → scripts/kaynak/tkgm-tapu-mudurlukleri.json
//   node scripts/tapu-uret.mjs --indir --yazmadan  indirir, kayıtlı listeyle farkı sayar; hiçbir dosyaya yazmaz
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { anahtar } from './adliye-uret.mjs';
import { sayfaAl } from './lib/indir.mjs';

const kok = resolve(import.meta.dirname, '..');
export const HAM = 'scripts/kaynak/tkgm-tapu-mudurlukleri.json';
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

/**
 * TKGM'den güncel ham listeyi indirir; hiçbir dosyaya yazmaz. Bir sayfa bile inmezse veya bir bölge müdürlüğünün
 * sayfasında hiç tapu müdürlüğü yoksa hata verir.
 */
export async function hamIndir({ al = sayfaAl, bildir = () => {} } = {}) {
  const sayfa = (yol) => al(`TKGM ${yol}`, SITE + yol);
  // Bölge müdürlükleri: TKGM'nin taşra teşkilatı haritası ve ana sayfa menüsü
  const sluglar = new Set();
  for (const yol of ['/tasra', '/']) for (const m of (await sayfa(yol)).replace(/\\"/g, '"').matchAll(/["/]([a-z-]+-bm)["/]/g)) sluglar.add(m[1]);
  if (!sluglar.size) throw new Error('TKGM: bölge müdürlüğü listesi bulunamadı; sayfa biçimi değişmiş olabilir');
  const sayfalar = [];
  const kayitlar = [];
  for (const slug of [...sluglar].sort()) {
    const yol = `/${slug}/bagli-mudurlukler`;
    const bulunan = kayitlariAyikla(await sayfa(yol)).filter((k) => k.mudurlukTipi === 'Tapu');
    if (!bulunan.length) throw new Error(`TKGM ${yol}: sayfada tapu müdürlüğü bulunamadı; sayfa biçimi değişmiş olabilir`);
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
    bildir(`${slug}: ${bulunan.length} tapu müdürlüğü`);
  }
  const tarih = new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Istanbul' });
  kayitlar.sort((a, b) => a.il.localeCompare(b.il, 'tr') || a.ad.localeCompare(b.ad, 'tr'));
  return {
    kaynak: {
      ad: 'TKGM bölge müdürlükleri, Bağlı Müdürlükler sayfaları',
      url: `${SITE}/tasra`,
      tarih,
      not: 'Sayfalara gömülü müdürlük verisinden yalnızca tapu müdürlükleri alınmıştır. Alanlar olduğu gibi aktarılmış, yalnızca adreslerdeki satır sonu ve fazla boşluklar temizlenmiştir.',
      sayfalar,
    },
    kayitlar,
  };
}

async function indir(yazmadan) {
  const ham = await hamIndir({ bildir: console.log });
  const ozet = (k) => JSON.stringify(k);
  const eski = new Set(JSON.parse(readFileSync(resolve(kok, HAM), 'utf8')).kayitlar.map(ozet));
  const fark = ham.kayitlar.filter((k) => !eski.has(ozet(k))).length;
  console.log(`Toplam ${ham.kayitlar.length} tapu müdürlüğü, ${new Set(ham.kayitlar.map((k) => k.il)).size} il; kayıtlı listede aynısı olmayan: ${fark}`);
  if (yazmadan) return;
  writeFileSync(resolve(kok, HAM), JSON.stringify(ham, null, 1) + '\n');
  console.log(`Yazıldı: ${HAM}. Şimdi: npm run veri:tapu`);
}

/** "BURDUR/KEMER TAPU MÜDÜRLÜĞÜ" → "kemer": ad kökü, il adıyla yapılan ayrım ("/İL") atılır */
function adKoku(k) {
  const parcalar = k.ad.replace(/\s*Tapu Müdürlüğü\s*$/i, '').split('/');
  return anahtar(parcalar.length > 1 ? parcalar.filter((p) => anahtar(p) !== anahtar(k.il)).join('/') : parcalar[0]);
}

/**
 * Müdürlüğün sitede ve dilekçede kullanılan adı: TKGM listesindeki ad, kendimiz türetmeden. Listede adın tamamı
 * BÜYÜK harfle yazılmışsa yalnızca harf büyüklüğü düzeltilir ("HAYRAT TAPU MÜDÜRLÜĞÜ" → "Hayrat Tapu Müdürlüğü",
 * "BURDUR/KEMER TAPU MÜDÜRLÜĞÜ" → "Burdur/Kemer Tapu Müdürlüğü"); karışık yazılmış adlar olduğu gibi kalır.
 */
export function resmiAd(ad) {
  const s = ad.trim().replace(/\s+/g, ' ');
  if (s !== s.toLocaleUpperCase('tr-TR')) return s;
  return s.toLocaleLowerCase('tr-TR').replace(/(^|[\s/])(\p{L})/gu, (_, once, harf) => once + harf.toLocaleUpperCase('tr-TR'));
}

const rakamlar = (t) => t.replace(/\D/g, '').replace(/^0+/, '');
const EPOSTA = /^[a-z0-9._-]+@tkgm\.gov\.tr$/i;

/**
 * Şüpheli alanlar: Map(kayıt → Set('adres' | 'telefon' | 'ePosta')).
 * eslesme: Map(kayıt → { il: eşlendiği ilin adı, ilDuzeltildi: TKGM'deki il alanı farklı mı })
 *  - telefon: aynı numara farklı illerdeki kayıtlarda veya 3+ kayıtta geçiyor (ortak/yer tutucu numara)
 *  - telefon: alan kodunu aynı ildeki başka hiçbir kayıt kullanmıyor ya da numara 10 haneden kısa
 *  - ePosta: "…@tkgm.gov.tr" biçiminde değil ya da başka bir kayıtla aynı
 *  - adres + telefon: kaydın il alanı hatalı girilmiş (ilçe başka ile ait)
 *  - boş alan da gösterilmez
 */
export function supheliAlanlar(kayitlar, eslesme) {
  const supheli = new Map(kayitlar.map((k) => [k, new Set()]));
  const isaretle = (k, ...alanlar) => alanlar.forEach((a) => supheli.get(k).add(a));
  const grupla = (anahtarFn) => {
    const g = new Map();
    for (const k of kayitlar) g.set(anahtarFn(k), [...(g.get(anahtarFn(k)) ?? []), k]);
    return g;
  };
  const ilAdi = (k) => eslesme.get(k)?.il ?? k.il;

  for (const grup of grupla((k) => rakamlar(k.telefon)).values()) {
    if (grup.length >= 3 || new Set(grup.map(ilAdi)).size > 1) grup.forEach((k) => isaretle(k, 'telefon'));
  }
  const ilKodlari = grupla((k) => `${ilAdi(k)}|${rakamlar(k.telefon).slice(0, 3)}`);
  for (const k of kayitlar) {
    const t = rakamlar(k.telefon);
    if (t.length < 10 || ilKodlari.get(`${ilAdi(k)}|${t.slice(0, 3)}`).length < 2) isaretle(k, 'telefon');
  }
  for (const grup of grupla((k) => k.ePosta.toLowerCase()).values()) {
    if (grup.length > 1) grup.forEach((k) => isaretle(k, 'ePosta'));
  }
  for (const k of kayitlar) {
    if (!EPOSTA.test(k.ePosta)) isaretle(k, 'ePosta');
    if (eslesme.get(k)?.ilDuzeltildi) isaretle(k, 'adres', 'telefon');
    for (const alan of ['adres', 'telefon', 'ePosta']) if (!k[alan]) isaretle(k, alan);
  }
  return supheli;
}

/**
 * Ham kaynaktaki tapu müdürlüklerini il-ilçe listesindeki ilçelere eşler.
 * Her ilçenin TKGM listesinde tam olarak bir tapu müdürlüğü olmalı; yoksa "eslesmeyen" listesine düşer.
 * Sonuç: iller[plaka] = { bolge: [bölge müdürlüğü adı, sayfa kısa adı], ilceler: { İlçe: [ad, adres, telefon, ePosta] } }
 * ad: TKGM listesindeki müdürlük adı (resmiAd); şüpheli iletişim alanları null yazılır.
 * ham: varsayılan olarak kayıtlı liste; bekçi güncel listeyi vererek aynı eşlemeyi geçici olarak üretir.
 */
export function uret({ ham = JSON.parse(readFileSync(resolve(kok, HAM), 'utf8')), iller = JSON.parse(readFileSync(resolve(kok, 'src/data/il-ilce.json'), 'utf8')) } = {}) {
  // "il|ad kökü" → kayıtlar (her ilçe için tüm listeyi taramamak için)
  const dizin = new Map();
  for (const k of ham.kayitlar) {
    const a = `${anahtar(k.il)}|${adKoku(k)}`;
    dizin.set(a, [...(dizin.get(a) ?? []), k]);
  }
  const eslesme = new Map(); // kayıt → { il, ilDuzeltildi }
  const ilceKaydi = []; // [plaka, ilçe, kayıt]
  const eslesmeyen = []; // { il, ilce, sayi: listede kaç karşılığı bulundu } veya { il, bolgeSayisi }
  const bolgeler = {};
  for (const { plaka, ad: ilAd, ilceler } of iller) {
    const ildeki = new Map();
    for (const ilceAd of ilceler) {
      const [aranIl, aranAd] = ESANLAM[`${ilAd}/${ilceAd}`] ?? [ilAd, ilceAd === 'Merkez' ? ilAd : ilceAd];
      const bulunan = dizin.get(`${anahtar(aranIl)}|${anahtar(aranAd)}`) ?? [];
      if (bulunan.length !== 1) {
        eslesmeyen.push({ il: ilAd, ilce: ilceAd, sayi: bulunan.length });
        continue;
      }
      const k = bulunan[0];
      eslesme.set(k, { il: ilAd, ilDuzeltildi: anahtar(k.il) !== anahtar(ilAd) });
      ilceKaydi.push([plaka, ilceAd, k]);
      ildeki.set(new URL(k.sayfa).pathname.split('/')[1], k.bolge);
    }
    if (ildeki.size !== 1) eslesmeyen.push({ il: ilAd, bolgeSayisi: ildeki.size });
    const [[slug, bolge] = []] = ildeki;
    bolgeler[plaka] = [bolge, slug];
  }

  const supheli = supheliAlanlar(ham.kayitlar, eslesme);
  const sonuc = Object.fromEntries(Object.entries(bolgeler).map(([plaka, bolge]) => [plaka, { bolge, ilceler: {} }]));
  const gizlenen = { adres: 0, telefon: 0, ePosta: 0 };
  for (const [plaka, ilce, k] of ilceKaydi) {
    const s = supheli.get(k);
    s.forEach((a) => gizlenen[a]++);
    sonuc[plaka].ilceler[ilce] = [resmiAd(k.ad), ...['adres', 'telefon', 'ePosta'].map((a) => (s.has(a) ? null : k[a]))];
  }
  const artan = ham.kayitlar.filter((k) => !eslesme.has(k)).map((k) => ({ il: k.il, ad: k.ad }));
  const { url, tarih } = ham.kaynak;
  return {
    veri: { kaynak: { ad: 'TKGM Bağlı Müdürlükler listesi', url, tarih }, iller: sonuc },
    eslesmeyen,
    artan,
    gizlenen,
    // Her ilçenin eşlendiği ham kayıttaki ad (testler, sitedeki adın TKGM'dekiyle aynı olduğunu bununla denetler)
    eslesmeler: ilceKaydi.map(([plaka, ilce, k]) => ({ plaka, ilce, tkgmAdi: k.ad, kayit: k })),
    kayitSayisi: ham.kayitlar.length,
    ilceSayisi: eslesme.size,
  };
}

if (process.argv[1]?.endsWith('tapu-uret.mjs')) {
  if (process.argv.includes('--indir')) await indir(process.argv.includes('--yazmadan'));
  else {
    const { veri, eslesmeyen, artan, gizlenen, kayitSayisi, ilceSayisi } = uret();
    if (eslesmeyen.length || artan.length) {
      if (eslesmeyen.length) console.error(`Eşleşmeyenler:\n${eslesmeyen.map((e) => (e.ilce ? `${e.il}/${e.ilce} (${e.sayi} eşleşme)` : `${e.il}: ${e.bolgeSayisi} bölge müdürlüğü`)).join('\n')}`);
      if (artan.length) console.error(`Hiçbir ilçeye eşlenmeyen müdürlükler:\n${artan.map((a) => `${a.il}/${a.ad}`).join('\n')}`);
      process.exit(1);
    }
    writeFileSync(resolve(kok, 'src/data/tapu-mudurlukleri.json'), JSON.stringify(veri) + '\n');
    console.log(`Ham kayıt: ${kayitSayisi}, eşlenen ilçe: ${ilceSayisi}, il: ${Object.keys(veri.iller).length}`);
    console.log(`Şüpheli olduğu için gizlenen: ${gizlenen.adres} adres, ${gizlenen.telefon} telefon, ${gizlenen.ePosta} e-posta`);
  }
}
