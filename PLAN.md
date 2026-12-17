# Oyun Gecesi — Plan ve Oyun Tasarımları

Arkadaş grubu (5–15 kişi) için, ticari olmayan, **0 TL** maliyetli parti oyunları sitesi.

## 1. Mimari: neden sunucu / veritabanı yok?

Herkes aynı odada oturuyor. Bu yüzden telefonların birbiriyle "konuşmasına" gerek yok;
yalnızca **herkesin aynı rastgele dağıtımı görmesi** gerekiyor.

**Çözüm — tohumlu (seed) dağıtım:**

1. Oyunu kuran kişi ayarları seçer → site bir **oda kodu** üretir, ör. `V82B-K3QZ`.
   - `V` = oyun (V: Vampir Köylü, I: İmposter)
   - `82B` = ayarlar (8 oyuncu, 2 vampir, özel rol bit maskesi `B`=11 → Doktor+Gözcü+Cadı)
   - `K3QZ` = rastgele tohum
2. Herkes kodu girer (veya WhatsApp'tan gelen linke tıklar) ve **kendi numarasını** seçer.
3. Her telefon `tohum + tur numarası` ile aynı karıştırmayı (Fisher–Yates + mulberry32 PRNG) yapar
   → herkes kendi rolünü görür, kimse başkasınınkini görmez.
4. "Sonraki tur" → tur numarası +1 → yeni dağıtım. Sunucu yok, internet sadece sayfayı açarken lazım.

Ek olarak her oyunda **tek telefon modu** var (telefon elden ele dolaşır).

| İhtiyaç | Bedava çözüm |
|---|---|
| Hosting | GitHub Pages, Cloudflare Pages veya Netlify (statik site) |
| Domain | `xxx.github.io`, `xxx.pages.dev`, `xxx.netlify.app` (ücretsiz alt alan adı) |
| Veritabanı | Gerek yok (oda kodu her şeyi taşır, skorlar telefonda `localStorage`'da) |
| Canlı odalar | Supabase ücretsiz plan (`rooms`, `players` tabloları + Realtime). Kurulum: `supabase/kurulum.sql`, bağlantı: `js/config.js` |

Teknoloji: düz HTML + CSS + JavaScript. Derleme yok, kütüphane yok → herkes düzenleyebilir.

## 2. Oyun listesi (v2 — 11 oyun + 1 araç)

Seçim yöntemi: dünyada büyük gruplarda en çok önerilen parti oyunu **türlerine** baktık
(gizli rol/sosyal çıkarım, takımlı anlatma, kelime ızgarası, skala tahmini, "sürüyle aynı düşün",
kooperatif ipucu, Fishbowl). Hepsi kendi isimlerimiz, kurallarımız ve kelime listelerimizle yazıldı.

| Oyun | Tür (dünyadaki karşılığı) | Kişi | Telefon kullanımı |
|---|---|---|---|
| 🧛 Vampir Köylü | Mafia / Werewolf (halk oyunu) | 6–20 | Herkes kendi kartı + anlatıcı paneli |
| 🕵️ İmposter (3 mod) | Imposter / Undercover türü | 3–20 | Herkes kendi kartı |
| 🗡️ Gizli Görev | Görev ekibi + gizli oylama türü | 5–10 | Herkes kendi kartı + masa ekranı |
| 🐀 Sızıntı | Evet/hayır + gizli bilen türü | 4–12 | Herkes kendi kartı, sayaç yöneticide |
| 🚫 Yasaklı Kelime | Yasaklı kelimeyle anlatma | 4+ | Tek telefon |
| 🎬 Sessiz Sinema | Pandomim (halk oyunu) | 4+ | Tek telefon |
| 🫙 Kavanoz | Fishbowl / Salad Bowl (halk oyunu) | 4+ | Tek telefon |
| 🎚️ Spektrum | Skala tahmin türü | 4+ | Tek telefon |
| 🧩 Şifre Ağı | Kelime ızgarası + lider türü | 4+ | Masa ekranı + 2 lider telefonu |
| 💡 Eşsiz İpucu | Kooperatif "aynı ipucu silinir" türü | 3–12 | Tek telefon + kağıt |
| ❓ Soru Kartları | Kim daha olası? · Ortak akıl (sürü) · Hiç yapmadım | 3+ | Tek telefon (+ kağıt) |
| 🎯 Takım Kur | Araç | — | — |

### 💡 Sonraki adaylar
1. **Bomba** — telefon elden ele, gizli süre dolunca elinde kalan kaybeder (kelime zinciri).
2. **Çizim tahmin (kağıt-kalem)** — site kelime + sayaç verir; "sahte ressam" modu (biri kelimeyi bilmez).
3. **2 Doğru 1 Yalan** — kişisel soru üretici.
4. **Tek Gece Vampir** — Vampir Köylü'nün 10 dakikalık, ölen olmayan tek gecelik sürümü.

## 3. Oyun tasarımları ve algoritmalar

### 🧛 Vampir Köylü
- **Ayarlar:** oyuncu sayısı (anlatıcı hariç), vampir sayısı, özel roller.
- **Önerilen vampir sayısı:** ≤6 → 1, ≤11 → 2, fazlası → 3.
- **Roller:** Vampir, Köylü, Doktor (her gece birini korur), Gözcü (her gece birinin tarafını öğrenir),
  Avcı (ölürken birini götürür), Cadı (1 iyileştirme + 1 zehir), Deli (asılırsa tek başına kazanır).
- **Dağıtım:** `liste = [vampir×V, seçilen özeller, köylü×kalan]` → `karıştır(liste, PRNG(tohum|V|tur))` → oyuncu *i* = `liste[i]`.
- Vampirler kartlarında birbirlerinin numarasını görür.
- **Anlatıcı paneli:** tüm roller, ölü işaretleme, otomatik kazanan kontrolü
  (vampir = 0 → köylüler; vampir ≥ diğerleri → vampirler), seçilen rollere göre gece senaryosu, gündüz sayacı.

### 🕵️ İmposter
- **Modlar:**
  - *Klasik:* imposter olduğunu bilir, kategoriyi görür.
  - *Zor:* imposter olduğunu bilir, kategoriyi de bilmez.
  - *Gizli Kelime:* imposter benzer ama farklı kelime alır (Çay ↔ Kahve) ve imposter olduğunu **bilmez**.
- **Akış:** herkes kartına bakar → başlayan oyuncudan itibaren herkes tek kelime ipucu verir → 2–3 tur → oylama → "sonucu göster".
- **Algoritma:** `imposterlar = karıştır([0..n-1])[0..k-1]`, başlayan = PRNG ile seçilir.
  Kelime destesi odanın tohumuyla bir kez karıştırılır ve `deste[tur-1]` alınır → aynı odada kelime tekrar etmez.

### 🚫 Yasaklı Kelime
- 2–4 takım, tur süresi (45/60/90/120 sn), kazanma puanı, pas hakkı.
- Doğru +1, Yasak −1, Pas 0 (sınırlı). Tur sonunda liste düzeltilebilir.
- Kazanma: tüm takımlar eşit tur oynadıktan sonra hedefe ulaşan varsa en yüksek puan kazanır.
- Son 5 saniyede bip, süre bitince alarm + titreşim, ekran kapanmaz (Wake Lock).

### 🎬 Sessiz Sinema
- Yasaklı Kelime ile aynı motor; yasak listesi yerine kategori gösterilir (Film, Meslek, Eylem, Hayvan, Deyim).

### 🗡️ Gizli Görev
- Hain sayısı: 5→2, 6→2, 7→3, 8→3, 9→3, 10→4. Ekip boyutları (görev 1–5):
  5: 2-3-2-3-3 · 6: 2-3-4-3-4 · 7: 2-3-3-4-4 · 8–10: 3-4-4-5-5. 7+ kişide 4. görev 2 sabotaj ister.
- Lider ekip seçer → herkes başparmakla açık oy (eşitlik = red) → üst üste 5 red = hainler kazanır.
- Onaylanan ekip masa telefonunda tek tek gizli oy verir; sadıklarda "Sabotaj" düğmesi kapalıdır (yanlışlıkla basılamaz). Sonuç kartları karıştırılarak gösterilir.
- 3 başarı → sadıklar; 3 başarısızlık → hainler. Muhbir açıksa: sadıklar kazanınca hainler birlikte muhbiri tahmin eder, bilirlerse kazanırlar.
- Roller ve ilk lider `tohum|G|tur` ile hesaplanır; masa ekranı da aynı rolleri bildiği için oylamayı doğrulayabilir.

### 🐀 Sızıntı
- `karıştır(oyuncular)` → ilk kişi Yönetici (herkes bilir), ikinci kişi Sızıntı (gizli). Kelime destesi odanın tohumuyla karıştırılır, tur başına bir kelime (tekrar yok).
- 5 dk evet/hayır soruları → kelime bulunmazsa herkes kaybeder (sızıntı da) → sızıntı gruba yardım etmek zorunda kalır, bu yüzden açık verir.

### 🧩 Şifre Ağı
- 25 kelime = tohumla karıştırılmış listeden tur başına ardışık 25'lik dilim (aynı odada kelime tekrar etmez).
- Renkler: başlayan takım 9, diğeri 8, 7 tarafsız, 1 bomba — `tohum|K|tur` ile karıştırılır. Masa ve lider anahtarı aynı tabloyu bağımsız hesaplar.
- Kart açma iki adımlı (seç → aç) ki yanlış dokunma oyunu bozmasın. Bomba → açan takım kaybeder; bir takımın son kartı açılırsa (rakip açsa bile) o takım kazanır.

### 🎚️ Spektrum
- Hedef 4–96 arası rastgele. Puan: |fark| ≤3 → 4, ≤9 → 3, ≤15 → 2. Karşı takım sol/sağ tahmini doğruysa +1 (tam isabette yok).
- Kazanan kontrolü iki takım eşit sayıda oynadıktan sonra yapılır (adalet).

### 🫙 Kavanoz
- Aynı 30–50 kelime 3 tur: serbest anlatım → tek kelime → pandomim. Kavanoz boşalınca tur değişir, aynı takım kalan süresiyle (≥5 sn ise) devam eder.
- Pas = kelime kavanozun dibine; ↶ geri al son işlemi geri alır. Kelimeler hazır listeden ya da oyunculardan (gizli ekleme).

### 💡 Eşsiz İpucu
- 13 kart. Doğru +1 · pas → kart gider · yanlış → kart + sonraki kart gider (son kartta yanlış −1).

## 4. Testler
`node test/mantik.test.js` — oda kodu, tüm oyuncu sayıları için rol/kelime dağılımları, renk dağılımları, puan bantları ve içerik formatı (5000+ kontrol). Kelime listesini değiştirdikten sonra çalıştırın.

## 5. Yayına alma (0 TL)

**En hızlısı — Netlify Drop (hesap açıp sürükle-bırak):** app.netlify.com/drop adresine klasörü sürükleyin → `xxx.netlify.app` linki hazır.

**Beraber geliştirmek için — GitHub Pages:**
1. GitHub'da yeni bir repo açın (ör. `oyun-gecesi`), bu dosyaları yükleyin.
2. Settings → Pages → "Deploy from a branch" → `main` / root.
3. Birkaç dakika sonra: `https://KULLANICIADI.github.io/oyun-gecesi/`
4. Arkadaşlar repoya "collaborator" olarak eklenip kelime listesi (`js/data.js`) vb. düzenleyebilir.

Alternatif: Cloudflare Pages (GitHub reposuna bağlanır, `xxx.pages.dev`).

## 6. Dosya yapısı
```
index.html      → sayfa iskeleti
css/style.css   → tasarım
js/data.js      → TÜM içerik: roller, kelimeler, kartlar (buradan kelime ekleyin)
js/app.js       → çekirdek: yardımcılar, oda kodu, oda/kart sayfaları + ilk 4 oyun
js/games/*.js   → her yeni oyun kendi dosyasında
js/main.js      → en son yüklenir, yönlendirmeyi başlatır
test/           → mantık testleri (node test/mantik.test.js)
```
Yeni oyun eklemek: `js/games/` altına dosya açın, `ROUTES.oyunadi = ...` ile sayfayı kaydedin,
gerekirse `GAMEDEF.X = {...}` ile oda kodlu dağıtımı tanımlayın, `index.html`'e script ekleyin, `GAMES` listesine kartını koyun.


## Canlı oda sistemi (Supabase)
- Ana sayfa: **Oda kur** / **Odaya katıl** (4 harflik kod ya da link).
- Lobi: oyun kartlarında **Oy ver**; karta dokununca kısa anlatım. Yönetici en çok oyu alan oyunu açar.
- Kurulum ekranı: ayarlar (Vampir Köylü'de roller otomatik / oylama / elle), herkes **Hazırım** deyince oyun başlar.
- Yönetici telefonu oyunu yürütür (`rooms.state`); oyuncular kendi satırlarına (`players.data`) niyet yazar.
- Yönetici 15 sn'den uzun koparsa başka biri yöneticiliği devralabilir.
- Ücretsiz proje 7 gün kullanılmazsa uyur: Supabase panelinden **Restore** ile açılır.
- Tek bilgisayarda deneme: `?yerel` (sunucusuz, sekmeler arası) ya da `?sekme` (Supabase, her sekme ayrı oyuncu).
