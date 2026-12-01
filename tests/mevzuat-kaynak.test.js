// Kaynak testi: islemler.json'daki her madde atfı (kaynaklar, dayanak, metin içi atıflar, dilekçe hukuki nedenleri)
// mevzuat.gov.tr'den indirilip repoya kaydedilen resmî metinde (scripts/kaynak/mevzuat/, npm run veri:mevzuat)
// gerçekten var mı? Kanun bazında denetlenir: TMK atfı TMK metninde, TTK atfı TTK metninde aranır.
// Atıfları toplayan ve çözen kod mevzuat bekçisiyle ortaktır (scripts/lib/mevzuat-atif.mjs).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import veri from '../src/data/islemler.json';
import { atifMaddeleri, atiflariTopla, metindekiAtiflar } from '../scripts/lib/mevzuat-atif.mjs';
import { KANUNLAR, MEVZUAT_KLASORU, kayitliMetin, maddeleriAyir, resmiAdres } from '../scripts/lib/mevzuat-metin.mjs';

const maddeler = Object.fromEntries(Object.keys(KANUNLAR).map((k) => [k, maddeleriAyir(kayitliMetin('.', k) ?? '')]));

const atiflar = atiflariTopla(veri);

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
    ['m. 403–415', ['403', '404', '405', '406', '407', '408', '409', '410', '411', '412', '413', '414', '415']],
    ['m. 71/A–71/C', ['71/A', '71/B', '71/C']],
    ['m. 382/2-b-19', ['382']],
    ['m. 382/2-a-4', ['382']],
    ['m. 124/2', ['124']],
    ['m. 778 (bono), 818 (çek)', ['778', '818']],
    ['m. 2 ve 4', ['2', '4']],
    ['m. 757, 759', ['757', '759']],
    ['m. 818/1-s', ['818']],
  ])('%s → %j', (atif, beklenen) => expect(atifMaddeleri(atif)).toEqual(beklenen));

  it.each([['m. beş'], ['m. 5–'], ['m. 9–3'], ['m. 5–7–9'], ['m. 71/A–72/C'], ['m. ']])('anlaşılmayan atıf (%s) hata verir', (atif) => {
    expect(() => atifMaddeleri(atif)).toThrow('Çözülemeyen madde atfı');
  });
});

describe('metin içindeki atıfların bulunması', () => {
  const coz = (metin) => metindekiAtiflar(metin, veri.mevzuat).map((a) => `${a.kanun} ${a.madde}`);

  it.each([
    ['belgedir (TMK m. 598).', ['TMK m. 598']],
    ['<b>(HMK m. 382/2-b-2; TMK m. 131)</b>', ['HMK m. 382/2-b-2', 'TMK m. 131']],
    ['4721 sayılı Türk Medeni Kanunu m. 605, 606, 609; 6100 sayılı Hukuk Muhakemeleri Kanunu m. 382 ve devamı.', ['TMK m. 605, 606, 609', 'HMK m. 382']],
    ['4787 sayılı Kanun m. 2 ve 4', ['AMK m. 2 ve 4']],
    ['(Noterlik Kanunu m. 71/A)', ['NK m. 71/A']],
    ['(5490 sayılı Kanun m. 36)', ['NHK m. 36']],
    ['Tapu Sicili Tüzüğü m. 74', ['TST m. 74']],
    ['Türk Medeni Kanunu m. 606\'da öngörülen', ['TMK m. 606']],
    ['HMK m. 382/1’deki ölçütlere göre', ['HMK m. 382/1']],
    ['(TTK m. 762, 35)', ['TTK m. 762, 35']],
    // Listenin devamı gibi duran ama madde olmayan sayılar
    ['(TMK m. 407, 2/3/2024 tarihli 7499 sayılı Kanunla değişik)', ['TMK m. 407']],
    ['TMK m. 124, 4787 sayılı Kanun m. 4', ['TMK m. 124', 'AMK m. 4']],
    ['TMK m. 33, 5 yıl geçmiş olmalıdır', ['TMK m. 33']],
    // Kanun adı tekrarlanmayan atıf önceki kanunundur
    ['çeke TTK m. 818 ile uygulanır. Çekte yalnızca m. 757–763 ile m. 764’ün birinci fıkrası', ['TTK m. 818', 'TTK m. 757–763', 'TTK m. 764']],
    ['Kanun beş sebep sayar; adım 3 ve 5. sınıf m. yok', []],
  ])('%s → %j', (metin, beklenen) => expect(coz(metin)).toEqual(beklenen));

  it.each([['m. 5 uyarınca'], ['Anayasa m. 41'], ['(TMK m. 5) ve İİK m. 8'], ['2004 sayılı Kanun m. 8'], ['TMK m. 5 ve 2004 sayılı Kanunun ilgili m. 8']])(
    'kanunu belirlenemeyen atıf (%s) sessizce atlanmaz',
    (metin) => expect(() => coz(metin)).toThrow('Hangi kanuna ait olduğu çözülemeyen atıf'),
  );
});

describe('kaynak testi: her atıf resmî metinde var', () => {
  it('denetlenecek atıf var: her işlemin kaynakları, dikkat maddeleri ve dilekçe hukuki nedenleri', () => {
    expect(atiflar.length).toBeGreaterThanOrEqual(300);
    for (const i of veri.islemler) {
      const bolumler = atiflar.filter((a) => a.kimlik === i.id).map((a) => a.bolum);
      expect(bolumler, i.id).toEqual(expect.arrayContaining(['Prosedür', 'Prosedür (kaynak listesi)', expect.stringMatching(/^Dikkat: “/), 'Dilekçe: HUKUKİ NEDENLER']));
    }
    for (const k of ['genel', 'sss', 'sihirbaz']) expect(atiflar.some((a) => a.kimlik === k), k).toBe(true);
  });

  it('verideki her "m. N" yazımı bir atıf olarak çözülüyor; madde başka biçimde yazılmıyor', () => {
    const metinler = [];
    const gez = (d) => {
      if (typeof d === 'string') metinler.push(d);
      else if (d && typeof d === 'object' && !(d.kanun && d.madde)) Object.values(d).forEach(gez);
    };
    gez({ ...veri, mevzuat: null });
    for (const m of metinler) {
      expect(metindekiAtiflar(m, veri.mevzuat).length, m).toBe((m.match(/(?<!\p{L})m\. ?\d/gu) ?? []).length);
      expect(m).not.toMatch(/\d+['’.]?\s*(?:nci|ncı|ncu|ncü|inci|ıncı|uncu|üncü)?\s*madde|\bmadde(?:si|nin)?\s+\d|\bmd\.\s*\d|§/iu);
    }
  });

  it.each(atiflar.map((a) => [`${a.kanun} ${a.madde}`, `${a.kimlik} → ${a.bolum}`, a]))('%s (%s)', (_, yer, a) => {
    expect(KANUNLAR[a.kanun], `${yer}: ${a.kanun} için kayıtlı metin yok`).toBeDefined();
    for (const no of a.maddeler) expect(maddeler[a.kanun].has(no), `${yer}: ${a.kanun} m. ${no} metinde yok`).toBe(true);
  });
});
