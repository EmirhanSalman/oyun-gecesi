'use strict';
/* =========================================================
   Oda sistemi: Oda kur / katıl → lobi (oyun oylaması) → ayarlar + hazır → oyun
   Mimari: Odanın durumunu (state) sadece YÖNETİCİ telefonu yazar.
   Oyuncular kendi kayıtlarına niyetlerini yazar (oy, hazır, gece hamlesi…);
   yöneticinin telefonu bunları okuyup oyunu ilerletir.
   ========================================================= */
const ONLINE = {}; // oyun modülleri kendini buraya kaydeder: ONLINE.vk = {...}
let RM = null;     // aktif oda
let FLIP = false;  // rol kartı açık mı (ekran yenilenince kapanmasın)

/* Ad: yerel modda her sekme ayrı oyuncu olduğu için sekmeye özel saklanır */
const akaTag = g => (g.aka ? `<i class="aka">${g.aka} tarzı</i>` : '');
const getName = () => (PER_TAB ? sessionStorage.getItem('og:name') || '' : store.get('name', ''));
const setName = n => (PER_TAB ? sessionStorage.setItem('og:name', n) : store.set('name', n));
const pname = id => (RM && RM.pmap[id] ? RM.pmap[id].name : '?');
const nm = id => esc(pname(id));
/* ---------- Avatarlar ---------- */
const getAv = () => { const S = PER_TAB ? sessionStorage : localStorage; let v = parseInt(S.getItem('og:av'), 10); if (!(v >= 0 && v < AVATARS.length)) { v = Math.floor(Math.random() * AVATARS.length); S.setItem('og:av', v); } return v; };
const setAv = v => (PER_TAB ? sessionStorage : localStorage).setItem('og:av', v);
const hashIdx = id => [...String(id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % AVATARS.length;
// Herkes kendi seçtiğini görür; iki kişi aynısını seçtiyse sonra gelen bir sonraki boş avatarı alır (her telefonda aynı sonuç)
function assignAvatars(players) {
  const used = new Set(), map = {};
  players.forEach(p => {
    let v = (p.data && p.data.av != null) ? +p.data.av : hashIdx(p.id);
    for (let k = 0; k < AVATARS.length && used.has(v % AVATARS.length); k++) v++;
    v %= AVATARS.length; used.add(v); map[p.id] = v;
  });
  return map;
}
const avIdx = id => (RM && RM.avs && RM.avs[id] != null ? RM.avs[id] : hashIdx(id));
const av = (id, cls = '') => `<span class="av ${cls}">${avatarSvg(avIdx(id))}</span>`;
const nmA = id => `${av(id)}${nm(id)}`;
function avatarPicker(cur, taken, onPick) {
  modal(`<h3>🎭 Avatarını seç</h3><p class="hint">Köyün sakinlerinden birini seç. Soluk olanları odada başkası kullanıyor.</p>
    <div class="avgrid">${AVATARS.map((a, i) => `<button class="avopt ${i === cur ? 'on' : ''} ${taken[i] ? 'taken' : ''}" data-m="av" data-i="${i}">${avatarSvg(i)}<small>${taken[i] ? esc(taken[i]) : a.n}</small></button>`).join('')}</div>
    <button class="btn ghost wide" data-m="x">Kapat</button>`, (b, close) => {
    if (b.dataset.m === 'x') return close();
    if (b.dataset.m === 'av') { const i = +b.dataset.i; if (taken[i]) return toast(taken[i] + ' bunu kullanıyor'); setAv(i); close(); onPick(i); }
  });
}
const gameById = id => GAMES.find(g => g.id === id);
const clone = o => JSON.parse(JSON.stringify(o));
function say(text) { // yönetici telefonundan sesli anlatım
  try {
    if (!window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text); u.lang = 'tr-TR'; u.rate = 1;
    speechSynthesis.speak(u);
  } catch (e) { /* ses yok */ }
}
function buzz(p = 200) { if (navigator.vibrate) navigator.vibrate(p); }
/* Oyun sürerken ekran kararmasın (sekme gizlenince tarayıcı bırakır, dönünce tekrar alınır) */
let ROOM_WAKE = null, ROOM_WAKE_ASK = false;
async function roomWake(on) {
  if (ROOM_WAKE_ASK) return;
  try {
    if (on && !ROOM_WAKE && !ROOM_WAKE_ASK && navigator.wakeLock && document.visibilityState === 'visible') {
      ROOM_WAKE_ASK = true;
      ROOM_WAKE = await navigator.wakeLock.request('screen');
      ROOM_WAKE.addEventListener('release', () => { ROOM_WAKE = null; });
    } else if (!on && ROOM_WAKE) { const l = ROOM_WAKE; ROOM_WAKE = null; l.release(); }
  } catch (e) { /* desteklenmiyor */ }
  ROOM_WAKE_ASK = false;
}

/* ---------- Geri sayım: [data-dl] taşıyan her öğe kendini günceller ---------- */
setInterval(() => {
  document.querySelectorAll('[data-dl]').forEach(el => {
    const left = Math.max(0, +el.dataset.dl - Date.now());
    const s = Math.ceil(left / 1000);
    el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    el.classList.toggle('warn', s <= 10);
  });
}, 250);
const countdown = (dl, cls = 'cd') => (dl ? `<b class="${cls}" data-dl="${dl}">…</b>` : '');

/* ---------- Ana sayfa ---------- */
function home() {
  const name = getName();
  const last = store.get('lastRoom', '');
  const pend = store.get('pendingRoom', '');
  view(`
  <header class="hero"><div class="logo">🎲</div><h1>Oyun Gecesi</h1><p>Arkadaş toplantıları için parti oyunları</p></header>
  <div class="panel pad">
    <label class="lbl" for="nm">Adın ve avatarın</label>
    <div class="namerow"><button class="avbtn" data-act="avatar" aria-label="Avatarı değiştir">${avatarSvg(getAv())}<i>✏️</i></button>
    <input id="nm" maxlength="16" placeholder="ör. Emirhan" value="${esc(name)}" autocomplete="nickname"></div>
    <button class="btn big wide" data-act="create">🏠 Oda kur</button>
    <div class="or">ya da</div>
    <div class="join"><input id="code" maxlength="4" placeholder="KOD" value="${esc(pend)}" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="btn" data-act="join">Odaya katıl</button></div>
    ${last ? `<button class="resume" data-act="last">↩ Son oda: <b>${esc(last)}</b></button>` : ''}
  </div>
  ${NET_MODE === 'local' ? '<p class="hint center">⚠️ Yerel mod: odalar sadece bu tarayıcının sekmeleri arasında çalışır.</p>' : ''}
  <h2>Odasız oyna <small>(tek telefon)</small></h2>
  <div class="grid">${GAMES.filter(g => g.solo).map(g => `<a class="game" href="#/${g.solo}" style="--c:${g.color}"><span class="ge">${g.emoji}</span><b>${g.name}</b>${akaTag(g)}<small>${g.tag}</small><em>${g.players}</em></a>`).join('')}</div>
  <footer class="foot">Ücretsiz, reklamsız, sadece arkadaşlar arası. Kod: <a href="https://github.com/EmirhanSalman/oyun-gecesi">GitHub</a></footer>`, {
    async create(a, b) {
      if (!saveName()) return;
      b.disabled = true;
      try {
        for (let i = 0; i < 5; i++) {
          const code = newCode();
          if (await Net.create(code, { host: myId(), phase: 'lobby', cfgs: {}, sv: 0 })) return go('r/' + code);
        }
        toast('Oda kurulamadı, tekrar dene');
      } catch (e) { toast('Bağlantı hatası: ' + (e.message || e)); }
      b.disabled = false;
    },
    async join() {
      if (!saveName()) return;
      const code = cleanCode($('#code').value);
      if (code.length !== 4) return toast('Kod 4 karakter olmalı');
      store.set('pendingRoom', '');
      go('r/' + code);
    },
    last() { if (saveName()) go('r/' + last); },
    avatar(a, b) { avatarPicker(getAv(), {}, i => { b.innerHTML = avatarSvg(i) + '<i>✏️</i>'; }); },
  });
  $('#code').addEventListener('keydown', e => { if (e.key === 'Enter') acts.join(); });
  $('#code').addEventListener('input', e => { e.target.value = cleanCode(e.target.value); });
}
function saveName() {
  const n = $('#nm').value.trim().replace(/\s+/g, ' ');
  if (!n) { toast('Önce adını yaz'); $('#nm').focus(); return false; }
  setName(n); return true;
}

/* ---------- Oda bağlantısı ---------- */
function roomPage(code) {
  code = cleanCode(code);
  if (!getName()) { toast('Önce adını yaz, sonra Odaya katıl'); store.set('pendingRoom', code); return go(''); }
  if (RM && RM.code !== code) { RM.close(); RM = null; }
  if (!RM) RM = openRoom(code);
  store.set('lastRoom', code);
  RM.lastHtml = '';
  RM.render();
}

function openRoom(code) {
  const me = myId();
  const R = { code, me, state: null, rev: 0, players: [], pmap: {}, online: new Set(), mine: null, loaded: false, missing: false, lastHtml: '', busy: false, hostSeen: Date.now() };
  R.isHost = () => R.state && R.state.host === me;
  R.conn = Net.connect(code, me, (room, pls) => {
    R.loaded = true;
    R.missing = !room;
    if (room && room.rev >= R.rev) { R.state = room.state; R.rev = room.rev; }
    const mineRow = pls.find(p => p.id === me);
    if (mineRow && !R.mine) R.mine = clone(mineRow.data || {});
    R.players = pls.slice().sort((a, b) => a.t - b.t);
    R.pmap = {}; R.players.forEach(p => { R.pmap[p.id] = p; });
    if (R.pmap[me] && R.mine) R.pmap[me] = Object.assign({}, R.pmap[me], { data: R.mine, name: getName() });
    R.online = R.conn.online(); R.online.add(me);
    R.avs = assignAvatars(R.players);
    if (room && !mineRow && !R.joining) {
      R.joining = true; R.mine = R.mine || {};
      if (R.mine.av == null) R.mine.av = getAv();
      R.conn.upsertMe(getName(), R.mine).then(() => { R.joining = false; });
    }
    R.changed();
  });
  R.setMine = patch => {
    R.mine = Object.assign(R.mine || {}, patch);
    if (R.pmap[me]) R.pmap[me] = Object.assign({}, R.pmap[me], { data: R.mine });
    R.players = R.players.map(p => R.pmap[p.id] || p);
    R.avs = assignAvatars(R.players);
    R.changed();
    return R.conn.upsertMe(getName(), R.mine);
  };
  // Yönetici: durumu değiştir (çakışmada en güncel durumla tekrar dener)
  R.update = async fn => {
    for (let i = 0; i < 4; i++) {
      if (!R.state) return false;
      const next = fn(clone(R.state));
      if (!next) return false;
      if (await R.conn.setState(next, R.rev)) return true;
      await new Promise(r => setTimeout(r, 250));
      await R.conn.refresh();
    }
    toast('Oda güncellenemedi'); return false;
  };
  R.changed = () => { R.hostTick(); R.render(); };
  R.render = () => {
    if (!location.hash.startsWith('#/r/' + code)) return;
    roomWake(R.state && R.state.phase === 'game');
    const out = roomScreen(R);
    if (out.html === R.lastHtml) return;
    R.lastHtml = out.html;
    const S = R.state || {}, key = [S.phase, S.game, S.g && S.g.phase, S.g && S.g.round].join('|');
    if (key !== R.lastKey) FLIP = false;
    // Oyunda aşama değişince her telefon kısaca titresin: "ekrana bak"
    if (R.lastKey && key !== R.lastKey && S.phase === 'game' && document.visibilityState === 'visible') buzz(90);
    view(out.html, out.acts, key === R.lastKey); // yeni ekrana geçince başa kaydır
    R.lastKey = key;
    if (out.after) out.after();
  };
  // Yönetici motoru: oyunu ilerletir (niyetleri okur, süreleri kontrol eder)
  R.hostTick = () => {
    if (!R.state || !R.isHost() || R.busy) return;
    const next = hostStep(R);
    if (!next) return;
    R.busy = true;
    R.conn.setState(next, R.rev).then(ok => { R.busy = false; if (!ok) R.conn.refresh(); });
  };
  const iv = setInterval(() => {
    R.online = R.conn.online(); R.online.add(me);
    if (R.state && R.online.has(R.state.host)) R.hostSeen = Date.now();
    R.hostTick();
    if (R.state && !R.isHost() && Date.now() - R.hostSeen > 15000) R.render();
  }, 1000);
  R.close = () => { clearInterval(iv); R.conn.close(); roomWake(false); };
  return R;
}

/* ---------- Bağlam: oyun modüllerine verilen nesne ---------- */
function ctxOf(R) {
  const S = R.state, g = S.g || {};
  return {
    R, S, g, cfg: (S.cfgs || {})[S.game] || {}, me: R.me, isHost: R.isHost(), now: Date.now(),
    players: R.players, ids: R.players.map(p => p.id),
    data: id => (R.pmap[id] && R.pmap[id].data) || {},
    act: id => { const d = (R.pmap[id] && R.pmap[id].data) || {}; return d.a && d.a.pk === g.pk ? d.a : null; },
    myAct: () => { const d = R.mine || {}; return d.a && d.a.pk === g.pk ? d.a : null; },
    send: obj => R.setMine({ a: Object.assign({ pk: g.pk }, obj) }),
    update: fn => R.update(s => { const r = fn(s.g, s); return r === false ? null : s; }),
  };
}

/* Yöneticinin her değişiklikte çalıştırdığı adım. Yeni durum döndürürse yazılır. */
function hostStep(R) {
  const S = R.state;
  if (S.phase === 'setup') {
    const mod = ONLINE[S.game];
    if (!mod) return null;
    const ctx = ctxOf(R);
    const ids = R.players.map(p => p.id);
    const allReady = ids.length > 0 && ids.every(id => (ctx.data(id).rd === S.sv));
    if (!allReady || setupError(ctx)) return null;
    return startGame(R, S);
  }
  if (S.phase === 'game' && ONLINE[S.game] && ONLINE[S.game].host) {
    const ctx = ctxOf(R);
    const g2 = ONLINE[S.game].host(ctx, Math.random);
    if (!g2) return null;
    const S2 = clone(S); S2.g = g2; return S2;
  }
  return null;
}
function setupError(ctx) {
  const mod = ONLINE[ctx.S.game];
  return mod && mod.check ? mod.check(ctx) : '';
}
function startGame(R, S) {
  const mod = ONLINE[S.game];
  const ctx = ctxOf(R);
  const S2 = clone(S);
  S2.phase = 'game';
  S2.g = mod.start(ctx, Math.random);
  if (!S2.g.pk) S2.g.pk = Date.now();
  return S2;
}

/* ---------- Ekran seçici ---------- */
function roomScreen(R) {
  const head = (title, extra = '') => `<header class="top"><a class="backbtn" href="#/" aria-label="Ana sayfa">‹</a><h1>${title}</h1>${extra}</header>`;
  if (!R.loaded) return { html: head('Oda ' + R.code) + '<div class="pass"><div class="big spin">⏳</div><p>Bağlanılıyor…</p></div>' };
  if (R.missing) return { html: head('Oda ' + R.code) + `<div class="pass"><div class="big">🤷</div><h2>Oda bulunamadı</h2><p>Kodu kontrol et ya da yeni oda kur.</p><a class="btn big wide" href="#/">Ana sayfa</a></div>` };
  const S = R.state;
  const chip = `<button class="codechip nb" data-act="note" aria-label="Defterim">📝<span> Defter</span></button><button class="codechip" data-act="share" aria-label="Oda kodunu paylaş">${R.code} 🔗</button>`;
  const common = {
    share: () => shareCode(R.code),
    note: () => openNotebook(R),
    flip: (a, b) => { FLIP = !FLIP; b.classList.toggle('open', FLIP); },
    takehost: () => { if (confirm('Yöneticiliği sen alırsın. Devam?')) R.update(s => { s.host = R.me; return s; }); },
  };
  const hostGone = !R.isHost() && !R.online.has(S.host) && Date.now() - R.hostSeen > 15000;
  const warn = hostGone ? `<div class="warnbar">⚠️ Yönetici (${nm(S.host)}) bağlı görünmüyor. <button class="linkbtn" data-act="takehost">Yöneticiliği al</button></div>` : '';
  let body;
  if (S.phase === 'lobby') body = lobbyView(R);
  else if (S.phase === 'setup') body = setupView(R);
  else body = gameView(R);
  const title = S.phase === 'lobby' ? 'Lobi' : (gameById(S.game) || {}).name || 'Oyun';
  return {
    html: head(esc(title), chip) + warn + body.html ,
    acts: Object.assign(common, body.acts || {}),
    after: body.after,
  };
}
async function shareCode(code) {
  const url = location.href.split('#')[0].split('?')[0] + (NET_MODE === 'local' ? '?yerel' : '') + '#/r/' + code;
  if (navigator.share) { try { await navigator.share({ title: 'Oyun Gecesi', text: `Odaya katıl: ${code}`, url }); } catch (e) { /* iptal */ } return; }
  copyText(url);
}

/* ---------- Oyuncu listesi ---------- */
function playerChips(R, opts = {}) {
  const S = R.state;
  return `<div class="pchips">${R.players.map(p => {
    const on = R.online.has(p.id);
    const badge = opts.badge ? opts.badge(p) : '';
    return `<span class="pchip ${p.id === R.me ? 'me' : ''} ${on ? '' : 'off'}">${av(p.id)}${p.id === S.host ? '👑 ' : ''}${esc(p.name)}${badge}</span>`;
  }).join('')}</div>`;
}

/* ---------- Lobi ---------- */
function lobbyView(R) {
  const S = R.state, mine = R.mine || {}, host = R.isHost();
  const votes = {};
  R.players.forEach(p => { const v = (p.data || {}).gv; if (v) (votes[v] = votes[v] || []).push(p.id); });
  const top = Object.entries(votes).sort((a, b) => b[1].length - a[1].length);
  const tie = top.length > 1 && top[0][1].length === top[1][1].length;
  const card = g => {
    const vs = votes[g.id] || [];
    return `<div class="game ${mine.gv === g.id ? 'voted' : ''}" data-act="info" data-arg="${g.id}" style="--c:${g.color}">
      <span class="ge">${g.emoji}</span><b>${g.name}</b>${akaTag(g)}<small>${g.tag}</small><em>${g.players}${g.online ? '' : ' · tek telefon'}</em>
      ${vs.length ? `<div class="vwho">${vs.map(id => esc(pname(id).slice(0, 10))).join(', ')}</div>` : ''}
      <button class="vote" data-act="gvote" data-arg="${g.id}">${mine.gv === g.id ? '✓ ' : ''}Oy ver${vs.length ? ` · ${vs.length}` : ''}</button></div>`;
  };
  const groups = GAME_GROUPS.filter(([gid]) => gid !== 'arac').map(([gid, gname]) =>
    `<h2>${gname}</h2><div class="grid">${GAMES.filter(g => g.group === gid).map(card).join('')}</div>`).join('');
  const teams = S.teams ? `<div class="teams">${S.teams.map((t, i) => `<div class="teamcard" style="--c:${TEAMCOLORS[i]}"><b>Takım ${i + 1}</b><ul>${t.map(id => `<li>${nm(id)}</li>`).join('')}</ul></div>`).join('')}</div>` : '';
  return {
    html: `<div class="lobbyhead"><div><small>Oda kodu</small><div class="code">${R.code}</div></div>
        <div class="row2 tight"><button class="btn ghost" data-act="share">🔗 Davet et</button><button class="btn ghost" data-act="rename">✏️ Adım</button><button class="btn ghost" data-act="avatar">🎭 Avatarım</button></div></div>
      <h2>Odadakiler · ${R.players.length}</h2>${playerChips(R)}
      ${host ? `<div class="row2 tight"><button class="btn ghost" data-act="teams">🎯 Takımlara böl</button><button class="btn ghost" data-act="kick">🚪 Birini çıkar</button></div>` : ''}
      ${teams}
      <p class="hint">Oynamak istediğin oyuna <b>Oy ver</b>. Karta dokunursan kısaca nasıl oynandığını görürsün. ${host ? 'Yönetici sensin: oyunu sen başlatırsın.' : 'Oyunu yönetici başlatır.'}</p>
      ${groups}
      ${host ? `<div class="sticky">${top.length && !tie
        ? `<button class="btn big wide" data-act="pick" data-arg="${top[0][0]}">▶ ${gameById(top[0][0]).emoji} ${gameById(top[0][0]).name} <small>en çok oy · ${top[0][1].length}</small></button>`
        : `<div class="btn big wide gray">${tie ? 'Oylar eşit: karta dokunup birini seç' : 'Oy bekleniyor… (karta dokunup doğrudan da seçebilirsin)'}</div>`}</div>` : ''}`,
    acts: {
      gvote(a, b, e) { e.stopPropagation(); R.setMine({ gv: mine.gv === a ? null : a }); },
      info: a => gameInfo(R, a),
      pick: a => pickGame(R, a),
      rename() {
        const n = (prompt('Yeni adın:', getName()) || '').trim().slice(0, 16);
        if (n) { setName(n); R.setMine({}); }
      },
      teams() {
        const k = +prompt('Kaç takım?', '2');
        if (!(k >= 2 && k <= 6)) return;
        const sh = shuffle(R.players.map(p => p.id));
        const t = range(k).map(() => []); sh.forEach((id, i) => t[i % k].push(id));
        R.update(s => { s.teams = t; return s; });
      },
      kick() { kickDialog(R); },
      avatar() {
        const taken = {}; R.players.forEach(p => { if (p.id !== R.me) taken[avIdx(p.id)] = p.name; });
        avatarPicker(avIdx(R.me), taken, i => R.setMine({ av: i }));
      },
    },
  };
}
function kickDialog(R) {
  const others = R.players.filter(p => p.id !== R.me);
  if (!others.length) return toast('Odada başka kimse yok');
  modal(`<h3>Kimi çıkaralım?</h3><p class="hint">Gelemeyen ya da telefonu kapanan birini listeden çıkar. Telefonu tekrar açılırsa odaya kendiliğinden geri döner.</p>
    ${others.map(p => `<button class="btn ghost wide" data-m="k" data-id="${p.id}">${av(p.id)}${esc(p.name)}${R.online.has(p.id) ? '' : ' · çevrimdışı'}</button>`).join('')}`, (b, close) => {
    if (b.dataset.m !== 'k') return;
    const id = b.dataset.id; close();
    R.conn.removePlayer(id);
  });
}
function gameInfo(R, id) {
  const g = gameById(id), host = R.isHost();
  modal(`<div class="minfo" style="--c:${g.color}"><div class="big">${g.emoji}</div><h3>${g.name}</h3>${akaTag(g)}<div class="team">${g.players} · ${g.online ? 'herkes kendi telefonunda' : 'tek telefonla oynanır'}</div>
    <div class="rules">${g.desc}</div>
    <div class="row2"><button class="btn ghost" data-m="vote">${(R.mine || {}).gv === id ? '✓ Oy verdin' : '👍 Oy ver'}</button>${host ? '<button class="btn" data-m="pick">▶ Bu oyunu seç</button>' : '<button class="btn ghost" data-m="x">Kapat</button>'}</div></div>`, (b, close) => {
    if (b.dataset.m === 'vote') { R.setMine({ gv: id }); close(); }
    if (b.dataset.m === 'pick') { close(); pickGame(R, id); }
    if (b.dataset.m === 'x') close();
  });
}
function pickGame(R, id) {
  R.update(s => {
    s.game = id; s.phase = 'setup'; s.sv = Date.now(); s.g = null;
    s.cfgs = s.cfgs || {};
    if (ONLINE[id] && !s.cfgs[id]) s.cfgs[id] = ONLINE[id].defaults();
    if (!ONLINE[id]) { s.phase = 'game'; s.g = { tek: true }; }
    return s;
  });
}

/* ---------- Ayarlar + hazır ---------- */
function setupView(R) {
  const S = R.state, mod = ONLINE[S.game], g = gameById(S.game), host = R.isHost();
  const ctx = ctxOf(R);
  const ready = id => ctx.data(id).rd === S.sv;
  const nReady = R.players.filter(p => ready(p.id)).length;
  const err = setupError(ctx);
  const st = mod.setup(ctx);
  const iamReady = ready(R.me);
  return {
    html: `<div class="gtitle" style="--c:${g.color}"><span>${g.emoji}</span><div><b>${g.name}</b>${akaTag(g)}<small>${g.players}</small></div>${host ? '<button class="btn ghost sm" data-act="lobby">↩ Lobi</button>' : ''}</div>
      <details class="rules"><summary>Nasıl oynanır?</summary>${g.desc}</details>
      ${st.html}
      <h2>Hazır olanlar · ${nReady}/${R.players.length}</h2>
      ${playerChips(R, { badge: p => (ready(p.id) ? ' ✅' : ' ⏳') })}
      ${err ? `<div class="warnbar">${err}</div>` : ''}
      <div class="sticky">
        <button class="btn big wide ${iamReady ? 'green' : ''}" data-act="ready">${iamReady ? '✅ Hazırsın (geri al)' : '🙋 Hazırım'}</button>
        ${host && !err && nReady < R.players.length ? `<button class="btn ghost wide" data-act="force">Beklemeden başlat (${nReady}/${R.players.length} hazır)</button>` : ''}
      </div>
      <p class="hint center">Herkes hazır olunca oyun kendiliğinden başlar. Ayar değişirse hazırlık sıfırlanır.</p>`,
    acts: Object.assign({
      ready: () => R.setMine({ rd: iamReady ? 0 : S.sv }),
      lobby: () => R.update(s => { s.phase = 'lobby'; s.game = null; return s; }),
      force() {
        if (!confirm('Hazır olmayanlar da oyuna dahil edilecek. Başlatılsın mı?')) return;
        R.update(s => startGame(R, s));
      },
    }, st.acts || {}),
  };
}
/* Ayar yardımcıları: yönetici değiştirir, herkes görür. Değişince hazırlık sıfırlanır. */
function setCfg(R, patch) {
  R.update(s => { Object.assign(s.cfgs[s.game], patch); s.sv = Date.now(); return s; });
}
function cfgChips(ctx, key, options) {
  const v = ctx.cfg[key];
  if (!ctx.isHost) return `<div class="chips">${options.filter(([x]) => x === v).map(([, l]) => `<span class="chip on">${l}</span>`).join('')}</div>`;
  return `<div class="chips">${options.map(([x, l]) => `<button class="chip ${x === v ? 'on' : ''}" data-act="cfg" data-arg="${key}|${JSON.stringify(x).replace(/"/g, '&quot;')}">${l}</button>`).join('')}</div>`;
}
function cfgAct(R) { return { cfg(a) { const i = a.indexOf('|'); setCfg(R, { [a.slice(0, i)]: JSON.parse(a.slice(i + 1)) }); } }; }

/* ---------- Oyun ekranı ---------- */
function gameView(R) {
  const S = R.state;
  if (S.g && S.g.tek) {
    const g = gameById(S.game);
    return {
      html: `<div class="pass"><div class="big">${g.emoji}</div><h2>${g.name}</h2><p>Bu oyun <b>tek telefonla</b> oynanır. Biriniz kendi telefonunda açsın, diğerleri onun etrafında toplansın.</p>
        <a class="btn big wide" href="#/${g.solo}">📱 Bu telefonda aç</a>
        ${R.isHost() ? '<button class="btn ghost wide" data-act="lobby">↩ Lobiye dön</button>' : '<p class="hint">Bitince yönetici lobiye döndürür.</p>'}</div>`,
      acts: { lobby: () => R.update(s => { s.phase = 'lobby'; s.game = null; s.g = null; return s; }) },
    };
  }
  const mod = ONLINE[S.game];
  const ctx = ctxOf(R);
  if (!(S.g.order || []).includes(R.me) && !(mod.spectate && mod.spectate(ctx))) {
    return { html: '<div class="pass"><div class="big">👀</div><h2>Oyun sürüyor</h2><p>Bu oyuna sonradan katıldın; bir sonraki oyunda sen de varsın.</p></div>' + hostEndBar(R), acts: endActs(R) };
  }
  const out = mod.view(ctx);
  return { html: out.html + (out.noEnd ? '' : hostEndBar(R)), acts: Object.assign(endActs(R), out.acts || {}), after: out.after };
}
const hostEndBar = R => (R.isHost() && R.state.g && R.state.g.phase !== 'over'
  ? `<details class="hostmenu"><summary>👑 Yönetici menüsü</summary><button class="btn ghost wide" data-act="abort">⏹ Oyunu bitir, lobiye dön</button><button class="btn ghost wide" data-act="replay">🔁 Baştan başlat (ayarlara dön)</button></details>` : '');
function endActs(R) {
  return {
    abort() { if (confirm('Oyun bitirilip lobiye dönülsün mü?')) R.update(s => { s.phase = 'lobby'; s.game = null; s.g = null; return s; }); },
    replay() { if (confirm('Oyun ayar ekranına dönsün mü? (herkes yeniden hazır verir)')) R.update(s => { s.phase = 'setup'; s.sv = Date.now(); s.g = null; return s; }); },
    toLobby: () => R.update(s => { s.phase = 'lobby'; s.game = null; s.g = null; return s; }),
    again: () => R.update(s => (setupError(ctxOf(R)) ? null : startGame(R, s))),
    settings: () => R.update(s => { s.phase = 'setup'; s.sv = Date.now(); s.g = null; return s; }),
  };
}
const overButtons = R => (R.isHost()
  ? '<div class="sticky"><button class="btn big wide" data-act="again">🔁 Aynı ayarlarla yeni oyun</button><div class="row2 tight"><button class="btn ghost" data-act="settings">⚙️ Ayarlar</button><button class="btn ghost" data-act="toLobby">🏠 Başka oyun</button></div></div>'
  : '<p class="hint center">Yönetici yeni oyunu başlatacak.</p>');

/* ---------- Modal ---------- */
function modal(html, onClick) {
  const m = document.createElement('div');
  m.className = 'modal';
  m.innerHTML = `<div class="mbox">${html}</div>`;
  const close = () => { m.remove(); document.removeEventListener('keydown', esc_); };
  const esc_ = e => { if (e.key === 'Escape') close(); };
  m.addEventListener('click', e => {
    if (e.target === m) return close();
    const b = e.target.closest('[data-m]');
    if (b && onClick) onClick(b, close);
  });
  document.addEventListener('keydown', esc_);
  document.body.appendChild(m);
  return { el: m, close };
}

/* ---------- Not defteri (bu telefonda saklanır) ----------
   Şüphe etiketleri bilerek rol emojisi DEĞİL: 🧛/😇 gibi işaretler rol açıklanmış sanılıyordu. */
const TAGS = ['', 'g', 's', 'k'];
const TAGINFO = { g: { t: '✓ Güvenilir', c: '#22c55e' }, s: { t: '? Şüpheli', c: '#f59e0b' }, k: { t: '✗ Kötü taraf', c: '#ef4444' } };
const TAG_OLD = { '😇': 'g', '🤔': 's', '🧛': 'k', '❓': 's' };
const normTag = t => TAG_OLD[t] || (TAGINFO[t] ? t : '');
const tagPill = t => (TAGINFO[t] ? `<span class="tagp" style="--tc:${TAGINFO[t].c}">${TAGINFO[t].t}</span>` : '');
const nextTag = t => TAGS[(TAGS.indexOf(normTag(t)) + 1) % TAGS.length];
function openNotebook(R) {
  const key = 'note:' + R.code;
  const tags = store.get(key + ':tags', {});
  const list = R.players.filter(p => p.id !== R.me);
  const mod = R.state && R.state.phase === 'game' && ONLINE[R.state.game];
  const extra = mod && mod.notebook ? mod.notebook(ctxOf(R)) : null;
  const m = modal(`<h3>📝 Defterim</h3>
    ${extra ? extra.html : ''}
    <div class="nbsec"><b>🕵️ Şüphelerim</b><small>Sadece sen görürsün. İsme dokundukça değişir.</small></div>
    <div class="tagl">${list.map(p => `<button class="tagrow" data-m="tag" data-id="${p.id}"><span class="pn2">${av(p.id)}${esc(p.name)}</span>${tagPill(normTag(tags[p.id])) || '<i class="tagnone">işaretle</i>'}</button>`).join('')}</div>
    <div class="nbsec"><b>🔒 Gizli notlarım</b><small>Sadece bu telefonda saklanır, kimse okuyamaz.</small></div>
    <textarea id="notes" rows="5" placeholder="Gece 1: Ali çok sessizdi…">${esc(store.get(key, ''))}</textarea>
    <button class="btn wide" data-m="x">Kapat</button>`, (b, close) => {
    if (b.dataset.m === 'x') { if (extra && extra.save) extra.save(m); close(); R.lastHtml = ''; R.render(); return; }
    if (b.dataset.m === 'tag') {
      const id = b.dataset.id;
      tags[id] = nextTag(tags[id]);
      store.set(key + ':tags', tags);
      b.querySelector('.tagp, .tagnone').outerHTML = tagPill(tags[id]) || '<i class="tagnone">işaretle</i>';
    }
  });
  m.el.querySelector('#notes').addEventListener('input', e => store.set(key, e.target.value));
  if (extra && extra.bind) extra.bind(m);
}
const myTag = id => (RM ? normTag(store.get('note:' + RM.code + ':tags', {})[id] || '') : '');
function setTag(id, t) { const k = 'note:' + RM.code + ':tags'; const x = store.get(k, {}); x[id] = t; store.set(k, x); }

/* ---------- Oyuncu seçim listesi (oylar, gece hamleleri…) ---------- */
function pickList(ids, opts) {
  // opts: { sel, act, disabled:id=>bool, note:id=>html, extra:[{id,label}] }
  return `<div class="picks">${ids.map(id => {
    const dis = opts.disabled && opts.disabled(id);
    return `<button class="pick ${opts.sel === id ? 'on' : ''}" ${dis ? 'disabled' : ''} data-act="${opts.act}" data-arg="${id}">
      <span class="pn2">${nmA(id)}${id === RM.me ? ' <small>(sen)</small>' : ''}</span>${opts.note ? `<small class="pnote">${opts.note(id)}</small>` : ''}</button>`;
  }).join('')}${(opts.extra || []).map(x => `<button class="pick alt ${opts.sel === x.id ? 'on' : ''}" data-act="${opts.act}" data-arg="${x.id}"><span>${x.label}</span></button>`).join('')}</div>`;
}
