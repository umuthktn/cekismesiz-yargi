// Yayın durumuna (src/data/site.js → SITE.yayinDurumu) bağlı parçalar. Saf fonksiyonlar: build sırasında HTML'e gömülür.
//  - 'beta': arama motorlarına kapalı (noindex, nofollow), menüde "Beta" rozeti, yasal şeritte ve Hakkımızda'da beta cümlesi
//  - 'acik': hepsi kalkar
// 404 sayfası yayın durumundan bağımsız olarak her zaman noindex'tir.
import { SITE, YAYIN_DURUMLARI } from '../data/site.js';

export const BETA_CUMLESI = 'Site deneme (beta) aşamasındadır. İçerik resmî kaynaklarla doğrulandı; bir hukukçu tarafından henüz gözden geçirilmedi.';

/** Yayın durumu 'beta' mı? Tanımsız bir değer yanlışlıkla siteyi açmasın diye hata verir. */
export function betaMi(site = SITE) {
  if (!YAYIN_DURUMLARI.includes(site.yayinDurumu)) throw new Error(`Geçersiz yayın durumu: ${site.yayinDurumu} (beklenen: ${YAYIN_DURUMLARI.join(', ')})`);
  return site.yayinDurumu === 'beta';
}

/** Arama motoru etiketi: beta iken her sayfada, açıkken yalnızca 404'te */
export function robotsMeta(sayfa, site = SITE) {
  return betaMi(site) || sayfa === '404' ? '<meta name="robots" content="noindex, nofollow">' : '';
}

/** Menüde logonun yanındaki rozet */
export function betaRozeti(site = SITE) {
  return betaMi(site) ? '<span class="beta-rozet">Beta</span>' : '';
}

/** Beta cümlesi. yer: 'serit' (işlem penceresindeki yasal şerit, satır içi) veya 'hakkimizda' (Biz Kimiz? bölümü, paragraf) */
export function betaNotu(yer, site = SITE) {
  if (!betaMi(site)) return '';
  if (yer === 'serit') return ` <span data-beta-notu>${BETA_CUMLESI}</span>`;
  if (yer === 'hakkimizda') return `<p data-beta-notu class="beta-notu">${BETA_CUMLESI}</p>`;
  throw new Error(`Bilinmeyen beta notu yeri: ${yer}`);
}
