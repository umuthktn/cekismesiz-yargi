# İsim değişikliği ve tapu kaydında kimlik düzeltme işlemlerini ana sayfa ve işlemler sayfasına geri ekler.
def blok(t, a, b):
    i = t.index(a); return t[i:t.index(b, i)]

# --- Ana sayfa kartları
old = open('/tmp/old_index.html', encoding='utf-8').read()
kart = blok(old, '<!-- Hizmet 2 -->', '<!-- Hizmet 4 -->')
kart = (kart.replace('İsim ve soyisim değişikliği işlemlerinizi güvenle ve kolayca gerçekleştirin.', 'Haklı sebeple ad değiştirme davası: başvuru yeri, şartlar ve örnek dilekçe.')
            .replace('<h3 class="text-xl font-semibold mb-2 text-white">Tapu İşlemleri</h3>', '<h3 class="text-xl font-semibold mb-2 text-white">Tapuda Kimlik Düzeltme</h3>')
            .replace('Tapu düzeltme ve kayıp tapu işlemlerinizi hızlıca halledin.', 'Tapudaki adınız veya kimlik bilgileriniz nüfus kaydınızla uyuşmuyorsa izlenecek yol.')
            .replace('prosedurler.html#tapu"', 'prosedurler.html#tapu-kimlik-duzeltme"'))
assert 'Tapu düzeltme ve kayıp' not in kart
t = open('index.html', encoding='utf-8').read()
i = t.index('<!-- Hizmet 4 -->'); t = t[:i] + kart + t[i:]
t = t.replace('const totalSlides = 3;', 'const totalSlides = 5;')
open('index.html', 'w', encoding='utf-8').write(t)

# --- İşlemler kartları
old = open('/tmp/old_islemler.html', encoding='utf-8').read()
kart = blok(old, '<!-- İsim Değişikliği Kartı -->', '<!-- Ergin Kılınma Kartı -->')
kart = (kart.replace('<!-- Tapu İşlemi Kartı -->', '<!-- Tapu Kimlik Düzeltme Kartı -->')
            .replace('Ad ve soyadı değişikliği için gerekli işlemler ve başvuru adımları', 'Haklı sebeple ad değiştirme davası ve örnek dilekçe')
            .replace('>Tapu İşlemi<', '>Tapuda Kimlik Düzeltme<')
            .replace('Tapu kayıtlarının düzeltilmesi ve kayıp tapu işlemleri', 'Tapudaki kimlik bilgilerinin nüfus kaydına uygun hâle getirilmesi'))
t = open('islemler.html', encoding='utf-8').read()
i = t.index('<!-- Ergin Kılınma Kartı -->'); t = t[:i] + kart + t[i:]

# proceedToForm dalları
dal = """} else if (currentProcess === 'isim') {
                formTitle.textContent = 'İsim Değişikliği İşlemi';
                pdfLink.href = 'documents/isim_degisikligi_dilekcesi.html';
            } else if (currentProcess === 'tapu') {
                formTitle.textContent = 'Tapuda Kimlik Bilgisi Düzeltme';
                pdfLink.href = 'documents/tapu_kayit_duzeltme_dilekcesi.html';
            """
hedef = "} else if (currentProcess === 'ergin') {\n                formTitle"
assert t.count(hedef) == 1
t = t.replace(hedef, dal + hedef)

# showAddressInfo dalları
dal2 = """} else if (currentProcess === 'isim') {
                content = `
                    <p class="mb-2"><strong>Başvuru yeri:</strong> ${yer} Asliye Hukuk Mahkemesi. Dava, ikamet ettiğiniz yerdeki mahkemede, ilgili nüfus müdürlüğü davalı gösterilerek açılır.</p>
                    <p class="mb-4">${baglanti(haritaLinki(yer + ' adliyesi'), 'Adliyeyi haritada gör')}</p>
                    <p class="mb-3 text-sm bg-yellow-50 border-l-4 border-yellow-400 p-2">Adınız nüfus kütüğüne dayanak belgedekinden farklı (hatalı) yazılmışsa bu bir değiştirme değil düzeltmedir; önce nüfus müdürlüğüne başvurun.</p>
                    <h5 class="font-semibold mb-2">Hazırlamanız gerekenler:</h5>
                    <ul class="list-disc pl-5 space-y-1">
                        <li>Dava dilekçesi (mevcut ad, istenen yeni ad ve haklı sebep açıkça yazılmalı)</li>
                        <li>Kimlik belgesi</li>
                        <li>Haklı sebebi destekleyen deliller: yeni adla tanındığınızı gösteren belgeler, tanık listesi vb.</li>
                    </ul>
                `;
            } else if (currentProcess === 'tapu') {
                content = `
                    <p class="mb-2"><strong>1. Adım – Tapu Müdürlüğü:</strong> Hata basitse ve tapudaki kişinin siz olduğunuz belgelerden açıkça anlaşılıyorsa, taşınmazın bağlı olduğu tapu müdürlüğü düzeltmeyi idari olarak yapabilir. Önce buraya başvurun.</p>
                    <p class="mb-3">${baglanti(haritaLinki(yer + ' tapu müdürlüğü'), 'Tapu müdürlüğünü haritada gör')}</p>
                    <p class="mb-2"><strong>2. Adım – Sulh Hukuk Mahkemesi:</strong> İdari yoldan sonuç alamazsanız, taşınmazın bulunduğu yerdeki sulh hukuk mahkemesinde tapu müdürlüğüne karşı dava açılır. Davayı malik veya mirasçıları açabilir.</p>
                    <p class="mb-4">${baglanti(haritaLinki(yer + ' adliyesi'), 'Adliyeyi haritada gör')}</p>
                    <h5 class="font-semibold mb-2">Hazırlamanız gerekenler:</h5>
                    <ul class="list-disc pl-5 space-y-1">
                        <li>Kimlik belgesi ve nüfus kayıt örneği</li>
                        <li>Tapu senedi veya tapu kaydı bilgileri (ada, parsel, cilt, sayfa)</li>
                        <li>Hatanın ne olduğunu gösteren belgeler (eski kimlik, vergi ve belediye kayıtları vb.)</li>
                        <li>Mirasçı olarak başvuruluyorsa mirasçılık belgesi</li>
                    </ul>
                    <p class="mt-2 text-sm text-gray-600">Bu yol yalnızca kimlik bilgisi hataları içindir. Mülkiyetin kime ait olduğu tartışmalıysa (tapu iptal ve tescil) konu çekişmeli bir davadır ve bu sitenin kapsamı dışındadır.</p>
                `;
            """
hedef2 = "} else if (currentProcess === 'ergin') {\n                content"
assert t.count(hedef2) == 1
t = t.replace(hedef2, dal2 + hedef2)
open('islemler.html', 'w', encoding='utf-8').write(t)
print('ok')
