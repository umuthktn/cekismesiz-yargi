# NOT: Tek seferlik dönüşüm betiği (19 Kasım 2026). Tekrar çalıştırırsan isim/tapu bölümlerini siler. Faz 2de içerik JSONa taşınacak.
# Prosedürler sayfasındaki işlem bölümlerini doğrulanmış içerikle yeniden üretir.
# Faz 2'de bu içerik data/islemler.json'a taşınacak.
TMK = "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=4721&MevzuatTur=1&MevzuatTertip=5"
HMK = "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6100&MevzuatTur=1&MevzuatTertip=5"
NK  = "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=1512&MevzuatTur=1&MevzuatTertip=5"
AMK = "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=4787&MevzuatTur=1&MevzuatTertip=5"
SON_KONTROL = "19 Kasım 2026"

H3 = '<h3 class="text-xl font-semibold text-[#1E3A8A] mt-6 mb-3">{}</h3>'
def ul(items):
    return '<ul class="list-disc pl-5 space-y-2 text-gray-700">' + ''.join(f'<li>{i}</li>' for i in items) + '</ul>'
def steps(items):
    out = ['<div class="relative pl-8 space-y-6 before:absolute before:inset-y-0 before:left-3 before:w-0.5 before:bg-gradient-to-b before:from-[#1E3A8A] before:to-[#B38B6D]">']
    for n, (t, d) in enumerate(items, 1):
        out.append(f'<div class="relative"><div class="absolute left-[-29px] bg-gradient-to-r from-[#1E3A8A] to-[#B38B6D] rounded-full w-6 h-6 flex items-center justify-center text-white font-bold">{n}</div>'
                   f'<h4 class="font-semibold text-[#1E3A8A]">{t}</h4><p class="text-gray-700 mt-2">{d}</p></div>')
    out.append('</div>')
    return ''.join(out)
def kutu(baslik, metin):
    return f'<div class="bg-white border-l-4 border-[#B38B6D] p-4 mt-4"><p class="font-semibold text-[#1E3A8A] mb-1">{baslik}</p><p class="text-gray-700">{metin}</p></div>'
def kaynaklar(links):
    li = ''.join(f'<li><a href="{u}" target="_blank" rel="noopener noreferrer" class="text-[#1E3A8A] underline hover:text-[#B38B6D]">{t}</a></li>' for t, u in links)
    return (f'<div class="mt-6 pt-4 border-t border-gray-300 text-sm text-gray-600">'
            f'<p class="font-semibold mb-1">Kaynaklar</p><ul class="list-disc pl-5 space-y-1">{li}</ul>'
            f'<p class="mt-2">Son kontrol: {SON_KONTROL}</p></div>')
def section(id_, baslik, govde):
    return (f'\n                    <!-- {baslik} -->\n                    <section id="{id_}" class="mb-12">'
            f'<h2 class="text-2xl font-bold text-[#1E3A8A] mb-4">{baslik}</h2>'
            f'<div class="bg-gray-100 rounded-lg shadow-md p-6">{govde}</div></section>\n')

veraset = section("veraset", "Veraset İlamı (Mirasçılık Belgesi)", ''.join([
 '<p class="mb-4">Mirasçılık belgesi (halk arasında veraset ilamı), vefat eden kişinin yasal mirasçılarını ve miras paylarını gösteren belgedir (TMK m. 598). Banka hesapları, tapu ve araç devri gibi miras işlemlerinin çoğu bu belgeyle başlar. İki yoldan alınabilir: <strong>noter</strong> veya <strong>sulh hukuk mahkemesi</strong>.</p>',
 H3.format("1. Yol: Noterden Almak"),
 '<p class="text-gray-700 mb-3">Mirasçılık durumu nüfus kayıtlarından açıkça anlaşılıyorsa en hızlı yol budur. Herhangi bir noterliğe başvurulabilir ve belge çoğu zaman aynı gün düzenlenir (Noterlik Kanunu m. 71/A).</p>',
 ul(["Başvuran mirasçının T.C. kimlik numaralı kimlik belgesi", "Vefat eden kişinin T.C. kimlik numarası", "Vekil aracılığıyla başvuruluyorsa bu yetkiyi açıkça içeren vekâletname"]),
 kutu("Noterin belge veremediği durumlar", "Belge verilmesi yargılama gerektiriyorsa, nüfus kayıtları yeterli değilse veya belgeyi yabancılar talep ediyorsa noter başvuruyu kabul etmez. Bu durumda sulh hukuk mahkemesine başvurulur (Noterlik Kanunu m. 71/B)."),
 H3.format("2. Yol: Sulh Hukuk Mahkemesinden Almak"),
 '<p class="text-gray-700 mb-3">Noterden alınamayan durumlarda dilekçeyle sulh hukuk mahkemesine başvurulur. Genellikle vefat eden kişinin son yerleşim yerindeki veya mirasçılardan birinin oturduğu yerdeki mahkeme tercih edilir (HMK m. 384).</p>',
 steps([("Dilekçe ile başvuru", "Mirasçılardan biri, mirasçılık belgesi talep eden dilekçeyle sulh hukuk mahkemesine başvurur ve harcı öder."),
        ("Mahkemenin incelemesi", "Mahkeme nüfus kayıtlarını getirtir; gerekirse tanık dinler veya başka belgeler ister."),
        ("Belgenin verilmesi", "İnceleme sonunda mirasçıları ve paylarını gösteren mirasçılık belgesi düzenlenir.")]),
 kutu("Belgeden sonra", "Mirasçılık belgesi alındıktan sonra veraset ve intikal vergisi beyannamesi ile tapu, banka veya araç devri gibi intikal işlemleri ayrıca yapılır. Bunlar belgenin alınması için ön şart değildir."),
 kaynaklar([("4721 sayılı Türk Medeni Kanunu, m. 598", TMK), ("1512 sayılı Noterlik Kanunu, m. 71/A–71/C", NK), ("6100 sayılı Hukuk Muhakemeleri Kanunu, m. 382–384", HMK)]),
]))

ergin = section("ergin", "Ergin Kılınma", ''.join([
 '<p class="mb-4">Ergin kılınma, 18 yaşını doldurmamış bir kişinin mahkeme kararıyla tam fiil ehliyeti kazanmasıdır. Ergin kılınan kişi sözleşme yapabilir, dava açabilir ve hukuki işlemlerini tek başına yürütebilir; bu işlemlerin sorumluluğu da kendisine geçer.</p>',
 H3.format("Şartlar (TMK m. 12)"),
 ul(["15 yaşını doldurmuş olmak", "Küçüğün kendi isteği: Talep küçüğün iradesine dayanmalıdır, mahkeme küçüğü dinler", "Velinin rızası", "Ergin kılınmanın küçüğün yararına olması: Mahkeme bunu ayrıca değerlendirir"]),
 H3.format("Nereye Başvurulur?"),
 '<p class="text-gray-700 mb-3">Ergin kılınma bir çekişmesiz yargı işidir (HMK m. 382). Görevli mahkeme <strong>sulh hukuk mahkemesidir</strong> (HMK m. 383). Talepte bulunanın oturduğu yerdeki mahkemeye başvurulabilir (HMK m. 384).</p>',
 H3.format("İşlem Adımları"),
 steps([("Dilekçe hazırlama", "Küçük, ergin kılınma talebini ve gerekçesini içeren bir dilekçe hazırlar. Velinin rızası dilekçede belirtilir."),
        ("Mahkemeye başvuru", "Dilekçe ve kimlik bilgileriyle sulh hukuk mahkemesine başvurulur, harç ve masraflar ödenir."),
        ("Duruşma ve inceleme", "Mahkeme küçüğü ve veliyi dinler; talebin küçüğün yararına olup olmadığını değerlendirir."),
        ("Karar", "Talep kabul edilirse karar kesinleştikten sonra nüfus kaydına işlenir.")]),
 kaynaklar([("4721 sayılı Türk Medeni Kanunu, m. 11–12", TMK), ("6100 sayılı Hukuk Muhakemeleri Kanunu, m. 382–384", HMK)]),
]))

evlenme = section("evlenme", "Evlenme İzni", ''.join([
 '<p class="mb-4">Türk Medeni Kanunu\'na göre olağan evlenme yaşı 17\'dir. 18 yaşını doldurmamış kişilerin evlenebilmesi için yaşa göre farklı kurallar uygulanır (TMK m. 124).</p>',
 H3.format("Yaşa Göre Durum"),
 ul(["<strong>18 yaş ve üzeri:</strong> İzin gerekmez.",
     "<strong>17 yaş:</strong> Yasal temsilcinin (veli veya vasi) izni gerekir; bu izin varsa mahkemeye başvurmak gerekmez (TMK m. 126).",
     "<strong>16 yaş:</strong> Ancak olağanüstü bir durum ve pek önemli bir sebep varsa, <strong>hâkim kararıyla</strong> evlenilebilir. Veli izni tek başına yeterli değildir; mahkeme mümkün olduğunca ana-babayı veya vasiyi dinler (TMK m. 124/2).",
     "<strong>16 yaşından küçük:</strong> Evlenme hiçbir şekilde mümkün değildir."]),
 H3.format("Nereye Başvurulur?"),
 '<p class="text-gray-700 mb-3">16 yaşındaki kişiler için evlenme izni talebinde görevli mahkeme <strong>aile mahkemesidir</strong>. Aile mahkemesi bulunmayan yerlerde asliye hukuk mahkemesi aile mahkemesi sıfatıyla bakar (4787 sayılı Kanun m. 4).</p>',
 H3.format("İşlem Adımları"),
 steps([("Dilekçe hazırlama", "Olağanüstü durum ve pek önemli sebep dilekçede açıklanır; bunu destekleyen belgeler eklenir."),
        ("Mahkemeye başvuru", "Dilekçe aile mahkemesine verilir, harç ve masraflar ödenir."),
        ("İnceleme", "Mahkeme küçüğü ve mümkünse ana-babayı veya vasiyi dinler. Olağanüstü durumu ispat yükü başvurandadır."),
        ("Karar", "Mahkeme, küçüğün üstün yararını gözeterek izin verir veya talebi reddeder.")]),
 kutu("Önemli", "Mahkeme olağanüstü durum şartını sıkı biçimde değerlendirir ve küçüğün üstün yararını esas alır. Somut durumunuz için bir avukattan veya baroların adli yardım bürolarından destek almanız önerilir."),
 kaynaklar([("4721 sayılı Türk Medeni Kanunu, m. 124–126", TMK), ("4787 sayılı Aile Mahkemelerinin Kuruluş, Görev ve Yargılama Usullerine Dair Kanun, m. 4", AMK), ("6100 sayılı Hukuk Muhakemeleri Kanunu, m. 382", HMK)]),
]))

t = open('prosedurler.html', encoding='utf-8').read()
i = t.index('<!-- Veraset İlamı -->'); j = t.index('<!-- Sıkça Sorulan Sorular -->')
t = t[:i].rstrip() + '\n' + veraset + ergin + evlenme + '\n                    ' + t[j:]

# Genel bilgiler: tanım + görev/yetki
eski = "Çekişmesiz yargı, uyuşmazlık niteliğini taşımayan ve mahkemenin re'sen harekete geçtiği bir yargı sürecidir."
assert eski in t
t = t.replace(eski, "Çekişmesiz yargı, taraflar arasında bir uyuşmazlığın bulunmadığı ve hâkimin bir hukuki durumu belirlemek, tespit etmek veya onaylamak için karar verdiği yargı işleridir (HMK m. 382). Kanunda aksine bir düzenleme yoksa görevli mahkeme sulh hukuk mahkemesidir (HMK m. 383); yetkili mahkeme ise talepte bulunan kişinin veya ilgililerden birinin oturduğu yerdeki mahkemedir (HMK m. 384).")

# SSS düzeltmeleri
def sss_degistir(t, soru, yeni_cevap=None, sil=False):
    i = t.index(soru); s = t.rindex('<div', 0, i)
    e = t.index('</div>', i) + len('</div>')
    if sil:
        return t[:s] + t[e:]
    blok = t[s:e]
    p0 = blok.index('<p class="text-gray-700">') + len('<p class="text-gray-700">'); p1 = blok.index('</p>', p0)
    return t[:s] + blok[:p0] + yeni_cevap + blok[p1:] + t[e:]
t = sss_degistir(t, 'Ergin kılınma kararı ne kadar sürede verilir?', sil=True)
t = sss_degistir(t, 'Ergin kılınma için yaş sınırı nedir?', 'Ergin kılınma için 15 yaşın doldurulmuş olması gerekir. Ayrıca talebin küçüğün kendi isteğine dayanması, velinin rıza göstermesi ve mahkemenin ergin kılınmayı küçüğün yararına bulması gerekir (TMK m. 12).')
t = sss_degistir(t, 'Evlenme izni için hangi belgeler gereklidir?', '17 yaşındaki kişi için yasal temsilcinin izni yeterlidir ve mahkemeye başvurmak gerekmez. 16 yaşındaki kişi için aile mahkemesine dilekçeyle başvurulur; dilekçeye kimlik bilgileri ve olağanüstü durumu gösteren belgeler eklenir. Mahkeme gerekli gördüğü başka belgeleri de isteyebilir.')
open('prosedurler.html', 'w', encoding='utf-8').write(t)
print("prosedurler ok")
