import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { altBilgi, gecis, hataBildir, istatistikNotu, sayimKarari, ustMenu } from './src/render/kabuk.js';
import { dilekceGeriBildirim } from './src/render/geri-bildirim.js';
import { githubRepoUrl, istatistik } from './src/data/site.js';
import { dilekceOnBilgi, hizmetKartlari, islemKartlari, prosedurIcerik, prosedurMenu } from './src/render/icerik.js';
import { sihirbazIlkSoru } from './src/render/sihirbaz.js';
import { betaNotu, robotsMeta } from './src/render/yayin.js';
import { OG_GORSEL, paylasimEtiketleri, pngBoyutu, robotsTxt, sitemapXml } from './src/render/arama-motoru.js';
import { vercelJson } from './scripts/lib/vercel-ayari.mjs';

// Çok sayfalı (multi-page) yapı: her HTML dosyası ayrı bir giriş noktası.
const sayfalar = ['index', 'yardim', 'prosedurler', 'islemler', 'hakkimizda', 'dilekce', '404'];

const veriOku = () => JSON.parse(readFileSync(resolve(import.meta.dirname, 'src/data/islemler.json'), 'utf8'));
// Yalnızca tarayıcı testleri için (playwright.config.js): istatistiği bir deneme alan adında AÇIK derleyen ayrı build.
// Çıktısı dist-e2e'ye gider. Üretim build'i (npm run build) bu değişkeni görmez; dist'te hiçbir test kapısı yoktur.
const e2eAlanAdi = process.env.E2E_ISTATISTIK_ALAN_ADI;
const istatistikAyari = e2eAlanAdi ? { ...istatistik, alanAdlari: [e2eAlanAdi] } : istatistik;

// Son otomatik denetim tarihleri (bekçi iş akışı yazar); footer'da gösterilir
const denetimOku = () => JSON.parse(readFileSync(resolve(import.meta.dirname, 'src/data/denetim.json'), 'utf8'));
// Paylaşım görselinin boyutları dosyanın kendisinden okunur (og:image:width/height elle yazılmaz)
const ogGorselBoyutu = () => pngBoyutu(readFileSync(resolve(import.meta.dirname, `public${OG_GORSEL.yol}`)));

/**
 * HTML'deki <!--@parca--> ve <!--@parca:arguman--> işaretlerini build sırasında gerçek HTML ile değiştirir.
 * Böylece menü, footer ve veriden üretilen içerik sayfayla birlikte gelir: titreme ve kayma olmaz,
 * JavaScript kapalıyken bile içerik okunur, arama motorları içeriği doğrudan görür.
 */
function parcaEkle() {
  const parcalar = {
    gecis: () => gecis(),
    robots: (sayfa) => robotsMeta(sayfa),
    paylasim: (sayfa) => paylasimEtiketleri(sayfa, ogGorselBoyutu()),
    betaNotu: (yer) => betaNotu(yer),
    menu: (aktif) => ustMenu(aktif),
    footer: (sayfa) => altBilgi({ denetim: denetimOku(), sayfa }),
    hataBildir: (sayfa) => hataBildir(sayfa),
    repoUrl: () => githubRepoUrl,
    istatistikNotu: () => istatistikNotu(istatistikAyari),
    sayimKarari: () => sayimKarari(istatistikAyari),
    dilekceGeriBildirim: () => dilekceGeriBildirim(istatistikAyari),
    hizmetKartlari: () => hizmetKartlari(veriOku()),
    islemKartlari: () => islemKartlari(veriOku()),
    prosedurMenu: () => prosedurMenu(veriOku()),
    prosedurIcerik: () => prosedurIcerik(veriOku(), { ayar: istatistikAyari }),
    sihirbazIlkSoru: () => sihirbazIlkSoru(veriOku()),
    dilekceOnBilgi: () => dilekceOnBilgi(veriOku()),
  };
  return {
    name: 'parca-ekle',
    transformIndexHtml(html) {
      return html.replace(/<!--@(\w+)(?::(\w+))?-->/g, (isaret, ad, arg) => {
        if (!parcalar[ad]) throw new Error(`Bilinmeyen parça: ${isaret}`);
        return parcalar[ad](arg);
      });
    },
    // Geliştirme sırasında içerik JSON'u değişince sayfayı yenile
    configureServer(server) {
      server.watcher.on('change', (dosya) => {
        if (dosya.endsWith('islemler.json') || dosya.endsWith('denetim.json')) server.ws.send({ type: 'full-reload' });
      });
    },
  };
}

/**
 * İşlem Bul sayfasının ihtiyacı olan küçük veri: sihirbaz ağacı ve işlemlerin kısa bilgileri. Tek kaynak yine
 * islemler.json'dur; ama sayfa dilekçe şablonları ve prosedür metinleriyle birlikte bütün veriyi (~150 KB)
 * indirmesin diye build sırasında yalnızca gereken kısmı içeren bir modül üretilir.
 */
function sihirbazVerisi() {
  const ad = 'virtual:sihirbaz-verisi';
  const dosya = resolve(import.meta.dirname, 'src/data/islemler.json');
  return {
    name: 'sihirbaz-verisi',
    resolveId: (id) => (id === ad ? `\0${ad}` : null),
    load(id) {
      if (id !== `\0${ad}`) return null;
      this.addWatchFile(dosya); // geliştirme sırasında islemler.json değişince yeniden üretilir
      const v = veriOku();
      const islemler = v.islemler.map(({ id: kimlik, bolumId, kisaBaslik, ozet, ikon }) => ({ id: kimlik, bolumId, kisaBaslik, ozet, ikon }));
      return `export default ${JSON.stringify({ sihirbaz: v.sihirbaz, islemler })};`;
    },
  };
}

/**
 * Tarayıcı testlerinin istatistik açık build'i: sayfalardaki kodun gördüğü alan adı listesini (src/data/site.js) deneme
 * alan adıyla değiştirir. Yalnızca E2E_ISTATISTIK_ALAN_ADI tanımlıysa çalışır.
 */
function e2eIstatistik() {
  return {
    name: 'e2e-istatistik',
    transform(kod, id) {
      if (!e2eAlanAdi || !id.replaceAll('\\', '/').endsWith('/src/data/site.js')) return null;
      const yeni = kod.replace('alanAdlari: []', `alanAdlari: ${JSON.stringify([e2eAlanAdi])}`);
      if (yeni === kod) throw new Error('e2e-istatistik: site.js içinde "alanAdlari: []" bulunamadı');
      return yeni;
    },
  };
}

/**
 * Arama motoru dosyaları: robots.txt ve sitemap.xml çıktı köküne yazılır (src/render/arama-motoru.js, SITE.adres'ten).
 */
function aramaMotoruDosyalari() {
  return {
    name: 'arama-motoru-dosyalari',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt() });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml() });
    },
  };
}

/**
 * Üretim build'inin sonunda repo kökündeki vercel.json'u yeniden yazar (scripts/lib/vercel-ayari.mjs). Dosya elle
 * düzenlenmez; CI build'den sonra güncel olduğunu denetler (git diff --exit-code). Tarayıcı testlerinin build'i yazmaz.
 */
function vercelYaz() {
  return {
    name: 'vercel-yaz',
    apply: 'build',
    closeBundle() {
      if (e2eAlanAdi) return;
      writeFileSync(resolve(import.meta.dirname, 'vercel.json'), vercelJson());
    },
  };
}

export default defineConfig({
  plugins: [parcaEkle(), sihirbazVerisi(), aramaMotoruDosyalari(), e2eIstatistik(), vercelYaz()],
  // Telefondan deneme için geçici Cloudflare tüneli (npx cloudflared tunnel --url http://localhost:4173).
  // Yalnızca build önizlemesi (npm run preview) *.trycloudflare.com adresinden gelen isteklere izin verir;
  // geliştirme sunucusunun (npm run dev) ayarı değişmez.
  preview: {
    allowedHosts: ['.trycloudflare.com', ...(e2eAlanAdi ? [e2eAlanAdi] : [])],
  },
  build: {
    outDir: e2eAlanAdi ? 'dist-e2e' : 'dist',
    // PDF motoru (pdf-lib + fontkit, ~1,3 MB) yalnızca PDF oluşturulurken dinamik olarak yüklenir; sayfa açılışını etkilemez.
    chunkSizeWarningLimit: 1400,
    rollupOptions: {
      input: Object.fromEntries(sayfalar.map((s) => [s, resolve(import.meta.dirname, `${s}.html`)])),
    },
  },
});
