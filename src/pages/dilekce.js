import { sayfaHazirla } from '../components/layout.js';
import { basHarfBuyuk, kacis, sablonDoldur, tarihTr } from '../lib/metin.js';
import { islemBul } from '../lib/veri.js';

sayfaHazirla('islemler');

const $ = (id) => document.getElementById(id);
const tur = new URLSearchParams(location.search).get('tur');
const islem = islemBul(tur);

if (!islem) {
  $('dilekce-baslik').textContent = 'Dilekçe bulunamadı';
  $('dilekce-form').outerHTML = '<p>Bu adreste bir dilekçe yok. Lütfen <a class="text-indigo-700 underline" href="islemler.html">işlemler sayfasından</a> bir işlem seçin.</p>';
  $('dilekce-onizleme').closest('section').remove();
  document.querySelectorAll('#yazdir, #pdf-indir').forEach((b) => b.remove());
} else {
  dilekceKur(islem);
}

function alanHtml(a) {
  const ortak = `id="${a.id}" name="${a.id}" class="form-alan"${a.ipucu ? ` placeholder="${kacis(a.ipucu)}"` : ''}`;
  let girdi;
  if (a.tip === 'textarea') girdi = `<textarea ${ortak} rows="3"></textarea>`;
  else if (a.tip === 'date') girdi = `<input type="date" ${ortak}>`;
  else if (a.tip === 'tc') girdi = `<input type="text" inputmode="numeric" maxlength="11" autocomplete="off" ${ortak}>`;
  else girdi = `<input type="text" ${ortak}>`;
  return `<div class="${a.genis ? 'md:col-span-2' : ''}"><label for="${a.id}" class="block text-sm font-medium text-gray-700">${a.etiket}</label>${girdi}</div>`;
}

function dilekceKur(islem) {
  const d = islem.dilekce;
  document.title = `${d.baslik} | Çekişmesiz Yargı Rehberi`;
  $('dilekce-baslik').textContent = d.baslik;
  if (d.not) {
    $('dilekce-not').textContent = d.not;
    $('dilekce-not').classList.remove('hidden');
  }
  $('dilekce-form').innerHTML = d.alanlar.map(alanHtml).join('');

  const tarihAlanlari = new Set(d.alanlar.filter((a) => a.tip === 'date').map((a) => a.id));
  const etiketler = Object.fromEntries(d.alanlar.map((a) => [a.id, a.etiket]));

  function degerler() {
    const v = {};
    for (const a of d.alanlar) {
      const ham = $(a.id).value.trim();
      v[a.id] = tarihAlanlari.has(a.id) ? tarihTr(ham) : ham;
    }
    return v;
  }

  // Boş alanlar önizlemede gri yer tutucu olarak görünür, PDF'te de ne eksik olduğu belli olur
  const bos = (k) => `<span class="text-gray-400">[${kacis(etiketler[k] ?? k)}]</span>`;

  function onizle() {
    const v = degerler();
    const doldur = (s) => sablonDoldur(s, v, bos);
    const kisi = (etiket, k) => `${etiket}: ${v[k] ? kacis(v[k]) : bos(k)}`;
    $('dilekce-onizleme').innerHTML = `
      <p class="text-center font-semibold">T.C.<br>${kacis(d.mahkeme)} SAYIN HÂKİMLİĞİNE</p>
      <div>
        <p class="font-semibold">${kacis(d.taraf)}</p>
        <p>${kisi('Ad Soyad', 'adSoyad')}<br>${kisi('T.C. Kimlik No', 'tcNo')}<br>${kisi('Adres', 'adres')}</p>
      </div>
      ${d.davali ? `<div><p class="font-semibold">DAVALI</p><p>${doldur(d.davali)}</p></div>` : ''}
      <div><p class="font-semibold">KONU</p><p>${kacis(d.konu)}</p></div>
      <div><p class="font-semibold">AÇIKLAMALAR</p><ol class="list-decimal pl-5 space-y-2">${d.aciklamalar.map((a) => `<li>${doldur(a)}</li>`).join('')}</ol></div>
      <div><p class="font-semibold">HUKUKİ NEDENLER</p><p>${kacis(d.hukukiNedenler)}</p></div>
      <div><p class="font-semibold">SONUÇ VE İSTEM</p><p>${doldur(d.sonuc)}</p></div>
      <p class="text-right pt-6">${new Date().toLocaleDateString('tr-TR')}<br>${kacis(basHarfBuyuk(d.taraf))}<br>${v.adSoyad ? kacis(v.adSoyad) : bos('adSoyad')}<br>İmza</p>`;
  }

  $('dilekce-form').addEventListener('input', onizle);
  onizle();

  $('yazdir').addEventListener('click', () => window.print());
  $('pdf-indir').addEventListener('click', async (e) => {
    const buton = e.currentTarget;
    buton.disabled = true;
    try {
      // PDF kütüphanesi büyük olduğu için yalnızca gerektiğinde yüklenir
      const { default: html2pdf } = await import('html2pdf.js');
      await html2pdf()
        .set({ margin: 15, filename: `${islem.id}-dilekce.pdf`, image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2 }, jsPDF: { unit: 'mm', format: 'a4' } })
        .from($('dilekce-onizleme'))
        .save();
    } finally {
      buton.disabled = false;
    }
  });
}
