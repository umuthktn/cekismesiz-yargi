// Tüm sayfalarda ortak davranış: mobil menü ve hata bildirimi. (Stiller HTML'deki <link> ile yüklenir.)
// Menü ve footer HTML'i build sırasında gömülür (bkz. src/render/kabuk.js, vite.config.js).
import { hataBildirKur } from '../lib/hata-bildir.js';
import { sayfaGoruntulendi } from '../lib/istatistik.js';

export function sayfaHazirla() {
  hataBildirKur();
  sayfaGoruntulendi(); // istatistik kapalıyken (varsayılan) hiçbir şey yapmaz; bkz. src/lib/istatistik.js
  const buton = document.getElementById('menu-toggle');
  const menu = document.getElementById('mobile-menu');
  buton?.addEventListener('click', () => {
    const acik = menu.classList.toggle('hidden') === false;
    buton.setAttribute('aria-expanded', String(acik));
    buton.setAttribute('aria-label', acik ? 'Menüyü kapat' : 'Menüyü aç');
  });
}
