'use strict';
/* =========================================================
   🗡️ Gizli Görev — 5–10 kişi, gizli rol, kimse elenmez
   Sadıklar vs Hainler. 5 görev; 3 görev kazanan taraf kazanır.
   Her görevde: lider ekip seçer → herkes açık oylar → onaylanırsa
   ekip üyeleri masa telefonunda GİZLİ oy verir (✅ / ❌).
   Seçenekli rol: Muhbir (hainleri bilir; sadıklar kazanırsa hainler
   muhbiri doğru tahmin ederek galibiyeti çalabilir).
   ========================================================= */
ROUTES.gorev = ggSetup;
const GG_HAIN = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
const GG_TEAMS = { 5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5] };
const ggNeed = (n, m) => (n >= 7 && m === 3 ? 2 : 1); // 7+ kişide 4. görev 2 sabotaj ister
const GG_ROLES = {
  sadik: { emoji: '🛡️', name: 'Sadık Ajan', team: 'Sadıklar', color: '#3e9bff',
    desc: 'Görevleri başarıyla tamamlamalısın. Hainlerin kim olduğunu bilmiyorsun: ekip seçimlerinden ve oylardan ipucu yakala. Görevde her zaman ✅ Başarılı oynarsın.' },
  muhbir: { emoji: '🔎', name: 'Muhbir', team: 'Sadıklar', color: '#22c55e',
    desc: 'Sadıkların tarafındasın ve hainleri biliyorsun! Sadıkları doğru yönlendir ama belli etme: sadıklar kazanırsa hainler seni bulmaya çalışacak, bulurlarsa onlar kazanır.' },
  hain: { emoji: '🗡️', name: 'Hain', team: 'Hainler', color: '#e5484d',
    desc: 'Görevleri sabote et ama yakalanma! Görevde ✅ de ❌ de oynayabilirsin. Bazen güven kazanmak için ✅ oynamak akıllıcadır.' },
};
GAMEDEF.G = {
  id: 'gorev', name: 'Gizli Görev', len: 2, parse: ([n, m]) => ({ n, m }),
  valid: c => c.n >= 5 && c.n <= 10 && c.m <= 1,
  describe: c => `${c.n} oyuncu · ${GG_HAIN[c.n]} hain · ${c.n - GG_HAIN[c.n]} sadık${c.m ? ' (1\'i Muhbir)' : ''}`,
  card: ggCard,
  subs: { masa: c => ggBoard(c) },
  extras: [{ sub: 'masa', label: '🗺️ Masa ekranı', small: 'görev takibi + gizli oylama · ortaya konur' }],
};

function ggDeal(cfg, seed, round) {
  const list = Array(GG_HAIN[cfg.n]).fill('hain');
  if (cfg.m) list.push('muhbir');
  while (list.length < cfg.n) list.push('sadik');
  const r = rng(seed + '|G|' + round);
  const roles = shuffle(list, r);
  const leader = Math.floor(r() * cfg.n);
  return { roles, leader };
}
function ggCard(cfg, seed, round, seat) {
  const { roles, leader } = ggDeal(cfg, seed, round);
  const id = roles[seat - 1], R = GG_ROLES[id];
  const hains = roles.map((x, i) => (x === 'hain' ? i + 1 : 0)).filter(Boolean);
  let info = '';
  if (id === 'hain') {
    const m = hains.filter(x => x !== seat);
    info = `<div class="mates">Diğer hain${m.length > 1 ? 'ler' : ''}: <b>${m.map(x => 'Oyuncu ' + x).join(', ')}</b></div>`;
    if (cfg.m) info += '<div class="mates">Oyunda bir Muhbir var. Sadıklar kazanırsa birlikte onu tahmin edeceksiniz.</div>';
  }
  if (id === 'muhbir') info = `<div class="mates">Hainler: <b>${hains.map(x => 'Oyuncu ' + x).join(', ')}</b></div>`;
  return {
    color: R.color,
    html: `<div class="big">${R.emoji}</div><h3>${R.name}</h3><div class="team">Takım: ${R.team}</div><p>${R.desc}</p>${info}`,
    extra: `<div class="starter">👑 İlk lider: <b>Oyuncu ${leader + 1}</b> <small>(sonra sırayla 1 artar)</small></div>`,
  };
}

function ggSetup() {
  F = { n: 7, m: 0 };
  const info = () => { $('#ggsum').innerHTML = `<b>${GG_HAIN[F.n]}</b> hain · <b>${F.n - GG_HAIN[F.n]}</b> sadık · Ekipler: ${GG_TEAMS[F.n].map((t, i) => t + (ggNeed(F.n, i) > 1 ? '*' : '')).join(' / ')}${F.n >= 7 ? '<br><small>* 4. görev ancak 2 sabotajla başarısız olur</small>' : ''}`; };
  F._change = info;
  view(`${hdr('🗡️ Gizli Görev')}
    <div class="rules">Aranızda <b>hainler</b> var ve birbirlerini tanıyorlar. 5 görev yapılacak:
    <ol><li><b>Lider</b> görev için ekip seçer (masa ekranında).</li><li>Herkes aynı anda başparmağını gösterir: ekip onaylanıyor mu? (Çoğunluk gerekir; eşitlik = red.) Üst üste 5 red → hainler kazanır.</li>
    <li>Onaylanırsa ekip üyeleri telefonu sırayla alıp <b>gizlice</b> ✅ Başarılı / ❌ Sabotaj seçer. Tek bir ❌ görevi bozar.</li><li>Lider sırası bir sonraki oyuncuya geçer.</li></ol>
    3 görev başarılı → <b>Sadıklar</b>, 3 görev bozulursa → <b>Hainler</b> kazanır. Kimse elenmez!</div>
    <div class="panel">${stepper('n', 'Oyuncu sayısı', 5, 10)}</div>
    <h2>Ek rol</h2>${chips('m', [[0, 'Yok (başlangıç için önerilir)'], [1, '🔎 Muhbir']])}
    <div class="sum" id="ggsum"></div>
    <button class="btn big wide" data-act="start">Rolleri dağıt</button>`, {
    start() { go('o/' + encode('G', [F.n, F.m], newSeed())); },
  });
  info();
}

function ggBoard(c) {
  let round = getRound(c);
  let deal, st, sk, shown = false, pickSel = [];
  const n = c.cfg.n, sizes = GG_TEAMS[n];
  const fresh = () => ({ res: [], leader: deal.leader, rejects: 0, phase: 'pick', team: [], votes: [], vi: 0, win: null, why: '' });
  const save = () => store.set(sk, st);
  const wins = () => st.res.filter(x => x.ok).length, fails = () => st.res.filter(x => !x.ok).length;
  const nextLeader = () => { st.leader = (st.leader + 1) % n; };

  const tracker = () => `<div class="track">${sizes.map((s, i) => {
    const r = st.res[i];
    return `<div class="tm ${r ? (r.ok ? 'ok' : 'bad') : i === st.res.length && !['over', 'guess'].includes(st.phase) ? 'cur' : ''}"><b>${r ? (r.ok ? '✅' : '❌') : s}</b><small>${r ? (r.fails + ' ❌') : (ggNeed(n, i) > 1 ? '2❌ gerekir' : s + ' kişi')}</small></div>`;
  }).join('')}</div>
  <div class="stat"><span>✅ ${wins()}</span><span>❌ ${fails()}</span><span>🚫 Red: ${st.rejects}/5</span></div>`;

  const finish = (win, why) => { st.phase = 'over'; st.win = win; st.why = why; save(); render(); alarm(); };
  const afterMission = () => {
    if (fails() >= 3) return finish('hain', '3 görev sabote edildi');
    if (wins() >= 3) {
      if (c.cfg.m) { st.phase = 'guess'; save(); return render(); }
      return finish('sadik', '3 görev başarıyla tamamlandı');
    }
    st.phase = 'pick'; st.team = []; save(); render();
  };

  const head = () => `${hdr('🗺️ Görev Masası', 'o/' + c.code)}${roundBar(round)}${tracker()}`;
  const A = {
    prev() { if (round > 1 && confirm('Önceki oyuna dönülsün mü?')) { round--; load(); render(); } },
    next() { if (confirm('Yeni oyun (yeni roller)? Herkes kendi telefonunda Tur numarasını ilerletmeli.')) { round++; load(); render(); } },
    reset() { if (confirm('Bu oyunun tüm görev kayıtları silinsin mi?')) { st = fresh(); save(); render(); } },
  };

  function load() {
    setRound(c, round);
    deal = ggDeal(c.cfg, c.seed, round);
    sk = 'gb:' + c.code + ':' + round;
    st = store.get(sk, null) || fresh();
    shown = false; pickSel = st.team.slice();
  }

  function render() {
    const mi = st.res.length, need = sizes[Math.min(mi, 4)];
    const resetBtn = '<button class="btn ghost wide" data-act="reset">↺ Bu oyunu sıfırla</button>';
    if (st.phase === 'pick') {
      return view(`${head()}
        <div class="ready" style="--c:#f97316"><small>${mi + 1}. görev · lider</small><h2>👑 Oyuncu ${st.leader + 1}</h2>
        <p><b>${need} kişilik</b> ekibi seç (kendini de seçebilirsin).${ggNeed(n, mi) > 1 ? ' Bu görev ancak <b>2 sabotajla</b> bozulur.' : ''}</p></div>
        <div class="seats" id="pk">${range(n).map(i => `<button class="seat ${pickSel.includes(i) ? 'on' : ''}" data-act="tp" data-arg="${i}">${i + 1}</button>`).join('')}</div>
        <button class="btn big wide" id="propose" data-act="propose" ${pickSel.length === need ? '' : 'disabled'}>Ekibi oylamaya sun (${pickSel.length}/${need})</button>${resetBtn}`, Object.assign({}, A, {
        tp(a, b) {
          const i = +a, k = pickSel.indexOf(i);
          if (k >= 0) pickSel.splice(k, 1); else if (pickSel.length < need) pickSel.push(i); else return toast(`En fazla ${need} kişi`);
          b.classList.toggle('on', pickSel.includes(i));
          $('#propose').disabled = pickSel.length !== need;
          $('#propose').textContent = `Ekibi oylamaya sun (${pickSel.length}/${need})`;
        },
        propose() { st.team = pickSel.slice().sort((x, y) => x - y); st.phase = 'vote'; save(); render(); },
      }));
    }
    if (st.phase === 'vote') {
      return view(`${head()}
        <div class="ready" style="--c:#f97316"><small>Önerilen ekip (lider: Oyuncu ${st.leader + 1})</small><h2>${st.team.map(i => i + 1).join(' · ')}</h2>
        <p>3'ten geri sayın, <b>herkes aynı anda</b> başparmağını göstersin 👍 / 👎. Çoğunluk 👍 ise onaylanır (eşitlik = red).</p></div>
        <div class="row2"><button class="btn big green" data-act="yes">👍 Onaylandı</button><button class="btn big red" data-act="no">👎 Reddedildi</button></div>
        <button class="btn ghost wide" data-act="back">← Ekibi değiştir</button>${resetBtn}`, Object.assign({}, A, {
        yes() { st.phase = 'mission'; st.votes = []; st.vi = 0; shown = false; save(); render(); },
        no() {
          st.rejects++;
          if (st.rejects >= 5) return finish('hain', 'Üst üste 5 ekip reddedildi');
          nextLeader(); st.team = []; pickSel = []; st.phase = 'pick'; save(); render();
        },
        back() { st.phase = 'pick'; pickSel = st.team.slice(); save(); render(); },
      }));
    }
    if (st.phase === 'mission') {
      const p = st.team[st.vi];
      if (!shown) {
        return view(`${head()}<div class="pass"><div class="big">🤫</div><small>Gizli görev oyu · ${st.vi + 1}/${st.team.length}</small>
          <h2>Oyuncu ${p + 1}</h2><p>Telefonu ona verin. Sadece o baksın!</p>
          <button class="btn big wide" data-act="show">Ben Oyuncu ${p + 1}'im</button></div>`, Object.assign({}, A, { show() { shown = true; render(); } }));
      }
      const isHain = deal.roles[p] === 'hain';
      return view(`${head()}<div class="pass"><h2>Oyuncu ${p + 1}</h2><p>Görev kartını seç:</p></div>
        <div class="row2"><button class="btn big green mv" data-act="v" data-arg="ok">✅<br>Başarılı</button>
        <button class="btn big red mv" data-act="v" data-arg="bad" ${isHain ? '' : 'disabled'}>❌<br>Sabotaj${isHain ? '' : '<small>sadece hainler</small>'}</button></div>`, Object.assign({}, A, {
        v(a) {
          if (a === 'bad' && !isHain) return;
          st.votes.push(a === 'bad'); st.vi++; shown = false;
          if (st.vi >= st.team.length) st.phase = 'result';
          save(); render();
        },
      }));
    }
    if (st.phase === 'result') {
      const f = st.votes.filter(Boolean).length, ok = f < ggNeed(n, mi);
      const cards = shuffle(st.votes); // kimin ne oynadığı belli olmasın
      return view(`${head()}<div class="pass"><div class="big">${ok ? '✅' : '❌'}</div><h2>Görev ${ok ? 'BAŞARILI' : 'BAŞARISIZ'}</h2>
        <p>Karıştırılmış kartlar: <span class="vcards">${cards.map(b => (b ? '❌' : '✅')).join(' ')}</span></p><p><b>${f}</b> sabotaj</p></div>
        <button class="btn big wide" data-act="cont">Devam ▶</button>`, Object.assign({}, A, {
        cont() { st.res.push({ ok, fails: f }); st.rejects = 0; nextLeader(); st.team = []; pickSel = []; afterMission(); },
      }));
    }
    if (st.phase === 'guess') {
      let g = -1;
      view(`${head()}<div class="ready" style="--c:#e5484d"><small>Son şans!</small><h2>Hainler, muhbir kim?</h2>
        <p>Sadıklar 3 görevi tamamladı. Hainler kendilerini açıklasın ve <b>birlikte</b> muhbiri seçsin. Doğru bilirlerse hainler kazanır!</p></div>
        <div class="seats">${range(n).map(i => `<button class="seat" data-act="g" data-arg="${i}">${i + 1}</button>`).join('')}</div>
        <button class="btn big wide" id="gok" data-act="gok" disabled>Tahmini onayla</button>`, Object.assign({}, A, {
        g(a, b) { g = +a; document.querySelectorAll('.seat').forEach(x => x.classList.toggle('on', x === b)); $('#gok').disabled = false; $('#gok').textContent = `Muhbir: Oyuncu ${g + 1}`; },
        gok() {
          if (g < 0) return;
          if (deal.roles[g] === 'muhbir') finish('hain', `Muhbir (Oyuncu ${g + 1}) bulundu!`);
          else finish('sadik', `Muhbir bulunamadı (Oyuncu ${g + 1} değildi)`);
        },
      }));
      return;
    }
    // over
    const w = st.win === 'hain';
    view(`${head()}<div class="win" style="background:${w ? '#9f1239' : '#1d4ed8'}">${w ? '🗡️ Hainler kazandı!' : '🛡️ Sadıklar kazandı!'}<br><small>${esc(st.why)}</small></div>
      <h2>Roller</h2><div class="plist">${deal.roles.map((r, i) => `<div class="p" style="--c:${GG_ROLES[r].color}"><span class="pn">${i + 1}</span><span class="pe">${GG_ROLES[r].emoji}</span><span>${GG_ROLES[r].name}</span></div>`).join('')}</div>
      <button class="btn big wide" data-act="next">🔁 Yeni oyun (yeni roller)</button>${resetBtn}`, A);
  }

  load(); render(); keepAwake();
}
