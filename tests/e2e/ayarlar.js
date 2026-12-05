// Tarayıcı testlerinin sunucu ayarı (playwright.config.js ve testler ortak kullanır): üretim build'i (dist) + vite preview.
// İstatistik bu build'de sitenin gerçek ayarıyla açıktır ama yalnızca SITE.adres'in alan adında sayar; testlerin açtığı
// yerel adreste (127.0.0.1) sayım yoktur. Sayımın açık olduğu hâl, sitenin adresi ağ yakalamayla bu sunucuya
// yönlendirilerek denenir (tests/e2e/yardimci.js → istatistikAcikAc); gerçek siteye ve GoatCounter'a hiçbir istek gitmez.
export const PORT = 4174;
