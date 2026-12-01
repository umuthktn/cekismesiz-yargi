// Adliye bekçisi: ilçelerin bağlı olduğu adliye HSK'nın güncel rehberinde değişti mi? Ham metni değil, sitede
// kullanılan sonucu (src/data/adliyeler.json) karşılaştırır. Hiçbir dosyaya yazmaz; veriyi güncellemek ayrı ve
// bilinçli bir adımdır (CLAUDE.md → "Bekçi issue açarsa yapılacaklar").
// İndirme fonksiyonu dışarıdan verilebilir (testler ağ kullanmaz).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DOSYALAR, uret } from '../adliye-uret.mjs';
import { ACM_SAYFA, HSK_SAYFA, adliyeKaynaklariniIndir } from './adliye-kaynak.mjs';
import { CIKIS, RAPOR_SINIRI, basKisim, gruplariYaz, hataSonucu, md } from './bekci-rapor.mjs';

export const BASLIK = 'Adliye bekçisi raporu';
export const KOMUT = 'npm run bekci:adliye';
// Güncel listedeki satır sayısı kayıtlının bu oranının altına düşerse kaynak eksik inmiş sayılır
const EN_AZ_ORAN = 0.9;

/** Kayıtlı taban: sitedeki veri, kayıtlı kaynaklar, il-ilçe listesi. */
export function adliyeTabani(kok) {
  const oku = (p) => readFileSync(resolve(kok, p), 'utf8').replace(/\r\n/g, '\n');
  return {
    veri: JSON.parse(oku('src/data/adliyeler.json')),
    iller: JSON.parse(oku('src/data/il-ilce.json')),
    hsk: oku(DOSYALAR.hsk),
    acm: oku(DOSYALAR.acm),
  };
}

const acmSayisi = (metin) => metin.trim().split('\n').length;
const siteYaz = (site) => (site ? `${site}.adalet.gov.tr` : 'bağlantı yok');

/** Sitedeki eşleme ile güncel kaynaktan üretilen eşlemenin farkları (hepsi sade Türkçe satırlar). */
export function adliyeFarklari(taban, kayitli, guncel) {
  const fark = { degisen: [], kalkan: [], yeni: [], site: [] };
  const siteGruplari = new Map();
  for (const { plaka, ad: il, ilceler } of taban.iller) {
    for (const ilce of ilceler) {
      const yer = `${ilce} (${il})`;
      const e = taban.veri.iller[plaka]?.[ilce];
      const y = guncel.sonuc[plaka]?.[ilce];
      if (!y) {
        const sayi = guncel.eslesmeyen.find((x) => x.il === il && x.ilce === ilce)?.sayi ?? 0;
        fark.kalkan.push(sayi ? `${yer}: rehberde ${sayi} kez geçiyor, hangisi olduğu belirsiz` : `${yer}: rehberde artık yok (kaldırılmış veya adı değişmiş)`);
        continue;
      }
      if (!e) {
        fark.yeni.push(`${yer}: sitedeki veride yok; rehberde ${y[0]} Adliyesi`);
        continue;
      }
      const ilYaz = e[1] !== y[1];
      const adliye = ([ad, adliyeIli, , kendi]) => `${ad}${ilYaz ? ` (${adliyeIli})` : ''}${kendi ? ' (kendi adliyesi)' : ''}`;
      if (e[0] !== y[0] || ilYaz || e[3] !== y[3]) fark.degisen.push(`${yer}: ${adliye(e)} → ${adliye(y)}`);
      else if (e[2] !== y[2]) {
        const k = JSON.stringify([y[0], y[1], e[2], y[2]]);
        siteGruplari.set(k, [...(siteGruplari.get(k) ?? []), ilce]);
      }
    }
  }
  for (const [k, ilceler] of siteGruplari) {
    const [ad, il, eski, yeni] = JSON.parse(k);
    fark.site.push(`${ad} Adliyesi${ad === il ? '' : ` (${il})`}: ${siteYaz(eski)} → ${siteYaz(yeni)} (${ilceler.length} ilçe: ${ilceler.join(', ')})`);
  }
  // Hiçbir ilçemize eşlenmeyen satırlar: il merkezinin adıyla geçen adliyeler ve listemizde olmayan yeni yerler
  const ad = (a) => `${a.mahal} (${a.il})`;
  const [eskiArtan, yeniArtan] = [kayitli, guncel].map((u) => new Map(u.artan.map((a) => [ad(a), a])));
  for (const [k, a] of yeniArtan) if (!eskiArtan.has(k)) fark.yeni.push(`${k}: rehberde yeni, sitedeki ilçe listesinde karşılığı yok (${a.bagli ? `bağlı olduğu adliye ${a.bagli}` : 'kendi adliyesi faal'})`);
  for (const k of eskiArtan.keys()) if (!yeniArtan.has(k)) fark.kalkan.push(`${k}: rehberdeki bu satır kalkmış (sitede ilçe olarak kullanılmıyordu)`);
  return fark;
}

/**
 * Bütün denetim. Dönen: { sonuc: 'ayni'|'degisti'|'hata', cikis, rapor, ozet, satirlar, fark, hatalar }.
 * Kaynaklardan biri bile inmez veya çözülemezse sonuç "hata"dır; kısmi değişiklik raporlanmaz.
 */
export async function adliyeBekcisi({ kok, taban, indir = adliyeKaynaklariniIndir, simdi = new Date(), sinir = RAPOR_SINIRI }) {
  let kayitli;
  let guncel;
  let kaynak;
  try {
    taban ??= adliyeTabani(kok);
    kayitli = uret({ hsk: taban.hsk, acm: taban.acm, iller: taban.iller });
    kaynak = await indir();
    guncel = uret({ hsk: kaynak.hsk.metin, acm: kaynak.acm.metin, iller: taban.iller });
    if (guncel.satirSayisi < kayitli.satirSayisi * EN_AZ_ORAN) throw new Error(`HSK rehberi: güncel listede ${guncel.satirSayisi} satır, kayıtlı listede ${kayitli.satirSayisi}; PDF eksik inmiş veya biçimi değişmiş olabilir`);
    if (acmSayisi(kaynak.acm.metin) < acmSayisi(taban.acm) * EN_AZ_ORAN) throw new Error(`ACM site listesi: güncel listede ${acmSayisi(kaynak.acm.metin)} adliye, kayıtlı listede ${acmSayisi(taban.acm)}; sayfa eksik inmiş olabilir`);
  } catch (hata) {
    return hataSonucu([hata.message], simdi, BASLIK, KOMUT);
  }

  const fark = adliyeFarklari(taban, kayitli, guncel);
  const onemli = fark.degisen.length + fark.kalkan.length + fark.yeni.length;
  const sonuc = onemli || fark.site.length ? 'degisti' : 'ayni';
  const ilceSayisi = taban.iller.reduce((t, il) => t + il.ilceler.length, 0);
  const ozet = sonuc === 'ayni' ? `${ilceSayisi} ilçe denetlendi, değişiklik yok` : `${ilceSayisi} ilçe denetlendi, ${onemli} önemli değişiklik, ${fark.site.length} bilgi`;
  const bas = [
    ...basKisim(sonuc, simdi, BASLIK),
    `**Özet:** ${sonuc === 'ayni' ? `Değişiklik yok. ${ilceSayisi} ilçenin hepsi sitedeki veriyle aynı.` : `${ilceSayisi} ilçe denetlendi: ${onemli} önemli değişiklik, ${fark.site.length} bilgi.`}`,
    '',
    `Sitedeki veri: HSK Adli Yargı Rehberi ${md(taban.veri.kaynak.tarih)}. Güncel rehber: ${kaynak.hsk.tarih ? md(kaynak.hsk.tarih) : 'tarihi belirlenemedi'} ([HSK sayfası](${HSK_SAYFA}), [PDF](${kaynak.hsk.adres})). Adliye siteleri: [Adalet Bakanlığı listesi](${ACM_SAYFA}).`,
    '',
  ];
  const gruplar = [
    { baslik: 'Önemli: ilçenin bağlı olduğu adliye değişti', satirlar: fark.degisen },
    { baslik: 'Önemli: rehberden kalkan veya eşlenemeyen yerler', satirlar: fark.kalkan },
    { baslik: 'Önemli: rehbere yeni giren yerler', satirlar: fark.yeni },
    { baslik: 'Bilgi: adliyenin resmî site bağlantısı değişti', satirlar: fark.site },
  ];
  const son = sonuc === 'ayni' ? [] : ['Yapılacaklar: CLAUDE.md → "Bekçi issue açarsa yapılacaklar". Bekçi hiçbir veriyi değiştirmedi.', ''];
  return { sonuc, cikis: CIKIS[sonuc], rapor: gruplariYaz(bas, gruplar, son, sinir, KOMUT), ozet, satirlar: gruplar.flatMap((g) => g.satirlar), fark, hatalar: [] };
}
