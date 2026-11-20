import { sayfaHazirla } from '../components/layout.js';
import { veri } from '../lib/veri.js';

sayfaHazirla('index');

const kap = document.getElementById('hizmet-kartlari');
kap.innerHTML = veri.islemler
  .map(
    (i) => `
    <div class="w-full md:w-1/3 flex-shrink-0 p-4">
      <article class="bg-lacivert rounded-lg shadow-lg p-6 hover:shadow-xl transition duration-300 h-full">
        <div class="text-white mb-4"><i class="fas ${i.ikon} text-4xl" aria-hidden="true"></i></div>
        <h3 class="text-xl font-semibold mb-2 text-white">${i.kisaBaslik}</h3>
        <p class="text-white mb-4">${i.ozet}</p>
        <a href="prosedurler.html#${i.bolumId}" class="text-white font-medium hover:text-gray-200">Detaylı Bilgi <span aria-hidden="true">→</span></a>
      </article>
    </div>`,
  )
  .join('');

// Kaydırmalı kart alanı (masaüstünde 3, mobilde 1 kart görünür)
const sola = document.getElementById('sola');
const saga = document.getElementById('saga');
const toplam = veri.islemler.length;
let konum = 0;
const gorunen = () => (window.innerWidth < 768 ? 1 : 3);

function guncelle() {
  konum = Math.min(konum, Math.max(0, toplam - gorunen()));
  kap.style.transform = `translateX(-${konum * (100 / gorunen())}%)`;
  sola.classList.toggle('hidden', konum === 0);
  saga.classList.toggle('hidden', konum >= toplam - gorunen());
}

sola.addEventListener('click', () => {
  konum = Math.max(konum - 1, 0);
  guncelle();
});
saga.addEventListener('click', () => {
  konum += 1;
  guncelle();
});
window.addEventListener('resize', guncelle);
guncelle();
