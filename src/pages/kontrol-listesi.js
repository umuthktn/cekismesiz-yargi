import { sayfaHazirla } from '../components/layout.js';
import { belgeGruplari } from '../lib/bloklar.js';
import { islemBul } from '../lib/veri.js';

sayfaHazirla();

const $ = (id) => document.getElementById(id);
const islem = islemBul(new URLSearchParams(location.search).get('tur'));

// İşaret durumu tarayıcıda saklanır (yalnızca hangi kutuların işaretli olduğu; kişisel veri yok).
// Gizli sekme gibi depolamanın kapalı olduğu durumlarda sessizce bellekte çalışır.
const anahtar = islem ? `kontrol-listesi:${islem.id}` : '';
function oku() {
  try {
    return JSON.parse(localStorage.getItem(anahtar)) ?? [];
  } catch {
    return [];
  }
}
function yaz(liste) {
  try {
    localStorage.setItem(anahtar, JSON.stringify(liste));
  } catch {
    /* depolama yoksa önemli değil */
  }
}

if (!islem) {
  $('liste-baslik').textContent = 'Kontrol listesi bulunamadı';
  $('liste').innerHTML = '<p>Lütfen <a class="text-lacivert-600 underline" href="islemler.html">işlemler sayfasından</a> bir işlem seçin.</p>';
  document.querySelectorAll('#temizle, #yazdir').forEach((b) => b.remove());
} else {
  document.title = `${islem.kisaBaslik} – Belge Kontrol Listesi | Çekişmesiz Yargı Rehberi`;
  $('liste-baslik').textContent = `${islem.kisaBaslik}: Belge Kontrol Listesi`;
  $('liste-alt').textContent = 'Hazırladığınız belgeleri işaretleyin. Listeyi yazdırıp başvururken yanınıza alabilirsiniz.';

  let sira = 0;
  $('liste').innerHTML = belgeGruplari(islem.belgeler)
    .map(
      (g) => `
      <fieldset class="mb-6">
        ${g.grup ? `<legend class="font-semibold text-lacivert mb-2">${g.grup}</legend>` : '<legend class="sr-only">Belgeler</legend>'}
        <ul class="space-y-2">
          ${g.belgeler
            .map((b) => {
              const id = `belge-${sira++}`;
              return `<li class="flex items-start gap-3 p-3 rounded border border-gray-200 hover:bg-lacivert-50">
                <input type="checkbox" id="${id}" class="mt-1 h-5 w-5 accent-lacivert shrink-0">
                <label for="${id}" class="cursor-pointer">${b.metin}</label>
              </li>`;
            })
            .join('')}
        </ul>
      </fieldset>`,
    )
    .join('');

  const kutular = [...document.querySelectorAll('#liste input[type=checkbox]')];
  const kayitli = new Set(oku());
  kutular.forEach((k) => (k.checked = kayitli.has(k.id)));

  function guncelle() {
    const isaretli = kutular.filter((k) => k.checked);
    $('ilerleme-metin').textContent = `${isaretli.length} / ${kutular.length}`;
    $('ilerleme-cubuk').style.width = `${(isaretli.length / kutular.length) * 100}%`;
    kutular.forEach((k) => k.closest('li').classList.toggle('line-through', k.checked));
    yaz(isaretli.map((k) => k.id));
  }
  $('liste').addEventListener('change', guncelle);
  $('temizle').addEventListener('click', () => {
    kutular.forEach((k) => (k.checked = false));
    guncelle();
  });
  $('yazdir').addEventListener('click', () => window.print());
  guncelle();

  $('liste-baglantilar').innerHTML = `
    <a href="dilekce.html?tur=${islem.id}" class="bg-lacivert text-white px-4 py-2 rounded hover:bg-lacivert-800"><i class="fas fa-file-pdf mr-2" aria-hidden="true"></i>Dilekçeyi hazırla</a>
    <a href="islemler.html?islem=${islem.id}" class="border border-lacivert text-lacivert px-4 py-2 rounded hover:bg-lacivert-50">Başvuru yerini gör</a>
    <a href="prosedurler.html#${islem.bolumId}" class="border border-lacivert text-lacivert px-4 py-2 rounded hover:bg-lacivert-50">Prosedürü oku</a>`;
}
