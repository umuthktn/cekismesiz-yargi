import { describe, expect, it } from 'vitest';
import { bildirimLinkleri, hataBildirBaglantisi } from '../src/lib/hata-bildir.js';
import { SITE } from '../src/data/site.js';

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

  it('GitHub bağlantısı yeni issue formunu doldurur', () => {
    const u = new URL(l.github);
    expect(u.origin + u.pathname).toBe(`https://github.com/${SITE.github}/issues/new`);
    expect(u.searchParams.get('title')).toBe('[Hata bildirimi] Nasıl Yapılır? – Veraset İlamı');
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
