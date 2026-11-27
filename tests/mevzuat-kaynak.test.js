// Kaynak testi: islemler.json'daki her "kaynaklar" ve "dayanak" girdisindeki madde numarası, mevzuat.gov.tr'den
// indirilip repoya kaydedilen resmî metinde (scripts/kaynak/mevzuat/, npm run veri:mevzuat) gerçekten var mı?
// Kanun bazında denetlenir: TMK atfı TMK metninde, TTK atfı TTK metninde aranır.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import veri from '../src/data/islemler.json';
import { KANUNLAR, MEVZUAT_KLASORU, atifMaddeleri, kayitliMetin, maddeleriAyir, resmiAdres } from '../scripts/lib/mevzuat-metin.mjs';

const maddeler = Object.fromEntries(Object.keys(KANUNLAR).map((k) => [k, maddeleriAyir(kayitliMetin('.', k) ?? '')]));

// Her girdi: [nerede, { kanun, madde }]
const girdiler = [
  ...(veri.genel.kaynaklar ?? []).map((k) => ['Genel Bilgiler → kaynaklar', k]),
  ...veri.islemler.flatMap((i) => [
    ...i.prosedur.kaynaklar.map((k) => [`${i.id} → kaynaklar`, k]),
    ...(i.sikHatalar ?? []).flatMap((h) => h.dayanak.map((d) => [`${i.id} → dikkat: ${h.baslik}`, d])),
  ]),
];

describe('kayıtlı mevzuat metinleri', () => {
  it.each(Object.entries(KANUNLAR))('%s metni kayıtlı, başında kaynak adresi ve indirme tarihi var', (kanun, k) => {
    const dosya = readFileSync(`${MEVZUAT_KLASORU}/${k.dosya}`, 'utf8');
    expect(dosya).toMatch(new RegExp(`^Kaynak: https://www\\.mevzuat\\.gov\\.tr/anasayfa/MevzuatFihristDetayIframe\\?MevzuatTur=${k.tur}&MevzuatNo=${k.no}&MevzuatTertip=5`));
    expect(dosya).toMatch(/\nİndirme tarihi: \d{4}-\d{2}-\d{2}\n/);
    expect(maddeler[kanun].size, kanun).toBeGreaterThan(10);
  });

  it('madde sayıları kanunların bilinen uzunluğuyla tutarlı (ayrıştırma madde atlamıyor)', () => {
    const tam = (kanun, son) => Array.from({ length: son }, (_, i) => String(i + 1)).filter((n) => !maddeler[kanun].has(n));
    expect(tam('TMK', 1030)).toEqual([]);
    expect(tam('TTK', 1535)).toEqual([]);
    expect(tam('HMK', 452)).toEqual([]);
    expect(tam('NHK', 75)).toEqual([]);
    expect(tam('AMK', 11)).toEqual([]);
    expect(tam('TST', 92)).toEqual([]);
    for (const n of ['71/A', '71/B', '71/C']) expect(maddeler.NK.has(n), `NK ${n}`).toBe(true);
  });

  it('islemler.json\'daki her mevzuat kaydının metni kayıtlı ve adresi aynı kanunu gösteriyor', () => {
    for (const [kanun, m] of Object.entries(veri.mevzuat)) {
      expect(KANUNLAR[kanun], kanun).toBeDefined();
      expect(m.url, kanun).toBe(resmiAdres(KANUNLAR[kanun]));
    }
  });
});

describe('madde atıflarının çözülmesi', () => {
  it.each([
    ['m. 598', ['598']],
    ['m. 382–384', ['382', '383', '384']],
    ['m. 71/A–71/C', ['71/A', '71/C']],
    ['m. 382/2-b-19', ['382']],
    ['m. 2 ve 4', ['2', '4']],
    ['m. 757, 759', ['757', '759']],
    ['m. 818/1-s', ['818']],
  ])('%s → %j', (atif, beklenen) => expect(atifMaddeleri(atif)).toEqual(beklenen));
});

describe('kaynak testi: her atıf resmî metinde var', () => {
  it('denetlenecek atıf var (her işlemin kaynakları ve dikkat maddeleri)', () => {
    expect(girdiler.length).toBeGreaterThanOrEqual(50);
    for (const i of veri.islemler) expect(girdiler.some(([yer]) => yer.startsWith(`${i.id} →`)), i.id).toBe(true);
  });

  it.each(girdiler.map(([yer, k]) => [`${k.kanun} ${k.madde}`, yer, k]))('%s (%s)', (_, yer, k) => {
    expect(KANUNLAR[k.kanun], `${yer}: ${k.kanun} için kayıtlı metin yok`).toBeDefined();
    for (const no of atifMaddeleri(k.madde)) expect(maddeler[k.kanun].has(no), `${yer}: ${k.kanun} m. ${no} metinde yok`).toBe(true);
  });
});
