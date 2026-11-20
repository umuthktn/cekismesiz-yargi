import { sayfaHazirla } from '../components/layout.js';

sayfaHazirla();

// Kaydırmalı hizmet kartları (masaüstünde 3, mobilde 1 kart görünür). Kartlar build sırasında HTML'e gömülür.
const kap = document.getElementById('hizmet-kartlari');
const sola = document.getElementById('sola');
const saga = document.getElementById('saga');
const toplam = kap.children.length;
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
