// Tüm sayfalarda ortak olan üst menü ve alt bilgi (footer).
// Önceden 9 dosyaya kopyalanmış olan bu HTML artık tek yerden yönetiliyor.
import '../styles/main.css';

const MENU = [
  { id: 'index', href: 'index.html', ikon: 'fa-home', metin: 'Ana Sayfa' },
  { id: 'prosedurler', href: 'prosedurler.html', ikon: 'fa-tasks', metin: 'Prosedürler' },
  { id: 'islemler', href: 'islemler.html', ikon: 'fa-file-alt', metin: 'İşlemler' },
  { id: 'hakkimizda', href: 'hakkimizda.html', ikon: 'fa-info-circle', metin: 'Hakkımızda' },
];

function ustMenu(aktif) {
  const masaustu = MENU.map((m) => {
    const secili = m.id === aktif;
    return `<a href="${m.href}" ${secili ? 'aria-current="page"' : ''} class="font-medium hover:text-indigo-200 ${secili ? 'border-b-2 border-white' : 'hover:border-b-2 hover:border-white'} transition-all duration-300 flex items-center"><i class="fas ${m.ikon} mr-2" aria-hidden="true"></i>${m.metin}</a>`;
  }).join('');
  const mobil = MENU.map((m) => {
    const secili = m.id === aktif;
    return `<a href="${m.href}" ${secili ? 'aria-current="page"' : ''} class="font-medium hover:text-indigo-200 ${secili ? 'border-l-4 border-white' : 'hover:border-l-4 hover:border-white'} pl-2 transition-all duration-300 flex items-center"><i class="fas ${m.ikon} mr-2" aria-hidden="true"></i>${m.metin}</a>`;
  }).join('');

  return `
  <nav class="no-print bg-lacivert text-white shadow-lg sticky top-0 z-50" aria-label="Ana menü">
    <div class="container mx-auto px-4">
      <div class="flex justify-between items-center py-4">
        <a href="index.html" class="md:pl-10 flex items-center space-x-2 hover:opacity-80 transition-opacity">
          <i class="fas fa-balance-scale text-3xl text-bakir" aria-hidden="true"></i>
          <span class="text-2xl font-bold bg-gradient-to-r from-white via-bakir to-white bg-clip-text text-transparent tracking-wider">Çekişmesiz Yargı</span>
        </a>
        <button id="menu-toggle" type="button" class="md:hidden text-white hover:text-indigo-200 transition-colors" aria-controls="mobile-menu" aria-expanded="false" aria-label="Menüyü aç">
          <i class="fas fa-bars text-xl" aria-hidden="true"></i>
        </button>
        <div class="hidden md:flex space-x-12">${masaustu}</div>
      </div>
    </div>
    <div id="mobile-menu" class="md:hidden hidden bg-indigo-900/95 backdrop-blur-sm">
      <div class="container mx-auto px-4 py-3 space-y-3">${mobil}</div>
    </div>
  </nav>`;
}

function altBilgi() {
  const linkler = MENU.map((m) => `<li><a href="${m.href}" class="text-gray-400 hover:text-white">${m.metin}</a></li>`).join('');
  return `
  <footer class="no-print bg-gray-800 text-white py-12">
    <div class="container mx-auto px-4">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <h2 class="text-lg font-semibold mb-4">Çekişmesiz Yargı Rehberi</h2>
          <p class="text-gray-400">Çekişmesiz yargı işleri için kaynaklı bilgilendirme ve örnek dilekçeler.</p>
        </div>
        <div>
          <h2 class="text-lg font-semibold mb-4">Hızlı Erişim</h2>
          <ul class="space-y-2">${linkler}</ul>
        </div>
        <div>
          <h2 class="text-lg font-semibold mb-4">Yasal Uyarı</h2>
          <p class="text-gray-400 text-sm">Bu site bağımsız bir öğrenci projesidir; hiçbir resmi kurum, baro veya hukuk bürosuyla bağlantısı yoktur. Buradaki bilgiler genel bilgilendirme amaçlıdır ve hukuki tavsiye yerine geçmez.</p>
        </div>
      </div>
      <div class="border-t border-gray-700 mt-8 pt-8 text-center text-gray-400">
        <p>&copy; ${new Date().getFullYear()} Çekişmesiz Yargı Rehberi</p>
      </div>
    </div>
  </footer>`;
}

/** Sayfaya ortak menü ve footer'ı yerleştirir, mobil menüyü bağlar. */
export function sayfaHazirla(aktif) {
  document.getElementById('site-header').outerHTML = ustMenu(aktif);
  document.getElementById('site-footer').outerHTML = altBilgi();

  const buton = document.getElementById('menu-toggle');
  const menu = document.getElementById('mobile-menu');
  buton.addEventListener('click', () => {
    const acik = menu.classList.toggle('hidden') === false;
    buton.setAttribute('aria-expanded', String(acik));
    buton.setAttribute('aria-label', acik ? 'Menüyü kapat' : 'Menüyü aç');
  });
}
