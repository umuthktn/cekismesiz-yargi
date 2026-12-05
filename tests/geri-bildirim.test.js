// "Anlaşılır mıydı?" geri bildirimi: olay adları, satırın HTML'i, oy kuralı ve ilk boyamadan önce karar veren betiğin
// src/lib/istatistik.js → sayimAcik ile aynı kararı verdiği. İstatistik kapalıyken (boş liste, geçersiz ayar) hiçbir satır yok.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import veri from '../src/data/islemler.json';
import { istatistik as siteAyari } from '../src/data/site.js';
import { oyDurumu } from '../src/lib/geri-bildirim.js';
import { OLAYLAR, olayAdi, sayimAcik } from '../src/lib/istatistik.js';
import { dilekceGeriBildirim, geriBildirimSatiri } from '../src/render/geri-bildirim.js';
import { prosedurIcerik } from '../src/render/icerik.js';
import { sayimKarari } from '../src/render/kabuk.js';

const ACIK = { saglayici: 'goatcounter', kimlik: 'cekismesiz', alanAdlari: ['cekismesiz.example', 'www.cekismesiz.example'] };
const KAPALI = { ...siteAyari, alanAdlari: [] };
const OYLAR = ['anlasilir-evet', 'anlasilir-hayir', 'dilekce-kolay-evet', 'dilekce-kolay-hayir'];
const satir = (ek = {}) => geriBildirimSatiri({ soru: 'Bu anlatım anlaşılır mıydı?', islem: 'veraset', olaylar: ['anlasilir-evet', 'anlasilir-hayir'], sayfa: 'Nasıl Yapılır?', bolum: 'Veraset İlamı', ayar: ACIK, ...ek });

describe('olaylar', () => {
  it('dört oy olayı izinli; kimlik yalnızca işlem kimliği', () => {
    for (const o of OYLAR) {
      expect(OLAYLAR).toContain(o);
      for (const i of veri.islemler) expect(olayAdi(o, i.id)).toBe(`${o}:${i.id}`);
    }
    for (const deger of ['Bu anlatım çok karışıktı', 'Ayşe Yılmaz', '10000000146', 'İstanbul', '', null]) expect(olayAdi('anlasilir-hayir', deger)).toBeNull();
    expect(olayAdi('anlasilir-belki', 'veraset')).toBeNull();
    expect(olayAdi('kapat', 'veraset')).toBeNull(); // ✕ için olay yok
  });

  it('oy kuralı: ilk oy olayı verir, ikinci oy hiçbir şey göndermez', () => {
    const d = oyDurumu('anlasilir-evet', 'anlasilir-hayir');
    expect(d.verildi).toBe(false);
    expect(d.oyVer('belki')).toBeNull();
    expect(d.verildi).toBe(false);
    expect(d.oyVer('hayir')).toBe('anlasilir-hayir');
    expect(d.verildi).toBe(true);
    expect(d.oyVer('evet')).toBeNull();
    expect(d.oyVer('hayir')).toBeNull();
    expect(oyDurumu('dilekce-kolay-evet', 'dilekce-kolay-hayir').oyVer('evet')).toBe('dilekce-kolay-evet');
  });

  it('tarayıcıda hiçbir şey saklanmaz; serbest metin alanı yok', () => {
    for (const f of ['src/lib/geri-bildirim.js', 'src/render/geri-bildirim.js']) {
      const kod = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); // açıklamalar hariç
      expect(kod, f).not.toMatch(/localStorage|sessionStorage|document\.cookie|indexedDB/);
      expect(kod, f).not.toMatch(/<textarea|<input|\.value\b/);
    }
  });
});

describe('satır', () => {
  it('istatistik kapalıyken hiç HTML üretilmez (sitenin ayarı, boş liste, geçersiz ayar)', () => {
    for (const ayar of [KAPALI, { ...ACIK, kimlik: '' }, { ...ACIK, alanAdlari: ['localhost'] }, null]) {
      expect(satir({ ayar })).toBe('');
      expect(dilekceGeriBildirim(ayar)).toBe('');
      expect(sayimKarari(ayar)).toBe('');
    }
    expect(prosedurIcerik(veri, { ayar: KAPALI })).not.toContain('geri-bildirim');
    // Sitenin ayarı açık: satırlar ve karar betiği build'e girer (görünüp görünmemesine sayfada, adrese göre karar verilir)
    expect(prosedurIcerik(veri)).toContain('class="geri-bildirim');
    expect(sayimKarari(siteAyari)).toContain('<script>');
  });

  it('düğmelerde görünür yazı; ikonlar ekran okuyucudan gizli; ✕ "Kapat"; teşekkür mesajı canlı bölgede', () => {
    const h = satir();
    expect(h).toMatch(/<button type="button" data-oy="evet" [^>]*><i class="fas fa-thumbs-up" aria-hidden="true"><\/i>Evet<\/button>/);
    expect(h).toMatch(/<button type="button" data-oy="hayir" [^>]*><i class="fas fa-thumbs-down" aria-hidden="true"><\/i>Hayır<\/button>/);
    expect(h).toMatch(/<button type="button" data-kapat [^>]*aria-label="Kapat"><i class="fas fa-xmark" aria-hidden="true"><\/i><\/button>/);
    expect(h).toContain('<p data-tesekkur class="text-gray-800" role="status" aria-live="polite"></p>');
    // Dokunma alanı en az 44 × 44 px
    for (const d of h.match(/<button [^>]+>/g)) expect(d).toMatch(/min-h-\[44px\] min-w-\[44px\]|w-11 h-11/);
    expect(h).not.toMatch(/[\u{1F44D}\u{1F44E}✕✖]/u); // emoji yok
  });

  it('veri nitelikleri: olay adları, işlem, hata bildir bilgisi (kaçışlı)', () => {
    const h = satir({ bolum: 'A"<b>' });
    expect(h).toContain('data-geri-bildirim="veraset" data-evet="anlasilir-evet" data-hayir="anlasilir-hayir" data-sayfa="Nasıl Yapılır?" data-bolum="A&quot;&lt;b&gt;"');
    expect(dilekceGeriBildirim(ACIK)).toMatch(/^<div id="dilekce-geri-bildirim" class="dk-geri-bildirim-yer no-print[^"]*">\s*<div class="geri-bildirim [^"]*" data-geri-bildirim="" data-evet="dilekce-kolay-evet" data-hayir="dilekce-kolay-hayir" data-sayfa="Dilekçe"/);
    expect(dilekceGeriBildirim(ACIK)).toContain('Dilekçeyi hazırlamak kolay ve anlaşılır mıydı?');
  });

  it('Nasıl Yapılır?: her işlem bölümünde bir satır; "Dikkat" kutusunun altında, kaynak satırının üstünde', () => {
    const html = prosedurIcerik(veri, { ayar: ACIK });
    const bolumler = html.split('<section id="').slice(1);
    expect(bolumler).toHaveLength(13);
    for (const i of veri.islemler) {
      const b = bolumler.find((x) => x.startsWith(`${i.bolumId}"`));
      const satirYeri = b.indexOf('class="geri-bildirim ');
      expect((b.match(/class="geri-bildirim /g) ?? []).length, i.id).toBe(1);
      expect(b, i.id).toContain(`data-geri-bildirim="${i.id}"`);
      expect(b.indexOf('class="dikkat-kutusu'), i.id).toBeLessThan(satirYeri);
      expect(satirYeri, i.id).toBeLessThan(b.indexOf('Kaynaklar</p>'));
      expect(b).toContain(`data-bolum="${i.baslik}"`);
    }
    for (const id of ['genel-bilgi', 'sss']) expect(bolumler.find((x) => x.startsWith(`${id}"`))).not.toContain('geri-bildirim');
  });
});

describe('ilk boyamadan önce karar veren betik (sayimKarari) = sayimAcik', () => {
  const betik = sayimKarari(ACIK).replace(/^<script>|<\/script>$/g, '');
  const karar = (o) => {
    const siniflar = [];
    const pencere = { fetch: o.fetch, doNotTrack: o.window?.doNotTrack };
    runInNewContext(betik, { window: pencere, navigator: o.navigator, location: o.location, document: { documentElement: { classList: { add: (s) => siniflar.push(s) } } } });
    return siniflar.includes('sayim-acik');
  };
  const ortamlar = [];
  for (const href of ['https://cekismesiz.example/prosedurler.html', 'https://www.cekismesiz.example/dilekce.html?tur=veraset', 'https://baska.example/', 'https://xcekismesiz.example/', 'http://localhost:4173/', 'https://abc.trycloudflare.com/'])
    for (const navigator of [{}, { doNotTrack: '1' }, { doNotTrack: 'yes' }, { doNotTrack: '0' }, { msDoNotTrack: '1' }, { globalPrivacyControl: true }, { globalPrivacyControl: false }, { webdriver: true }])
      for (const window of [{}, { doNotTrack: '1' }])
        for (const fetch of [() => {}, undefined]) ortamlar.push({ location: new URL(href), navigator, window, fetch });

  it(`${ortamlar.length} ortamda ikisi aynı kararı veriyor; en az birinde açık`, () => {
    let acik = 0;
    for (const o of ortamlar) {
      expect(karar(o), JSON.stringify({ ...o, location: o.location.href })).toBe(sayimAcik(ACIK, o));
      acik += sayimAcik(ACIK, o) ? 1 : 0;
    }
    expect(acik).toBeGreaterThan(0);
  });

  it('alan adı listesi betiğe kaçışlı yazılır', () => {
    expect(sayimKarari(ACIK)).toContain('["cekismesiz.example","www.cekismesiz.example"].indexOf(location.hostname)');
  });

  it('betik ve satır yalnızca Nasıl Yapılır? ve dilekçe sayfalarında', () => {
    for (const s of ['prosedurler', 'dilekce']) expect(readFileSync(`${s}.html`, 'utf8').match(/<!--@sayimKarari-->/g), s).toHaveLength(1);
    for (const s of ['index', 'yardim', 'islemler', 'hakkimizda']) expect(readFileSync(`${s}.html`, 'utf8'), s).not.toMatch(/sayimKarari|GeriBildirim/);
    expect(readFileSync('dilekce.html', 'utf8').match(/<!--@dilekceGeriBildirim-->/g)).toHaveLength(1);
  });
});
