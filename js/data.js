/* =========================================================
   Oyun Gecesi — oyun içerikleri
   Kelime eklemek için listelere yeni satır eklemeniz yeterli.
   Tek telefon modunda kelime seçimi liste sırasına bağlıdır;
   listeleri oyun oynanırken değil, oyun öncesinde düzenleyin.
   ========================================================= */

const GAME_GROUPS = [
  ['rol', '🎭 Gizli rol & blöf'],
  ['takim', '⚔️ Takım oyunları'],
  ['birlikte', '🤝 Herkes birlikte'],
  ['arac', '🧰 Araçlar'],
];
/* online: herkes kendi telefonunda (oda ile) · solo: tek telefon sayfası (#/solo) */
const GAMES = [
  { group: 'rol', id: 'vk', aka: "Mafya / Kurt Adam", emoji: '🧛', name: 'Vampir Köylü', tag: 'Gece avlan, gündüz oyla. Anlatıcı uygulama!', players: '4–20 kişi', color: '#e5484d', online: true, solo: 'vk',
    desc: 'Aranızda gizli <b>vampirler</b> var. Her gece vampirler telefonlarından bir kurban seçer; doktor korur, gözcü araştırır. Sabah ölenler ve <b>mektupları</b> okunur. Gündüz tartışıp oylarsınız; en çok oyu alan savunma yapar, sonra köy son kararı verir.<br><br>Köylüler bütün vampirleri bulursa, vampirler de köylü sayısına ulaşırsa kazanır. Roller oyuncu sayısına göre otomatik dağıtılabilir ya da oylamayla seçilebilir.' },
  { group: 'rol', id: 'imp', aka: "Spyfall", emoji: '🕵️', name: 'İmposter', tag: 'Herkes aynı kelimeyi bilir… biri hariç', players: '3–20 kişi', color: '#a78bfa', online: true, solo: 'imp',
    desc: 'Herkes aynı gizli kelimeyi görür, <b>imposter</b> görmez. Sırayla kelimeyle ilgili <b>tek kelimelik</b> ipucu söylenir. Birkaç tur sonra telefondan oylanır. Yakalanan imposter kelimeyi bilirse yine puan alır.<br><br><b>Gizli Kelime</b> modunda imposter benzer ama farklı bir kelime alır ve imposter olduğunu bilmez!' },
  { group: 'rol', id: 'gorev', aka: "The Resistance / Avalon", emoji: '🗡️', name: 'Gizli Görev', tag: 'Ekip kur, görevi tamamla, haini bul', players: '5–10 kişi', color: '#f97316', online: true,
    desc: 'Aranızda birbirini tanıyan <b>hainler</b> var. 5 görev yapılır: lider ekip seçer, herkes onaylar ya da reddeder, onaylanan ekip gizlice <b>✅ başarı</b> ya da <b>❌ sabotaj</b> oynar. Tek sabotaj görevi bozar.<br><br>3 başarılı görev sadıkları, 3 bozuk görev ya da üst üste 5 red hainleri kazandırır. Kimse elenmez, herkes sonuna kadar oynar.' },
  { group: 'rol', id: 'sizinti', aka: "Insider", emoji: '🐀', name: 'Sızıntı', tag: 'Evet/hayır sorularıyla kelimeyi bul, sızıntıyı yakala', players: '4–12 kişi', color: '#14b8a6', online: true,
    desc: 'Herkes <b>yöneticiye</b> evet/hayır soruları sorarak gizli kelimeyi süre bitmeden bulmaya çalışır. Ama aranızda kelimeyi baştan bilen bir <b>sızıntı</b> var! Bulunamazsa herkes kaybeder (sızıntı da), bulunursa sızıntıyı oylarsınız.' },
  { group: 'takim', id: 'sifre', aka: "Codenames", emoji: '🧩', name: 'Şifre Ağı', tag: '25 kelime, 2 lider, tek kelimelik ipuçları', players: '4+ kişi · 2 takım', color: '#22c55e', online: true,
    desc: 'İki takım, her takımda bir <b>lider</b>. Herkes aynı 25 kelimeyi görür; hangi kelimenin hangi takıma ait olduğunu sadece liderler bilir. Lider <b>tek kelime + sayı</b> söyler ("Deniz, 2"), takımı kartları açar. Rakibin ya da tarafsız kart sırayı kaptırır, <b>💣 bomba</b> oyunu kaybettirir.' },
  { group: 'takim', id: 'tabu', aka: "Tabu", emoji: '🚫', name: 'Yasaklı Kelime', tag: 'Yasaklı kelimeleri kullanmadan anlat', players: '4+ kişi · takımlı', color: '#f59e0b', solo: 'tabu',
    desc: 'Anlatıcı ekrandaki kelimeyi, altındaki <b>yasaklı kelimeleri</b> kullanmadan süre bitene kadar takımına anlatır. Karşı takım ekranı izler; yasaklı kelime söylenirse <b>Yasak</b> basar (−1).' },
  { group: 'takim', id: 'sinema', emoji: '🎬', name: 'Sessiz Sinema', tag: 'Tek kelime etmeden anlat', players: '4+ kişi · takımlı', color: '#3e9bff', solo: 'sinema',
    desc: 'Anlatıcı kelimeyi <b>hiç konuşmadan</b>, sadece hareketlerle anlatır. Filmler, meslekler, eylemler, hayvanlar ve deyimler var.' },
  { group: 'takim', id: 'kavanoz', aka: "Time's Up / Monikers", emoji: '🫙', name: 'Kavanoz', tag: 'Aynı kelimeler 3 turda: anlat, tek kelime, pandomim', players: '4+ kişi · takımlı', color: '#eab308', solo: 'kavanoz',
    desc: 'Aynı kelime havuzu 3 turda oynanır: önce <b>serbest anlatım</b>, sonra <b>tek kelime</b>, en son <b>pandomim</b>. İlk turda öğrendikleriniz sonraki turlarda işe yarar. İsterseniz herkes gizlice kendi kelimelerini de ekler.' },
  { group: 'takim', id: 'spektrum', aka: "Wavelength", emoji: '🎚️', name: 'Spektrum', tag: 'İki uç arasındaki gizli hedefi tek ipucuyla buldur', players: '4+ kişi · 2 takım', color: '#ec4899', solo: 'spektrum',
    desc: 'İpucu veren kişi iki uç arasında (ör. <b>Soğuk ↔ Sıcak</b>) gizli bir hedef görür ve tek bir ipucu söyler. Takımı ibreyi tahmin eder; hedefe ne kadar yakınsa o kadar puan.' },
  { group: 'birlikte', id: 'ipucu', aka: "Just One", emoji: '💡', name: 'Eşsiz İpucu', tag: 'Herkes ipucu yazar, aynı olanlar silinir', players: '3–12 kişi · birlikte', color: '#38bdf8', solo: 'ipucu',
    desc: 'Herkes birlikte oynar. Tahminci dışındaki herkes kağıda <b>tek kelimelik</b> ipucu yazar; aynı ipuçları silinir, kalanlarla tahminci kelimeyi bulmaya çalışır.' },
  { group: 'birlikte', id: 'sorular', emoji: '❓', name: 'Soru Kartları', tag: 'Kim daha olası? · Ortak akıl · Hiç yapmadım', players: '3+ kişi', color: '#c084fc', solo: 'sorular',
    desc: 'Sohbet başlatan soru desteleri: <b>Kim Daha Olası?</b>, <b>Ortak Akıl</b> (herkes aynı cevabı vermeye çalışır) ve <b>Hiç Yapmadım</b>.' },
  { group: 'arac', id: 'takim', emoji: '🎯', name: 'Takım Kur', tag: 'İsimleri rastgele takımlara böl', players: 'her oyun için', color: '#46a758', solo: 'takim', desc: '' },
];

/* ---------- Vampir Köylü rolleri ---------- */
const ROLES = {
  vampir: { id: 'vampir', emoji: '🧛', name: 'Vampir', team: 'Vampirler', color: '#e5484d', short: '',
    desc: 'Her gece diğer vampirlerle birlikte uyanır ve bir kurban seçersiniz. Gündüz masum bir köylü gibi davran, yakalanma!' },
  koylu: { id: 'koylu', emoji: '🧑‍🌾', name: 'Köylü', team: 'Köylüler', color: '#46a758', short: '',
    desc: 'Özel bir gücün yok ama oyunu sen kazandırırsın. Gündüz dikkatle dinle, şüphelileri oyla.' },
  doktor: { id: 'doktor', emoji: '🩺', name: 'Doktor', team: 'Köylüler', color: '#3e9bff', short: 'Her gece birini korur',
    desc: 'Her gece bir kişiyi (kendin dahil) koru. Vampirler o kişiyi o gece öldüremez. Aynı kişiyi üst üste iki gece koruyamazsın.' },
  gozcu: { id: 'gozcu', emoji: '👁️', name: 'Gözcü', team: 'Köylüler', color: '#a78bfa', short: 'Her gece birinin tarafını öğrenir',
    desc: 'Her gece bir kişinin vampir olup olmadığını öğrenirsin. Bilgini akıllıca kullan; açık verirsen vampirler seni hedef alır.' },
  avci: { id: 'avci', emoji: '🏹', name: 'Avcı', team: 'Köylüler', color: '#f59e0b', short: 'Ölürken birini götürür',
    desc: 'Öldüğün anda (gece ya da oylamayla) hemen bir kişiyi seçip yanında götürürsün.' },
  cadi: { id: 'cadi', emoji: '🧪', name: 'Cadı', team: 'Köylüler', color: '#ec4899', short: '1 iyileştirme + 1 zehir',
    desc: 'Bir iyileştirme ve bir zehir iksirin var. Her birini oyun boyunca yalnızca bir kez kullanabilirsin.' },
  deli: { id: 'deli', emoji: '🤪', name: 'Deli', team: 'Tek başına', color: '#facc15', short: 'Asılırsa tek başına kazanır',
    desc: 'Amacın gündüz oylamasında asılmak! Asılırsan oyunu tek başına kazanırsın. Şüpheli davran ama çok belli etme.' },
};
ROLES.muhtar = { id: 'muhtar', emoji: '🎖️', name: 'Muhtar', team: 'Köylüler', color: '#14b8a6', short: 'Açıklanınca oyu 2 sayılır',
  desc: 'Köyün muhtarısın. Gündüz istediğin an kendini açıklayabilirsin: o andan sonra oyun 2 sayılır ama vampirler de seni hedef alır. Doğru zamanı seç!' };
const SPECIALS = ['doktor', 'gozcu', 'avci', 'cadi', 'deli']; // tek telefon modu bu sırayı kullanır, değiştirmeyin

/* ---------- İmposter kategorileri ---------- */
const IMP_CATS = [
  { emoji: '🍔', name: 'Yemekler', words: ['Lahmacun', 'Mantı', 'İskender', 'Sushi', 'Hamburger', 'Menemen', 'Kumpir', 'Döner', 'Karnıyarık', 'Pizza', 'Kokoreç', 'Midye dolma', 'Baklava', 'Sütlaç', 'Çiğ köfte', 'Pide', 'Makarna', 'Kuru fasulye', 'Künefe', 'Börek', 'Simit', 'Mercimek çorbası', 'Tantuni', 'Waffle'] },
  { emoji: '📍', name: 'Mekanlar', words: ['Hastane', 'Havalimanı', 'Plaj', 'Sinema', 'Okul', 'Kütüphane', 'Hapishane', 'Düğün salonu', 'Lunapark', 'Market', 'Uzay istasyonu', 'Denizaltı', 'Kuaför', 'Spor salonu', 'Kamp alanı', 'Restoran', 'Müze', 'Stadyum', 'Gece kulübü', 'Kayak merkezi', 'Hamam', 'Vapur', 'Karakol', 'Sirk'] },
  { emoji: '🐾', name: 'Hayvanlar', words: ['Penguen', 'Kanguru', 'Zürafa', 'Maymun', 'Yılan', 'Fil', 'Tavuk', 'Timsah', 'Kurbağa', 'Ahtapot', 'Tavus kuşu', 'Kaplumbağa', 'Ayı', 'Kartal', 'Yengeç', 'Kirpi', 'Deve', 'Baykuş', 'Yunus', 'Örümcek', 'Köpek balığı', 'Panda', 'Arı', 'Sincap'] },
  { emoji: '👷', name: 'Meslekler', words: ['Aşçı', 'Dalgıç', 'İtfaiyeci', 'Garson', 'Fotoğrafçı', 'Berber', 'Pilot', 'Cerrah', 'Bahçıvan', 'Boksör', 'Sihirbaz', 'Postacı', 'Balıkçı', 'Ressam', 'Avukat', 'DJ', 'Diş hekimi', 'Astronot', 'Kasap', 'Öğretmen', 'Hakem', 'Dedektif', 'Çiftçi', 'Youtuber'] },
  { emoji: '🧳', name: 'Eşyalar', words: ['Şemsiye', 'Diş fırçası', 'Kumanda', 'Yastık', 'Ayna', 'Makas', 'Şarj aleti', 'Gözlük', 'Saat', 'Cüzdan', 'Anahtar', 'Çaydanlık', 'Mum', 'Bavul', 'Kulaklık', 'Süpürge', 'Tava', 'Fön makinesi', 'Terlik', 'Battaniye', 'Çakmak', 'Fener', 'Takvim', 'Mandal'] },
  { emoji: '⚽', name: 'Spor & Hobi', words: ['Futbol', 'Basketbol', 'Satranç', 'Yüzme', 'Okçuluk', 'Boks', 'Tenis', 'Yoga', 'Bowling', 'Dalış', 'Kayak', 'Bilardo', 'Örgü', 'Fotoğrafçılık', 'Balık tutma', 'Masa tenisi', 'Paraşüt', 'Golf', 'Güreş', 'Bisiklet', 'Tavla', 'Dart', 'Karaoke', 'Puzzle'] },
  { emoji: '🧙', name: 'Masal & Fantastik', words: ['Keloğlan', 'Nasreddin Hoca', 'Pinokyo', 'Kırmızı Başlıklı Kız', 'Pamuk Prenses', 'Külkedisi', 'Alaaddin', 'Robin Hood', 'Drakula', 'Noel Baba', 'Deniz kızı', 'Ejderha', 'Cin', 'Peri', 'Korsan', 'Şövalye', 'Ninja', 'Kovboy', 'Zombi', 'Robot', 'Büyücü', 'Uzaylı', 'Hayalet', 'Mumya'] },
];

/* Gizli Kelime modu: imposter benzer ama farklı kelimeyi alır */
const PAIRS = [
  ['Çay', 'Kahve'], ['Kedi', 'Köpek'], ['Deniz', 'Havuz'], ['Pizza', 'Lahmacun'], ['Doktor', 'Hemşire'],
  ['Uçak', 'Helikopter'], ['Gitar', 'Keman'], ['Futbol', 'Basketbol'], ['Sinema', 'Tiyatro'], ['Ayakkabı', 'Terlik'],
  ['Bisiklet', 'Motosiklet'], ['Kar', 'Yağmur'], ['Kitap', 'Dergi'], ['Dondurma', 'Milkshake'], ['Baklava', 'Künefe'],
  ['Instagram', 'TikTok'], ['Netflix', 'YouTube'], ['Okul', 'Üniversite'], ['Düğün', 'Nişan'], ['Kral', 'Prens'],
  ['Vampir', 'Zombi'], ['Çatal', 'Kaşık'], ['Yastık', 'Battaniye'], ['Otobüs', 'Metro'], ['Simit', 'Poğaça'],
  ['Tavla', 'Satranç'], ['Güneş', 'Ay'], ['Polis', 'Asker'], ['Aslan', 'Kaplan'], ['Telefon', 'Tablet'],
  ['Elma', 'Armut'], ['Kamp', 'Piknik'], ['Hamam', 'Sauna'], ['Pijama', 'Eşofman'], ['Ninja', 'Samuray'],
  ['Mektup', 'E-posta'], ['Bal', 'Reçel'], ['Orman', 'Park'], ['Kuaför', 'Berber'], ['Karpuz', 'Kavun'],
];

/* ---------- Yasaklı Kelime kartları: "KELİME|yasak1,yasak2,..." ---------- */
const TABU = [
  'Deniz|Mavi,Su,Dalga,Tuz,Yüzmek', 'Futbol|Top,Gol,Maç,Kale,Takım', 'Kahve|Fincan,Türk,Telve,Fal,İçmek',
  'Öğretmen|Okul,Ders,Öğrenci,Sınıf,Sınav', 'Telefon|Aramak,Ekran,Mesaj,Akıllı,Şarj', 'Doğum günü|Pasta,Mum,Hediye,Yaş,Kutlama',
  'Kar|Kış,Beyaz,Soğuk,Yağmak,Kardan adam', 'Dondurma|Soğuk,Külah,Yaz,Tatlı,Çikolata', 'Bayram|Şeker,El öpmek,Tatil,Harçlık,Kurban',
  'Düğün|Gelin,Damat,Nikah,Halay,Evlenmek', 'Uçak|Uçmak,Pilot,Havalimanı,Bilet,Kanat', 'Pizza|İtalyan,Hamur,Peynir,Dilim,Sipariş',
  'Kitap|Okumak,Sayfa,Yazar,Kütüphane,Roman', 'Ayna|Yansıma,Bakmak,Cam,Görüntü,Duvar', 'Diş hekimi|Doktor,Ağız,Çürük,Dolgu,Fırça',
  'Saat|Zaman,Kol,Akrep,Yelkovan,Dakika', 'Yılbaşı|Noel,Çam,Hediye,Aralık,Piyango', 'Çay|Bardak,Demlik,Rize,Şeker,Sıcak',
  'Bisiklet|Pedal,Tekerlek,Sürmek,İki,Zincir', 'Market|Alışveriş,Sepet,Kasa,Raf,Ürün', 'Kedi|Miyav,Hayvan,Tüy,Fare,Evcil',
  'Güneş|Sıcak,Yaz,Işık,Gökyüzü,Sarı', 'Hastane|Doktor,Hemşire,Hasta,Ameliyat,Acil', 'Sinema|Film,Patlamış mısır,Bilet,Perde,Salon',
  'Instagram|Fotoğraf,Takipçi,Beğeni,Hikaye,Sosyal medya', 'Baklava|Tatlı,Fıstık,Şerbet,Antep,Hamur', 'Kamp|Çadır,Ateş,Doğa,Orman,Uyku tulumu',
  'Polis|Suç,Hırsız,Karakol,Kelepçe,Üniforma', 'Şemsiye|Yağmur,Islanmak,Açmak,Tutmak,Hava', 'Piyano|Müzik,Tuş,Çalmak,Siyah,Beyaz',
  'Asansör|Kat,Bina,Düğme,İnmek,Çıkmak', 'Balık|Deniz,Yüzmek,Olta,Pul,Su', 'Uyku|Yatak,Gece,Rüya,Yorgun,Yastık',
  'Pazar|Sebze,Meyve,Tezgah,Pazarlık,Hafta', 'Kahvaltı|Sabah,Yumurta,Peynir,Zeytin,Çay', 'Tatil|Deniz,Otel,Yaz,Dinlenmek,Gezmek',
  'Araba|Sürmek,Tekerlek,Motor,Benzin,Direksiyon', 'Gitar|Tel,Çalmak,Müzik,Akor,Rock', 'Maske|Yüz,Saklamak,Takmak,Korona,Kostüm',
  'Hırsız|Çalmak,Polis,Gizli,Soygun,Hapis', 'Köpek|Havlamak,Hayvan,Sadık,Kemik,Kuyruk', 'Ekmek|Fırın,Un,Dilim,Somun,Yemek',
  'Mektup|Yazmak,Posta,Zarf,Pul,Kağıt', 'Kuaför|Saç,Kesmek,Makas,Fön,Boya', 'Bilgisayar|Klavye,Ekran,Fare,İnternet,Laptop',
  'Yağmur|Damla,Bulut,Islak,Şemsiye,Gök', 'Hamam|Kese,Köpük,Sıcak,Türk,Yıkanmak', 'Fal|Kahve,Gelecek,Bakmak,Telve,Tarot',
  'Sakız|Çiğnemek,Balon,Nane,Ağız,Yapışmak', 'Cüzdan|Para,Kart,Cep,Kimlik,Deri', 'Sirk|Palyaço,Çadır,Akrobat,Hayvan,Gösteri',
  'Korku filmi|Korkmak,Hayalet,Gerilim,Çığlık,Karanlık', 'Mangal|Et,Kömür,Ateş,Piknik,Izgara', 'Netflix|Dizi,Film,İzlemek,Abonelik,Platform',
  'Ninni|Bebek,Uyumak,Şarkı,Anne,Söylemek', 'Kral|Taç,Saray,Kraliçe,Taht,Yönetmek', 'Ateş|Yanmak,Sıcak,Alev,Duman,Kibrit',
  'Rüya|Uyku,Gece,Görmek,Kabus,Gerçek', 'Okul|Öğrenci,Öğretmen,Ders,Sınıf,Teneffüs', 'Lunapark|Eğlence,Dönme dolap,Hız treni,Bilet,Oyuncak',
  'Pijama|Uyku,Gece,Giymek,Yatak,Rahat', 'Simit|Susam,Çay,Halka,Fırın,Kahvaltı', 'Vampir|Kan,Diş,Gece,Drakula,Yarasa',
  'Mikrofon|Ses,Şarkı,Konuşmak,Sahne,Kayıt', 'Yumurta|Tavuk,Kahvaltı,Sarısı,Kabuk,Haşlamak', 'Bulut|Gökyüzü,Beyaz,Yağmur,Hava,Pamuk',
  'Satranç|Şah,Vezir,Tahta,Hamle,Piyon', 'Dedikodu|Konuşmak,Arkadan,Söylenti,Laf,Haber', 'Trafik|Araba,Yol,Sıkışık,Işık,Korna',
  'Spor salonu|Ağırlık,Kas,Antrenman,Fitness,Koşu bandı', 'Karpuz|Yaz,Kırmızı,Çekirdek,Meyve,Yeşil', 'Masal|Hikaye,Çocuk,Prenses,Anlatmak,Bir varmış',
  'Diyet|Kilo,Zayıflamak,Yemek,Spor,Kalori', 'Tavla|Zar,Pul,Oyun,Mars,Kahvehane', 'Çorba|Kaşık,Sıcak,Mercimek,Kase,İçmek',
  'Hediye|Paket,Vermek,Doğum günü,Sürpriz,Almak', 'Uzay|Gezegen,Astronot,Yıldız,Roket,Ay', 'Selfie|Fotoğraf,Telefon,Kendi,Çekmek,Poz',
  'Alarm|Saat,Uyanmak,Sabah,Çalmak,Ses', 'Kumsal|Deniz,Kum,Güneş,Havlu,Plaj', 'Hapşırmak|Burun,Nezle,Çok yaşa,Toz,Grip',
  'Patron|İş,Müdür,Maaş,Şirket,Çalışan', 'Ev arkadaşı|Ev,Kira,Birlikte,Paylaşmak,Oda', 'Kabus|Rüya,Korku,Uyku,Gece,Uyanmak',
  'Yemek tarifi|Mutfak,Malzeme,Pişirmek,Kitap,Adım', 'Kırmızı ışık|Trafik,Durmak,Yeşil,Lamba,Geçmek', 'Bavul|Tatil,Eşya,Valiz,Yolculuk,Taşımak',
  'Bahçe|Çiçek,Ağaç,Toprak,Sulamak,Ev', 'Kolonya|Koku,Limon,Bayram,El,Şişe', 'Halay|Düğün,Dans,Mendil,Davul,Zurna',
];

/* ---------- Sessiz Sinema ---------- */
const SINEMA = [
  { emoji: '🎞️', name: 'Filmler', words: ['Titanik', 'Aslan Kral', 'Harry Potter', 'Yüzüklerin Efendisi', 'Matrix', 'Örümcek Adam', 'Karayip Korsanları', 'Hababam Sınıfı', 'Babam ve Oğlum', 'G.O.R.A.', 'Buz Devri', 'Jurassic Park', 'Batman', 'Shrek', 'Avatar', 'Yıldız Savaşları', 'Rocky', 'Kayıp Balık Nemo', 'Karlar Ülkesi', 'Joker', 'Eşkıya', 'Vizontele', 'Hızlı ve Öfkeli', 'Ratatuy', 'Oyuncak Hikayesi'] },
  { emoji: '👷', name: 'Meslekler', words: ['Aşçı', 'Dalgıç', 'İtfaiyeci', 'Garson', 'Fotoğrafçı', 'Berber', 'Pilot', 'Cerrah', 'Bahçıvan', 'Boksör', 'Sihirbaz', 'Orkestra şefi', 'Postacı', 'Balıkçı', 'Ressam', 'Trafik polisi', 'DJ', 'Diş hekimi', 'Astronot', 'Kasap'] },
  { emoji: '🤸', name: 'Eylemler', words: ['Diş fırçalamak', 'Bulaşık yıkamak', 'Ütü yapmak', 'Balık tutmak', 'Halay çekmek', 'Kayak yapmak', 'Selfie çekmek', 'Ata binmek', 'Yüzmek', 'Bebek uyutmak', 'Lastik değiştirmek', 'Kek yapmak', 'Uyurgezerlik', 'Çadır kurmak', 'Hapşırmak', 'Makyaj yapmak', 'Yumurta kırmak', 'Ok atmak', 'Paraşütle atlamak', 'Sakız çiğnemek'] },
  { emoji: '🐾', name: 'Hayvanlar', words: ['Penguen', 'Kanguru', 'Zürafa', 'Maymun', 'Yılan', 'Fil', 'Tavuk', 'Timsah', 'Kurbağa', 'Ahtapot', 'Tavus kuşu', 'Kaplumbağa', 'Ayı', 'Kartal', 'Yengeç', 'Kirpi', 'Deve', 'Baykuş', 'Yunus', 'Örümcek'] },
  { emoji: '📜', name: 'Deyim & Atasözü', words: ['Damlaya damlaya göl olur', 'Ayağını yorganına göre uzat', 'Sakla samanı gelir zamanı', 'Etekleri zil çalmak', 'Eli kulağında', 'Pireyi deve yapmak', 'Kulak misafiri olmak', 'Ağzı kulaklarına varmak', 'Dut yemiş bülbül gibi', 'Burnundan solumak', 'Balık baştan kokar', 'Atı alan Üsküdar\'ı geçti', 'Tavşan dağa küsmüş', 'Gözden düşmek', 'İki ayağını bir pabuca sokmak'] },
];

const TEAMCOLORS = ['#e5484d', '#3e9bff', '#46a758', '#f59e0b', '#a78bfa', '#ec4899'];

/* ---------- Şifre Ağı kelimeleri (çok anlamlı kelimeler ipucunu eğlenceli yapar) ---------- */
const GRID_WORDS = [...new Set([
  'Ay', 'Yüz', 'Dil', 'Çay', 'Gül', 'Yaz', 'Kara', 'Kır', 'Ocak', 'Dolu', 'Kurt', 'Pazar', 'Düş', 'Bin', 'Kale', 'Göz',
  'Kol', 'Diş', 'Ağ', 'Bar', 'Bağ', 'Saz', 'Taş', 'Su', 'Ateş', 'Hava', 'Toprak', 'Kalem', 'Defter', 'Kitap', 'Masa', 'Sandalye',
  'Kapı', 'Pencere', 'Anahtar', 'Kilit', 'Köprü', 'Kule', 'Saray', 'Kral', 'Kraliçe', 'Prens', 'Asker', 'Polis', 'Hırsız', 'Doktor', 'Pilot', 'Aşçı',
  'Korsan', 'Ninja', 'Robot', 'Uzaylı', 'Hayalet', 'Vampir', 'Ejderha', 'Cadı', 'Peri', 'Dev', 'Cüce', 'Melek', 'Şeytan', 'Kahraman', 'Casus', 'Sihirbaz',
  'Aslan', 'Kaplan', 'Ayı', 'Kartal', 'Yılan', 'Balina', 'Köpek', 'Kedi', 'At', 'Eşek', 'Tavşan', 'Fare', 'Arı', 'Karınca', 'Örümcek', 'Penguen',
  'Elma', 'Muz', 'Limon', 'Karpuz', 'Çilek', 'Üzüm', 'Domates', 'Biber', 'Soğan', 'Ekmek', 'Peynir', 'Bal', 'Şeker', 'Tuz', 'Kahve', 'Pasta',
  'Deniz', 'Göl', 'Nehir', 'Dağ', 'Orman', 'Çöl', 'Ada', 'Mağara', 'Volkan', 'Bulut', 'Yağmur', 'Kar', 'Fırtına', 'Şimşek', 'Güneş', 'Yıldız',
  'Gezegen', 'Roket', 'Uydu', 'Uçak', 'Gemi', 'Tren', 'Araba', 'Bisiklet', 'Otobüs', 'Tank', 'Balon', 'Paraşüt', 'Denizaltı', 'Helikopter', 'Kayık', 'Taksi',
  'Saat', 'Ayna', 'Mum', 'Lamba', 'Yastık', 'Battaniye', 'Şemsiye', 'Çanta', 'Cüzdan', 'Gözlük', 'Şapka', 'Eldiven', 'Ayakkabı', 'Kemer', 'Yüzük', 'Taç',
  'Kılıç', 'Kalkan', 'Ok', 'Yay', 'Top', 'Zar', 'Kart', 'Satranç', 'Piyon', 'Gol', 'Kupa', 'Madalya', 'Bayrak', 'Harita', 'Pusula', 'Hazine',
  'Altın', 'Gümüş', 'Elmas', 'İnci', 'Demir', 'Cam', 'Kağıt', 'Tahta', 'Plastik', 'İp', 'İğne', 'Makas', 'Çekiç', 'Çivi', 'Vida', 'Zincir',
  'Telefon', 'Bilgisayar', 'Ekran', 'Kamera', 'Radyo', 'Mikrofon', 'Pil', 'Kablo', 'Fare', 'Klavye', 'Şifre', 'Mesaj', 'Mektup', 'Pul', 'Zarf', 'Posta',
  'Okul', 'Hastane', 'Banka', 'Müze', 'Sinema', 'Tiyatro', 'Sirk', 'Hapishane', 'Kütüphane', 'Fırın', 'Market', 'Otel', 'Kilise', 'Cami', 'Stadyum', 'Plaj',
  'Kalp', 'Beyin', 'Kan', 'Kemik', 'Saç', 'Burun', 'Kulak', 'El', 'Ayak', 'Parmak', 'Nefes', 'Rüya', 'Gölge', 'Ses', 'Işık', 'Renk',
  'Para', 'Fatura', 'Vergi', 'Borsa', 'Piyango', 'Kumbara', 'Bilet', 'Pasaport', 'Valiz', 'Tatil', 'Düğün', 'Bayram', 'Parti', 'Hediye', 'Sürpriz', 'Sır',
  'Müzik', 'Davul', 'Gitar', 'Piyano', 'Dans', 'Şarkı', 'Film', 'Dizi', 'Oyun', 'Masal', 'Efsane', 'Haber', 'Gazete', 'Reklam', 'Afiş', 'Heykel',
  'Tuzak', 'Bomba', 'Lazer', 'Mıknatıs', 'Virüs', 'Aşı', 'İlaç', 'Bant', 'Maske', 'Kostüm', 'Peruk', 'Bıyık', 'Sakal', 'Dövme', 'Parfüm', 'Sabun',
  'Merdiven', 'Asansör', 'Çatı', 'Baca', 'Bahçe', 'Çit', 'Kuyu', 'Çeşme', 'Havuz', 'Hamam', 'Sauna', 'Çadır', 'Kamp', 'Pazar', 'Lunapark', 'Labirent',
])];

/* ---------- Spektrum uçları: "SOL|SAĞ" ---------- */
const SPEKTRUM = [
  'Soğuk|Sıcak', 'Ucuz|Pahalı', 'Sıkıcı|Eğlenceli', 'Kolay|Zor', 'Sağlıksız yemek|Sağlıklı yemek', 'Gereksiz|Vazgeçilmez',
  'Kötü süper güç|Harika süper güç', 'Az bilinen|Herkes bilir', 'Kötü kokulu|Güzel kokulu', 'Ciddi|Komik', 'Eski moda|Modern', 'Kirli|Temiz',
  'Küçük|Büyük', 'Hafif|Ağır', 'Çocukça|Olgun', 'Tehlikesiz|Çok tehlikeli', 'Doğal|Yapay', 'Yavaş|Hızlı',
  'Romantik değil|Çok romantik', 'Sessiz|Gürültülü', 'Kötü hediye|Harika hediye', 'Felaket ilk buluşma|Mükemmel ilk buluşma', 'Abartılan|Hakkı verilmeyen', 'Kötü tatil|Rüya tatil',
  'Basit|Karmaşık', 'Nefret edilen|Sevilen', 'Kötü alışkanlık|İyi alışkanlık', 'Mantıklı|Saçma', 'Fakir işi|Zengin işi', 'Az kalorili|Çok kalorili',
  'Kötü şarkı|Efsane şarkı', 'Kötü ev hayvanı|Mükemmel ev hayvanı', 'Sıradan|Tuhaf', 'Kötü meslek|Rüya meslek', 'Önemsiz|Çok önemli', 'Kaba|Kibar',
  'Yazın yapılır|Kışın yapılır', 'Aptalca icat|Dahiyane icat', 'Kolay öğrenilir|Zor öğrenilir', 'Hiç korkutucu değil|Çok korkutucu', 'Klişe|Orijinal', 'Dinlendirici|Stresli',
  'Kötü pizza malzemesi|Harika pizza malzemesi', 'Bağımlılık yapmaz|Çok bağımlılık yapar', 'Hiç Türk işi değil|Tam Türk işi', 'Kısa süren|Ömür boyu süren', 'Islak|Kuru', 'Kırsal|Şehirli',
  'Kötü film|Başyapıt', 'Kahvaltılık değil|Tam kahvaltılık', 'Yetişkin işi|Çocuk işi', 'Sabahçı işi|Gece kuşu işi', 'Kolay saklanır|Saklanamaz', 'Sıfır yetenek|Büyük yetenek',
  'Gerçekçi|Hayal ürünü', 'Pratik|Kullanışsız', 'Az uyutur|Çok uyutur', 'Kötü düğün hediyesi|Harika düğün hediyesi', 'Kötü uygulama|Vazgeçilmez uygulama', 'Az sinir bozucu|Çok sinir bozucu',
];

/* ---------- Soru Kartları ---------- */
const SORULAR = [
  { id: 'olasi', emoji: '👉', name: 'Kim Daha Olası?', how: '3\'ten geriye sayın, herkes aynı anda en uygun kişiyi göstersin. En çok gösterilen kişi kendini savunur!',
    items: ['Zombi kıyametinde ilk kim ölür?', 'Kim bir gün ünlü olur?', 'Kim yanlışlıkla bir uçağı kaçırır?', 'Kim kayıp çocuk gibi markette kaybolur?', 'Kim bir yarışma programında para kazanır?',
      'Kim gece 3\'te buzdolabının önünde yakalanır?', 'Kim bir sırrı en hızlı ağzından kaçırır?', 'Kim düğününde en çok ağlar?', 'Kim telefonunu tuvalete düşürür?', 'Kim ıssız adada en uzun hayatta kalır?',
      'Kim 10 kedi sahiplenir?', 'Kim alarmı 5 kez erteler?', 'Kim bir tartışmayı haksızken bile kazanır?', 'Kim tatile gidip bütün gün otelde uyur?', 'Kim yolda tanımadığı biriyle 1 saat sohbet eder?',
      'Kim bir dizi bitirmek için sabaha kadar uyumaz?', 'Kim yemek siparişinde en uzun karar verir?', 'Kim bir gün kendi işini kurar?', 'Kim korku filminde ilk çığlığı atar?', 'Kim en saçma sebepten sakatlanır?',
      'Kim grup sohbetinde en çok sesli mesaj atar?', 'Kim bir ünlüyle selfie çekmeyi başarır?', 'Kim bir ayı spor salonu üyeliği alıp hiç gitmez?', 'Kim en iyi doğum günü sürprizini hazırlar?', 'Kim bir yemek yarışmasını kazanır?',
      'Kim bir gün başka bir ülkeye taşınır?', 'Kim kendi esprisine en çok güler?', 'Kim dedektif olsa olayı çözer?', 'Kim karaoke mikrofonunu bırakmaz?', 'Kim oyunda kaybedince masayı dağıtır?',
      'Kim bir randevuya 1 saat geç kalır?', 'Kim bilmediği bir konuda çok emin konuşur?', 'Kim bir hayvanla konuşabilse en çok anlaşır?', 'Kim piyangodan çıkan parayı bir haftada harcar?', 'Kim en iyi ebeveyn olur?'] },
  { id: 'akil', emoji: '🐑', name: 'Ortak Akıl', how: 'Herkes cevabını gizlice kağıda yazsın. Hep birlikte açın: EN ÇOK yazılan cevabı yazanlar 1 puan alır. Amaç sürüyle aynı düşünmek!',
    items: ['Bir pizza malzemesi', 'En iyi süper güç', 'Bir kahvaltılık', 'Gece yarısı yenen bir şey', 'Ünlü bir Türk tatlısı', 'Plajda götürülen bir eşya',
      'Bir ev hayvanı', 'Kırmızı bir meyve', 'Bir futbol takımı', 'Bir meslek (çocukların hayali)', 'Okulda en sevilen ders', 'Bir çizgi film karakteri',
      'Bir masal kahramanı', 'Bir renk', 'Bir sosyal medya uygulaması', 'Kışın giyilen bir şey', 'Bir bayram geleneği', 'Bir korku filmi canavarı',
      'Bir şehir (Türkiye)', 'Bir ülke (Avrupa)', 'Bir kahve çeşidi', 'Bir çay yanında yenen şey', 'Düğünde çalan bir şarkı türü', 'Bir sebze',
      'Kampa götürülecek tek şey', 'Bir spor dalı', 'Sabah ilk yapılan şey', 'Bir mutfak aleti', 'Bir böcek', 'Uzayda bulunan bir şey',
      'Bir kuş', 'Bir enstrüman', 'Bir sabah içeceği', 'Bir sınav bahanesi', 'Bir doğum günü hediyesi'] },
  { id: 'hic', emoji: '✋', name: 'Hiç Yapmadım', how: 'Herkes 5 parmağını kaldırsın. Okunan şeyi DAHA ÖNCE YAPAN parmak indirir. Parmağı biten elenir — ama hikayesini anlatmak zorunda!',
    items: ['Hiç bir filmde ağlamadım.', 'Hiç yanlış kişiye mesaj atmadım.', 'Hiç bir sınavda kopya çekmedim.', 'Hiç toplu taşımada uyuyakalıp durağımı kaçırmadım.', 'Hiç bir şarkıyı yanlış sözlerle söylemedim.',
      'Hiç kilitli kalmadım (ev, araba, tuvalet…).', 'Hiç bir doğum gününü unutmadım.', 'Hiç tanımadığım birine el sallamadım (onu tanıdık sanıp).', 'Hiç sabaha kadar oyun oynamadım.', 'Hiç bir hayvandan korkup kaçmadım.',
      'Hiç telefonumu elimdeyken aramadım.', 'Hiç yemeği yakmadım.', 'Hiç bir diziyi tek günde bitirmedim.', 'Hiç ayna karşısında konuşma provası yapmadım.', 'Hiç gizlice birinin yemeğinden yemedim.',
      'Hiç yolda düşüp etrafa bakmadım.', 'Hiç bir hediyeyi başkasına hediye etmedim.', 'Hiç uyurken konuşmadım.', 'Hiç sahte hasta olup okula/işe gitmedim.', 'Hiç bir yarışmaya katılmadım.',
      'Hiç saçımı kendim kesmedim.', 'Hiç gece yarısı yemek siparişi vermedim.', 'Hiç bir konserde en ön sırada olmadım.', 'Hiç selfie çekerken bir şey düşürmedim.', 'Hiç yanlış otobüse binmedim.',
      'Hiç bir şeyi kırıp sessizce saklamadım.', 'Hiç bir ünlüyle karşılaşmadım.', 'Hiç tek başıma sinemaya gitmedim.', 'Hiç bir fal için para vermedim.', 'Hiç biletimi kaybetmedim.'] },
];
