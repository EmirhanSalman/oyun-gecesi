'use strict';
/* =========================================================
   🫙 Kavanoz — takımlı, tek telefon (halk oyunu "Fishbowl")
   Aynı kelime destesi 3 tur oynanır:
   1) serbest anlatım  2) tek kelime  3) pandomim
   Kavanoz boşalınca tur değişir; süresi kalan takım yeni tura
   kalan süresiyle devam eder.
   ========================================================= */
ROUTES.kavanoz = kvSetup;
let KV = null;
const KV_PHASES = [null,
  { name: '🗣️ 1. Tur · Serbest Anlatım', short: 'Kelimenin kendisi hariç istediğin gibi anlat', rule: 'Kelimenin kendisini (ve aynı kökten kelimeleri) söylemeden istediğin kadar konuşarak anlat.' },
  { name: '☝️ 2. Tur · Tek Kelime', short: 'Sadece TEK kelime söyle', rule: 'Her kart için SADECE TEK BİR KELİME söyleyebilirsin. Kelimeler 1. turdan tanıdık — onu hatırlatacak kelimeyi seç!' },
  { name: '🤐 3. Tur · Pandomim', short: 'Konuşmak yok, sadece hareket', rule: 'Hiç konuşmadan, ses çıkarmadan, sadece hareketle anlat. Önceki turlardaki şakaları hatırlatmak serbest!' },
];
function kvPool() {
  return [...new Set([
    ...SINEMA.filter(c => c.name !== 'Deyim & Atasözü').flatMap(c => c.words),
    ...IMP_CATS.flatMap(c => c.words),
    ...TABU.map(s => s.split('|')[0]),
  ])];
}
const kvSave = () => store.set('kv', KV);

function kvSetup() {
  const saved = store.get('kv');
  const custom = [];
  F = { secs: 60, count: 40, src: 'hazir' };
  F._change = k => { if (k === 'src') { $('#custom').style.display = F.src === 'kendi' ? '' : 'none'; $('#cntwrap').style.display = F.src === 'kendi' ? 'none' : ''; } };
  view(`${hdr('🫙 Kavanoz')}
    ${saved && !saved.over ? '<button class="resume" data-act="resume">↩ Yarım kalan oyuna devam et</button>' : ''}
    <div class="rules">Aynı kelimeler <b>3 tur</b> boyunca oynanır:<br>🗣️ <b>1. tur</b> serbest anlatım · ☝️ <b>2. tur</b> tek kelime · 🤐 <b>3. tur</b> pandomim.<br><br>
    Takımlar sırayla süre boyunca kavanozdan kelime çekip anlatır. Kavanoz boşalınca sonraki tura geçilir ve aynı kelimeler tekrar kavanoza girer. 1. turda iyi dinleyen 3. turda kazanır!</div>
    <h2>Takımlar</h2><div id="teams">${['Takım A', 'Takım B'].map(teamInput).join('')}</div>
    <button class="btn ghost" data-act="addteam">+ Takım ekle</button>
    <h2>Tur süresi</h2>${chips('secs', [[45, '45 sn'], [60, '60 sn'], [90, '90 sn']])}
    <h2>Kelimeler</h2>${chips('src', [['hazir', '📦 Hazır kelimeler'], ['kendi', '✍️ Kendimiz yazalım']])}
    <div id="cntwrap"><p class="hint">Kaç kelime?</p>${chips('count', [[30, '30'], [40, '40'], [50, '50']])}</div>
    <div id="custom" style="display:none">
      <p class="hint">Telefonu sırayla dolaştırın; herkes 3–5 kelime eklesin (ünlü kişi, film, yer, eşya…). Eklenenler gizli kalır.</p>
      <div class="join"><input id="kw" placeholder="Kelime yaz, Ekle'ye bas" maxlength="40" autocomplete="off"><button class="btn" data-act="addw">Ekle</button></div>
      <p class="center">Kavanozda <b id="kwn">0</b> kelime <small class="hint">(en az 10)</small></p>
    </div>
    <button class="btn big wide" data-act="start">Oyunu başlat</button>`, {
    resume() { KV = saved; kvReady(); },
    addteam: addTeamInput,
    addw() {
      const el = $('#kw'), w = el.value.trim();
      if (!w) return;
      if (custom.some(x => x.toLocaleLowerCase('tr') === w.toLocaleLowerCase('tr'))) { toast('Bu kelime zaten var'); el.value = ''; return; }
      custom.push(w); el.value = ''; el.focus();
      $('#kwn').textContent = custom.length; toast('Eklendi ✓');
    },
    start() {
      let all;
      if (F.src === 'kendi') {
        if (custom.length < 10) return toast('En az 10 kelime ekleyin');
        all = shuffle(custom);
      } else all = shuffle(kvPool()).slice(0, F.count);
      KV = { teams: readTeams(), secs: F.secs, all, phase: 1, pile: shuffle(range(all.length)), turn: 0, carry: 0, over: false };
      kvSave(); kvPhaseIntro(null);
    },
  });
  $('#kw').addEventListener('keydown', e => { if (e.key === 'Enter') acts.addw(); });
}

function kvPhaseIntro(info) {
  const P = KV_PHASES[KV.phase];
  view(`${hdr('🫙 Kavanoz', 'kavanoz')}${scoreboard(KV)}
    <div class="pass"><div class="big">${info ? '🫙' : '🎬'}</div>${info ? '<h2>Kavanoz boşaldı!</h2>' : ''}</div>
    <div class="ready" style="--c:#eab308"><small>Şimdi</small><h2>${P.name}</h2><p>${P.rule}</p>
    ${info && info.carry ? `<p><b>${esc(KV.teams[KV.turn].name)}</b> kalan <b>${KV.carry} sn</b> ile devam ediyor!</p>` : ''}</div>
    <button class="btn big wide" data-act="ok">Anladık ▶</button>`, { ok: kvReady });
}
function kvReady() {
  const secs = KV.carry || KV.secs;
  view(`${hdr('🫙 Kavanoz', 'kavanoz')}${scoreboard(KV)}
    <p class="hint center">${KV_PHASES[KV.phase].name} · Kavanozda ${KV.pile.length} kelime</p>
    <div class="ready" style="--c:${TEAMCOLORS[KV.turn]}"><small>Sıradaki takım</small><h2>${esc(KV.teams[KV.turn].name)}</h2>
    <p>Anlatıcı telefonu alsın. Kural: <b>${KV_PHASES[KV.phase].short}</b>.</p>
    <button class="btn big wide" data-act="go">▶ Başla · ${secs} sn</button></div>
    <button class="btn ghost wide" data-act="end">🏁 Oyunu bitir</button>`, {
    go: kvPlay,
    end() { if (confirm('Oyun bitirilsin mi?')) kvWinner(); },
  });
}
function kvPlay() {
  const secs = KV.carry || KV.secs;
  KV.carry = 0;
  const hist = [];
  let gained = 0, done = false;
  const team = KV.teams[KV.turn];
  view(`<div class="play">
    <div class="pbar"><div id="bar"></div></div>
    <div class="phead"><span>${esc(team.name)}</span><b id="ct" class="ptime"></b><span id="sc" class="pscore">+0</span></div>
    <div class="tcard"><div class="tcat">${KV_PHASES[KV.phase].name}<br><small>${KV_PHASES[KV.phase].short}</small></div><div class="tw" id="kw"></div><div class="tcat" id="left"></div></div>
    <div class="pbtns"><button class="btn gray" data-act="undo" aria-label="Geri al">↶</button><button class="btn gray" data-act="pass">Pas</button><button class="btn green" data-act="ok">✓ Bildi</button></div>
  </div>`, {
    ok() {
      if (done) return;
      const id = KV.pile.shift();
      hist.push({ id, r: 'ok' }); gained++; team.score++;
      beep(1046, 0.08, 0.15); kvSave();
      if (!KV.pile.length) return emptied();
      paint();
    },
    pass() {
      if (done) return;
      if (KV.pile.length < 2) return toast('Son kelime — pas geçilemez');
      const id = KV.pile.shift(); KV.pile.push(id);
      hist.push({ id, r: 'pass' }); beep(440, 0.08, 0.15); kvSave(); paint();
    },
    undo() {
      if (done) return;
      const h = hist.pop();
      if (!h) return toast('Geri alınacak bir şey yok');
      if (h.r === 'ok') { KV.pile.unshift(h.id); gained--; team.score--; }
      else { KV.pile.splice(KV.pile.lastIndexOf(h.id), 1); KV.pile.unshift(h.id); }
      kvSave(); paint();
    },
  });
  const paint = () => {
    $('#kw').textContent = KV.all[KV.pile[0]];
    $('#sc').textContent = '+' + gained;
    $('#left').textContent = `Kavanozda ${KV.pile.length} kelime`;
  };
  const next = () => { KV.turn = (KV.turn + 1) % KV.teams.length; };
  function emptied() {
    done = true;
    const left = Math.floor(clk.leftMs / 1000);
    clk.stop();
    if (KV.phase >= 3) return kvWinner();
    KV.phase++;
    KV.pile = shuffle(range(KV.all.length));
    if (left >= 5) KV.carry = left; else next();
    kvSave(); alarm();
    kvPhaseIntro({ carry: left >= 5 });
  }
  paint();
  const clk = makeClock(secs, $('#ct'), () => {
    if (done) return;
    done = true; next(); kvSave(); alarm();
    view(`${hdr('🫙 Kavanoz', 'kavanoz')}<div class="pass"><div class="big">⏰</div><h2>Süre doldu!</h2><p>${esc(team.name)}: <b>+${gained}</b></p></div>
      ${scoreboard(KV)}<button class="btn big wide" data-act="ok">Sıradaki takım ▶</button>`, { ok: kvReady });
  }, (s, total) => {
    $('#bar').style.width = (s / total) * 100 + '%';
    if (s <= 5 && s > 0) beep(880, 0.06, 0.1);
  });
  clk.start(); keepAwake();
}
function kvWinner() {
  KV.over = true; kvSave();
  const sorted = KV.teams.map((t, i) => ({ ...t, i })).sort((a, b) => b.score - a.score);
  const tie = sorted.length > 1 && sorted[0].score === sorted[1].score;
  view(`${hdr('🫙 Kavanoz', 'kavanoz')}<div class="pass"><div class="big">${tie ? '🤝' : '🏆'}</div><h2>${tie ? 'Berabere!' : esc(sorted[0].name) + ' kazandı!'}</h2></div>
    <div class="score">${sorted.map(t => `<div style="--c:${TEAMCOLORS[t.i]}"><small>${esc(t.name)}</small><b>${t.score}</b></div>`).join('')}</div>
    <a class="btn big wide" href="#/kavanoz">🔁 Yeni oyun</a><a class="btn ghost wide" href="#/">Ana sayfa</a>`);
  beep(523, 0.15); setTimeout(() => beep(659, 0.15), 150); setTimeout(() => beep(784, 0.3), 300);
}
