// Form doğrulama yardımcıları (saf fonksiyonlar, birim testleri: tests/dogrulama.test.js)
import { kosulSaglaniyor } from './kosul.js';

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

/** "2026-01-31" + 300 gün → Date (yerel saat, gün başı) */
export function gunEkle(iso, gun) {
  const [y, a, g] = iso.split('-').map(Number);
  return new Date(y, a - 1, g + gun);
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
    // Vade veya çek keşide tarihi gibi alanlar ileri bir tarih olabilir (ileriOlabilir)
    if (!alan.ileriOlabilir && gelecekteMi(v, bugun)) return `${alan.etiket} ileri bir tarih olamaz.`;
    // Kaba bir süre uyarısıdır, kesin hesap değildir: sürenin başlangıcı ve tatil kuralları kişiye göre değişebilir
    if (alan.sureUyarisi && bugun > ayEkle(v, alan.sureUyarisi.ay)) return alan.sureUyarisi.mesaj;
    // Bir süre zaten dolmuşsa başvuruya gerek kalmaz (ör. 300 günlük bekleme süresi)
    if (alan.sureDoldu && bugun >= gunEkle(v, alan.sureDoldu.gun)) return alan.sureDoldu.mesaj;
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

/**
 * Alan şu anki seçimlere göre isteğe bağlı mı? "gerekliEger" koşulu sağlanınca (ör. tapu dilekçesinde
 * "taşınmazın maliki olan kişinin mirasçısı" seçilince malik adı) isteğe bağlı alan zorunlu olur.
 * Etiketteki "(isteğe bağlı)" ve aria-required buna göre güncellenir (src/pages/dilekce.js).
 */
export function istegeBagliMi(alan, degerler) {
  if (!alan.istege) return false;
  const g = alan.gerekliEger;
  return !(g && kosulSaglaniyor(g, degerler));
}

/** "2020-03-15" + n yıl → Date (29 Şubat, artık olmayan yılda 28 Şubat olur) */
export function yilEkle(iso, yil) {
  return ayEkle(iso, yil * 12);
}

/**
 * "En az şu kadar zaman geçmiş olmalı" kuralı (ör. gaiplik: ölüm tehlikesinin üzerinden en az 1 yıl, son haberin
 * üzerinden en az 5 yıl; TMK m. 33). Kural seçime bağlı olabilir:
 *   "enAzGecmis": [{ "kosul": { "alan", "deger" }, "yil": 1, "mesaj": "..." }, ...]
 * Süre dolmadıysa mesaj döner. Bu kural engelleyicidir: süre dolmadan dilekçe (PDF) hazırlanmaz.
 */
export function enAzGecmisDenetle(alan, degerler, bugun = new Date()) {
  const v = (degerler[alan.id] ?? '').trim();
  if (!v || !alan.enAzGecmis) return null;
  for (const k of [].concat(alan.enAzGecmis)) {
    if (!kosulSaglaniyor(k.kosul, degerler)) continue;
    if (yilEkle(v, k.yil) > bugun) return k.mesaj;
  }
  return null;
}

/**
 * Alanlar arası tüm denetimler (alanın kendi değeri geçerliyse çalışır):
 *  - celiski: birlikte seçilemeyen seçenekler
 *  - oncesiOlamaz: bu tarih, başka bir tarih alanından önce olamaz (ör. ölümü öğrenme < ölüm tarihi)
 *  - aynı T.C. kimlik numarasının iki farklı kişi alanına yazılması
 */
export function alanlarArasiDenetle(alan, alanlar, degerler, bugun = new Date()) {
  const v = (degerler[alan.id] ?? '').trim();
  const g = alan.gerekliEger;
  if (!v && g && kosulSaglaniyor(g, degerler)) return g.mesaj;
  if (!v) return null;
  const sure = enAzGecmisDenetle(alan, degerler, bugun);
  if (sure) return sure;
  const celiski = celiskiDenetle(alan, degerler);
  if (celiski) return celiski;
  const o = alan.oncesiOlamaz;
  if (o && degerler[o.alan] && v < degerler[o.alan]) return o.mesaj;
  if (alan.tip === 'tc') {
    // ayniOlabilir: aynı kişi olabilecek alanlar (ör. talep eden kendini vasi olarak önerebilir)
    const serbest = (x) => alan.ayniOlabilir?.includes(x.id) || x.ayniOlabilir?.includes(alan.id);
    const once = alanlar.slice(0, alanlar.indexOf(alan)).find((x) => x.tip === 'tc' && !serbest(x) && (degerler[x.id] ?? '').trim() === v);
    if (once) return `${alan.etiket}, ${once.etiket} ile aynı olamaz; iki farklı kişinin numarası yazılmalı.`;
  }
  return null;
}
