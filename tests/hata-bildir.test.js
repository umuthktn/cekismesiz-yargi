import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SABLON, bildirimLinkleri, guvenliAdres, hataBildirBaglantisi } from '../src/lib/hata-bildir.js';
import { SITE } from '../src/data/site.js';

const sablon = readFileSync(`.github/ISSUE_TEMPLATE/${SABLON}`, 'utf8').replace(/\r\n/g, '\n');
const sablonAlanlari = [...sablon.matchAll(/^ {2}- type: (\w+)\n(?: {4}id: ([\w-]+)\n)?/gm)].map((m) => [m[1], m[2] ?? null]);

describe('İçerikte hata bildir', () => {
  const l = bildirimLinkleri({ sayfa: 'Nasıl Yapılır?', bolum: 'Veraset İlamı', adres: 'https://ornek.com/prosedurler.html#veraset' });

  it('e-posta taslağı doğru adrese, sayfa ve bölüm başlığıyla gider', () => {
    expect(l.eposta.startsWith(`mailto:${SITE.eposta}?subject=`)).toBe(true);
    const u = new URL(l.eposta);
    expect(u.searchParams.get('subject')).toBe('[Hata bildirimi] Nasıl Yapılır? – Veraset İlamı');
    const govde = u.searchParams.get('body');
    expect(govde).toContain('Sayfa: https://ornek.com/prosedurler.html#veraset');
    expect(govde).toContain('Bölüm: Veraset İlamı');
    expect(govde).toMatch(/kişisel bilgilerinizi yazmayın/);
  });

  it('GitHub bağlantısı içerik hatası formunu açar; sayfa, bölüm ve adres alanlarını doldurur', () => {
    const u = new URL(l.github);
    expect(u.origin + u.pathname).toBe(`https://github.com/${SITE.github}/issues/new`);
    expect([...u.searchParams.keys()]).toEqual(['template', 'title', 'sayfa', 'bolum', 'adres']);
    expect(u.searchParams.get('template')).toBe('icerik-hatasi.yml');
    expect(u.searchParams.get('title')).toBe('[Hata bildirimi] Nasıl Yapılır? – Veraset İlamı');
    expect(u.searchParams.get('sayfa')).toBe('Nasıl Yapılır?');
    expect(u.searchParams.get('bolum')).toBe('Veraset İlamı');
    expect(u.searchParams.get('adres')).toBe('https://ornek.com/prosedurler.html#veraset');
    expect(u.searchParams.has('body')).toBe(false); // gövdeyi form oluşturur
  });

  it('doldurulan her parametre formdaki bir alanın kimliğiyle birebir aynı', () => {
    const kimlikler = sablonAlanlari.map(([, id]) => id).filter(Boolean);
    expect(kimlikler).toEqual(['sayfa', 'bolum', 'adres', 'yanlis', 'dogrusu', 'kaynak']);
    const u = new URL(bildirimLinkleri({ sayfa: 'Dilekçe', bolum: 'X', adres: 'https://ornek.com/dilekce.html?tur=isim' }).github);
    for (const p of [...u.searchParams.keys()].filter((k) => !['template', 'title'].includes(k))) expect(kimlikler, p).toContain(p);
  });

  it('bölüm ve adres yoksa o alanlar bağlantıya girmez', () => {
    const u = new URL(bildirimLinkleri({ sayfa: 'Hakkımızda' }).github);
    expect([...u.searchParams.keys()]).toEqual(['template', 'title', 'sayfa']);
  });

  it.each([
    ['adliye, tapu, ad ve T.C. parametreleri atılır', 'https://ornek.com/dilekce.html?tur=tapu&adliye=Of&tapu=Nil%C3%BCfer+Tapu+M%C3%BCd%C3%BCrl%C3%BC%C4%9F%C3%BC&ad=Ay%C5%9Fe&tc=10000000146', 'https://ornek.com/dilekce.html?tur=tapu'],
    ['işlem kimliği ve bölüm kalır', 'https://ornek.com/islemler.html?il=34&islem=veraset#veraset-ilami', 'https://ornek.com/islemler.html?islem=veraset#veraset-ilami'],
    ['işlem kimliği biçiminde olmayan tur atılır', 'https://ornek.com/dilekce.html?tur=Ay%C5%9Fe%20Y%C4%B1lmaz', 'https://ornek.com/dilekce.html'],
    ['bölüm bağlantısı biçiminde olmayan # atılır', 'https://ornek.com/prosedurler.html#Ay%C5%9Fe%20Y%C4%B1lmaz', 'https://ornek.com/prosedurler.html'],
    ['adres değil', 'javascript:alert(1)', ''],
    ['boş', '', ''],
  ])('sayfa adresi: %s', (_, adres, beklenen) => {
    expect(guvenliAdres(adres)).toBe(beklenen);
    const { eposta, github } = bildirimLinkleri({ sayfa: 'Dilekçe', adres });
    for (const baglanti of [decodeURIComponent(eposta), decodeURIComponent(github)]) {
      for (const kisisel of ['adliye', 'tapu=', 'Nilüfer', 'Ayşe', '10000000146', 'il=34', 'javascript']) expect(baglanti).not.toContain(kisisel);
    }
  });

  it('bölüm yoksa başlıkta tire olmaz', () => {
    const u = new URL(bildirimLinkleri({ sayfa: 'Hakkımızda' }).eposta);
    expect(u.searchParams.get('subject')).toBe('[Hata bildirimi] Hakkımızda');
    expect(u.searchParams.get('body')).not.toContain('Bölüm:');
  });

  it('bağlantı HTML’i JS olmadan da çalışan mailto içerir ve kaçış uygular', () => {
    const html = hataBildirBaglantisi({ sayfa: 'A"<b>', bolum: 'x' });
    expect(html).toContain('href="mailto:');
    expect(html).toContain('data-hata-bildir');
    expect(html).not.toContain('<b>');
  });
});

describe('GitHub issue şablonu (içerik hatası)', () => {
  it('issue formu: ad, açıklama, başlık, etiket; en üstte kişisel bilgi uyarısı', () => {
    expect(sablon).toMatch(/^name: İçerik hatası$/m);
    expect(sablon).toMatch(/^description: .+$/m);
    expect(sablon).toMatch(/^labels: \[icerik-hatasi\]$/m);
    expect(sablon).toMatch(/^title: '\[Hata bildirimi\] '$/m);
    expect(sablonAlanlari[0]).toEqual(['markdown', null]);
    expect(sablon).toContain('**Bu bildirim herkese açıktır; ad, T.C. kimlik no, adres gibi kişisel bilgi yazmayın.**');
  });

  it('alanlar: sayfa, bölüm, adres, ne yanlış, doğrusu ne (zorunlu), kaynak (isteğe bağlı)', () => {
    expect(sablonAlanlari.slice(1)).toEqual([
      ['input', 'sayfa'],
      ['input', 'bolum'],
      ['input', 'adres'],
      ['textarea', 'yanlis'],
      ['textarea', 'dogrusu'],
      ['input', 'kaynak'],
    ]);
    const zorunlu = (id) => sablon.slice(sablon.indexOf(`id: ${id}\n`)).split(/\n {2}- type:/)[0].includes('required: true');
    expect(['sayfa', 'yanlis', 'dogrusu'].map(zorunlu)).toEqual([true, true, true]);
    expect(['bolum', 'adres', 'kaynak'].map(zorunlu)).toEqual([false, false, false]);
    expect(sablon).toMatch(/label: Kaynak \(isteğe bağlı\)/);
  });

  it('boş issue kapalı; e-posta ile bildirme iletişim bağlantısı olarak duruyor', () => {
    const config = readFileSync('.github/ISSUE_TEMPLATE/config.yml', 'utf8');
    expect(config).toMatch(/^blank_issues_enabled: false\r?$/m);
    expect(config).toContain(`url: mailto:${SITE.eposta}`);
    expect(config).toMatch(/- name: E-posta ile bildir/);
  });
});
