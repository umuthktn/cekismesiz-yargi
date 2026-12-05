// Tarayıcı testleri (Playwright): npm run test:e2e. Testler tests/e2e/*.e2e.js; Vitest bunları çalıştırmaz.
// Sunucu: üretim build'i (dist) + vite preview, yani sitenin yayına çıkacak hâli; test kapısı yok (tests/e2e/ayarlar.js).
// İstatistik yalnızca sitenin kendi alan adında sayar: "Anlaşılır mıydı?" satırı ve sayım istekleri, sitenin adresi ağ
// yakalamayla bu sunucuya yönlendirilerek denenir.
// Projeler: Chromium masaüstü ve mobil ile Firefox masaüstü her senaryoyu çalıştırır (sayfa geçişi testleri yalnızca
// Chromium'da: Firefox belgeler arası geçişi desteklemiyor, sayfa normal açılır); WebKit (iPhone Safari) yalnızca @temel
// etiketli akışları çalıştırır. "chromium-csp": vercel.json'daki güvenlik başlıklarını, CSP'yi Report-Only yerine ZORUNLU
// modda uygulayarak @temel akışları ve @csp etiketli testleri (sayfa geçişi, Yazdır, CSP'nin gerçekten uygulandığı)
// çalıştırır; her testte securitypolicyviolation olayı ve konsolda CSP hatası yok (tests/e2e/yardimci.js).
import { defineConfig, devices } from '@playwright/test';
import { PORT } from './tests/e2e/ayarlar.js';

const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.e2e.js',
  fullyParallel: true,
  forbidOnly: CI,
  retries: 0, // kararsız test yeniden denemeyle gizlenmesin
  // Dilekçe testleri her biri birkaç PDF üretir; çok sayıda paralel tarayıcı yük altındaki makinede zaman aşımına düşürüyordu.
  // Sınırlı işçi ve geniş zaman aşımı, sonucu makinenin o anki yükünden bağımsız tutar (kararsız test olmasın).
  workers: CI ? 4 : 6,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  outputDir: 'test-results',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium-masaustu', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'chromium-mobil', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
    { name: 'firefox-masaustu', use: { ...devices['Desktop Firefox'], viewport: { width: 1280, height: 800 } } },
    { name: 'webkit-iphone', use: { ...devices['iPhone 14'] }, grep: /@temel/ },
    { name: 'chromium-csp', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, cspZorunlu: true }, grep: /@temel|@csp/ },
  ],
  webServer: {
    command: `npm run build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}/index.html`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
