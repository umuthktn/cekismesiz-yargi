// Bekçi denetimlerinin ortak rapor parçaları: çıkış kodları, Markdown kaçışı, başlık, hata raporu, sınıra sığdırma.

export const CIKIS = { ayni: 0, degisti: 1, hata: 2 };

// GitHub issue gövdesi en çok 65.536 karakter alır; rapor bunun altında kalır
export const RAPOR_SINIRI = 60_000;

/** Kaynaktan gelen metni Markdown'da olduğu gibi gösterir (biçim, bağlantı ve @anma oluşmaz). */
export const md = (s) => s.replace(/[\\`*_~[\]<>|#]/g, '\\$&').replace(/@/g, '@\u2060');

const tarihYaz = (d) => new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'Europe/Istanbul' }).format(d);

/** Raporun başı. İlk satırdaki işaret, iş akışında çıkış kodunu doğrular. */
export const basKisim = (sonuc, simdi, baslik) => [`<!-- bekci-sonuc: ${sonuc} -->`, `# ${baslik}`, '', `**Tarih:** ${tarihYaz(simdi)}`, ''];

/** Hata raporu: karşılaştırma yapılamadı; bir değişiklik olduğu anlamına gelmez. */
export function hataRaporu(hatalar, simdi, baslik, komut = 'npm run bekci') {
  return [
    ...basKisim('hata', simdi, baslik),
    '**Özet:** Karşılaştırma yapılamadı. Bu, kaynakta bir şeyin değiştiği anlamına gelmez.',
    '',
    'Hatalar:',
    '',
    ...hatalar.map((h) => `- ${md(h)}`),
    '',
    `Geçici bir bağlantı sorunuysa iş yeniden çalıştırılabilir. Sürüyorsa bekçi yerelde çalıştırılır (\`${komut}\`).`,
    '',
  ].join('\n');
}

/** Denetimin hata sonucu: { sonuc: 'hata', cikis: 2, rapor, ozet, hatalar } */
export const hataSonucu = (hatalar, simdi, baslik, komut) => ({ sonuc: 'hata', cikis: CIKIS.hata, rapor: hataRaporu(hatalar, simdi, baslik, komut), ozet: `karşılaştırma yapılamadı (${hatalar.length} hata)`, satirlar: [], hatalar });

/**
 * Başlıklı listeleri rapora yazar; sınıra sığmayan satırların yerine kaç satırın yazılmadığı yazılır.
 * gruplar: [{ baslik, satirlar: [...] }] (boş gruplar atlanır)
 */
export function gruplariYaz(bas, gruplar, son, sinir, komut) {
  const pay = 250 * gruplar.length; // grup başlıkları ve "sığmadı" satırları için
  let rapor = bas.join('\n');
  const sonMetin = son.join('\n');
  for (const g of gruplar.filter((x) => x.satirlar.length)) {
    rapor += `\n## ${g.baslik} (${g.satirlar.length})\n\n`;
    let yazilan = 0;
    for (const s of g.satirlar.map(md)) {
      if (rapor.length + s.length + sonMetin.length + pay > sinir) break;
      rapor += `- ${s}\n`;
      yazilan++;
    }
    if (yazilan < g.satirlar.length) rapor += `- _(${g.satirlar.length - yazilan} satır rapor sınırına sığmadı; tamamı için: \`${komut}\`)_\n`;
  }
  return `${rapor}\n${sonMetin}`;
}
