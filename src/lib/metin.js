// Metin ve HTML yardımcıları

/** Kullanıcıdan gelen metni HTML'e güvenle yerleştirmek için kaçış uygular. */
export function kacis(metin) {
  return String(metin ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Türkçe kurallarına göre baş harfleri büyütür (i → İ, ı → I). */
export function basHarfBuyuk(metin) {
  return String(metin).replace(/\S+/g, (k) => k.charAt(0).toLocaleUpperCase('tr-TR') + k.slice(1).toLocaleLowerCase('tr-TR'));
}

/** Google Haritalar arama bağlantısı üretir (adres uydurmamak için). */
export function haritaLinki(sorgu) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sorgu)}`;
}

/** "2026-11-19" → "19.11.2026" */
export function tarihTr(iso) {
  if (!iso) return '';
  const [y, a, g] = iso.split('-');
  return y && a && g ? `${g}.${a}.${y}` : iso;
}

/**
 * Şablondaki {anahtar} yer tutucularını doldurur.
 * Değerler HTML kaçışından geçirilir; boş değerler için `bos(anahtar)` çağrılır.
 */
export function sablonDoldur(sablon, degerler, bos = (k) => `[${k}]`) {
  return sablon.replace(/\{(\w+)\}/g, (_, k) => {
    const d = degerler[k];
    return d === undefined || d === '' ? bos(k) : kacis(d);
  });
}
