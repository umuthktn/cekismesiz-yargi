// Dilekçe verisindeki koşullar (islemler.json): satır koşulu ("kosul"), koşullu zorunluluk ("gerekliEger"),
// alan gizleme ("gizleEger"). Tek yerde değerlendirilir; model, doğrulama ve sayfa aynı kuralı kullanır.
//
// Biçimler:
//   { alan, deger }        → alanın değeri bu seçenekse
//   { alan, degerler: [] } → alanın değeri bu seçeneklerden biriyse
//   { alan, dolu: true }   → alan doluysa (ör. önerilen vasinin adı yazıldıysa T.C. no da zorunlu)
//   { alan, bos: true }    → henüz seçim yapılmamışsa (ör. sebep seçilmeden önceki genel metin; boş formda da bu yazılır)

/** Koşul bu değerlerle sağlanıyor mu? Koşul yoksa true. */
export function kosulSaglaniyor(kosul, degerler) {
  if (!kosul) return true;
  const v = degerler[kosul.alan];
  if (kosul.dolu) return typeof v === 'string' && v.trim() !== '';
  if (kosul.bos) return !(typeof v === 'string' && v.trim() !== '');
  if (Array.isArray(kosul.degerler)) return kosul.degerler.includes(v);
  return v === kosul.deger;
}

/** Koşuldaki seçenek değerleri (veri testinde seçeneklerin gerçekten var olduğunu denetlemek için) */
export const kosulDegerleri = (kosul) => (kosul.dolu || kosul.bos ? [] : (kosul.degerler ?? [kosul.deger]));

/** Alan, şu anki seçimlere göre formda gizli mi? Gizli alan doldurulmaz, denetlenmez ve dilekçeye girmez. */
export const alanGizliMi = (alan, degerler) => Boolean(alan.gizleEger) && kosulSaglaniyor(alan.gizleEger, degerler);

/** Gizli alanların değerini boşaltır (gizli alanın eski değeri dilekçeye taşınmasın) */
export function gorunurDegerler(alanlar, degerler) {
  const v = { ...degerler };
  for (const a of alanlar) if (alanGizliMi(a, degerler)) v[a.id] = '';
  return v;
}
