// Dilekçe testleri için gerçekçi uzunlukta örnek değerler (uydurma kişiler; T.C. numaraları yalnızca
// algoritmaya uyan test numaralarıdır). Her işlemde metin alanları gerçek bir başvurudaki kadar uzundur.
const ortak = {
  adliye: 'İstanbul Anadolu',
  adSoyad: 'Ayşe Nur Yılmazoğlu',
  tcNo: '10000000146',
  adres: 'Caferağa Mahallesi Moda Caddesi No: 112 Daire: 7 Kadıköy / İstanbul',
};

export const gercekciOrnekler = {
  veraset: {
    ...ortak,
    muteveffaAdSoyad: 'Mehmet Ali Yılmazoğlu',
    muteveffaTcNo: '10000000078',
    olumTarihi: '2026-08-14',
    mirasciSifati: 'kızı',
    digerMirascilar: 'Fatma Yılmazoğlu (eşi), Ahmet Yılmazoğlu (oğlu), Zeynep Kaya (kızı)',
  },
  'mirasin-reddi': {
    ...ortak,
    muteveffaAdSoyad: 'Mehmet Ali Yılmazoğlu',
    muteveffaTcNo: '10000000078',
    olumTarihi: '2026-08-14',
    ogrenmeTarihi: '2026-08-15',
    mirasciSifati: 'kızı',
  },
  isim: {
    ...ortak,
    nufusMudurlugu: 'Kadıköy İlçe Nüfus Müdürlüğü',
    dogumTarihi: '1998-04-12',
    mevcutAd: 'Fadime',
    yeniAd: 'Defne',
    hakliSebep:
      'Çocukluğumdan beri ailem, arkadaşlarım ve çevrem beni Defne adıyla tanıyor. Okulda, iş yerimde ve sosyal hayatımda bu adı kullanıyorum. Nüfustaki adımla kullandığım adın farklı olması resmî işlemlerde sürekli karışıklığa yol açıyor.',
  },
  tapu: {
    ...ortak,
    tapuMudurlugu: 'Nilüfer Tapu Müdürlüğü',
    sifat: 'taşınmazın maliki olan kişinin mirasçısı',
    malikAdSoyad: 'Hasan Hüseyin Yılmazoğlu',
    tasinmaz: 'Bursa ili Nilüfer ilçesi Görükle Mahallesi 1234 ada 5 parsel',
    hataliBilgi: 'Tapuda malikin baba adı "Hasan", doğum yılı 1948 olarak yazılmıştır.',
    dogruBilgi: 'Nüfus kaydında malikin baba adı "Hüseyin", doğum yılı 1946 olarak kayıtlıdır.',
  },
  ergin: {
    ...ortak,
    dogumTarihi: '2010-03-05',
    veliAdSoyad: 'Fatma Yılmazoğlu',
    veliTcNo: '10000000078',
    gerekce:
      'Kendi işimi kurmak, iş yeri kiralamak ve ticari sözleşmeleri kendi adıma imzalayabilmek istiyorum. Ailem bu kararımı destekliyor ve iş planımı birlikte hazırladık.',
  },
  evlenme: {
    ...ortak,
    dogumTarihi: '2010-01-10',
    evlenilecekKisi: 'Mert Can Demirtaş',
    veliAdSoyad: 'Fatma Yılmazoğlu',
    veliTcNo: '10000000078',
    olaganustuSebep:
      'Evlenmek istediğim kişiyle birlikte yaşıyoruz ve ortak çocuğumuz doğmak üzere. Çocuğun doğumundan önce aile birliğimizin resmî olarak kurulmasını istiyoruz. Ailelerimiz de bu evliliğe onay veriyor.',
  },
  bekleme: {
    ...ortak,
    sonaErme: 'boşanma',
    sonaErmeTarihi: '2026-09-01',
    bosanmaKarari: 'Kadıköy 3. Aile Mahkemesi 2026/123 Esas, 2026/456 Karar',
    kaldirmaSebebi: 'gebe olmadığımın sağlık raporuyla anlaşılması',
  },
  vesayet: {
    ...ortak,
    sebep: 'akıl hastalığı veya akıl zayıflığı (TMK m. 405)',
    yakinlik: 'kızı',
    kisiAdSoyad: 'Fatma Yılmazoğlu',
    kisiTcNo: '10000000078',
    kisiAdres: 'Caferağa Mahallesi Moda Caddesi No: 112 Daire: 7 Kadıköy / İstanbul',
    sebepAciklama:
      'Annem iki yıldır ağır bir hastalık nedeniyle tedavi görüyor. Son bir yılda banka işlemlerini, faturalarını ve kira gelirlerini takip edemez hâle geldi; kendi başına dışarı çıkamıyor ve sürekli bakıma ihtiyaç duyuyor. Elimde hastaneden alınmış raporlar var.',
    vasiAdSoyad: 'Ayşe Nur Yılmazoğlu',
    vasiTcNo: '10000000146',
    vasiYakinlik: 'kızı',
  },
  'kiymetli-evrak': {
    ...ortak,
    senetTuru: 'çek',
    iliski: 'lehtar',
    kaybolmaSekli: 'çalındı',
    seriNo: '0012345',
    vadeTarihi: '2027-01-10',
    tutar: '125.000,00 TL',
    kesideci: 'Demir Yapı İnşaat Taahhüt Sanayi ve Ticaret Limited Şirketi',
    lehtar: 'Ayşe Nur Yılmazoğlu',
    muhatap: 'Örnek Bankası A.Ş. Kadıköy Şubesi',
    odemeYeri: 'Kadıköy / İstanbul',
    kaybolmaTarihi: '2026-11-03',
    olay:
      'Çek, iş yerimdeki çantamda dururken 3 Kasım 2026 günü çanta ile birlikte çalındı. Aynı gün karakola başvurarak şikâyetçi oldum. Çantada kimlik kartım ve banka kartlarım da vardı.',
  },
  gaiplik: {
    ...ortak,
    yakinlik: 'kızı',
    durum: 'uzun süredir kendisinden haber alınamıyor',
    gaipAdSoyad: 'Hasan Hüseyin Yılmazoğlu',
    gaipTcNo: '10000000078',
    gaipBabaAdi: 'Mehmet',
    gaipSonYerlesim: 'Cumhuriyet Mahallesi Atatürk Caddesi No: 5 Daire: 2 Of / Trabzon',
    olayTarihi: '2019-03-15',
    olay:
      'Babam 15 Mart 2019 tarihinde çalışmak için yurt dışına gitti. Gittiği ilk ay telefonla görüştük; o tarihten beri kendisinden hiçbir haber alınamadı. Gittiği ülkenin makamlarına ve konsolosluğa yaptığımız başvurulardan da sonuç çıkmadı.',
    taniklar: 'Ali Kaya, Merkez Mahallesi No: 3 Of / Trabzon; Veli Demir, Çarşı Mahallesi No: 8 Of / Trabzon',
  },
  vasiyetname: {
    ...ortak,
    sifat: 'mirasçı',
    tur: 'el yazılı',
    nerede: 'bende',
    muteveffaAdSoyad: 'Mehmet Ali Yılmazoğlu',
    muteveffaTcNo: '10000000078',
    olumTarihi: '2026-08-14',
    sonYerlesim: 'Caferağa Mahallesi Moda Caddesi No: 112 Daire: 7 Kadıköy / İstanbul',
    bulunus: 'Babamın vefatından sonra evindeki çalışma masasının çekmecesinde kapalı bir zarf içinde buldum. Zarfın üzerinde babamın el yazısıyla “vasiyetnamemdir” yazıyor.',
    mirascilar:
      'Fatma Yılmazoğlu (eşi), Caferağa Mahallesi Moda Caddesi No: 112 Daire: 7 Kadıköy / İstanbul\nAhmet Yılmazoğlu (oğlu), Bahçelievler Mahallesi 7. Cadde No: 4 Çankaya / Ankara\nZeynep Kaya (kızı), Alsancak Mahallesi 1453. Sokak No: 9 Konak / İzmir',
  },
};
