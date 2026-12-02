// "Son otomatik denetim" tarihi: bekçinin (scripts/bekci.mjs) her denetimi değişiklik bulmadan en son ne zaman
// tamamladığı. Veri: src/data/denetim.json (iş akışı yazar: scripts/denetim-tarihi.mjs). Saf fonksiyonlar: footer'daki
// satır build sırasında HTML'e gömülür (src/render/kabuk.js); sayfa çalışırken hiçbir istek yapılmaz.
//
// Bu tarih, Nasıl Yapılır? sayfasındaki "Son kontrol" tarihiyle (içeriğin bir insan tarafından gözden geçirildiği
// tarih) aynı şey değildir.

export const DENETIM_ADLARI = ['mevzuat', 'adliye', 'tapu'];

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** "2027-01-03" → { yil: 2027, ay: 1, gun: 3 }; geçerli bir takvim günü değilse null */
export function tarihCoz(s) {
  const m = typeof s === 'string' ? s.match(/^(\d{4})-(\d{2})-(\d{2})$/) : null;
  if (!m) return null;
  const [yil, ay, gun] = m.slice(1).map(Number);
  const d = new Date(Date.UTC(yil, ay - 1, gun));
  return d.getUTCFullYear() === yil && d.getUTCMonth() === ay - 1 && d.getUTCDate() === gun ? { yil, ay, gun } : null;
}

// Sayının okunuşundaki son kelimeye göre bulunma eki: 2026 "yirmi altı" → 'da, 2027 "yirmi yedi" → 'de, 2033 "otuz üç" → 'te
const BIRLER = ['', 'de', 'de', 'te', 'te', 'te', 'da', 'de', 'de', 'da']; // bir, iki, üç, dört, beş, altı, yedi, sekiz, dokuz
const ONLAR = ['', 'da', 'de', 'da', 'ta', 'de', 'ta', 'te', 'de', 'da']; // on, yirmi, otuz, kırk, elli, altmış, yetmiş, seksen, doksan

/** Yılın bulunma eki, kesme işaretiyle: 2027 → "'de" */
export function yilEki(yil) {
  const ek = BIRLER[yil % 10] || ONLAR[Math.floor(yil / 10) % 10] || 'de'; // yüz ve bin de "-de" alır
  return `'${ek}`;
}

/** "2027-01-03" → "3 Ocak 2027" */
export function tarihYaz(s) {
  const t = tarihCoz(s);
  return t ? `${t.gun} ${AYLAR[t.ay - 1]} ${t.yil}` : null;
}

/** Üç denetimin en eskisi; biri bile eksik veya geçersizse null (o denetim için tarih söylenemez) */
export function sonDenetimTarihi(denetim) {
  const tarihler = DENETIM_ADLARI.map((ad) => denetim?.[ad]);
  if (!tarihler.every((t) => tarihCoz(t))) return null;
  return tarihler.sort()[0];
}

/** Footer satırı: "Mevzuat, adliye ve tapu bilgileri en son 3 Ocak 2027'de otomatik olarak denetlendi." Tarih yoksa boş. */
export function denetimCumlesi(denetim) {
  const t = sonDenetimTarihi(denetim);
  return t ? `Mevzuat, adliye ve tapu bilgileri en son ${tarihYaz(t)}${yilEki(tarihCoz(t).yil)} otomatik olarak denetlendi.` : '';
}
