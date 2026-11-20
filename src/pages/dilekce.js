import { sayfaHazirla } from '../components/layout.js';
import { basHarfBuyuk, kacis, sablonDoldur, tarihTr } from '../lib/metin.js';
import { alanDenetle } from '../lib/dogrulama.js';
import { islemBul } from '../lib/veri.js';

sayfaHazirla();

const $ = (id) => document.getElementById(id);
const tur = new URLSearchParams(location.search).get('tur');
const islem = islemBul(tur);

if (!islem) {
  $('dilekce-baslik').textContent = 'Dilekçe bulunamadı';
  $('dilekce-form').outerHTML = '<p>Bu adreste bir dilekçe yok. Lütfen <a class="text-lacivert-600 underline" href="islemler.html">işlemler sayfasından</a> bir işlem seçin.</p>';
  $('dilekce-onizleme').closest('section').remove();
  document.querySelectorAll('#yazdir, #pdf-indir').forEach((b) => b.remove());
} else {
  dilekceKur(islem);
}

function alanHtml(a) {
  const ortak = `id="${a.id}" name="${a.id}" class="form-alan" aria-describedby="${a.id}-hata"${a.istege ? '' : ' aria-required="true"'}${a.ipucu ? ` placeholder="${kacis(a.ipucu)}"` : ''}`;
  let girdi;
  if (a.tip === 'textarea') girdi = `<textarea ${ortak} rows="3"></textarea>`;
  else if (a.tip === 'date') girdi = `<input type="date" ${ortak}>`;
  else if (a.tip === 'secim')
    girdi = `<select ${ortak}><option value="">Seçiniz</option>${a.secenekler.map((s) => `<option>${kacis(s)}</option>`).join('')}</select>`;
  else if (a.tip === 'tc') girdi = `<input type="text" inputmode="numeric" maxlength="11" autocomplete="off" ${ortak}>`;
  else girdi = `<input type="text" ${ortak}>`;
  const istege = a.istege ? ' <span class="font-normal text-gray-500">(isteğe bağlı)</span>' : '';
  return `<div class="${a.genis ? 'md:col-span-2' : ''}">
    <label for="${a.id}" class="block text-sm font-medium text-gray-700">${a.etiket}${istege}</label>${girdi}
    <p id="${a.id}-hata" class="mt-1 text-sm text-red-700 hidden"></p>
  </div>`;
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

  // İsteğe bağlı bir alanı kullanan satır, o alan boşsa dilekçeden tamamen çıkarılır
  const istegeBagli = new Set(d.alanlar.filter((a) => a.istege).map((a) => a.id));
  const bosIstegeBagliVar = (satir, v) => [...satir.matchAll(/\{(\w+)\}/g)].some(([, k]) => istegeBagli.has(k) && !v[k]);

  // Boş alanlar önizlemede gri yer tutucu olarak görünür, PDF'te de ne eksik olduğu belli olur
  const bos = (k) => `<span class="text-gray-500">[${kacis(etiketler[k] ?? k)}]</span>`;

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
      <div><p class="font-semibold">AÇIKLAMALAR</p><ol class="list-decimal pl-5 space-y-2">${d.aciklamalar
        .filter((a) => !bosIstegeBagliVar(a, v))
        .map((a) => `<li>${doldur(a)}</li>`)
        .join('')}</ol></div>
      <div><p class="font-semibold">HUKUKİ NEDENLER</p><p>${kacis(d.hukukiNedenler)}</p></div>
      <div><p class="font-semibold">SONUÇ VE İSTEM</p><p>${doldur(d.sonuc)}</p></div>
      <p class="text-right pt-6">${new Date().toLocaleDateString('tr-TR')}<br>${kacis(basHarfBuyuk(d.taraf))}<br>${v.adSoyad ? kacis(v.adSoyad) : bos('adSoyad')}<br>İmza</p>`;
  }

  $('dilekce-form').addEventListener('input', onizle);
  $('dilekce-form').addEventListener('change', onizle);
  onizle();

  // ---------- Doğrulama ----------
  function alanGoster(a, mesaj) {
    const girdi = $(a.id);
    const hata = $(`${a.id}-hata`);
    girdi.setAttribute('aria-invalid', mesaj ? 'true' : 'false');
    girdi.classList.toggle('border-red-500', Boolean(mesaj));
    hata.textContent = mesaj ?? '';
    hata.classList.toggle('hidden', !mesaj);
  }

  // Kullanıcı alandan çıkınca o alanı denetle; düzeltmeye başlayınca hatayı kaldır
  $('dilekce-form').addEventListener('focusout', (e) => {
    const a = d.alanlar.find((x) => x.id === e.target.id);
    if (a && e.target.value.trim()) alanGoster(a, alanDenetle(a, e.target.value));
  });
  $('dilekce-form').addEventListener('input', (e) => {
    const a = d.alanlar.find((x) => x.id === e.target.id);
    if (a && e.target.getAttribute('aria-invalid') === 'true' && !alanDenetle(a, e.target.value)) alanGoster(a, null);
  });

  function sorunlar() {
    return d.alanlar
      .map((a) => ({ a, mesaj: alanDenetle(a, $(a.id).value) }))
      .filter((x) => x.mesaj);
  }

  /** Eksik/hatalı alan varsa özet gösterir; kullanıcı "yine de devam" derse işlemi yapar. */
  function kontrolluCalistir(islemAdi, calistir) {
    const liste = sorunlar();
    liste.forEach(({ a, mesaj }) => alanGoster(a, mesaj));
    const ozet = $('dilekce-ozet');
    if (!liste.length) {
      ozet.classList.add('hidden');
      return calistir();
    }
    ozet.innerHTML = `
      <p class="font-semibold mb-2"><i class="fas fa-exclamation-triangle mr-1" aria-hidden="true"></i>Dilekçede ${liste.length} eksik veya hatalı alan var:</p>
      <ul class="list-disc pl-5 space-y-1 mb-3">${liste.map(({ a, mesaj }) => `<li><a href="#${a.id}" class="underline">${kacis(mesaj)}</a></li>`).join('')}</ul>
      <p class="mb-3">Boş alanlar çıktıda köşeli parantez içinde görünür; isterseniz elle doldurabilirsiniz.</p>
      <div class="flex flex-wrap gap-2">
        <button type="button" data-ozet="duzelt" class="bg-lacivert text-white px-4 py-2 rounded hover:bg-lacivert-800">Eksikleri tamamla</button>
        <button type="button" data-ozet="devam" class="bg-white border border-gray-400 px-4 py-2 rounded hover:bg-gray-100">Yine de ${islemAdi}</button>
      </div>`;
    ozet.classList.remove('hidden');
    ozet.focus();
    ozet.onclick = (e) => {
      const secim = e.target.closest('[data-ozet]')?.dataset.ozet;
      if (secim === 'duzelt') $(liste[0].a.id).focus();
      if (secim === 'devam') {
        ozet.classList.add('hidden');
        calistir();
      }
    };
  }

  $('yazdir').addEventListener('click', () => kontrolluCalistir('yazdır', () => window.print()));
  $('pdf-indir').addEventListener('click', () => kontrolluCalistir('PDF indir', pdfIndir));

  async function pdfIndir() {
    const buton = $('pdf-indir');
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
  }
}
