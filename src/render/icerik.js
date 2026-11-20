// Veriden üretilen sayfa içerikleri. Saf fonksiyonlar: build sırasında HTML'e gömülür.
import { kaynakListesi, prosedurBloklari } from '../lib/bloklar.js';

export function hizmetKartlari(veri) {
  return veri.islemler
    .map(
      (i) => `
    <div class="w-full md:w-1/3 flex-shrink-0 p-4">
      <article class="bg-white border-t-4 border-bakir rounded-lg shadow-md p-6 hover:shadow-xl hover:-translate-y-1 transition duration-300 h-full flex flex-col">
        <div class="text-lacivert mb-4"><i class="fas ${i.ikon} text-4xl" aria-hidden="true"></i></div>
        <h3 class="text-xl font-semibold mb-2 text-lacivert">${i.kisaBaslik}</h3>
        <p class="text-gray-700 mb-4 flex-1">${i.ozet}</p>
        <a href="prosedurler.html#${i.bolumId}" class="text-lacivert-600 font-medium hover:text-bakir-700">Detaylı Bilgi <span aria-hidden="true">→</span></a>
      </article>
    </div>`,
    )
    .join('');
}

export function islemKartlari(veri) {
  return veri.islemler
    .map(
      (i) => `
    <article class="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-shadow duration-300 flex flex-col">
      <div class="h-40 bg-lacivert-50 border-b-4 border-bakir flex items-center justify-center p-6"><i class="fas ${i.ikon} text-lacivert text-5xl" aria-hidden="true"></i></div>
      <div class="p-6 flex flex-col flex-1">
        <h2 class="text-xl font-semibold text-lacivert mb-3">${i.kisaBaslik}</h2>
        <p class="text-gray-600 mb-4 flex-1">${i.ozet}</p>
        <button type="button" data-islem="${i.id}" class="block w-full bg-lacivert hover:bg-lacivert-800 text-white text-center py-2 rounded-md transition duration-300">İşleme Başla</button>
      </div>
    </article>`,
    )
    .join('');
}

function bolumler(veri) {
  return [
    { id: 'genel-bilgi', baslik: veri.genel.baslik, kisa: 'Genel Bilgiler', bloklar: veri.genel.bloklar, kaynaklar: veri.genel.kaynaklar },
    ...veri.islemler.map((i) => ({ id: i.bolumId, baslik: i.baslik, kisa: i.kisaBaslik, bloklar: i.prosedur.bloklar, kaynaklar: i.prosedur.kaynaklar, islem: i.id })),
  ];
}

export function prosedurMenu(veri) {
  return [...bolumler(veri).map((b) => [b.id, b.kisa]), ['sss', 'Sıkça Sorulan Sorular']]
    .map(([id, metin]) => `<li><a href="#${id}" class="text-lacivert hover:text-bakir-700">${metin}</a></li>`)
    .join('');
}

export function prosedurIcerik(veri) {
  const { mevzuat, sonKontrol } = veri;
  const bolum = (b) => `
  <section id="${b.id}" class="mb-12 scroll-mt-24">
    <h2 class="text-2xl font-bold text-lacivert mb-4">${b.baslik}</h2>
    <div class="bg-gray-100 rounded-lg shadow-md p-6">
      ${prosedurBloklari(b.bloklar)}
      ${
        b.islem
          ? `<div class="mt-6 flex flex-wrap gap-3">
          <a href="islemler.html?islem=${b.islem}" class="inline-block bg-lacivert text-white px-4 py-2 rounded hover:bg-lacivert-800">Başvuru yerini gör ve dilekçe hazırla</a>
          <a href="kontrol-listesi.html?tur=${b.islem}" class="inline-block border border-lacivert text-lacivert px-4 py-2 rounded hover:bg-lacivert-50"><i class="fas fa-list-check mr-2" aria-hidden="true"></i>Belge kontrol listesi</a>
        </div>`
          : ''
      }
      ${kaynakListesi(b.kaynaklar, mevzuat, sonKontrol)}
    </div>
  </section>`;
  const sss = `
  <section id="sss" class="mb-12 scroll-mt-24">
    <h2 class="text-2xl font-bold text-lacivert mb-4">Sıkça Sorulan Sorular</h2>
    <div class="bg-gray-100 rounded-lg shadow-md p-6 space-y-4">
      ${veri.sss
        .map(
          (s) => `
        <details class="border-b border-gray-200 pb-4">
          <summary class="font-semibold text-lacivert cursor-pointer">${s.soru}</summary>
          <p class="text-gray-700 mt-2">${s.cevap}</p>
        </details>`,
        )
        .join('')}
    </div>
  </section>`;
  return bolumler(veri).map(bolum).join('') + sss;
}
