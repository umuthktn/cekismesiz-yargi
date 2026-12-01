// Mevzuat bekçisinin çekirdeği: sitenin atıf yaptığı kanun maddelerinin güncel hâlini kayıtlı (taban) metinle
// karşılaştırır ve rapor üretir. Hiçbir dosyaya yazmaz; raporu dosyaya yazan scripts/mevzuat-bekci.mjs'tir.
// İndirme fonksiyonu ve kayıtlı metin klasörü dışarıdan verilebilir (testler ağ kullanmaz).
import { atiflariTopla } from './mevzuat-atif.mjs';
import { EN_AZ_MADDE, indir as gercekIndir } from './mevzuat-indir.mjs';
import { KANUNLAR, MEVZUAT_KLASORU, indirmeTarihi, kayitliMetin, maddeleriAyir, resmiAdres } from './mevzuat-metin.mjs';

export const CIKIS = { ayni: 0, degisti: 1, hata: 2 };

// Güncel metindeki madde sayısı kayıtlı metnin bu oranının altına düşerse sayfa eksik inmiş sayılır. Yürürlükten
// kalkan maddeler metinde "(Mülga: …)" notuyla kalır; yani madde sayısı normalde azalmaz.
const EN_AZ_ORAN = 0.9;

// GitHub issue gövdesi en çok 65.536 karakter alır; rapor bunun altında kalır
export const RAPOR_SINIRI = 60_000;

const GORUNMEZ = /[\u00ad\u200b-\u200d\u2060\ufeff]/g;

/** Yalancı alarm üretecek farkları atar: dipnot işareti ([27]), boşluk, satır sonu. "(Değişik …)", "(Mülga …)" kalır. */
export function normallestir(metin) {
  return metin
    .replace(GORUNMEZ, '')
    .replace(/\[\d+\]/g, '')
    .split('\n')
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

/** İki metin aynı mı? Boşluğun yeri ve sayısı önemsizdir ("MADDE 5-(1)" = "MADDE 5- (1)"). */
export const ayniMetin = (a, b) => normallestir(a).replace(/\s/g, '') === normallestir(b).replace(/\s/g, '');

/** Maddenin tamamı yürürlükten kalkmış mı? ("Madde 61- (Mülga: …)"; yalnızca bir fıkrası mülga olan madde sayılmaz) */
export const mulgaMi = (metin) => /^(?:Ek )?Madde\s+\S+?\s*[-–—]\s*(?:\(\d+\)\s*)?\(Mülga(?:\s+madde)?\s*:[^)]*\)\.?$/iu.test(normallestir(metin).replace(/\n/g, ' '));

// ---- Kelime farkı

/** Metni kelimelere böler; satirBasi, kelimenin yeni bir satırı (fıkra, bent) başlattığını gösterir. */
const kelimeler = (metin) => normallestir(metin).split('\n').flatMap((s) => s.split(' ').map((k, i) => ({ k, satirBasi: i === 0 })));

/**
 * İki metnin kelime farkı (en uzun ortak alt dizi). Dönen iki liste de { k, satirBasi, fark } öğelerinden oluşur;
 * fark: kelime eskide silinmiş veya yenide eklenmiş.
 */
export function kelimeFarki(eskiMetin, yeniMetin) {
  const a = kelimeler(eskiMetin);
  const b = kelimeler(yeniMetin);
  let bas = 0;
  while (bas < a.length && bas < b.length && a[bas].k === b[bas].k) bas++;
  let son = 0;
  while (son < a.length - bas && son < b.length - bas && a.at(-1 - son).k === b.at(-1 - son).k) son++;
  const n = a.length - bas - son;
  const m = b.length - bas - son;
  const ortakA = new Set();
  const ortakB = new Set();
  // Çok büyük farkta (bütünüyle yeniden yazılmış madde) tablo kurulmaz; orta kısmın tamamı değişmiş gösterilir
  if (n * m <= 4_000_000) {
    const uzunluk = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        uzunluk[i][j] = a[bas + i].k === b[bas + j].k ? uzunluk[i + 1][j + 1] + 1 : Math.max(uzunluk[i + 1][j], uzunluk[i][j + 1]);
    for (let i = 0, j = 0; i < n && j < m; ) {
      if (a[bas + i].k === b[bas + j].k) {
        ortakA.add(bas + i++);
        ortakB.add(bas + j++);
      } else if (uzunluk[i + 1][j] >= uzunluk[i][j + 1]) i++;
      else j++;
    }
  }
  const isaretle = (liste, ortak) => liste.map((x, i) => ({ ...x, fark: i >= bas && i < liste.length - son && !ortak.has(i) }));
  return { eski: isaretle(a, ortakA), yeni: isaretle(b, ortakB) };
}

// ---- Rapor (Markdown)

const md = (s) => s.replace(/[\\`*_~[\]<>|#]/g, '\\$&').replace(/@/g, '@\u2060');

/** Kelime listesini alıntı bloğuna çevirir; ardışık farklı kelimeler tek işaretin içine girer. */
function alinti(liste, isaret) {
  const satirlar = [];
  for (const x of liste) {
    if (x.satirBasi || !satirlar.length) satirlar.push([]);
    const grup = satirlar.at(-1);
    if (grup.length && grup.at(-1).fark === x.fark) grup.at(-1).metin += ` ${x.k}`;
    else grup.push({ fark: x.fark, metin: x.k });
  }
  return satirlar.map((s) => `> ${s.map((g) => (g.fark ? isaret + md(g.metin) + isaret : md(g.metin))).join(' ')}`).join('\n>\n');
}

const tarihYaz = (d) => new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'Europe/Istanbul' }).format(d);
const basKisim = (sonuc, simdi) => [`<!-- bekci-sonuc: ${sonuc} -->`, '# Mevzuat bekçisi raporu', '', `**Tarih:** ${tarihYaz(simdi)}`, ''];

const DURUM_ADI = { degisti: 'değişti', kalkmis: 'yürürlükten kalkmış' };

/** Atıf yerlerini işleme göre gruplar: "**Vasi Atanması:** Prosedür (m. 407); Dilekçe: HUKUKİ NEDENLER (m. 403–415)" */
function yerler(atiflar) {
  const islemler = new Map();
  for (const a of atiflar) {
    const bolumler = islemler.get(a.islem) ?? islemler.set(a.islem, new Map()).get(a.islem);
    const maddeler = bolumler.get(a.bolum) ?? bolumler.set(a.bolum, new Set()).get(a.bolum);
    maddeler.add(a.madde);
  }
  return [...islemler].map(([islem, bolumler]) => `- **${md(islem)}:** ${[...bolumler].map(([b, m]) => `${md(b)} (${[...m].join('; ')})`).join(' · ')}`);
}

function degisiklikBolumu(s, veri) {
  const ust = [`## ${s.kanun} m. ${s.no}: ${DURUM_ADI[s.durum]}`, '', `${veri.mevzuat[s.kanun]?.ad ?? s.kanun} · [Resmî metin](${resmiAdres(KANUNLAR[s.kanun])})`, '', 'Sitede geçtiği yerler:', '', ...yerler(s.atiflar), ''];
  const { eski, yeni } = kelimeFarki(s.eski, s.yeni ?? '');
  const govde = ['**Eski (kayıtlı) metin**', '', alinti(eski, '~~'), '', '**Yeni (güncel) metin**', ''];
  if (s.yeni === null) govde.push('> (Madde güncel metinde yok.)');
  else if (ayniMetin(s.eski, s.yeni)) govde.push('> (Aynı. Madde, kayıtlı metinde de yürürlükten kalkmış görünüyor; site hâlâ atıf yapıyor.)');
  else govde.push(alinti(yeni, '**'));
  return { tam: [...ust, ...govde, ''].join('\n'), kisa: [...ust, '_Rapor sınırına sığmadığı için metinler yazılmadı; resmî metinden karşılaştırın veya `npm run bekci` çalıştırın._', ''].join('\n') };
}

function raporYaz({ sonuclar, tarihler, veri, simdi, sinir }) {
  const degisen = sonuclar.filter((s) => s.durum !== 'ayni');
  const sayi = (d) => sonuclar.filter((s) => s.durum === d).length;
  const taban = [...new Set(Object.values(tarihler))].sort().join(', ') || 'bilinmiyor';
  const ozet = degisen.length
    ? `**Özet:** Atıf yapılan ${sonuclar.length} maddeden ${degisen.length} tanesi kayıtlı metinden farklı (değişti: ${sayi('degisti')}, yürürlükten kalkmış: ${sayi('kalkmis')}, aynı: ${sayi('ayni')}).`
    : `**Özet:** Değişiklik yok. Atıf yapılan ${sonuclar.length} maddenin hepsi kayıtlı metinle aynı.`;
  const satirlar = [...basKisim(degisen.length ? 'degisti' : 'ayni', simdi), ozet, '', `Kayıtlı (taban) metnin indirme tarihi: ${taban}. Denetlenen kanunlar: ${Object.keys(tarihler).join(', ')}.`, ''];
  if (degisen.length) {
    satirlar.push(...degisen.map((s) => `- ${s.kanun} m. ${s.no}: ${DURUM_ADI[s.durum]} (${[...new Set(s.atiflar.map((a) => a.islem))].map(md).join(', ')})`), '');
    satirlar.push('Yapılacaklar: CLAUDE.md → "Bekçi issue açarsa yapılacaklar". Eski metinde ~~üstü çizili~~ kelimeler kalkmış, yeni metinde **kalın** kelimeler eklenmiştir.', '');
  }
  let rapor = satirlar.join('\n');
  const bolumler = degisen.map((s) => degisiklikBolumu(s, veri));
  bolumler.forEach((b, i) => {
    const kalanKisa = bolumler.slice(i + 1).reduce((t, x) => t + x.kisa.length + 1, 0);
    rapor += `\n${rapor.length + b.tam.length + kalanKisa + 1 <= sinir ? b.tam : b.kisa}`;
  });
  return rapor.length <= sinir ? rapor : `${rapor.slice(0, sinir - 80)}\n\n_(Rapor sınırı aşıldığı için kesildi.)_\n`;
}

/** Hata raporu: karşılaştırma yapılamadı; içerikte bir değişiklik olduğu anlamına gelmez. */
export function hataRaporu(hatalar, simdi = new Date()) {
  return [
    ...basKisim('hata', simdi),
    '**Özet:** Karşılaştırma yapılamadı. Bu, bir maddenin değiştiği anlamına gelmez.',
    '',
    'Hatalar:',
    '',
    ...hatalar.map((h) => `- ${md(h)}`),
    '',
    'Geçici bir bağlantı sorunuysa iş yeniden çalıştırılabilir. Sürüyorsa bekçi yerelde çalıştırılır (`npm run bekci`).',
    '',
  ].join('\n');
}

// ---- Denetim

/**
 * Bütün denetim. Dönen: { sonuc: 'ayni'|'degisti'|'hata', cikis, rapor, sonuclar, hatalar }.
 * Biri bile inmezse, sayfa biçimi bozuksa veya taban metin eksikse sonuç "hata"dır; kısmi değişiklik raporlanmaz.
 */
export async function bekciCalistir({ veri, kok, kaynak = MEVZUAT_KLASORU, indir = gercekIndir, simdi = new Date(), sinir = RAPOR_SINIRI }) {
  const hataliBitir = (hatalar) => ({ sonuc: 'hata', cikis: CIKIS.hata, rapor: hataRaporu(hatalar, simdi), sonuclar: [], hatalar });
  const hatalar = [];
  let atiflar;
  try {
    atiflar = atiflariTopla(veri);
  } catch (hata) {
    return hataliBitir([`islemler.json: ${hata.message}`]);
  }
  if (!atiflar.length) return hataliBitir(['islemler.json: hiç madde atfı bulunamadı']);

  // Taban metin: önce yerel dosyalar denetlenir, eksikse ağa hiç çıkılmaz
  const kanunlar = [...new Set(atiflar.map((a) => a.kanun))];
  const taban = {};
  for (const kanun of kanunlar) {
    const metin = KANUNLAR[kanun] ? kayitliMetin(kok, kanun, kaynak) : null;
    if (metin === null) hatalar.push(`${kanun}: kayıtlı metin yok (${kaynak}/${KANUNLAR[kanun]?.dosya ?? '?'})`);
    else taban[kanun] = maddeleriAyir(metin);
    if (metin !== null && taban[kanun].size < EN_AZ_MADDE) hatalar.push(`${kanun}: kayıtlı metinde yalnızca ${taban[kanun].size} madde var`);
  }
  if (hatalar.length) return hataliBitir(hatalar);
  for (const a of atiflar) for (const no of a.maddeler) if (!taban[a.kanun].has(no)) hatalar.push(`${a.kanun} m. ${no}: kayıtlı metinde yok (${a.islem}, ${a.bolum})`);
  if (hatalar.length) return hataliBitir(hatalar);

  const guncel = {};
  for (const kanun of kanunlar) {
    try {
      const { metin } = await indir(kanun, KANUNLAR[kanun]);
      guncel[kanun] = maddeleriAyir(metin);
      const enAz = Math.max(EN_AZ_MADDE, Math.ceil(taban[kanun].size * EN_AZ_ORAN));
      if (guncel[kanun].size < enAz) hatalar.push(`${kanun}: güncel metinde ${guncel[kanun].size} madde bulundu, kayıtlı metinde ${taban[kanun].size}; sayfa eksik inmiş veya biçimi değişmiş olabilir`);
    } catch (hata) {
      hatalar.push(hata.message.startsWith(kanun) ? hata.message : `${kanun}: ${hata.message}`);
    }
  }
  if (hatalar.length) return hataliBitir(hatalar);

  // Kanun başına atıf yapılan maddeler, madde sırasıyla
  const sonuclar = kanunlar.flatMap((kanun) => {
    const nolar = [...new Set(atiflar.filter((a) => a.kanun === kanun).flatMap((a) => a.maddeler))].sort((x, y) => x.localeCompare(y, 'tr', { numeric: true }));
    return nolar.map((no) => {
      const eski = taban[kanun].get(no);
      const yeni = guncel[kanun].get(no) ?? null;
      const durum = yeni === null || mulgaMi(yeni) ? 'kalkmis' : ayniMetin(eski, yeni) ? 'ayni' : 'degisti';
      return { kanun, no, durum, eski, yeni, atiflar: atiflar.filter((a) => a.kanun === kanun && a.maddeler.includes(no)) };
    });
  });
  const sonuc = sonuclar.some((s) => s.durum !== 'ayni') ? 'degisti' : 'ayni';
  const tarihler = Object.fromEntries(kanunlar.map((k) => [k, indirmeTarihi(kok, k, kaynak)]));
  return { sonuc, cikis: CIKIS[sonuc], rapor: raporYaz({ sonuclar, tarihler, veri, simdi, sinir }), sonuclar, hatalar };
}
