// vercel.json'un içeriği. Elle düzenlenmez: üretim build'i (npm run build, vite.config.js → vercelYaz) her seferinde
// bu fonksiyonun çıktısını repo kökündeki vercel.json'a yazar. CI build'den sonra `git diff --exit-code` ile
// dosyanın güncel olduğunu denetler.
//
// İçerik:
//  - build: npm run build → dist. Node sürümü package.json → engines.node'dan (Vercel .nvmrc'yi okumaz; test .nvmrc ile karşılaştırır).
//  - güvenlik başlıkları (bütün yanıtlar): nosniff, Referrer-Policy, Permissions-Policy, çerçeveye alınmama (zorunlu
//    frame-ancestors 'none' + eski tarayıcılar için X-Frame-Options).
//  - Content-Security-Policy-Report-Only: şimdilik yalnızca raporlar (tarayıcı konsoluna yazar, hiçbir şeyi engellemez).
//    Satır içi betik ve stiller 'unsafe-inline' yerine sha256 hash'leriyle izinlidir; hash'ler build sırasında ÇIKTIDAKİ
//    HTML'den hesaplanır (Vite satır içi stili küçültür; kaynaktan hesaplanan hash tutmazdı). Tarayıcı testlerindeki
//    "chromium-csp" projesi bu politikayı ZORUNLU modda uygular (tests/e2e/yardimci.js).
//  - /assets/: dosya adları içerik hash'i taşıdığı için bir yıl, değişmez önbellek.
//  - beta: X-Robots-Tag: noindex (sayfalardaki <meta name="robots"> ile aynı karar, src/render/yayin.js).
import { createHash } from 'node:crypto';
import { SITE, istatistik } from '../../src/data/site.js';
import { SAGLAYICILAR, ayarGecerli } from '../../src/lib/istatistik.js';
import { betaMi } from '../../src/render/yayin.js';

/** Kapatılan tarayıcı özellikleri: sitenin hiçbirine ihtiyacı yok. Paylaş düğmesinin kullandığı web-share ve pano açık kalır. */
export const KAPALI_OZELLIKLER = [
  'accelerometer',
  'camera',
  'display-capture',
  'geolocation',
  'gyroscope',
  'hid',
  'magnetometer',
  'microphone',
  'midi',
  'payment',
  'serial',
  'usb',
];

const sha256 = (metin) => createHash('sha256').update(metin, 'utf8').digest('base64');

/**
 * Build çıktısındaki HTML'lerden satır içi <script> (src'siz) ve <style> bloklarının sha256 hash'leri. Satır içi olay
 * işleyicisi (onclick=…) veya style="…" özniteliği varsa build durur: CSP bunları hash'le izinlemez, kaldırılmalıdır.
 */
export function satirIciHashler(htmlListesi) {
  const betik = new Set();
  const stil = new Set();
  for (const html of htmlListesi) {
    const oznitelik = html.match(/<[a-z][^>]*?\s(on[a-z]+|style)\s*=\s*["']/i);
    if (oznitelik) throw new Error(`Satır içi "${oznitelik[1]}" özniteliği CSP'ye takılır; kaldırın: ${oznitelik[0]}`);
    for (const [, oz, icerik] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (!/\ssrc\s*=/i.test(oz)) betik.add(sha256(icerik));
    }
    for (const [, icerik] of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) stil.add(sha256(icerik));
  }
  return { betik: [...betik].sort(), stil: [...stil].sort() };
}

/** CSP yönergeleri. hashler: satirIciHashler çıktısı. */
export function cspPolitikasi({ hashler, ayar = istatistik }) {
  const izin = (liste) => liste.map((h) => `'sha256-${h}'`);
  const sayim = ayarGecerli(ayar) ? [new URL(SAGLAYICILAR[ayar.saglayici](ayar.kimlik)).origin] : [];
  return [
    ["default-src 'self'"],
    ["script-src 'self'", ...izin(hashler.betik)],
    ["style-src 'self'", ...izin(hashler.stil)],
    ['connect-src', "'self'", ...sayim],
    ["object-src 'none'"],
    ["base-uri 'self'"],
    ["frame-ancestors 'none'"],
  ]
    .map((y) => y.join(' '))
    .join('; ');
}

export function vercelAyari({ hashler, site = SITE, ayar = istatistik } = {}) {
  if (!hashler) throw new Error('vercelAyari: satır içi hash\'ler gerekli (build çıktısından, satirIciHashler)');
  const genel = [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: KAPALI_OZELLIKLER.map((o) => `${o}=()`).join(', ') },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
    { key: 'Content-Security-Policy-Report-Only', value: cspPolitikasi({ hashler, ayar }) },
  ];
  if (betaMi(site)) genel.push({ key: 'X-Robots-Tag', value: 'noindex, nofollow' });
  return {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    buildCommand: 'npm run build',
    outputDirectory: 'dist',
    headers: [
      { source: '/(.*)', headers: genel },
      { source: '/assets/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ],
  };
}

export const vercelJson = (secenekler) => `${JSON.stringify(vercelAyari(secenekler), null, 2)}\n`;

/** vercel.json'daki CSP'den hash'leri geri okur (testler: dosyanın hash'ler dışında bugünkü ayardan üretildiğini denetler). */
export function dosyadakiHashler(ayar) {
  const csp = ayar.headers[0].headers.find((b) => b.key === 'Content-Security-Policy-Report-Only').value;
  const yonerge = (ad) => [...(csp.split('; ').find((y) => y.startsWith(`${ad} `)) ?? '').matchAll(/'sha256-([^']+)'/g)].map((m) => m[1]);
  return { betik: yonerge('script-src'), stil: yonerge('style-src') };
}
