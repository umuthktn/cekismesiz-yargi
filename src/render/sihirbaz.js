// "İşlem Bul" sihirbazının soru ekranı. Saf fonksiyon (DOM kullanmaz): ilk soru build sırasında yardim.html'e
// gömülür (bkz. vite.config.js → <!--@sihirbazIlkSoru-->), sonraki sorular src/pages/yardim.js'te aynı
// fonksiyonla çizilir. Böylece sayfa açılırken sihirbazın yeri baştan doludur (footer kaymaz) ve
// JavaScript kapalıyken de ilk soru okunur.

/**
 * @param soru   veri.sihirbaz.sorular[id]
 * @param numara kaçıncı soru olduğu (1'den başlar)
 * @param geri   "Geri" düğmesi gösterilsin mi
 */
export function soruHtml(soru, { numara = 1, geri = false } = {}) {
  const secenekler = soru.secenekler
    .map(
      (sec, i) => `
        <button type="button" data-secenek="${i}" class="text-left w-full border-2 border-gray-200 rounded-lg p-4 hover:border-lacivert hover:bg-lacivert-50 transition flex items-center gap-3">
          ${sec.ikon ? `<i class="fas ${sec.ikon} text-lacivert text-xl w-7 text-center" aria-hidden="true"></i>` : ''}
          <span>${sec.metin}</span>
        </button>`,
    )
    .join('');
  return `
    <p class="text-sm text-gray-500 mb-2">Soru ${numara}</p>
    <h2 id="sihirbaz-baslik" tabindex="-1" class="text-2xl font-semibold text-lacivert mb-6 focus:outline-none">${soru.soru}</h2>
    <div class="grid gap-3">${secenekler}
    </div>
    ${geri ? '<button type="button" data-geri class="mt-6 text-lacivert-600 hover:underline"><i class="fas fa-arrow-left mr-1" aria-hidden="true"></i>Geri</button>' : ''}`;
}

/** <!--@sihirbazIlkSoru--> işareti: sihirbazın başlangıç sorusu */
export function sihirbazIlkSoru(veri) {
  const { sorular, baslangic } = veri.sihirbaz;
  return soruHtml(sorular[baslangic]);
}
