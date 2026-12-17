'use strict';
/* =========================================================
   💡 Eşsiz İpucu — herkes birlikte (kooperatif), tek telefon + kağıt
   Her kartta bir tahminci. Diğerleri kağıda TEK kelimelik ipucu yazar;
   AYNI (veya aynı kökten) ipuçları silinir, kalanlar gösterilir.
   Doğru: +1 · Pas: kart gider · Yanlış: kart + bir sonraki kart gider
   (son kartta yanlış → −1 puan).
   ========================================================= */
ROUTES.ipucu = ipSetup;
let IP = null;
const ipSave = () => store.set('ip', IP);

function ipSetup() {
  const saved = store.get('ip');
  F = { total: 13 };
  view(`${hdr('💡 Eşsiz İpucu')}
    ${saved && !saved.over ? '<button class="resume" data-act="resume">↩ Yarım kalan oyuna devam et</button>' : ''}
    <div class="rules">Hep birlikte, oyuna karşı oynarsınız. Herkesin elinde kağıt-kalem olsun.
    <ol><li>Bir kişi <b>tahminci</b> olur ve telefona bakmaz.</li><li>Diğerleri kelimeyi görür ve kağıda <b>tek kelimelik</b> ipucu yazar (konuşmadan!).</li>
    <li>İpuçlarını tahminci görmeden karşılaştırın: <b>aynı olanlar silinir</b> (aynı kökten olanlar da, ör. "Deniz" ve "Denizci").</li>
    <li>Kalan ipuçları tahminciye gösterilir, tek tahmin hakkı vardır.</li><li>Tahminci her kartta soldaki kişiye geçer.</li></ol>
    Herkes aynı bariz ipucunu yazarsa hepsi silinir — biraz farklı düşünün!</div>
    <h2>Kart sayısı</h2>${chips('total', [[13, '13 (klasik)'], [20, '20 (uzun)']])}
    <button class="btn big wide" data-act="start">Oyunu başlat</button>`, {
    resume() { IP = saved; ipReady(); },
    start() { IP = { deck: shuffle(GRID_WORDS).slice(0, F.total), i: 0, score: 0, total: F.total, over: false }; ipSave(); ipReady(); },
  });
}
const ipHead = () => `${hdr('💡 Eşsiz İpucu', 'ipucu')}<div class="stat"><span>🃏 Kart ${Math.min(IP.i + 1, IP.total)}/${IP.total}</span><span>⭐ ${IP.score} puan</span></div>`;
function ipReady() {
  if (IP.i >= IP.total) return ipEnd();
  view(`${ipHead()}<div class="pass"><div class="big">🙈</div><h2>Tahminci arkasını dönsün</h2>
    <p>Tahminci telefonu görmesin. Hazır olunca diğerleri kelimeyi görsün.</p>
    <button class="btn big wide" data-act="show">Kelimeyi göster (tahminci hariç)</button></div>`, { show: ipShow });
}
function ipShow() {
  view(`${ipHead()}<div class="card" style="--c:#38bdf8"><div class="small">Gizli kelime</div><div class="word">${esc(IP.deck[IP.i])}</div>
    <p>Herkes kağıda <b>tek kelimelik</b> bir ipucu yazsın. Konuşmak yok!</p></div>
    <button class="btn big wide" data-act="hide">Herkes yazdı — gizle</button>`, { hide: ipJudge });
}
function ipJudge() {
  const last = IP.i + 1 >= IP.total;
  view(`${ipHead()}<div class="rules">1) Tahminci görmeden ipuçlarını karşılaştırın, <b>aynı olanları silin</b>.<br>2) Kalanları tahminciye gösterin.<br>3) Tahminci tek tahminini söylesin.</div>
    <button class="btn big wide green" data-act="r" data-arg="ok">✓ Doğru bildi (+1)</button>
    <button class="btn wide gray" data-act="r" data-arg="pass">↷ Pas geçti (bu kart gider)</button>
    <button class="btn wide red" data-act="r" data-arg="bad">✗ Yanlış bildi (${last ? '−1 puan' : 'bu kart + bir sonraki kart gider'})</button>
    <button class="btn ghost wide" data-act="peek">👁️ Kelime neydi?</button>`, {
    r(a) {
      if (a === 'ok') { IP.score++; IP.i++; beep(1046, 0.12); }
      else if (a === 'pass') IP.i++;
      else { if (last) IP.score = Math.max(0, IP.score - 1); IP.i += 2; beep(220, 0.2); }
      ipSave(); ipReady();
    },
    peek() { toast('Kelime: ' + IP.deck[IP.i]); },
  });
}
function ipEnd() {
  IP.over = true; ipSave();
  const p = IP.score / IP.total;
  const msg = p >= 1 ? 'Kusursuz! Akıllarınız birleşmiş 🏆' : p >= 0.9 ? 'İnanılmaz! Neredeyse kusursuz.' : p >= 0.75 ? 'Harika bir takım!' : p >= 0.55 ? 'Çok iyi, bir daha deneyin!' : p >= 0.35 ? 'Fena değil, ısınma turu sayılır.' : 'Daha farklı düşünmeyi deneyin 😅';
  view(`${hdr('💡 Eşsiz İpucu', 'ipucu')}<div class="pass"><div class="big">💡</div><h2>${IP.score} / ${IP.total}</h2><p>${msg}</p></div>
    <a class="btn big wide" href="#/ipucu">🔁 Yeni oyun</a><a class="btn ghost wide" href="#/">Ana sayfa</a>`);
}
