// "Paylaş" düğmesi (Nasıl Yapılır? bölüm başlıkları ve işlem penceresi).
//  - Paylaşılan adres yalnızca işlemin rehberidir: site kökü + /prosedurler.html#<bölüm>. Sayfanın sorgu parametreleri
//    (il, ilçe, adliye, tapu, form değerleri) hiçbir zaman girmez; işlem penceresinde seçilen il/ilçe de paylaşılmaz.
//  - Önce cihazın paylaşım menüsü (navigator.share). Yoksa adres panoya kopyalanır ("Bağlantı kopyalandı"); pano da
//    çalışmazsa adres seçilebilir bir alanda gösterilir. Kullanıcı paylaşım menüsünü kapatırsa hiçbir mesaj gösterilmez.
//  - İstatistik açıksa düğmeye basılınca "paylas:<işlem>" sayılır (paylaşımın tamamlanıp tamamlanmadığı bilinemez).
import { olay } from './istatistik.js';
import { kacis } from './metin.js';

const BOLUM = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Paylaşılacak adres: verilen sayfa adresinin yalnızca kökü + rehberdeki bölüm */
export function paylasimAdresi(sayfaAdresi, bolumId) {
  if (typeof bolumId !== 'string' || !BOLUM.test(bolumId) || bolumId.length > 60) throw new Error(`Geçersiz bölüm kimliği: ${bolumId}`);
  return `${new URL(sayfaAdresi).origin}/prosedurler.html#${bolumId}`;
}

/** "Veraset İlamı (Mirasçılık Belgesi) nasıl alınır? Çekişmesiz Yargı Rehberi" */
export const paylasimMetni = (soru) => `${soru} Çekişmesiz Yargı Rehberi`;

/**
 * Paylaşır. Dönen: 'paylasildi' | 'iptal' (kullanıcı menüyü kapattı) | 'kopyalandi' | 'goster' (pano da çalışmadı).
 * ortam: testler için (varsayılan: tarayıcının navigator'ı)
 */
export async function paylas({ title, text, url }, ortam = { navigator: globalThis.navigator }) {
  const n = ortam.navigator;
  if (typeof n?.share === 'function') {
    try {
      await n.share({ title, text, url });
      return 'paylasildi';
    } catch (hata) {
      if (hata?.name === 'AbortError') return 'iptal';
      // Paylaşım başka bir sebeple olmadıysa (ör. izin yok) panoya kopyalamaya geçilir
    }
  }
  try {
    await n.clipboard.writeText(url);
    return 'kopyalandi';
  } catch {
    return 'goster';
  }
}

/** Sayfadaki [data-paylas] düğmelerini çalıştırır. Düğmenin yanındaki [data-paylas-durum] alanına sonuç yazılır. */
export function paylasKur() {
  document.addEventListener('click', async (e) => {
    const dugme = e.target.closest('[data-paylas]');
    if (!dugme) return;
    const { paylas: islemId, bolum, baslik, soru } = dugme.dataset;
    olay('paylas', islemId);
    const url = paylasimAdresi(location.href, bolum);
    const durum = dugme.parentElement.querySelector('[data-paylas-durum]');
    durum.textContent = '';
    dugme.parentElement.querySelector('[data-paylas-adres]')?.remove();
    const sonuc = await paylas({ title: baslik, text: paylasimMetni(soru), url });
    if (sonuc === 'kopyalandi') durum.textContent = 'Bağlantı kopyalandı';
    else if (sonuc === 'goster') {
      durum.textContent = 'Bağlantıyı seçip kopyalayın:';
      durum.insertAdjacentHTML(
        'afterend',
        `<input data-paylas-adres type="text" readonly value="${kacis(url)}" aria-label="Paylaşılacak bağlantı" class="mt-1 w-72 max-w-full border border-gray-300 rounded px-2 py-1 text-sm text-gray-800">`,
      );
      const alan = dugme.parentElement.querySelector('[data-paylas-adres]');
      alan.focus();
      alan.select();
    }
  });
}
