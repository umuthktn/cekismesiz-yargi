// vercel.json (scripts/lib/vercel-ayari.mjs): build ayarı, Node sürümü, güvenlik başlıkları, CSP (Report-Only, satır içi
// hash'ler build çıktısından) ve /assets/ önbelleği. CSP'nin siteyi bozmadığı tarayıcı testlerinde, zorunlu modda
// denenir (chromium-csp projesi); hash'lerin güncel build'le aynı olduğunu CI build'den sonra git diff ile denetler.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { istatistik } from '../src/data/site.js';
import { KAPALI_OZELLIKLER, cspPolitikasi, dosyadakiHashler, satirIciHashler, vercelAyari, vercelJson } from '../scripts/lib/vercel-ayari.mjs';

const dosyaMetni = readFileSync('vercel.json', 'utf8').replace(/\r\n/g, '\n');
const dosya = JSON.parse(dosyaMetni);
const genel = dosya.headers.find((h) => h.source === '/(.*)').headers;
const baslik = (ad) => genel.find((b) => b.key === ad)?.value;
const csp = baslik('Content-Security-Policy-Report-Only');
const yonergeler = Object.fromEntries(csp.split('; ').map((y) => [y.split(' ')[0], y.split(' ').slice(1)]));
const sha = (m) => createHash('sha256').update(m).digest('base64');

describe('vercel.json', () => {
  it('hash\'ler dışında bugünkü ayardan üretilmiş (elle düzenlenmemiş)', () => {
    expect(dosyaMetni).toBe(vercelJson({ hashler: dosyadakiHashler(dosya) }));
  });

  it('build: npm run build → dist; Node sürümü package.json\'da ve .nvmrc ile aynı ana sürüm', () => {
    expect(dosya).toMatchObject({ buildCommand: 'npm run build', outputDirectory: 'dist' });
    const paket = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(paket.scripts.build).toBe('vite build');
    const nvmrc = readFileSync('.nvmrc', 'utf8').trim();
    expect(paket.engines.node).toBe(`${nvmrc.split('.')[0]}.x`);
    expect(readFileSync('vite.config.js', 'utf8')).not.toMatch(/outDir:/); // Vite'ın varsayılanı: dist
  });

  it('güvenlik başlıkları bütün yanıtlarda', () => {
    expect(dosya.headers.find((h) => h.source === '/(.*)')).toBeTruthy();
    expect(baslik('X-Content-Type-Options')).toBe('nosniff');
    expect(baslik('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(baslik('X-Frame-Options')).toBe('DENY');
    // Çerçeveye alınmama ZORUNLU (Report-Only'deki frame-ancestors yalnızca raporlardı)
    expect(baslik('Content-Security-Policy')).toBe("frame-ancestors 'none'");
  });

  it('Permissions-Policy: kamera, mikrofon, konum ve diğerleri kapalı; paylaşım ve pano açık', () => {
    const p = baslik('Permissions-Policy');
    for (const o of ['camera', 'microphone', 'geolocation', 'payment', 'usb']) expect(p).toContain(`${o}=()`);
    expect(p).toBe(KAPALI_OZELLIKLER.map((o) => `${o}=()`).join(', '));
    // Paylaş düğmesi navigator.share ve panoyu kullanır (src/lib/paylas.js)
    expect(p).not.toMatch(/web-share|clipboard/);
  });

  it('/assets/: içerik hash\'li dosyalar bir yıl, değişmez önbellekte; diğer dosyalar değil', () => {
    const assets = dosya.headers.find((h) => h.source === '/assets/(.*)');
    expect(assets.headers).toEqual([{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }]);
    expect(genel.find((b) => b.key === 'Cache-Control')).toBeUndefined();
  });
});

describe('Content-Security-Policy-Report-Only', () => {
  it('şimdilik yalnızca raporlar; istenen yönergeler', () => {
    expect(yonergeler['default-src']).toEqual(["'self'"]);
    expect(yonergeler['object-src']).toEqual(["'none'"]);
    expect(yonergeler['base-uri']).toEqual(["'self'"]);
    expect(yonergeler['frame-ancestors']).toEqual(["'none'"]);
    expect(yonergeler['connect-src']).toEqual(["'self'", 'https://cekismesiz-yargi.goatcounter.com']);
  });

  it("'unsafe-inline', 'unsafe-eval', joker (*) ve gereksiz kaynak (data:, blob:, https:) yok", () => {
    expect(csp).not.toMatch(/unsafe-|\*|data:|blob:|\shttps:(\s|;|$)/);
  });

  it('satır içi betik ve stiller yalnızca sha256 hash\'iyle izinli', () => {
    expect(yonergeler['script-src'][0]).toBe("'self'");
    expect(yonergeler['style-src'][0]).toBe("'self'");
    const { betik, stil } = dosyadakiHashler(dosya);
    // Bugünkü site: <head>'deki sayım kararı ve dilekçe ön bilgisi (2 betik); sayfa geçişi ve iki <noscript> stili (3 stil)
    expect(betik).toHaveLength(2);
    expect(stil).toHaveLength(3);
    for (const h of [...betik, ...stil]) expect(h).toMatch(/^[A-Za-z0-9+/]{43}=$/);
  });

  it('istatistik kapalıyken connect-src yalnızca kendi sitesi', () => {
    const p = cspPolitikasi({ hashler: { betik: [], stil: [] }, ayar: { ...istatistik, alanAdlari: [] } });
    expect(p).toContain("connect-src 'self';");
  });
});

describe('satır içi hash\'ler (build çıktısından)', () => {
  it('src\'siz <script> ve <style> içeriğinin sha256\'sı; dış betik ve tekrarlar sayılmaz', () => {
    const html = [
      '<head><script>var a=1</script><script type="module" crossorigin src="/assets/x.js"></script><style>p{color:red}</style></head>',
      '<head><script>var a=1</script><noscript><style>#k{display:none}</style></noscript></head>',
    ];
    expect(satirIciHashler(html)).toEqual({ betik: [sha('var a=1')], stil: [sha('#k{display:none}'), sha('p{color:red}')].sort() });
  });

  it('style="…" özniteliği veya satır içi olay işleyicisi build\'i durdurur', () => {
    expect(() => satirIciHashler(['<p style="color:red">x</p>'])).toThrow(/style/);
    expect(() => satirIciHashler(['<button onclick="f()">x</button>'])).toThrow(/onclick/);
    expect(() => satirIciHashler(['<p class="x">Bu anlatım onay=evet içerir</p>'])).not.toThrow();
  });

  it('hash\'siz vercel.json üretilmez', () => {
    expect(() => vercelAyari()).toThrow(/hash/);
  });

  it('kaynakta stil özniteliğiyle HTML yazan veya document.write kullanan kod yok (CSP engeller)', () => {
    // Build çıktısındaki HTML'i satirIciHashler denetler; JavaScript'in sonradan yazdığı HTML'i bu test.
    // Yazdır'ın açtığı sekme de sayfanın CSP'sini devralır; bekleme yazısı DOM ve CSSOM ile kurulur.
    const dosyalar = readdirSync('src', { recursive: true }).filter((d) => d.endsWith('.js')).map((d) => join('src', d));
    expect(dosyalar.length).toBeGreaterThan(20);
    for (const d of dosyalar) expect(readFileSync(d, 'utf8'), d).not.toMatch(/style=|document\.write|setAttribute\(\s*['"](style|on[a-z]+)['"]|\son[a-z]+=["'`]/);
  });
});
