import { sayfaHazirla } from '../components/layout.js';
import { degerleriBicimle, dilekceModeli } from '../lib/dilekce-model.js';
import { alanDenetle, alanlarArasiDenetle, enAzGecmisDenetle, istegeBagliMi } from '../lib/dogrulama.js';
import { alanGizliMi, gorunurDegerler } from '../lib/kosul.js';
import { adliyeOtomatikMi } from '../lib/dilekce-baglantisi.js';
import { kacis } from '../lib/metin.js';
import { olay } from '../lib/istatistik.js';
import { dilekceGeriBildirimiGoster, geriBildirimKur } from '../lib/geri-bildirim.js';
import { islemBul } from '../lib/veri.js';
import fontNormalUrl from '../assets/fonts/LiberationSerif-Regular.ttf?url';
import fontKalinUrl from '../assets/fonts/LiberationSerif-Bold.ttf?url';

sayfaHazirla();
geriBildirimKur(); // "Kolay mıydı?" satırı: yalnızca istatistik sayımı açıksa (gösterim PDF indirilince)

const $ = (id) => document.getElementById(id);
const islem = islemBul(new URLSearchParams(location.search).get('tur'));

if (!islem) {
  $('dilekce-baslik').textContent = 'Dilekçe bulunamadı';
  $('dilekce-form').outerHTML = '<p>Bu adreste bir dilekçe yok. Lütfen <a class="text-lacivert-600 underline" href="islemler.html">Başvuru ve Dilekçe sayfasından</a> bir işlem seçin.</p>';
  $('dilekce-onizleme').closest('section').remove();
  document.querySelectorAll('#dilekce-eylem, #bos-form').forEach((b) => b.remove());
} else {
  try {
    dilekceKur(islem);
  } catch (hata) {
    console.error(hata);
  }
}
// İçerik hazır: tek seferde görünür (bkz. .dk-hazirlaniyor). Kurulumda hata olsa bile sayfa boş kalmaz.
$('dilekce-kok').classList.remove('dk-hazirlaniyor');

// ---------- Form alanları ----------
// Resmî listeden otomatik doldurma. İlke: yalnızca resmî veriden kesin çıkarılabilen alanlar dolar
// (adliye: HSK Adli Yargı Rehberi, tapu müdürlüğü: TKGM listesi). Kişisel bilgiler hiçbir zaman otomatik dolmaz.
// Her iki alanın altında, il/ilçe seçince adı alana yazan bir yardımcı vardır; alan elle değiştirilebilir.
// (fonksiyon bildirimleri: sayfa kurulumu modülün başında çalıştığı için hoisting gerekir)
function yerBulHtml({ onek, ozet, ust = '', ilEtiket, ilceEtiket, gorunurEtiket = false }) {
  const secim = (id, etiket, ilk, kapali) => `
        <div>
          ${gorunurEtiket ? `<label for="${id}" class="block text-sm text-gray-700">${etiket}</label>` : ''}
          <select id="${id}" class="form-alan"${gorunurEtiket ? '' : ` aria-label="${etiket}"`}${kapali ? ' disabled' : ''}><option value="">${ilk}</option></select>
        </div>`;
  return `
    <details id="${onek}-bul" class="text-sm">
      <summary class="text-lacivert-600 underline cursor-pointer w-fit py-1">${ozet}</summary>
      ${ust ? `<p class="mt-1 text-gray-700">${ust}</p>` : ''}
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2 mb-1">${secim(`${onek}-il`, ilEtiket, 'İl seçiniz', false)}${secim(`${onek}-ilce`, ilceEtiket, 'Önce il seçiniz', true)}
      </div>
    </details>
    <p id="${onek}-sonuc" class="text-sm text-green-800" aria-live="polite"></p>`;
}

// "Adliyemi bilmiyorum": il/ilçe seçince ilçenin bağlı olduğu adliyeyi (HSK Adli Yargı Rehberi) alana yazar
function adliyeBulHtml() {
  return yerBulHtml({ onek: 'ab', ozet: 'Adliyemi bilmiyorum, ilçeme göre bul', ilEtiket: 'İl', ilceEtiket: 'İlçe' });
}

// "Tapu müdürlüğümü bilmiyorum": taşınmazın ilçesine göre TKGM listesindeki müdürlük adını alana yazar
function tapuBulHtml() {
  return yerBulHtml({
    onek: 'tb',
    ozet: 'Tapu müdürlüğümü bilmiyorum, taşınmazın ilçesine göre bul',
    ust: 'Taşınmazın (evin, arsanın veya tarlanın) bulunduğu il ve ilçeyi seçin. Sizin oturduğunuz yer değil, taşınmazın bulunduğu yer önemlidir.',
    ilEtiket: 'Taşınmazın bulunduğu il',
    ilceEtiket: 'Taşınmazın bulunduğu ilçe',
    gorunurEtiket: true,
  });
}

/**
 * Yardımcının davranışı: alanı doldurur ve altına not yazar; alan elle değiştirilince not kalkar.
 * veriYukle: yardımcı ilk açıldığında gereken veriyi yükler; bul(veri, il, ilce) → { deger, not } | null
 */
function yerBulKur({ onek, alanId, veriYukle, bul }) {
  const kutu = $(`${onek}-bul`);
  if (!kutu) return null;
  const alan = $(alanId);
  const yaz = (deger, not) => {
    alan.value = deger;
    alan.dispatchEvent(new Event('input', { bubbles: true }));
    $(`${onek}-sonuc`).textContent = not;
  };
  alan.addEventListener('input', (e) => {
    if (e.isTrusted) $(`${onek}-sonuc`).textContent = ''; // elle değiştirilince eski açıklama kalkar
  });

  let veri;
  kutu.addEventListener('toggle', async () => {
    if (!kutu.open || veri) return;
    veri = await veriYukle();
    $(`${onek}-il`).insertAdjacentHTML('beforeend', veri.iller.map((il) => `<option value="${il.plaka}">${il.ad}</option>`).join(''));
  });
  $(`${onek}-il`).addEventListener('change', (e) => {
    const il = veri?.iller.find((x) => x.plaka === e.target.value);
    $(`${onek}-ilce`).innerHTML = il ? '<option value="">İlçe seçiniz</option>' + il.ilceler.map((ad) => `<option>${ad}</option>`).join('') : '<option value="">Önce il seçiniz</option>';
    $(`${onek}-ilce`).disabled = !il;
  });
  $(`${onek}-ilce`).addEventListener('change', (e) => {
    const il = veri?.iller.find((x) => x.plaka === $(`${onek}-il`).value);
    const sonuc = il && bul(veri, il, e.target.value);
    if (!sonuc) return;
    yaz(sonuc.deger, sonuc.not);
    kutu.open = false;
  });
  return { yaz };
}

function adliyeBulKur() {
  if (!adliyeOtomatikMi(islem)) return; // yardımcı yok; adres çubuğundaki ?adliye= de yok sayılır
  const yardimci = yerBulKur({
    onek: 'ab',
    alanId: 'adliye',
    veriYukle: async () => {
      const [{ default: iller }, { default: adliyeler }, { adliyeBul }] = await Promise.all([
        import('../data/il-ilce.json'),
        import('../data/adliyeler.json'),
        import('../lib/adliye.js'),
      ]);
      return { iller, adliyeler, adliyeBul };
    },
    bul: (v, il, ilce) => {
      const a = v.adliyeBul(v.adliyeler, il.plaka, ilce, il.ad);
      return a && { deger: a.ad, not: a.kendi ? `${a.ad} Adliyesi yazıldı.` : `${a.ad} Adliyesi yazıldı: ${a.ilce} ilçesi bu adliyenin yargı çevresindedir.` };
    },
  });
  if (!yardimci) return;
  // İşlemler sayfasından ?adliye=... ile gelindiyse: ad HSK listesinde gerçekten varsa alan dolu gelir
  adrestenDoldur({
    parametre: 'adliye',
    alanId: 'adliye',
    notId: 'ab-sonuc',
    veriAl: () => Promise.all([import('../data/adliyeler.json'), import('../lib/adliye.js')]).then(([{ default: adliyeler }, m]) => ({ adliyeler, ...m })),
    dogrula: (v, ad) => v.adliyeAdiDogrula(v.adliyeler, ad),
    notMetni: (ad) => `${ad} Adliyesi, Başvuru ve Dilekçe sayfasında seçtiğiniz ilçeye göre yazıldı.`,
    yaz: yardimci.yaz,
  });
}

/**
 * İşlemler sayfasından adres çubuğuyla gelen değeri (?adliye=, ?tapu=) resmî listede doğrular; listede varsa
 * listedeki yazılışıyla alana yazar, yoksa hiçbir şey yazmaz. Doğrulama sürerken not için yer, görünmez bir
 * taslak metinle ayrılır; böylece sonuç gelince form aşağı kaymaz.
 */
function adrestenDoldur({ parametre, alanId, notId, veriAl, dogrula, notMetni, yaz }) {
  const gelen = new URLSearchParams(location.search).get(parametre);
  if (!gelen || gelen.length > 80 || $(alanId).value) return;
  const not = $(notId);
  not.textContent = notMetni(gelen);
  not.style.visibility = 'hidden';
  veriAl()
    .then((v) => {
      const resmi = dogrula(v, gelen);
      not.textContent = '';
      if (resmi && !$(alanId).value) yaz(resmi, notMetni(resmi));
    })
    .catch((hata) => {
      console.error(hata);
      not.textContent = '';
    })
    .finally(() => (not.style.visibility = ''));
}

function tapuVerisiAl() {
  return Promise.all([import('../data/tapu-mudurlukleri.json'), import('../lib/tapu.js')]).then(([{ default: tapu }, modul]) => ({ tapu, ...modul }));
}

function tapuBulKur() {
  const TAPU_NOTU = 'Seçtiğiniz ilçeye göre TKGM listesinden dolduruldu. Taşınmaz başka bir ilçedeyse değiştirin.';
  const yardimci = yerBulKur({
    onek: 'tb',
    alanId: 'tapuMudurlugu',
    veriYukle: async () => {
      const [{ default: iller }, t] = await Promise.all([import('../data/il-ilce.json'), tapuVerisiAl()]);
      return { iller, ...t };
    },
    bul: (v, il, ilce) => {
      const t = v.tapuBul(v.tapu, il.plaka, ilce, il.ad);
      return t && { deger: t.ad, not: TAPU_NOTU };
    },
  });
  if (!yardimci) return;
  // İşlemler sayfasından ?tapu=... ile gelindiyse: ad TKGM listesinde gerçekten varsa alan dolu gelir
  adrestenDoldur({
    parametre: 'tapu',
    alanId: 'tapuMudurlugu',
    notId: 'tb-sonuc',
    veriAl: tapuVerisiAl,
    dogrula: (v, ad) => v.tapuAdiDogrula(v.tapu, ad),
    notMetni: () => TAPU_NOTU,
    yaz: yardimci.yaz,
  });
}
// Dokunma alanı: <summary> öğeleri en az 24 px yüksekliğinde (dikey iç boşlukla; WCAG 2.5.8, Lighthouse target-size).
// display: list-item kalır ki açılır kutunun ▶ işareti görünsün.

/** "Bu alana ne yazmalıyım?": alanın ne olduğu, nereden bulunacağı ve örnek (kapalı başlar; metinler islemler.json'da) */
function alanYardimiHtml(a) {
  if (!a.aciklama) return '';
  const satir = (baslik, metin) => (metin ? `<p><span class="font-semibold text-gray-800">${baslik}:</span> ${kacis(metin)}</p>` : '');
  return `
    <details class="alan-yardim text-sm">
      <summary class="text-lacivert-600 cursor-pointer w-fit py-1 hover:underline"><i class="fas fa-circle-question mr-1" aria-hidden="true"></i>Bu alana ne yazmalıyım?</summary>
      <div class="mt-1 mb-1 bg-lacivert-50 border-l-2 border-lacivert-200 rounded-r px-3 py-2 space-y-1.5 text-gray-700">
        <p>${kacis(a.aciklama)}</p>
        ${satir('Nereden bulunur', a.nereden)}
        ${satir('Örnek', a.ornek)}
      </div>
    </details>`;
}

// Form düzeni (tek sütun, en fazla 640 px): her alanda sırasıyla etiket, giriş kutusu, hata, ipucu,
// "Bu alana ne yazmalıyım?" ve varsa yardımcı ("Adliyemi bilmiyorum…"). Aralarındaki boşluk .dk-alan
// kuralıyla tek yerden verilir (src/styles/main.css). Yazılar en az 14 px.
// Kısa alanların (T.C. no, tarih) kutusu da kısadır: kutunun boyu beklenen yanıtın uzunluğunu gösterir.
function alanHtml(a) {
  // İpucu, yazarken kaybolan placeholder yerine alanın altında kalıcı yardım metni olarak gösterilir
  const tanimlar = [`${a.id}-hata`, a.ipucu ? `${a.id}-ipucu` : ''].filter(Boolean).join(' ');
  const kisa = a.tip === 'tc' || a.tip === 'date';
  const ortak = `id="${a.id}" name="${a.id}" class="form-alan${kisa ? ' sm:max-w-xs' : ''}" aria-describedby="${tanimlar}"${istegeBagliMi(a, {}) ? '' : ' aria-required="true"'}`;
  let girdi;
  if (a.tip === 'textarea') girdi = `<textarea ${ortak} rows="3"></textarea>`;
  else if (a.tip === 'date') girdi = `<input type="date" ${ortak}>`;
  else if (a.tip === 'secim')
    girdi = `<select ${ortak}><option value="">Seçiniz</option>${a.secenekler.map((s) => `<option>${kacis(s)}</option>`).join('')}</select>`;
  else if (a.tip === 'tc') girdi = `<input type="text" inputmode="numeric" maxlength="11" autocomplete="off" ${ortak}>`;
  else girdi = `<input type="text" ${ortak}>`;
  // Koşula bağlı zorunlu alanlarda (gerekliEger) bu ek, seçime göre gösterilir veya gizlenir (zorunluluguGuncelle)
  const istege = a.istege ? ` <span id="${a.id}-ek" class="font-normal text-gray-600">(isteğe bağlı)</span>` : '';
  // data-alan: seçime göre gizlenen alanlar (gizleEger) bu kapla birlikte gizlenir (gizlemeyiGuncelle)
  return `<div class="dk-alan" data-alan="${a.id}">
    <label for="${a.id}" class="block font-medium text-gray-800">${a.etiket}${istege}</label>
    ${girdi}
    <p id="${a.id}-hata" class="text-sm font-medium text-red-700 hidden"></p>
    ${a.ipucu ? `<p id="${a.id}-ipucu" class="text-sm text-gray-600">${kacis(a.ipucu)}</p>` : ''}
    ${alanYardimiHtml(a)}
    ${a.id === 'adliye' && adliyeOtomatikMi(islem) ? adliyeBulHtml() : ''}
    ${a.id === 'tapuMudurlugu' ? tapuBulHtml() : ''}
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

/**
 * Önizlemenin altında, PDF birden fazla sayfa olacaksa kısa bilgi gösterir. Karar PDF motorunun kendisinden
 * gelir (pdfDuzeni: PDF'i üretmeden aynı dizgiyi ölçer); bu yüzden motor ve yazı tipleri kullanıcı forma
 * yazmaya başlayınca arka planda iner (ilk açılışı etkilemez; PDF indirilirken yeniden indirilmez).
 */
let sayfaZamanlayici = null;
let sayfaSirasi = 0;
function sayfaBilgisi(d, degerler) {
  clearTimeout(sayfaZamanlayici);
  sayfaZamanlayici = setTimeout(async () => {
    const sira = ++sayfaSirasi;
    try {
      const [{ pdfDuzeni }, f] = await Promise.all([import('../lib/pdf.js'), fontlariYukle()]);
      const { sayfa } = await pdfDuzeni(dilekceModeli(d, degerler), { ...f, alanlar: d.alanlar, degerler });
      if (sira !== sayfaSirasi) return; // bu arada yeni bir değişiklik olduysa eski sonucu yazma
      const bilgi = $('pdf-sayfa-bilgi');
      bilgi.innerHTML = sayfa > 1 ? `<i class="fas fa-circle-info text-lacivert-600 mr-1" aria-hidden="true"></i>Metin tek sayfaya sığmadığı için PDF ${sayfa} sayfa olacak.` : '';
      bilgi.classList.toggle('hidden', sayfa < 2);
    } catch (hata) {
      console.error(hata); // bilgi gösterilemezse PDF üretimi yine çalışır
    }
  }, 500);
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

  // Gizli alanların (gizleEger) değeri boş sayılır: denetlenmez ve dilekçeye girmez
  const hamDegerler = () => gorunurDegerler(d.alanlar, Object.fromEntries(d.alanlar.map((a) => [a.id, $(a.id).value])));
  const degerler = () => degerleriBicimle(d, hamDegerler());

  function onizle() {
    const v = degerler();
    $('dilekce-onizleme').innerHTML = onizlemeHtml(dilekceModeli(d, v), v, etiketler);
    return v;
  }
  // Sayfa sayısı yalnızca kullanıcı forma bir şey yazınca hesaplanır; sayfa açılırken otomatik doldurulan
  // alanlar (adliye, tapu müdürlüğü) PDF motorunu indirtmez
  const degisti = (e) => {
    const v = onizle();
    if (e.isTrusted) sayfaBilgisi(d, v);
  };
  $('dilekce-form').addEventListener('input', degisti);
  // Alt düğme çubuğu, kullanıcı forma ilk kez bir şey yazınca veya seçince ekranın altına yapışır. Sayfa açılırken
  // yapışık olsaydı ekranın altındaki form alanını kısmen örterdi (dokunma alanı küçülür; Lighthouse target-size).
  // Odaklanma anında yapışsaydı telefonda ekranın altındaki "Bu alana ne yazmalıyım?" kutusuna ilk dokunuş boşa
  // giderdi: çubuk dokunulan yerin üstüne gelir, tıklama kutuya ulaşmazdı (tests/e2e/dilekce.e2e.js).
  // Çubuk akıştaki yerini korur, yapışma yalnızca kaydırınca görünür; bu yüzden sınıfın eklenmesi sayfayı kaydırmaz.
  // Adres çubuğundan otomatik doldurma da input olayı gönderir; o sayılmaz (yalnızca kullanıcının kendi girişi)
  $('dilekce-form').addEventListener('input', function yapistir(e) {
    if (!e.isTrusted) return;
    $('dilekce-eylem').classList.add('sticky');
    $('dilekce-form').removeEventListener('input', yapistir);
  });
  $('dilekce-form').addEventListener('change', degisti);
  adliyeBulKur();
  tapuBulKur();
  onizle();

  // Seçime göre zorunlu olan alanlar (ör. tapu: mirasçı seçilince malik adı): etiketteki "(isteğe bağlı)" ve
  // aria-required seçimle birlikte değişir
  const kosullu = d.alanlar.filter((a) => a.istege && a.gerekliEger);
  function zorunluluguGuncelle() {
    const v = hamDegerler();
    for (const a of kosullu) {
      const istege = istegeBagliMi(a, v);
      $(`${a.id}-ek`).hidden = !istege;
      if (istege) $(a.id).removeAttribute('aria-required');
      else $(a.id).setAttribute('aria-required', 'true');
    }
  }
  if (kosullu.length) $('dilekce-form').addEventListener('change', zorunluluguGuncelle);

  // Seçime göre gizlenen alanlar (ör. vesayette "kendi isteğim" seçilince vesayet altına alınacak kişinin
  // bilgileri, çünkü o kişi talep edenin kendisidir). Gizlenen alanın hata mesajı da kalkar.
  const gizlenebilir = d.alanlar.filter((a) => a.gizleEger);
  function gizlemeyiGuncelle() {
    const v = Object.fromEntries(d.alanlar.map((a) => [a.id, $(a.id).value]));
    for (const a of gizlenebilir) {
      const gizli = alanGizliMi(a, v);
      document.querySelector(`[data-alan="${a.id}"]`).hidden = gizli;
      if (gizli) alanGoster(a, null);
    }
  }
  if (gizlenebilir.length) $('dilekce-form').addEventListener('change', gizlemeyiGuncelle);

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
  const denetle = (a) => {
    const v = hamDegerler();
    if (alanGizliMi(a, v)) return null;
    return alanDenetle(a, $(a.id).value) ?? alanlarArasiDenetle(a, d.alanlar, v);
  };
  const sorunlar = () => d.alanlar.map((a) => ({ a, mesaj: denetle(a) })).filter((x) => x.mesaj);
  // Çelişki, ilgili alanlardan biri değişince hemen gösterilir
  $('dilekce-form').addEventListener('change', () => {
    // Bir alan değişince ona bağlı diğer alanların uyarısı da güncellenir (yalnızca dolu alanlar)
    d.alanlar.filter((a) => $(a.id).value.trim() && !alanDenetle(a, $(a.id).value)).forEach((a) => alanGoster(a, denetle(a)));
  });

  /**
   * Eksik/hatalı alan varsa özet gösterir; kullanıcı "yine de devam" derse işlemi yapar.
   * Engelleyici sorun varsa (ör. gaiplikte kanuni süre dolmamış, TMK m. 33) "yine de" seçeneği yoktur.
   */
  function kontrolluCalistir(islemAdi, calistir) {
    const liste = sorunlar();
    liste.forEach(({ a, mesaj }) => alanGoster(a, mesaj));
    const ozet = $('dilekce-ozet');
    if (!liste.length) {
      ozet.classList.add('hidden');
      return calistir();
    }
    const v = hamDegerler();
    const engel = liste.some(({ a }) => enAzGecmisDenetle(a, v));
    ozet.innerHTML = `
      <p class="font-semibold mb-2"><i class="fas fa-exclamation-triangle mr-1" aria-hidden="true"></i>Dilekçede ${liste.length} eksik veya hatalı alan var:</p>
      <ul class="list-disc pl-5 space-y-1 mb-3">${liste.map(({ a, mesaj }) => `<li><a href="#${a.id}" class="underline">${kacis(mesaj)}</a></li>`).join('')}</ul>
      <p class="mb-3">${
        engel
          ? 'Kanunda öngörülen süre dolmadığı için bu dilekçe henüz hazırlanamaz. Süre dolduğunda tekrar deneyin.'
          : 'Boş bıraktığınız yerler çıktıda noktalı çizgi olarak görünür; elle doldurabilirsiniz.'
      }</p>
      <div class="flex flex-wrap gap-2">
        <button type="button" data-ozet="duzelt" class="bg-lacivert text-white px-4 py-2 rounded hover:bg-lacivert-800">Eksikleri tamamla</button>
        ${engel ? '' : `<button type="button" data-ozet="devam" class="bg-white border border-gray-400 px-4 py-2 rounded hover:bg-gray-100">Yine de ${islemAdi}</button>`}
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
    kontrolluCalistir('PDF indir', () =>
      mesgulIken(buton, async () => {
        indir(await pdfUret(d, false, degerler()), `${islem.id}-dilekce.pdf`);
        olay('pdf-indir', islem.id); // istatistik: yalnızca işlem kimliği; form değerleri gönderilmez
        dilekceGeriBildirimiGoster(islem.id, d.baslik); // "Kolay mıydı?" (yalnızca istatistik açıksa, bir kez)
      }),
    );
  });
  $('bos-form').addEventListener('click', (e) => {
    const buton = e.currentTarget;
    mesgulIken(buton, async () => {
      indir(await pdfUret(d, true, {}), `${islem.id}-dilekce-bos-form.pdf`);
      olay('bos-form-indir', islem.id);
    });
  });
  // Yazdır: PDF'in kendisi yeni sekmede açılır ve tarayıcının PDF görüntüleyicisinden yazdırılır;
  // böylece kâğıda birebir aynı belge çıkar. Sekme, açılır pencere engeline takılmamak için tıklama anında açılır.
  $('yazdir').addEventListener('click', (e) => {
    const buton = e.currentTarget;
    kontrolluCalistir('yazdır', () => {
      const sekme = window.open('', '_blank');
      if (sekme) {
        // Bekleme yazısı DOM ile kurulur: yeni sekme sayfanın CSP'sini devralır; HTML olarak yazılan satır içi stil
        // özniteliği CSP'ye takılırdı, stil özelliklerini JavaScript'le (CSSOM) atamak takılmaz.
        const yazi = sekme.document.createElement('p');
        yazi.textContent = 'Dilekçe hazırlanıyor…';
        Object.assign(yazi.style, { fontFamily: 'sans-serif', padding: '2rem' });
        sekme.document.body.append(yazi);
      }
      return mesgulIken(buton, async () => {
        const blob = await pdfUret(d, false, degerler());
        if (sekme && !sekme.closed) sekme.location.href = URL.createObjectURL(blob);
        else indir(blob, `${islem.id}-dilekce.pdf`); // sekme açılamadıysa indir
      });
    });
  });
}
