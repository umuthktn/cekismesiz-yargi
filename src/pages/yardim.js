import { sayfaHazirla } from '../components/layout.js';
// Yalnızca sihirbaz ağacı ve işlemlerin kısa bilgileri (build sırasında islemler.json'dan üretilir; vite.config.js)
import veri from 'virtual:sihirbaz-verisi';
import { soruHtml } from '../render/sihirbaz.js';
import { olay } from '../lib/istatistik.js';

sayfaHazirla();

const { sorular, bilgiler, baslangic } = veri.sihirbaz;
const islemBul = (id) => veri.islemler.find((i) => i.id === id);
const kap = document.getElementById('sihirbaz');

// Sihirbazın adımları tarayıcı geçmişine işlenir: hem sayfadaki "Geri" düğmesi hem de tarayıcının
// geri tuşu bir önceki soruya döner. ekranlar[i], geçmişteki i. adımda gösterilen ekrandır.
let ekranlar = [{ tip: 'soru', id: baslangic }];
let adim = 0;

function goster(e) {
  if (e.tip === 'soru') soruGoster(e.id);
  else if (e.tip === 'islem') islemSonucu(islemBul(e.id), e.not);
  else bilgiSonucu(bilgiler[e.id]);
}
function ilerle(e) {
  ekranlar = [...ekranlar.slice(0, adim + 1), e]; // geri gelip başka seçenek seçildiyse eski dal silinir
  adim += 1;
  history.pushState({ sihirbazAdim: adim }, '');
  goster(e);
  // İstatistik (kapalıysa hiçbir şey yapmaz): yalnızca sihirbazın hangi sonuçla bittiği, kimliğiyle
  if (e.tip === 'islem') olay('sihirbaz-sonuc', e.id);
  else if (e.tip === 'bilgi') olay('sihirbaz-bilgi', e.id);
}
const geri = () => history.back();
// "Baştan başla": geçmişte ilk soruya kadar geri gidilir (tarayıcının geri tuşuyla tutarlı kalır)
const bastan = () => (adim > 0 ? history.go(-adim) : goster(ekranlar[0]));

window.addEventListener('popstate', (olay) => {
  const hedef = olay.state?.sihirbazAdim;
  if (typeof hedef !== 'number' || !ekranlar[hedef]) return;
  adim = hedef;
  goster(ekranlar[adim]);
});

// İlk soru build sırasında HTML'e gömülü gelir (bkz. src/render/sihirbaz.js); sayfa açılışında yeniden çizilmez,
// yalnızca düğmelerine davranış bağlanır. Sonraki sorular aynı fonksiyonla çizilir.
function soruGoster(id, { cizili = false } = {}) {
  const s = sorular[id];
  const numara = ekranlar.slice(0, adim + 1).filter((e) => e.tip === 'soru').length;
  if (!cizili) kap.innerHTML = soruHtml(s, { numara, geri: adim > 0 });
  kap.onclick = (e) => {
    if (e.target.closest('[data-geri]')) return geri();
    const b = e.target.closest('[data-secenek]');
    if (!b) return;
    const sec = s.secenekler[Number(b.dataset.secenek)];
    if (sec.sonraki) ilerle({ tip: 'soru', id: sec.sonraki });
    else if (sec.islem) ilerle({ tip: 'islem', id: sec.islem, not: sec.not });
    else if (sec.bilgi) ilerle({ tip: 'bilgi', id: sec.bilgi });
  };
  odakla();
}

const altButonlar = `
  <div class="mt-8 pt-6 border-t border-gray-200 flex flex-wrap gap-4 text-sm">
    <button type="button" data-geri class="text-lacivert-600 hover:underline"><i class="fas fa-arrow-left mr-1" aria-hidden="true"></i>Geri</button>
    <button type="button" data-bastan class="text-lacivert-600 hover:underline"><i class="fas fa-rotate-left mr-1" aria-hidden="true"></i>Baştan başla</button>
  </div>`;

function islemSonucu(islem, not) {
  kap.innerHTML = `
    <p class="text-sm font-semibold text-bakir-700 uppercase tracking-wide mb-2">Bu işlem için gelmişsiniz</p>
    <h2 id="sihirbaz-baslik" tabindex="-1" class="text-3xl font-bold text-lacivert mb-3 flex items-center gap-3 focus:outline-none">
      <i class="fas ${islem.ikon} text-bakir" aria-hidden="true"></i>${islem.kisaBaslik}
    </h2>
    <p class="text-gray-700 mb-4">${islem.ozet}</p>
    ${not ? `<p class="bg-yellow-50 border-l-4 border-yellow-400 p-3 text-sm mb-4">${not}</p>` : ''}
    <div class="grid sm:grid-cols-3 gap-3">
      <a href="prosedurler.html#${islem.bolumId}" class="flex items-center gap-3 border-2 border-gray-200 rounded-lg p-4 hover:border-lacivert hover:bg-lacivert-50"><i class="fas fa-book-open text-lacivert" aria-hidden="true"></i>Nasıl yapılır? Adımları okuyun</a>
      <a href="islemler.html?islem=${islem.id}" class="flex items-center gap-3 border-2 border-gray-200 rounded-lg p-4 hover:border-lacivert hover:bg-lacivert-50"><i class="fas fa-location-dot text-lacivert" aria-hidden="true"></i>Nereye başvurulur?</a>
      <a href="dilekce.html?tur=${islem.id}" class="flex items-center gap-3 bg-lacivert text-white rounded-lg p-4 hover:bg-lacivert-800"><i class="fas fa-file-pdf" aria-hidden="true"></i>Dilekçeyi hazırla</a>
    </div>
    ${altButonlar}`;
  sonucOlaylari();
}

function bilgiSonucu(b) {
  const ilgili = b.islem ? islemBul(b.islem) : null;
  kap.innerHTML = `
    <p class="text-sm font-semibold text-bakir-700 uppercase tracking-wide mb-2">Bilgi</p>
    <h2 id="sihirbaz-baslik" tabindex="-1" class="text-2xl font-bold text-lacivert mb-3 focus:outline-none">${b.baslik}</h2>
    <p class="text-gray-700">${b.metin}</p>
    ${
      b.islemListesi
        ? `<ul class="mt-4 grid sm:grid-cols-2 gap-2">${veri.islemler
            .map((i) => `<li><a href="prosedurler.html#${i.bolumId}" class="flex items-center gap-2 border border-gray-200 rounded-md px-3 py-2 hover:border-lacivert hover:bg-lacivert-50"><i class="fas ${i.ikon} text-lacivert w-5 text-center" aria-hidden="true"></i>${i.kisaBaslik}</a></li>`)
            .join('')}</ul>`
        : ''
    }
    ${ilgili ? `<p class="mt-4"><a href="prosedurler.html#${ilgili.bolumId}" class="text-lacivert-600 underline">İlgili konu: ${ilgili.kisaBaslik}</a></p>` : ''}
    ${altButonlar}`;
  sonucOlaylari();
}

function sonucOlaylari() {
  kap.onclick = (e) => {
    if (e.target.closest('[data-geri]')) geri();
    if (e.target.closest('[data-bastan]')) bastan();
  };
  odakla();
}

// Ekran okuyucular için: her adımda odak yeni başlığa taşınır (ilk açılışta değil)
let ilk = true;
function odakla() {
  if (ilk) return void (ilk = false);
  document.getElementById('sihirbaz-baslik')?.focus();
}

// Sayfa yenilenince (geçmişte ileri bir adım kalmış olsa bile) sihirbaz ilk sorudan başlar
history.replaceState({ sihirbazAdim: 0 }, '');
soruGoster(baslangic, { cizili: Boolean(kap.querySelector('[data-secenek]')) });
