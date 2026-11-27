// İçerik verisinin tutarlılık testleri: hukuki içerik JSON'da durduğu için
// yapısal hatalar (eksik alan, tanımsız kaynak, kırık şablon) burada yakalanır.
import { describe, expect, it } from 'vitest';
import iller from '../src/data/il-ilce.json';
import veri from '../src/data/islemler.json';
import { ustMenu } from '../src/render/kabuk.js';
import { dilekceOnBilgi, islemKartlari, prosedurIcerik } from '../src/render/icerik.js';
import { sihirbazIlkSoru, soruHtml } from '../src/render/sihirbaz.js';
import { readFileSync } from 'node:fs';
import { adliyeOtomatikMi, dilekceBaglantisi } from '../src/lib/dilekce-baglantisi.js';
import { kosulDegerleri } from '../src/lib/kosul.js';

describe('islemler.json', () => {
  it.each(veri.islemler.map((i) => [i.id, i]))('%s işleminde gerekli alanlar var', (_, i) => {
    for (const k of ['bolumId', 'baslik', 'kisaBaslik', 'ikon', 'ozet', 'prosedur', 'basvuru', 'dilekce']) expect(i[k], k).toBeTruthy();
    expect(i.prosedur.kaynaklar.length).toBeGreaterThan(0);
  });

  it('her kaynak tanımlı bir kanuna işaret eder', () => {
    const tum = [...veri.genel.kaynaklar, ...veri.islemler.flatMap((i) => i.prosedur.kaynaklar)];
    for (const k of tum) expect(veri.mevzuat[k.kanun], k.kanun).toBeDefined();
  });

  it.each(veri.islemler.map((i) => [i.id, i.dilekce]))('%s dilekçesindeki her {alan} ve koşul formda tanımlı', (_, d) => {
    const alanlar = new Map(d.alanlar.map((a) => [a.id, a]));
    // Seçime bağlı koşulun alanı bir seçim alanı, değerleri de o alanın seçenekleri olmalı
    const kosulGecerli = (k, yer) => {
      const a = alanlar.get(k.alan);
      expect(a, `${yer}: ${k.alan} tanımsız`).toBeDefined();
      if (k.dolu) return;
      expect(a.tip, `${yer}: ${k.alan}`).toBe('secim');
      for (const deger of kosulDegerleri(k)) expect(a.secenekler, yer).toContain(deger);
    };
    const satirlar = [...[].concat(d.konu), d.davali, d.ekTaraf?.sablon, d.hukukiNedenler, ...d.aciklamalar, ...d.deliller, ...d.sonuc, ...d.ekler].filter(Boolean);
    for (const s of satirlar) {
      const metin = typeof s === 'string' ? s : s.metin;
      for (const [, k] of metin.matchAll(/\{(\w+)\}/g)) expect(alanlar.has(k), `{${k}} tanımsız`).toBe(true);
      if (typeof s !== 'string') kosulGecerli(s.kosul, metin);
    }
    if (d.ekTaraf?.kosul) kosulGecerli(d.ekTaraf.kosul, 'ekTaraf');
    for (const a of d.alanlar) {
      if (a.gerekliEger) kosulGecerli(a.gerekliEger, `${a.id}.gerekliEger`);
      if (a.gizleEger) kosulGecerli(a.gizleEger, `${a.id}.gizleEger`);
      for (const k of [].concat(a.enAzGecmis ?? [])) if (k.kosul) kosulGecerli(k.kosul, `${a.id}.enAzGecmis`);
      if (a.oncesiOlamaz) expect(alanlar.get(a.oncesiOlamaz.alan)?.tip, `${a.id}.oncesiOlamaz`).toBe('date');
    }
    for (const i of d.imzalar) expect(alanlar.has(i.alan), i.alan).toBe(true);
    expect(alanlar.has('adliye') && alanlar.has('adSoyad') && alanlar.has('tcNo') && alanlar.has('adres')).toBe(true);
  });

  it.each(veri.islemler.map((i) => [i.id, i.dilekce]))('%s dilekçesinde isimden sonra çekim eki yok', (_, d) => {
    // "{ad}'ın" gibi ekler isme göre yanlış çıkabilir (Ali'nın)
    expect(JSON.stringify(d)).not.toMatch(/\}'/);
  });

  it('işlem kimlikleri ve bölüm kimlikleri benzersiz', () => {
    const ids = veri.islemler.map((i) => i.id);
    const bolumler = veri.islemler.map((i) => i.bolumId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(bolumler).size).toBe(bolumler.length);
  });
});

describe('il-ilce.json', () => {
  it('81 il ve 973 ilçe içerir', () => {
    expect(iller).toHaveLength(81);
    expect(iller.reduce((t, il) => t + il.ilceler.length, 0)).toBe(973);
  });
});

describe('build sırasında üretilen HTML', () => {
  it('prosedür sayfası her işlem için bir bölüm içerir', () => {
    const html = prosedurIcerik(veri);
    for (const i of veri.islemler) expect(html).toContain(`id="${i.bolumId}"`);
  });
  it('işlem kartları her işlem için bir buton içerir', () => {
    const html = islemKartlari(veri);
    for (const i of veri.islemler) expect(html).toContain(`data-islem="${i.id}"`);
  });
  it('menüde aktif sayfa işaretlenir', () => {
    expect(ustMenu('prosedurler')).toMatch(/href="prosedurler\.html" aria-current="page"/);
  });
  it('"Nasıl Yapılır?" sayfasında gövde metni geniş ekranda ~70 karakterle sınırlı; telefonda kural yok', () => {
    expect(readFileSync('prosedurler.html', 'utf8')).toMatch(/id="prosedur-icerik" class="okuma-genisligi/);
    const css = readFileSync('src/styles/main.css', 'utf8');
    const kural = css.match(/@media \(min-width: 768px\) \{\s*\.okuma-genisligi :is\(p, li\) \{\s*max-width: (\d+)ch;/);
    expect(kural, 'kural md (768 px) medya sorgusunun içinde olmalı').not.toBeNull();
    expect(Number(kural[1])).toBeLessThanOrEqual(72);
    // Kutular da aynı genişlikte (bloklar.js → prosedur-kutu)
    expect(prosedurIcerik(veri)).toContain('prosedur-kutu');
  });
  it('dilekçe formu tek sütun (en fazla 640 px); alan parçaları arasında tek tip boşluk kuralı var', () => {
    const form = readFileSync('dilekce.html', 'utf8').match(/<form id="dilekce-form"[^>]*>/)[0];
    expect(form).toMatch(/grid-cols-1/);
    expect(form).not.toMatch(/md:grid-cols-2/);
    expect(form).toMatch(/max-w-\[40rem\]/);
    const css = readFileSync('src/styles/main.css', 'utf8');
    expect(css).toMatch(/\.dk-alan > \* \+ \* \{\s*margin-top: 0\.375rem;/);
    // Yalnızca boş paragraf boşluksuz kalır (input ve textarea da :empty sayılır)
    expect(css).toMatch(/\.dk-alan > p:empty/);
    expect(readFileSync('src/pages/dilekce.js', 'utf8')).not.toMatch(/text-xs/); // 13 px altı yazı yok
  });
  it('mobil menü düğmesinin dokunma alanı 44×44 px; satır yüksekliğini değiştirmez', () => {
    const buton = ustMenu('index').match(/<button id="menu-toggle"[^>]*>/)[0];
    expect(buton).toMatch(/\bw-11\b/); // 2.75rem = 44 px
    expect(buton).toMatch(/\bh-11\b/);
    expect(buton).toMatch(/-my-1\b/); // 44 − 2×4 = 36 px: logonun yüksekliği
    expect(buton).toMatch(/aria-label="Menüyü aç"/);
  });
  it('dilekçe sayfasının başlığı ve notu, modül betiğini beklemeden satır içi betikle yazılır', () => {
    const html = dilekceOnBilgi(veri);
    expect(readFileSync('dilekce.html', 'utf8')).toContain('<!--@dilekceOnBilgi-->');
    expect(html.startsWith('<script>') && html.endsWith('</script>')).toBe(true);
    for (const i of veri.islemler) expect(html).toContain(JSON.stringify(i.dilekce.baslik));
    // Bilinmeyen veya kötü niyetli ?tur= değeri (ör. __proto__) yazılmaz; metin HTML olarak yorumlanmaz
    expect(html).toContain('Object.prototype.hasOwnProperty.call(b, tur)');
    expect(html).not.toContain('innerHTML');
    // Veride "<" geçse bile betik etiketi kapanmaz
    const kopya = structuredClone(veri);
    kopya.islemler[0].dilekce.not = 'x</script><!--y';
    const kotu = dilekceOnBilgi(kopya);
    expect(kotu.match(/<\/script>/g)).toHaveLength(1);
    expect(kotu).not.toContain('<!--');
  });
  it('sihirbazın ilk sorusu build sırasında yardim.html sayfasına gömülür (footer kaymaz, JS kapalıyken de görünür)', () => {
    const { sorular, baslangic } = veri.sihirbaz;
    const html = sihirbazIlkSoru(veri);
    expect(readFileSync('yardim.html', 'utf8')).toMatch(/<div id="sihirbaz"[^>]*>[\s\S]*<!--@sihirbazIlkSoru-->[\s\S]*<\/div>/);
    expect(html).toContain(sorular[baslangic].soru);
    expect(html).toContain('Soru 1');
    expect(html.match(/data-secenek=/g)).toHaveLength(sorular[baslangic].secenekler.length);
    expect(html).not.toContain('data-geri'); // ilk soruda "Geri" yok
    // Sayfadaki JS sonraki soruları aynı fonksiyonla çizer: ilk soru gömülüyle birebir aynı
    expect(soruHtml(sorular[baslangic], { numara: 1, geri: false })).toBe(html);
  });
});

describe('belgeler', () => {
  it.each(veri.islemler.map((i) => [i.id, i]))('%s işleminin en az bir belgesi var', (_, i) => {
    expect(i.belgeler.length).toBeGreaterThan(0);
    for (const b of i.belgeler) expect(b.metin).toBeTruthy();
  });
});

describe('dilekçe alanları', () => {
  const tipler = new Set(['text', 'tc', 'date', 'textarea', 'secim']);
  it.each(veri.islemler.map((i) => [i.id, i.dilekce]))('%s: alan tipleri geçerli, seçim alanlarının seçenekleri var', (_, d) => {
    for (const a of d.alanlar) {
      expect(tipler.has(a.tip), `${a.id}: ${a.tip}`).toBe(true);
      if (a.tip === 'secim') expect(a.secenekler?.length).toBeGreaterThan(1);
    }
  });
});

describe('dilekçe alanlarının açıklamaları ("Bu alana ne yazmalıyım?")', () => {
  it.each(veri.islemler.map((i) => [i.id, i.dilekce]))('%s: her alanın açıklaması, nereden bulunacağı ve örneği dolu', (_, d) => {
    for (const a of d.alanlar) {
      for (const k of ['aciklama', 'nereden', 'ornek']) {
        expect(typeof a[k], `${a.id}.${k}`).toBe('string');
        expect(a[k].trim().length, `${a.id}.${k}`).toBeGreaterThan(3);
      }
    }
  });

  it('"Davalı" geçen her alanın açıklaması karşı tarafla anlaşmazlık olmadığını ve kurumun usul gereği yazıldığını söyler', () => {
    const davali = veri.islemler.flatMap((i) => i.dilekce.alanlar.filter((a) => /davalı/i.test(`${a.etiket} ${a.aciklama}`)));
    expect(davali.map((a) => a.id).sort()).toEqual(['nufusMudurlugu', 'tapuMudurlugu']);
    for (const a of davali) {
      expect(a.aciklama, a.id).toMatch(/anlaşmazlığınız yoktur/);
      expect(a.aciklama, a.id).toMatch(/usul gereği/);
    }
  });
});

describe('otomatik doldurma: yalnızca resmî listeden kesin çıkan alanlar', () => {
  const adres = (i, secim) => new URL(dilekceBaglantisi(i, secim), 'https://ornek.test/').searchParams;

  it.each(veri.islemler.map((i) => [i.id, i]))('%s: adliye alanı var; işlem penceresindeki bağlantı adliyeyi (otomatikse) taşıyor', (id, i) => {
    expect(i.dilekce.alanlar.some((a) => a.id === 'adliye')).toBe(true);
    const p = adres(i, { adliye: 'İstanbul Anadolu' });
    expect(p.get('tur')).toBe(id);
    expect(p.get('adliye')).toBe(adliyeOtomatikMi(i) ? 'İstanbul Anadolu' : null);
    // İlçe seçilmeden açılan bağlantı alan doldurmaz
    expect([...adres(i).keys()]).toEqual(['tur']);
  });

  it('isim davasındaki davalı nüfus müdürlüğü otomatik doldurulmaz; bağlantıya kişisel bilgi girmez', () => {
    const isim = veri.islemler.find((i) => i.id === 'isim');
    expect([...adres(isim, { adliye: 'Of', tapu: 'Hayrat Tapu Müdürlüğü' }).keys()].sort()).toEqual(['adliye', 'tur']);
  });
});

describe('yönlendirme sihirbazı', () => {
  const { sorular, bilgiler, baslangic } = veri.sihirbaz;
  const islemler = new Set(veri.islemler.map((i) => i.id));

  it('her seçenek var olan bir soruya, işleme veya bilgiye gider', () => {
    for (const [id, s] of Object.entries(sorular)) {
      for (const sec of s.secenekler) {
        const hedefler = [sec.sonraki, sec.islem, sec.bilgi].filter(Boolean);
        expect(hedefler, `${id}: ${sec.metin}`).toHaveLength(1);
        if (sec.sonraki) expect(sorular[sec.sonraki], sec.sonraki).toBeDefined();
        if (sec.islem) expect(islemler.has(sec.islem), sec.islem).toBe(true);
        if (sec.bilgi) expect(bilgiler[sec.bilgi], sec.bilgi).toBeDefined();
      }
    }
  });

  it('bütün sorulara başlangıçtan ulaşılabilir ve her işleme bir yol var', () => {
    const ulasilan = new Set();
    const ulasilanIslem = new Set();
    const sira = [baslangic];
    while (sira.length) {
      const id = sira.pop();
      if (ulasilan.has(id)) continue;
      ulasilan.add(id);
      for (const sec of sorular[id].secenekler) {
        if (sec.sonraki) sira.push(sec.sonraki);
        if (sec.islem) ulasilanIslem.add(sec.islem);
      }
    }
    expect([...ulasilan].sort()).toEqual(Object.keys(sorular).sort());
    expect([...ulasilanIslem].sort()).toEqual([...islemler].sort());
  });

  it('ara sorularda dörtten fazla konu seçeneği yok ("Aradığım konu burada yok" hariç; ana ekran bu kurala tabi değil)', () => {
    for (const [id, s] of Object.entries(sorular)) {
      if (id === baslangic) continue;
      const konular = s.secenekler.filter((x) => x.bilgi !== 'kapsam-disi');
      expect(konular.length, id).toBeLessThanOrEqual(4);
    }
  });

  it('ana ekran: beş konu ve "Aradığım konu burada yok"; çek/senet doğrudan kıymetli evrak işlemine gider', () => {
    expect(sorular[baslangic].secenekler.map((x) => x.metin)).toEqual([
      'Vefat eden bir yakınımla ilgili (miras)',
      'Adım, kimlik bilgilerim veya tapu kaydım',
      'Evlilik veya 18 yaşından küçüklerin işlemleri',
      'Kaybolan bir yakınım var veya vasi atanması gerekiyor',
      'Çekim, senedim veya poliçem kayboldu ya da çalındı',
      'Aradığım konu burada yok',
    ]);
    expect(sorular[baslangic].secenekler[4].islem).toBe('kiymetli-evrak');
    // "kimlik" sorusunda çek/senet seçeneği artık yok
    expect(sorular.kimlik.secenekler.some((x) => x.islem === 'kiymetli-evrak')).toBe(false);
    // Build sırasında gömülen ilk soru da altı seçenek içerir
    expect(sihirbazIlkSoru(veri).match(/data-secenek=/g)).toHaveLength(6);
    expect(sihirbazIlkSoru(veri)).toContain('Çekim, senedim veya poliçem kayboldu ya da çalındı');
  });

  it('yeni işlemlere istenen seçeneklerle ulaşılır', () => {
    const tum = Object.values(sorular).flatMap((s) => s.secenekler);
    const bul = (metin) => tum.find((x) => x.metin === metin);
    expect(bul('Vefat eden yakınımın vasiyetnamesi var veya vasiyetname buldum')?.islem).toBe('vasiyetname');
    expect(bul('Kendi işlerini yönetemeyen bir yakınım veya kendim için vasi atanması')?.islem).toBe('vesayet');
    expect(bul('Çekim, senedim veya poliçem kayboldu ya da çalındı')?.islem).toBe('kiymetli-evrak');
    const gaiplik = bul('Uzun süredir haber alınamayan veya kaybolan bir yakınım var');
    expect(sorular[gaiplik.sonraki].secenekler.some((x) => x.islem === 'gaiplik')).toBe(true);
  });

  it('bilgi sonuçlarındaki ilgili işlemler tanımlı', () => {
    for (const b of Object.values(bilgiler)) if (b.islem) expect(islemler.has(b.islem), b.islem).toBe(true);
  });
});

describe('İşlem penceresi', () => {
  it('her işlem hangi il ve ilçenin seçileceğini söyler', () => {
    for (const i of veri.islemler) expect(i.yerSecimi, i.id).toMatch(/seçin\.$/);
  });
  it('seçim alanı olan her dilekçe, formda neyin seçileceğini açıklar', () => {
    for (const i of veri.islemler) {
      const secimVar = i.dilekce.alanlar.some((a) => a.tip === 'secim');
      expect(Boolean(i.dilekce.formdaSecilecekler), i.id).toBe(secimVar);
    }
  });
  it('mahkemeye başvurulan her işlem adliye kutusunu gösterir; başvuru metinlerinde ilçe adı mahkeme adı gibi kullanılmaz', () => {
    for (const i of veri.islemler) {
      // Adliyesi otomatik bulunmayan işlemde (kıymetli evrak) adliye kutusu yerine uyarı ve HSK bağlantısı var
      if (!adliyeOtomatikMi(i)) {
        expect(i.basvuru.some((b) => b.tip === 'adliye'), i.id).toBe(false);
        expect(i.basvuru.find((b) => b.tip === 'uyari')?.html, i.id).toMatch(/ön bürosundan teyit edin/);
        expect(i.basvuru.find((b) => b.tip === 'baglantilar')?.baglantilar[0].url).toBe('https://www.hsk.gov.tr/adli-ve-idari-yargi-listesi');
        continue;
      }
      expect(i.basvuru.some((b) => b.tip === 'adliye'), i.id).toBe(true);
      expect(JSON.stringify(i.basvuru), i.id).not.toMatch(/\{yer\} (Sulh|Asliye|Aile|sulh|asliye|aile)/);
    }
  });
});

describe('"Dikkat edilmesi gerekenler" (sikHatalar)', () => {
  it.each(veri.islemler.map((i) => [i.id, i]))('%s: 3–5 madde; her maddenin başlığı, açıklaması ve tanımlı bir dayanağı var', (_, i) => {
    expect(i.sikHatalar.length).toBeGreaterThanOrEqual(3);
    expect(i.sikHatalar.length).toBeLessThanOrEqual(5);
    for (const m of i.sikHatalar) {
      expect(m.baslik.trim().length, 'başlık').toBeGreaterThan(5);
      expect(m.metin.trim().length, `${m.baslik}: açıklama`).toBeGreaterThan(20);
      expect(m.dayanak.length, `${m.baslik}: dayanak`).toBeGreaterThan(0);
      for (const d of m.dayanak) {
        expect(veri.mevzuat[d.kanun], `${m.baslik}: ${d.kanun}`).toBeDefined();
        expect(d.madde, m.baslik).toMatch(/^m\. \d+(\/[A-ZÇ])?$/);
      }
    }
  });

  it('dil yardımcı ve kaynaklı: suçlayıcı kalıp veya "uygulamada genelde" türü genelleme yok', () => {
    for (const m of veri.islemler.flatMap((i) => i.sikHatalar)) {
      expect(`${m.baslik} ${m.metin}`, m.baslik).not.toMatch(/sık yapılan hata|hata yapıyorsunuz|uygulamada|genelde|genellikle/i);
    }
  });

  it('her mevzuat kaydının kısa adı ve resmî adresi var', () => {
    for (const [k, m] of Object.entries(veri.mevzuat)) {
      expect(m.kisa, k).toBeTruthy();
      expect(m.url, k).toMatch(/^https:\/\/www\.mevzuat\.gov\.tr\/mevzuat\?MevzuatNo=\d+&MevzuatTur=\d&MevzuatTertip=5$/);
    }
  });

  it('"Nasıl Yapılır?" sayfasında her işlem bölümünün sonunda, kaynaklardan önce kutu olarak görünür', () => {
    const html = prosedurIcerik(veri);
    for (const i of veri.islemler) {
      const bolum = html.slice(html.indexOf(`<section id="${i.bolumId}"`));
      const kutu = bolum.indexOf(`id="${i.bolumId}-dikkat"`);
      expect(kutu, i.id).toBeGreaterThan(0);
      expect(kutu, `${i.id}: kutu kaynaklardan önce`).toBeLessThan(bolum.indexOf('Kaynaklar'));
      for (const m of i.sikHatalar) expect(bolum.slice(kutu)).toContain(m.baslik);
    }
  });

  it('işlem penceresinde ilgili kutuya giden bağlantı var', () => {
    expect(readFileSync('islemler.html', 'utf8')).toMatch(/id="dikkat-link"[^>]*>[\s\S]*Dikkat edilmesi gerekenler/);
    expect(readFileSync('src/pages/islemler.js', 'utf8')).toContain("$('dikkat-link').href = `prosedurler.html#${seciliIslem.bolumId}-dikkat`");
  });
});
