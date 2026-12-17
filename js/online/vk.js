'use strict';
/* =========================================================
   🧛 Vampir Köylü — çevrimiçi, anlatıcıyı uygulama yapar
   Akış: Roller → (Gece → [Cadı] → [Avcı] → Sabah haberleri → Gündüz tartışma
         → Oylama → [Savunma → Son karar] → [Avcı] → Haber) → Gece …
   Gece herkes telefonuna bakar; rolü olmayanlar da şüphelendiği kişiyi
   işaretler, böylece kimin hamle yaptığı anlaşılmaz.
   Motor saf fonksiyonlardan oluşur (test/vk.test.js bunu oynatır).
   ========================================================= */
const VK_SP = ['doktor', 'gozcu', 'avci', 'cadi', 'deli', 'muhtar'];
const VK_CAUSE = { vampir: '🧛 Vampirler öldürdü', zehir: '🧪 Zehirlendi', avci: '🏹 Avcı vurdu', asildi: '⚖️ Köy astı', cikti: '🚪 Oyundan ayrıldı' };
const VK_WIN = {
  koy: { emoji: '🌞', text: 'Köylüler kazandı!', sub: 'Bütün vampirler yok edildi.' },
  vamp: { emoji: '🧛', text: 'Vampirler kazandı!', sub: 'Vampirler köyde çoğunluğu ele geçirdi.' },
  deli: { emoji: '🤪', text: 'Deli kazandı!', sub: 'Köy, Deli\'yi astı. Tam istediği gibi!' },
};
const VK_T = { vote: 60, defense: 30, verdict: 25, hunter: 30 };

/* ---------- Rol dağılımı ---------- */
function vkAuto(n) {
  const v = n <= 6 ? 1 : n <= 10 ? 2 : n <= 15 ? 3 : 4;
  const sp = ['doktor', 'gozcu'];
  if (n >= 6) sp.push('avci');
  if (n >= 8) sp.push('deli');
  if (n >= 9) sp.push('cadi');
  if (n >= 11) sp.push('muhtar');
  return { v, sp };
}
const vkMaxV = n => Math.max(1, Math.floor((n - 1) / 2));
/* rvs: oyuncuların rol oyları [{v:2, doktor:1, deli:-1, …}] */
function vkResolve(cfg, n, rvs) {
  const auto = vkAuto(n);
  let v, sp, score = {};
  if (cfg.mode === 'manual') { v = cfg.v; sp = VK_SP.filter(r => cfg.sp.includes(r)); }
  else if (cfg.mode === 'vote') {
    const vc = {};
    rvs.forEach(x => { if (x && x.v) vc[x.v] = (vc[x.v] || 0) + 1; });
    const best = Object.entries(vc).sort((a, b) => b[1] - a[1]);
    v = best.length && !(best[1] && best[1][1] === best[0][1]) ? +best[0][0] : auto.v;
    VK_SP.forEach(r => { score[r] = rvs.reduce((s, x) => s + ((x && x[r]) || 0), 0); });
    sp = VK_SP.filter(r => score[r] > 0);
  } else { v = auto.v; sp = auto.sp.slice(); }
  v = Math.min(Math.max(1, v), vkMaxV(n));
  // Rol sayısı oyuncu sayısını geçerse en az istenen özel roller düşer
  while (v + sp.length > n) {
    const drop = cfg.mode === 'vote' ? sp.slice().sort((a, b) => score[a] - score[b])[0] : sp[sp.length - 1];
    sp = sp.filter(r => r !== drop);
  }
  return { v, sp };
}

/* ---------- Motor (saf) ---------- */
const vkAlive = g => g.order.filter(id => g.alive[id]);
const vkWho = (g, role) => g.order.find(id => g.roles[id] === role);
function vkWinner(g) {
  const al = vkAlive(g);
  const v = al.filter(id => g.roles[id] === 'vampir').length;
  if (v === 0) return 'koy';
  if (v >= al.length - v) return 'vamp';
  return null;
}
function vkStart(cfg, ids, host, rvs, rand, now) {
  const order = cfg.narr ? ids.filter(id => id !== host) : ids.slice();
  const { v, sp } = vkResolve(cfg, order.length, rvs);
  const list = [...Array(v).fill('vampir'), ...sp];
  while (list.length < order.length) list.push('koylu');
  const deck = shuffle(list, rand);
  const roles = {}, alive = {};
  order.forEach((id, i) => { roles[id] = deck[i]; alive[id] = true; });
  return { gid: now, order: shuffle(order, rand), roles, alive, narr: cfg.narr ? host : null, phase: 'roles', pk: now, dl: 0, day: 0,
    heal: true, poison: true, lastProt: null, mayor: null, priv: {}, log: [], news: null, winner: null, setup: { v, sp } };
}
function vkPhase(g, ph, secs, now) { g.phase = ph; g.pk += 1; g.dl = secs ? now + secs * 1000 : 0; }
function vkKill(g, id, cause, will) { g.alive[id] = false; return { id, c: cause, r: g.roles[id], w: will(id) || '' }; }

/* io = { act(id), will(id), name(id), now, rand, cfg, data(id) } — yeni g döndürür ya da null */
function vkStep(g0, io) {
  const g = clone(g0), now = io.now, cfg = io.cfg;
  const A = id => { const a = io.act(id); return a && a.pk === g.pk ? a : null; };
  const alive = vkAlive(g);
  const expired = g.dl && now >= g.dl;
  let changed = false;

  // Muhtar kendini açıklarsa (gündüz aşamalarında)
  const m = vkWho(g, 'muhtar');
  if (m && g.alive[m] && !g.mayor && ['news', 'day', 'vote', 'defense', 'verdict'].includes(g.phase) && (io.data(m).mx === g.gid)) {
    g.mayor = m; g.log.push(`🎖️ ${io.name(m)} kendini Muhtar olarak açıkladı (oyu 2 sayılır).`); changed = true;
  }

  switch (g.phase) {
    case 'roles':
      if (alive.every(id => A(id)) || expired) { vkNight(g, cfg, now); return g; }
      break;
    case 'night': {
      const need = alive.filter(id => ['vampir', 'doktor', 'gozcu'].includes(g.roles[id]));
      if (need.every(id => A(id) && A(id).t) || expired) { vkResolveNight(g, io, A); return g; }
      break;
    }
    case 'witch': {
      const c = vkWho(g, 'cadi');
      if ((A(c) && A(c).done) || expired) { vkFinishNight(g, io, A(c)); return g; }
      break;
    }
    case 'hunter': {
      const h = g.hunter;
      if ((A(h) && A(h).t) || expired) {
        const t = A(h) && A(h).t;
        const items = g.pend.items;
        if (t && t !== 'none' && g.alive[t]) items.push(vkKill(g, t, 'avci', io.will));
        if (items.length) g.log.push(`🏹 Avcı ${io.name(h)} ${t && t !== 'none' && items[items.length - 1].id === t ? io.name(t) + ' adlı kişiyi vurdu.' : 'kimseyi vurmadı.'}`);
        g.hunter = null;
        vkNews(g, items, g.pend.title, g.pend.next, now, g.pend.extra);
        return g;
      }
      break;
    }
    case 'day': {
      const skip = alive.filter(id => A(id) && A(id).skip).length;
      if (skip > alive.length / 2 || expired) { vkPhase(g, 'vote', VK_T.vote, now); return g; }
      break;
    }
    case 'vote': {
      if (alive.every(id => A(id) && A(id).t) || expired) { vkTally(g, io, A); return g; }
      break;
    }
    case 'defense':
      if (expired) { vkPhase(g, 'verdict', VK_T.verdict, now); return g; }
      break;
    case 'verdict': {
      const el = alive.filter(id => id !== g.accused);
      if (el.every(id => A(id) && A(id).v) || expired) {
        const w = id => (g.mayor === id ? 2 : 1);
        const y = el.filter(id => A(id) && A(id).v === 'y').reduce((s, id) => s + w(id), 0);
        const n = el.filter(id => A(id) && A(id).v === 'n').reduce((s, id) => s + w(id), 0);
        g.verdictVotes = Object.fromEntries(el.map(id => [id, (A(id) && A(id).v) || '-']));
        if (y > n) vkLynch(g, io, g.accused, { y, n });
        else { g.log.push(`🕊️ Gün ${g.day}: ${io.name(g.accused)} bağışlandı (${y} asılsın / ${n} bağışlansın).`); vkNews(g, [], 'Köy affetti', 'night', now, { spared: g.accused, y, n }); }
        return g;
      }
      break;
    }
    default:
  }
  return changed ? g : null;
}
function vkNight(g, cfg, now) { g.day += 1; g.night = null; vkPhase(g, 'night', cfg.nt, now); }
function vkResolveNight(g, io, A) {
  const alive = vkAlive(g);
  const vamps = alive.filter(id => g.roles[id] === 'vampir');
  const ok = t => t && g.alive[t] && g.roles[t] !== 'vampir';
  const tally = {};
  vamps.forEach(v => { const t = A(v) && A(v).t; if (ok(t)) tally[t] = (tally[t] || 0) + 1; });
  const max = Math.max(0, ...Object.values(tally));
  const top = Object.keys(tally).filter(t => tally[t] === max);
  const target = top.length ? top[Math.floor(io.rand() * top.length)] : null;
  const doc = alive.find(id => g.roles[id] === 'doktor');
  const prot = doc && A(doc) && g.alive[A(doc).t] && A(doc).t !== g.lastProt ? A(doc).t : null;
  g.lastProt = prot;
  const gz = alive.find(id => g.roles[id] === 'gozcu');
  if (gz && A(gz) && A(gz).t && g.alive[A(gz).t]) {
    const t = A(gz).t;
    (g.priv[gz] = g.priv[gz] || []).push({ d: g.day, t, vamp: g.roles[t] === 'vampir' });
  }
  g.night = { target, prot, victim: target && target !== prot ? target : null };
  const c = alive.find(id => g.roles[id] === 'cadi');
  if (c && (g.heal || g.poison)) vkPhase(g, 'witch', io.cfg.nt, io.now);
  else vkFinishNight(g, io, null);
}
function vkFinishNight(g, io, w) {
  const items = [];
  let victim = g.night.victim;
  if (w && w.heal && g.heal && victim) { victim = null; g.heal = false; }
  if (victim) items.push(vkKill(g, victim, 'vampir', io.will));
  if (w && w.p && g.poison && g.alive[w.p]) { items.push(vkKill(g, w.p, 'zehir', io.will)); g.poison = false; }
  if (!items.length) g.log.push(`🌅 Gece ${g.day}: kimse ölmedi.`);
  else g.log.push(`🌙 Gece ${g.day}: ${items.map(x => io.name(x.id)).join(', ')} öldü.`);
  vkAfterDeaths(g, io, items, `☀️ Sabah oldu · Gün ${g.day}`, 'day', null);
}
function vkAfterDeaths(g, io, items, title, next, extra) {
  const h = items.find(x => x.r === 'avci');
  if (h && !vkWinner(g) && !g.winner) {
    g.hunter = h.id; g.pend = { items, title, next, extra };
    vkPhase(g, 'hunter', VK_T.hunter, io.now);
  } else vkNews(g, items, title, next, io.now, extra);
}
function vkNews(g, items, title, next, now, extra) {
  g.news = { title, items, next, extra: extra || null, day: g.day };
  g.pend = null;
  const w = g.winner || vkWinner(g);
  if (w) { g.winner = w; vkPhase(g, 'over', 0, now); }
  else vkPhase(g, 'news', 0, now);
}
function vkTally(g, io, A) {
  const alive = vkAlive(g);
  const w = id => (g.mayor === id ? 2 : 1);
  const cnt = {}; let pas = 0;
  const votes = {};
  alive.forEach(id => {
    const t = A(id) && A(id).t; votes[id] = t || '-';
    if (t === 'pas') pas += w(id);
    else if (t && g.alive[t]) cnt[t] = (cnt[t] || 0) + w(id);
  });
  g.votes = votes;
  const max = Math.max(0, ...Object.values(cnt));
  const top = Object.keys(cnt).filter(t => cnt[t] === max);
  if (!max || top.length > 1 || pas >= max) {
    const why = !max ? 'kimse oy vermedi' : top.length > 1 ? 'oylar eşit' : 'çoğunluk pas dedi';
    g.log.push(`🗳️ Gün ${g.day}: kimse asılmadı (${why}).`);
    vkNews(g, [], 'Kimse asılmadı', 'night', io.now, { why, votes });
    return;
  }
  g.accused = top[0];
  if (io.cfg.trial) vkPhase(g, 'defense', VK_T.defense, io.now);
  else vkLynch(g, io, top[0], { votes });
}
function vkLynch(g, io, id, extra) {
  const item = vkKill(g, id, 'asildi', io.will);
  g.log.push(`⚖️ Gün ${g.day}: ${io.name(id)} asıldı${io.cfg.reveal ? ' (' + ROLES[item.r].name + ')' : ''}.`);
  if (item.r === 'deli') g.winner = 'deli';
  vkAfterDeaths(g, io, [item], '⚖️ Köyün kararı', 'night', extra);
}

/* Oyundan ayrılan oyuncu: ölü sayılır; o an beklenen kişiyse oyun takılmasın */
function vkRemove(g, id, cfg, now) {
  if (!g.alive[id] || g.phase === 'over') return null;
  g.alive[id] = false;
  g.log.push(`🚪 ${pname(id)} oyundan ayrıldı${cfg.reveal ? ` (${ROLES[g.roles[id]].name})` : ''}.`);
  const w = vkWinner(g);
  if (w) { g.winner = w; g.news = { title: 'Oyun bitti', items: [], next: 'night', extra: null, day: g.day }; vkPhase(g, 'over', 0, now); return g; }
  if (['defense', 'verdict'].includes(g.phase) && g.accused === id) {
    g.log.push(`🗳️ Gün ${g.day}: sanık ayrıldığı için kimse asılmadı.`);
    vkNews(g, [], 'Kimse asılmadı', 'night', now, { why: 'sanık oyundan ayrıldı' });
  } else if (g.phase === 'hunter' && g.hunter === id) g.dl = now;            // atış yapılmadan devam
  else if (g.phase === 'witch' && g.roles[id] === 'cadi') g.dl = now;
  return g;
}

/* ---------- Arayüz ---------- */
const vkIO = ctx => ({
  act: ctx.act, data: ctx.data, now: ctx.now, cfg: ctx.cfg, rand: Math.random, name: pname,
  will: id => { const w = ctx.data(id).will; return w && w.g === ctx.g.gid ? w.t : ''; },
});
const vkRoleOf = (ctx, id = ctx.me) => ROLES[ctx.g.roles[id]];
const vkShowRole = (g, id, cfg) => !g.alive[id] && (cfg.reveal || g.phase === 'over');

function vkCardHtml(ctx) {
  const g = ctx.g, R = vkRoleOf(ctx);
  let mates = '';
  if (R.id === 'vampir') {
    const m = g.order.filter(id => g.roles[id] === 'vampir' && id !== ctx.me);
    mates = `<div class="mates">${m.length ? `Diğer vampir${m.length > 1 ? 'ler' : ''}: <b>${m.map(nm).join(', ')}</b>` : 'Tek vampir sensin.'}</div>`;
  }
  return `<div class="card" style="--c:${R.color}"><div class="big">${R.emoji}</div><h3>${R.name}</h3><div class="team">Takım: ${R.team}</div><p>${R.desc}</p>${mates}</div>`;
}

ONLINE.vk = {
  notebook: ctx => vkNotebook(ctx),
  defaults: () => ({ mode: 'auto', v: 2, sp: ['doktor', 'gozcu', 'avci'], nt: 60, dt: 180, reveal: true, trial: true, narr: false, voice: true }),
  nPlayers: ctx => ctx.players.length - (ctx.cfg.narr ? 1 : 0),
  check(ctx) {
    const n = this.nPlayers(ctx);
    if (n < 4) return `En az 4 oyuncu gerekli (şu an ${n}${ctx.cfg.narr ? ', anlatıcı hariç' : ''}).`;
    return '';
  },
  rvs: ctx => ctx.players.map(p => (p.data || {}).rv || null),
  setup(ctx) {
    const R = ctx.R, cfg = ctx.cfg, host = ctx.isHost, n = Math.max(this.nPlayers(ctx), 4);
    const res = vkResolve(cfg, n, this.rvs(ctx));
    const k = n - res.v - res.sp.length;
    const mine = (R.mine || {}).rv || {};
    const yes = r => ctx.players.filter(p => ((p.data || {}).rv || {})[r] === 1).length;
    const no = r => ctx.players.filter(p => ((p.data || {}).rv || {})[r] === -1).length;
    const vVotes = x => ctx.players.filter(p => ((p.data || {}).rv || {}).v === x).length;
    let roleUi = '';
    if (cfg.mode === 'vote') {
      roleUi = `<p class="hint">Herkes oy versin: 👍 fazlaysa rol oyuna girer. Vampir sayısında en çok oy alan geçerli (eşitlikte otomatik).</p>
        <div class="lbl">🧛 Vampir sayısı</div><div class="chips">${range(vkMaxV(n)).map(i => i + 1).map(x => `<button class="chip ${mine.v === x ? 'on' : ''}" data-act="rvv" data-arg="${x}">${x}${vVotes(x) ? ` · ${vVotes(x)} oy` : ''}</button>`).join('')}</div>
        <div class="rvlist">${VK_SP.map(r => `<div class="rv"><span>${ROLES[r].emoji} <b>${ROLES[r].name}</b><small>${ROLES[r].short}</small></span>
          <button class="chip ${mine[r] === 1 ? 'on' : ''}" data-act="rvr" data-arg="${r}|1">👍 ${yes(r)}</button><button class="chip ${mine[r] === -1 ? 'on red' : ''}" data-act="rvr" data-arg="${r}|-1">👎 ${no(r)}</button></div>`).join('')}</div>`;
    } else if (cfg.mode === 'manual') {
      roleUi = host ? `<div class="lbl">🧛 Vampir sayısı</div>${cfgChips(ctx, 'v', range(vkMaxV(n)).map(i => [i + 1, String(i + 1)]))}
        <div class="roles">${VK_SP.map(r => `<button class="rolechip ${cfg.sp.includes(r) ? 'on' : ''}" data-act="sptog" data-arg="${r}" style="--c:${ROLES[r].color}"><span>${ROLES[r].emoji}</span><b>${ROLES[r].name}</b><small>${ROLES[r].short}</small></button>`).join('')}</div>`
        : '<p class="hint">Rolleri yönetici seçiyor.</p>';
    }
    return {
      html: `<h2>Roller nasıl belirlensin?</h2>${cfgChips(ctx, 'mode', [['auto', '🤖 Otomatik'], ['vote', '🗳️ Oylayalım'], ['manual', '✋ Yönetici seçsin']])}
        ${roleUi}
        <div class="sum"><b>${n} oyuncu:</b> ${res.v} 🧛 Vampir${res.sp.map(r => ` · ${ROLES[r].emoji} ${ROLES[r].name}`).join('')} · ${k} 🧑‍🌾 Köylü</div>
        <details class="rules"><summary>Rollerin açıklaması</summary>${['vampir', 'koylu', ...VK_SP].map(r => `<p><b>${ROLES[r].emoji} ${ROLES[r].name}</b> · ${ROLES[r].desc}</p>`).join('')}</details>
        <h2>Ayarlar</h2>
        <div class="lbl">🌙 Gece süresi</div>${cfgChips(ctx, 'nt', [[45, '45 sn'], [60, '60 sn'], [90, '90 sn']])}
        <div class="lbl">☀️ Tartışma süresi</div>${cfgChips(ctx, 'dt', [[120, '2 dk'], [180, '3 dk'], [300, '5 dk'], [480, '8 dk']])}
        <div class="lbl">⚖️ Asmadan önce savunma + son karar</div>${cfgChips(ctx, 'trial', [[true, 'Açık'], [false, 'Kapalı (direkt as)']])}
        <div class="lbl">💀 Ölenin rolü açıklansın</div>${cfgChips(ctx, 'reveal', [[true, 'Evet'], [false, 'Hayır (gizli)']])}
        <div class="lbl">📜 Yönetici</div>${cfgChips(ctx, 'narr', [[false, 'O da oynasın'], [true, 'Anlatıcı olsun (oynamaz, her şeyi görür)']])}
        <div class="lbl">🔊 Sesli anlatım (yöneticinin telefonu okur)</div>${cfgChips(ctx, 'voice', [[true, 'Açık'], [false, 'Kapalı']])}`,
      acts: Object.assign(cfgAct(R), {
        rvv: a => R.setMine({ rv: Object.assign({}, mine, { v: +a }) }),
        rvr(a) { const [r, v] = a.split('|'); R.setMine({ rv: Object.assign({}, mine, { [r]: mine[r] === +v ? 0 : +v }) }); },
        sptog(a) { const sp = cfg.sp.includes(a) ? cfg.sp.filter(x => x !== a) : [...cfg.sp, a]; setCfg(R, { sp }); },
      }),
    };
  },
  start(ctx, rand) { return vkStart(ctx.cfg, ctx.ids, ctx.S.host, this.rvs(ctx), rand, Date.now()); },
  host(ctx) { return vkStep(ctx.g, vkIO(ctx)); },
  spectate: ctx => ctx.g.narr === ctx.me,
  view(ctx) { return vkView(ctx); },
};

/* ---------- Oyun ekranları ---------- */
let vkSpoken = 0;
function vkView(ctx) {
  const g = ctx.g, me = ctx.me, R = ctx.R, cfg = ctx.cfg;
  const narr = g.narr === me;
  const inGame = g.order.includes(me);
  const alive = inGame && g.alive[me];
  const role = inGame ? g.roles[me] : null;
  const A = ctx.myAct() || {};
  const al = vkAlive(g);
  const isNight = ['night', 'witch'].includes(g.phase) || (g.phase === 'hunter' && g.pend && g.pend.next === 'day');
  const banner = g.phase === 'roles' ? '🎭 Roller dağıtıldı'
    : g.phase === 'over' ? '🏁 Oyun bitti'
    : isNight ? `🌙 Gece ${g.day}` : `☀️ Gün ${g.day}`;
  const top = `<div class="vkbar ${isNight ? 'night' : ''}"><b>${banner}</b>${countdown(g.dl)}
    <span>${inGame && g.phase !== 'over' ? `<button class="chip" data-act="myrole">🎭 Rolüm</button>` : ''}</span></div>`;
  const acts = {
    myrole: () => modal(vkCardHtml(ctx) + '<button class="btn wide" data-m="x">Kapat</button>', (b, c) => c()),
    pick: t => ctx.send({ t }),
    tag(id) { setTag(id, nextTag(myTag(id))); R.lastHtml = ''; R.render(); },
    next: () => ctx.update(gg => {
      if (gg.phase !== 'news') return false;
      if (gg.news.next === 'day') vkPhase(gg, 'day', cfg.dt, Date.now()); else vkNight(gg, cfg, Date.now());
    }),
    endphase: () => { if (confirm('Bu aşama şimdi bitsin mi? (Hamle yapmayanlar boş geçer)')) ctx.update(gg => { gg.dl = Date.now(); }); },
    addtime: () => ctx.update(gg => { gg.dl = Math.max(gg.dl, Date.now()) + 60000; }),
    toVote: () => ctx.update(gg => { if (gg.phase !== 'day') return false; vkPhase(gg, 'vote', VK_T.vote, Date.now()); }),
    remove: () => vkRemoveDialog(ctx),
  };
  let body = '';
  const players = vkPlayers(ctx, narr);

  if (g.phase === 'roles') {
    body = inGame ? `<div class="flip ${FLIP ? 'open' : ''}" data-act="flip"><div class="inner"><div class="face back"><div class="big">👆</div><b>Rolünü görmek için dokun</b><small>Etrafındakiler bakmasın · tekrar dokununca kapanır</small></div>
      <div class="face front" style="--c:${ROLES[role].color}">${vkCardHtml(ctx).replace(/^<div class="card"[^>]*>|<\/div>$/g, '')}</div></div></div>
      <button class="btn big wide ${A.ok ? 'green' : ''}" data-act="ok">${A.ok ? '✅ Hazırsın, diğerleri bekleniyor' : 'Rolümü gördüm ✓'}</button>
      <p class="hint center">Üstteki <b>📝 Defter</b>'de son mektubunu yazabilirsin: öldüğünde herkese okunur.</p>` : '';
    body += `<p class="hint center">${g.order.filter(id => ctx.act(id)).length}/${g.order.length} kişi hazır</p>`;
    acts.ok = () => ctx.send({ ok: 1 });
  } else if (g.phase === 'night') {
    body = vkNightView(ctx, alive, role, A);
  } else if (g.phase === 'witch') {
    if (alive && role === 'cadi') {
      const v = g.night.victim;
      body = `<div class="act"><h3>🧪 Cadı sırası</h3><p>${v ? `Vampirler bu gece <b>${nm(v)}</b> kişisini öldürmek üzere.` : 'Bu gece vampirlerin kurbanı ölmeyecek gibi görünüyor.'}</p>
        ${g.heal && v ? `<button class="btn wide ${A.heal ? 'green' : 'ghost'}" data-act="wheal">💚 İyileştirme iksiri${A.heal ? ' ✓' : ''} <small>(tek kullanımlık)</small></button>` : ''}
        ${g.poison ? `<div class="lbl">☠️ Zehir iksiri ${A.p ? '→ <b>' + nm(A.p) + '</b>' : '(tek kullanımlık)'}</div>${pickList(al.filter(id => id !== me), { sel: A.p, act: 'wpoison', extra: [{ id: '', label: '🚫 Zehir kullanma' }] })}` : ''}
        <button class="btn big wide" data-act="wdone">${A.done ? '✓ Onaylandı (değiştirebilirsin)' : 'Onayla'}</button></div>`;
      acts.wheal = () => ctx.send({ heal: !A.heal, p: A.p || null, done: false });
      acts.wpoison = t => ctx.send({ heal: !!A.heal, p: t || null, done: false });
      acts.wdone = () => ctx.send({ heal: !!A.heal, p: A.p || null, done: true });
    } else body = vkDummy(ctx, alive, 'Gecenin son hamleleri yapılıyor…');
  } else if (g.phase === 'hunter') {
    if (g.hunter === me) {
      body = `<div class="act"><h3>🏹 Vuruldun!</h3><p>Ölmeden önce yanında birini götürebilirsin. Kimi seçiyorsun?</p>
        ${pickList(al, { sel: A.t, act: 'pick', extra: [{ id: 'none', label: '🚫 Kimseyi vurma' }] })}</div>`;
    } else body = `<div class="pass"><div class="big">🏹</div><h2>Avcı nişan alıyor…</h2><p>${g.pend.next === 'day' ? 'Gece biri öldü ve' : 'Asılan kişi'} Avcı çıktı! Yanında birini götürebilir.</p></div>`;
  } else if (g.phase === 'news' || g.phase === 'over') {
    body = vkNewsView(ctx);
    if (g.phase === 'news') body += ctx.isHost ? `<div class="sticky"><button class="btn big wide" data-act="next">${g.news.next === 'day' ? '☀️ Tartışmaya başla' : '🌙 Geceye geç'}</button></div>` : '<p class="hint center">Yönetici devam ettirecek.</p>';
  } else if (g.phase === 'day') {
    const sk = al.filter(id => ctx.act(id) && ctx.act(id).skip).length;
    body = `<div class="act"><h3>🗣️ Tartışma</h3><p>Kim şüpheli? Konuşun, sorgulayın. Süre bitince oylama başlar.</p>
      ${alive ? `<button class="btn ghost wide ${A.skip ? 'on' : ''}" data-act="skip">${A.skip ? '✓ ' : ''}⏩ Oylamaya geçelim <small>${sk}/${al.length} · yarıdan fazlası isterse</small></button>` : ''}
      ${alive && role === 'muhtar' && !g.mayor ? '<button class="btn ghost wide" data-act="mayor">🎖️ Muhtar olduğumu açıkla <small>oyun 2 sayılır ama herkes seni bilir</small></button>' : ''}
      ${ctx.isHost ? '<div class="row2"><button class="btn ghost" data-act="toVote">🗳️ Şimdi oyla</button><button class="btn ghost" data-act="addtime">+1 dk</button></div>' : ''}</div>`;
    acts.skip = () => ctx.send({ skip: !A.skip });
    acts.mayor = () => { if (confirm('Herkese Muhtar olduğunu açıklayacaksın. Emin misin?')) R.setMine({ mx: g.gid }); };
  } else if (g.phase === 'vote') {
    const voters = t => al.filter(id => ctx.act(id) && ctx.act(id).t === t);
    const done = al.filter(id => ctx.act(id) && ctx.act(id).t).length;
    body = `<div class="act"><h3>🗳️ Oylama</h3><p>${alive ? 'Kim asılsın? Oylar herkese açıktır, değiştirebilirsin.' : 'Ölüler oy veremez.'} <b>${done}/${al.length}</b> oy verdi.</p>
      ${pickList(al, { sel: A.t, act: alive ? 'pick' : 'nop', disabled: id => !alive || id === me, note: id => voters(id).map(v => nm(v) + (g.mayor === v ? '×2' : '')).join(', '), extra: [{ id: 'pas', label: `🤷 Pas (kimse asılmasın) <small class="pnote">${voters('pas').map(nm).join(', ')}</small>` }] })}</div>`;
    if (alive && role === 'muhtar' && !g.mayor) body += '<button class="btn ghost wide" data-act="mayor">🎖️ Muhtar olduğumu açıkla <small>oyun 2 sayılır</small></button>';
    acts.mayor = () => { if (confirm('Herkese Muhtar olduğunu açıklayacaksın. Emin misin?')) R.setMine({ mx: g.gid }); };
    if (!alive) acts.pick = () => {};
  } else if (g.phase === 'defense') {
    body = `<div class="pass"><div class="big">⚖️</div><small>Savunma</small><h2>${nm(g.accused)}</h2><p>${g.accused === me ? 'Söz sende! Kendini savun.' : 'En çok oyu aldı. Savunmasını dinleyin.'}</p></div>
      ${ctx.isHost ? '<button class="btn ghost wide" data-act="endphase">⏭ Son karara geç</button>' : ''}`;
  } else if (g.phase === 'verdict') {
    const ys = al.filter(id => ctx.act(id) && ctx.act(id).v === 'y'), ns = al.filter(id => ctx.act(id) && ctx.act(id).v === 'n');
    const can = alive && me !== g.accused;
    body = `<div class="act"><h3>⚖️ Son karar</h3><p><b>${nm(g.accused)}</b> asılsın mı?</p>
      <div class="row2"><button class="btn ${A.v === 'y' ? 'red' : 'ghost'}" ${can ? '' : 'disabled'} data-act="vy">👍 Asılsın · ${ys.length}</button><button class="btn ${A.v === 'n' ? 'green' : 'ghost'}" ${can ? '' : 'disabled'} data-act="vn">👎 Bağışlansın · ${ns.length}</button></div>
      <p class="hint">Asılsın: ${ys.map(nm).join(', ') || '—'}<br>Bağışlansın: ${ns.map(nm).join(', ') || '—'}</p>
      ${me === g.accused ? '<p>Kaderin oylanıyor…</p>' : ''}</div>`;
    acts.vy = () => ctx.send({ v: 'y' }); acts.vn = () => ctx.send({ v: 'n' });
  }
  if (inGame && !alive && g.phase !== 'over') body = `<div class="deadnote">💀 Öldün. Artık konuşamazsın ama izlemeye devam et.</div>` + body;
  const hostTools = ctx.isHost && g.phase !== 'over' ? `<details class="hostmenu"><summary>👑 Anlatıcı araçları</summary>
      ${g.dl ? '<button class="btn ghost wide" data-act="endphase">⏭ Bu aşamayı şimdi bitir</button><button class="btn ghost wide" data-act="addtime">⏱ +1 dakika</button>' : ''}
      <button class="btn ghost wide" data-act="remove">🚪 Ayrılan birini oyundan çıkar</button></details>` : '';
  return {
    html: top + (narr ? vkGodView(ctx) : '') + body + players + vkLog(ctx) + hostTools + (g.phase === 'over' ? overButtons(R) : ''),
    acts,
    after() { vkVoice(ctx); },
  };
}

function vkNightView(ctx, alive, role, A) {
  const g = ctx.g, me = ctx.me, al = vkAlive(ctx.g);
  if (!alive) return vkDummy(ctx, false, '');
  if (role === 'vampir') {
    const mates = al.filter(id => g.roles[id] === 'vampir');
    const by = t => mates.filter(v => ctx.act(v) && ctx.act(v).t === t);
    return `<div class="act"><h3>🧛 Kurbanını seç</h3><p>${mates.length > 1 ? 'Diğer vampirlerin seçimlerini görüyorsun. En çok seçilen ölür (eşitlikte rastgele).' : 'Bu gece kimi avlıyorsun?'}</p>
      ${pickList(al.filter(id => g.roles[id] !== 'vampir'), { sel: A.t, act: 'pick', note: id => by(id).map(v => '🧛 ' + nm(v)).join(', ') })}</div>`;
  }
  if (role === 'doktor') {
    return `<div class="act"><h3>🩺 Kimi koruyorsun?</h3><p>Koruduğun kişi bu gece vampirlerden kurtulur.${g.lastProt ? ` Dün gece <b>${nm(g.lastProt)}</b> kişisini korudun; bu gece onu koruyamazsın.` : ''}</p>
      ${pickList(al, { sel: A.t, act: 'pick', disabled: id => id === g.lastProt })}</div>`;
  }
  if (role === 'gozcu') {
    return `<div class="act"><h3>👁️ Kimi merak ediyorsun?</h3><p>Seçtiğin kişinin vampir olup olmadığını sabah öğreneceksin.</p>
      ${pickList(al.filter(id => id !== me), { sel: A.t, act: 'pick' })}${vkSeerNotes(ctx)}</div>`;
  }
  return vkDummy(ctx, true, role === 'cadi' ? 'Sıran gecenin sonunda gelecek.' : '');
}
function vkDummy(ctx, alive, msg) {
  const g = ctx.g, al = vkAlive(g);
  if (!alive) return `<div class="pass"><div class="big">🌙</div><h2>Gece</h2><p>Köy uyuyor…</p></div>`;
  return `<div class="act"><h3>🌙 Gece</h3><p>${msg ? msg + ' ' : ''}Herkes telefonuna bakıyor, kimse başkasının ekranına bakmasın. Bu arada şüphelerini işaretle: isme dokundukça <i>Güvenilir → Şüpheli → Kötü taraf</i> diye değişir. Sadece sen görürsün.</p>
    ${pickList(al.filter(id => id !== ctx.me), { act: 'tag', note: id => tagPill(myTag(id)) })}</div>`;
}
function vkSeerNotes(ctx) {
  const list = ctx.g.priv[ctx.me] || [];
  return list.length ? `<div class="mates">${list.map(x => `Gece ${x.d}: <b>${nm(x.t)}</b> → ${x.vamp ? '🧛 VAMPİR' : '🙂 vampir değil'}`).join('<br>')}</div>` : '';
}
function vkNewsView(ctx) {
  const g = ctx.g, n = g.news, cfg = ctx.cfg;
  let html = '';
  if (g.phase === 'over') {
    const W = VK_WIN[g.winner];
    html += `<div class="win">${W.emoji} ${W.text}<small>${W.sub}</small></div>`;
  }
  if (n) {
    html += `<h2>${n.title}</h2>`;
    if (!n.items.length && n.next === 'day') html += '<div class="news ok">🌅 Bu gece kimse ölmedi!</div>';
    if (n.extra && n.extra.why) html += `<div class="news">🤷 Kimse asılmadı: ${n.extra.why}.</div>`;
    if (n.extra && n.extra.spared) html += `<div class="news ok">🕊️ <b>${nm(n.extra.spared)}</b> bağışlandı (${n.extra.y} asılsın / ${n.extra.n} bağışlansın).</div>`;
    n.items.forEach(x => {
      const R = ROLES[x.r];
      const show = cfg.reveal || g.phase === 'over';
      html += `<div class="news dead" style="--c:${show ? R.color : '#666'}"><div class="nh">${av(x.id, 'lg dead')} <b>${nm(x.id)}</b> ${show ? `<span class="rtag">${R.emoji} ${R.name}</span>` : '<span class="rtag">rolü gizli</span>'}</div>
        <small>${VK_CAUSE[x.c]}</small>
        <div class="letter">${x.w ? `✉️ <i>Mektubu:</i><br>${esc(x.w).replace(/\n/g, '<br>')}` : '<i>Mektup bırakmadı.</i>'}</div></div>`;
    });
    const votes = (n.extra && n.extra.votes) || (g.news.items.length && g.news.title.includes('Köyün') ? g.votes : null);
    if (votes) html += `<details class="rules"><summary>Kim kime oy verdi?</summary>${Object.entries(votes).map(([v, t]) => `${nm(v)} → ${t === 'pas' ? 'Pas' : t === '-' ? '—' : nm(t)}`).join('<br>')}</details>`;
  }
  if (g.phase === 'news' && g.roles[ctx.me] === 'gozcu' && g.alive[ctx.me]) html += vkSeerNotes(ctx);
  if (g.phase === 'over') {
    html += `<h2>Roller</h2><div class="plist">${g.order.map(id => { const R = ROLES[g.roles[id]]; return `<div class="p ${g.alive[id] ? '' : 'dead'}" style="--c:${R.color}"><span class="pe">${av(id, 'lg')}<i class="rb">${R.emoji}</i></span><span>${nm(id)}<br><small>${R.name}</small></span></div>`; }).join('')}</div>`;
  }
  return html;
}
function vkPlayers(ctx, narr) {
  const g = ctx.g, cfg = ctx.cfg;
  if (g.phase === 'over') return '';
  return `<h2>Köy · ${vkAlive(g).length} hayatta</h2><div class="plist">${g.order.map(id => {
    const R = ROLES[g.roles[id]];
    const show = narr || vkShowRole(g, id, cfg); // kendi rolün bile listede görünmez: yandaki ekrana bakmasın
    return `<div class="p ${g.alive[id] ? '' : 'dead'}" style="--c:${show ? R.color : 'var(--line)'}"><span class="pe">${av(id, 'lg')}${show ? `<i class="rb">${R.emoji}</i>` : ''}${g.alive[id] ? '' : '<i class="db">💀</i>'}</span><span>${nm(id)}${g.mayor === id ? ' 🎖️' : ''}${id === ctx.me ? ' <small>(sen)</small>' : ''}${!g.alive[id] && !show ? '<br><small>rolü gizli</small>' : show ? `<br><small>${R.name}</small>` : ''}${id !== ctx.me && g.alive[id] && myTag(id) ? `<br>${tagPill(myTag(id))}` : ''}</span></div>`;
  }).join('')}</div>`;
}
function vkLog(ctx) {
  const L = ctx.g.log;
  return L.length ? `<details class="rules"><summary>📜 Olaylar (${L.length})</summary>${L.map(esc).join('<br>')}</details>` : '';
}
function vkGodView(ctx) {
  const g = ctx.g, al = vkAlive(g);
  const a = id => ctx.act(id);
  let s = '';
  if (g.phase === 'night') {
    s = al.filter(id => ['vampir', 'doktor', 'gozcu'].includes(g.roles[id])).map(id => `${ROLES[g.roles[id]].emoji} ${nm(id)} → ${a(id) && a(id).t ? nm(a(id).t) : '⏳'}`).join('<br>');
  } else if (g.phase === 'witch') {
    const c = vkWho(g, 'cadi'); const x = a(c);
    s = `Kurban: ${g.night.victim ? nm(g.night.victim) : 'yok'} · 🧪 ${x ? `${x.heal ? 'iyileştir ' : ''}${x.p ? 'zehir→' + nm(x.p) : ''}${x.done ? ' ✓' : ' ⏳'}` : '⏳'}`;
  }
  return `<div class="god"><b>📜 Anlatıcı görünümü</b>${s ? '<br>' + s : ''}<br><small>İksirler: ${g.heal ? '💚' : '—'} ${g.poison ? '☠️' : '—'} · Doktor dün: ${g.lastProt ? nm(g.lastProt) : '—'}</small></div>`;
}
/* Defterin en üstündeki "Son mektubum" bölümü (Town of Salem tarzı) */
function vkNotebook(ctx) {
  const R = ctx.R, g = ctx.g;
  if (!g.roles || !g.roles[ctx.me] || g.phase === 'over') return null;
  const cur = ((R.mine || {}).will || {});
  const txt = cur.g === g.gid ? cur.t : '';
  if (!g.alive[ctx.me]) return { html: `<div class="nbsec will"><b>✉️ Son mektubun</b><small>Öldün; mektubun herkese okundu.</small></div>${txt ? `<div class="letter">${esc(txt).replace(/\n/g, '<br>')}</div>` : ''}` };
  let h;
  const save = m => { clearTimeout(h); const t = m.el.querySelector('#willt'); if (t) R.setMine({ will: { g: g.gid, t: t.value.slice(0, 400) } }); };
  return {
    html: `<div class="nbsec will"><b>✉️ Son mektubum</b><small>Öldüğünde <u>herkese okunur</u>. Rolünü, kimi koruduğunu, şüphelerini yaz.</small></div>
      <textarea id="willt" class="willt" rows="4" maxlength="400" placeholder="Ben Doktor'um. Gece 1 Ayşe'yi korudum…">${esc(txt)}</textarea>`,
    bind: m => m.el.querySelector('#willt').addEventListener('input', () => { clearTimeout(h); h = setTimeout(() => save(m), 800); }),
    save,
  };
}
function vkRemoveDialog(ctx) {
  const g = ctx.g;
  modal(`<h3>Oyundan çıkar</h3><p class="hint">Oyunu bırakmak zorunda kalan biri ölü sayılır${ctx.cfg.reveal ? ', rolü açıklanır' : ''}. Mektubu okunmaz.</p>${vkAlive(g).map(id => `<button class="btn ghost wide" data-m="r" data-id="${id}">${nm(id)}</button>`).join('')}`, (b, close) => {
    if (b.dataset.m !== 'r') return;
    close();
    const id = b.dataset.id;
    ctx.update(gg => vkRemove(gg, id, ctx.cfg, Date.now()) || false);
  });
}
/* Sesli anlatım: sadece yöneticinin telefonu, her aşama değişiminde bir kez */
function vkVoice(ctx) {
  const g = ctx.g;
  if (!ctx.isHost || !ctx.cfg.voice || vkSpoken === g.pk) return;
  const first = !vkSpoken; vkSpoken = g.pk;
  if (first && g.phase !== 'roles') return; // sayfa yenilenince eski aşamayı tekrar okuma
  buzz(150);
  let t = '';
  if (g.phase === 'roles') t = 'Roller dağıtıldı. Herkes kimseye göstermeden rolüne baksın.';
  else if (g.phase === 'night') t = `Gece ${g.day}. Köy uyuyor. Herkes telefonuna baksın, kimse kimsenin ekranına bakmasın.`;
  else if (g.phase === 'hunter') t = 'Avcı vuruldu. Ölmeden önce birini yanında götürebilir.';
  else if (g.phase === 'news' || g.phase === 'over') {
    const n = g.news;
    t = n.title.replace(/[^\p{L}\p{N} ·]/gu, '').replace('·', ',') + '. ';
    if (!n.items.length && n.next === 'day') t += 'Bu gece kimse ölmedi. ';
    if (n.extra && n.extra.why) t += 'Kimse asılmadı. ';
    if (n.extra && n.extra.spared) t += pname(n.extra.spared) + ' bağışlandı. ';
    n.items.forEach(x => {
      t += `${pname(x.id)} öldü. `;
      if (ctx.cfg.reveal) t += `Rolü: ${ROLES[x.r].name}. `;
      t += x.w ? `Mektubunda şöyle yazıyor: ${x.w}. ` : 'Mektup bırakmamış. ';
    });
    if (g.phase === 'over') t += VK_WIN[g.winner].text;
  } else if (g.phase === 'day') t = 'Tartışma başladı.';
  else if (g.phase === 'vote') t = 'Oylama başladı. Kim asılsın?';
  else if (g.phase === 'defense') t = `${pname(g.accused)}, savunmanı yap.`;
  else if (g.phase === 'verdict') t = `Son karar. ${pname(g.accused)} asılsın mı?`;
  if (t) { try { speechSynthesis.cancel(); } catch (e) { /* */ } say(t); }
}
