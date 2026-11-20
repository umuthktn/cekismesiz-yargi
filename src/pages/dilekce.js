import { sayfaHazirla } from '../components/layout.js';
import { degerleriBicimle, dilekceModeli } from '../lib/dilekce-model.js';
import { alanDenetle, celiskiDenetle } from '../lib/dogrulama.js';
import { kacis } from '../lib/metin.js';
import { islemBul } from '../lib/veri.js';
import fontNormalUrl from '../assets/fonts/LiberationSerif-Regular.ttf?url';
import fontKalinUrl from '../assets/fonts/LiberationSerif-Bold.ttf?url';

sayfaHazirla();

const $ = (id) => document.getElementById(id);
const islem = islemBul(new URLSearchParams(location.search).get('tur'));

if (!islem) {
  $('dilekce-baslik').textContent = 'Dilekçe bulunamadı';
  $('dilekce-form').outerHTML = '<p>Bu adreste bir dilekçe yok. Lütfen <a class="text-lacivert-600 underline" href="islemler.html">işlemler sayfasından</a> bir işlem seçin.</p>';
  $('dilekce-onizleme').closest('section').remove();
  document.querySelectorAll('#yazdir, #pdf-indir, #bos-form').forEach((b) => b.remove());
} else {
  dilekceKur(islem);
}

// ---------- Form alanları ----------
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

// ---------- Önizleme: PDF ile aynı modelden HTML ----------
function parcalarHtml(parcalar, degerler, etiketler) {
  return parcalar
    .map((p) => {
      if (p.metin !== undefined) return kacis(p.metin);
      const v = degerler[p.alan];
      return v ? kacis(v).replaceAll('\n', '<br>') : `<span class="bos-yer">[${kacis(etiketler[p.alan] ?? p.alan)}]</span>`;
    })
    .join('');
}

function onizlemeHtml(model, degerler, etiketler) {
  const p = (parcalar) => parcalarHtml(parcalar, degerler, etiketler);
  const etiketli = (etiket, icerik) => `<div class="dk-satir"><span class="dk-etiket">${etiket}</span><span class="dk-iki">:</span><div>${icerik}</div></div>`;
  let html = `<p class="dk-baslik">${p(model.baslik)}</p>`;
  for (const t of model.taraflar) html += etiketli(t.etiket, t.satirlar.map(p).join('<br>'));
  model.bolumler.forEach((b) => {
    if (!b.ogeler.length) return;
    if (!b.numarali && b.ogeler.length === 1 && b.etiket) html += etiketli(b.etiket, p(b.ogeler[0].parcalar));
    else {
      if (b.etiket) html += `<p class="dk-bolum">${b.etiket} :</p>`;
      const liste = b.ogeler.map((o) => `<li>${p(o.parcalar)}</li>`).join('');
      html += b.numarali && b.ogeler.length > 1 ? `<ol class="dk-liste">${liste}</ol>` : `<ul class="dk-liste dk-numarasiz">${liste}</ul>`;
    }
  });
  html += `<div class="dk-imzalar">${model.imzalar
    .map((i) => `<div class="dk-imza">${p(model.tarih)}<br><strong>${i.etiket}</strong><br>${p(i.ad)}<br>İmza</div>`)
    .join('')}</div>`;
  if (model.ekler.length) html += `<p class="dk-bolum">EKLER :</p><ol class="dk-liste">${model.ekler.map((o) => `<li>${p(o.parcalar)}</li>`).join('')}</ol>`;
  return html;
}

// ---------- PDF ----------
let fontlar = null;
async function fontlariYukle() {
  if (!fontlar) {
    const [n, k] = await Promise.all([fetch(fontNormalUrl), fetch(fontKalinUrl)].map((p) => p.then((r) => r.arrayBuffer())));
    fontlar = { fontNormal: n, fontKalin: k };
  }
  return fontlar;
}

async function pdfUret(d, bosForm, degerler) {
  // PDF motoru yalnızca gerektiğinde yüklenir (ilk açılışı yavaşlatmaz)
  const [{ dilekcePdf }, f] = await Promise.all([import('../lib/pdf.js'), fontlariYukle()]);
  const model = dilekceModeli(d, bosForm ? {} : degerler, { bosForm });
  const bayt = await dilekcePdf(model, { ...f, alanlar: d.alanlar, degerler, bosForm, baslik: d.baslik });
  return new Blob([bayt], { type: 'application/pdf' });
}

function indir(blob, dosyaAdi) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: dosyaAdi });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function mesgulIken(buton, is) {
  const eski = buton.innerHTML;
  buton.disabled = true;
  buton.innerHTML = '<i class="fas fa-spinner fa-spin mr-2" aria-hidden="true"></i>Hazırlanıyor…';
  try {
    await is();
  } catch (hata) {
    console.error(hata);
    alert('PDF oluşturulurken bir sorun oluştu. Lütfen sayfayı yenileyip tekrar deneyin.');
  } finally {
    buton.disabled = false;
    buton.innerHTML = eski;
  }
}

function dilekceKur(islem) {
  const d = islem.dilekce;
  document.title = `${d.baslik} | Çekişmesiz Yargı Rehberi`;
  $('dilekce-baslik').textContent = d.baslik;
  $('dilekce-hata').querySelector('[data-hata-bildir]').dataset.bolum = d.baslik;
  if (d.not) {
    $('dilekce-not').textContent = d.not;
    $('dilekce-not').classList.remove('hidden');
  }
  $('dilekce-form').innerHTML = d.alanlar.map(alanHtml).join('');
  const etiketler = Object.fromEntries(d.alanlar.map((a) => [a.id, a.etiket]));
  etiketler.adliye = 'ADLİYE';

  const hamDegerler = () => Object.fromEntries(d.alanlar.map((a) => [a.id, $(a.id).value]));
  const degerler = () => degerleriBicimle(d, hamDegerler());

  function onizle() {
    const v = degerler();
    $('dilekce-onizleme').innerHTML = onizlemeHtml(dilekceModeli(d, v), v, etiketler);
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
  $('dilekce-form').addEventListener('focusout', (e) => {
    const a = d.alanlar.find((x) => x.id === e.target.id);
    if (a && e.target.value.trim()) alanGoster(a, denetle(a));
  });
  $('dilekce-form').addEventListener('input', (e) => {
    const a = d.alanlar.find((x) => x.id === e.target.id);
    if (a && e.target.getAttribute('aria-invalid') === 'true' && !denetle(a)) alanGoster(a, null);
  });
  const denetle = (a) => alanDenetle(a, $(a.id).value) ?? celiskiDenetle(a, hamDegerler());
  const sorunlar = () => d.alanlar.map((a) => ({ a, mesaj: denetle(a) })).filter((x) => x.mesaj);
  // Çelişki, ilgili alanlardan biri değişince hemen gösterilir
  $('dilekce-form').addEventListener('change', () => {
    d.alanlar.filter((a) => a.celiski).forEach((a) => alanGoster(a, celiskiDenetle(a, hamDegerler())));
  });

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
      <p class="mb-3">Boş bıraktığınız yerler çıktıda noktalı çizgi olarak görünür; elle doldurabilirsiniz.</p>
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

  $('pdf-indir').addEventListener('click', (e) => {
    const buton = e.currentTarget;
    kontrolluCalistir('PDF indir', () => mesgulIken(buton, async () => indir(await pdfUret(d, false, degerler()), `${islem.id}-dilekce.pdf`)));
  });
  $('bos-form').addEventListener('click', (e) => {
    const buton = e.currentTarget;
    mesgulIken(buton, async () => indir(await pdfUret(d, true, {}), `${islem.id}-dilekce-bos-form.pdf`));
  });
  // Yazdır: PDF'in kendisi yeni sekmede açılır ve tarayıcının PDF görüntüleyicisinden yazdırılır;
  // böylece kâğıda birebir aynı belge çıkar. Sekme, açılır pencere engeline takılmamak için tıklama anında açılır.
  $('yazdir').addEventListener('click', (e) => {
    const buton = e.currentTarget;
    kontrolluCalistir('yazdır', () => {
      const sekme = window.open('', '_blank');
      if (sekme) sekme.document.write('<p style="font-family:sans-serif;padding:2rem">Dilekçe hazırlanıyor…</p>');
      return mesgulIken(buton, async () => {
        const blob = await pdfUret(d, false, degerler());
        if (sekme && !sekme.closed) sekme.location.href = URL.createObjectURL(blob);
        else indir(blob, `${islem.id}-dilekce.pdf`); // sekme açılamadıysa indir
      });
    });
  });
}
