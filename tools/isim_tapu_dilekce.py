# İsim değişikliği ve tapu kaydında kimlik düzeltme dilekçelerini doğru merci ve taraflarla günceller.
def duzenle(f, reps):
    t = open(f, encoding='utf-8').read()
    for a, b in reps:
        assert t.count(a) >= 1, (f, a[:60]); t = t.replace(a, b)
    open(f, 'w', encoding='utf-8').write(t)

INPUT = '<input type="text" id="{id}" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#1E3A8A] focus:ring-[#1E3A8A]">'

# --- İsim değişikliği: Asliye Hukuk, davalı Nüfus Müdürlüğü, TMK 27 + NHK 36
f = 'documents/isim_degisikligi_dilekcesi.html'
t = open(f, encoding='utf-8').read()
# Davalı nüfus müdürlüğü alanı: mevcut isim alanının önüne ekle
i = t.index('<input type="text" id="mevcutIsim"'); s = t.rindex('<div>', 0, i)
yeni_alan = ('<div>\n                        <label class="block text-sm font-medium text-gray-700">Davalı Nüfus Müdürlüğü (örn. Kadıköy İlçe Nüfus Müdürlüğü)</label>\n                        '
             + INPUT.format(id='nufusMudurlugu') + '\n                    </div>\n                    ')
t = t[:s] + yeni_alan + t[s:]
open(f, 'w', encoding='utf-8').write(t)
duzenle(f, [
 ('SULH HUKUK MAHKEMESİ SAYIN HAKİMLİĞİNE', 'ASLİYE HUKUK MAHKEMESİ SAYIN HAKİMLİĞİNE'),
 ('Adres: <span id="previewAdres"></span></p>',
  'Adres: <span id="previewAdres"></span></p>\n                \n                <p class="font-semibold">DAVALI</p>\n                <p><span id="previewNufusMudurlugu"></span></p>'),
 ('İsim değişikliği talebi.', 'TMK m. 27 uyarınca nüfus kaydındaki adımın değiştirilmesi talebidir.'),
 ('İsim değişikliği talebinin nedeni:', 'Adımı değiştirmek istememin haklı sebebi:'),
 ('Yukarıda açıklanan nedenlerle, davacının isminin <span id="previewYeniIsim2"></span> olarak değiştirilmesini saygılarımla dilerim.',
  'Yukarıda açıklanan nedenlerle, nüfus kaydımdaki adımın <span id="previewYeniIsim2"></span> olarak değiştirilmesine, kararın kesinleşmesinden sonra nüfus siciline işlenmesine ve ilanına karar verilmesini saygılarımla dilerim.'),
 ("adres: document.getElementById('adres').value || '[Adres]',",
  "adres: document.getElementById('adres').value || '[Adres]',\n                nufusMudurlugu: document.getElementById('nufusMudurlugu').value || '[İlçe] Nüfus Müdürlüğü',"),
 ("document.getElementById('previewAdres').textContent = formData.adres;",
  "document.getElementById('previewAdres').textContent = formData.adres;\n            document.getElementById('previewNufusMudurlugu').textContent = formData.nufusMudurlugu;"),
])
t = open(f, encoding='utf-8').read()
import re
t = re.sub(r'(<p class="font-semibold">HUKUKİ NEDENLER</p>\s*<p>)[^<]*(</p>)', r'\g<1>4721 sayılı Türk Medeni Kanunu m. 27; 5490 sayılı Nüfus Hizmetleri Kanunu m. 36\g<2>', t)
# doldurulabilir PDF kaydına yeni alan
t = t.replace("adres: document.getElementById('adres').value,", "adres: document.getElementById('adres').value,\n                nufusMudurlugu: document.getElementById('nufusMudurlugu').value,", 1)
open(f, 'w', encoding='utf-8').write(t)

# --- Tapu kaydında kimlik bilgisi düzeltme: Sulh Hukuk, davalı Tapu Müdürlüğü, TMK 1027
f = 'documents/tapu_kayit_duzeltme_dilekcesi.html'
duzenle(f, [
 ('<title>Tapu İşlemi Dilekçesi Örneği</title>', '<title>Tapu Kaydında Kimlik Bilgisi Düzeltme Dilekçesi Örneği</title>'),
 ('>Tapu İşlemi Dilekçesi Örneği<', '>Tapu Kaydında Kimlik Bilgisi Düzeltme Dilekçesi<'),
 ('>Tapu İl/İlçe<', '>Taşınmazın Bulunduğu İl/İlçe<'),
 ('>Taşınmaz Bilgileri<', '>Taşınmaz Bilgileri (mahalle, ada, parsel)<'),
 ('>İşlem Nedeni<', '>Hatalı Bilgi: Tapudaki hâli ve nüfus kaydındaki doğru hâli<'),
 ('Adres: <span id="previewAdres"></span></p>',
  'Adres: <span id="previewAdres"></span></p>\n                \n                <p class="font-semibold">DAVALI</p>\n                <p><span id="previewTapuIlIlce2"></span> Tapu Müdürlüğü</p>'),
 ('<p>Tapu işlemi talebi.</p>', '<p>Tapu kaydındaki kimlik bilgilerimin nüfus kaydına uygun olarak düzeltilmesi talebidir.</p>'),
 ('<li>Taşınmaz bilgileri: <span id="previewTasinmazBilgileri"></span></li>',
  '<li>Taşınmaz bilgileri: <span id="previewTasinmazBilgileri"></span></li>\n                    <li>Taşınmazın maliki olarak tapu kaydında yer alan kimlik bilgilerim nüfus kaydımla uyuşmamaktadır.</li>'),
 ('<li>İşlem nedeni: <span id="previewIslemNedeni"></span></li>', '<li>Hatalı bilgi ve doğru hâli: <span id="previewIslemNedeni"></span></li>'),
 ('<p>2644 sayılı Tapu Kanunu ve ilgili mevzuat.</p>', '<p>4721 sayılı Türk Medeni Kanunu m. 1027; 6100 sayılı Hukuk Muhakemeleri Kanunu m. 382 vd.</p>'),
 ('Yukarıda açıklanan nedenlerle, talep edilen tapu işleminin yapılmasını saygılarımla dilerim.',
  'Yukarıda açıklanan nedenlerle, tapu kaydındaki kimlik bilgilerimin nüfus kaydıma uygun olarak düzeltilmesine karar verilmesini saygılarımla dilerim.'),
 ("document.getElementById('previewTapuIlIlce').textContent = formData.tapuIlIlce;",
  "document.getElementById('previewTapuIlIlce').textContent = formData.tapuIlIlce;\n            document.getElementById('previewTapuIlIlce2').textContent = formData.tapuIlIlce;"),
 ("'tapu_islemi_dilekcesi.pdf'", "'tapu_kayit_duzeltme_dilekcesi.pdf'"),
 ('tapuIslemiFormData', 'tapuKayitDuzeltmeFormData'),
])
print('ok')
