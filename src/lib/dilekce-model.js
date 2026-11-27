// Dilekçenin yapısal modeli. Ekrandaki önizleme ve PDF bu tek modelden üretilir;
// böylece ikisi arasında fark oluşamaz. Saf fonksiyonlar: tarayıcıda ve testlerde aynı çalışır.
//
// Model biçimi:
//   { baslik: Parca[], taraflar: [{ etiket, satirlar: Parca[][] }], bolumler: [{ etiket, numarali, ogeler: Oge[] }],
//     tarih: Parca[], imzalar: [{ etiket, ad: Parca[] }], ekler: Oge[] }
//   Parca = { metin } | { alan: id }          (alan = form alanı yer tutucusu)
//   Oge   = { parcalar: Parca[], secim?: { alan, deger } }   (secim: boş formda işaretlenecek seçenek)
import { kosulSaglaniyor } from './kosul.js';
import { tarihTr } from './metin.js';

/** "Miras bırakan {ad}, ..." → [{metin:'Miras bırakan '}, {alan:'ad'}, {metin:', ...'}] */
export function parcala(sablon) {
  const parcalar = [];
  let son = 0;
  for (const m of sablon.matchAll(/\{(\w+)\}/g)) {
    if (m.index > son) parcalar.push({ metin: sablon.slice(son, m.index) });
    parcalar.push({ alan: m[1] });
    son = m.index + m[0].length;
  }
  if (son < sablon.length) parcalar.push({ metin: sablon.slice(son) });
  return parcalar;
}

const alanlarIn = (sablon) => [...sablon.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);

/**
 * @param d       JSON'daki dilekçe tanımı
 * @param degerler { alanId: değer } (boş form için {})
 * @param secenek.bosForm  true ise koşullu satırların hepsi "işaretlenecek seçenek" olarak eklenir,
 *                         isteğe bağlı satırlar düşürülmez (kâğıt üzerinde doldurulabilsin diye)
 */
export function dilekceModeli(d, degerler = {}, { bosForm = false, bugun = new Date() } = {}) {
  // İsteğe bağlı alan, "gerekliEger" koşulu sağlanıyorsa zorunlu sayılır: satırı düşürülmez, boşsa noktalı yer kalır
  const kosulluZorunlu = (a) => a.gerekliEger && kosulSaglaniyor(a.gerekliEger, degerler);
  const istege = new Set(d.alanlar.filter((a) => a.istege && !kosulluZorunlu(a)).map((a) => a.id));

  // Bir satır (string veya {metin, kosul}) bu değerlerle dilekçeye girer mi?
  function oge(satir) {
    const metin = typeof satir === 'string' ? satir : satir.metin;
    const kosul = typeof satir === 'string' ? null : satir.kosul;
    // bosFormda: false → boş formda yazılmaz; yerine seçim yapılmamış hâlin genel metni ({ bos: true }) yazılır
    if (bosForm && typeof satir !== 'string' && satir.bosFormda === false) return null;
    if (kosul && !bosForm && !kosulSaglaniyor(kosul, degerler)) return null;
    if (!bosForm && alanlarIn(metin).some((k) => istege.has(k) && !degerler[k])) return null;
    // Genel metin boş formda düz metindir; diğer koşullu satırlar boş formda seçim kutusuyla gelir
    return { parcalar: parcala(metin), ...(kosul && bosForm && !kosul.bos ? { secim: kosul } : {}) };
  }
  const ogeler = (liste) => (liste ?? []).map(oge).filter(Boolean);

  const taraflar = [
    {
      etiket: d.taraf,
      satirlar: [parcala('{adSoyad}'), parcala('T.C. Kimlik No: {tcNo}'), parcala('Adres: {adres}')],
    },
  ];
  // Ek taraf (ör. vesayet altına alınacak kişi) bir koşula bağlı olabilir; boş formda her zaman yazılır
  if (d.ekTaraf && (bosForm || kosulSaglaniyor(d.ekTaraf.kosul, degerler))) taraflar.push({ etiket: d.ekTaraf.etiket, satirlar: [parcala(d.ekTaraf.sablon)] });
  if (d.davali) taraflar.push({ etiket: 'DAVALI', satirlar: [parcala(d.davali)] });

  const bolumler = [
    // Konu tek satırdır; seçime göre değişiyorsa koşullu satırlar listesi olarak yazılır (boş formda hepsi seçim kutusuyla)
    { etiket: 'KONU', numarali: false, ogeler: Array.isArray(d.konu) ? ogeler(d.konu) : [oge(d.konu)] },
    { etiket: 'AÇIKLAMALAR', numarali: true, ogeler: ogeler(d.aciklamalar) },
    { etiket: 'DELİLLER', numarali: true, ogeler: ogeler(d.deliller) },
    { etiket: 'HUKUKİ NEDENLER', numarali: false, ogeler: [oge(d.hukukiNedenler)] },
    { etiket: 'SONUÇ VE İSTEM', numarali: false, ogeler: [{ parcalar: [{ metin: 'Yukarıda arz ve izah edilen nedenlerle;' }] }] },
    { etiket: '', numarali: true, ogeler: ogeler(d.sonuc), devam: true },
  ];

  return {
    baslik: [{ alan: 'adliye' }, { metin: ` NÖBETÇİ ${d.mahkeme} MAHKEMESİ'NE` }],
    taraflar,
    bolumler,
    tarih: bosForm ? [{ alan: 'tarih' }] : [{ metin: bugun.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) }],
    imzalar: d.imzalar.map((i) => ({ etiket: i.etiket, ad: [{ alan: i.alan }] })),
    ekler: ogeler(d.ekler),
  };
}

/** Form değerlerini dilekçede görünecek biçime çevirir (tarih → GG.AA.YYYY, adliye → BÜYÜK HARF). */
export function degerleriBicimle(d, ham) {
  const v = {};
  for (const a of d.alanlar) {
    const x = (ham[a.id] ?? '').trim();
    if (a.tip === 'date') v[a.id] = tarihTr(x);
    else if (a.id === 'adliye') v[a.id] = x.toLocaleUpperCase('tr-TR');
    else v[a.id] = x;
  }
  return v;
}
