// "Anlaşılır mıydı?" satırının davranışı (satırın HTML'i: src/render/geri-bildirim.js).
//  - Satır yalnızca istatistik sayımı bu ziyarette açıksa çalışır (sayimAcik); kapalıysa satır sayfadan kaldırılır.
//  - Gönderilen tek şey oy olayıdır: "anlasilir-evet:veraset" gibi (olay adı OLAYLAR listesinde, kimlik işlem kimliği).
//    Serbest metin, form değeri, il/ilçe gönderilmez. ✕ için olay yoktur.
//  - Aynı satırda, o sayfa görüntülemesinde yalnızca bir oy verilir. Hiçbir şey tarayıcıda saklanmaz (localStorage,
//    sessionStorage, çerez yok): sayfa yeniden açılınca soru yeniden sorulur.
import { hataBildirBaglantisi } from './hata-bildir.js';
import { olay, sayimAcik } from './istatistik.js';

/** Bir satırın oy durumu: ilk oy, gönderilecek olayın adını döner; sonraki oylar null (ikinci oy yok). */
export function oyDurumu(evetOlayi, hayirOlayi) {
  let verildi = false;
  return {
    oyVer(oy) {
      if (verildi || (oy !== 'evet' && oy !== 'hayir')) return null;
      verildi = true;
      return oy === 'evet' ? evetOlayi : hayirOlayi;
    },
    get verildi() {
      return verildi;
    },
  };
}

const HATA_SINIFI = 'text-lacivert-600 underline hover:text-bakir-700';

function satiriKur(satir) {
  const durum = oyDurumu(satir.dataset.evet, satir.dataset.hayir);
  satir.addEventListener('click', (e) => {
    if (e.target.closest('[data-kapat]')) {
      // Yalnızca bu satırı, bu sayfa görüntülemesi için kapatır; hiçbir şey gönderilmez
      (satir.closest('.dk-geri-bildirim-yer') ?? satir).hidden = true;
      return;
    }
    const dugme = e.target.closest('[data-oy]');
    if (!dugme) return;
    const olayAdi = durum.oyVer(dugme.dataset.oy);
    if (!olayAdi) return;
    olay(olayAdi, satir.dataset.geriBildirim);
    satir.querySelector('[data-soru]').remove();
    const tesekkur = satir.querySelector('[data-tesekkur]');
    if (dugme.dataset.oy === 'evet') tesekkur.textContent = 'Teşekkürler!';
    else {
      const baglanti = hataBildirBaglantisi({ sayfa: satir.dataset.sayfa, bolum: satir.dataset.bolum, sinif: HATA_SINIFI });
      tesekkur.innerHTML = `Teşekkürler. Neyin anlaşılmadığını yazarsanız düzeltiriz: ${baglanti}`;
    }
  });
}

/** Sayfadaki satırları kurar. Sayım kapalıysa satırları kaldırır ve false döner. */
export function geriBildirimKur(kok = document) {
  const satirlar = [...kok.querySelectorAll('[data-geri-bildirim]')];
  if (!sayimAcik()) {
    for (const s of satirlar) (s.closest('.dk-geri-bildirim-yer') ?? s).remove();
    return false;
  }
  satirlar.forEach(satiriKur);
  return true;
}

/**
 * Dilekçe sayfası: PDF başarıyla indirilince satırın içini gösterir. Sayfa açık kaldıkça bir kez sorulur.
 * Satırın yeri sayfa açılırken ayrılmıştır (main.css → .dk-geri-bildirim-yer); gösterilmesi içeriği kaydırmaz.
 */
export function dilekceGeriBildirimiGoster(islemId, bolum) {
  const yer = document.getElementById('dilekce-geri-bildirim');
  const satir = yer?.querySelector('[data-geri-bildirim]');
  if (!satir || yer.classList.contains('goster') || !sayimAcik()) return false;
  satir.dataset.geriBildirim = islemId;
  satir.dataset.bolum = bolum;
  yer.classList.add('goster');
  return true;
}
