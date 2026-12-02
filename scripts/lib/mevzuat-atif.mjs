// islemler.json'daki kanun maddesi atıflarını bulur ve madde numaralarına çözer. Kaynak testi
// (tests/mevzuat-kaynak.test.js) ve mevzuat bekçisi (scripts/lib/mevzuat-bekci.mjs) aynı kodu kullanır.
//
// İki tür atıf vardır:
//   - yapısal: { kanun: "TMK", madde: "m. 605–610" } (kaynaklar, sikHatalar → dayanak)
//   - metin içi: "(TMK m. 598)", "4787 sayılı Kanun m. 2 ve 4", dilekçedeki hukuki nedenler vb.
// Çözülemeyen bir atıf sessizce atlanmaz; hata verir.

const HARFLER = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';

/**
 * Madde atfını madde numaralarına çevirir.
 *   "m. 598" → ["598"]; "m. 382–384" → ["382","383","384"]; "m. 71/A–71/C" → ["71/A","71/B","71/C"];
 *   "m. 382/2-a-4" → ["382"] (fıkra ve bent atılır); "m. 2, 4" ve "m. 2 ve 4" → ["2","4"]
 * Aralık yalnızca uzun tire (–) ile yazılır; kısa tire fıkra/bent ayıracıdır.
 */
export function atifMaddeleri(madde) {
  const govde = madde.replace(/^m\.\s*/, '');
  const coz = () => {
    throw new Error(`Çözülemeyen madde atfı: "${madde}"`);
  };
  const sonuc = [];
  for (const parca of govde.split(/\s*(?:,|\bve\b)\s*/).filter(Boolean)) {
    const uclar = parca.split('–').map((u) => u.trim().match(/^(\d+)(?:\/([A-ZÇĞİÖŞÜ])(?!\p{L}))?/u) ?? coz());
    if (uclar.length > 2) coz();
    const [[, basNo, basHarf], son] = uclar;
    if (!son) {
      sonuc.push(basNo + (basHarf ? `/${basHarf}` : ''));
      continue;
    }
    const [, sonNo, sonHarf] = son;
    if (!basHarf && !sonHarf && Number(basNo) < Number(sonNo)) {
      for (let n = Number(basNo); n <= Number(sonNo); n++) sonuc.push(String(n));
    } else if (basHarf && sonHarf && basNo === sonNo && HARFLER.indexOf(basHarf) < HARFLER.indexOf(sonHarf)) {
      for (const h of HARFLER.slice(HARFLER.indexOf(basHarf), HARFLER.indexOf(sonHarf) + 1)) sonuc.push(`${basNo}/${h}`);
    } else coz();
  }
  return sonuc.length ? sonuc : coz();
}

const kacis = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/** Metinde kanunun geçebileceği adlar: "TMK", "Türk Medeni Kanunu", "4721 sayılı Kanun", ... → kanun anahtarı */
function kanunAdlari(mevzuat) {
  const adlar = new Map();
  for (const [anahtar, m] of Object.entries(mevzuat)) {
    const parcali = m.ad.match(/^(\d+) sayılı (.+)$/);
    const ad = (parcali?.[2] ?? m.ad).replace(/\s*\([^)]*\)$/, ''); // "Tapu Sicili Tüzüğü (2013/5150)" → "Tapu Sicili Tüzüğü"
    for (const a of [anahtar, m.kisa, m.ad, ad, parcali && `${parcali[1]} sayılı Kanun`]) if (a) adlar.set(a, anahtar);
  }
  return adlar;
}

// Tek madde: 382, 382/2-a-4, 71/A, 757–764, 778 (bono)
const MADDE = String.raw`\d+(?:\/[A-ZÇĞİÖŞÜ](?!\p{L}))?(?:\/\d+)?(?:-[a-zçğıöşü\d]+)*(?:\s*–\s*\d+(?:\/[A-ZÇĞİÖŞÜ](?!\p{L}))?)?(?:\s*\([^),]*\))?`;
// Virgül veya "ve" ile gelen sonraki sayı yalnızca madde numarası gibi duruyorsa listeye alınır:
// "m. 407, 2/3/2024 tarihli" ve "m. 4, 4787 sayılı Kanun" örneklerinde liste 407 ve 4'te biter.
const DEVAM = String.raw`(?:,\s*|\s+ve\s+)(?!\d+\/\d+\/\d{4})${MADDE}(?=\s*(?:[,;.:)’'"”]|ve(?!\p{L})|$))`;

/** Metin içindeki atıflar: [{ kanun, madde: "m. 382, 383" }]. Kanunu belirlenemeyen atıf için hata verir. */
export function metindekiAtiflar(metin, mevzuat) {
  const duz = metin.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  const adlar = kanunAdlari(mevzuat);
  const bilinen = [...adlar.keys()].sort((a, b) => b.length - a.length).map(kacis);
  // Sırayla: bilinen kanun adı, listede olmayan bir kanun numarası, madde atfı
  const tara = new RegExp(String.raw`(?<![\p{L}\d])(?:(?<ad>${bilinen.join('|')})(?=\p{Ll}*(?![\p{L}\d]))|(?<baska>\d{3,5}) sayılı|m\.\s*(?<liste>${MADDE}(?:${DEVAM})*))`, 'gu');
  const atiflar = [];
  let kanun = null;
  for (const m of duz.matchAll(tara)) {
    if (m.groups.ad) kanun = adlar.get(m.groups.ad);
    else if (m.groups.baska) kanun = null;
    else {
      const onceki = duz.slice(0, m.index).trimEnd();
      const sonKelime = onceki.match(/[\p{L}\d’']+$/u)?.[0] ?? '';
      // Kanun adı yazılmadan gelen "m. 764" bir önceki kanunundur; ama önünde tanımadığımız bir ad varsa ("Anayasa m. 41") değildir
      const adBitisik = [...adlar.keys()].some((a) => onceki.endsWith(a));
      if (!kanun || (!adBitisik && /^\p{Lu}/u.test(sonKelime))) {
        throw new Error(`Hangi kanuna ait olduğu çözülemeyen atıf: "…${duz.slice(Math.max(0, m.index - 40), m.index + 30)}…"`);
      }
      atiflar.push({ kanun, madde: `m. ${m.groups.liste}` });
    }
  }
  return atiflar;
}

// Seçim koşulları (ör. "akıl hastalığı… (TMK m. 405)") seçenek metninin kopyasıdır; ayrıca gösterilmez
const ATLANAN = new Set(['kosul', 'gizleEger', 'gerekliEger']);

const DILEKCE_BOLUMU = { konu: 'KONU', aciklamalar: 'AÇIKLAMALAR', deliller: 'DELİLLER', hukukiNedenler: 'HUKUKİ NEDENLER', sonuc: 'SONUÇ VE İSTEM', ekler: 'EKLER', not: 'sayfa notu' };

/** Verideki yolu (["islemler", 0, "dilekce", "konu"]) okunur yere çevirir: { islem, kimlik, bolum } */
function yer(veri, yol) {
  const [ust, n, alan, alt, sira] = yol;
  if (ust === 'genel') return { islem: 'Genel Bilgiler', kimlik: 'genel', bolum: n === 'kaynaklar' ? 'Prosedür (kaynak listesi)' : 'Prosedür' };
  if (ust === 'sss') return { islem: 'Sıkça Sorulan Sorular', kimlik: 'sss', bolum: veri.sss[n].soru };
  if (ust === 'sihirbaz') return { islem: 'İşlem Bul', kimlik: 'sihirbaz', bolum: yol.slice(1, 3).join(' → ') };
  if (ust === 'uyap') return { islem: 'Online başvuru kutusu (UYAP)', kimlik: 'uyap', bolum: n === 'kaynaklar' ? 'Başvuru yeri (kaynak)' : 'Başvuru yeri' };
  if (ust !== 'islemler') return { islem: ust, kimlik: ust, bolum: yol.slice(1).join(' → ') };
  const i = veri.islemler[n];
  const bolum = {
    prosedur: () => (alt === 'kaynaklar' ? 'Prosedür (kaynak listesi)' : 'Prosedür'),
    sikHatalar: () => `Dikkat: “${i.sikHatalar[alt].baslik}”`,
    basvuru: () => 'Başvuru yeri',
    belgeler: () => 'Belgeler',
    dilekce: () => `Dilekçe: ${alt === 'alanlar' ? `“${i.dilekce.alanlar[sira].etiket}” alanı` : (DILEKCE_BOLUMU[alt] ?? alt)}`,
  }[alan];
  return { islem: i.kisaBaslik, kimlik: i.id, bolum: bolum ? bolum() : alan };
}

/**
 * Verideki BÜTÜN madde atıfları. Her öğe: { kanun, madde: "m. 403–415", maddeler: ["403", ...], islem, kimlik, bolum }.
 * Aynı yerde aynı atıf bir kez döner.
 */
export function atiflariTopla(veri) {
  const sonuc = new Map();
  const ekle = (a, yol) => {
    const y = yer(veri, yol);
    const anahtar = [a.kanun, a.madde, y.kimlik, y.bolum].join('|');
    if (!sonuc.has(anahtar)) sonuc.set(anahtar, { kanun: a.kanun, madde: a.madde, maddeler: atifMaddeleri(a.madde), ...y });
  };
  const gez = (deger, yol) => {
    if (typeof deger === 'string') {
      for (const a of metindekiAtiflar(deger, veri.mevzuat)) ekle(a, yol);
    } else if (deger && typeof deger === 'object') {
      if (typeof deger.kanun === 'string' && typeof deger.madde === 'string') ekle(deger, yol);
      else for (const [k, d] of Object.entries(deger)) if (!ATLANAN.has(k)) gez(d, [...yol, Array.isArray(deger) ? Number(k) : k]);
    }
  };
  for (const [k, d] of Object.entries(veri)) if (k !== 'mevzuat') gez(d, [k]);
  return [...sonuc.values()];
}
