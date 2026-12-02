// "İçerikte hata bildir": e-posta veya GitHub Issues üzerinden bildirim.
// Bağlantı JavaScript olmadan da çalışır (doğrudan e-posta taslağı açar); JavaScript varsa
// kullanıcıya iki seçenekli küçük bir pencere gösterilir.
// GitHub bağlantısı içerik hatası formunu açar (.github/ISSUE_TEMPLATE/icerik-hatasi.yml) ve sayfa, bölüm, adres
// alanlarını sorgu parametreleriyle doldurur; parametre adları formdaki alan kimlikleriyle (id) aynıdır.
// Sayfa adresinden yalnızca yol, ?tur= / ?islem= (işlem kimliği) ve bölüm (#...) alınır; adres çubuğundaki adliye,
// tapu gibi parametreler hiçbir bağlantıya girmez. Form değerleri zaten hiçbir zaman bağlantıya girmez.
import { SITE, githubRepoUrl } from '../data/site.js';
import { temizYol } from './istatistik.js';
import { kacis } from './metin.js';

export const SABLON = 'icerik-hatasi.yml';

const UYARI = 'Lütfen T.C. kimlik numarası gibi kişisel bilgilerinizi yazmayın.';

function govde({ adres, bolum }) {
  return [
    `Sayfa: ${adres}`,
    bolum ? `Bölüm: ${bolum}` : null,
    '',
    'Hatalı bulduğum ifade:',
    '',
    '',
    'Doğrusu ne olmalı? (Varsa kaynak: kanun maddesi veya resmî site bağlantısı)',
    '',
    '',
    `Not: ${UYARI}`,
  ]
    .filter((s) => s !== null)
    .join('\n');
}

/**
 * Bildirime yazılan sayfa adresi: site kökü, yol, yalnızca ?tur= ve ?islem= (değeri işlem kimliğiyse) ve bölüm
 * bağlantısı (#veraset gibi). Diğer bütün parametreler atılır. Adres değilse boş döner.
 */
export function guvenliAdres(adres) {
  try {
    const u = new URL(adres);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
    const bolum = /^#[a-z0-9-]{1,60}$/.test(u.hash) ? u.hash : '';
    return u.origin + temizYol(u.href) + bolum;
  } catch {
    return '';
  }
}

/** Bildirim için e-posta ve GitHub bağlantılarını üretir (saf fonksiyon, test edilir). */
export function bildirimLinkleri({ sayfa, bolum = '', adres = '' }) {
  const baslik = `[Hata bildirimi] ${sayfa}${bolum ? ` – ${bolum}` : ''}`;
  const guvenli = guvenliAdres(adres);
  const metin = govde({ adres: guvenli || sayfa, bolum });
  const e = encodeURIComponent;
  const alanlar = [['template', SABLON], ['title', baslik], ['sayfa', sayfa], ['bolum', bolum], ['adres', guvenli]].filter(([, v]) => v);
  return {
    eposta: `mailto:${SITE.eposta}?subject=${e(baslik)}&body=${e(metin)}`,
    github: `${githubRepoUrl}/issues/new?${alanlar.map(([k, v]) => `${k}=${e(v)}`).join('&')}`,
  };
}

/** Sayfaya gömülecek bağlantı HTML'i. Build sırasında da kullanılır. */
export function hataBildirBaglantisi({ sayfa, bolum = '', sinif = '' }) {
  const { eposta } = bildirimLinkleri({ sayfa: sayfa || 'Çekişmesiz Yargı Rehberi', bolum });
  return `<a href="${kacis(eposta)}" data-hata-bildir data-sayfa="${kacis(sayfa)}" data-bolum="${kacis(bolum)}" class="${sinif}"><i class="fas fa-flag mr-1" aria-hidden="true"></i>İçerikte hata bildir</a>`;
}

let pencere;

function pencereOlustur() {
  pencere = document.createElement('dialog');
  pencere.id = 'hata-bildir';
  pencere.setAttribute('aria-labelledby', 'hata-bildir-baslik');
  pencere.className = 'hata-pencere rounded-lg p-0 max-w-md w-[calc(100%-2rem)] shadow-xl';
  pencere.innerHTML = `
    <div class="p-6">
      <div class="flex justify-between items-start mb-3">
        <h2 id="hata-bildir-baslik" class="text-xl font-bold text-lacivert">İçerikte hata bildir</h2>
        <button type="button" data-kapat class="text-gray-500 hover:text-gray-700 -mt-1" aria-label="Kapat"><i class="fas fa-times text-xl" aria-hidden="true"></i></button>
      </div>
      <p class="text-gray-700 mb-1">Yanlış veya eskimiş bir bilgi gördüyseniz bize bildirin; kontrol edip düzeltelim.</p>
      <p class="text-sm text-gray-600 mb-4" data-bolum-metin></p>
      <div class="space-y-3">
        <a data-eposta class="flex items-center gap-3 border border-gray-300 rounded-md px-4 py-3 hover:border-lacivert hover:bg-lacivert-50">
          <i class="fas fa-envelope text-lacivert text-lg w-5 text-center" aria-hidden="true"></i>
          <span><span class="block font-semibold text-lacivert">E-posta ile bildir</span><span class="block text-sm text-gray-600">E-posta uygulamanızda hazır bir taslak açılır.</span></span>
        </a>
        <a data-github target="_blank" rel="noopener noreferrer" class="flex items-center gap-3 border border-gray-300 rounded-md px-4 py-3 hover:border-lacivert hover:bg-lacivert-50">
          <i class="fas fa-code-branch text-lacivert text-lg w-5 text-center" aria-hidden="true"></i>
          <span><span class="block font-semibold text-lacivert">GitHub'da bildir <span class="sr-only">(yeni sekmede açılır)</span></span><span class="block text-sm text-gray-600">GitHub hesabınız varsa herkese açık bir kayıt oluşturur.</span></span>
        </a>
      </div>
      <p class="text-sm text-gray-600 mt-4">E-posta uygulamanız açılmazsa adresimize doğrudan yazabilirsiniz:
        <span class="font-medium text-gray-800 whitespace-nowrap">${SITE.eposta}</span>
        <button type="button" data-kopyala class="ml-1 text-lacivert underline hover:text-bakir-700">Kopyala</button>
        <span data-kopyalandi class="text-green-700" role="status"></span>
      </p>
      <p class="text-sm text-gray-600 mt-2">${UYARI}</p>
    </div>`;
  document.body.append(pencere);
  pencere.addEventListener('click', (e) => {
    // Pencerenin dışına (arka plana) tıklanınca kapanır
    if (e.target === pencere || e.target.closest('[data-kapat]')) pencere.close();
  });
  pencere.querySelector('[data-kopyala]').addEventListener('click', async () => {
    const durum = pencere.querySelector('[data-kopyalandi]');
    try {
      await navigator.clipboard.writeText(SITE.eposta);
      durum.textContent = ' Kopyalandı.';
    } catch {
      durum.textContent = ' Kopyalanamadı; adresi elle seçebilirsiniz.';
    }
  });
}

/** Sayfadaki tüm [data-hata-bildir] bağlantılarını pencereye bağlar. */
export function hataBildirKur() {
  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-hata-bildir]');
    if (!link || typeof HTMLDialogElement === 'undefined') return;
    e.preventDefault();
    if (!pencere) pencereOlustur();
    const bolum = link.dataset.bolum;
    const sayfa = link.dataset.sayfa || document.title;
    // Prosedürler gibi uzun sayfalarda bağlantı doğrudan ilgili bölüme gitsin
    const bolumId = link.closest('section[id]')?.id;
    const adres = link.dataset.adres || location.href.split('#')[0] + (bolumId ? `#${bolumId}` : '');
    const linkler = bildirimLinkleri({ sayfa, bolum, adres });
    pencere.querySelector('[data-eposta]').href = linkler.eposta;
    pencere.querySelector('[data-github]').href = linkler.github;
    pencere.querySelector('[data-bolum-metin]').textContent = bolum ? `Bölüm: ${bolum}` : '';
    pencere.querySelector('[data-kopyalandi]').textContent = '';
    pencere.showModal();
  });
}
