// Bekçi (scripts/bekci.mjs): üç denetimin birlikte çalışması, komut satırı, indirme kuralları ve GitHub Actions iş
// akışı. Denetimlerin kendi testleri: mevzuat-bekci, adliye-bekci, tapu-bekci. Ağ kullanmaz.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { DENETIMLER, bekcileriCalistir } from '../scripts/lib/bekci.mjs';
import { CIKIS, basKisim, hataSonucu, md } from '../scripts/lib/bekci-rapor.mjs';
import { KULLANICI_ARACI, sayfaAl } from '../scripts/lib/indir.mjs';

const SIMDI = new Date('2026-12-03T05:23:00Z');
const denetim = (ad, sonuc, govde = '## Ayrıntı\n\n- satır') => ({
  ad,
  baslik: `${ad} raporu`,
  calistir: vi.fn(async () =>
    sonuc === 'hata'
      ? hataSonucu([`${ad}: HTTP 503`], SIMDI, `${ad} raporu`)
      : { sonuc, cikis: CIKIS[sonuc], rapor: [...basKisim(sonuc, SIMDI, `${ad} raporu`), '**Özet:** x', '', govde, ''].join('\n'), ozet: `${ad} özeti`, satirlar: [], hatalar: [] },
  ),
});
const patlayan = (ad) => ({ ad, baslik: `${ad} raporu`, calistir: vi.fn(async () => { throw new Error('Cannot find package \'pdfjs-dist\''); }) });
const calistir = (denetimler, ek) => bekcileriCalistir({ denetimler, kok: '.', simdi: SIMDI, ...ek });

describe('üç denetim birlikte', () => {
  it('denetimler: mevzuat, adliye, tapu', () => {
    expect(Object.keys(DENETIMLER)).toEqual(['mevzuat', 'adliye', 'tapu']);
    const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(scripts.bekci).toBe('node scripts/bekci.mjs');
    for (const id of Object.keys(DENETIMLER)) expect(scripts[`bekci:${id}`]).toBe(`node scripts/bekci.mjs --yalniz ${id}`);
  });

  it.each([
    ['hepsi aynı → 0', ['ayni', 'ayni', 'ayni'], 'ayni', 0],
    ['biri değişti → 1', ['ayni', 'degisti', 'ayni'], 'degisti', 1],
    ['biri hata → 2', ['ayni', 'hata', 'ayni'], 'hata', 2],
    ['hata ve değişiklik birlikte → 2', ['degisti', 'hata', 'degisti'], 'hata', 2],
  ])('%s', async (_, durumlar, sonuc, cikis) => {
    const d = Object.fromEntries(durumlar.map((x, i) => [`d${i}`, denetim(`Denetim ${i}`, x)]));
    const s = await calistir(d);
    expect([s.sonuc, s.cikis]).toEqual([sonuc, cikis]);
    expect(s.sonuclar.map((x) => x.sonuc)).toEqual(durumlar);
    expect(s.rapor.split('\n')[0]).toBe(`<!-- bekci-sonuc: ${sonuc} -->`);
  });

  it('biri hata verir veya hiç yüklenemezse diğerleri yine yapılır; onların değişiklikleri raporda', async () => {
    const d = { mevzuat: patlayan('Mevzuat'), adliye: denetim('Adliye', 'hata'), tapu: denetim('Tapu', 'degisti', '## Önemli\n\n- Feke: A → B') };
    const s = await calistir(d);
    for (const x of Object.values(d)) expect(x.calistir).toHaveBeenCalledTimes(1);
    expect(s.sonuclar.map((x) => [x.id, x.sonuc])).toEqual([['mevzuat', 'hata'], ['adliye', 'hata'], ['tapu', 'degisti']]);
    expect(s.cikis).toBe(2);
    expect(s.rapor).toContain('Cannot find package \'pdfjs-dist\'');
    expect(s.rapor).toContain('Adliye: HTTP 503');
    expect(s.rapor).toContain('- Feke: A → B');
  });

  it('rapor bölümlü: tek işaret ve tarih, başta özet, her denetim kendi başlığı altında', async () => {
    const s = await calistir({ a: denetim('Mevzuat', 'ayni'), b: denetim('Adliye', 'degisti') });
    expect(s.rapor.match(/bekci-sonuc/g)).toHaveLength(1);
    expect(s.rapor.match(/\*\*Tarih:\*\*/g)).toHaveLength(1);
    expect(s.rapor).toContain('- **Mevzuat:** değişiklik yok (Mevzuat özeti)\n- **Adliye:** **değişiklik var** (Adliye özeti)');
    expect([...s.rapor.matchAll(/^#+ .*/gm)].map((m) => m[0])).toEqual(['# Bekçi raporu', '## Mevzuat raporu', '### Ayrıntı', '## Adliye raporu', '### Ayrıntı']);
  });

  it('tek denetim seçilince yalnızca o yapılır ve kendi raporu yazılır', async () => {
    const d = { a: denetim('Mevzuat', 'degisti'), b: denetim('Adliye', 'ayni') };
    const s = await calistir(d, { secilen: ['b'] });
    expect(d.a.calistir).not.toHaveBeenCalled();
    expect(s.cikis).toBe(0);
    expect(s.rapor).toMatch(/^<!-- bekci-sonuc: ayni -->\n# Adliye raporu\n/);
  });

  it('kaynaktan gelen metin Markdown\'ı bozamaz', () => {
    expect(md('<b>*x*</b> [a](b) `c` @kisi #1')).toBe('\\<b\\>\\*x\\*\\</b\\> \\[a\\](b) \\`c\\` @⁠kisi \\#1');
  });
});

describe('komut satırı', () => {
  const cli = (...secenekler) => spawnSync(process.execPath, ['scripts/bekci.mjs', ...secenekler], { encoding: 'utf8' });

  it('bilinmeyen denetim veya seçenek: çıkış 2 ve hata raporu', () => {
    const d = mkdtempSync(join(tmpdir(), 'bekci-'));
    const rapor = join(d, 'rapor.md');
    const c = cli('--rapor', rapor, '--yalniz', 'noter');
    expect(c.status).toBe(2);
    expect(readFileSync(rapor, 'utf8')).toMatch(/^<!-- bekci-sonuc: hata -->[\s\S]*Bilinmeyen denetim: noter \(seçenekler: mevzuat, adliye, tapu\)/);
    expect(cli('--rapor', join(d, 'olmayan', 'rapor.md'), '--yalniz', 'noter').status).toBe(2);
    rmSync(d, { recursive: true });
  });

  it('bekçi hiçbir kaynak veya veri dosyasına yazmaz', () => {
    for (const f of ['bekci', 'bekci-rapor', 'indir', 'mevzuat-bekci', 'mevzuat-indir', 'mevzuat-atif', 'mevzuat-metin', 'adliye-bekci', 'adliye-kaynak', 'tapu-bekci'])
      expect(readFileSync(`scripts/lib/${f}.mjs`, 'utf8'), f).not.toMatch(/writeFile|appendFile|mkdir|rmSync|unlink|createWriteStream/);
    const betik = readFileSync('scripts/bekci.mjs', 'utf8');
    expect(betik.match(/writeFileSync\(/g)).toHaveLength(1);
    expect(betik).toContain('writeFileSync(raporYolu, s.rapor)');
    // Üreticiler bekçi tarafından yüklenir ama dosya yazan kısımları yalnızca komut satırından çalışır
    for (const f of ['adliye-uret', 'tapu-uret']) {
      const kod = readFileSync(`scripts/${f}.mjs`, 'utf8');
      const uretici = kod.slice(0, kod.indexOf('async function indir(yazmadan)'));
      expect(uretici.length, f).toBeGreaterThan(1000);
      expect(uretici, f).not.toContain('writeFileSync(');
      expect(kod, f).toContain('if (yazmadan) return;\n'.replace('\n', kod.includes('\r\n') ? '\r\n' : '\n'));
    }
  });
});

describe('indirme', () => {
  const yanit = (status, govde = 'x') => ({ ok: status === 200, status, text: async () => govde, bayt: async () => Buffer.from(govde) });

  it('projeyi tanıtan User-Agent; kişisel bilgi yok', async () => {
    const f = vi.fn(async () => yanit(200));
    await sayfaAl('HSK', 'https://www.hsk.gov.tr/', { fetchFn: f });
    expect(f.mock.calls[0][1].headers).toEqual({ 'User-Agent': KULLANICI_ARACI });
    expect(KULLANICI_ARACI).toContain('CekismesizYargiRehberi');
    expect(KULLANICI_ARACI).not.toMatch(/@|umut|umzi/i);
  });

  it('metin veya bayt; geçici hatada yeniden dener, kalıcı hatada denemez', async () => {
    expect(await sayfaAl('HSK', 'https://a.test/', { fetchFn: async () => yanit(200, 'metin') })).toBe('metin');
    expect(await sayfaAl('HSK', 'https://a.test/', { fetchFn: async () => yanit(200, '%PDF'), bicim: 'bayt' })).toEqual(Buffer.from('%PDF'));
    const f = vi.fn().mockRejectedValueOnce(Object.assign(new Error('x'), { code: 'ENOTFOUND' })).mockResolvedValueOnce(yanit(503)).mockResolvedValueOnce(yanit(200));
    await sayfaAl('HSK', 'https://a.test/', { fetchFn: f, beklemeler: [0, 0] });
    expect(f).toHaveBeenCalledTimes(3);
    const yok = vi.fn(async () => yanit(404));
    await expect(sayfaAl('HSK', 'https://a.test/', { fetchFn: yok, beklemeler: [0, 0] })).rejects.toThrow('HSK: HTTP 404');
    expect(yok).toHaveBeenCalledTimes(1);
  });
});

describe('GitHub Actions iş akışı', () => {
  const yml = readFileSync('.github/workflows/mevzuat-bekcisi.yml', 'utf8').replace(/\r\n/g, '\n');
  const betikler = [...yml.matchAll(/^( +)run: \|\n((?:\1 {2}.*\n|\n)+)/gm)].map((m) => m[2]);

  it('ayda bir ve elle; en dar izinler; yalnızca GitHub\'ın kendi action\'ları', () => {
    expect(yml).toContain("- cron: '23 5 3 * *'");
    expect(yml).toMatch(/^ {2}workflow_dispatch:/m);
    expect(yml).not.toMatch(/^ {2}(push|pull_request|pull_request_target):/m);
    expect(yml).toMatch(/^permissions:\n {2}contents: read\n {2}issues: write\n\n/m);
    expect(yml.match(/permissions:/g)).toHaveLength(1);
    expect([...yml.matchAll(/uses: (\S+)/g)].map((m) => m[1])).toEqual(['actions/checkout@v7', 'actions/setup-node@v7']);
    expect(yml).toMatch(/^ {10}node-version-file: \.nvmrc$/m);
  });

  it('paketler kurulum betikleri çalıştırılmadan kurulur; kurulum başarısız olsa da denetimler yapılır', () => {
    expect(yml).toContain("run: npm ci --ignore-scripts || echo '::warning::");
  });

  it('üç denetim ayrı ayrı çalışır; her birinin kendi etiketi, hata için bekci-hatasi', () => {
    expect(betikler).toHaveLength(2);
    expect(betikler[0]).toContain(`for denetim in ${Object.keys(DENETIMLER).join(' ')}; do`);
    expect(betikler[0]).toContain('node scripts/bekci.mjs --yalniz "$denetim" --rapor "$rapor"');
    for (const id of Object.keys(DENETIMLER)) {
      expect(yml).toContain(`steps.bekci.outputs.${id} != 'ayni'`);
      expect(betikler[1]).toMatch(new RegExp(`gonder ${id}-degisikligi .* bekci-raporu-${id}\\.md`));
    }
    for (const s of ['gonder bekci-hatasi', 'gh issue create', 'gh issue comment', 'gh label create']) expect(betikler[1]).toContain(s);
  });

  it('kabuk betiklerine ifade gömülmez; etiket açıklamaları GitHub sınırında (100 karakter)', () => {
    for (const b of betikler) expect(b).not.toContain('${{');
    const aciklamalar = [...betikler[1].matchAll(/gonder \S+ \S+ '([^']+)'/g)].map((m) => m[1]);
    expect(aciklamalar).toHaveLength(4);
    for (const a of aciklamalar) expect(a.length).toBeLessThanOrEqual(100);
  });

  it('rapor dosyaları depoya girmez', () => expect(readFileSync('.gitignore', 'utf8')).toMatch(/^bekci-raporu\*\.md\r?$/m));
});
