import { sayfaHazirla } from '../components/layout.js';
import { geriBildirimKur } from '../lib/geri-bildirim.js';
import { paylasKur } from '../lib/paylas.js';

// İçerik build sırasında HTML'e gömülür (bkz. src/render/icerik.js).
sayfaHazirla();
geriBildirimKur(); // "Anlaşılır mıydı?" satırları: yalnızca istatistik sayımı açıksa
paylasKur(); // bölüm başlıklarındaki "Paylaş" düğmeleri

const $ = (id) => document.getElementById(id);
const menu = $('prosedur-menu');
const bolumler = [...document.querySelectorAll('#prosedur-icerik section[id]')];
const gezinme = $('gezinme');
const panel = $('bolumler-panel');

// ---- Mobil "Bölümler" paneli: yan menüdeki bağlantıların büyük dokunma alanlı kopyası
$('bolumler-liste').innerHTML = [...menu.querySelectorAll('a')]
  .map((a) => `<li><a href="${a.getAttribute('href')}" class="flex items-center justify-between px-3 py-3 rounded-md text-gray-800 hover:bg-lacivert-50">${a.textContent}<i class="fas fa-chevron-right text-xs text-gray-400" aria-hidden="true"></i></a></li>`)
  .join('');
$('bolumler-ac').addEventListener('click', () => panel.showModal());
panel.addEventListener('click', (e) => {
  // Bağlantıya tıklanınca panel kapanır, tarayıcı bölüme gider; arka plana veya ×'e tıklanınca da kapanır
  if (e.target.closest('a') || e.target.closest('[data-kapat]') || e.target === panel) panel.close();
});

// ---- Başa dön
$('basa-don').addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  document.getElementById('icerik')?.focus({ preventScroll: true });
});

// ---- Düğmeler, sayfa biraz kaydırılınca görünür
function gorunurluk() {
  const goster = window.scrollY > 500;
  gezinme.classList.toggle('opacity-0', !goster);
  gezinme.classList.toggle('translate-y-4', !goster);
  gezinme.classList.toggle('pointer-events-none', !goster);
  gezinme.inert = !goster;
}
window.addEventListener('scroll', gorunurluk, { passive: true });
gorunurluk();

// ---- Okunan bölümü yan menüde, panelde ve düğmede göster
const baglantilar = () => document.querySelectorAll('#prosedur-menu a, #bolumler-liste a');
function aktifYap(id) {
  for (const a of baglantilar()) {
    const aktif = a.getAttribute('href') === `#${id}`;
    a.classList.toggle('bolum-aktif', aktif);
    if (aktif) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  }
  const ad = menu.querySelector(`a[href="#${id}"]`)?.textContent ?? '';
  $('aktif-bolum').textContent = ad;
  $('aktif-bolum').hidden = !ad;
}
// Okunan bölüm: üst kenarı ekranın üst %30'luk kısmını geçmiş son bölüm (kaydırma bitince de doğru sonuç verir)
let bekleyen = false;
function okunanBolum() {
  bekleyen = false;
  const sinir = window.innerHeight * 0.3;
  let aktif = bolumler[0];
  for (const b of bolumler) if (b.getBoundingClientRect().top <= sinir) aktif = b;
  aktifYap(aktif?.id);
}
window.addEventListener(
  'scroll',
  () => {
    if (!bekleyen) requestAnimationFrame(okunanBolum);
    bekleyen = true;
  },
  { passive: true },
);
okunanBolum();
