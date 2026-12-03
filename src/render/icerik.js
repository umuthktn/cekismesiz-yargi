// Veriden üretilen sayfa içerikleri. Saf fonksiyonlar: build sırasında HTML'e gömülür.
import { istatistik } from '../data/site.js';
import { dikkatKutusu, kaynakListesi, prosedurBloklari } from '../lib/bloklar.js';
import { geriBildirimSatiri } from './geri-bildirim.js';
import { kacis } from '../lib/metin.js';

/**
 * "Paylaş" düğmesi ve sonucunun yazıldığı alan (davranış: src/lib/paylas.js). JavaScript kapalıyken gizlidir
 * (prosedurler.html → <noscript>). Erişilebilir adı işlemi de söyler ("Paylaş: Veraset İlamı"); görünen "Paylaş" adın başındadır.
 */
export function paylasDugmesi(i) {
  return `<div class="relative shrink-0 flex flex-col items-end">
        <button type="button" class="paylas-dugme inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-md border border-gray-300 bg-white text-sm font-medium text-lacivert hover:bg-lacivert-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lacivert" data-paylas="${i.id}" data-bolum="${i.bolumId}" data-baslik="${kacis(i.baslik)}" data-soru="${kacis(i.paylasimSorusu)}" aria-label="Paylaş: ${kacis(i.kisaBaslik)}"><i class="fas fa-share-nodes" aria-hidden="true"></i>Paylaş</button>
        <span data-paylas-durum class="text-sm text-green-800" role="status" aria-live="polite"></span>
      </div>`;
}

export function hizmetKartlari(veri) {
  // Kartın tamamı tıklanabilir: bağlantı başlıkta, ::after ile kartı kaplar (bkz. .kart-link)
  const kart = (ikon, baslik, ozet, href) => `
    <li class="relative bg-white border-t-4 border-bakir rounded-lg shadow-md p-5 hover:shadow-xl hover:-translate-y-0.5 focus-within:ring-2 focus-within:ring-lacivert transition duration-300 flex gap-4 lg:flex-col">
      <div class="text-lacivert shrink-0"><i class="fas ${ikon} text-3xl" aria-hidden="true"></i></div>
      <div>
        <h3 class="text-lg font-semibold mb-1 text-lacivert"><a href="${href}" class="kart-link focus:outline-none">${baslik}</a></h3>
        <p class="text-gray-700 text-sm">${ozet}</p>
      </div>
    </li>`;
  // "Emin değilim" yönlendirmesi kartların altındaki ayrı bölümde (yardim.html) duruyor
  return veri.islemler.map((i) => kart(i.ikon, i.kisaBaslik, i.ozet, `prosedurler.html#${i.bolumId}`)).join('');
}

// Ana sayfadaki kartlarla aynı görsel dil (bakır üst çizgi, gölge). Telefonda yatay ve sıkı:
// solda küçük ikon, yanında başlık, özet ve düğme. Geniş ekranda dikey kart, düğme en altta.
// Düğmeler gerçek <button>; data-islem niteliği src/pages/islemler.js'teki pencere açma mantığına bağlı.
export function islemKartlari(veri) {
  return veri.islemler
    .map(
      (i) => `
    <article class="bg-white border-t-4 border-bakir rounded-lg shadow-md p-4 md:p-6 hover:shadow-xl transition-shadow duration-300 flex gap-4 md:flex-col">
      <div class="shrink-0 w-11 h-11 md:w-14 md:h-14 rounded-full bg-lacivert-50 flex items-center justify-center"><i class="fas ${i.ikon} text-lacivert text-xl md:text-2xl" aria-hidden="true"></i></div>
      <div class="flex flex-col flex-1 min-w-0">
        <h2 class="text-lg md:text-xl font-semibold text-lacivert leading-snug mb-1 md:mb-2">${i.kisaBaslik}</h2>
        <p class="text-gray-600 text-sm md:text-base mb-3 md:mb-5">${i.ozet}</p>
        <button type="button" data-islem="${i.id}" class="mt-auto self-start md:self-stretch bg-lacivert hover:bg-lacivert-800 text-white text-sm md:text-base font-medium px-4 py-2 rounded-md transition duration-300">İşleme Başla<i class="fas fa-arrow-right ml-2" aria-hidden="true"></i></button>
      </div>
    </article>`,
    )
    .join('');
}

function bolumler(veri) {
  return [
    { id: 'genel-bilgi', baslik: veri.genel.baslik, kisa: 'Genel Bilgiler', bloklar: veri.genel.bloklar, kaynaklar: veri.genel.kaynaklar },
    ...veri.islemler.map((i) => ({ id: i.bolumId, baslik: i.baslik, kisa: i.kisaBaslik, bloklar: i.prosedur.bloklar, kaynaklar: i.prosedur.kaynaklar, islem: i.id, dikkat: i.sikHatalar, kayit: i })),
  ];
}

export function prosedurMenu(veri) {
  return [...bolumler(veri).map((b) => [b.id, b.kisa]), ['sss', 'Sıkça Sorulan Sorular']]
    .map(([id, metin]) => `<li><a href="#${id}" class="block pl-3 py-0.5 text-lacivert hover:text-bakir-700">${metin}</a></li>`)
    .join('');
}

/** ayar: istatistik ayarı (varsayılan src/data/site.js); "Anlaşılır mıydı?" satırları yalnızca ayar geçerliyse üretilir */
export function prosedurIcerik(veri, { ayar = istatistik } = {}) {
  const { mevzuat, sonKontrol } = veri;
  const bolum = (b) => `
  <section id="${b.id}" class="mb-12 scroll-mt-24">
    ${
      b.kayit
        ? `<div class="flex items-start justify-between gap-3 mb-4">
      <h2 class="text-2xl font-bold text-lacivert">${b.baslik}</h2>
      ${paylasDugmesi(b.kayit)}
    </div>`
        : `<h2 class="text-2xl font-bold text-lacivert mb-4">${b.baslik}</h2>`
    }
    <div class="bg-gray-100 rounded-lg shadow-md p-6">
      ${prosedurBloklari(b.bloklar)}
      ${dikkatKutusu(b.dikkat, mevzuat, b.id, b.kisa)}
      ${
        b.islem
          ? `<div class="mt-6 flex flex-wrap gap-3">
          <a href="islemler.html?islem=${b.islem}" class="inline-block bg-lacivert text-white px-4 py-2 rounded hover:bg-lacivert-800">Başvuru yerini gör ve dilekçe hazırla</a>
        </div>`
          : ''
      }
      ${b.islem ? geriBildirimSatiri({ soru: 'Bu anlatım anlaşılır mıydı?', islem: b.islem, olaylar: ['anlasilir-evet', 'anlasilir-hayir'], sayfa: 'Nasıl Yapılır?', bolum: b.baslik, sinif: 'mt-6', ayar }) : ''}
      ${kaynakListesi(b.kaynaklar, mevzuat, sonKontrol, b.baslik)}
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

/**
 * <!--@dilekceOnBilgi--> işareti (dilekce.html): dilekçenin başlığını ve notunu, sayfa çizilmeden önce yazan
 * küçük satır içi betik. Dilekçe türü adres çubuğundaki ?tur= değerinden geldiği için build sırasında
 * bilinemez; ama bu betik modül JavaScript'ini beklemeden, HTML okunurken çalışır. Böylece başlık ve not
 * ilk boyamada görünür (telefonda LCP, JavaScript'in inmesini ve çalışmasını beklemez). Formun kendisi yine
 * src/pages/dilekce.js'te kurulur. Metinler textContent ile yazılır; veri HTML olarak yorumlanmaz.
 */
export function dilekceOnBilgi(veri) {
  const bilgiler = Object.fromEntries(veri.islemler.map((i) => [i.id, [i.dilekce.baslik, i.dilekce.not ?? '']]));
  // </script> veya <!-- içeren bir metin betiği bozamasın
  const json = JSON.stringify(bilgiler).replaceAll('<', '\\u003c');
  return `<script>
(function () {
  var b = ${json};
  var tur = new URLSearchParams(location.search).get('tur');
  if (!tur || !Object.prototype.hasOwnProperty.call(b, tur)) return;
  document.title = b[tur][0] + ' | Çekişmesiz Yargı Rehberi';
  document.getElementById('dilekce-baslik').textContent = b[tur][0];
  if (b[tur][1]) {
    var not = document.getElementById('dilekce-not');
    not.textContent = b[tur][1];
    not.classList.remove('hidden');
  }
})();
</script>`;
}
