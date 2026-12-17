'use strict';
/* =========================================================
   Oyun Gecesi — sunucusuz parti oyunları
   Temel fikir: Oda kodu = oyun ayarları + rastgele tohum (seed).
   Her telefon aynı kodla aynı rastgele dağıtımı HESAPLAR,
   böylece hiçbir veritabanına / sunucuya gerek kalmaz.
   ========================================================= */

/* ---------- Küçük yardımcılar ---------- */
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const range = n => Array.from({ length: n }, (_, i) => i);
const go = p => { location.hash = '#/' + p; };

const store = {
  get(k, d = null) { try { const v = localStorage.getItem('og:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('og:' + k, JSON.stringify(v)); } catch (e) { /* gizli sekme vs. */ } },
};

/* ---------- Görünüm sistemi ---------- */
let acts = {}, cleanups = [], F = {};
function view(html, a = {}, keepScroll = false) {
  cleanups.forEach(f => { try { f(); } catch (e) { /* yoksay */ } });
  cleanups = [];
  acts = Object.assign({ step: onStep, pick: onPick, toggle: onToggle }, a);
  app.innerHTML = html;
  if (!keepScroll) window.scrollTo(0, 0);
}
app.addEventListener('click', e => {
  // Aynı adrese giden link (ör. oyun sonunda "Yeni oyun") hashchange tetiklemez → sayfayı elle yenile
  const a = e.target.closest('a[href^="#"]');
  if (a && a.getAttribute('href') === (location.hash || '#/')) { e.preventDefault(); router(); return; }
  const b = e.target.closest('[data-act]');
  if (!b || !app.contains(b)) return;
  const f = acts[b.dataset.act];
  if (f) f(b.dataset.arg, b, e);
});

function toast(msg) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ---------- Form bileşenleri ---------- */
const hdr = (title, back = '') => `<header class="top"><a class="backbtn" href="#/${back}" aria-label="Geri">‹</a><h1>${title}</h1></header>`;

function stepper(key, label, min, max, hint = '') {
  return `<div class="srow"><div><div class="lbl">${label}</div>${hint ? `<div class="hint">${hint}</div>` : ''}</div>
    <div class="stepper"><button data-act="step" data-arg="${key}|-1|${min}|${max}" aria-label="Azalt">−</button><b id="v-${key}">${F[key]}</b><button data-act="step" data-arg="${key}|1|${min}|${max}" aria-label="Artır">+</button></div></div>`;
}
function onStep(arg) {
  const [k, d, mn, mx] = arg.split('|');
  const v = Math.min(+mx, Math.max(+mn, F[k] + +d));
  if (v === F[k]) return;
  F[k] = v; $('#v-' + k).textContent = v;
  if (F._change) F._change(k);
}
const parseVal = v => (v !== '' && !isNaN(v) ? +v : v);
function chips(key, options) {
  return `<div class="chips">${options.map(([v, l]) => `<button class="chip ${F[key] === v ? 'on' : ''}" data-act="pick" data-arg="${key}|${v}">${l}</button>`).join('')}</div>`;
}
function onPick(arg, b) {
  const [k, v] = arg.split('|');
  F[k] = parseVal(v);
  b.parentNode.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
  if (F._change) F._change(k);
}
function onToggle(arg, b) {
  const [k, v] = arg.split('|');
  const s = F[k], val = parseVal(v);
  if (s.has(val)) s.delete(val); else s.add(val);
  b.classList.toggle('on', s.has(val));
  if (F._change) F._change(k);
}

/* ---------- Ses / titreşim / ekran açık ---------- */
let actx;
function beep(f = 880, d = 0.15, vol = 0.2) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = f; o.connect(g); g.connect(actx.destination);
    g.gain.setValueAtTime(vol, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + d);
    o.start(); o.stop(actx.currentTime + d);
  } catch (e) { /* ses yok */ }
}
function alarm() {
  beep(660, 0.25); setTimeout(() => beep(660, 0.25), 300); setTimeout(() => beep(990, 0.5), 600);
  if (navigator.vibrate) navigator.vibrate([300, 100, 300, 100, 500]);
}
async function keepAwake() {
  try { const l = await navigator.wakeLock.request('screen'); cleanups.push(() => l.release()); } catch (e) { /* desteklenmiyor */ }
}

/* ---------- Sayaç ---------- */
function makeClock(secs, el, onEnd, onTick) {
  let total = secs, left = secs * 1000, end = 0, h = null, lastSec = -1;
  const fmt = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const draw = () => {
    el.textContent = fmt(left);
    el.classList.toggle('warn', left <= 10000 && left > 0);
    const s = Math.ceil(left / 1000);
    if (onTick && s !== lastSec) { lastSec = s; onTick(s, total); }
  };
  const stop = () => { if (h) left = Math.max(0, end - Date.now()); clearInterval(h); h = null; };
  const tick = () => { left = Math.max(0, end - Date.now()); draw(); if (left <= 0) { stop(); if (onEnd) onEnd(); } };
  const start = () => { if (h || left <= 0) return; end = Date.now() + left; h = setInterval(tick, 200); };
  const reset = (s = total) => { stop(); total = s; left = s * 1000; draw(); };
  draw(); cleanups.push(stop);
  return { start, stop, reset, get running() { return !!h; }, get leftMs() { return h ? Math.max(0, end - Date.now()) : left; } };
}
const clockBlock = def => `<div class="clock"><div class="ct" id="ct">0:00</div>
  <div class="chips center">${[60, 120, 180, 300].map(s => `<button class="chip ${s === def ? 'on' : ''}" data-act="cset" data-arg="${s}">${s / 60} dk</button>`).join('')}</div>
  <div class="row2"><button class="btn" data-act="cgo" id="cgo">▶ Başlat</button><button class="btn ghost" data-act="creset">↺ Sıfırla</button></div></div>`;
function clockActs(def) {
  let c, secs = def;
  const label = t => { $('#cgo').textContent = t; };
  return {
    init() { c = makeClock(secs, $('#ct'), () => { alarm(); label('▶ Başlat'); c.reset(secs); }); },
    acts: {
      cgo() { if (c.running) { c.stop(); label('▶ Devam'); } else { c.start(); label('⏸ Durdur'); } },
      creset() { c.reset(secs); label('▶ Başlat'); },
      cset(a, b) { secs = +a; b.parentNode.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); c.reset(secs); label('▶ Başlat'); },
    },
  };
}

/* =========================================================
   Tohumlu rastgelelik + oda kodu
   ========================================================= */
function hash32(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}
function rng(str) { // mulberry32
  let a = hash32(str);
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function shuffle(arr, r = Math.random) { // Fisher–Yates
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const B36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const SEEDCH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // karışan O/0/I/1 yok
function newSeed() { return [...crypto.getRandomValues(new Uint32Array(4))].map(x => SEEDCH[x % SEEDCH.length]).join(''); }
function encode(g, params, seed) { return g + params.map(p => B36[p]).join('') + '-' + seed; }
function decode(s) {
  s = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const d = GAMEDEF[s[0]];
  if (!d) return null;
  const p = [...s.slice(1, 1 + d.len)].map(c => B36.indexOf(c));
  const seed = s.slice(1 + d.len);
  if (p.length !== d.len || p.some(x => x < 0) || seed.length !== 4) return null;
  const cfg = d.parse(p);
  if (!d.valid(cfg)) return null;
  return { g: s[0], d, cfg, seed, code: s.slice(0, 1 + d.len) + '-' + seed };
}
const popcount = m => { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; };

/* =========================================================
   Oyun tanımları (rol/kelime dağıtım algoritmaları)
   ========================================================= */
const recV = n => (n <= 6 ? 1 : n <= 11 ? 2 : 3);
function vkDeal(cfg, seed, round) {
  const list = [];
  for (let i = 0; i < cfg.v; i++) list.push('vampir');
  SPECIALS.forEach((r, i) => { if (cfg.mask & (1 << i)) list.push(r); });
  while (list.length < cfg.n) list.push('koylu');
  return shuffle(list, rng(seed + '|V|' + round));
}
function vkCard(cfg, seed, round, seat) {
  const roles = vkDeal(cfg, seed, round);
  const R = ROLES[roles[seat - 1]];
  let mates = '';
  if (R.id === 'vampir') {
    const m = roles.map((x, i) => (x === 'vampir' && i !== seat - 1 ? i + 1 : 0)).filter(Boolean);
    mates = m.length ? `<div class="mates">Diğer vampir${m.length > 1 ? 'ler' : ''}: <b>${m.map(x => 'Oyuncu ' + x).join(', ')}</b></div>` : '<div class="mates">Tek vampir sensin.</div>';
  }
  return { color: R.color, html: `<div class="big">${R.emoji}</div><h3>${R.name}</h3><div class="team">Takım: ${R.team}</div><p>${R.desc}</p>${mates}` };
}
function vkSummary(c) {
  const sp = SPECIALS.filter((r, i) => c.mask & (1 << i));
  const k = c.n - c.v - sp.length;
  return `${c.n} oyuncu · ${c.v} 🧛${sp.map(r => ' · ' + ROLES[r].emoji + ' ' + ROLES[r].name).join('')} · ${k} 🧑‍🌾`;
}

const IMP_MODES = ['🕵️ Klasik', '🙈 Zor', '🎭 Gizli Kelime'];
const IMP_MODE_HINT = [
  'İmposter imposter olduğunu bilir, sadece kategoriyi görür.',
  'İmposter imposter olduğunu bilir ama kategoriyi de bilmez. Zor!',
  'İmposter benzer ama FARKLI bir kelime alır ve imposter olduğunu bilmez! (ör. Çay ↔ Kahve)',
];
function impDeal(cfg, seed, round) {
  const r = rng(seed + '|I|' + round);
  const imps = new Set(shuffle(range(cfg.n), r).slice(0, cfg.k));
  const starter = Math.floor(r() * cfg.n) + 1;
  if (cfg.mode === 2) {
    const deck = shuffle(PAIRS, rng(seed + '|P'));
    const p = deck[(round - 1) % deck.length];
    const flip = r() < 0.5;
    return { imps, starter, word: flip ? p[1] : p[0], impWord: flip ? p[0] : p[1] };
  }
  const pool = cfg.cat >= IMP_CATS.length
    ? IMP_CATS.flatMap((c, ci) => c.words.map(w => [ci, w]))
    : IMP_CATS[cfg.cat].words.map(w => [cfg.cat, w]);
  const deck = shuffle(pool, rng(seed + '|D|' + cfg.cat)); // aynı odada kelimeler tekrar etmez
  const [ci, word] = deck[(round - 1) % deck.length];
  return { imps, starter, word, cat: IMP_CATS[ci] };
}
function impCard(cfg, seed, round, seat) {
  const d = impDeal(cfg, seed, round);
  const imp = d.imps.has(seat - 1);
  let html, color;
  if (cfg.mode === 2) {
    color = '#a78bfa';
    html = `<div class="small">Gizli kelimen</div><div class="word">${esc(imp ? d.impWord : d.word)}</div><p>Kelimeyi asla doğrudan söyleme. Sıran gelince tek bir ipucu ver. Farklı kelimeye sahip olanı bul… belki de o sensin?</p>`;
  } else if (imp) {
    color = '#e5484d';
    html = `<div class="big">🕵️</div><h3>İMPOSTER SENSİN</h3>${cfg.mode === 0 ? `<div class="small">Kategori</div><div class="word sm">${d.cat.emoji} ${d.cat.name}</div>` : '<p>Hiçbir ipucun yok — diğerlerini dinle!</p>'}<p>Belli etme ve kelimeyi tahmin etmeye çalış.</p>`;
  } else {
    color = '#2ec4b6';
    html = `<div class="small">${d.cat.emoji} ${d.cat.name}</div><div class="word">${esc(d.word)}</div><p>İmposter'ı bul! İpucun ne çok açık ne çok kapalı olsun.</p>`;
  }
  return {
    color, html,
    extra: `<div class="starter">▶ Tura başlayan: <b>Oyuncu ${d.starter}</b> <small>(sonra saat yönünde)</small></div>`,
    reveal: () => `<div class="reveal"><h3>Tur sonucu</h3><p>İmposter${cfg.k > 1 ? 'lar' : ''}: <b>${[...d.imps].sort((a, b) => a - b).map(i => 'Oyuncu ' + (i + 1)).join(', ')}</b></p><p>Kelime: <b>${esc(d.word)}</b>${cfg.mode === 2 ? ` · İmposter kelimesi: <b>${esc(d.impWord)}</b>` : ''}</p></div>`,
  };
}
function impSummary(c) {
  const cat = c.mode === 2 ? 'Kelime çiftleri' : c.cat >= IMP_CATS.length ? '🎲 Karışık' : IMP_CATS[c.cat].emoji + ' ' + IMP_CATS[c.cat].name;
  return `${c.n} oyuncu · ${c.k} imposter · ${IMP_MODES[c.mode]} · ${cat}`;
}

const GAMEDEF = {
  V: { id: 'vk', name: 'Vampir Köylü', len: 3, parse: ([n, v, mask]) => ({ n, v, mask }),
    valid: c => c.n >= 4 && c.n <= 30 && c.v >= 1 && c.mask < 32 && c.v + popcount(c.mask) <= c.n, describe: vkSummary, card: vkCard,
    subs: { anlatici: c => narrView(c) },
    extras: [{ sub: 'anlatici', label: '📜 Anlatıcı ekranı', small: 'tüm rolleri gösterir', confirm: 'Bu ekran TÜM rolleri gösterir. Sadece anlatıcı açmalı. Devam?' }] },
  I: { id: 'imp', name: 'İmposter', len: 4, parse: ([n, k, cat, mode]) => ({ n, k, cat, mode }),
    valid: c => c.n >= 3 && c.n <= 30 && c.k >= 1 && c.k < c.n && c.mode <= 2 && c.cat <= IMP_CATS.length, describe: impSummary, card: impCard },
};

/* =========================================================
   Sayfalar
   ========================================================= */
function home() {
  const saved = store.get('join');
  view(`
  <header class="hero"><div class="logo">🎲</div><h1>Oyun Gecesi</h1><p>Arkadaş toplantıları için parti oyunları</p></header>
  ${saved && decode(saved.code) ? `<button class="resume" data-act="resume">↩ Devam et: <b>${esc(saved.code)}</b> · Oyuncu ${saved.seat}</button>` : ''}
  <form class="join" onsubmit="return false"><input id="code" placeholder="Oda kodu, ör. V82B-K3QZ" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="btn" data-act="join">Katıl</button></form>
  ${GAME_GROUPS.map(([gid, gname]) => `<h2>${gname}</h2><div class="grid">
    ${GAMES.filter(g => g.group === gid).map(g => `<a class="game" href="#/${g.id}" style="--c:${g.color}"><span class="ge">${g.emoji}</span><b>${g.name}</b><small>${g.tag}</small><em>${g.players}</em></a>`).join('')}
  </div>`).join('')}
  <footer class="foot">Sunucu yok, üyelik yok. Oda kodu tüm ayarları taşır; herkesin telefonu aynı dağıtımı kendisi hesaplar.</footer>`, {
    join() { const c = decode($('#code').value); if (!c) return toast('Kod geçersiz'); go('o/' + c.code); },
    resume() { go('o/' + saved.code + '/' + saved.seat); },
  });
  $('#code').addEventListener('keydown', e => { if (e.key === 'Enter') acts.join(); });
}

function vkSetup() {
  F = { n: 8, v: 2, roles: new Set(['doktor', 'gozcu']) };
  let vTouched = false;
  const sum = () => {
    const sp = [...F.roles];
    const k = F.n - F.v - sp.length;
    $('#sum').innerHTML = k >= 0
      ? `<b>${F.v}</b> 🧛 Vampir${sp.map(r => ` · ${ROLES[r].emoji} ${ROLES[r].name}`).join('')} · <b>${k}</b> 🧑‍🌾 Köylü`
      : '⚠️ Rol sayısı oyuncu sayısını geçiyor';
    $('#start').disabled = k < 0;
  };
  F._change = k => {
    if (k === 'n' && !vTouched) { F.v = recV(F.n); $('#v-v').textContent = F.v; }
    if (k === 'v') vTouched = true;
    sum();
  };
  view(`${hdr('🧛 Vampir Köylü')}
    <div class="rules">Köylüler gündüz tartışıp oylamayla vampirleri bulmaya çalışır, vampirler her gece birini avlar. <b>Anlatıcı oyuncu sayısına dahil değil.</b> Herkes kendi telefonunda rolünü görür; anlatıcı tüm rolleri ve gece sırasını görür.</div>
    <div class="panel">${stepper('n', 'Oyuncu sayısı', 4, 20, 'Anlatıcı hariç')}${stepper('v', 'Vampir sayısı', 1, 6, 'Öneri: ≤6 kişi 1 · ≤11 kişi 2 · fazlası 3')}</div>
    <h2>Özel roller</h2>
    <div class="roles">${SPECIALS.map(r => `<button class="rolechip ${F.roles.has(r) ? 'on' : ''}" data-act="toggle" data-arg="roles|${r}" style="--c:${ROLES[r].color}"><span>${ROLES[r].emoji}</span><b>${ROLES[r].name}</b><small>${ROLES[r].short}</small></button>`).join('')}</div>
    <div class="sum" id="sum"></div>
    <button class="btn big wide" id="start" data-act="start">Rolleri dağıt</button>`, {
    start() {
      const mask = SPECIALS.reduce((m, r, i) => (F.roles.has(r) ? m | (1 << i) : m), 0);
      go('o/' + encode('V', [F.n, F.v, mask], newSeed()));
    },
  });
  sum();
}

function impSetup() {
  F = { n: 6, k: 1, cat: IMP_CATS.length, mode: 0 };
  F._change = k => {
    const mx = Math.max(1, Math.floor((F.n - 1) / 2));
    if (F.k > mx) { F.k = mx; $('#v-k').textContent = mx; if (k === 'k') toast(`${F.n} kişi için en fazla ${mx} imposter`); }
    $('#catwrap').style.display = F.mode === 2 ? 'none' : '';
    $('#modehint').textContent = IMP_MODE_HINT[F.mode];
  };
  view(`${hdr('🕵️ İmposter')}
    <div class="rules">Herkes aynı gizli kelimeyi görür — imposter hariç. Sırayla kelimeyle ilgili <b>tek kelimelik bir ipucu</b> söylenir. 2-3 tur sonra oylama yapılır. İmposter yakalanırsa kelimeyi doğru tahmin ederek yine de kazanabilir!</div>
    <div class="panel">${stepper('n', 'Oyuncu sayısı', 3, 20)}${stepper('k', 'İmposter sayısı', 1, 5)}</div>
    <h2>Mod</h2>${chips('mode', IMP_MODES.map((m, i) => [i, m]))}<p class="hint" id="modehint">${IMP_MODE_HINT[0]}</p>
    <div id="catwrap"><h2>Kategori</h2>${chips('cat', [[IMP_CATS.length, '🎲 Karışık'], ...IMP_CATS.map((c, i) => [i, c.emoji + ' ' + c.name])])}</div>
    <button class="btn big wide" data-act="start">Oyunu kur</button>`, {
    start() { go('o/' + encode('I', [F.n, F.k, F.cat, F.mode], newSeed())); },
  });
}

/* ---------- Oda ---------- */
function roomRoute(code, sub) {
  const c = decode(code);
  if (!c) { toast('Kod geçersiz'); return go(''); }
  if (code !== c.code) return go('o/' + c.code + (sub ? '/' + sub : ''));
  if (sub && c.d.subs && c.d.subs[sub]) return c.d.subs[sub](c);
  if (c.d.card && sub === 'tek') return passView(c);
  if (c.d.card && sub && +sub >= 1 && +sub <= c.cfg.n) return seatView(c, +sub);
  (c.d.room || roomView)(c);
}
const roomUrl = c => location.href.split('#')[0] + '#/o/' + c.code;
async function shareRoom(c) {
  const url = roomUrl(c);
  if (navigator.share) { try { await navigator.share({ title: 'Oyun Gecesi', text: `${c.d.name} odasına katıl: ${c.code}`, url }); } catch (e) { /* iptal */ } return; }
  copyText(url);
}
function copyText(t) {
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('Kopyalandı ✓'), () => prompt('Kopyala:', t));
  else prompt('Kopyala:', t);
}
const getRound = c => store.get('round:' + c.code, 1);
const setRound = (c, r) => store.set('round:' + c.code, r);

function roomView(c) {
  view(`${hdr(c.d.name, c.d.id)}
    <div class="codebox"><small>Oda kodu</small><div class="code">${c.code}</div><div class="cfg">${c.d.describe(c.cfg)}</div>
      <div class="row2"><button class="btn ghost" data-act="share">🔗 Linki paylaş</button><button class="btn ghost" data-act="copy">📋 Kodu kopyala</button></div></div>
    <h2>Numaranı seç</h2>
    <p class="hint">Herkes farklı bir numara seçsin. En kolayı: oturma sırasına göre 1'den başlayın.</p>
    <div class="seats">${range(c.cfg.n).map(i => `<a class="seat" href="#/o/${c.code}/${i + 1}">${i + 1}</a>`).join('')}</div>
    <h2>Diğer seçenekler</h2>
    ${(c.d.extras || []).map((x, i) => `<button class="btn ghost wide" data-act="extra" data-arg="${i}">${x.label} <small>(${x.small})</small></button>`).join('')}
    <a class="btn ghost wide" href="#/o/${c.code}/tek">📱 Tek telefonla dağıt <small>(telefon elden ele dolaşır)</small></a>`, {
    share: () => shareRoom(c),
    copy: () => copyText(c.code),
    extra(a) { const x = c.d.extras[+a]; if (!x.confirm || confirm(x.confirm)) go('o/' + c.code + '/' + x.sub); },
  });
}

const roundBar = r => `<div class="roundbar"><button data-act="prev" aria-label="Önceki tur">‹</button><span>Tur <b>${r}</b></span><button data-act="next" aria-label="Sonraki tur">›</button></div>`;
const flipCard = card => `<div class="flip" data-act="flip" style="--c:${card.color}"><div class="inner">
  <div class="face back"><div class="big">👆</div><b>Kartını görmek için dokun</b><small>Etrafındakiler bakmasın · tekrar dokununca kapanır</small></div>
  <div class="face front">${card.html}</div></div></div>`;

function seatView(c, seat) {
  let round = getRound(c);
  const render = () => {
    setRound(c, round);
    store.set('join', { code: c.code, seat });
    const card = c.d.card(c.cfg, c.seed, round, seat);
    const ck = card.clock ? clockActs(card.clock) : null;
    view(`${hdr(c.d.name, 'o/' + c.code)}
      ${roundBar(round)}
      <div class="who">Oyuncu <b>${seat}</b> · Oda ${c.code}</div>
      ${flipCard(card)}
      ${card.extra || ''}
      ${ck ? `<h2>Sayaç</h2>${clockBlock(card.clock)}` : ''}
      ${card.reveal ? `<div id="rv"></div><button class="btn ghost wide" data-act="reveal">🔍 Tur bitti — sonucu göster</button>` : ''}
      <button class="btn wide" data-act="next">${c.d.extras ? 'Yeni oyun (yeni roller) ▶' : 'Sonraki tur ▶'}</button>
      <p class="hint center">Herkes aynı tur numarasında olmalı — ekranların üstündeki tur numarasını karşılaştırın.</p>`, Object.assign({}, ck ? ck.acts : {}, {
      flip: (a, b) => b.classList.toggle('open'),
      prev() { if (round > 1) { round--; render(); } },
      next() { round++; render(); },
      reveal() { if (confirm('Sonuç açıklansın mı?')) $('#rv').innerHTML = card.reveal(); },
    }));
    if (ck) ck.init();
  };
  render();
}

function passView(c) {
  let round = getRound(c), i = 0, shown = false;
  const A = {
    prev() { if (round > 1) { round--; i = 0; shown = false; render(); } },
    next() { round++; i = 0; shown = false; render(); },
    show() { shown = true; render(); },
    hide() { shown = false; i++; render(); },
  };
  const dots = () => `<div class="dots">${range(c.cfg.n).map(j => `<i class="${j < i ? 'done' : j === i ? 'cur' : ''}"></i>`).join('')}</div>`;
  const render = () => {
    setRound(c, round);
    const head = hdr(c.d.name, 'o/' + c.code) + roundBar(round);
    if (i < c.cfg.n && !shown) {
      return view(`${head}<div class="pass"><div class="big">📱</div><small>Sıradaki</small><h2>Oyuncu ${i + 1}</h2><p>Telefonu ona ver. Sadece o baksın!</p>
        <button class="btn big wide" data-act="show">Ben Oyuncu ${i + 1}'im — göster</button>${dots()}</div>`, A);
    }
    if (i < c.cfg.n) {
      const card = c.d.card(c.cfg, c.seed, round, i + 1);
      return view(`${head}<div class="who">Oyuncu <b>${i + 1}</b></div><div class="card" style="--c:${card.color}">${card.html}</div>
        <button class="btn big wide" data-act="hide">Gördüm, gizle ▶</button>`, A);
    }
    if (c.d.extras) {
      const x = c.d.extras[0];
      return view(`${head}<div class="pass"><div class="big">✅</div><h2>Herkes rolünü gördü</h2><p>Oyunu buradan yönetin:</p>
        <a class="btn big wide" href="#/o/${c.code}/${x.sub}">${x.label}</a>
        <button class="btn ghost wide" data-act="next">🔁 Yeni dağıtım (yeni roller)</button></div>`, A);
    }
    const card = c.d.card(c.cfg, c.seed, round, 1);
    const secs = c.d.clock || 180;
    const ck = clockActs(secs);
    view(`${head}<div class="pass"><div class="big">✅</div><h2>Herkes kartını gördü</h2></div>${card.extra || ''}
      <h2>Sayaç</h2>${clockBlock(secs)}
      ${card.reveal ? '<div id="rv"></div><button class="btn ghost wide" data-act="reveal">🔍 Tur bitti — sonucu göster</button>' : ''}
      <button class="btn big wide" data-act="next">Sonraki tur ▶</button>`, Object.assign({}, A, ck.acts, {
      reveal() { if (confirm('Sonuç açıklansın mı?')) $('#rv').innerHTML = card.reveal(); },
    }));
    ck.init();
  };
  render();
}

function narrView(c) {
  let round = getRound(c);
  const render = () => {
    setRound(c, round);
    const roles = vkDeal(c.cfg, c.seed, round);
    const dk = 'dead:' + c.code + ':' + round;
    const dead = new Set(store.get(dk, []));
    const has = id => roles.includes(id);
    const steps = [
      '🌙 <b>"Gece oldu, herkes gözlerini kapatsın."</b>',
      '🧛 <b>"Vampirler uyansın."</b> İlk gece birbirlerini tanısınlar. Kurbanı işaretle seçsinler. → "Vampirler uyusun."',
      has('doktor') && '🩺 <b>"Doktor uyansın, bu gece kimi koruyorsun?"</b> → "Doktor uyusun."',
      has('gozcu') && '👁️ <b>"Gözcü uyansın, kimi merak ediyorsun?"</b> Başparmak yukarı = vampir değil, aşağı = vampir. → "Gözcü uyusun."',
      has('cadi') && '🧪 <b>"Cadı uyansın."</b> Ölecek kişiyi göster. İyileştirme veya zehir kullanacak mı? → "Cadı uyusun."',
      '☀️ <b>"Herkes uyansın."</b> Gece ölen(ler)i açıkla — doktor kurtardıysa kimse ölmez.',
      '🗣️ Tartışma → oylama → en çok oy alan elenir ve rolü açıklanır.' + (has('deli') ? ' <b>Deli asılırsa tek başına kazanır!</b>' : ''),
      has('avci') && '🏹 Avcı ölürse hemen bir kişiyi yanında götürür.',
    ].filter(Boolean);
    const ck = clockActs(180);
    view(`${hdr('📜 Anlatıcı', 'o/' + c.code)}${roundBar(round)}
      <div id="win"></div>
      <div class="stat" id="stat"></div>
      <h2>Oyuncular</h2><p class="hint">Ölen oyuncuya dokunarak işaretle.</p>
      <div class="plist">${roles.map((r, i) => `<button class="p ${dead.has(i) ? 'dead' : ''}" data-act="kill" data-arg="${i}" style="--c:${ROLES[r].color}"><span class="pn">${i + 1}</span><span class="pe">${ROLES[r].emoji}</span><span>${ROLES[r].name}</span></button>`).join('')}</div>
      <h2>Gece sırası</h2><ol class="script">${steps.map(s => `<li>${s}</li>`).join('')}</ol>
      <h2>Gündüz tartışma süresi</h2>${clockBlock(180)}
      <button class="btn ghost wide" data-act="resetdead">↺ Ölüleri sıfırla</button>`, Object.assign({}, ck.acts, {
      prev() { if (round > 1 && confirm('Önceki dağıtıma dönülsün mü?')) { round--; render(); } },
      next() { if (confirm('Yeni oyun başlatılsın mı? Herkesin rolü değişir (oyuncular da Tur numarasını ilerletmeli).')) { round++; render(); } },
      kill(a, b) { const i = +a; if (dead.has(i)) dead.delete(i); else dead.add(i); b.classList.toggle('dead', dead.has(i)); store.set(dk, [...dead]); paint(); },
      resetdead() { dead.clear(); store.set(dk, []); document.querySelectorAll('.p.dead').forEach(x => x.classList.remove('dead')); paint(); },
    }));
    const paint = () => {
      const alive = roles.filter((r, i) => !dead.has(i));
      const av = alive.filter(r => r === 'vampir').length, ao = alive.length - av;
      $('#stat').innerHTML = `<span>🧛 ${av} vampir</span><span>🙂 ${ao} diğer</span><span>💀 ${dead.size} ölü</span>`;
      const w = av === 0 ? '🌞 Köylüler kazandı!' : av >= ao ? '🧛 Vampirler kazandı!' : '';
      $('#win').innerHTML = w ? `<div class="win">${w}</div>` : '';
    };
    paint(); ck.init(); keepAwake();
  };
  render();
}

/* =========================================================
   Takımlı oyunlar: Yasaklı Kelime & Sessiz Sinema
   ========================================================= */
let T = null;
const TG_TITLE = { tabu: '🚫 Yasaklı Kelime', sinema: '🎬 Sessiz Sinema' };
function tgSetup(type) {
  const isT = type === 'tabu';
  const saved = store.get('tg');
  F = { secs: 60, target: isT ? 30 : 20, passes: 3, cats: new Set(SINEMA.map((_, i) => i)) };
  view(`${hdr(TG_TITLE[type])}
    ${saved && saved.type === type && !saved.over ? `<button class="resume" data-act="resume">↩ Yarım kalan oyuna devam et</button>` : ''}
    <div class="rules">${isT
      ? 'Anlatıcı ekrandaki kelimeyi, altındaki <b>yasaklı kelimeleri</b> ve kelimenin kendisini kullanmadan takımına anlatır. Karşı takımdan biri ekranı izler; yasaklı kelime söylenirse <b>Yasak</b> basılır (−1).'
      : 'Anlatıcı kelimeyi <b>hiç konuşmadan</b>, sadece hareketlerle anlatır. Ses çıkarmak, harf göstermek, dudak okutmak yok! Kaç kelime olduğunu parmakla göstermek serbest.'}</div>
    <h2>Takımlar</h2><div id="teams">${['Takım A', 'Takım B'].map(teamInput).join('')}</div>
    <button class="btn ghost" data-act="addteam">+ Takım ekle</button>
    <h2>Tur süresi</h2>${chips('secs', [[45, '45 sn'], [60, '60 sn'], [90, '90 sn'], [120, '2 dk']])}
    <h2>Kazanma puanı</h2>${chips('target', [[10, '10'], [20, '20'], [30, '30'], [50, '50']])}
    ${isT ? `<div class="panel">${stepper('passes', 'Tur başına pas hakkı', 0, 10)}</div>`
      : `<h2>Kategoriler</h2><div class="chips">${SINEMA.map((c, i) => `<button class="chip on" data-act="toggle" data-arg="cats|${i}">${c.emoji} ${c.name}</button>`).join('')}</div>`}
    <button class="btn big wide" data-act="start">Oyunu başlat</button>`, {
    resume() { T = saved; tgReady(); },
    addteam: addTeamInput,
    start() {
      const names = [...document.querySelectorAll('.tin')].map((x, i) => x.value.trim() || 'Takım ' + (i + 1));
      let deck;
      if (isT) deck = TABU.map(s => { const [w, b] = s.split('|'); return { w, ban: b.split(',') }; });
      else {
        if (!F.cats.size) return toast('En az bir kategori seç');
        deck = SINEMA.flatMap((c, i) => (F.cats.has(i) ? c.words.map(w => ({ w, cat: c.emoji + ' ' + c.name })) : []));
      }
      T = { type, teams: names.map(name => ({ name, score: 0 })), secs: F.secs, target: F.target, passes: isT ? F.passes : 99, deck: shuffle(deck), di: 0, turn: 0, over: false };
      store.set('tg', T);
      tgReady();
    },
  });
}
const scoreboard = (S = T) => `<div class="score">${S.teams.map((t, i) => `<div class="${i === S.turn ? 'cur' : ''}" style="--c:${TEAMCOLORS[i]}"><small>${esc(t.name)}</small><b>${t.score}</b></div>`).join('')}</div>${S.target ? `<p class="hint center">Hedef: ${S.target} puan</p>` : ''}`;
const teamInput = (n, i) => `<input class="tin" value="${esc(n)}" maxlength="20" style="--c:${TEAMCOLORS[i]}" aria-label="Takım ${i + 1} adı">`;
const readTeams = () => [...document.querySelectorAll('.tin')].map((x, i) => ({ name: x.value.trim() || 'Takım ' + (i + 1), score: 0 }));
function addTeamInput() { const box = $('#teams'); const n = box.children.length; if (n >= 4) return toast('En fazla 4 takım'); box.insertAdjacentHTML('beforeend', teamInput('Takım ' + 'ABCD'[n], n)); }
function tgReady() {
  view(`${hdr(TG_TITLE[T.type], T.type)}${scoreboard()}
    <div class="ready" style="--c:${TEAMCOLORS[T.turn]}"><small>Sıradaki takım</small><h2>${esc(T.teams[T.turn].name)}</h2>
    <p>${T.type === 'tabu' ? 'Anlatıcı telefonu alsın. Karşı takımdan biri ekranı görebileceği yerde dursun.' : 'Anlatıcı telefonu alsın ve takımının karşısına geçsin.'}</p>
    <button class="btn big wide" data-act="go">▶ Başla · ${T.secs} sn</button></div>
    <button class="btn ghost wide" data-act="end">🏁 Oyunu bitir</button>`, {
    go: tgPlay,
    end() { if (confirm('Oyun bitirilsin mi?')) tgWinner(); },
  });
}
function tgDraw() {
  if (T.di >= T.deck.length) { T.deck = shuffle(T.deck); T.di = 0; }
  return T.deck[T.di++];
}
function tgPlay() {
  const isT = T.type === 'tabu';
  const R = { items: [], passes: T.passes };
  let cur = tgDraw();
  view(`<div class="play">
    <div class="pbar"><div id="bar"></div></div>
    <div class="phead"><span>${esc(T.teams[T.turn].name)}</span><b id="ct" class="ptime"></b><span id="sc" class="pscore">+0</span></div>
    <div id="card" class="tcard"></div>
    <div class="pbtns">${isT ? '<button class="btn red" data-act="taboo">🚫 Yasak</button>' : ''}<button class="btn gray" data-act="pass" id="pb">Pas</button><button class="btn green" data-act="ok">✓ ${isT ? 'Doğru' : 'Bildi'}</button></div>
  </div>`, {
    ok: () => mark('ok'),
    taboo: () => mark('taboo'),
    pass() { if (R.passes <= 0) return toast('Pas hakkın bitti'); R.passes--; mark('pass'); },
  });
  const paint = () => {
    $('#card').innerHTML = isT
      ? `<div class="tw">${esc(cur.w)}</div><ul class="ban">${cur.ban.map(b => `<li>${esc(b)}</li>`).join('')}</ul>`
      : `<div class="tcat">${cur.cat}</div><div class="tw">${esc(cur.w)}</div>`;
    const d = R.items.filter(x => x.r === 'ok').length - R.items.filter(x => x.r === 'taboo').length;
    $('#sc').textContent = (d >= 0 ? '+' : '') + d;
    $('#pb').textContent = isT ? `Pas (${R.passes})` : 'Pas';
  };
  function mark(r) {
    R.items.push({ w: cur.w, r });
    beep(r === 'ok' ? 1046 : r === 'taboo' ? 220 : 440, 0.08, 0.15);
    cur = tgDraw(); paint();
  }
  paint();
  const clk = makeClock(T.secs, $('#ct'), () => { alarm(); store.set('tg', T); tgSummary(R); }, (s, total) => {
    $('#bar').style.width = (s / total) * 100 + '%';
    if (s <= 5 && s > 0) beep(880, 0.06, 0.1);
  });
  clk.start(); keepAwake();
}
const ICON = { ok: '✓', pass: '↷', taboo: '🚫' };
function tgSummary(R) {
  const isT = T.type === 'tabu';
  const order = isT ? ['ok', 'pass', 'taboo'] : ['ok', 'pass'];
  const delta = () => R.items.filter(x => x.r === 'ok').length - R.items.filter(x => x.r === 'taboo').length;
  view(`${hdr(TG_TITLE[T.type], T.type)}<div class="pass"><div class="big">⏰</div><h2>Süre doldu!</h2></div>
    <p class="hint center">Yanlış işaretlenen varsa üstüne dokunarak düzelt.</p>
    <div class="sumlist">${R.items.map((it, i) => `<button class="si ${it.r}" data-act="cyc" data-arg="${i}"><span>${esc(it.w)}</span><b>${ICON[it.r]}</b></button>`).join('') || '<p class="hint center">Hiç kelime geçmedi 😅</p>'}</div>
    <div class="delta">${esc(T.teams[T.turn].name)}: <b id="delta"></b></div>
    <button class="btn big wide" data-act="save">Puanı kaydet ▶</button>`, {
    cyc(a, b) {
      const it = R.items[+a];
      it.r = order[(order.indexOf(it.r) + 1) % order.length];
      b.className = 'si ' + it.r; b.querySelector('b').textContent = ICON[it.r]; paintD();
    },
    save() {
      T.teams[T.turn].score += delta();
      T.turn = (T.turn + 1) % T.teams.length;
      store.set('tg', T);
      if (T.turn === 0 && T.teams.some(t => t.score >= T.target)) tgWinner(); else tgReady();
    },
  });
  const paintD = () => { const d = delta(); $('#delta').textContent = (d >= 0 ? '+' : '') + d + ' puan'; };
  paintD();
}
function tgWinner() {
  T.over = true; store.set('tg', T);
  const sorted = T.teams.map((t, i) => ({ ...t, i })).sort((a, b) => b.score - a.score);
  const tie = sorted.length > 1 && sorted[0].score === sorted[1].score;
  view(`${hdr(TG_TITLE[T.type], T.type)}<div class="pass"><div class="big">${tie ? '🤝' : '🏆'}</div><h2>${tie ? 'Berabere!' : esc(sorted[0].name) + ' kazandı!'}</h2></div>
    <div class="score">${sorted.map(t => `<div style="--c:${TEAMCOLORS[t.i]}"><small>${esc(t.name)}</small><b>${t.score}</b></div>`).join('')}</div>
    <a class="btn big wide" href="#/${T.type}">🔁 Yeni oyun</a><a class="btn ghost wide" href="#/">Ana sayfa</a>`);
  beep(523, 0.15); setTimeout(() => beep(659, 0.15), 150); setTimeout(() => beep(784, 0.3), 300);
}

/* ---------- Takım Kur ---------- */
function splitTool() {
  F = { k: 2 };
  view(`${hdr('🎯 Takım Kur')}
    <p class="hint">Her satıra bir isim yaz (virgülle de ayırabilirsin). İsimler bu telefonda hatırlanır.</p>
    <textarea id="names" rows="8" placeholder="Ali&#10;Zeynep&#10;Can&#10;...">${esc(store.get('names', ''))}</textarea>
    <div class="panel">${stepper('k', 'Takım sayısı', 2, 6)}</div>
    <button class="btn big wide" data-act="mix">🎲 Karıştır</button>
    <div id="out"></div>`, {
    mix() {
      const raw = $('#names').value; store.set('names', raw);
      const names = raw.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
      if (names.length < F.k) return toast(`En az ${F.k} isim gir`);
      const sh = shuffle(names);
      const groups = range(F.k).map(() => []);
      sh.forEach((n, i) => groups[i % F.k].push(n));
      $('#out').innerHTML = groups.map((g, i) => `<div class="teamcard" style="--c:${TEAMCOLORS[i]}"><b>Takım ${i + 1}</b><ul>${g.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>`).join('')
        + `<div class="starter">🎯 Başlayan: <b>${esc(sh[Math.floor(Math.random() * sh.length)])}</b></div>`;
    },
  });
}

/* ---------- Yönlendirme ---------- */
const ROUTES = { '': home, vk: vkSetup, imp: impSetup, tabu: () => tgSetup('tabu'), sinema: () => tgSetup('sinema'), takim: splitTool, o: roomRoute };
function router() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  (ROUTES[parts[0]] || home)(...parts.slice(1));
}
// router() js/main.js içinde, tüm oyun dosyaları yüklendikten sonra çalışır.
