import { sayfaHazirla } from '../components/layout.js';
import { basvuruBloklari, belgeListesi } from '../lib/bloklar.js';
import { basHarfBuyuk } from '../lib/metin.js';
import { odakHapsi } from '../lib/odak.js';
import { islemBul, veri } from '../lib/veri.js';
import iller from '../data/il-ilce.json';
import adliyeVerisi from '../data/adliyeler.json';
import { adliyeBul } from '../lib/adliye.js';
import { tapuBul } from '../lib/tapu.js';
import { dilekceBaglantisi } from '../lib/dilekce-baglantisi.js';
import { olay } from '../lib/istatistik.js';
import { paylasKur } from '../lib/paylas.js';

sayfaHazirla();
paylasKur();

const $ = (id) => document.getElementById(id);
let seciliIslem = null;

// Kartlar build sırasında HTML'e gömülür (bkz. src/render/icerik.js)

// Modal yardımcıları: görünürlük + klavye odağı yönetimi
const haps = { 'islem-modal': odakHapsi($('islem-modal')) };
const acik = (id) => !$(id).classList.contains('hidden');
let tetikleyici = null; // pencereyi açan buton; kapanınca odak ona döner
function modalAc(id, ilkOdak) {
  $(id).classList.remove('hidden');
  $(id).classList.add('flex');
  document.body.style.overflow = 'hidden';
  haps[id].ac(ilkOdak);
}
function modalKapat(id, secenek) {
  if (!acik(id)) return;
  $(id).classList.add('hidden');
  $(id).classList.remove('flex');
  document.body.style.overflow = '';
  haps[id].kapat();
  if (secenek?.odagiGeriVer !== false) tetikleyici?.focus();
}

// 1) İşlem seçimi. Yasal uyarı, onay penceresi yerine işlem penceresinin başında kalıcı bir şerit olarak durur.
function islemAc(islemId) {
  seciliIslem = islemBul(islemId);
  if (!seciliIslem) return;
  tetikleyici = document.activeElement;
  islemPenceresiAc();
}
$('islem-kartlari').addEventListener('click', (e) => {
  const buton = e.target.closest('[data-islem]');
  if (buton) islemAc(buton.dataset.islem);
});

// 2) İşlem penceresi: il/ilçe seçimi ve başvuru bilgisi
const ilSec = $('il');
const ilceSec = $('ilce');
ilSec.insertAdjacentHTML('beforeend', iller.map((il) => `<option value="${il.plaka}">${il.ad}</option>`).join(''));

// Tapu müdürlüğü verisi (~120 KB) yalnızca tapu işlemi açılınca yüklenir
let tapuYukleniyor = null;
const tapuGerekli = (islem) => islem.basvuru.some((b) => b.tip === 'tapu');
const tapuVerisiAl = () => (tapuYukleniyor ??= import('../data/tapu-mudurlukleri.json').then((m) => m.default));

function islemPenceresiAc() {
  if (tapuGerekli(seciliIslem)) tapuVerisiAl(); // il/ilçe seçilirken arka planda insin
  $('islem-baslik').textContent = seciliIslem.kisaBaslik;
  // Paylaş: rehberdeki bölüm (seçilen il/ilçe hiçbir zaman paylaşılmaz)
  const paylas = $('islem-paylas');
  Object.assign(paylas.dataset, { paylas: seciliIslem.id, bolum: seciliIslem.bolumId, baslik: seciliIslem.baslik, soru: seciliIslem.paylasimSorusu });
  paylas.setAttribute('aria-label', `Paylaş: ${seciliIslem.kisaBaslik}`);
  paylas.parentElement.querySelector('[data-paylas-durum]').textContent = '';
  paylas.parentElement.querySelector('[data-paylas-adres]')?.remove();
  $('yer-secimi').textContent = seciliIslem.yerSecimi;
  const hataLinki = $('islem-hata').querySelector('[data-hata-bildir]');
  hataLinki.dataset.bolum = seciliIslem.kisaBaslik;
  hataLinki.dataset.adres = `${location.origin}${location.pathname}?islem=${seciliIslem.id}`;
  $('dilekce-link').href = dilekceBaglantisi(seciliIslem);
  // Durumunuza göre yapılacak seçimler dilekçe formundadır; kullanıcı bunu burada görsün
  const secim = seciliIslem.dilekce.formdaSecilecekler;
  $('dilekce-secimler').textContent = secim ? `Durumunuza uygun metin için formda ${secim} seçeceksiniz.` : '';
  $('prosedur-link').href = `prosedurler.html#${seciliIslem.bolumId}`;
  $('dikkat-link').href = `prosedurler.html#${seciliIslem.bolumId}-dikkat`;
  ilSec.value = '';
  ilceSec.innerHTML = '<option value="">Önce il seçiniz</option>';
  ilceSec.disabled = true;
  $('basvuru-bilgisi').classList.add('hidden');
  modalAc('islem-modal', ilSec);
  olay('islem-ac', seciliIslem.id);
}
$('islem-kapat').addEventListener('click', () => modalKapat('islem-modal'));
// Karartılmış arka plana tıklanınca pencereyi kapat
for (const id of ['islem-modal']) {
  $(id).addEventListener('click', (e) => {
    if (e.target === e.currentTarget) modalKapat(id);
  });
}

ilSec.addEventListener('change', () => {
  const il = iller.find((x) => x.plaka === ilSec.value);
  $('basvuru-bilgisi').classList.add('hidden');
  if (!il) {
    ilceSec.innerHTML = '<option value="">Önce il seçiniz</option>';
    ilceSec.disabled = true;
    return;
  }
  ilceSec.innerHTML = '<option value="">İlçe seçiniz</option>' + il.ilceler.map((ad) => `<option>${ad}</option>`).join('');
  ilceSec.disabled = false;
});

ilceSec.addEventListener('change', async () => {
  const il = iller.find((x) => x.plaka === ilSec.value);
  if (!il || !ilceSec.value) {
    $('dilekce-link').href = dilekceBaglantisi(seciliIslem);
    return $('basvuru-bilgisi').classList.add('hidden');
  }
  const ilce = ilceSec.value;
  const islem = seciliIslem;
  const tapuVerisi = tapuGerekli(islem) ? await tapuVerisiAl() : null;
  // Veri beklenirken seçim değiştiyse eski sonucu yazma
  if (ilce !== ilceSec.value || islem !== seciliIslem) return;
  const yer = `${basHarfBuyuk(ilceSec.value)} / ${il.ad}`;
  const adliye = adliyeBul(adliyeVerisi, il.plaka, ilceSec.value, il.ad);
  const tapu = tapuVerisi && tapuBul(tapuVerisi, il.plaka, ilceSec.value, il.ad);
  // Dilekçedeki "Başvurulacak Adliye" ve (tapu işleminde) "Davalı Tapu Müdürlüğü" alanları seçilen ilçeye göre dolu gelsin
  $('dilekce-link').href = dilekceBaglantisi(seciliIslem, { adliye: adliye?.ad, tapu: tapu?.ad });
  $('basvuru-detay').innerHTML =
    basvuruBloklari(seciliIslem.basvuru, yer, adliye, adliyeVerisi.kaynak, tapu && { bilgi: tapu, kaynak: tapuVerisi.kaynak }, { uyap: veri.uyap, mevzuat: veri.mevzuat }) +
    `<h4 class="font-semibold mt-4 mb-1">Hazırlamanız gerekenler</h4>${belgeListesi(seciliIslem.belgeler, { harcHesaplama: veri.harcHesaplama })}`;
  $('basvuru-bilgisi').classList.remove('hidden');
});

// Escape ile açık pencereyi kapat
document.addEventListener('keydown', (e) => {
  // Üstte açık bir <dialog> (ör. hata bildir) varsa Escape yalnızca onu kapatır
  if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
  modalKapat('islem-modal');
});

// Prosedürler sayfasından ?islem=veraset ile gelindiyse doğrudan o işlemi başlat
const istenen = new URLSearchParams(location.search).get('islem');
if (istenen) islemAc(istenen);
