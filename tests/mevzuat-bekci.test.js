// Mevzuat bekçisi (scripts/mevzuat-bekci.mjs): ağ kullanmadan, sahte metinlerle. Sahte kayıtlı metinler geçici bir
// klasöre yazılır; "güncel" metin sahte indirme fonksiyonundan gelir.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import gercekVeri from '../src/data/islemler.json';
import { RAPOR_SINIRI, ayniMetin, bekciCalistir, kelimeFarki, mulgaMi, normallestir } from '../scripts/lib/mevzuat-bekci.mjs';
import { indir } from '../scripts/lib/mevzuat-indir.mjs';
import { KANUNLAR, MEVZUAT_KLASORU, kayitliMetin } from '../scripts/lib/mevzuat-metin.mjs';

// ---- Sahte veri ve sahte kanun metinleri
const veri = {
  mevzuat: gercekVeri.mevzuat,
  genel: { bloklar: [{ html: '<p>Çekişmesiz yargı (HMK m. 3).</p>' }], kaynaklar: [] },
  islemler: [
    {
      id: 'veraset',
      kisaBaslik: 'Veraset İlamı',
      prosedur: { bloklar: [{ html: 'Belge verilir (TMK m. 5).' }], kaynaklar: [{ kanun: 'TMK', madde: 'm. 5–6' }] },
      sikHatalar: [{ baslik: 'Süreyi kaçırmak', metin: '…', dayanak: [{ kanun: 'TMK', madde: 'm. 5/2' }] }],
      dilekce: { hukukiNedenler: '4721 sayılı Türk Medeni Kanunu m. 6; 6100 sayılı Hukuk Muhakemeleri Kanunu m. 3 ve devamı.', alanlar: [] },
    },
    {
      id: 'vesayet',
      kisaBaslik: 'Vasi Atanması',
      prosedur: { bloklar: [], kaynaklar: [{ kanun: 'TMK', madde: 'm. 7' }] },
      sikHatalar: [],
      dilekce: { hukukiNedenler: '', alanlar: [{ etiket: 'Sebep', aciklama: 'Kanun sebepleri sayar (TMK m. 8).' }] },
    },
  ],
  sss: [],
  sihirbaz: {},
};
const ADET = 20;
const madde = (n) => `Madde ${n}- Bu ${n} sayılı maddenin birinci cümlesidir.[${n}]\nHâkim, ${n} gün içinde karar verir.`;
const kanun = (degisen = {}, adet = ADET) =>
  ['SAHTE KANUN', 'Kanun Numarası : 1', 'BİRİNCİ KISIM', ...Array.from({ length: adet }, (_, i) => degisen[i + 1] ?? madde(i + 1)).filter((m) => m !== 'YOK')].join('\n');
const kayit = (metin) => `Kaynak: sahte\nResmî sayfa: sahte\nİndirme tarihi: 2026-11-27\nÜretici: test\n----\n${metin}\n`;
const SIMDI = new Date('2026-12-03T05:23:00Z');

let klasor;
const ozet = (d) => readdirSync(d).sort().map((f) => f + createHash('md5').update(readFileSync(join(d, f))).digest('hex')).join();
beforeAll(() => {
  klasor = mkdtempSync(join(tmpdir(), 'bekci-'));
  writeFileSync(join(klasor, KANUNLAR.TMK.dosya), kayit(kanun()));
  writeFileSync(join(klasor, KANUNLAR.HMK.dosya), kayit(kanun()));
});
afterAll(() => rmSync(klasor, { recursive: true, force: true }));

/** guncel: { TMK: metin | Error } (verilmeyen kanun kayıtlıyla aynı) */
async function calistir(guncel = {}, ek = {}) {
  const once = ozet(klasor);
  const sahteIndir = vi.fn(async (ad) => {
    const g = guncel[ad] ?? kanun();
    if (g instanceof Error) throw g;
    return { metin: g };
  });
  const s = await bekciCalistir({ veri, kok: '.', kaynak: klasor, indir: sahteIndir, simdi: SIMDI, ...ek });
  expect(ozet(klasor), 'kayıtlı metinler değişmez').toBe(once);
  return { ...s, sahteIndir };
}
const durumlar = (s) => Object.fromEntries(s.sonuclar.filter((x) => x.durum !== 'ayni').map((x) => [`${x.kanun} ${x.no}`, x.durum]));

describe('değişiklik yok → 0', () => {
  it('metin aynıysa çıkış 0; yalnızca atıf yapılan kanunlar indirilir', async () => {
    const s = await calistir();
    expect([s.sonuc, s.cikis]).toEqual(['ayni', 0]);
    expect(s.sonuclar.map((x) => `${x.kanun} ${x.no}`)).toEqual(['HMK 3', 'TMK 5', 'TMK 6', 'TMK 7', 'TMK 8']);
    expect(s.sahteIndir.mock.calls.map(([ad]) => ad)).toEqual(['HMK', 'TMK']);
    expect(s.rapor).toContain('bekci-sonuc: ayni');
    expect(s.rapor).toContain('3 Aralık 2026');
    expect(s.rapor).toContain('2026-11-27');
  });

  it.each([
    ['dipnot numarası kaydı', (m) => m.replace(/\[(\d+)\]/g, (_, n) => `[${Number(n) + 7}]`)],
    ['dipnot eklendi', (m) => m.replace(/karar verir\./g, 'karar verir.[3]')],
    ['dipnot kalktı', (m) => m.replace(/\[\d+\]/g, '')],
    ['fazladan boşluk ve bölünmez boşluk', (m) => m.replace(/ gün/g, '   gün ')],
    ['madde başında boşluk', (m) => m.replace(/- Bu/g, ' -Bu')],
    ['satır sonları', (m) => m.replace(/cümlesidir/g, 'cümle­sidir').replace(/\. *\n?Hâkim/g, '.\nHâkim')],
    ['CRLF', (m) => m.replace(/\n/g, '\r\n')],
    ['cümle ortasında satır sonu', (m) => m.replace(/gün içinde/g, 'gün\niçinde')],
  ])('yalancı alarm yok: %s', async (_, boz) => {
    const s = await calistir({ TMK: boz(kanun()), HMK: boz(kanun()) });
    expect(durumlar(s)).toEqual({});
    expect(s.cikis).toBe(0);
  });

  it('atıf yapılmayan bir madde değişirse ses çıkarmaz', async () => {
    const s = await calistir({ TMK: kanun({ 12: 'Madde 12- Bambaşka bir metin.' }) });
    expect(s.cikis).toBe(0);
  });
});

describe('değişiklik var → 1', () => {
  it('bir kelimesi değişen madde: doğru işlemler, bölümler, bağlantı, eski ve yeni metin raporda', async () => {
    const s = await calistir({ TMK: kanun({ 5: madde(5).replace('5 gün', '10 gün') }) });
    expect([s.sonuc, s.cikis]).toEqual(['degisti', 1]);
    expect(durumlar(s)).toEqual({ 'TMK 5': 'degisti' });
    expect(s.rapor).toContain('bekci-sonuc: degisti');
    expect(s.rapor).toContain('## TMK m. 5: değişti');
    expect(s.rapor).toContain('https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=4721&MevzuatTur=1&MevzuatTertip=5');
    // Yalnızca bu maddeye atıf yapan işlem ve bölümler
    expect(s.rapor).toContain('**Veraset İlamı:** Prosedür (m. 5) · Prosedür (kaynak listesi) (m. 5–6) · Dikkat: “Süreyi kaçırmak” (m. 5/2)');
    expect(s.rapor).not.toContain('Vasi Atanması');
    // Değişen kelime görünür, gerisi olduğu gibi
    expect(s.rapor).toContain('> Hâkim, ~~5~~ gün içinde karar verir.');
    expect(s.rapor).toContain('> Hâkim, **10** gün içinde karar verir.');
  });

  it('dilekçe hukuki nedenleri ve alan açıklamaları da raporda', async () => {
    const s = await calistir({ TMK: kanun({ 6: `${madde(6)}\n(Ek fıkra:1/12/2026-9999/1 md.) Yeni fıkra.`, 8: 'Madde 8- Yeni metin.' }) });
    expect(durumlar(s)).toEqual({ 'TMK 6': 'degisti', 'TMK 8': 'degisti' });
    expect(s.rapor).toContain('Dilekçe: HUKUKİ NEDENLER (m. 6)');
    expect(s.rapor).toContain('**Vasi Atanması:** Dilekçe: “Sebep” alanı (m. 8)');
    expect(s.rapor).toContain('**(Ek fıkra:1/12/2026-9999/1 md.) Yeni fıkra.**');
  });

  it('yalnızca "(Değişik: …)" notu eklenmişse de değişikliktir', async () => {
    const s = await calistir({ TMK: kanun({ 7: madde(7).replace('Madde 7- ', 'Madde 7- (Değişik: 1/12/2026-9999/1 md.) ') }) });
    expect(durumlar(s)).toEqual({ 'TMK 7': 'degisti' });
  });

  it('tamamı mülga olan madde: yürürlükten kalkmış', async () => {
    const s = await calistir({ TMK: kanun({ 7: 'Madde 7- (Mülga: 1/12/2026-9999/4 md.)[21]' }) });
    expect(s.cikis).toBe(1);
    expect(durumlar(s)).toEqual({ 'TMK 7': 'kalkmis' });
    expect(s.rapor).toContain('## TMK m. 7: yürürlükten kalkmış');
    expect(s.rapor).toContain('**Vasi Atanması:** Prosedür (kaynak listesi) (m. 7)');
  });

  it('güncel metinde bulunmayan madde: yürürlükten kalkmış', async () => {
    const s = await calistir({ TMK: kanun({ 7: 'YOK' }) });
    expect(s.cikis).toBe(1);
    expect(durumlar(s)).toEqual({ 'TMK 7': 'kalkmis' });
    expect(s.rapor).toContain('(Madde güncel metinde yok.)');
  });

  it('taban metin güncellenmiş ama site hâlâ mülga maddeye atıf yapıyorsa uyarı sürer', async () => {
    const mulga = kanun({ 7: 'Madde 7- (Mülga: 1/12/2026-9999/4 md.)' });
    const d = mkdtempSync(join(tmpdir(), 'bekci-'));
    writeFileSync(join(d, KANUNLAR.TMK.dosya), kayit(mulga));
    writeFileSync(join(d, KANUNLAR.HMK.dosya), kayit(kanun()));
    const s = await calistir({ TMK: mulga }, { kaynak: d });
    expect(durumlar(s)).toEqual({ 'TMK 7': 'kalkmis' });
    expect(s.rapor).toContain('kayıtlı metinde de yürürlükten kalkmış');
    rmSync(d, { recursive: true });
  });

  it('rapor GitHub issue sınırına sığar; sığmayan maddenin yeri ve bağlantısı yine yazar', async () => {
    const uzun = (n) => `Madde ${n}- ${Array.from({ length: 4000 }, (_, i) => `kelime${n}x${i}`).join(' ')}`;
    const s = await calistir({ TMK: kanun({ 5: uzun(5), 6: uzun(6), 7: uzun(7), 8: uzun(8) }) });
    expect(s.rapor.length).toBeLessThanOrEqual(RAPOR_SINIRI);
    for (const n of [5, 6, 7, 8]) expect(s.rapor).toContain(`## TMK m. ${n}: değişti`);
    expect(s.rapor).toContain('Rapor sınırına sığmadığı için');
  });
});

describe('hata → 2 (hiçbir zaman "değişti" değil)', () => {
  it('bir kanun bile inmezse hata; başka kanundaki değişiklik raporlanmaz, bütün hatalar yazılır', async () => {
    const s = await calistir({ TMK: new Error('TMK: bağlantı kurulamadı (ETIMEDOUT)'), HMK: kanun({ 3: 'Madde 3- Değişmiş.' }) });
    expect([s.sonuc, s.cikis, s.sonuclar]).toEqual(['hata', 2, []]);
    expect(s.rapor).toContain('bekci-sonuc: hata');
    expect(s.rapor).toContain('TMK: bağlantı kurulamadı (ETIMEDOUT)');
    expect(s.rapor).not.toContain('HMK m. 3');
    const iki = await calistir({ TMK: new Error('HTTP 500'), HMK: new Error('HMK: HTTP 503') });
    expect(iki.hatalar).toEqual(['HMK: HTTP 503', 'TMK: HTTP 500']);
  });

  it.each([
    ['hiç madde yok', 'Bakım çalışması nedeniyle hizmet verilemiyor.'],
    ['yarım inmiş (20 yerine 15 madde)', kanun({}, 15)],
    ['10 maddeden az', kanun({}, 9)],
  ])('madde sayısı anormal: %s', async (_, metin) => {
    const s = await calistir({ TMK: metin });
    expect(s.cikis).toBe(2);
    expect(s.hatalar[0]).toMatch(/^TMK: güncel metinde \d+ madde bulundu, kayıtlı metinde 20/);
  });

  it('kayıtlı metin yoksa veya atıf yapılan madde kayıtlı metinde yoksa hata; ağa çıkılmaz', async () => {
    const d = mkdtempSync(join(tmpdir(), 'bekci-'));
    writeFileSync(join(d, KANUNLAR.TMK.dosya), kayit(kanun()));
    const s = await calistir({}, { kaynak: d });
    expect(s.cikis).toBe(2);
    expect(s.hatalar[0]).toMatch(/^HMK: kayıtlı metin yok/);
    expect(s.sahteIndir).not.toHaveBeenCalled();
    const olmayan = structuredClone(veri);
    olmayan.islemler[1].prosedur.kaynaklar = [{ kanun: 'TMK', madde: 'm. 900' }];
    const s2 = await calistir({}, { veri: olmayan });
    expect(s2.hatalar).toEqual(['TMK m. 900: kayıtlı metinde yok (Vasi Atanması, Prosedür (kaynak listesi))']);
    expect(s2.sahteIndir).not.toHaveBeenCalled();
    rmSync(d, { recursive: true });
  });

  it('çözülemeyen atıf hatadır', async () => {
    const bozuk = structuredClone(veri);
    bozuk.islemler[0].dilekce.hukukiNedenler = 'Anayasa m. 41';
    const s = await calistir({}, { veri: bozuk });
    expect(s.cikis).toBe(2);
    expect(s.hatalar[0]).toMatch(/Anayasa m\. 41/);
  });

  it('komut satırı: kayıtlı metin yoksa ve tanınmayan seçenekte çıkış kodu 2, raporda hata', () => {
    const bos = mkdtempSync(join(tmpdir(), 'bekci-'));
    const rapor = join(bos, 'rapor.md');
    const c = spawnSync(process.execPath, ['scripts/mevzuat-bekci.mjs', '--kaynak', bos, '--rapor', rapor], { encoding: 'utf8' });
    expect(c.status).toBe(2);
    expect(readFileSync(rapor, 'utf8')).toMatch(/bekci-sonuc: hata[\s\S]*kayıtlı metin yok/);
    const c2 = spawnSync(process.execPath, ['scripts/mevzuat-bekci.mjs', '--rapor', rapor, '--kaynak', bos, '--yanlis'], { encoding: 'utf8' });
    expect(c2.status).toBe(2);
    rmSync(bos, { recursive: true });
  });
});

describe('gerçek veri ve gerçek kayıtlı metinler (sahte indirmeyle)', () => {
  const ayni = async (ad) => ({ metin: kayitliMetin('.', ad) });

  it('kayıtlı metinler kendisiyle karşılaştırılınca değişiklik yok; site yürürlükten kalkmış maddeye atıf yapmıyor', async () => {
    const s = await bekciCalistir({ veri: gercekVeri, kok: '.', indir: ayni });
    expect(s.hatalar).toEqual([]);
    expect(durumlar(s)).toEqual({});
    expect(s.sonuclar.length).toBeGreaterThanOrEqual(90);
  });

  it('TMK m. 407 değişirse yalnızca vesayet; prosedür, Dikkat ve dilekçe bölümleri raporda', async () => {
    const s = await bekciCalistir({
      veri: gercekVeri,
      kok: '.',
      indir: async (ad) => ({ metin: kayitliMetin('.', ad).replace('bulunan ergin bir kişi, isteği üzerine', 'bulunan bir kişi, isteği üzerine') }),
    });
    expect(durumlar(s)).toEqual({ 'TMK 407': 'degisti' });
    const bolum = s.rapor.slice(s.rapor.indexOf('## TMK m. 407'));
    expect(bolum).toMatch(/\*\*Vasi Atanması:\*\* Prosedür \(m\. 407\)/);
    expect(bolum).toMatch(/Dikkat: “/);
    expect(bolum).toMatch(/Dilekçe: HUKUKİ NEDENLER \(m\. 403–415, 419, 420\)/);
    expect([...bolum.matchAll(/^- \*\*(.+?):\*\*/gm)].map((m) => m[1])).toEqual(['Vasi Atanması']);
  });

  it('bekçi kodu mevzuat klasörüne yazmaz', () => {
    for (const f of ['scripts/lib/mevzuat-bekci.mjs', 'scripts/lib/mevzuat-indir.mjs', 'scripts/lib/mevzuat-atif.mjs', 'scripts/lib/mevzuat-metin.mjs']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/writeFile|appendFile|mkdir|rmSync|unlink|createWriteStream/);
    expect(readFileSync('scripts/mevzuat-bekci.mjs', 'utf8').match(/writeFileSync\(/g)).toEqual(['writeFileSync(']);
    expect(readFileSync('scripts/mevzuat-bekci.mjs', 'utf8')).toContain('writeFileSync(raporYolu, s.rapor)');
    expect(MEVZUAT_KLASORU).toBe('scripts/kaynak/mevzuat');
  });
});

describe('karşılaştırma yardımcıları', () => {
  it('normalleştirme dipnotu ve boşluğu atar; (Değişik …), (Mülga …), (…) kalır', () => {
    expect(normallestir('Madde 5-  (Değişik: 1/1/2020-1/1 md.)[12] (…)[3]\r\n (Mülga fıkra: x)  ')).toBe('Madde 5- (Değişik: 1/1/2020-1/1 md.) (…)\n(Mülga fıkra: x)');
    expect(ayniMetin('MADDE 5-(1) Metin', 'MADDE 5- (1)  Metin')).toBe(true);
    expect(ayniMetin('Metin.', 'Metin. (Mülga: x)')).toBe(false);
  });

  it('mülga: yalnızca maddenin tamamı kalkmışsa', () => {
    expect(mulgaMi('Madde 61- (Mülga: 4/11/2004-5253/38 md.)')).toBe(true);
    expect(mulgaMi('MADDE 66- (Mülga: 11/10/2011-KHK-666/1 md.)[28]')).toBe(true);
    expect(mulgaMi('Madde 71/A – (Mülga:1/1/2026-1/1 md.)')).toBe(true);
    expect(mulgaMi('Madde 5- (1) (Mülga fıkra: 1/1/2026-1/1 md.)\n(2) Yürürlükteki fıkra.')).toBe(false);
    expect(mulgaMi('Madde 5- (Mülga birinci cümle: 1/1/2026-1/1 md.) İkinci cümle.')).toBe(false);
    expect(mulgaMi('Madde 5- (Mülga: 1/1/2026-1/1 md.) (Yeniden Düzenleme: 2/2/2026-2/2 md.) Yeni metin.')).toBe(false);
  });

  it('kelime farkı: ortadaki değişiklik, ekleme ve silme', () => {
    const farkli = (l) => l.filter((x) => x.fark).map((x) => x.k);
    const f = kelimeFarki('Mirasçılar üç ay içinde reddedebilir.', 'Mirasçılar altı ay içinde mirası reddedebilir.');
    expect(farkli(f.eski)).toEqual(['üç']);
    expect(farkli(f.yeni)).toEqual(['altı', 'mirası']);
    expect(farkli(kelimeFarki('a b c', 'a b c').yeni)).toEqual([]);
    expect(farkli(kelimeFarki('a b', '').eski)).toEqual(['a', 'b']);
  });
});

describe('indirme', () => {
  const html = (n) => `<html><head><title>x</title></head><body>${Array.from({ length: n }, (_, i) => `<p>Madde ${i + 1}- Metin.</p>`).join('')}</body></html>`;
  const yanit = (status, govde = '') => ({ ok: status === 200, status, text: async () => govde });
  const al = (fetchFn) => indir('TMK', KANUNLAR.TMK, fetchFn, [0, 0]);

  it('metni ve madde sayısını döner; adres mevzuat.gov.tr', async () => {
    const f = vi.fn(async () => yanit(200, html(12)));
    expect(await al(f)).toMatchObject({ maddeSayisi: 12 });
    expect(f.mock.calls[0][0]).toMatch(/^https:\/\/www\.mevzuat\.gov\.tr\/.*MevzuatNo=4721/);
  });

  it('geçici bağlantı hatasında ve 5xx\'te yeniden dener; en çok üç deneme', async () => {
    const f = vi.fn().mockRejectedValueOnce(Object.assign(new Error('x'), { code: 'ETIMEDOUT' })).mockResolvedValueOnce(yanit(503)).mockResolvedValueOnce(yanit(200, html(12)));
    expect(await al(f)).toMatchObject({ maddeSayisi: 12 });
    const hep = vi.fn().mockRejectedValue(Object.assign(new Error('x'), { code: 'ETIMEDOUT' }));
    await expect(al(hep)).rejects.toThrow('TMK: bağlantı kurulamadı (ETIMEDOUT)');
    expect(hep).toHaveBeenCalledTimes(3);
  });

  it('kalıcı HTTP hatası, yönlendirme ve maddesiz sayfa hatadır; yeniden denenmez', async () => {
    for (const kod of [404, 302, 403]) {
      const f = vi.fn(async () => yanit(kod));
      await expect(al(f)).rejects.toThrow(`TMK: HTTP ${kod}`);
      expect(f).toHaveBeenCalledTimes(1);
    }
    await expect(al(async () => yanit(200, '<p>Bakım</p>'))).rejects.toThrow('TMK: sayfada madde bulunamadı (0)');
    await expect(al(async () => yanit(200, ''))).rejects.toThrow('TMK: sayfada madde bulunamadı (0)');
  });
});

describe('GitHub Actions iş akışı', () => {
  const yml = readFileSync('.github/workflows/mevzuat-bekcisi.yml', 'utf8').replace(/\r\n/g, '\n');

  it('ayda bir ve elle; en dar izinler; yalnızca GitHub\'ın kendi action\'ları', () => {
    expect(yml).toContain("- cron: '23 5 3 * *'");
    expect(yml).toMatch(/^ {2}workflow_dispatch:/m);
    expect(yml).not.toMatch(/^ {2}(push|pull_request|pull_request_target):/m);
    expect(yml).toMatch(/^permissions:\n {2}contents: read\n {2}issues: write\n\n/m);
    expect(yml.match(/permissions:/g)).toHaveLength(1);
    expect([...yml.matchAll(/uses: (\S+)/g)].map((m) => m[1])).toEqual(['actions/checkout@v7', 'actions/setup-node@v7']);
    expect(yml).toMatch(/^ {10}node-version-file: \.nvmrc$/m);
  });

  it('kabuk betiklerine ifade gömülmez; etiketler ve rapor kullanılır', () => {
    const betikler = [...yml.matchAll(/^( +)run: \|\n((?:\1 {2}.*\n|\n)+)/gm)].map((m) => m[2]);
    expect(betikler.length).toBeGreaterThanOrEqual(2);
    for (const b of betikler) expect(b).not.toContain('${{');
    for (const s of ['mevzuat-degisikligi', 'bekci-hatasi', 'bekci-raporu.md', 'gh issue create', 'gh issue comment', 'gh label create']) expect(yml).toContain(s);
  });

  it('rapor dosyası depoya girmez', () => expect(readFileSync('.gitignore', 'utf8')).toMatch(/^bekci-raporu\.md$/m));
});
