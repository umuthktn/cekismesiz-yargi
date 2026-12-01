// Adliye verisinin iki resmî kaynağını indirir ve kayıtlı biçime çevirir. Hiçbir dosyaya yazmaz.
//  - HSK "Adli Yargı Rehberi" (PDF): https://www.hsk.gov.tr/adli-ve-idari-yargi-listesi
//    → scripts/kaynak/hsk-adli-yargi-rehberi.txt biçimi ("@İl", "#ACM:mahal,mahal>bağlıAdliye")
//  - Adalet Bakanlığı ağır ceza merkezi (ACM) adliye siteleri: https://www.adalet.gov.tr/Birimler/ACM
//    → scripts/kaynak/adalet-acm-siteleri.txt biçimi ("AD=altalan")
//
// PDF'in her satırı ve sütunu denetlenir; beklenmeyen bir şey görülürse (kayıp satır, tanınmayan sütun veya faaliyet
// durumu) tahmin yürütülmez, hata verilir.
import { sayfaAl } from './indir.mjs';

export const HSK_SAYFA = 'https://www.hsk.gov.tr/adli-ve-idari-yargi-listesi';
export const ACM_SAYFA = 'https://www.adalet.gov.tr/Birimler/ACM';

const EN_AZ_SATIR = 900; // 81 il, 973 ilçe; rehberde il merkezleri ayrıca geçer (21.10.2026: 1004 satır)
const EN_AZ_SITE = 100;

// ---- HSK sayfası: güncel PDF'in bağlantısı

const tarihYaz = ([, g, a, y]) => `${g}.${a}.${y}`;

/**
 * Sayfadaki Adli Yargı Rehberi bağlantısı: { adres, tarih }. Bağlantı, PDF'in adından ("…adli-rehber-21102026pdf.pdf")
 * veya yazısından ("Ağır Ceza Merkezleri") tanınır. Tam olarak bir tane yoksa hata verir.
 */
export function rehberBaglantisi(html) {
  const adresler = new Set();
  for (const m of html.matchAll(/<a\s[^>]*?href=(?:"([^"]+)"|'([^']+)'|([^\s>]+))[^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = (m[1] ?? m[2] ?? m[3]).replace(/&amp;/g, '&');
    if (!/\.pdf$/i.test(href)) continue;
    const yazi = m[4].replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    if (/adli-?(?:yargi-?)?rehber/i.test(href) || yazi === 'Ağır Ceza Merkezleri') adresler.add(new URL(href, HSK_SAYFA).href);
  }
  if (adresler.size !== 1) throw new Error(`HSK sayfası: Adli Yargı Rehberi bağlantısı ${adresler.size ? `belirsiz (${[...adresler].join(', ')})` : 'bulunamadı'}; sayfa değişmiş olabilir`);
  const [adres] = adresler;
  if (new URL(adres).host !== new URL(HSK_SAYFA).host) throw new Error(`HSK sayfası: rehber bağlantısı başka bir siteye gidiyor (${adres})`);
  const t = adres.match(/rehber\D*(\d{2})\.?(\d{2})\.?(20\d{2})/i);
  return { adres, tarih: t ? tarihYaz(t) : null };
}

// ---- PDF → satırlar

const SUTUNLAR = { sira: 'Sıra No', mahal: 'Mahal / İlçe', bolge: 'Bölge', teskilat: 'Teşkilatı', durum: 'Faaliyet Durumu', bagli: 'İlçenin Bağlı Olduğu', acm: 'ACM', il: 'İli' };
const DURUMLAR = ['Faal', 'Faal Değil', 'Birleştirildi', 'Teşkilat Kurulmadı'];
const SATIR_YARICAPI = 8.5; // satırlar ~17 pt aralıklı; iki satıra taşan hücre ±5,5 pt kayar
const SUTUN_PAYI = 8; // hücreler sütuna ortalanmış
const ALT_YAZI = /^(?:- Hâkimler ve Savcılar Kurulu -|\d+ ?\/ ?\d+)$/;

/** Bir hücrenin parçaları: yukarıdan aşağı, soldan sağa birleştirilir (iki satıra taşan ad tek ad olur). */
function hucreMetni(parcalar) {
  const sirali = [...parcalar].sort((a, b) => (Math.abs(a.y - b.y) > 3 ? b.y - a.y : a.x - b.x));
  let metin = '';
  sirali.forEach((p, i) => {
    const once = sirali[i - 1];
    if (once && (Math.abs(once.y - p.y) > 3 || p.x - (once.x + once.w) > 1)) metin += ' ';
    metin += p.s;
  });
  return metin.replace(/\s+/g, ' ').trim();
}

/** Bir sayfanın metin parçalarını ({ s, x, y, w }) tablo satırlarına çevirir. */
export function sayfaSatirlari(parcalar, sayfaNo) {
  const orta = (p) => p.x + p.w / 2;
  const siraBasligi = parcalar.find((p) => p.s.trim() === SUTUNLAR.sira);
  if (!siraBasligi) throw new Error(`HSK rehberi s. ${sayfaNo}: tablo başlığı bulunamadı; PDF biçimi değişmiş olabilir`);
  const baslikta = parcalar.filter((p) => Math.abs(p.y - siraBasligi.y) <= SATIR_YARICAPI);
  const merkez = {};
  for (const [ad, yazi] of Object.entries(SUTUNLAR)) {
    const p = baslikta.find((x) => x.s.trim() === yazi);
    if (!p) throw new Error(`HSK rehberi s. ${sayfaNo}: "${yazi}" sütunu bulunamadı; PDF biçimi değişmiş olabilir`);
    merkez[ad] = orta(p);
  }
  const govde = parcalar.filter((p) => p.s.trim() && p.y < siraBasligi.y - SATIR_YARICAPI);
  const satirlar = govde.filter((p) => /^\d+$/.test(p.s.trim()) && Math.abs(orta(p) - merkez.sira) <= SUTUN_PAYI).map((p) => ({ y: p.y, hucre: {} }));
  if (!satirlar.length) throw new Error(`HSK rehberi s. ${sayfaNo}: satır bulunamadı`);
  for (const p of govde) {
    const satir = satirlar.reduce((a, b) => (Math.abs(b.y - p.y) < Math.abs(a.y - p.y) ? b : a));
    if (Math.abs(satir.y - p.y) > SATIR_YARICAPI) {
      if (ALT_YAZI.test(p.s.trim())) continue;
      throw new Error(`HSK rehberi s. ${sayfaNo}: hiçbir satıra ait olmayan yazı "${p.s.trim()}"`);
    }
    const sutun = Object.keys(merkez).reduce((a, b) => (Math.abs(merkez[b] - orta(p)) < Math.abs(merkez[a] - orta(p)) ? b : a));
    if (Math.abs(merkez[sutun] - orta(p)) > SUTUN_PAYI) throw new Error(`HSK rehberi s. ${sayfaNo}: hiçbir sütuna ait olmayan yazı "${p.s.trim()}"`);
    (satir.hucre[sutun] ??= []).push(p);
  }
  return satirlar.sort((a, b) => b.y - a.y).map((s) => Object.fromEntries(Object.keys(SUTUNLAR).map((ad) => [ad, hucreMetni(s.hucre[ad] ?? [])])));
}

/** Bütün satırların tutarlılığı; bozuksa hata. */
export function satirlariDenetle(satirlar, enAz) {
  if (satirlar.length < enAz) throw new Error(`HSK rehberi: yalnızca ${satirlar.length} satır bulundu; PDF eksik inmiş veya biçimi değişmiş olabilir`);
  satirlar.forEach((s, i) => {
    const yer = `HSK rehberi, sıra ${i + 1}`;
    if (Number(s.sira) !== i + 1) throw new Error(`${yer}: sıra numarası ${s.sira}; satır kayması var`);
    for (const ad of ['mahal', 'acm', 'il']) if (!s[ad]) throw new Error(`${yer}: "${SUTUNLAR[ad]}" boş`);
    if (!DURUMLAR.includes(s.durum)) throw new Error(`${yer} (${s.mahal}): tanınmayan faaliyet durumu "${s.durum}"`);
    if ((s.durum === 'Faal') !== !s.bagli) throw new Error(`${yer} (${s.mahal}): durumu "${s.durum}", bağlı olduğu adliye "${s.bagli || 'boş'}"`);
    for (const ad of ['mahal', 'bagli', 'acm', 'il']) if (/[@#:,>]/.test(s[ad])) throw new Error(`${yer}: "${s[ad]}" beklenmeyen bir işaret içeriyor`);
  });
  return satirlar;
}

/** PDF baytları → { satirlar, tarih }. tarih: PDF'in kendi adındaki tarih ("Adli Rehber_21.10.2026.xlsx"); yoksa null. */
export async function pdfSatirlari(bayt, enAz = EN_AZ_SATIR) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const pdf = await getDocument({ data: new Uint8Array(bayt), useSystemFonts: false, disableFontFace: true, verbosity: 0 }).promise;
  const satirlar = [];
  for (let no = 1; no <= pdf.numPages; no++) {
    const { items } = await (await pdf.getPage(no)).getTextContent();
    const parcalar = items.filter((i) => i.str?.trim()).map((i) => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width }));
    satirlar.push(...sayfaSatirlari(parcalar, no));
  }
  const t = ((await pdf.getMetadata()).info?.Title ?? '').match(/(\d{2})\.(\d{2})\.(20\d{2})/);
  return { satirlar: satirlariDenetle(satirlar, enAz), tarih: t ? tarihYaz(t) : null };
}

/** Satırlar → kayıtlı biçim: ile, sonra ACM'ye göre gruplanır; sıra PDF'teki ilk geçiş sırasıdır. Sonda satır sonu yok. */
export function rehberMetni(satirlar) {
  const iller = new Map();
  for (const s of satirlar) {
    const acmler = iller.get(s.il) ?? iller.set(s.il, new Map()).get(s.il);
    const liste = acmler.get(s.acm) ?? acmler.set(s.acm, []).get(s.acm);
    liste.push(s.bagli ? `${s.mahal}>${s.bagli}` : s.mahal);
  }
  return [...iller].flatMap(([il, acmler]) => [`@${il}`, ...[...acmler].map(([acm, liste]) => `#${acm}:${liste.join(',')}`)]).join('\n');
}

// ---- ACM site listesi

/** Bakanlık sayfası → kayıtlı biçim ("ADANA=adana", Türkçe ada göre sıralı). Tanınmayan kart görülürse hata. */
export function acmMetni(html, enAz = EN_AZ_SITE) {
  const siteler = new Map();
  const kartlar = [...html.matchAll(/<a\s([^>]*\bclass="ab-announcement"[^>]*)>([\s\S]*?)<\/a>/g)];
  for (const [, nitelik, ic] of kartlar) {
    const yazi = ic.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const ad = yazi.match(/^(.+) (?:ADLİYESİ|ADALET SARAYI)$/)?.[1];
    const altalan = nitelik.match(/\bhref="https?:\/\/([a-z0-9-]+)\.adalet\.gov\.tr\/?"/)?.[1];
    if (!ad || !altalan || /[=\n]/.test(ad)) throw new Error(`ACM site listesi: tanınmayan kart "${yazi}"`);
    if (siteler.has(ad)) throw new Error(`ACM site listesi: "${ad}" iki kez geçiyor`);
    siteler.set(ad, altalan);
  }
  if (siteler.size < enAz) throw new Error(`ACM site listesi: yalnızca ${siteler.size} adliye bulundu; sayfa biçimi değişmiş olabilir`);
  const { compare } = new Intl.Collator('tr');
  return [...siteler].sort(([a], [b]) => compare(a, b)).map(([ad, altalan]) => `${ad}=${altalan}`).join('\n');
}

// ---- İndirme

/**
 * İki kaynağı da indirir ve çevirir: { hsk: { metin, tarih, adres, satirSayisi }, acm: { metin } }.
 * Biri bile indirilemez veya çözülemezse hata verir.
 */
export async function adliyeKaynaklariniIndir({ al = sayfaAl } = {}) {
  const { adres, tarih } = rehberBaglantisi(await al('HSK rehber sayfası', HSK_SAYFA));
  const pdf = await pdfSatirlari(await al('HSK rehberi (PDF)', adres, { bicim: 'bayt' }));
  return {
    hsk: { metin: rehberMetni(pdf.satirlar), tarih: pdf.tarih ?? tarih, adres, satirSayisi: pdf.satirlar.length },
    acm: { metin: acmMetni(await al('ACM site listesi', ACM_SAYFA)) },
  };
}
