# Prosedür bölümleri için ortak HTML şablon yardımcıları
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

