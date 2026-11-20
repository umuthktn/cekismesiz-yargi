// JSON'daki içerik bloklarını HTML'e dönüştürür.
// Not: Blok metinleri (html alanları) projenin kendi doğrulanmış içeriğidir; kullanıcı girdisi buraya gelmez.
import { haritaLinki, kacis } from './metin.js';
import { hataBildirBaglantisi } from './hata-bildir.js';

const H3 = 'text-xl font-semibold text-lacivert mt-6 mb-3';

function liste(maddeler, sinif = 'list-disc pl-5 space-y-2 text-gray-700') {
  return `<ul class="${sinif}">${maddeler.map((m) => `<li>${m}</li>`).join('')}</ul>`;
}

function adimlar(liste) {
  const ogeler = liste
    .map(
      (a, i) => `
      <li class="relative">
        <span class="absolute left-[-29px] bg-lacivert rounded-full w-6 h-6 flex items-center justify-center text-white font-bold" aria-hidden="true">${i + 1}</span>
        <h4 class="font-semibold text-lacivert">${a.baslik}</h4>
        <p class="text-gray-700 mt-2">${a.aciklama}</p>
      </li>`,
    )
    .join('');
  return `<ol class="relative pl-8 space-y-6 before:absolute before:inset-y-0 before:left-3 before:w-0.5 before:bg-lacivert-200">${ogeler}</ol>`;
}

/** Prosedürler sayfasındaki bilgi blokları */
export function prosedurBloklari(bloklar) {
  return bloklar
    .map((b) => {
      switch (b.tip) {
        case 'p':
          return `<p class="text-gray-700 mb-3">${b.html}</p>`;
        case 'baslik':
          return `<h3 class="${H3}">${b.metin}</h3>`;
        case 'liste':
          return liste(b.maddeler);
        case 'adimlar':
          return adimlar(b.adimlar);
        case 'kutu':
          return `<div class="bg-white border-l-4 border-bakir p-4 mt-4"><p class="font-semibold text-lacivert mb-1">${b.baslik}</p><p class="text-gray-700">${b.metin}</p></div>`;
        default:
          console.warn('Bilinmeyen blok tipi:', b.tip);
          return '';
      }
    })
    .join('');
}

/** Kaynak listesi ve son kontrol tarihi */
export function kaynakListesi(kaynaklar, mevzuat, sonKontrol, bolum = '') {
  if (!kaynaklar?.length) return '';
  const ogeler = kaynaklar
    .map((k) => {
      const m = mevzuat[k.kanun];
      return `<li><a href="${m.url}" target="_blank" rel="noopener noreferrer" class="text-lacivert underline hover:text-bakir-700">${m.ad}, ${k.madde}</a></li>`;
    })
    .join('');
  return `
    <div class="mt-6 pt-4 border-t border-gray-300 text-sm text-gray-600">
      <p class="font-semibold mb-1">Kaynaklar</p>
      <ul class="list-disc pl-5 space-y-1">${ogeler}</ul>
      <div class="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1">
        <p>Son kontrol: ${sonKontrol}</p>
        <p>${hataBildirBaglantisi({ sayfa: 'Prosedürler', bolum, sinif: 'text-lacivert-600 underline hover:text-bakir-700' })}</p>
      </div>
    </div>`;
}

/** İşlemler sayfasındaki "nereye başvurulur" blokları; {yer} yer tutucusu seçilen il/ilçe ile değişir. */
export function basvuruBloklari(bloklar, yer) {
  const yerDoldur = (s) => s.replaceAll('{yer}', kacis(yer));
  return bloklar
    .map((b) => {
      switch (b.tip) {
        case 'p':
          return `<p class="mb-2">${yerDoldur(b.html)}</p>`;
        case 'baglantilar':
          return `<p class="mb-3">${b.baglantilar
            .map((l) => {
              const href = l.harita ? haritaLinki(l.harita.replaceAll('{yer}', yer)) : l.url;
              return `<a href="${kacis(href)}" target="_blank" rel="noopener noreferrer" class="inline-block mt-1 mr-3 text-lacivert-600 underline hover:text-lacivert-900">${l.metin}</a>`;
            })
            .join('')}</p>`;
        case 'altBaslik':
          return `<h5 class="font-semibold mt-3 mb-2">${b.metin}</h5>`;
        case 'liste':
          return liste(b.maddeler, 'list-disc pl-5 space-y-1');
        case 'uyari':
          return `<p class="mb-3 text-sm bg-yellow-50 border-l-4 border-yellow-400 p-2">${yerDoldur(b.html)}</p>`;
        case 'not':
          return `<p class="mt-2 text-sm text-gray-600">${yerDoldur(b.html)}</p>`;
        default:
          console.warn('Bilinmeyen blok tipi:', b.tip);
          return '';
      }
    })
    .join('');
}

/** Belgeleri gruplarına göre ayırır: [{ grup, belgeler: [...] }] (grubu olmayanlar tek grupta toplanır) */
export function belgeGruplari(belgeler) {
  const gruplar = [];
  for (const b of belgeler) {
    const ad = b.grup ?? null;
    let g = gruplar.find((x) => x.grup === ad);
    if (!g) gruplar.push((g = { grup: ad, belgeler: [] }));
    g.belgeler.push(b);
  }
  return gruplar;
}

/** İşlem penceresindeki kısa belge listesi (işaretlenemez) */
export function belgeListesi(belgeler) {
  return belgeGruplari(belgeler)
    .map(
      (g) => `${g.grup ? `<p class="font-medium mt-3 mb-1">${g.grup}:</p>` : ''}
      <ul class="list-disc pl-5 space-y-1">${g.belgeler.map((b) => `<li>${b.metin}</li>`).join('')}</ul>`,
    )
    .join('');
}
