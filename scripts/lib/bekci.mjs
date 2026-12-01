// Bekçi: üç denetim (mevzuat, adliye, tapu). Birbirinden bağımsızdır; biri hata verirse (veya hiç yüklenemezse)
// diğerleri yine yapılır. Hiçbir dosyaya yazmaz; raporu dosyaya yazan scripts/bekci.mjs'tir.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CIKIS, basKisim, hataSonucu, md } from './bekci-rapor.mjs';

// Modüller denetim çalışırken yüklenir: biri yüklenemezse (ör. pdfjs-dist kurulu değil) yalnızca o denetim hata verir
export const DENETIMLER = {
  mevzuat: {
    ad: 'Mevzuat (mevzuat.gov.tr)',
    baslik: 'Mevzuat bekçisi raporu',
    async calistir({ kok, kaynak, simdi }) {
      const { bekciCalistir } = await import('./mevzuat-bekci.mjs');
      const veri = JSON.parse(readFileSync(resolve(kok, 'src/data/islemler.json'), 'utf8'));
      return bekciCalistir({ veri, kok, ...(kaynak && { kaynak }), simdi });
    },
  },
  adliye: {
    ad: 'Adliye (HSK ve Adalet Bakanlığı)',
    baslik: 'Adliye bekçisi raporu',
    calistir: async ({ kok, simdi }) => (await import('./adliye-bekci.mjs')).adliyeBekcisi({ kok, simdi }),
  },
  tapu: {
    ad: 'Tapu müdürlükleri (TKGM)',
    baslik: 'Tapu bekçisi raporu',
    calistir: async ({ kok, simdi }) => (await import('./tapu-bekci.mjs')).tapuBekcisi({ kok, simdi }),
  },
};

const SONUC_ADI = { ayni: 'değişiklik yok', degisti: '**değişiklik var**', hata: '**hata**' };

/** Tek denetimin raporu, birleşik rapordaki bölüm hâline getirilir (işaret ve tarih atılır, başlıklar bir kademe iner). */
const bolum = (rapor) => rapor.replace(/^<!--.*-->\n/, '').replace(/^\*\*Tarih:\*\*.*\n\n/m, '').replace(/^#/gm, '##');

function birlesikRapor(sonuc, sonuclar, denetimler, simdi) {
  return [
    ...basKisim(sonuc, simdi, 'Bekçi raporu'),
    ...sonuclar.map((s) => `- **${denetimler[s.id].ad}:** ${SONUC_ADI[s.sonuc]} (${md(s.ozet)})`),
    '',
    ...sonuclar.map((s) => bolum(s.rapor)),
  ].join('\n');
}

/**
 * Seçilen denetimleri sırayla yapar. Dönen: { sonuc, cikis, rapor, sonuclar: [{ id, sonuc, cikis, rapor, ozet, satirlar, hatalar }] }.
 * Birleşik sonuç: biri bile hata verdiyse "hata", yoksa biri bile değiştiyse "degisti", yoksa "ayni".
 */
export async function bekcileriCalistir({ secilen, denetimler = DENETIMLER, kok, kaynak, simdi = new Date(), bildir = () => {} }) {
  const sonuclar = [];
  for (const id of secilen?.length ? secilen : Object.keys(denetimler)) {
    let s;
    try {
      s = await denetimler[id].calistir({ kok, kaynak, simdi });
    } catch (hata) {
      s = hataSonucu([hata.message], simdi, denetimler[id].baslik, `npm run bekci:${id}`);
    }
    sonuclar.push({ id, ...s });
    bildir(denetimler[id].ad, s);
  }
  const sonuc = ['hata', 'degisti'].find((d) => sonuclar.some((s) => s.sonuc === d)) ?? 'ayni';
  const rapor = sonuclar.length === 1 ? sonuclar[0].rapor : birlesikRapor(sonuc, sonuclar, denetimler, simdi);
  return { sonuc, cikis: CIKIS[sonuc], rapor, sonuclar };
}
