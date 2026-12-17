/* =========================================================
   Ek kelime havuzu: oyunlar tekrar tekrar oynanabilsin diye.
   Buraya eklenenler js/data.js'deki listelere katılır; aynı
   kelime iki kez yazılırsa otomatik olarak bir kez sayılır.
   ========================================================= */
(() => {
  const addTo = (arr, items) => { const has = new Set(arr.map(x => (typeof x === 'string' ? x.toLocaleLowerCase('tr') : JSON.stringify(x)))); items.forEach(x => { const k = typeof x === 'string' ? x.toLocaleLowerCase('tr') : JSON.stringify(x); if (!has.has(k)) { has.add(k); arr.push(x); } }); };
  const cat = name => IMP_CATS.find(c => c.name === name);

  /* ---------- İmposter / Sızıntı: mevcut kategorilere ek ---------- */
  addTo(cat('Yemekler').words, ['Adana kebap', 'Hünkar beğendi', 'Etli ekmek', 'Islak hamburger', 'Gözleme', 'Sarma', 'İçli köfte', 'Kısır', 'Mücver', 'Pilav', 'Tavuk döner', 'Balık ekmek', 'Kumru', 'Pişi', 'Aşure', 'Güllaç', 'Kazandibi', 'Tiramisu', 'Cheesecake', 'Taco', 'Ramen', 'Patates kızartması', 'Sucuklu yumurta', 'Mantar sote', 'Hamsi tava', 'Tost']);
  addTo(cat('Mekanlar').words, ['Otogar', 'Metro', 'Asansör', 'Çiftlik', 'Fabrika', 'Hayvanat bahçesi', 'Akvaryum', 'Kilise', 'Cami', 'Kale', 'Mağara', 'Otel', 'Pastane', 'Eczane', 'Banka', 'Postane', 'Benzinlik', 'Tiyatro', 'Konser salonu', 'Kreş', 'Üniversite', 'Mezarlık', 'Su parkı', 'Bowling salonu', 'Kafe', 'Laboratuvar']);
  addTo(cat('Hayvanlar').words, ['Aslan', 'Kaplan', 'Leopar', 'Zebra', 'Su aygırı', 'Gergedan', 'Koala', 'Tembel hayvan', 'Flamingo', 'Papağan', 'Karga', 'Martı', 'Denizanası', 'Istakoz', 'Salyangoz', 'Kelebek', 'Hamster', 'Tilki', 'Kurt', 'Geyik', 'Keçi', 'İnek', 'Eşek', 'At', 'Kunduz', 'Bukalemun']);
  addTo(cat('Meslekler').words, ['Hemşire', 'Polis', 'Asker', 'Hakim', 'Mimar', 'Mühendis', 'Tesisatçı', 'Elektrikçi', 'Marangoz', 'Terzi', 'Kaptan', 'Hostes', 'Kuyumcu', 'Eczacı', 'Veteriner', 'Psikolog', 'Muhasebeci', 'Gazeteci', 'Spiker', 'Oyuncu', 'Şarkıcı', 'Futbolcu', 'Taksici', 'Kurye', 'Emlakçı', 'Arkeolog']);
  addTo(cat('Eşyalar').words, ['Buzdolabı', 'Çamaşır makinesi', 'Ütü', 'Kettle', 'Mikrodalga', 'Tirbuşon', 'Rende', 'Kevgir', 'Oklava', 'Termos', 'Matara', 'Çadır', 'Uyku tulumu', 'Pusula', 'Dürbün', 'Kum saati', 'Abaküs', 'Pergel', 'Zımba', 'Silgi', 'Kalemtıraş', 'Priz', 'Ampul', 'Kumbara', 'Paspas', 'Askı']);
  addTo(cat('Spor & Hobi').words, ['Voleybol', 'Hentbol', 'Su topu', 'Eskrim', 'Judo', 'Karate', 'Okey', 'Briç', 'Sörf', 'Kaykay', 'Paten', 'Dağcılık', 'Kamp', 'Bahçecilik', 'Seramik', 'Resim', 'Gitar çalmak', 'Dans', 'Koşu', 'Pilates', 'Rafting', 'Binicilik', 'Kitap okumak', 'Yemek yapmak', 'Origami', 'Sudoku']);
  addTo(cat('Masal & Fantastik').words, ['Rapunzel', 'Uyuyan Güzel', 'Hansel ve Gretel', 'Kurt adam', 'Frankenstein', 'Cadı', 'Dev', 'Cüce', 'Elf', 'Tek boynuzlu at', 'Anka kuşu', 'Kraken', 'Medusa', 'Herkül', 'Süpermen', 'Batman', 'Örümcek Adam', 'Şirine', 'Kaptan Hook', 'Peter Pan', 'Tarzan', 'Mowgli', 'Sindbad', 'Ali Baba', 'Dede Korkut']);

  /* ---------- İmposter / Sızıntı: yeni kategoriler ---------- */
  IMP_CATS.push(
    { emoji: '🌍', name: 'Şehir & Ülke', words: ['İstanbul', 'Ankara', 'İzmir', 'Antalya', 'Trabzon', 'Kapadokya', 'Mardin', 'Bodrum', 'Rize', 'Eskişehir', 'Gaziantep', 'Bursa', 'Paris', 'Londra', 'Roma', 'Venedik', 'Barselona', 'Amsterdam', 'New York', 'Tokyo', 'Dubai', 'Kahire', 'Rio de Janeiro', 'Moskova', 'Mısır', 'Japonya', 'Brezilya', 'İtalya', 'Hollanda', 'İsviçre', 'Hindistan', 'Meksika', 'Avustralya', 'Kanada', 'Yunanistan', 'Norveç'] },
    { emoji: '🚗', name: 'Taşıtlar', words: ['Otobüs', 'Metro', 'Tramvay', 'Vapur', 'Feribot', 'Yat', 'Kano', 'Sal', 'Denizaltı', 'Uçak', 'Helikopter', 'Sıcak hava balonu', 'Zeplin', 'Roket', 'Teleferik', 'Bisiklet', 'Tandem bisiklet', 'Motosiklet', 'Scooter', 'Kaykay', 'Paten', 'Traktör', 'İtfaiye aracı', 'Ambulans', 'Çöp kamyonu', 'Tır', 'Limuzin', 'Kamyonet', 'Dolmuş', 'Taksi', 'At arabası', 'Kızak', 'Tren', 'Hızlı tren', 'Golf arabası', 'Karavan'] },
    { emoji: '🍎', name: 'Meyve & Sebze', words: ['Elma', 'Armut', 'Muz', 'Çilek', 'Kiraz', 'Vişne', 'Kayısı', 'Şeftali', 'Erik', 'İncir', 'Nar', 'Ayva', 'Mandalina', 'Portakal', 'Greyfurt', 'Ananas', 'Mango', 'Kivi', 'Avokado', 'Hindistan cevizi', 'Böğürtlen', 'Dut', 'Karpuz', 'Kavun', 'Patlıcan', 'Kabak', 'Bamya', 'Ispanak', 'Brokoli', 'Karnabahar', 'Pırasa', 'Havuç', 'Patates', 'Mısır', 'Bezelye', 'Enginar'] },
    { emoji: '🎬', name: 'Film & Dizi', words: ['Titanik', 'Harry Potter', 'Yüzüklerin Efendisi', 'Matrix', 'Avatar', 'Yıldız Savaşları', 'Jurassic Park', 'Joker', 'Hababam Sınıfı', 'Babam ve Oğlum', 'G.O.R.A.', 'Recep İvedik', 'Eşkıya', 'Kurtlar Vadisi', 'Ezel', 'Behzat Ç.', 'Leyla ile Mecnun', 'Avrupa Yakası', 'Muhteşem Yüzyıl', 'Prison Break', 'Breaking Bad', 'Game of Thrones', 'Friends', 'Squid Game', 'La Casa de Papel', 'Stranger Things', 'Sherlock', 'The Office', 'Shrek', 'Buz Devri', 'Aslan Kral', 'Karlar Ülkesi', 'Örümcek Adam', 'Batman', 'Hızlı ve Öfkeli', 'Rocky'] },
    { emoji: '🎉', name: 'Olaylar & Anlar', words: ['Doğum günü', 'Düğün', 'Nişan', 'Kına gecesi', 'Mezuniyet', 'Yılbaşı', 'Bayram ziyareti', 'Asker uğurlaması', 'Sünnet düğünü', 'İlk buluşma', 'İş görüşmesi', 'Diş randevusu', 'Taşınma günü', 'Sınav sabahı', 'Maç günü', 'Konser', 'Festival', 'Piknik', 'Mangal partisi', 'Kamp ateşi', 'Uçak rötarı', 'Trafik sıkışıklığı', 'Elektrik kesintisi', 'Kar tatili', 'Bebek doğumu', 'Emeklilik partisi', 'Sürpriz parti', 'Okulun ilk günü', 'Veli toplantısı', 'Ev partisi', 'Karaoke gecesi', 'Halı saha maçı'] },
    { emoji: '🏠', name: 'Ev & Yaşam', words: ['Mutfak', 'Banyo', 'Balkon', 'Bodrum', 'Çatı katı', 'Kiler', 'Garaj', 'Salon', 'Çocuk odası', 'Antre', 'Merdiven', 'Asansör', 'Kapı zili', 'Kombi', 'Klima', 'Şömine', 'Avize', 'Perde', 'Halı', 'Koltuk', 'Gardırop', 'Komodin', 'Kitaplık', 'Çalışma masası', 'Bulaşık makinesi', 'Ocak', 'Fırın', 'Tost makinesi', 'Çay ocağı', 'Saksı', 'Akvaryum', 'Kedi kumu', 'Çamaşır sepeti', 'Ütü masası', 'Elektrik süpürgesi', 'Duvar saati'] },
  );

  /* ---------- İmposter "Gizli Kelime" çiftleri ---------- */
  addTo(PAIRS, [
    ['Ayran', 'Kefir'], ['Lahmacun', 'Pide'], ['Döner', 'Kebap'], ['Mantı', 'Ravioli'], ['Sushi', 'Ramen'], ['Kola', 'Gazoz'], ['Şarap', 'Bira'],
    ['Limon', 'Portakal'], ['Kiraz', 'Vişne'], ['Şeftali', 'Kayısı'], ['Domates', 'Biber'], ['Patates', 'Soğan'], ['Ceviz', 'Fındık'], ['Tereyağı', 'Margarin'],
    ['Aslan', 'Leopar'], ['Kurt', 'Tilki'], ['Kartal', 'Şahin'], ['Yunus', 'Balina'], ['Tavşan', 'Sincap'], ['At', 'Eşek'], ['Karga', 'Güvercin'],
    ['Pilot', 'Kaptan'], ['Avukat', 'Hakim'], ['Öğretmen', 'Müdür'], ['Aşçı', 'Garson'], ['Dişçi', 'Veteriner'], ['Ressam', 'Heykeltıraş'], ['Şarkıcı', 'Rapçi'],
    ['Plaj', 'Havuz başı'], ['Otel', 'Pansiyon'], ['Kafe', 'Restoran'], ['Hastane', 'Eczane'], ['Market', 'Pazar'], ['Müze', 'Sergi'], ['Stadyum', 'Spor salonu'],
    ['Tren', 'Metro'], ['Vapur', 'Feribot'], ['Taksi', 'Dolmuş'], ['Kaykay', 'Paten'], ['Tenis', 'Badminton'], ['Voleybol', 'Hentbol'], ['Boks', 'Güreş'],
    ['Okey', 'Tavla'], ['Bowling', 'Bilardo'], ['Yoga', 'Pilates'], ['Kayak', 'Snowboard'], ['Dalış', 'Şnorkel'], ['Sörf', 'Rüzgar sörfü'], ['Golf', 'Mini golf'],
    ['Saat', 'Kum saati'], ['Gözlük', 'Güneş gözlüğü'], ['Şapka', 'Bere'], ['Eldiven', 'Atkı'], ['Kazak', 'Hırka'], ['Mont', 'Kaban'], ['Çanta', 'Sırt çantası'],
    ['Kalem', 'Tükenmez'], ['Defter', 'Ajanda'], ['Makas', 'Maket bıçağı'], ['Buzdolabı', 'Derin dondurucu'], ['Fırın', 'Mikrodalga'], ['Süpürge', 'Paspas'],
    ['WhatsApp', 'Telegram'], ['Spotify', 'Radyo'], ['Google', 'Vikipedi'], ['Facebook', 'Twitter'], ['PlayStation', 'Xbox'], ['iPhone', 'Android telefon'],
    ['Harry Potter', 'Yüzüklerin Efendisi'], ['Batman', 'Süpermen'], ['Noel Baba', 'Kardan adam'], ['Cadı', 'Büyücü'], ['Hayalet', 'Zombi'], ['Ejderha', 'Dinozor'],
    ['Düğün', 'Kına gecesi'], ['Doğum günü', 'Yılbaşı partisi'], ['Mezuniyet', 'Balo'], ['Konser', 'Festival'], ['Piknik', 'Mangal'], ['Kamp', 'Karavan tatili'],
  ]);

  /* ---------- Yasaklı Kelime ---------- */
  addTo(TABU, [
    'Ayakkabı|Ayak,Giymek,Bağcık,Topuk,Çorap', 'Gözlük|Göz,Cam,Görmek,Numara,Takmak', 'Buzdolabı|Soğuk,Mutfak,Yiyecek,Kapak,Buz', 'Çamaşır makinesi|Yıkamak,Kıyafet,Deterjan,Program,Kirli',
    'Merdiven|Basamak,Çıkmak,İnmek,Kat,Asansör', 'Pencere|Cam,Perde,Açmak,Duvar,Manzara', 'Yastık|Uyku,Yatak,Baş,Kılıf,Yumuşak', 'Battaniye|Örtmek,Sıcak,Kış,Yatak,Kalın',
    'Diş fırçası|Macun,Ağız,Sabah,Temizlik,Fırçalamak', 'Şampuan|Saç,Köpük,Banyo,Yıkamak,Kepek', 'Havlu|Kurulamak,Banyo,Islak,Plaj,Pamuk', 'Ütü|Kırışık,Sıcak,Kıyafet,Buhar,Masa',
    'Zürafa|Boyun,Uzun,Afrika,Benek,Hayvan', 'Penguen|Buz,Kuş,Siyah,Beyaz,Kutup', 'Fil|Hortum,Büyük,Gri,Afrika,Diş', 'Maymun|Muz,Ağaç,Kuyruk,Hayvanat bahçesi,Taklit',
    'Arı|Bal,Sokmak,Vızıldamak,Kovan,Çiçek', 'Kaplumbağa|Kabuk,Yavaş,Yaşlı,Deniz,Sürüngen', 'Tavuk|Yumurta,Horoz,Kümes,Gıdaklamak,Civciv', 'Yılan|Zehir,Sürünmek,Tıslamak,Uzun,Deri',
    'Timsah|Dişler,Nehir,Ağız,Yeşil,Gözyaşı', 'Kelebek|Kanat,Renkli,Tırtıl,Uçmak,Çiçek', 'Baykuş|Gece,Kuş,Bilge,Göz,Ötmek', 'Ahtapot|Kol,Sekiz,Deniz,Mürekkep,Vantuz',
    'Astronot|Uzay,Roket,Ay,Kask,NASA', 'Pilot|Uçak,Kokpit,Kaptan,Havalimanı,Uçmak', 'İtfaiyeci|Yangın,Hortum,Su,Kırmızı,Kurtarmak', 'Aşçı|Yemek,Mutfak,Şef,Tencere,Tarif',
    'Berber|Saç,Sakal,Kesmek,Makas,Tıraş', 'Garson|Restoran,Sipariş,Tepsi,Bahşiş,Masa', 'Avukat|Mahkeme,Dava,Hakim,Savunmak,Hukuk', 'Dedektif|Suç,İpucu,Büyüteç,Polis,Çözmek',
    'Sihirbaz|Şapka,Tavşan,Numara,Büyü,Kart', 'Postacı|Mektup,Kargo,Kapı,Zarf,Teslim', 'Hakem|Düdük,Maç,Kart,Kural,Futbol', 'Çiftçi|Tarla,Traktör,Hasat,Hayvan,Köy',
    'Kasap|Et,Bıçak,Kıyma,Dükkan,Kesmek', 'Fotoğrafçı|Kamera,Çekmek,Poz,Flaş,Resim', 'Youtuber|Video,Kanal,Abone,İzlenme,Beğeni', 'Hemşire|Hastane,İğne,Doktor,Hasta,Serum',
    'Lahmacun|Kıyma,İnce,Hamur,Limon,Maydanoz', 'Mantı|Yoğurt,Kayseri,Hamur,Kıyma,Küçük', 'Döner|Et,Dürüm,Tavuk,Ekmek,Şiş', 'Menemen|Yumurta,Domates,Biber,Soğan,Kahvaltı',
    'Börek|Yufka,Peynir,Fırın,Ispanak,Kıymalı', 'Hamburger|Köfte,Ekmek,Patates,Fast food,Peynir', 'Makarna|Spagetti,Sos,İtalya,Haşlamak,Penne', 'Patlamış mısır|Sinema,Mısır,Tuz,Tava,Patlamak',
    'Sucuk|Kayseri,Yumurta,Baharat,Et,Tost', 'Kokoreç|Bağırsak,Ekmek,Kuzu,Gece,Kekik', 'Çiğ köfte|Bulgur,Acı,Marul,Dürüm,Nar ekşisi', 'Köfte|Kıyma,Izgara,Ekmek,Et,Yuvarlak',
    'Ayran|Yoğurt,Su,Tuz,Köpük,İçecek', 'Limonata|Limon,Şeker,Yaz,Soğuk,Sarı', 'Kola|Gazlı,Siyah,Şişe,Kutu,Şeker', 'Su|İçmek,Bardak,Şişe,Musluk,Susamak',
    'Futbol topu|Yuvarlak,Tekme,Maç,Gol,Şişirmek', 'Basketbol|Pota,Top,Smaç,NBA,Uzun', 'Voleybol|File,Smaç,Top,Pas,Plaj', 'Yüzmek|Havuz,Deniz,Su,Kulaç,Mayo',
    'Koşu|Maraton,Hız,Ayakkabı,Nefes,Parkur', 'Bowling|Lobut,Top,Strike,Pist,Devirmek', 'Bilardo|Istaka,Top,Masa,Delik,Beyaz', 'Kayak|Kar,Dağ,Pist,Baton,Kış',
    'Dalış|Su altı,Tüp,Mercan,Maske,Balık', 'Kamp ateşi|Odun,Çadır,Marshmallow,Gece,Yakmak', 'Olimpiyat|Madalya,Altın,Spor,Dört yıl,Halka', 'Dünya Kupası|Futbol,Maç,Ülke,Şampiyon,Final',
    'Paris|Fransa,Eyfel,Kule,Aşk,Başkent', 'Kapadokya|Balon,Peri bacası,Nevşehir,Mağara,Göreme', 'Mısır piramitleri|Firavun,Kum,Kahire,Mumya,Çöl', 'Venedik|Gondol,Kanal,İtalya,Su,Karnaval',
    'Antalya|Deniz,Tatil,Otel,Plaj,Turist', 'Kız Kulesi|İstanbul,Deniz,Üsküdar,Ada,Efsane', 'Galata Kulesi|İstanbul,Karaköy,Yüksek,Hezarfen,Manzara', 'Karadeniz|Hamsi,Yayla,Rize,Çay,Horon',
    'Noel Baba|Hediye,Kırmızı,Sakal,Kızak,Geyik', 'Kardan adam|Kar,Havuç,Burun,Kış,Atkı', 'Hayalet|Korku,Beyaz,Ölü,Görünmez,Ev', 'Zombi|Ölü,Yürüyen,Beyin,Virüs,Korku',
    'Robot|Makine,Metal,Yapay zeka,Teknoloji,Programlamak', 'Uzaylı|Uzay,UFO,Yeşil,Gezegen,İstila', 'Ejderha|Ateş,Kanat,Masal,Pullu,Uçmak', 'Deniz kızı|Kuyruk,Balık,Deniz,Masal,Ariel',
    'Süpermen|Pelerin,Uçmak,Kahraman,Kripton,Gözlük', 'Örümcek Adam|Ağ,Kahraman,Kırmızı,Peter,Duvar', 'Keloğlan|Masal,Kel,Türk,Saf,Padişah', 'Nasreddin Hoca|Eşek,Fıkra,Akşehir,Ters,Sarık',
    'Tatil köyü|Her şey dahil,Havuz,Animatör,Otel,Büfe', 'Plaj havlusu|Kum,Deniz,Güneş,Sermek,Renkli', 'Güneş kremi|Yanmak,Faktör,Plaj,Sürmek,Cilt', 'Valiz|Bavul,Seyahat,Tekerlek,Havalimanı,Eşya',
    'Pasaport|Yurt dışı,Vize,Kimlik,Damga,Sınır', 'Otel|Oda,Resepsiyon,Tatil,Kahvaltı,Anahtar', 'Kamp çadırı|Uyku tulumu,Doğa,Kazık,Kurmak,Orman', 'Harita|Yol,Ülke,Kağıt,Konum,Kaybolmak',
    'Matematik|Sayı,Ders,Problem,Hesap,Toplama', 'Tarih dersi|Savaş,Geçmiş,Osmanlı,Sınav,Öğretmen', 'Karne|Not,Okul,Tatil,Takdir,Teşekkür', 'Teneffüs|Zil,Ders,Ara,Bahçe,Okul',
    'Sınav|Soru,Not,Kopya,Ders,Çalışmak', 'Ödev|Ev,Öğretmen,Yapmak,Teslim,Ders', 'Mezuniyet|Kep,Diploma,Okul,Tören,Bitirmek', 'Kantin|Tost,Okul,Teneffüs,Para,Ayran',
    'Emoji|Gülen yüz,Mesaj,Kalp,Telefon,Sarı', 'Şarj aleti|Kablo,Pil,Telefon,Priz,Doldurmak', 'Wi-Fi|İnternet,Şifre,Kablosuz,Bağlanmak,Modem', 'Bilgisayar oyunu|Oyun,Konsol,Ekran,Seviye,Kazanmak',
    'Podcast|Dinlemek,Bölüm,Konuşma,Kulaklık,Program', 'Akıllı saat|Bilek,Adım,Bildirim,Telefon,Kalp atışı', 'Kulaklık|Müzik,Kulak,Bluetooth,Dinlemek,Kablo', 'Drone|Uçmak,Kamera,Kumanda,Pervane,Havadan',
    'Şarkı yarışması|Jüri,Ses,Sahne,Televizyon,Kazanmak', 'Konser|Sahne,Şarkıcı,Bilet,Kalabalık,Müzik', 'Karaoke|Şarkı,Mikrofon,Söz,Ekran,Söylemek', 'Davul|Vurmak,Ritim,Baget,Ramazan,Zurna',
    'Keman|Yay,Tel,Çalmak,Müzik,Çene', 'Saz|Bağlama,Tel,Türkü,Halk,Mızrap', 'Disko|Dans,Işık,Müzik,Gece,Pist', 'Orkestra|Şef,Müzisyen,Senfoni,Enstrüman,Konser',
    'Bebek|Ağlamak,Emzik,Bez,Küçük,Anne', 'Dede|Torun,Yaşlı,Baba,Aile,Bayram', 'Kayınvalide|Gelin,Damat,Eş,Anne,Aile', 'Komşu|Kapı,Bina,Yan,Çay,Apartman',
    'Kardeş|Abi,Abla,Aile,Anne,Baba', 'Arkadaşlık|Dost,Güven,Sevgi,Beraber,Kanka', 'Sevgililer Günü|Aşk,Şubat,Hediye,Çiçek,Kalp', 'Anneler Günü|Anne,Mayıs,Hediye,Çiçek,Kutlamak',
    'Kıskançlık|Sevgili,Duygu,Yeşil,Başkası,Kızmak', 'Utanmak|Yanak,Kızarmak,Mahcup,Duygu,Rezil', 'Gülmek|Kahkaha,Komik,Mutlu,Espri,Ağız', 'Ağlamak|Gözyaşı,Üzgün,Göz,Mendil,Hüngür',
    'Hıçkırık|Su,Korkutmak,Nefes,Durmak,Ses', 'Esnemek|Uyku,Ağız,Yorgun,Sıkılmak,Bulaşıcı', 'Horlamak|Uyku,Ses,Burun,Gece,Gürültü', 'Uyurgezer|Uyku,Yürümek,Gece,Rüya,Gözü kapalı',
    'Deprem|Sallanmak,Yer,Fay,Bina,Büyüklük', 'Gökkuşağı|Renk,Yağmur,Güneş,Yedi,Kemer', 'Volkan|Lav,Dağ,Patlamak,Ateş,Kül', 'Kasırga|Rüzgar,Fırtına,Dönmek,Hava,Felaket',
    'Ay tutulması|Gölge,Dünya,Gece,Kırmızı,Gökyüzü', 'Şelale|Su,Yükseklik,Akmak,Doğa,Düşmek', 'Çöl|Kum,Sıcak,Deve,Vaha,Susuz', 'Orman|Ağaç,Yeşil,Hayvan,Yürüyüş,Kamp',
    'Piyango|Bilet,Yılbaşı,İkramiye,Şans,Zengin', 'Kumbara|Para,Biriktirmek,Bozuk,Domuz,Kırmak', 'Kredi kartı|Banka,Ödemek,Borç,Şifre,Limit', 'ATM|Para,Kart,Banka,Şifre,Çekmek',
    'Alışveriş merkezi|AVM,Mağaza,Sinema,Gezmek,Kat', 'İndirim|Ucuz,Fiyat,Kampanya,Yüzde,Mağaza', 'Kargo|Paket,Teslim,Kurye,Sipariş,Takip', 'Fatura|Elektrik,Ödemek,Ay,Su,Doğalgaz',
    'Asker|Ordu,Silah,Üniforma,Vatan,Kışla', 'Kale|Taş,Duvar,Savaş,Kule,Eski', 'Şövalye|Zırh,At,Kılıç,Kral,Orta Çağ', 'Korsan|Gemi,Hazine,Tek göz,Deniz,Papağan',
    'Hazine|Altın,Sandık,Harita,Gömmek,Korsan', 'Mumya|Mısır,Sargı,Piramit,Firavun,Ölü', 'Dinozor|Soyu tükenmiş,Fosil,T-Rex,Büyük,Jurassic', 'Kutup ayısı|Beyaz,Buz,Kuzey,Soğuk,Penguen',
    'Kahve falı|Fincan,Telve,Bakmak,Gelecek,Kahve', 'Nazar boncuğu|Mavi,Göz,Kem göz,Takmak,Uğur', 'Çay bahçesi|Semaver,Bardak,Oturmak,Ağaç,Simit', 'Hamsi|Balık,Karadeniz,Tava,Küçük,Kış',
    'Kına gecesi|Düğün,Gelin,Kırmızı,El,Ağlamak', 'Sünnet|Çocuk,Düğün,Prens,Kıyafet,Hediye', 'Asker uğurlaması|Asker,Konvoy,Davul,Otogar,Vatan', 'Bayram harçlığı|Para,Çocuk,El öpmek,Şeker,Bayram',
    'Halı saha|Futbol,Maç,Arkadaş,Akşam,Kiralamak', 'Taksi|Sarı,Şoför,Taksimetre,Yolcu,Araba', 'Metrobüs|İstanbul,Kalabalık,Otobüs,Yol,Durak', 'Vapur|Martı,Simit,Deniz,Boğaz,İskele',
  ]);

  /* ---------- Sessiz Sinema ---------- */
  const sin = name => SINEMA.find(c => c.name === name).words;
  addTo(sin('Filmler'), ['Kurtlar Vadisi', 'Recep İvedik', 'Düğün Dernek', 'Ayla', 'Kelebeğin Rüyası', 'Organize İşler', 'Arog', 'Yahşi Batı', 'Hokkabaz', 'Selvi Boylum Al Yazmalım',
    'Kibar Feyzo', 'Tosun Paşa', 'Süt Kardeşler', 'Ben Evde Yokken', 'Terminatör', 'Hulk', 'Mumya', 'King Kong', 'Jaws', 'Hachiko', 'Forrest Gump', 'Başlangıç', 'Yıldızlararası', 'Gladyatör', 'Truva', 'Yüzbaşı Jack Sparrow', 'Mavi Ay', 'Minyonlar', 'Kung Fu Panda', 'Madagaskar']);
  addTo(sin('Meslekler'), ['Hemşire', 'Polis', 'Hakem', 'Kuaför', 'Terzi', 'Marangoz', 'Boyacı', 'Çiftçi', 'Çoban', 'Manken', 'Dansçı', 'Palyaço', 'Tesisatçı', 'Cankurtaran', 'Kaptan', 'Hostes', 'Bilim insanı', 'Kurye', 'Vale', 'Fırıncı']);
  addTo(sin('Eylemler'), ['Araba sürmek', 'Bisiklete binmek', 'İp atlamak', 'Saklambaç oynamak', 'Çamaşır asmak', 'Yatak toplamak', 'Saç kurutmak', 'Kravat bağlamak', 'Ayakkabı bağlamak', 'Kapı çalmak',
    'Merdiven çıkmak', 'Dans etmek', 'Gitar çalmak', 'Davul çalmak', 'Sörf yapmak', 'Boks yapmak', 'Futbol oynamak', 'Bowling oynamak', 'Pizza yapmak', 'Çay demlemek', 'Mektup yazmak', 'Dondurma yalamak', 'Uçurtma uçurmak', 'Fotoğraf çekmek', 'Yüzük takmak']);
  addTo(sin('Hayvanlar'), ['Aslan', 'Kaplan', 'Tavşan', 'Sincap', 'Köpek', 'Kedi', 'At', 'İnek', 'Koyun', 'Horoz', 'Ördek', 'Flamingo', 'Kelebek', 'Arı', 'Sivrisinek', 'Köpek balığı', 'Balina', 'Fok', 'Goril', 'Kurt', 'Yarasa', 'Kertenkele', 'Salyangoz', 'Tembel hayvan']);
  addTo(sin('Deyim & Atasözü'), ['Ateş olmayan yerden duman çıkmaz', 'Sütten ağzı yanan yoğurdu üfleyerek yer', 'Bir taşla iki kuş vurmak', 'Ayıkla pirincin taşını', 'Gözü dönmek', 'Ağzı açık kalmak', 'Elini sıcak sudan soğuk suya sokmamak',
    'Dereyi görmeden paçaları sıvamak', 'Su testisi su yolunda kırılır', 'Kaş yapayım derken göz çıkarmak', 'Bal tutan parmağını yalar', 'Kedi uzanamadığı ciğere mundar der', 'Dilinin altında bakla var', 'Yüzü kızarmak', 'Burnu havada', 'Pabucu dama atılmak',
    'Ağzından baklayı çıkarmak', 'Kılı kırk yarmak', 'Taşı gediğine koymak', 'Abayı yakmak']);

  /* ---------- Şifre Ağı ---------- */
  addTo(GRID_WORDS, ['Çan', 'Kum', 'Yel', 'Dal', 'Kök', 'Yaprak', 'Çiçek', 'Tohum', 'Mantar', 'Kaktüs', 'Palmiye', 'Çam', 'Meşe', 'Kavak', 'Lale', 'Papatya',
    'Kanat', 'Tüy', 'Pençe', 'Boynuz', 'Kuyruk', 'Yuva', 'Kafes', 'Ağıl', 'Ahır', 'Kümes', 'Tarla', 'Bostan', 'Değirmen', 'Traktör', 'Saman', 'Orak',
    'Fener', 'Liman', 'Çapa', 'Yelken', 'Dalga', 'Mercan', 'Ahtapot', 'Denizanası', 'Yunus', 'Fok', 'Martı', 'Pelikan', 'Flamingo', 'Baykuş', 'Karga', 'Leylek',
    'Zürafa', 'Zebra', 'Fil', 'Gergedan', 'Kanguru', 'Koala', 'Panda', 'Maymun', 'Timsah', 'Kurbağa', 'Salyangoz', 'Kelebek', 'Sinek', 'Solucan',
    'Çorba', 'Pilav', 'Kebap', 'Döner', 'Simit', 'Pide', 'Börek', 'Baklava', 'Lokum', 'Helva', 'Dondurma', 'Çikolata', 'Kurabiye', 'Yoğurt', 'Ayran', 'Limonata',
    'Fincan', 'Tabak', 'Kaşık', 'Çatal', 'Bıçak', 'Tencere', 'Tava', 'Fırın', 'Buzdolabı', 'Sürahi', 'Demlik', 'Semaver',
    'Kumsal', 'Kaya', 'Uçurum', 'Vadi', 'Şelale', 'Buzul', 'Kutup', 'Ekvator', 'Tropik', 'Okyanus', 'Körfez', 'Boğaz',
    'Pazartesi', 'Cuma', 'Hafta', 'Yıl', 'Asır', 'Dakika', 'Takvim', 'Alarm', 'Kronometre',
    'Akrep', 'Terazi', 'Boğa', 'İkizler', 'Yengeç', 'Başak', 'Kova', 'Balık',
    'Hakem', 'Kaleci', 'Penaltı', 'Ofsayt', 'Smaç', 'Raket', 'File', 'Pist', 'Ring', 'Eldiven', 'Kask', 'Kayak', 'Paten', 'Sörf',
    'Dedektif', 'Ajan', 'Şerif', 'Kovboy', 'Gladyatör', 'Şövalye', 'Samuray', 'Viking', 'Firavun', 'Mumya', 'Zombi', 'Kurt adam', 'Joker', 'Palyaço', 'Mim',
    'Kova', 'Kürek', 'Tırmık', 'Hortum', 'Musluk', 'Lavabo', 'Küvet', 'Duş', 'Havlu', 'Fön', 'Tarak', 'Fırça', 'Ruj', 'Oje',
    'Rüzgar', 'Kasırga', 'Deprem', 'Sel', 'Çığ', 'Sis', 'Gökkuşağı', 'Kuyruklu yıldız', 'Meteor', 'Kara delik', 'Galaksi', 'Astronot',
    'Kod', 'Robot süpürge', 'Uygulama', 'Oyun konsolu', 'Kumanda', 'Hoparlör', 'Kulaklık', 'Projeksiyon', 'Yazıcı', 'Fotokopi', 'Uydu anteni',
  ]);

  /* ---------- Spektrum ---------- */
  addTo(SPEKTRUM, ['Kötü ilk iş günü|Harika ilk iş günü', 'Sabah yapılır|Gece yapılır', 'Bedava olmalı|Çok para verilmeli', 'Sevimsiz hayvan|Sevimli hayvan', 'Kötü kahvaltı|Mükemmel kahvaltı',
    'Unutulur|Asla unutulmaz', 'Kolay yapılır|Uzmanlık ister', 'Yalnız yapılır|Kalabalık yapılır', 'Yumuşak|Sert', 'Tatsız|Lezzetli', 'Kısa film|Destansı film', 'Rahatsız|Rahat',
    'Sevimsiz kötü karakter|Sevilen kötü karakter', 'Ucuz tatil|Lüks tatil', 'Kötü bahane|İnandırıcı bahane', 'Kötü şehir|Yaşanacak şehir', 'Sıkıcı ders|Eğlenceli ders',
    'Gereksiz eşya|Hayat kurtaran eşya', 'Kötü sürpriz|Harika sürpriz', 'Hiç romantik değil|Çok romantik hediye', 'Kolay sır|Ölümüne saklanacak sır', 'Sakin hayvan|Vahşi hayvan',
    'Sıradan isim|Havalı isim', 'Kötü takım adı|Efsane takım adı', 'Kötü dövme fikri|Harika dövme fikri', 'Normal yemek kombinasyonu|Garip yemek kombinasyonu', 'Güvenilmez|Çok güvenilir',
    'Kötü ev arkadaşı huyu|İyi ev arkadaşı huyu', 'İnsanı uyutur|İnsanı uyandırır', 'Sabır ister|Anında olur', 'Kötü uçak koltuğu|Harika uçak koltuğu', 'Kötü komşu|Harika komşu',
    'Tatlı|Tuzlu', 'Kötü süper kahraman|Efsane süper kahraman', 'Kötü bebek ismi|Güzel bebek ismi', 'Kötü çocukluk oyunu|En iyi çocukluk oyunu',
    'Kötü düğün şarkısı|Düğünün bombası', 'Az enerji ister|Çok enerji ister', 'Kötü parti|Efsane parti', 'Az pişmiş|Çok pişmiş', 'Tuhaf koku|Güzel koku', 'Kolay giyilir|Giymesi zor',
    'Kötü doğum günü|Unutulmaz doğum günü', 'Kötü tatlı|Efsane tatlı', 'Kolay unutulan isim|Akılda kalan isim', 'Yetenek ister|Şans ister', 'Kötü sınav bahanesi|Kusursuz sınav bahanesi',
    'Kötü ilk mesaj|Harika ilk mesaj', 'Kolay çizilir|Çizmesi zor', 'Sıkıcı spor|Heyecanlı spor', 'Kötü yaz aktivitesi|Harika yaz aktivitesi', 'Kötü kış aktivitesi|Harika kış aktivitesi',
    'Ucuz hediye|Pahalı hediye', 'Utanç verici|Gurur verici', 'Ev işi değil|Tam ev işi', 'Normal ev hayvanı|Egzotik ev hayvanı', 'Kötü film repliği|Efsane film repliği', 'Kötü karaoke şarkısı|Karaoke klasiği']);

  /* ---------- Soru kartları ---------- */
  const deck = id => SORULAR.find(d => d.id === id).items;
  addTo(deck('olasi'), ['Kim bir gün TV\'de haberlere çıkar?', 'Kim ilk buluşmada en garip şeyi yapar?', 'Kim bir mağazada kaybolup anons ettirilir?', 'Kim en uzun süre telefonsuz yaşayabilir?', 'Kim yanlışlıkla bir sırrı grup sohbetine yazar?',
    'Kim bir gün bir kitap yazar?', 'Kim bir köpek için evini değiştirir?', 'Kim en çok kahve içer?', 'Kim bir oyunda hile yapmaya çalışır?', 'Kim gece yarısı bir anda tatile gitmeye karar verir?', 'Kim tatlıyı yemekten önce yer?',
    'Kim en iyi başkan olur?', 'Kim bir yarışmada son saniyede kazanır?', 'Kim bir kavgayı tek cümleyle bitirir?', 'Kim en çok selfie çeker?', 'Kim yabancı bir dilde rüya görür?', 'Kim en iyi dans eder?',
    'Kim bir filme figüran olarak çıkar?', 'Kim yemek tarifini hiç uygulamadan uydurur?', 'Kim kaybettiği bir eşyayı en uzun süre arar?', 'Kim en iyi hediye seçer?', 'Kim bir uçak yolculuğunda tüm yolcularla arkadaş olur?',
    'Kim hayalet görmüş olduğuna yemin eder?', 'Kim bir köyde yaşamayı seçer?', 'Kim en çok erteleme yapar?', 'Kim en çabuk sinirlenir?', 'Kim en çabuk barışır?', 'Kim yeni bir dili 6 ayda öğrenir?',
    'Kim bir gecede milyoner olsa ilk gün her şeyi anlatır?', 'Kim ıssız adaya en gereksiz eşyayı götürür?', 'Kim bir hayvan barınağı açar?', 'Kim her doğum gününde aynı pastayı ister?', 'Kim bir maçta en çok bağırır?', 'Kim en iyi sır tutar?', 'Kim bir gün dünyayı dolaşır?']);
  addTo(deck('akil'), ['Bir Türk filmi', 'Bir dondurma çeşidi', 'Bir soğuk içecek', 'Bir tatil yeri (Türkiye)', 'Bir çizgi film kötü karakteri', 'Bir hayvan sesi', 'Bir kış sporu', 'Pazardan alınan bir şey',
    'Bir ünlü futbolcu', 'Bir telefon markası', 'Bir yaz meyvesi', 'Bir çocukluk oyunu', 'Bir diş hekimi aleti', 'Bir düğün yemeği', 'Bir sınav dersi', 'Bir bayram tatlısı', 'Bir gece kuşu aktivitesi',
    'Bir yağmurlu gün aktivitesi', 'Bir ilk buluşma mekanı', 'Bir bahar çiçeği', 'Bir korku filmi mekanı', 'Bir tatil anısı eşyası', 'Bir karaoke şarkısı', 'Bir süper kahraman', 'Bir dünya harikası',
    'Bir mutfak baharatı', 'Bir yol yemeği', 'Bir kamp yemeği', 'Bir masa oyunu', 'Bir okul eşyası', 'Bir ev hayvanı adı', 'Bir yeşil sebze', 'Bir uzay aracı', 'Bir arabada bulunan şey', 'Bir hastalık belirtisi']);
  addTo(deck('hic'), ['Hiç bir yarışma programına başvurmadım.', 'Hiç yemek tarifini yanlış okuyup felaket çıkarmadım.', 'Hiç bir sınavın tarihini karıştırmadım.', 'Hiç anahtarımı içeride unutmadım.', 'Hiç bir dizinin finalinde ağlamadım.',
    'Hiç bir otobüste yanlış durakta inmedim.', 'Hiç bir hayvana isim koymadım.', 'Hiç bir düğünde pist ortasında dans etmedim.', 'Hiç bir mesajı yanlışlıkla sesli okumadım.', 'Hiç bir arkadaşımın sırrını açık etmedim.',
    'Hiç kendi doğum günümü unutmadım.', 'Hiç bir uçak kaçırmadım.', 'Hiç bir canlı yayına çıkmadım.', 'Hiç gece yarısı buzdolabına baskın yapmadım.', 'Hiç bir hediyeyi beğenmiş gibi yapmadım.',
    'Hiç kendi kendime yüksek sesle konuşurken yakalanmadım.', 'Hiç bir yerde yanlış isimle seslenmedim.', 'Hiç yalnız başına yurt dışına gitmedim.', 'Hiç bir maç için sabahlamadım.', 'Hiç bir dövme ya da piercing yaptırmadım.',
    'Hiç sabaha kadar ders çalışmadım.', 'Hiç bir şeyi Google\'da arayıp kendimi hasta sanmadım.', 'Hiç bir hayvanı gizlice eve sokmadım.', 'Hiç bir konserde sesimi kaybetmedim.', 'Hiç bir yarışmada birinci olmadım.',
    'Hiç trafik cezası yemedim.', 'Hiç bir fotoğrafta gözlerim kapalı çıkmadım.', 'Hiç bir arkadaşımın sevgilisinden hoşlanmadım.', 'Hiç alarmım çalmadığı için geç kalmadım.', 'Hiç bir yemeği yere düşürüp yine de yemedim.']);
})();
