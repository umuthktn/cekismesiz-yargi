import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Çok sayfalı (multi-page) yapı: her HTML dosyası ayrı bir giriş noktası.
const sayfalar = ['index', 'prosedurler', 'islemler', 'hakkimizda', 'dilekce'];

export default defineConfig({
  build: {
    // html2pdf.js (~900 kB) yalnızca "PDF İndir"e basılınca dinamik olarak yüklenir; ilk açılışı etkilemez.
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      input: Object.fromEntries(sayfalar.map((s) => [s, resolve(import.meta.dirname, `${s}.html`)])),
    },
  },
});
