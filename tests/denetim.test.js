// Son otomatik denetim tarihi (src/lib/denetim.js, src/data/denetim.json, scripts/denetim-tarihi.mjs): footer satırı,
// tarih seçimi ve biçimi, Hakkımızda açıklaması.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import denetimVerisi from '../src/data/denetim.json';
import { DENETIMLER } from '../scripts/lib/bekci.mjs';
import { DENETIM_ADLARI, denetimCumlesi, sonDenetimTarihi, tarihCoz, tarihYaz, yilEki } from '../src/lib/denetim.js';
import { altBilgi } from '../src/render/kabuk.js';

const ayni = (t) => ({ mevzuat: t, adliye: t, tapu: t });

describe('veri', () => {
  it('denetim.json: bekçinin üç denetimi için birer tarih (YYYY-AA-GG), gelecekte değil', () => {
    expect(Object.keys(denetimVerisi).sort()).toEqual([...DENETIM_ADLARI].sort());
    expect([...DENETIM_ADLARI].sort()).toEqual(Object.keys(DENETIMLER).sort());
    const yarin = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    for (const t of Object.values(denetimVerisi)) {
      expect(tarihCoz(t), t).not.toBeNull();
      expect(t <= yarin, t).toBe(true);
    }
  });
});

describe('footer satırı', () => {
  it('örnek cümle', () => {
    expect(denetimCumlesi(ayni('2027-01-03'))).toBe("Mevzuat, adliye ve tapu bilgileri en son 3 Ocak 2027'de otomatik olarak denetlendi.");
  });

  it('tarihler farklıysa en eskisi yazılır', () => {
    expect(sonDenetimTarihi({ mevzuat: '2027-02-03', adliye: '2026-12-03', tapu: '2027-01-03' })).toBe('2026-12-03');
    expect(denetimCumlesi({ mevzuat: '2027-02-03', adliye: '2027-01-03', tapu: '2026-12-31' })).toContain('31 Aralık 2026');
  });

  it.each([
    ['boş tarih', { mevzuat: '2027-01-03', adliye: '', tapu: '2027-01-03' }],
    ['null', { mevzuat: '2027-01-03', adliye: '2027-01-03', tapu: null }],
    ['eksik denetim', { mevzuat: '2027-01-03', adliye: '2027-01-03' }],
    ['geçersiz gün', ayni('2027-02-30')],
    ['biçim bozuk', ayni('3 Ocak 2027')],
    ['hiç veri yok', undefined],
  ])('tarih yoksa satır yok: %s', (_, d) => {
    expect(denetimCumlesi(d)).toBe('');
    expect(altBilgi({ denetim: d })).not.toContain('otomatik olarak denetlendi');
  });

  it('footer\'da satır ve açıklamaya bağlantı; denetim verisi verilmezse satır yok', () => {
    const html = altBilgi({ denetim: ayni('2027-01-03') });
    expect(html).toContain("Mevzuat, adliye ve tapu bilgileri en son 3 Ocak 2027'de otomatik olarak denetlendi.");
    expect(html).toContain('href="hakkimizda.html#denetim"');
    expect(altBilgi()).not.toContain('denetlendi');
  });

  it('Türkçe ay adları', () => {
    const aylar = Array.from({ length: 12 }, (_, i) => tarihYaz(`2027-${String(i + 1).padStart(2, '0')}-01`).split(' ')[1]);
    expect(aylar).toEqual(['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']);
    expect(tarihYaz('2027-01-09')).toBe('9 Ocak 2027'); // gün başında sıfır yok
  });

  it.each([
    [2026, "'da"], // yirmi altı
    [2027, "'de"], // yirmi yedi
    [2028, "'de"], // sekiz
    [2029, "'da"], // dokuz
    [2030, "'da"], // otuz
    [2031, "'de"], // bir
    [2033, "'te"], // üç
    [2034, "'te"], // dört
    [2035, "'te"], // beş
    [2040, "'ta"], // kırk
    [2050, "'de"], // elli
    [2060, "'ta"], // altmış
    [2070, "'te"], // yetmiş
    [2080, "'de"], // seksen
    [2090, "'da"], // doksan
    [2100, "'de"], // yüz
    [2010, "'da"], // on
    [2020, "'de"], // yirmi
    [2000, "'de"], // bin
  ])('yılın eki: %i%s', (yil, ek) => expect(yilEki(yil)).toBe(ek));
});

describe('tarih yazıcı (scripts/denetim-tarihi.mjs)', () => {
  const calistir = (...secenek) => {
    const d = mkdtempSync(join(tmpdir(), 'denetim-'));
    const dosya = join(d, 'denetim.json');
    writeFileSync(dosya, `${JSON.stringify(ayni('2026-12-02'), null, 2)}\n`);
    const c = spawnSync(process.execPath, ['scripts/denetim-tarihi.mjs', ...secenek, '--dosya', dosya], { encoding: 'utf8' });
    const sonuc = { cikis: c.status, veri: JSON.parse(readFileSync(dosya, 'utf8')), cikti: c.stdout + c.stderr };
    rmSync(d, { recursive: true });
    return sonuc;
  };

  it('yalnızca verilen denetimlerin tarihi değişir', () => {
    const s = calistir('mevzuat', 'tapu', '--tarih', '2027-01-03');
    expect(s.cikis).toBe(0);
    expect(s.veri).toEqual({ mevzuat: '2027-01-03', adliye: '2026-12-02', tapu: '2027-01-03' });
  });

  it('ad verilmezse hiçbir şey değişmez; varsayılan tarih bugündür', () => {
    expect(calistir('--tarih', '2027-01-03').veri).toEqual(ayni('2026-12-02'));
    const bugun = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
    expect(calistir('adliye').veri.adliye).toBe(bugun);
  });

  it('bilinmeyen denetim veya geçersiz tarih hatadır; dosya değişmez', () => {
    for (const s of [calistir('noter'), calistir('mevzuat', '--tarih', '2027-13-01')]) {
      expect(s.cikis).not.toBe(0);
      expect(s.veri).toEqual(ayni('2026-12-02'));
    }
  });
});

describe('Hakkımızda', () => {
  const html = readFileSync('hakkimizda.html', 'utf8');
  const bolum = html.slice(html.indexOf('<section id="denetim"'), html.indexOf('</section>', html.indexOf('<section id="denetim"')));

  it('otomatik denetimin ne yaptığını ve baktığı resmî kaynakları anlatır', () => {
    for (const s of ['mevzuat.gov.tr', 'Hâkimler ve Savcılar Kurulu', 'Adli Yargı Rehberi', 'Adalet Bakanlığı', 'Tapu ve Kadastro Genel Müdürlüğü', 'Ayda bir']) expect(bolum).toContain(s);
    expect(bolum).toContain('siteyi kendisi değiştirmez');
  });

  it('"Son kontrol" (insan) ile otomatik denetim ayrı anlatılır ve karıştırılmaz', () => {
    expect(bolum).toContain('“Son kontrol” tarihi');
    expect(bolum).toContain('Bu kontrolü bir insan yapar.');
    expect(bolum).toContain('içeriğin yeniden gözden geçirildiği anlamına gelmez');
  });
});
