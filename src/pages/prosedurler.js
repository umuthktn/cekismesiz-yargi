import { sayfaHazirla } from '../components/layout.js';
import { kaynakListesi, prosedurBloklari } from '../lib/bloklar.js';
import { veri } from '../lib/veri.js';

sayfaHazirla('prosedurler');

const { mevzuat, sonKontrol } = veri;

const bolumler = [
  { id: 'genel-bilgi', baslik: veri.genel.baslik, kisa: 'Genel Bilgiler', bloklar: veri.genel.bloklar, kaynaklar: veri.genel.kaynaklar },
  ...veri.islemler.map((i) => ({ id: i.bolumId, baslik: i.baslik, kisa: i.kisaBaslik, bloklar: i.prosedur.bloklar, kaynaklar: i.prosedur.kaynaklar, islem: i.id })),
];

document.getElementById('prosedur-menu').innerHTML = [...bolumler.map((b) => [b.id, b.kisa]), ['sss', 'Sıkça Sorulan Sorular']]
  .map(([id, metin]) => `<li><a href="#${id}" class="text-lacivert hover:text-bakir">${metin}</a></li>`)
  .join('');

const bolumHtml = (b) => `
  <section id="${b.id}" class="mb-12 scroll-mt-24">
    <h2 class="text-2xl font-bold text-lacivert mb-4">${b.baslik}</h2>
    <div class="bg-gray-100 rounded-lg shadow-md p-6">
      ${prosedurBloklari(b.bloklar)}
      ${b.islem ? `<p class="mt-6"><a href="islemler.html?islem=${b.islem}" class="inline-block bg-lacivert text-white px-4 py-2 rounded hover:bg-bakir">Başvuru yerini gör ve dilekçe hazırla</a></p>` : ''}
      ${kaynakListesi(b.kaynaklar, mevzuat, sonKontrol)}
    </div>
  </section>`;

const sssHtml = `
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

document.getElementById('prosedur-icerik').innerHTML = bolumler.map(bolumHtml).join('') + sssHtml;

// İçerik JavaScript ile oluştuğu için adres çubuğundaki #bölüm'e elle gidilir
if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
