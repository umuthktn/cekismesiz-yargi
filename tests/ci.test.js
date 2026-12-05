// CI iş akışı (.github/workflows/testler.yml): yalnızca okuma izni, Node sürümü .nvmrc'den, adımların sırası.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const yml = readFileSync('.github/workflows/testler.yml', 'utf8').replace(/\r\n/g, '\n');

describe('CI iş akışı (testler.yml)', () => {
  it('main\'e push ve pull request; yalnızca okuma izni; yalnızca GitHub\'ın kendi action\'ları', () => {
    expect(yml).toMatch(/^on:\n {2}push:\n {4}branches: \[main\]\n {2}pull_request:\n\npermissions:\n {2}contents: read\n\n/m);
    expect(yml.match(/permissions:/g)).toHaveLength(1);
    expect(yml).not.toMatch(/secrets\.|\$\{\{/);
    expect([...yml.matchAll(/uses: (\S+)/g)].map((m) => m[1])).toEqual(['actions/checkout@v7', 'actions/setup-node@v7', 'actions/upload-artifact@v7']);
  });

  it('Node sürümü .nvmrc\'den okunur; npm önbelleği açık', () => {
    expect(readFileSync('.nvmrc', 'utf8').trim()).toMatch(/^\d+\.\d+\.\d+$/);
    expect(yml).toMatch(/^ {10}node-version-file: \.nvmrc\n {10}cache: npm$/m);
    expect(yml).not.toContain('node-version:');
  });

  it('adımların sırası: npm ci, testler, build, tarayıcı testleri, ağsız üreticiler, git diff', () => {
    const komutlar = yml.split('\n').map((s) => s.trim().replace(/^run: /, '')).filter((s) => /^(npm|npx|node|git) /.test(s));
    expect(komutlar).toEqual(['npm ci', 'npm test', 'npm run build', 'npx playwright install --with-deps chromium firefox webkit', 'npm run test:e2e', 'npm run veri:il-ilce', 'npm run veri:adliye', 'npm run veri:tapu', 'npm run veri:ikon', 'npm run veri:font', 'node scripts/mevzuat-al.mjs --yalniz-alinti', 'git diff --exit-code']);
    const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
    for (const k of komutlar) if (k.startsWith('npm run ')) expect(scripts).toHaveProperty([k.slice(8)]);
  });
});

describe('tarayıcı testleri (Playwright)', () => {
  const yml = readFileSync('.github/workflows/testler.yml', 'utf8').replace(/\r\n/g, '\n');
  const ayar = readFileSync('playwright.config.js', 'utf8');

  it('hata olursa rapor yüklenir; yalnızca gereken tarayıcılar kurulur', () => {
    expect(yml).toMatch(/- name: Playwright raporu\n {8}if: failure\(\)\n {8}uses: actions\/upload-artifact@v7/);
    expect(yml).toContain('playwright-report/');
    for (const p of ['chromium-masaustu', 'chromium-mobil', 'firefox-masaustu', 'webkit-iphone', 'chromium-csp']) expect(ayar).toContain(`name: '${p}'`);
    // Kurulan tarayıcılar, projelerin kullandığı tarayıcıların tamamı
    const kurulan = yml.match(/npx playwright install --with-deps ([a-z ]+)/)[1].split(' ').sort();
    const kullanilan = [...new Set([...ayar.matchAll(/name: '([a-z]+)-/g)].map((m) => m[1]))].sort();
    expect(kurulan).toEqual(kullanilan);
  });

  it('Firefox masaüstü bütün senaryoları çalıştırır; WebKit yalnızca @temel akışları', () => {
    const satir = (ad) => ayar.split('\n').find((s) => s.includes(`name: '${ad}'`));
    expect(satir('firefox-masaustu')).toContain("...devices['Desktop Firefox']");
    expect(satir('firefox-masaustu')).not.toContain('grep');
    expect(satir('webkit-iphone')).toContain('grep: /@temel/');
    // CSP doğrulaması: vercel.json'daki politika zorunlu modda, @temel akışlar ve @csp etiketli testler
    expect(satir('chromium-csp')).toContain('cspZorunlu: true');
    expect(satir('chromium-csp')).toContain('grep: /@temel|@csp/');
  });

  it('kararsız test gizlenmez (yeniden deneme yok); Vitest e2e dosyalarını çalıştırmaz', () => {
    expect(ayar).toMatch(/retries: 0/);
    expect(ayar).toContain("testMatch: '**/*.e2e.js'");
    expect(readdirSync('tests/e2e').filter((f) => /\.(test|spec)\.[cm]?js$/.test(f))).toEqual([]);
  });
});

describe('Dependabot (.github/dependabot.yml)', () => {
  const d = readFileSync('.github/dependabot.yml', 'utf8').replace(/\r\n/g, '\n');
  const bolumler = d.split(/\n(?=  - package-ecosystem: )/).slice(1);

  it('npm ve GitHub Actions ayda bir; küçük güncellemeler gruplu; açık PR sınırlı; yeni sürüm 14 gün beklenir', () => {
    expect(d).toMatch(/^version: 2$/m);
    expect(bolumler.map((b) => b.match(/package-ecosystem: (\S+)/)[1])).toEqual(['npm', 'github-actions']);
    for (const b of bolumler) {
      expect(b).toContain('directory: /');
      expect(b).toMatch(/schedule:\n {6}interval: monthly/);
      expect(Number(b.match(/open-pull-requests-limit: (\d+)/)[1])).toBeLessThanOrEqual(3);
      expect(b).toMatch(/cooldown:\n {6}default-days: 14/);
      expect(b).toMatch(/groups:\n {6}[a-z]+-[a-z]+:\n {8}patterns: \['\*'\]\n {8}update-types: \[minor, patch\]/);
    }
  });

  it('Dependabot PR\'larında testler çalışır (testler.yml pull_request ile tetiklenir, gizli anahtar gerekmez)', () => {
    expect(yml).toMatch(/^ {2}pull_request:$/m);
    expect(yml).not.toContain('secrets.');
  });
});
