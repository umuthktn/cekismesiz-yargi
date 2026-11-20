import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { altBilgi, ustMenu } from './src/render/kabuk.js';
import { hizmetKartlari, islemKartlari, prosedurIcerik, prosedurMenu } from './src/render/icerik.js';

// Çok sayfalı (multi-page) yapı: her HTML dosyası ayrı bir giriş noktası.
const sayfalar = ['index', 'yardim', 'prosedurler', 'islemler', 'hakkimizda', 'dilekce', 'kontrol-listesi'];

const veriOku = () => JSON.parse(readFileSync(resolve(import.meta.dirname, 'src/data/islemler.json'), 'utf8'));

/**
 * HTML'deki <!--@parca--> ve <!--@parca:arguman--> işaretlerini build sırasında gerçek HTML ile değiştirir.
 * Böylece menü, footer ve veriden üretilen içerik sayfayla birlikte gelir: titreme ve kayma olmaz,
 * JavaScript kapalıyken bile içerik okunur, arama motorları içeriği doğrudan görür.
 */
function parcaEkle() {
  const parcalar = {
    menu: (aktif) => ustMenu(aktif),
    footer: () => altBilgi(),
    hizmetKartlari: () => hizmetKartlari(veriOku()),
    islemKartlari: () => islemKartlari(veriOku()),
    prosedurMenu: () => prosedurMenu(veriOku()),
    prosedurIcerik: () => prosedurIcerik(veriOku()),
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
        if (dosya.endsWith('islemler.json')) server.ws.send({ type: 'full-reload' });
      });
    },
  };
}

export default defineConfig({
  plugins: [parcaEkle()],
  build: {
    // html2pdf.js (~900 kB) yalnızca "PDF İndir"e basılınca dinamik olarak yüklenir; ilk açılışı etkilemez.
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      input: Object.fromEntries(sayfalar.map((s) => [s, resolve(import.meta.dirname, `${s}.html`)])),
    },
  },
});
