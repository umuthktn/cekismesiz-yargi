# İşlemler sayfasındaki uydurma adres/saat bilgisini kaldırır; doğrulanmış başvuru yeri,
# belge listesi ve resmi/harita bağlantıları gösteren yeni showAddressInfo fonksiyonunu yazar.
YENI = r'''// Başvuru yeri ve gerekli belgeleri göster
        // Not: Adres ve çalışma saati uydurmamak için harita araması ve resmi kaynak bağlantısı veriyoruz.
        function haritaLinki(sorgu) {
            return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(sorgu);
        }

        function baglanti(href, metin) {
            return `<a href="${href}" target="_blank" rel="noopener noreferrer" class="inline-block mt-1 mr-3 text-indigo-700 underline hover:text-indigo-900">${metin}</a>`;
        }

        function showAddressInfo(il, ilce) {
            const adresInfo = document.getElementById('adresInfo');
            const adresDetails = document.getElementById('adresDetails');
            const yer = `${capitalizeTr(ilce)} / ${capitalizeTr(il)}`;
            let content = '';

            if (currentProcess === 'veraset') {
                content = `
                    <p class="mb-2"><strong>1. Seçenek – Noter (genellikle aynı gün):</strong> Türkiye'deki herhangi bir noterliğe başvurabilirsiniz. Mirasçılık durumu nüfus kayıtlarından açıkça anlaşılıyorsa noter belgeyi düzenler.</p>
                    <p class="mb-3">${baglanti(haritaLinki(yer + ' noter'), 'Yakındaki noterleri haritada gör')}${baglanti('https://www.tnb.org.tr', 'Türkiye Noterler Birliği')}</p>
                    <p class="mb-2"><strong>2. Seçenek – Sulh Hukuk Mahkemesi:</strong> Noterin belge veremediği durumlarda (yargılama gerekiyorsa, nüfus kayıtları yetersizse veya talep eden yabancıysa) ${yer} sulh hukuk mahkemesine dilekçeyle başvurulur.</p>
                    <p class="mb-4">${baglanti(haritaLinki(yer + ' adliyesi'), 'Adliyeyi haritada gör')}</p>
                    <h5 class="font-semibold mb-2">Notere götürmeniz gerekenler:</h5>
                    <ul class="list-disc pl-5 space-y-1">
                        <li>T.C. kimlik numaralı kimlik belgeniz</li>
                        <li>Vefat eden kişinin T.C. kimlik numarası</li>
                        <li>Vekil aracılığıyla başvuruluyorsa yetkiyi açıkça içeren vekâletname</li>
                    </ul>
                `;
            } else if (currentProcess === 'ergin') {
                content = `
                    <p class="mb-2"><strong>Başvuru yeri:</strong> ${yer} Sulh Hukuk Mahkemesi (HMK m. 383–384)</p>
                    <p class="mb-4">${baglanti(haritaLinki(yer + ' adliyesi'), 'Adliyeyi haritada gör')}</p>
                    <h5 class="font-semibold mb-2">Hazırlamanız gerekenler:</h5>
                    <ul class="list-disc pl-5 space-y-1">
                        <li>Ergin kılınma talep dilekçesi (gerekçesiyle birlikte)</li>
                        <li>Küçüğün ve velinin kimlik belgeleri</li>
                        <li>Velinin rızası (mahkeme veliyi ayrıca dinler)</li>
                        <li>Talebin gerekçesini destekleyen belgeler (varsa)</li>
                    </ul>
                `;
            } else if (currentProcess === 'evlenme') {
                content = `
                    <p class="mb-2"><strong>17 yaşındaysanız:</strong> Yasal temsilcinin izni yeterlidir; mahkemeye başvurmanız gerekmez.</p>
                    <p class="mb-2"><strong>16 yaşındaysanız:</strong> ${yer} Aile Mahkemesine başvurulur. Aile mahkemesi yoksa asliye hukuk mahkemesi bu sıfatla bakar. İzin ancak olağanüstü durum ve pek önemli sebep varsa verilir.</p>
                    <p class="mb-4">${baglanti(haritaLinki(yer + ' adliyesi'), 'Adliyeyi haritada gör')}</p>
                    <h5 class="font-semibold mb-2">Hazırlamanız gerekenler:</h5>
                    <ul class="list-disc pl-5 space-y-1">
                        <li>Evlenme izni talep dilekçesi</li>
                        <li>Kimlik belgeleri</li>
                        <li>Olağanüstü durumu ve pek önemli sebebi gösteren belgeler</li>
                    </ul>
                `;
            }

            content += `<p class="mt-4 text-sm text-gray-600">Harç ve masraf tutarları her yıl değişir; güncel bilgiyi başvuracağınız noterlik veya adliyeden öğrenin.</p>`;
            adresDetails.innerHTML = content;
            adresInfo.classList.remove('hidden');
        }
        
        '''
t = open('islemler.html', encoding='utf-8').read()
i = t.index('// Adres bilgilerini göster'); j = t.index('// Türkçe karakter destekli capitalize fonksiyonu')
t = t[:i] + YENI + t[j:]
assert 'Adalet Sarayı' not in t and '09:00-17:00' not in t
open('islemler.html', 'w', encoding='utf-8').write(t)

# Dilekçeler: başlık, taraf sıfatı, kanun maddeleri
D = {
 'documents/veraset_ilami_dilekcesi.html': [('4721 sayılı Türk Medeni Kanunu m. 599 vd.', '4721 sayılı Türk Medeni Kanunu m. 598; 6100 sayılı Hukuk Muhakemeleri Kanunu m. 382 vd.')],
 'documents/ergin_kilinma_dilekcesi.html': [('4721 sayılı Türk Medeni Kanunu m. 12 vd.', '4721 sayılı Türk Medeni Kanunu m. 12; 6100 sayılı Hukuk Muhakemeleri Kanunu m. 382 vd.')],
 'documents/evlenme_izni_dilekcesi.html': [('4721 sayılı Türk Medeni Kanunu m. 124 vd.', '4721 sayılı Türk Medeni Kanunu m. 124/2; 4787 sayılı Kanun m. 4'),
                                            ('SULH HUKUK MAHKEMESİ SAYIN HAKİMLİĞİNE', 'AİLE MAHKEMESİ SAYIN HAKİMLİĞİNE')],
}
for f, reps in D.items():
    t = open(f, encoding='utf-8').read()
    for a, b in reps:
        assert t.count(a) == 1, (f, a); t = t.replace(a, b)
    # Çekişmesiz yargıda karşı taraf yok: "Davacı" yerine "Talep eden"
    t = t.replace('<p class="font-semibold">DAVACI</p>', '<p class="font-semibold">TALEP EDEN</p>')
    t = t.replace('Davacının velisi', 'Talep edenin velisi').replace('<li>Davacı,', '<li>Talep eden,').replace('Davacı<br>', 'Talep Eden<br>')
    open(f, 'w', encoding='utf-8').write(t)
print('ok')
