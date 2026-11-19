# Prosedürler sayfasına isim değişikliği ve tapu kaydında kimlik düzeltme bölümlerini ekler.
from sablon import *
NHK = "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=5490&MevzuatTur=1&MevzuatTertip=5"

isim = section("isim-degisikligi", "İsim Değişikliği", ''.join([
 '<p class="mb-4">Nüfus kaydındaki adın değiştirilmesi, ancak <strong>haklı bir sebebe</strong> dayanılarak mahkemeden istenebilir (TMK m. 27). Kanun herkesin dilediği zaman adını değiştirmesine izin vermez; talebin kabulü hâkimin haklı sebebi yeterli bulmasına bağlıdır.</p>',
 kutu("Çekişmesiz yargı mı, dava mı?", "Ad değiştirme, HMK m. 382\'de çekişmesiz yargı işleri arasında sayılır. Ancak uygulamada bu talep, ilgili nüfus müdürlüğü davalı gösterilerek asliye hukuk mahkemesinde açılan bir dava olarak görülür (5490 sayılı Kanun m. 36). Yani karşınızda gerçek bir uyuşmazlık yoktur ama dilekçede nüfus müdürlüğünü davalı olarak yazmanız gerekir."),
 H3.format("Haklı Sebep Örnekleri"),
 ul(["Adın gülünç, küçük düşürücü veya toplumda olumsuz çağrışım yapan bir anlam taşıması", "Kişinin çevresinde uzun süredir başka bir adla tanınıyor olması", "Adın telaffuzunun veya yazımının ciddi güçlük yaratması", "Hâkim, benzer ağırlıktaki başka durumları da haklı sebep sayabilir"]),
 H3.format("Nereye Başvurulur?"),
 '<p class="text-gray-700 mb-3">Davacının yerleşim yerindeki <strong>asliye hukuk mahkemesine</strong>, ilgili nüfus müdürlüğü davalı gösterilerek dava açılır.</p>',
 kutu("Değiştirme ile düzeltme farklıdır", "Adınız doğru ama değiştirmek istiyorsanız bu bölümdeki dava yolu geçerlidir. Adınız dayanak belgede doğru yazılmış olmasına rağmen nüfus kütüğüne hatalı geçmişse bu bir maddi hatadır ve önce nüfus müdürlüğüne idari başvuru yapılır."),
 H3.format("İşlem Adımları"),
 steps([("Dava dilekçesi", "Mevcut ad, istenen yeni ad ve haklı sebep dilekçede açıkça yazılır; davalı olarak ilgili nüfus müdürlüğü gösterilir."),
        ("Başvuru ve harç", "Dilekçe asliye hukuk mahkemesine verilir, harç ve gider avansı ödenir."),
        ("Duruşma", "Mahkeme haklı sebebi değerlendirir; gerekirse tanık dinler ve belgeleri inceler."),
        ("Karar, tescil ve ilan", "Talep kabul edilip karar kesinleşince değişiklik nüfus siciline işlenir ve ilan edilir (TMK m. 27/2).")]),
 kaynaklar([("4721 sayılı Türk Medeni Kanunu, m. 27", TMK), ("5490 sayılı Nüfus Hizmetleri Kanunu, m. 36", NHK), ("6100 sayılı Hukuk Muhakemeleri Kanunu, m. 382", HMK)]),
]))

tapu = section("tapu-kimlik-duzeltme", "Tapu Kaydında Kimlik Bilgisi Düzeltme", ''.join([
 '<p class="mb-4">Tapuda malik olarak yazan kişinin adı, soyadı, baba adı gibi kimlik bilgileri nüfus kaydıyla uyuşmuyorsa, bu bilgilerin nüfus kaydına uygun hâle getirilmesi istenebilir. Mülkiyet el değiştirmez; yalnızca kayıttaki hata giderilir (TMK m. 1027).</p>',
 H3.format("1. Yol: Tapu Müdürlüğüne Başvuru"),
 '<p class="text-gray-700 mb-3">Hata basitse ve tapudaki kişinin siz (veya miras bırakanınız) olduğu belgelerden açıkça anlaşılıyorsa, tapu müdürlüğü düzeltmeyi idari olarak yapabilir. Bu genellikle en hızlı yoldur.</p>',
 H3.format("2. Yol: Sulh Hukuk Mahkemesi"),
 '<p class="text-gray-700 mb-3">İdari yoldan sonuç alınamazsa, taşınmazın bulunduğu yerdeki <strong>sulh hukuk mahkemesinde</strong>, tapu müdürlüğü davalı gösterilerek düzeltme istenir. Yargıtay bu talepleri çekişmesiz yargı işi olarak kabul eder (HMK m. 382–383). Davayı malik veya mirasçıları açabilir.</p>',
 steps([("Belgeleri toplama", "Nüfus kayıt örneği, tapu bilgileri (ada, parsel, cilt, sayfa) ve hatayı gösteren eski kimlik, vergi veya belediye kayıtları hazırlanır."),
        ("Dilekçe ile başvuru", "Tapudaki hatalı bilgi ve nüfustaki doğru hâli dilekçede açıkça yazılır; davalı olarak tapu müdürlüğü gösterilir."),
        ("Mahkemenin araştırması", "Mahkeme, aynı kimlik bilgilerine sahip başka bir kişi olup olmadığını nüfus müdürlüğünden sorar; tapu ve nüfus kayıtlarını karşılaştırır."),
        ("Karar ve tescil", "Talep kabul edilirse karar tapu müdürlüğüne bildirilir ve kayıt düzeltilir.")]),
 kutu("Kapsam dışı olanlar", "Mülkiyetin kime ait olduğu tartışmalıysa (tapu iptal ve tescil davası) konu çekişmelidir ve asliye hukuk mahkemesinde görülür. Kayıp tapu senedi ise mahkeme değil, doğrudan tapu müdürlüğü işlemidir. Bu ikisi bu sitenin kapsamında değildir."),
 kaynaklar([("4721 sayılı Türk Medeni Kanunu, m. 1027", TMK), ("6100 sayılı Hukuk Muhakemeleri Kanunu, m. 382–383", HMK)]),
]))

t = open('../prosedurler.html', encoding='utf-8').read()
i = t.index('<!-- Ergin Kılınma -->')
t = t[:i].rstrip() + '\n' + isim + tapu + '\n                    ' + t[i:]
# yan menü
import re
m = re.search(r'(\s*)<li><a href="#veraset"[^\n]*</li>', t)
li = m.group(0)
yeni = li + li.replace('#veraset', '#isim-degisikligi').replace(re.search(r'>([^<]+)</a>', li).group(1), 'İsim Değişikliği') \
          + li.replace('#veraset', '#tapu-kimlik-duzeltme').replace(re.search(r'>([^<]+)</a>', li).group(1), 'Tapuda Kimlik Düzeltme')
t = t.replace(li, yeni, 1)
# SSS: isim değişikliği haklı sebep
ref = t.index('Ergin kılınma için yaş sınırı nedir?'); s = t.rindex('<div', 0, ref); e = t.index('</div>', ref) + 6
ornek = t[s:e]
yeni_sss = (ornek.replace('Ergin kılınma için yaş sınırı nedir?', 'İsim değişikliği için haklı sebep ne olabilir?')
            .replace(ornek[ornek.index('<p class="text-gray-700">')+25:ornek.index('</p>', ornek.index('<p class="text-gray-700">'))],
                     'Kanun haklı sebepleri tek tek saymaz; hâkim her olayı ayrıca değerlendirir. Uygulamada adın gülünç veya küçük düşürücü olması, kişinin uzun süredir başka bir adla tanınması ve telaffuz güçlüğü gibi durumlar haklı sebep sayılabilmektedir (TMK m. 27).'))
t = t[:s] + yeni_sss + '\n\n                            ' + t[s:]
open('../prosedurler.html', 'w', encoding='utf-8').write(t)
print('ok')
