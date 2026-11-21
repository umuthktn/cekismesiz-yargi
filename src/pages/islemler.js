import { sayfaHazirla } from '../components/layout.js';
import { basvuruBloklari, belgeListesi } from '../lib/bloklar.js';
import { basHarfBuyuk } from '../lib/metin.js';
import { odakHapsi } from '../lib/odak.js';
import { islemBul } from '../lib/veri.js';
import iller from '../data/il-ilce.json';
import adliyeVerisi from '../data/adliyeler.json';
import { adliyeBul } from '../lib/adliye.js';

sayfaHazirla();

const $ = (id) => document.getElementById(id);
let seciliIslem = null;

// Kartlar build sırasında HTML'e gömülür (bkz. src/render/icerik.js)

// Modal yardımcıları: görünürlük + klavye odağı yönetimi
const haps = { 'uyari-modal': odakHapsi($('uyari-modal')), 'islem-modal': odakHapsi($('islem-modal')) };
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

// 1) Yasal uyarı
function uyariGoster(islemId) {
  seciliIslem = islemBul(islemId);
  if (!seciliIslem) return;
  tetikleyici = document.activeElement;
  $('uyari-onay').checked = false;
  $('uyari-devam').disabled = true;
  modalAc('uyari-modal', $('uyari-onay'));
}
$('islem-kartlari').addEventListener('click', (e) => {
  const buton = e.target.closest('[data-islem]');
  if (buton) uyariGoster(buton.dataset.islem);
});
$('uyari-onay').addEventListener('change', (e) => ($('uyari-devam').disabled = !e.target.checked));
$('uyari-iptal').addEventListener('click', () => modalKapat('uyari-modal'));

// 2) İşlem penceresi: il/ilçe seçimi ve başvuru bilgisi
const ilSec = $('il');
const ilceSec = $('ilce');
ilSec.insertAdjacentHTML('beforeend', iller.map((il) => `<option value="${il.plaka}">${il.ad}</option>`).join(''));

function islemPenceresiAc() {
  // Uyarıdan işlem penceresine geçerken odak, en baştaki "İşleme Başla" butonuna dönmek üzere saklanır
  modalKapat('uyari-modal', { odagiGeriVer: false });
  $('islem-baslik').textContent = seciliIslem.kisaBaslik;
  $('yer-secimi').textContent = seciliIslem.yerSecimi;
  const hataLinki = $('islem-hata').querySelector('[data-hata-bildir]');
  hataLinki.dataset.bolum = seciliIslem.kisaBaslik;
  hataLinki.dataset.adres = `${location.origin}${location.pathname}?islem=${seciliIslem.id}`;
  $('dilekce-link').href = `dilekce.html?tur=${seciliIslem.id}`;
  // Durumunuza göre yapılacak seçimler dilekçe formundadır; kullanıcı bunu burada görsün
  const secim = seciliIslem.dilekce.formdaSecilecekler;
  $('dilekce-secimler').textContent = secim ? `Durumunuza uygun metin için formda ${secim} seçeceksiniz.` : '';
  $('prosedur-link').href = `prosedurler.html#${seciliIslem.bolumId}`;
  ilSec.value = '';
  ilceSec.innerHTML = '<option value="">Önce il seçiniz</option>';
  ilceSec.disabled = true;
  $('basvuru-bilgisi').classList.add('hidden');
  modalAc('islem-modal', ilSec);
}
$('uyari-devam').addEventListener('click', islemPenceresiAc);
$('islem-kapat').addEventListener('click', () => modalKapat('islem-modal'));
// Karartılmış arka plana tıklanınca pencereyi kapat
for (const id of ['uyari-modal', 'islem-modal']) {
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

ilceSec.addEventListener('change', () => {
  const il = iller.find((x) => x.plaka === ilSec.value);
  if (!il || !ilceSec.value) {
    $('dilekce-link').href = `dilekce.html?tur=${seciliIslem.id}`;
    return $('basvuru-bilgisi').classList.add('hidden');
  }
  const yer = `${basHarfBuyuk(ilceSec.value)} / ${il.ad}`;
  const adliye = adliyeBul(adliyeVerisi, il.plaka, ilceSec.value, il.ad);
  // Dilekçedeki "Başvurulacak Adliye" alanı seçilen ilçeye göre dolu gelsin
  $('dilekce-link').href = `dilekce.html?tur=${seciliIslem.id}${adliye ? `&adliye=${encodeURIComponent(adliye.ad)}` : ''}`;
  $('basvuru-detay').innerHTML =
    basvuruBloklari(seciliIslem.basvuru, yer, adliye, adliyeVerisi.kaynak) +
    `<h4 class="font-semibold mt-4 mb-1">Hazırlamanız gerekenler</h4>${belgeListesi(seciliIslem.belgeler)}`;
  $('basvuru-bilgisi').classList.remove('hidden');
});

// Escape ile açık pencereyi kapat
document.addEventListener('keydown', (e) => {
  // Üstte açık bir <dialog> (ör. hata bildir) varsa Escape yalnızca onu kapatır
  if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
  modalKapat('uyari-modal');
  modalKapat('islem-modal');
});

// Prosedürler sayfasından ?islem=veraset ile gelindiyse doğrudan o işlemi başlat
const istenen = new URLSearchParams(location.search).get('islem');
if (istenen) uyariGoster(istenen);
