// Tarayıcı testlerinin sunucu ayarları (playwright.config.js ve testler ortak kullanır).
// Üretim build'i: dist, istatistik kapalı (sitenin gerçek ayarı).
// İstatistik açık build: dist-e2e. Yalnızca deneme alan adında sayım açıktır (E2E_ISTATISTIK_ALAN_ADI, vite.config.js);
// testler bu adı ağ yakalamayla yerel sunucuya yönlendirir. Gerçek GoatCounter'a hiçbir istek gitmez (testte yakalanır).
export const PORT = 4174;
export const ISTATISTIK_PORT = 4176;
export const DENEME_ALAN_ADI = 'rehber.example'; // .example, alan adları için ayrılmış; gerçek bir siteye gitmez
