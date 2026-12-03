// "Paylaş" düğmesi (src/lib/paylas.js): paylaşılan adres yalnızca rehberin bölümü; paylaşım menüsü → pano → seçilebilir
// alan sırası; kullanıcı menüyü kapatırsa mesaj yok; düğmeler Nasıl Yapılır? bölümlerinde ve işlem penceresinde.
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import veri from '../src/data/islemler.json';
import { OLAYLAR, olayAdi } from '../src/lib/istatistik.js';
import { paylas, paylasimAdresi, paylasimMetni } from '../src/lib/paylas.js';
import { prosedurIcerik } from '../src/render/icerik.js';

const VERI = { title: 'Veraset İlamı (Mirasçılık Belgesi)', text: 'x', url: 'https://ornek.com/prosedurler.html#veraset' };

describe('paylaşılan adres', () => {
  it.each([
    ['https://ornek.com/prosedurler.html', 'veraset'],
    ['https://ornek.com/islemler.html?islem=tapu&il=16&ilce=Nil%C3%BCfer', 'tapu-kimlik-duzeltme'],
    ['https://ornek.com/dilekce.html?tur=tapu&adliye=Of&tapu=Nil%C3%BCfer+Tapu&ad=Ay%C5%9Fe&tc=10000000146#icerik', 'tapu-kimlik-duzeltme'],
    ['https://kullanici:parola@ornek.com:8443/a/b?c=d#e', 'gaiplik-karari'],
  ])('%s → yalnızca kök + rehberdeki bölüm', (sayfa, bolum) => {
    const adres = paylasimAdresi(sayfa, bolum);
    const u = new URL(sayfa);
    expect(adres).toBe(`${u.origin}/prosedurler.html#${bolum}`);
    for (const x of ['?', 'il=', 'ilce', 'adliye', 'tapu=', 'Ay%C5%9Fe', '10000000146', 'parola', 'icerik']) expect(adres).not.toContain(x);
  });

  it('her işlemin bölümü için doğru adres; geçersiz bölüm kimliği hata', () => {
    for (const i of veri.islemler) expect(paylasimAdresi('https://ornek.com/', i.bolumId)).toBe(`https://ornek.com/prosedurler.html#${i.bolumId}`);
    for (const kotu of ['', 'Veraset', 'a?b=c', 'a#b', '../x', 'a b', null]) expect(() => paylasimAdresi('https://ornek.com/', kotu)).toThrow('Geçersiz bölüm');
  });

  it('metin: işlemin paylaşım sorusu + site adı', () => {
    expect(paylasimMetni(veri.islemler.find((i) => i.id === 'veraset').paylasimSorusu)).toBe('Veraset İlamı (Mirasçılık Belgesi) nasıl alınır? Çekişmesiz Yargı Rehberi');
    for (const i of veri.islemler) {
      expect(i.paylasimSorusu, i.id).toMatch(/^\S.{5,70}\?$/);
      expect(i.paylasimSorusu, i.id).not.toMatch(/m\. \d/); // atıf yok; yalnızca soru
    }
  });
});

describe('paylaşım sırası', () => {
  const ortam = (navigator) => ({ navigator });

  it('paylaşım menüsü varsa o kullanılır; pano kullanılmaz', async () => {
    const share = vi.fn(async () => {});
    const writeText = vi.fn(async () => {});
    expect(await paylas(VERI, ortam({ share, clipboard: { writeText } }))).toBe('paylasildi');
    expect(share).toHaveBeenCalledWith(VERI);
    expect(writeText).not.toHaveBeenCalled();
  });

  it('kullanıcı menüyü kapatırsa (AbortError) mesaj yok, panoya da kopyalanmaz', async () => {
    const writeText = vi.fn(async () => {});
    const iptal = Object.assign(new Error('iptal'), { name: 'AbortError' });
    expect(await paylas(VERI, ortam({ share: vi.fn().mockRejectedValue(iptal), clipboard: { writeText } }))).toBe('iptal');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('paylaşım menüsü yoksa veya başka bir sebeple olmazsa pano; o da olmazsa seçilebilir alan', async () => {
    const writeText = vi.fn(async () => {});
    expect(await paylas(VERI, ortam({ clipboard: { writeText } }))).toBe('kopyalandi');
    expect(writeText).toHaveBeenCalledWith(VERI.url);
    const izinYok = Object.assign(new Error('izin'), { name: 'NotAllowedError' });
    expect(await paylas(VERI, ortam({ share: vi.fn().mockRejectedValue(izinYok), clipboard: { writeText } }))).toBe('kopyalandi');
    expect(await paylas(VERI, ortam({ clipboard: { writeText: vi.fn().mockRejectedValue(new Error('x')) } }))).toBe('goster');
    expect(await paylas(VERI, ortam({}))).toBe('goster');
  });
});

describe('düğmeler ve istatistik', () => {
  it('"paylas" olayı izinli; kimlik yalnızca işlem kimliği', () => {
    expect(OLAYLAR).toContain('paylas');
    expect(olayAdi('paylas', 'veraset')).toBe('paylas:veraset');
    expect(olayAdi('paylas', 'https://ornek.com/prosedurler.html#veraset')).toBeNull();
  });

  it('Nasıl Yapılır?: her işlem bölümünün başlığının yanında bir düğme; genel bilgi ve SSS\'te yok', () => {
    const bolumler = prosedurIcerik(veri).split('<section id="').slice(1);
    for (const i of veri.islemler) {
      const b = bolumler.find((x) => x.startsWith(`${i.bolumId}"`));
      expect((b.match(/data-paylas="/g) ?? []).length, i.id).toBe(1);
      expect(b).toContain(`data-paylas="${i.id}" data-bolum="${i.bolumId}"`);
      expect(b.indexOf('data-paylas=')).toBeLessThan(b.indexOf('</h2>') + 400); // başlık satırında
      expect(b).toContain(`aria-label="Paylaş: ${i.kisaBaslik}"><i class="fas fa-share-nodes" aria-hidden="true"></i>Paylaş</button>`);
    }
    for (const id of ['genel-bilgi', 'sss']) expect(bolumler.find((x) => x.startsWith(`${id}"`))).not.toContain('data-paylas');
  });

  it('işlem penceresinde başlığın yanında; JavaScript kapalıyken düğmeler gizli', () => {
    const islemler = readFileSync('islemler.html', 'utf8');
    expect(islemler).toMatch(/id="islem-baslik"[\s\S]{0,600}id="islem-paylas"/);
    expect(readFileSync('prosedurler.html', 'utf8')).toContain('<noscript><style>.paylas-dugme { display: none; }</style></noscript>');
  });

  it('kod adres çubuğunun sorgusunu ve form değerlerini kullanmaz; tarayıcıda saklamaz', () => {
    const kod = readFileSync('src/lib/paylas.js', 'utf8');
    expect(kod).not.toMatch(/location\.search|searchParams|localStorage|sessionStorage|document\.cookie|\.value\s*=/);
  });
});
