// JSON'daki içerik bloklarını HTML'e dönüştürür.
// Not: Blok metinleri (html alanları) projenin kendi doğrulanmış içeriğidir; kullanıcı girdisi buraya gelmez.
import { haritaLinki, kacis } from './metin.js';
import { hataBildirBaglantisi } from './hata-bildir.js';
import { haritaSorgusu, resmiSite } from './adliye.js';

const H3 = 'text-xl font-semibold text-lacivert mt-6 mb-3';

function liste(maddeler, sinif = 'list-disc pl-5 space-y-2 text-gray-700') {
  return `<ul class="${sinif}">${maddeler.map((m) => `<li>${m}</li>`).join('')}</ul>`;
}

function adimlar(liste) {
  const ogeler = liste
    .map(
      (a, i) => `
      <li class="relative">
        <span class="absolute left-[-29px] bg-lacivert rounded-full w-6 h-6 flex items-center justify-center text-white font-bold" aria-hidden="true">${i + 1}</span>
        <h4 class="font-semibold text-lacivert">${a.baslik}</h4>
        <p class="text-gray-700 mt-2">${a.aciklama}</p>
      </li>`,
    )
    .join('');
  return `<ol class="relative pl-8 space-y-6 before:absolute before:inset-y-0 before:left-3 before:w-0.5 before:bg-lacivert-200">${ogeler}</ol>`;
}

/** Prosedürler sayfasındaki bilgi blokları */
export function prosedurBloklari(bloklar) {
  return bloklar
    .map((b) => {
      switch (b.tip) {
        case 'p':
          return `<p class="text-gray-700 mb-3">${b.html}</p>`;
        case 'baslik':
          return `<h3 class="${H3}">${b.metin}</h3>`;
        case 'liste':
          return liste(b.maddeler);
        case 'adimlar':
          return adimlar(b.adimlar);
        case 'kutu':
          return `<div class="prosedur-kutu bg-white border-l-4 border-bakir p-4 mt-4"><p class="font-semibold text-lacivert mb-1">${b.baslik}</p><p class="text-gray-700">${b.metin}</p></div>`;
        default:
          console.warn('Bilinmeyen blok tipi:', b.tip);
          return '';
      }
    })
    .join('');
}

/**
 * "Dikkat edilmesi gerekenler" kutusu: işlemde sık karşılaşılan yanlışlar ve dayanakları (islemler.json →
 * sikHatalar). Her maddenin dayanağı mevzuat listesindeki bir kanuna bağlıdır (test denetler).
 * İşlem penceresindeki "Dikkat edilmesi gerekenler" bağlantısı bu kutuya (#<bolumId>-dikkat) gelir.
 * Görünen başlık her kutuda aynıdır; ekran okuyucuda kutular ayırt edilsin diye başına işlem adı eklenir (sr-only).
 */
export function dikkatKutusu(maddeler, mevzuat, bolumId, islemAdi) {
  if (!maddeler?.length) return '';
  const yeniSekme = '<span class="sr-only"> (yeni sekmede açılır)</span>';
  const dayanak = (d) =>
    `<a href="${mevzuat[d.kanun].url}" target="_blank" rel="noopener noreferrer" title="${mevzuat[d.kanun].ad}" class="text-lacivert-600 underline hover:text-bakir-700">${mevzuat[d.kanun].kisa} ${d.madde}${yeniSekme}</a>`;
  const ogeler = maddeler
    .map(
      (m) => `
        <li>
          <p class="font-semibold text-gray-900">${m.baslik}</p>
          <p class="text-gray-700 mt-0.5">${m.metin}</p>
          <p class="text-sm text-gray-600 mt-1">Dayanak: ${m.dayanak.map(dayanak).join(', ')}</p>
        </li>`,
    )
    .join('');
  return `
    <aside id="${bolumId}-dikkat" class="dikkat-kutusu mt-8 scroll-mt-24 bg-white border border-bakir-300 rounded-lg p-5" aria-labelledby="${bolumId}-dikkat-baslik">
      <h3 id="${bolumId}-dikkat-baslik" class="text-lg font-semibold text-lacivert flex items-center gap-2"><i class="fas fa-circle-exclamation text-bakir-700" aria-hidden="true"></i><span><span class="sr-only">${islemAdi}: </span>Dikkat edilmesi gerekenler</span></h3>
      <ul class="mt-3 space-y-4">${ogeler}</ul>
    </aside>`;
}

/** Kaynak listesi ve son kontrol tarihi */
export function kaynakListesi(kaynaklar, mevzuat, sonKontrol, bolum = '') {
  if (!kaynaklar?.length) return '';
  const ogeler = kaynaklar
    .map((k) => {
      const m = mevzuat[k.kanun];
      return `<li><a href="${m.url}" target="_blank" rel="noopener noreferrer" class="text-lacivert underline hover:text-bakir-700">${m.ad}, ${k.madde}</a></li>`;
    })
    .join('');
  return `
    <div class="mt-6 pt-4 border-t border-gray-300 text-sm text-gray-600">
      <p class="font-semibold mb-1">Kaynaklar</p>
      <ul class="list-disc pl-5 space-y-1">${ogeler}</ul>
      <div class="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1">
        <p>Son kontrol: ${sonKontrol}</p>
        <p>${hataBildirBaglantisi({ sayfa: 'Nasıl Yapılır?', bolum, sinif: 'text-lacivert-600 underline hover:text-bakir-700' })}</p>
      </div>
    </div>`;
}

/** Seçilen ilçenin bağlı olduğu adliye kutusu (HSK Adli Yargı Rehberi'ne göre) */
export function adliyeKutusu(a, kaynak) {
  if (!a) return '';
  const site = resmiSite(a);
  const baglantiSinif = 'inline-block mt-1 mr-4 text-lacivert-600 underline hover:text-lacivert-900';
  return `
    <div class="my-3 bg-white border border-gray-200 rounded-md p-3">
      <p><strong>Bağlı olduğunuz adliye:</strong> ${kacis(a.ad)} Adliyesi <span class="text-gray-600">(${kacis(a.il)})</span></p>
      ${a.kendi ? '' : `<p class="text-sm text-gray-700 mt-1">${kacis(a.ilce)} ilçesi, ${kacis(a.ad)} Adliyesinin yargı çevresindedir.</p>`}
      <p>
        <a href="${kacis(haritaLinki(haritaSorgusu(a)))}" target="_blank" rel="noopener noreferrer" class="${baglantiSinif}"><i class="fas fa-map-marker-alt mr-1" aria-hidden="true"></i>Haritada gör<span class="sr-only"> (yeni sekmede açılır)</span></a>
        ${site ? `<a href="${site}" target="_blank" rel="noopener noreferrer" class="${baglantiSinif}"><i class="fas fa-landmark mr-1" aria-hidden="true"></i>Resmî site: ${kacis(new URL(site).hostname)}<span class="sr-only"> (yeni sekmede açılır)</span></a>` : ''}
      </p>
      <p class="text-sm text-gray-600 mt-2">Adliyede ayrı bir sulh hukuk veya aile mahkemesi yoksa bu işlere asliye hukuk mahkemesi bakar.</p>
      <p class="text-xs text-gray-500 mt-1">Kaynak: ${kacis(kaynak?.ad ?? 'HSK Adli Yargı Rehberi')} (${kacis(kaynak?.tarih ?? '')}). Harita sonucu Google'a aittir; gitmeden önce adresi resmî siteden veya telefonla teyit edin.</p>
    </div>`;
}

const ALAN_ADI = { adres: 'adresi', telefon: 'telefonu', ePosta: 'e-postası' };

/** ['adresi', 'telefonu', 'e-postası'] → "adresi, telefonu ve e-postası" */
const veIleBagla = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ve ${l.at(-1)}` : (l[0] ?? ''));

/**
 * E-posta adresi dar ekranda kelimenin ortasından ("hayrat-" / "tsm@...") bölünmesin: adres ya tek satırda kalır
 * ya da yalnızca @ işaretinden bölünür (@ ve alan adı alt satıra geçer).
 */
export function ePostaHtml(ePosta) {
  const i = ePosta.lastIndexOf('@');
  if (i < 1) return `<span class="whitespace-nowrap">${kacis(ePosta)}</span>`;
  return `<span class="whitespace-nowrap">${kacis(ePosta.slice(0, i))}</span><wbr><span class="whitespace-nowrap">${kacis(ePosta.slice(i))}</span>`;
}

/**
 * Seçilen ilçenin tapu müdürlüğü kutusu (TKGM "Bağlı Müdürlükler" listesine göre).
 * Ham listede şüpheli görünen alanlar gösterilmez; yerine resmî listeye yönlendiren bir not çıkar
 * (kurallar: scripts/tapu-uret.mjs → supheliAlanlar).
 */
export function tapuKutusu(t, kaynak) {
  if (!t) return '';
  const baglantiSinif = 'inline-block mt-1 mr-4 text-lacivert-600 underline hover:text-lacivert-900';
  const yeniSekme = '<span class="sr-only"> (yeni sekmede açılır)</span>';
  const satir = (etiket, deger, sinif = 'break-words') => (deger ? `<dt class="text-gray-600">${etiket}</dt><dd class="min-w-0 ${sinif}">${deger}</dd>` : '');
  const bilgiler = [
    satir('Adres', t.adres && kacis(t.adres)),
    satir('Telefon', t.telefon && kacis(t.telefon)),
    satir('E-posta', t.ePosta && `<a href="mailto:${kacis(t.ePosta)}" class="text-lacivert-600 underline hover:text-lacivert-900">${ePostaHtml(t.ePosta)}</a>`, ''),
  ].join('');
  const gizli = veIleBagla(t.gizlenen.map((a) => ALAN_ADI[a]));
  return `
    <div class="my-3 bg-white border border-gray-200 rounded-md p-3">
      <p><strong>Başvuracağınız tapu müdürlüğü:</strong> ${kacis(t.ad)} <span class="text-gray-600">(${kacis(t.il)})</span></p>
      ${bilgiler ? `<dl class="mt-2 text-sm grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">${bilgiler}</dl>` : ''}
      ${gizli ? `<p class="text-sm text-gray-700 mt-2"><i class="fas fa-circle-info text-lacivert-600 mr-1" aria-hidden="true"></i>Bu müdürlüğün ${gizli} TKGM listesinde tutarsız göründüğü için burada gösterilmiyor. Güncel bilgiyi resmî listeden alın.</p>` : ''}
      <p>
        <a href="${kacis(t.liste)}" target="_blank" rel="noopener noreferrer" class="${baglantiSinif}"><i class="fas fa-landmark mr-1" aria-hidden="true"></i>Resmî liste: ${kacis(t.bolge)}${yeniSekme}</a>
        <a href="${kacis(haritaLinki(`${t.ad} ${t.il}`))}" target="_blank" rel="noopener noreferrer" class="${baglantiSinif}"><i class="fas fa-map-marker-alt mr-1" aria-hidden="true"></i>Haritada ara${yeniSekme}</a>
      </p>
      <p class="text-xs text-gray-500 mt-1">Kaynak: ${kacis(kaynak?.ad ?? 'TKGM Bağlı Müdürlükler listesi')} (${kacis(kaynak?.tarih ?? '')}). Bilgiler TKGM'nin yayımladığı gibidir; harita sonucu Google'a aittir. Gitmeden önce telefonla teyit edin.</p>
    </div>`;
}

/**
 * "Adliyeye gitmeden de başvurabilirsiniz" kutusu (UYAP Vatandaş Portalı). İçerik tek bir veri parçasıdır
 * (islemler.json → uyap); işlemler yalnızca { "tip": "uyap" } işaretiyle kutunun yerini belirler.
 * Yalnızca doğrulanmış bilgi: HMK m. 445/2 ve 445/4, Adalet Bakanlığı'nın portal kullanım kılavuzu.
 */
export function uyapKutusu(uyap, mevzuat) {
  if (!uyap) return '';
  const yeniSekme = '<span class="sr-only"> (yeni sekmede açılır)</span>';
  const baglanti = (metin, url) => `<a href="${kacis(url)}" target="_blank" rel="noopener noreferrer" class="text-lacivert-600 underline hover:text-lacivert-900">${metin}${yeniSekme}</a>`;
  const kaynaklar = uyap.kaynaklar.map((k) => (k.kanun ? baglanti(`${mevzuat[k.kanun].kisa} ${k.madde}`, mevzuat[k.kanun].url) : baglanti(k.metin, k.url))).join('; ');
  return `
    <div class="uyap-kutusu my-3 bg-white border-l-4 border-lacivert-600 rounded-r-md p-3 text-sm">
      <p class="font-semibold text-lacivert mb-1"><i class="fas fa-circle-info mr-1" aria-hidden="true"></i>${uyap.baslik}</p>
      <p class="text-gray-800">${uyap.html}</p>
      <p class="mt-2">${baglanti(uyap.baglanti.metin, uyap.baglanti.url)}</p>
      <p class="mt-1 text-gray-600">Kaynak: ${kaynaklar}</p>
    </div>`;
}

/**
 * İşlemler sayfasındaki "nereye başvurulur" blokları.
 * {yer}: seçilen "İlçe / İl"; {adliye}: ilçenin bağlı olduğu adliyenin adı (ör. "İstanbul Anadolu").
 * tapu: { bilgi: tapuBul(...) sonucu, kaynak } (yalnızca "tapu" bloğu olan işlemlerde kullanılır)
 * ortak: { uyap, mevzuat } (islemler.json'dan; "uyap" bloğu için)
 */
export function basvuruBloklari(bloklar, yer, adliye = null, kaynak = null, tapu = null, ortak = {}) {
  const yerDoldur = (s) => s.replaceAll('{yer}', kacis(yer)).replaceAll('{adliye}', kacis(adliye?.ad ?? yer));
  return bloklar
    .map((b) => {
      switch (b.tip) {
        case 'p':
          return `<p class="mb-2">${yerDoldur(b.html)}</p>`;
        case 'baglantilar':
          return `<p class="mb-3">${b.baglantilar
            .map((l) => {
              const href = l.harita ? haritaLinki(l.harita.replaceAll('{yer}', yer)) : l.url;
              return `<a href="${kacis(href)}" target="_blank" rel="noopener noreferrer" class="inline-block mt-1 mr-3 text-lacivert-600 underline hover:text-lacivert-900">${l.metin}</a>`;
            })
            .join('')}</p>`;
        case 'altBaslik':
          return `<h5 class="font-semibold mt-3 mb-2">${b.metin}</h5>`;
        case 'liste':
          return liste(b.maddeler, 'list-disc pl-5 space-y-1');
        case 'uyari':
          return `<p class="mb-3 text-sm bg-yellow-50 border-l-4 border-yellow-400 p-2">${yerDoldur(b.html)}</p>`;
        case 'not':
          return `<p class="mt-2 text-sm text-gray-600">${yerDoldur(b.html)}</p>`;
        case 'adliye':
          return adliyeKutusu(adliye, kaynak);
        case 'tapu':
          return tapuKutusu(tapu?.bilgi, tapu?.kaynak);
        case 'uyap':
          return uyapKutusu(ortak.uyap, ortak.mevzuat);
        default:
          console.warn('Bilinmeyen blok tipi:', b.tip);
          return '';
      }
    })
    .join('');
}

/** Belgeleri gruplarına göre ayırır: [{ grup, belgeler: [...] }] (grubu olmayanlar tek grupta toplanır) */
export function belgeGruplari(belgeler) {
  const gruplar = [];
  for (const b of belgeler) {
    const ad = b.grup ?? null;
    let g = gruplar.find((x) => x.grup === ad);
    if (!g) gruplar.push((g = { grup: ad, belgeler: [] }));
    g.belgeler.push(b);
  }
  return gruplar;
}

/**
 * Harç satırının yanındaki not: harcı UYAP Vatandaş Portalı'ndaki harç hesaplama hizmetiyle de hesaplayabilirsiniz.
 * İçerik tek veri parçasıdır (islemler.json → harcHesaplama); harç satırlarında yalnızca "harcNotu": true işareti var.
 * Yalnızca doğrulanmış bilgi: hizmetin portalda bulunması. Giriş gerekip gerekmediği, menü yolu ve tutar yazılmaz.
 */
export function harcNotu(harc) {
  if (!harc) return '';
  const yeniSekme = '<span class="sr-only"> (yeni sekmede açılır)</span>';
  const baglanti = (metin, url) => `<a href="${kacis(url)}" target="_blank" rel="noopener noreferrer" class="text-lacivert-600 underline hover:text-lacivert-900">${metin}${yeniSekme}</a>`;
  const kaynak = harc.kaynaklar.map((k) => baglanti(k.metin, k.url)).join('; ');
  return `<span class="harc-notu block text-sm text-gray-600 mt-0.5">${harc.html} ${baglanti(harc.baglanti.metin, harc.baglanti.url)} <span class="block">Kaynak: ${kaynak}</span></span>`;
}

/** İşlem penceresindeki kısa belge listesi (işaretlenemez). ortak: { harcHesaplama } (harç notu için) */
export function belgeListesi(belgeler, ortak = {}) {
  return belgeGruplari(belgeler)
    .map(
      (g) => `${g.grup ? `<p class="font-medium mt-3 mb-1">${g.grup}:</p>` : ''}
      <ul class="list-disc pl-5 space-y-1">${g.belgeler.map((b) => `<li>${b.metin}${b.harcNotu ? harcNotu(ortak.harcHesaplama) : ''}</li>`).join('')}</ul>`,
    )
    .join('');
}
