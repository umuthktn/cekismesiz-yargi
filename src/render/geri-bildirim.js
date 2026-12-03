// "Anlaşılır mıydı?" geri bildirim satırı. Saf fonksiyon: build sırasında HTML'e gömülür (Nasıl Yapılır? bölümleri ve
// dilekçe sayfası). Davranış: src/lib/geri-bildirim.js.
//
// Satır yalnızca istatistik ayarı geçerliyse (site kodu ve en az bir alan adı) üretilir; ayar kapalıyken hiç HTML yoktur.
// Üretilse bile varsayılan olarak gizlidir; yalnızca bu ziyarette sayım gerçekten açıksa görünür (<html class="sayim-acik">,
// bkz. src/render/kabuk.js → sayimKarari). Oy hiçbir yere gitmeyecekse soru da sorulmaz.
import { istatistik } from '../data/site.js';
import { ayarGecerli } from '../lib/istatistik.js';
import { kacis } from '../lib/metin.js';

const DUGME =
  'inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-md border border-lacivert-200 bg-white text-lacivert hover:bg-lacivert-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lacivert';

/**
 * @param soru     görünen soru ("Bu anlatım anlaşılır mıydı?")
 * @param islem    işlem kimliği (olaya kimlik olarak girer); dilekçede sayfa açılınca yazılır, burada boş olabilir
 * @param olaylar  [evet olayı, hayır olayı] (src/lib/istatistik.js → OLAYLAR)
 * @param sayfa, bolum  "Hayır" denince gösterilen "İçerikte hata bildir" bağlantısının bilgisi
 */
export function geriBildirimSatiri({ soru, islem = '', olaylar: [evet, hayir], sayfa, bolum = '', sinif = '', ayar = istatistik }) {
  if (!ayarGecerli(ayar)) return '';
  return `
      <div class="geri-bildirim flex-wrap items-center gap-x-3 gap-y-2 bg-white border border-gray-200 rounded-md px-3 py-2 text-sm ${sinif}" data-geri-bildirim="${kacis(islem)}" data-evet="${evet}" data-hayir="${hayir}" data-sayfa="${kacis(sayfa)}" data-bolum="${kacis(bolum)}">
        <div data-soru class="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p class="font-medium text-gray-800">${kacis(soru)}</p>
          <div class="flex gap-2">
            <button type="button" data-oy="evet" class="${DUGME}"><i class="fas fa-thumbs-up" aria-hidden="true"></i>Evet</button>
            <button type="button" data-oy="hayir" class="${DUGME}"><i class="fas fa-thumbs-down" aria-hidden="true"></i>Hayır</button>
          </div>
        </div>
        <p data-tesekkur class="text-gray-800" role="status" aria-live="polite"></p>
        <button type="button" data-kapat class="ml-auto inline-flex items-center justify-center w-11 h-11 rounded-md text-gray-500 hover:text-gray-800 hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lacivert" aria-label="Kapat"><i class="fas fa-xmark" aria-hidden="true"></i></button>
      </div>`;
}

/** <!--@dilekceGeriBildirim--> işareti: dilekçe sayfasındaki satır; yeri baştan ayrılır, PDF indirilince içi görünür */
export function dilekceGeriBildirim(ayar = istatistik) {
  const satir = geriBildirimSatiri({ soru: 'Dilekçeyi hazırlamak kolay ve anlaşılır mıydı?', olaylar: ['dilekce-kolay-evet', 'dilekce-kolay-hayir'], sayfa: 'Dilekçe', ayar });
  return satir ? `<div id="dilekce-geri-bildirim" class="dk-geri-bildirim-yer no-print -mt-4 mb-8">${satir}</div>` : '';
}
