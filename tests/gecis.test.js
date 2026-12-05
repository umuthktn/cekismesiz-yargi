// Sayfalar arası geçiş (View Transitions): izin her sayfanın <head>'inde, menü sabit, menünün altındaki her şey
// (hero dahil) tek parça hareket eder, aynı ad iki elemana verilmez, hareket azaltma tercihine uyulur.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gecis, ustMenu } from '../src/render/kabuk.js';

const SAYFALAR = ['index', 'yardim', 'prosedurler', 'islemler', 'hakkimizda', 'dilekce', '404'];
const html = (s) => readFileSync(`${s}.html`, 'utf8');
const css = readFileSync('src/styles/main.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const kural = (secici) => {
  const i = css.indexOf(secici + ' {');
  return i < 0 ? '' : css.slice(i + secici.length + 2, css.indexOf('}', i));
};

describe('sayfa geçişi', () => {
  it('projedeki her HTML sayfası denetleniyor', () => {
    expect(readdirSync('.').filter((f) => f.endsWith('.html')).sort()).toEqual(SAYFALAR.map((s) => `${s}.html`).sort());
  });

  it.each(SAYFALAR.map((s) => [s]))('%s: geçiş izni <head> içinde, stil dosyasından önce ve tek', (s) => {
    const h = html(s);
    expect(h.match(/<!--@gecis-->/g)).toHaveLength(1);
    expect(h.indexOf('<!--@gecis-->')).toBeLessThan(h.indexOf('<link rel="stylesheet"'));
    expect(h.indexOf('<link rel="stylesheet"')).toBeLessThan(h.indexOf('</head>'));
  });

  it('izin satır içi yazılır; main.css\'te durmaz (stil dosyası inmeden hesaplanan stilde geçiş iptal oluyordu)', () => {
    expect(gecis()).toBe('<style>@view-transition{navigation:auto}</style>');
    expect(css).not.toContain('@view-transition');
  });

  it.each(SAYFALAR.map((s) => [s]))('%s: "İçeriğe geç" hedefi (#icerik) var ve tek; menü bir kez eklenir', (s) => {
    expect(html(s).match(/id="icerik"/g)).toHaveLength(1);
    expect(html(s).match(/<!--@menu:\w+-->/g)).toHaveLength(1);
    expect(ustMenu('index')).toContain('href="#icerik"');
  });

  it.each(SAYFALAR.filter((s) => s !== 'dilekce').map((s) => [s]))('%s: hero, menüden hemen sonra gelir (menünün altına uzayan gölge kuralı uygulanır)', (s) => {
    expect(html(s)).toMatch(/<!--@menu:\w+-->\s*<header[ >]/);
    expect(css).toMatch(/nav\[aria-label='Ana menü'\] \+ header\s*\{\s*box-shadow:/);
    expect(ustMenu('index').trim().endsWith('</nav>')).toBe(true);
  });

  it('adlar yalnızca main.css\'te, tekil ve sayfada birer kez bulunan elemanlarda', () => {
    const adlar = [...css.matchAll(/([^{}]+)\{[^{}]*view-transition-name:\s*([\w-]+)/g)].map(([, secici, ad]) => [secici.trim(), ad]);
    expect(adlar).toEqual([
      ["nav[aria-label='Ana menü']", 'ana-menu'],
      ['#islem-modal', 'islem-penceresi'],
    ]);
    expect(ustMenu('index').match(/aria-label="Ana menü"/g)).toHaveLength(1);
    for (const s of SAYFALAR) {
      expect(html(s), s).not.toMatch(/view-transition-name|aria-label="Ana menü"/);
      expect(html(s).match(/id="islem-modal"/g)?.length ?? 0, s).toBe(s === 'islemler' ? 1 : 0);
    }
  });

  it('hareket sayfanın tamamına (root) uygulanır, en çok 300 ms sürer ve en çok 24 px kayar', () => {
    expect(kural('::view-transition-old(root)')).toContain('sayfa-cikis');
    expect(kural('::view-transition-new(root)')).toMatch(/sayfa-belir[\s\S]*sayfa-giris/);
    const bolum = css.slice(css.indexOf('::view-transition {'), css.indexOf('@media (prefers-reduced-motion', css.indexOf('::view-transition {')));
    for (const [, ms] of bolum.matchAll(/(\d+)ms/g)) expect(Number(ms)).toBeLessThanOrEqual(300);
    const kayma = [...bolum.matchAll(/translateY\((-?\d+)px\)/g)].map((m) => Math.abs(Number(m[1])));
    expect(kayma).toHaveLength(2);
    for (const px of kayma) {
      expect(px).toBeGreaterThanOrEqual(8);
      expect(px).toBeLessThanOrEqual(24);
    }
  });

  it('hareket azaltma tercihinde animasyon yok', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*::view-transition-group\(\*\),\s*::view-transition-old\(\*\),\s*::view-transition-new\(\*\) \{\s*animation: none !important;/);
  });
});
