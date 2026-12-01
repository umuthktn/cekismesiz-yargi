// Tapu bekçisi: ilçelerin tapu müdürlüğü veya iletişim bilgileri TKGM'nin güncel listesinde değişti mi? Ham listeyi
// değil, sitede kullanılan sonucu (src/data/tapu-mudurlukleri.json) karşılaştırır: şüpheli alan gizleme kuralları
// güncel listeye de uygulanır. Hiçbir dosyaya yazmaz; veriyi güncellemek ayrı ve bilinçli bir adımdır
// (CLAUDE.md → "Bekçi issue açarsa yapılacaklar"). İndirme fonksiyonu dışarıdan verilebilir (testler ağ kullanmaz).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { HAM, hamIndir, uret } from '../tapu-uret.mjs';
import { CIKIS, RAPOR_SINIRI, basKisim, gruplariYaz, hataSonucu, md } from './bekci-rapor.mjs';

export const BASLIK = 'Tapu bekçisi raporu';
export const KOMUT = 'npm run bekci:tapu';
// Güncel listedeki müdürlük sayısı kayıtlının bu oranının altına düşerse liste eksik inmiş sayılır
const EN_AZ_ORAN = 0.9;
const ALANLAR = [['adres', 'Adres'], ['telefon', 'Telefon'], ['ePosta', 'E-posta']];

/** Kayıtlı taban: sitedeki veri, kayıtlı ham liste, il-ilçe listesi. */
export function tapuTabani(kok) {
  const oku = (p) => JSON.parse(readFileSync(resolve(kok, p), 'utf8'));
  return { veri: oku('src/data/tapu-mudurlukleri.json'), ham: oku(HAM), iller: oku('src/data/il-ilce.json') };
}

/** Sitedeki veri ile güncel listeden üretilen verinin farkları (hepsi sade Türkçe satırlar). */
export function tapuFarklari(taban, kayitli, guncel) {
  const fark = { degisen: [], kalkan: [], yeni: [], bolge: [], iletisim: [], gizlenen: [], acilan: [] };
  const hamKayit = new Map(guncel.eslesmeler.map((x) => [`${x.plaka}|${x.ilce}`, x.kayit]));
  for (const { plaka, ad: il, ilceler } of taban.iller) {
    const eskiIl = taban.veri.iller[plaka];
    const yeniIl = guncel.veri.iller[plaka];
    for (const ilce of ilceler) {
      const yer = `${ilce} (${il})`;
      const e = eskiIl?.ilceler[ilce];
      const y = yeniIl?.ilceler[ilce];
      if (!y) {
        const sayi = guncel.eslesmeyen.find((x) => x.il === il && x.ilce === ilce)?.sayi ?? 0;
        fark.kalkan.push(sayi ? `${yer}: listede ${sayi} tapu müdürlüğü var, hangisi olduğu belirsiz` : `${yer}: listede karşılığı yok (kaldırılmış, adı veya ili değişmiş)`);
        continue;
      }
      if (!e) {
        fark.yeni.push(`${yer}: sitedeki veride yok; listede ${y[0]}`);
        continue;
      }
      if (e[0] !== y[0]) fark.degisen.push(`${yer}: ${e[0]} → ${y[0]}`);
      ALANLAR.forEach(([alan, ad], i) => {
        const [eski, yeni] = [e[i + 1], y[i + 1]];
        if (eski === yeni) return;
        if (eski === null) fark.acilan.push(`${yer}, ${ad}: gizliydi → ${yeni}`);
        else if (yeni === null) fark.gizlenen.push(`${yer}, ${ad}: ${eski} → gizlenecek (listedeki yeni değer: ${hamKayit.get(`${plaka}|${ilce}`)?.[alan] || 'boş'})`);
        else fark.iletisim.push(`${yer}, ${ad}: ${eski} → ${yeni}`);
      });
    }
    const bolgeSayisi = guncel.eslesmeyen.find((x) => x.il === il && x.bolgeSayisi !== undefined)?.bolgeSayisi;
    if (bolgeSayisi !== undefined) fark.bolge.push(`${il}: ilçeleri ${bolgeSayisi} ayrı bölge müdürlüğünün listesinde`);
    else if (eskiIl && yeniIl && eskiIl.bolge.join('|') !== yeniIl.bolge.join('|')) fark.bolge.push(`${il}: ${eskiIl.bolge[0]} → ${yeniIl.bolge[0]}${eskiIl.bolge[0] === yeniIl.bolge[0] ? ` (sayfa: ${eskiIl.bolge[1]} → ${yeniIl.bolge[1]})` : ''}`);
  }
  const ad = (a) => `${a.ad} (${a.il})`;
  const eskiArtan = new Set(kayitli.artan.map(ad));
  for (const a of guncel.artan) if (!eskiArtan.has(ad(a))) fark.yeni.push(`${ad(a)}: listede yeni, hiçbir ilçeye eşlenmedi`);
  return fark;
}

/**
 * Bütün denetim. Dönen: { sonuc: 'ayni'|'degisti'|'hata', cikis, rapor, ozet, satirlar, fark, hatalar }.
 * Bir sayfa bile inmez veya liste eksik görünürse sonuç "hata"dır; kısmi değişiklik raporlanmaz.
 */
export async function tapuBekcisi({ kok, taban, indir = hamIndir, simdi = new Date(), sinir = RAPOR_SINIRI }) {
  let kayitli;
  let guncel;
  let ham;
  try {
    taban ??= tapuTabani(kok);
    kayitli = uret({ ham: taban.ham, iller: taban.iller });
    ham = await indir();
    if (ham.kayitlar.length < taban.ham.kayitlar.length * EN_AZ_ORAN) throw new Error(`TKGM: güncel listede ${ham.kayitlar.length} tapu müdürlüğü, kayıtlı listede ${taban.ham.kayitlar.length}; liste eksik inmiş veya sayfa biçimi değişmiş olabilir`);
    guncel = uret({ ham, iller: taban.iller });
  } catch (hata) {
    return hataSonucu([hata.message], simdi, BASLIK, KOMUT);
  }

  const fark = tapuFarklari(taban, kayitli, guncel);
  const onemli = fark.degisen.length + fark.kalkan.length + fark.yeni.length + fark.bolge.length;
  const bilgi = fark.iletisim.length + fark.gizlenen.length + fark.acilan.length;
  const sonuc = onemli || bilgi ? 'degisti' : 'ayni';
  const ilceSayisi = taban.iller.reduce((t, il) => t + il.ilceler.length, 0);
  const ozet = sonuc === 'ayni' ? `${ilceSayisi} ilçe denetlendi, değişiklik yok` : `${ilceSayisi} ilçe denetlendi, ${onemli} önemli değişiklik, ${bilgi} bilgi`;
  const bas = [
    ...basKisim(sonuc, simdi, BASLIK),
    `**Özet:** ${sonuc === 'ayni' ? `Değişiklik yok. ${ilceSayisi} ilçenin tapu müdürlüğü ve iletişim bilgileri sitedeki veriyle aynı.` : `${ilceSayisi} ilçe denetlendi: ${onemli} önemli değişiklik, ${bilgi} bilgi.`}`,
    '',
    `Sitedeki veri: TKGM Bağlı Müdürlükler listesi ${md(taban.veri.kaynak.tarih)}. Güncel liste bugün [TKGM sayfalarından](${taban.veri.kaynak.url}) indirildi (${ham.kayitlar.length} tapu müdürlüğü).`,
    '',
  ];
  const gruplar = [
    { baslik: 'Önemli: ilçenin tapu müdürlüğü değişti', satirlar: fark.degisen },
    { baslik: 'Önemli: listeden kalkan veya eşlenemeyen ilçeler', satirlar: fark.kalkan },
    { baslik: 'Önemli: listeye yeni giren müdürlükler', satirlar: fark.yeni },
    { baslik: 'Önemli: ilin bölge müdürlüğü değişti', satirlar: fark.bolge },
    { baslik: 'Bilgi: iletişim bilgisi değişti', satirlar: fark.iletisim },
    { baslik: 'Bilgi: şüpheli olduğu için gizlenecek alanlar (şu an gösteriliyor)', satirlar: fark.gizlenen },
    { baslik: 'Bilgi: gizlemesi kalkacak alanlar (şu an gizli)', satirlar: fark.acilan },
  ];
  const son = sonuc === 'ayni' ? [] : ['Yapılacaklar: CLAUDE.md → "Bekçi issue açarsa yapılacaklar". Bekçi hiçbir veriyi değiştirmedi.', ''];
  return { sonuc, cikis: CIKIS[sonuc], rapor: gruplariYaz(bas, gruplar, son, sinir, KOMUT), ozet, satirlar: gruplar.flatMap((g) => g.satirlar), fark, hatalar: [] };
}
