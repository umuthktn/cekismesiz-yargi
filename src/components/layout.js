// Tüm sayfalarda ortak davranış: stiller ve mobil menü.
// Menü ve footer HTML'i build sırasında gömülür (bkz. src/render/kabuk.js, vite.config.js).
import '../styles/main.css';
import { hataBildirKur } from '../lib/hata-bildir.js';

export function sayfaHazirla() {
  hataBildirKur();
  const buton = document.getElementById('menu-toggle');
  const menu = document.getElementById('mobile-menu');
  buton?.addEventListener('click', () => {
    const acik = menu.classList.toggle('hidden') === false;
    buton.setAttribute('aria-expanded', String(acik));
    buton.setAttribute('aria-label', acik ? 'Menüyü kapat' : 'Menüyü aç');
  });
}
