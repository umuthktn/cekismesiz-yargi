// Tarayıcı testleri (Playwright): npm run test:e2e. Testler tests/e2e/*.e2e.js; Vitest bunları çalıştırmaz.
// Sunucu: üretim build'i + vite preview. Böylece sitenin yayına çıkacak hâli denenir.
// Projeler: Chromium masaüstü ve mobil her senaryoyu çalıştırır; WebKit (iPhone Safari) yalnızca @temel etiketli
// akışları çalıştırır.
import { defineConfig, devices } from '@playwright/test';

const PORT = 4174; // npm run preview'ın varsayılanı (4173) elle açılan önizlemeyle çakışmasın
const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.e2e.js',
  fullyParallel: true,
  forbidOnly: CI,
  retries: 0, // kararsız test yeniden denemeyle gizlenmesin
  workers: CI ? 4 : undefined,
  timeout: 30_000,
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
    { name: 'webkit-iphone', use: { ...devices['iPhone 14'] }, grep: /@temel/ },
  ],
  webServer: {
    command: `npm run build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}/index.html`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
