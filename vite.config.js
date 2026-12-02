import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { altBilgi, gecis, hataBildir, istatistikNotu, ustMenu } from './src/render/kabuk.js';
import { githubRepoUrl } from './src/data/site.js';
import { dilekceOnBilgi, hizmetKartlari, islemKartlari, prosedurIcerik, prosedurMenu } from './src/render/icerik.js';
import { sihirbazIlkSoru } from './src/render/sihirbaz.js';

// Çok sayfalı (multi-page) yapı: her HTML dosyası ayrı bir giriş noktası.
const sayfalar = ['index', 'yardim', 'prosedurler', 'islemler', 'hakkimizda', 'dilekce'];

const veriOku = () => JSON.parse(readFileSync(resolve(import.meta.dirname, 'src/data/islemler.json'), 'utf8'));
// Son otomatik denetim tarihleri (bekçi iş akışı yazar); footer'da gösterilir
const denetimOku = () => JSON.parse(readFileSync(resolve(import.meta.dirname, 'src/data/denetim.json'), 'utf8'));

/**
 * HTML'deki <!--@parca--> ve <!--@parca:arguman--> işaretlerini build sırasında gerçek HTML ile değiştirir.
 * Böylece menü, footer ve veriden üretilen içerik sayfayla birlikte gelir: titreme ve kayma olmaz,
 * JavaScript kapalıyken bile içerik okunur, arama motorları içeriği doğrudan görür.
 */
function parcaEkle() {
  const parcalar = {
    gecis: () => gecis(),
    menu: (aktif) => ustMenu(aktif),
    footer: () => altBilgi({ denetim: denetimOku() }),
    hataBildir: (sayfa) => hataBildir(sayfa),
    repoUrl: () => githubRepoUrl,
    istatistikNotu: () => istatistikNotu(),
    hizmetKartlari: () => hizmetKartlari(veriOku()),
    islemKartlari: () => islemKartlari(veriOku()),
    prosedurMenu: () => prosedurMenu(veriOku()),
    prosedurIcerik: () => prosedurIcerik(veriOku()),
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

export default defineConfig({
  plugins: [parcaEkle(), sihirbazVerisi()],
  // Telefondan deneme için geçici Cloudflare tüneli (npx cloudflared tunnel --url http://localhost:4173).
  // Yalnızca build önizlemesi (npm run preview) *.trycloudflare.com adresinden gelen isteklere izin verir;
  // geliştirme sunucusunun (npm run dev) ayarı değişmez.
  preview: {
    allowedHosts: ['.trycloudflare.com'],
  },
  build: {
    // PDF motoru (pdf-lib + fontkit, ~1,3 MB) yalnızca PDF oluşturulurken dinamik olarak yüklenir; sayfa açılışını etkilemez.
    chunkSizeWarningLimit: 1400,
    rollupOptions: {
      input: Object.fromEntries(sayfalar.map((s) => [s, resolve(import.meta.dirname, `${s}.html`)])),
    },
  },
});
