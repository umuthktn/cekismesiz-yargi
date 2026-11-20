// Form doğrulama yardımcıları (saf fonksiyonlar, birim testleri: tests/dogrulama.test.js)

/**
 * T.C. kimlik numarası algoritma kontrolü.
 * Kurallar: 11 hane, ilk hane 0 olamaz,
 * 10. hane = ((1,3,5,7,9. hanelerin toplamı) * 7 − (2,4,6,8. hanelerin toplamı)) mod 10,
 * 11. hane = (ilk 10 hanenin toplamı) mod 10.
 * Not: Algoritmaya uyması numaranın gerçekten var olduğunu göstermez.
 */
export function tcGecerliMi(tc) {
  if (!/^[1-9]\d{10}$/.test(tc)) return false;
  const h = [...tc].map(Number);
  const tek = h[0] + h[2] + h[4] + h[6] + h[8];
  const cift = h[1] + h[3] + h[5] + h[7];
  const onuncu = (((tek * 7 - cift) % 10) + 10) % 10;
  const onbirinci = h.slice(0, 10).reduce((a, b) => a + b, 0) % 10;
  return h[9] === onuncu && h[10] === onbirinci;
}

/** "YYYY-AA-GG" biçimindeki doğum tarihine göre tam yaş. */
export function yasHesapla(dogumIso, bugun = new Date()) {
  const [y, a, g] = dogumIso.split('-').map(Number);
  let yas = bugun.getFullYear() - y;
  const ay = bugun.getMonth() + 1;
  if (ay < a || (ay === a && bugun.getDate() < g)) yas -= 1;
  return yas;
}

/** Tarih bugünden sonra mı? */
export function gelecekteMi(iso, bugun = new Date()) {
  const bugunIso = `${bugun.getFullYear()}-${String(bugun.getMonth() + 1).padStart(2, '0')}-${String(bugun.getDate()).padStart(2, '0')}`;
  return iso > bugunIso;
}

/** Tarihe takvim olarak `ay` ay ekler ("2026-01-31" + 1 ay → 2026-02-28 gibi ay sonuna sabitlenir). */
export function ayEkle(iso, ay) {
  const [y, a, g] = iso.split('-').map(Number);
  const hedef = new Date(y, a - 1 + ay, 1);
  const sonGun = new Date(hedef.getFullYear(), hedef.getMonth() + 1, 0).getDate();
  hedef.setDate(Math.min(g, sonGun));
  return hedef;
}

/**
 * Tek bir alanın değerini, JSON'daki alan tanımına göre denetler.
 * Hata yoksa null, varsa kullanıcıya gösterilecek mesajı döner.
 */
export function alanDenetle(alan, deger, bugun = new Date()) {
  const v = deger.trim();
  if (!v) return alan.istege ? null : `${alan.etiket} boş bırakıldı.`;
  if (alan.tip === 'tc' && !tcGecerliMi(v)) return `${alan.etiket} geçerli görünmüyor (11 hane ve doğrulama kuralına uymalı).`;
  if (alan.tip === 'date') {
    if (gelecekteMi(v, bugun)) return `${alan.etiket} ileri bir tarih olamaz.`;
    // Kaba bir süre uyarısıdır, kesin hesap değildir: sürenin başlangıcı ve tatil kuralları kişiye göre değişebilir
    if (alan.sureUyarisi && bugun > ayEkle(v, alan.sureUyarisi.ay)) return alan.sureUyarisi.mesaj;
    if (alan.yasKurali) {
      const yas = yasHesapla(v, bugun);
      const k = alan.yasKurali;
      if (yas < k.min) return k.altMesaj;
      if (yas >= k.ustSinir) return k.ustMesaj;
    }
  }
  return null;
}

/**
 * Alanlar arası çelişki denetimi: bir seçenek, başka bir alanın belirli değeriyle birlikte seçilemiyorsa
 * (ör. eş vefat ettiyse "eşle yeniden evlenme" sebebi) mesaj döndürür.
 */
export function celiskiDenetle(alan, degerler) {
  const c = alan.celiski;
  if (!c) return null;
  return degerler[alan.id] === c.secenek && degerler[c.alan] === c.deger ? c.mesaj : null;
}
