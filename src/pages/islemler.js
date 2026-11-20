import { sayfaHazirla } from '../components/layout.js';
import { basvuruBloklari } from '../lib/bloklar.js';
import { basHarfBuyuk } from '../lib/metin.js';
import { islemBul, veri } from '../lib/veri.js';
import iller from '../data/il-ilce.json';

sayfaHazirla('islemler');

const $ = (id) => document.getElementById(id);
let seciliIslem = null;

// Kartlar
$('islem-kartlari').innerHTML = veri.islemler
  .map(
    (i) => `
    <article class="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-shadow duration-300 flex flex-col">
      <div class="h-48 bg-indigo-600 flex items-center justify-center p-6"><i class="fas ${i.ikon} text-white text-5xl" aria-hidden="true"></i></div>
      <div class="p-6 flex flex-col flex-1">
        <h3 class="text-xl font-semibold text-indigo-800 mb-3">${i.kisaBaslik}</h3>
        <p class="text-gray-600 mb-4 flex-1">${i.ozet}</p>
        <button type="button" data-islem="${i.id}" class="block w-full bg-indigo-700 hover:bg-indigo-800 text-white text-center py-2 rounded-md transition duration-300">İşleme Başla</button>
      </div>
    </article>`,
  )
  .join('');

// Modal yardımcıları
function modalAc(id) {
  $(id).classList.remove('hidden');
  $(id).classList.add('flex');
}
function modalKapat(id) {
  $(id).classList.add('hidden');
  $(id).classList.remove('flex');
}

// 1) Yasal uyarı
function uyariGoster(islemId) {
  seciliIslem = islemBul(islemId);
  if (!seciliIslem) return;
  $('uyari-onay').checked = false;
  $('uyari-devam').disabled = true;
  modalAc('uyari-modal');
  $('uyari-onay').focus();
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
  modalKapat('uyari-modal');
  $('islem-baslik').textContent = seciliIslem.kisaBaslik;
  $('dilekce-link').href = `dilekce.html?tur=${seciliIslem.id}`;
  $('prosedur-link').href = `prosedurler.html#${seciliIslem.bolumId}`;
  ilSec.value = '';
  ilceSec.innerHTML = '<option value="">Önce il seçiniz</option>';
  ilceSec.disabled = true;
  $('basvuru-bilgisi').classList.add('hidden');
  modalAc('islem-modal');
  ilSec.focus();
}
$('uyari-devam').addEventListener('click', islemPenceresiAc);
$('islem-kapat').addEventListener('click', () => modalKapat('islem-modal'));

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
  if (!il || !ilceSec.value) return $('basvuru-bilgisi').classList.add('hidden');
  const yer = `${basHarfBuyuk(ilceSec.value)} / ${il.ad}`;
  $('basvuru-detay').innerHTML = basvuruBloklari(seciliIslem.basvuru, yer);
  $('basvuru-bilgisi').classList.remove('hidden');
});

// Escape ile açık pencereyi kapat
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  modalKapat('uyari-modal');
  modalKapat('islem-modal');
});

// Prosedürler sayfasından ?islem=veraset ile gelindiyse doğrudan o işlemi başlat
const istenen = new URLSearchParams(location.search).get('islem');
if (istenen) uyariGoster(istenen);
