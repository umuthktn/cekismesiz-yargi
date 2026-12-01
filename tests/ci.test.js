// CI iş akışı (.github/workflows/testler.yml): yalnızca okuma izni, Node sürümü .nvmrc'den, adımların sırası.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const yml = readFileSync('.github/workflows/testler.yml', 'utf8').replace(/\r\n/g, '\n');

describe('CI iş akışı (testler.yml)', () => {
  it('main\'e push ve pull request; yalnızca okuma izni; yalnızca GitHub\'ın kendi action\'ları', () => {
    expect(yml).toMatch(/^on:\n {2}push:\n {4}branches: \[main\]\n {2}pull_request:\n\npermissions:\n {2}contents: read\n\n/m);
    expect(yml.match(/permissions:/g)).toHaveLength(1);
    expect(yml).not.toMatch(/secrets\.|\$\{\{/);
    expect([...yml.matchAll(/uses: (\S+)/g)].map((m) => m[1])).toEqual(['actions/checkout@v7', 'actions/setup-node@v7']);
  });

  it('Node sürümü .nvmrc\'den okunur; npm önbelleği açık', () => {
    expect(readFileSync('.nvmrc', 'utf8').trim()).toMatch(/^\d+\.\d+\.\d+$/);
    expect(yml).toMatch(/^ {10}node-version-file: \.nvmrc\n {10}cache: npm$/m);
    expect(yml).not.toContain('node-version:');
  });

  it('adımların sırası: npm ci, testler, build, ağsız üreticiler, git diff', () => {
    const komutlar = yml.split('\n').map((s) => s.trim().replace(/^run: /, '')).filter((s) => /^(npm|node|git) /.test(s));
    expect(komutlar).toEqual(['npm ci', 'npm test', 'npm run build', 'npm run veri:il-ilce', 'npm run veri:adliye', 'npm run veri:tapu', 'npm run veri:ikon', 'npm run veri:font', 'node scripts/mevzuat-al.mjs --yalniz-alinti', 'git diff --exit-code']);
    const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
    for (const k of komutlar) if (k.startsWith('npm run ')) expect(scripts).toHaveProperty([k.slice(8)]);
  });
});
