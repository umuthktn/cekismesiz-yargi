import { githubRepoUrl, istatistik } from '../data/site.js';
import { hataBildirBaglantisi } from '../lib/hata-bildir.js';
import { alanAdlari, ayarGecerli } from '../lib/istatistik.js';
import { denetimCumlesi } from '../lib/denetim.js';
import { betaMi, betaRozeti } from './yayin.js';

// Ortak menü ve footer HTML'i. Saf fonksiyonlar (DOM kullanmaz): build sırasında Vite eklentisi
// tarafından HTML'e gömülür, böylece sayfa JavaScript beklemeden hazır gelir.

const MENU = [
  { id: 'index', href: 'index.html', ikon: 'fa-home', metin: 'Ana Sayfa' },
  { id: 'yardim', href: 'yardim.html', ikon: 'fa-compass', metin: 'İşlem Bul' },
  { id: 'prosedurler', href: 'prosedurler.html', ikon: 'fa-tasks', metin: 'Nasıl Yapılır?' },
  { id: 'islemler', href: 'islemler.html', ikon: 'fa-file-alt', metin: 'Başvuru ve Dilekçe' },
  { id: 'hakkimizda', href: 'hakkimizda.html', ikon: 'fa-info-circle', metin: 'Hakkımızda' },
];

/**
 * <!--@gecis--> işareti (her sayfanın <head> bölümünde, stil dosyasından önce): sayfalar arası geçiş izni.
 * İzin main.css'te dursaydı geçiş her seferinde başlamazdı: tarayıcı yeni sayfada stil dosyası inmeden bir kez stil
 * hesaplarsa izni göremez ve geçişi iptal eder ("ViewTransition opt-in disabled"). Animasyonlar main.css'tedir.
 */
export const gecis = () => '<style>@view-transition{navigation:auto}</style>';

/** 404 sayfası herhangi bir derinlikteki adreste (/a/b/c) açılabilir: bağlantıları köke göre (/index.html) yazılır */
const kokYolu = (sayfa) => (sayfa === '404' ? '/' : '');

export function ustMenu(aktif) {
  const kok = kokYolu(aktif);
  const masaustu = MENU.map((m) => {
    const secili = m.id === aktif;
    return `<a href="${kok}${m.href}" ${secili ? 'aria-current="page"' : ''} class="font-medium text-sm lg:text-base hover:text-bakir-200 ${secili ? 'border-b-2 border-white' : 'hover:border-b-2 hover:border-white'} transition-all duration-300 flex items-center whitespace-nowrap"><i class="fas ${m.ikon} mr-2 hidden xl:inline-block" aria-hidden="true"></i>${m.metin}</a>`;
  }).join('');
  const mobil = MENU.map((m) => {
    const secili = m.id === aktif;
    return `<a href="${kok}${m.href}" ${secili ? 'aria-current="page"' : ''} class="font-medium hover:text-bakir-200 ${secili ? 'border-l-4 border-white' : 'hover:border-l-4 hover:border-white'} pl-2 transition-all duration-300 flex items-center"><i class="fas ${m.ikon} mr-2" aria-hidden="true"></i>${m.metin}</a>`;
  }).join('');

  // Beta rozeti 768–1023 px'te menüye yer bırakmıyordu; bu aralıkta, yalnızca beta dönemince terazi ikonu gizlenir.
  // Mobil menü düğmesinin dokunma alanı 44×44 px (WCAG 2.5.5). Görünen ikon eski yerinde kalsın diye düğme sağdan
  // 13 px, satır yüksekliği değişmesin diye üstten ve alttan 4 px taşar (logonun yüksekliği 36 px).
  return `
  <a href="#icerik" class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:bg-white focus:text-lacivert focus:font-semibold focus:px-4 focus:py-2 focus:rounded focus:shadow-lg">İçeriğe geç</a>
  <nav class="no-print bg-lacivert text-white shadow-lg sticky top-0 z-50" aria-label="Ana menü">
    <div class="container">
      <div class="flex justify-between items-center py-4">
        <a href="${kok}index.html" class="flex items-center space-x-2 shrink-0 hover:opacity-80 transition-opacity">
          <i class="fas fa-balance-scale text-3xl md:text-2xl lg:text-3xl text-bakir${betaMi() ? ' md:hidden lg:inline-block' : ''}" aria-hidden="true"></i>
          <span class="text-xl md:text-base lg:text-2xl font-bold text-white tracking-wide">Çekişmesiz Yargı</span>${betaRozeti()}
        </a>
        <button id="menu-toggle" type="button" class="md:hidden w-11 h-11 -my-1 -mr-[13px] inline-flex items-center justify-center rounded-md text-white hover:text-bakir-200 transition-colors" aria-controls="mobile-menu" aria-expanded="false" aria-label="Menüyü aç">
          <i class="fas fa-bars text-xl" aria-hidden="true"></i>
        </button>
        <div class="hidden md:flex md:space-x-2 lg:space-x-5 xl:space-x-10">${masaustu}</div>
      </div>
    </div>
    <div id="mobile-menu" class="md:hidden hidden bg-lacivert-900/95 backdrop-blur-sm">
      <div class="container py-3 space-y-3">${mobil}</div>
    </div>
  </nav>`;
}

/**
 * Footer (<!--@footer--> veya 404 için <!--@footer:404-->). denetim: src/data/denetim.json (vite.config.js build sırasında okur). Üç denetimin de tarihi varsa en eskisi
 * "otomatik olarak denetlendi" satırında yazılır; yoksa satır hiç görünmez.
 */
export function altBilgi({ denetim, sayfa } = {}) {
  const kok = kokYolu(sayfa);
  const cumle = denetimCumlesi(denetim);
  const denetimSatiri = cumle ? `<p class="text-sm mt-2">${cumle} <a href="${kok}hakkimizda.html#denetim" class="text-gray-300 underline hover:text-white">Nasıl?</a></p>` : '';
  const linkler = MENU.map((m) => `<li><a href="${kok}${m.href}" class="text-gray-400 hover:text-white">${m.metin}</a></li>`).join('');
  return `
  <footer class="no-print bg-gray-800 text-white py-12">
    <div class="container">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <h2 class="text-lg font-semibold mb-4">Çekişmesiz Yargı Rehberi</h2>
          <p class="text-gray-400">Çekişmesiz yargı işleri için kaynaklı bilgilendirme ve örnek dilekçeler.</p>
          <ul class="mt-4 space-y-2 text-sm">
            <li>${hataBildirBaglantisi({ sinif: 'text-gray-300 hover:text-white underline' })}</li>
            <li><a href="${githubRepoUrl}" target="_blank" rel="noopener noreferrer" class="text-gray-300 hover:text-white underline"><i class="fas fa-code-branch mr-1" aria-hidden="true"></i>Kaynak kodu (GitHub)<span class="sr-only"> (yeni sekmede açılır)</span></a></li>
          </ul>
        </div>
        <div>
          <h2 class="text-lg font-semibold mb-4">Hızlı Erişim</h2>
          <ul class="space-y-2">${linkler}</ul>
        </div>
        <div>
          <h2 class="text-lg font-semibold mb-4">Yasal Uyarı</h2>
          <p class="text-gray-400 text-sm">Bu site bağımsız bir öğrenci projesidir; hiçbir resmî kurum, baro veya hukuk bürosuyla bağlantısı yoktur. Buradaki bilgiler genel bilgilendirme amaçlıdır ve hukuki tavsiye yerine geçmez.</p>
        </div>
      </div>
      <div class="border-t border-gray-700 mt-8 pt-8 text-center text-gray-400">
        <p>&copy; ${new Date().getFullYear()} Çekişmesiz Yargı Rehberi</p>
        ${denetimSatiri}
      </div>
    </div>
  </footer>`;
}

const SAYFA_ADI = { ...Object.fromEntries(MENU.map((m) => [m.id, m.metin])), dilekce: 'Dilekçe' };

/** <!--@hataBildir:sayfa--> işareti: sayfanın içine gömülen "İçerikte hata bildir" bağlantısı */
export function hataBildir(sayfa) {
  return hataBildirBaglantisi({ sayfa: SAYFA_ADI[sayfa] ?? '', sinif: 'text-lacivert-600 underline hover:text-bakir-700' });
}

/**
 * <!--@sayimKarari--> işareti (<head>, stil dosyasından sonra): istatistik sayımı bu ziyarette açıksa <html>'e
 * "sayim-acik" sınıfını ekleyen satır içi betik. "Anlaşılır mıydı?" satırları yalnızca bu sınıf varken görünür (main.css).
 * Karar sayfa çizilmeden verilir; böylece satır sonradan eklenip içeriği kaydırmaz (CLS).
 * Koşullar src/lib/istatistik.js → sayimAcik ile aynıdır (tests/geri-bildirim.test.js ikisini karşılaştırır):
 * fetch var, "Do Not Track" ve "Global Privacy Control" kapalı, otomasyon tarayıcısı değil, alan adı listede birebir var.
 * İstatistik kapalıyken (alan adı listesi boş) betik hiç eklenmez.
 */
export function sayimKarari(ayar = istatistik) {
  if (!ayarGecerli(ayar)) return '';
  const liste = JSON.stringify(alanAdlari(ayar)).replaceAll('<', '\\u003c');
  return `<script>
(function () {
  var n = navigator, w = window, d = [n.doNotTrack, w.doNotTrack, n.msDoNotTrack];
  if (typeof w.fetch !== 'function' || n.webdriver || n.globalPrivacyControl === true) return;
  for (var i = 0; i < d.length; i++) if (d[i] === '1' || d[i] === 'yes') return;
  if (${liste}.indexOf(location.hostname) < 0) return;
  document.documentElement.classList.add('sayim-acik');
})();
</script>`;
}

/**
 * <!--@istatistikNotu--> işareti (Hakkımızda → Gizlilik): ziyaretçi istatistiği açıksa ne sayıldığını anlatan not.
 * İstatistik kapalıyken (src/data/site.js: site kodu veya alan adı yoksa) boş döner; sayfada hiçbir şey görünmez.
 */
export function istatistikNotu(ayar = istatistik) {
  if (!ayarGecerli(ayar)) return '';
  return `
                        <div class="text-gray-700 text-sm mt-4 space-y-2">
                            <p><strong>Ziyaretçi istatistiği:</strong> Sitenin nasıl kullanıldığını görmek için GoatCounter ile kimliksiz sayım yapıyoruz. Çerez kullanılmaz; tarayıcınızda hiçbir şey saklanmaz.</p>
                            <p><strong>Sayılanlar:</strong> hangi sayfanın açıldığı, hangi siteden gelindiği (yalnızca sitenin adı), hangi işlemin penceresinin açıldığı, hangi işlemin PDF'inin veya boş formunun indirildiği, İşlem Bul aracının hangi sonuçla bittiği, bir anlatımın anlaşılır olup olmadığına dair evet/hayır oyları ve hangi işlemin rehberinde paylaş düğmesine basıldığı.</p>
                            <p><strong>Sayılmayanlar:</strong> dilekçeye yazdığınız hiçbir bilgi, seçtiğiniz il ve ilçe, adliye ve tapu müdürlüğü adı.</p>
                            <p>Tarayıcınızda "Do Not Track" veya "Global Privacy Control" açıksa hiç sayım yapılmaz.</p>
                        </div>`;
}
