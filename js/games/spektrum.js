'use strict';
/* =========================================================
   🎚️ Spektrum — tek telefon, 2 takım
   Akış: Hazır → (ipucu veren) hedefi görür → ipucu söyler →
         takım ibreyi ayarlar → karşı takım sol/sağ tahmini → açılış
   Puan: |hedef − tahmin| ≤ 3 → 4 · ≤ 9 → 3 · ≤ 15 → 2 · aksi 0
         Karşı takım yönü doğru bilirse +1 (tam isabet 4 puan hariç)
   ========================================================= */
ROUTES.spektrum = spSetup;
let SP = null;
const SP_BANDS = [[3, 4], [9, 3], [15, 2]];
const spPoints = (t, g) => { const d = Math.abs(t - g); for (const [w, p] of SP_BANDS) if (d <= w) return p; return 0; };
const spPair = i => SPEKTRUM[i].split('|');

function spSave() { store.set('sp', SP); }
function spSetup() {
  const saved = store.get('sp');
  F = { target: 10 };
  view(`${hdr('🎚️ Spektrum', 'spektrum')}
    ${saved && !saved.over ? '<button class="resume" data-act="resume">↩ Yarım kalan oyuna devam et</button>' : ''}
    <div class="rules">Her turda bir takımın <b>ipucu veren</b> oyuncusu iki uç arasında (ör. <i>Soğuk ↔ Sıcak</i>) gizli bir hedef görür ve hedefin yerini anlatan <b>tek bir ipucu</b> söyler (ör. "ılık süt").
    Takımı tartışıp ibreyi hedefe yaklaştırır. Sonra <b>karşı takım</b> "hedef ibrenin solunda / sağında" diye tahmin eder ve bilirse 1 puan kapar.
    <br><br>Puan: tam isabet 4 · yakın 3 · biraz uzak 2. İpucu veren her tur değişsin.</div>
    <h2>Takımlar</h2><div id="teams">${['Takım A', 'Takım B'].map(teamInput).join('')}</div>
    <h2>Kazanma puanı</h2>${chips('target', [[7, '7'], [10, '10'], [15, '15']])}
    <button class="btn big wide" data-act="start">Oyunu başlat</button>`, {
    resume() { SP = saved; spReady(); },
    start() {
      SP = { teams: readTeams(), target: F.target, turn: 0, deck: shuffle(range(SPEKTRUM.length)), di: 0, over: false };
      spSave(); spReady();
    },
  });
}
function spReady() {
  view(`${hdr('🎚️ Spektrum', 'spektrum')}${scoreboard(SP)}
    <div class="ready" style="--c:${TEAMCOLORS[SP.turn]}"><small>Sıradaki takım</small><h2>${esc(SP.teams[SP.turn].name)}</h2>
    <p>Takımdan bir <b>ipucu veren</b> seçin. Telefonu sadece o görsün.</p>
    <button class="btn big wide" data-act="see">👁️ Hedefi gör (sadece ipucu veren)</button></div>
    <button class="btn ghost wide" data-act="end">🏁 Oyunu bitir</button>`, {
    see() {
      if (SP.di >= SP.deck.length) { SP.deck = shuffle(SP.deck); SP.di = 0; }
      const R = { pair: SP.deck[SP.di++], t: 4 + Math.floor(Math.random() * 93) }; // hedef 4..96
      spSave(); spClue(R);
    },
    end() { if (confirm('Oyun bitirilsin mi?')) spWinner(); },
  });
}
function spBar(R, g, showT) {
  const band = w => { const a = Math.max(0, R.t - w), b = Math.min(100, R.t + w); return `<i style="left:${a}%;width:${b - a}%"></i>`; };
  return `<div class="spbar">${showT ? `<div class="spb2">${band(15)}</div><div class="spb3">${band(9)}</div><div class="spb4">${band(3)}</div>` : ''}${g != null ? `<b class="needle" style="left:${g}%"></b>` : ''}</div>`;
}
function spEnds(R) {
  const [l, r] = spPair(R.pair);
  return `<div class="spends"><span>◀ ${esc(l)}</span><span>${esc(r)} ▶</span></div>`;
}
function spClue(R) {
  view(`${hdr('🎚️ Spektrum', 'spektrum')}
    <p class="hint center">Sadece ipucu veren baksın!</p>
    ${spEnds(R)}${spBar(R, null, true)}
    <div class="rules">Hedefin yerini (renkli bölge — ortası en değerli) anlatan <b>tek bir ipucu</b> düşün ve yüksek sesle söyle. Sayı, uçlardaki kelimeler ya da açıklama yok!</div>
    <button class="btn big wide" data-act="hide">İpucunu söyledim — gizle ve takıma ver</button>`, {
    hide: () => spGuess(R),
  });
}
function spGuess(R) {
  let g = 50;
  view(`${hdr('🎚️ Spektrum', 'spektrum')}
    <div class="ready" style="--c:${TEAMCOLORS[SP.turn]}"><small>${esc(SP.teams[SP.turn].name)}</small><h2>İbreyi ayarlayın</h2><p>İpucuna göre hedef nerede? Tartışın, kaydırın.</p></div>
    ${spEnds(R)}<div id="bar">${spBar(R, g, false)}</div>
    <input type="range" id="sl" class="slider" min="0" max="100" value="50" aria-label="Tahmin">
    <button class="btn big wide" data-act="lock">🔒 Tahmini kilitle</button>`, {
    lock() { R.g = g; spOpp(R); },
  });
  $('#sl').addEventListener('input', e => { g = +e.target.value; $('#bar .needle').style.left = g + '%'; });
}
function spOpp(R) {
  const other = (SP.turn + 1) % 2;
  view(`${hdr('🎚️ Spektrum', 'spektrum')}
    <div class="ready" style="--c:${TEAMCOLORS[other]}"><small>${esc(SP.teams[other].name)}</small><h2>Sol mu, sağ mı?</h2>
    <p>Sizce gizli hedef ibrenin <b>solunda</b> mı, <b>sağında</b> mı? Bilirseniz +1 puan.</p></div>
    ${spEnds(R)}${spBar(R, R.g, false)}
    <div class="row2"><button class="btn big" data-act="opp" data-arg="L">◀ Solda</button><button class="btn big" data-act="opp" data-arg="R">Sağda ▶</button></div>
    <button class="btn ghost wide" data-act="opp" data-arg="">Tahmin etmeyelim</button>`, {
    opp(a) { R.opp = a; spReveal(R); },
  });
}
function spReveal(R) {
  const p = spPoints(R.t, R.g);
  const other = (SP.turn + 1) % 2;
  const dirOk = R.opp && p < 4 && ((R.opp === 'L' && R.t < R.g) || (R.opp === 'R' && R.t > R.g));
  const op = dirOk ? 1 : 0;
  view(`${hdr('🎚️ Spektrum', 'spektrum')}
    ${spEnds(R)}${spBar(R, R.g, true)}
    <div class="pass"><div class="big">${p === 4 ? '🎯' : p ? '👏' : '😬'}</div>
    <h2>${esc(SP.teams[SP.turn].name)}: +${p}</h2>
    <p>${R.opp ? `${esc(SP.teams[other].name)} ${R.opp === 'L' ? 'solda' : 'sağda'} dedi → ${p === 4 ? 'tam isabet olduğu için puan yok' : dirOk ? '<b>doğru, +1</b>' : 'yanlış'}` : 'Karşı takım tahmin etmedi.'}</p></div>
    <button class="btn big wide" data-act="next">Devam ▶</button>`, {
    next() {
      SP.teams[SP.turn].score += p;
      SP.teams[other].score += op;
      SP.turn = other;
      spSave();
      // Herkes eşit sayıda oynasın: kontrol tur başına (B takımı oynadıktan sonra) yapılır
      if (SP.turn === 0 && SP.teams.some(t => t.score >= SP.target)) spWinner(); else spReady();
    },
  });
}
function spWinner() {
  SP.over = true; spSave();
  const [a, b] = SP.teams;
  const tie = a.score === b.score;
  const w = a.score > b.score ? a : b;
  view(`${hdr('🎚️ Spektrum', 'spektrum')}<div class="pass"><div class="big">${tie ? '🤝' : '🏆'}</div><h2>${tie ? 'Berabere!' : esc(w.name) + ' kazandı!'}</h2></div>
    ${scoreboard({ teams: SP.teams, turn: -1 })}
    <a class="btn big wide" href="#/spektrum">🔁 Yeni oyun</a><a class="btn ghost wide" href="#/">Ana sayfa</a>`);
}
