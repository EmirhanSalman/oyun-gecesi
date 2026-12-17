'use strict';
/* =========================================================
   🗡️ Gizli Görev — çevrimiçi, 5–10 kişi, kimse elenmez
   Lider ekibi telefondan seçer → herkes onay/red oylar (sonuçlar birlikte açılır)
   → ekip üyeleri gizlice ✅/❌ seçer (sadıklar sadece ✅). 3 görev kazanan taraf kazanır.
   Üst üste 5 red → hainler kazanır. Muhbir varsa sadıklar kazandığında hainler onu tahmin eder.
   ========================================================= */
const GG_HAIN = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
const GG_TEAMS = { 5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5] };
const ggNeed = (n, m) => (n >= 7 && m === 3 ? 2 : 1); // 7+ kişide 4. görev 2 sabotaj ister
const GG_ROLES = {
  sadik: { emoji: '🛡️', name: 'Sadık Ajan', team: 'Sadıklar', color: '#3e9bff',
    desc: 'Görevleri başarıyla tamamlamalısın. Hainleri bilmiyorsun: ekip seçimlerinden ve oylardan ipucu yakala. Görevde her zaman ✅ Başarılı oynarsın.' },
  muhbir: { emoji: '🔎', name: 'Muhbir', team: 'Sadıklar', color: '#22c55e',
    desc: 'Sadıkların tarafındasın ve hainleri biliyorsun! Sadıkları yönlendir ama belli etme: sadıklar kazanırsa hainler seni bulmaya çalışacak, bulurlarsa onlar kazanır.' },
  hain: { emoji: '🗡️', name: 'Hain', team: 'Hainler', color: '#e5484d',
    desc: 'Görevleri sabote et ama yakalanma! Görevde ✅ de ❌ de oynayabilirsin. Bazen güven kazanmak için ✅ oynamak akıllıcadır.' },
};
function ggStep(g0, act, now) {
  const g = clone(g0), n = g.order.length;
  const A = id => { const a = act(id); return a && a.pk === g.pk ? a : null; };
  const leader = g.order[g.leader];
  const next = () => { g.leader = (g.leader + 1) % n; g.phase = 'pick'; g.pk += 1; };
  if (g.phase === 'pick') {
    const a = A(leader);
    if (a && a.done && a.team && a.team.length === GG_TEAMS[n][g.res.length]) { g.team = a.team; g.phase = 'vote'; g.pk += 1; return g; }
  } else if (g.phase === 'vote') {
    if (g.order.every(id => A(id) && A(id).v)) {
      const yes = g.order.filter(id => A(id).v === 'y');
      g.lastVote = { team: g.team, leader, votes: Object.fromEntries(g.order.map(id => [id, A(id).v])), ok: yes.length > n / 2 };
      if (g.lastVote.ok) { g.phase = 'mission'; g.pk += 1; }
      else {
        g.rejects += 1;
        if (g.rejects >= 5) { g.win = 'hain'; g.why = 'Üst üste 5 ekip reddedildi.'; g.phase = 'over'; g.pk += 1; }
        else next();
      }
      return g;
    }
  } else if (g.phase === 'mission') {
    if (g.team.every(id => A(id) && A(id).m)) {
      const fails = g.team.filter(id => A(id).m === 'x' && g.roles[id] === 'hain').length;
      const m = g.res.length;
      g.res.push({ ok: fails < ggNeed(n, m), fails, team: g.team });
      g.rejects = 0; g.lastVote = null;
      const ok = g.res.filter(r => r.ok).length, bad = g.res.length - ok;
      if (bad >= 3) { g.win = 'hain'; g.why = '3 görev sabote edildi.'; g.phase = 'over'; g.pk += 1; }
      else if (ok >= 3) {
        if (g.order.some(id => g.roles[id] === 'muhbir')) { g.phase = 'guess'; g.pk += 1; }
        else { g.win = 'sadik'; g.why = '3 görev başarıyla tamamlandı.'; g.phase = 'over'; g.pk += 1; }
      } else next();
      return g;
    }
  } else if (g.phase === 'guess') {
    const h = g.order.find(id => g.roles[id] === 'hain' && A(id) && A(id).t);
    if (h) {
      const t = A(h).t; g.guess = t;
      if (g.roles[t] === 'muhbir') { g.win = 'hain'; g.why = `Hainler Muhbir'i (${'%N'}) buldu!`; } else { g.win = 'sadik'; g.why = 'Hainler Muhbir\'i bulamadı.'; }
      g.phase = 'over'; g.pk += 1;
      return g;
    }
  }
  return null;
}
/* Yönetici: biri takıldıysa (telefonu kapandı vb.) beklemeyi bitir.
   Rol ekranı → geç · lider seçmiyorsa → sıradaki lider · oy vermeyen → red · görevde seçmeyen → ✅ */
function ggForce(g0, act, now) {
  const A = id => { const a = act(id); return a && a.pk === g0.pk ? a : null; };
  if (g0.phase === 'roles0') { const g = clone(g0); g.phase = 'pick'; g.pk += 1; return g; }
  if (g0.phase === 'pick') { const g = clone(g0); g.leader = (g.leader + 1) % g.order.length; g.pk += 1; return g; }
  if (g0.phase === 'vote') return ggStep(g0, id => A(id) || { pk: g0.pk, v: 'n' }, now);
  if (g0.phase === 'mission') return ggStep(g0, id => A(id) || (g0.team.includes(id) ? { pk: g0.pk, m: 'ok' } : null), now);
  return null;
}
ONLINE.gorev = {
  defaults: () => ({ m: 0 }),
  check(ctx) {
    const n = ctx.players.length;
    return n < 5 ? `En az 5 oyuncu gerekli (şu an ${n}).` : n > 10 ? `En fazla 10 oyuncu (şu an ${n}).` : '';
  },
  setup(ctx) {
    const n = Math.min(10, Math.max(5, ctx.players.length));
    return {
      html: `<div class="sum"><b>${n} kişi:</b> ${GG_HAIN[n]} hain · ${n - GG_HAIN[n]} sadık · Ekipler: ${GG_TEAMS[n].map((t, i) => t + (ggNeed(n, i) > 1 ? '*' : '')).join(' / ')}${n >= 7 ? '<br><small>* 4. görev ancak 2 sabotajla bozulur</small>' : ''}</div>
        <h2>Ek rol</h2>${cfgChips(ctx, 'm', [[0, 'Yok (ilk oyun için önerilir)'], [1, '🔎 Muhbir']])}`,
      acts: cfgAct(ctx.R),
    };
  },
  start(ctx, rand) {
    const n = ctx.ids.length;
    const list = Array(GG_HAIN[n]).fill('hain');
    if (ctx.cfg.m) list.push('muhbir');
    while (list.length < n) list.push('sadik');
    const order = shuffle(ctx.ids, rand), deck = shuffle(list, rand), roles = {};
    order.forEach((id, i) => { roles[id] = deck[i]; });
    return { order, roles, leader: Math.floor(rand() * n), res: [], rejects: 0, phase: 'roles0', team: [], pk: Date.now() };
  },
  host(ctx) {
    const g = ctx.g;
    if (g.phase === 'roles0') {
      if (g.order.every(id => ctx.act(id) && ctx.act(id).ok)) { const g2 = clone(g); g2.phase = 'pick'; g2.pk += 1; return g2; }
      return null;
    }
    const g2 = ggStep(g, ctx.act, ctx.now);
    if (g2 && g2.why) g2.why = g2.why.replace('%N', pname(g2.guess));
    return g2;
  },
  view(ctx) {
    const g = ctx.g, me = ctx.me, n = g.order.length, A = ctx.myAct() || {};
    const R = GG_ROLES[g.roles[me]], leader = g.order[g.leader];
    const size = GG_TEAMS[n][Math.min(g.res.length, 4)];
    const hains = g.order.filter(id => g.roles[id] === 'hain');
    let info = '';
    if (g.roles[me] === 'hain') info = `<div class="mates">Diğer hain${hains.length > 2 ? 'ler' : ''}: <b>${hains.filter(x => x !== me).map(nm).join(', ')}</b></div>`;
    if (g.roles[me] === 'muhbir') info = `<div class="mates">Hainler: <b>${hains.map(nm).join(', ')}</b></div>`;
    const cardHtml = `<div class="card" style="--c:${R.color}"><div class="big">${R.emoji}</div><h3>${R.name}</h3><div class="team">Takım: ${R.team}</div><p>${R.desc}</p>${info}</div>`;
    const acts = {
      myrole: () => modal(cardHtml + '<button class="btn wide" data-m="x">Kapat</button>', (b, c) => c()),
      ok: () => ctx.send({ ok: 1 }),
      tm(id) {
        const cur = (A.team || []).slice();
        const i = cur.indexOf(id);
        if (i >= 0) cur.splice(i, 1); else if (cur.length < size) cur.push(id); else return toast(`Ekip ${size} kişilik`);
        ctx.send({ team: cur, done: false });
      },
      tmok: () => ctx.send({ team: A.team, done: true }),
      vy: () => ctx.send({ v: 'y' }), vn: () => ctx.send({ v: 'n' }),
      mok: () => ctx.send({ m: 'ok' }), mx: () => ctx.send({ m: 'x' }),
      guess(t) { if (confirm(`${pname(t)} Muhbir mi? Bu son karar.`)) ctx.send({ t }); },
      force() {
        const what = { roles0: 'Rolünü onaylamayanlar beklenmeden oyun başlasın', pick: 'Lider sırası bir sonraki kişiye geçsin', vote: 'Oy vermeyenler RED saysın', mission: 'Görevde seçim yapmayanlar ✅ Başarılı saysın' }[g.phase];
        if (what && confirm(what + '. Emin misin?')) ctx.update((gg, s) => { const r = ggForce(gg, ctx.act, Date.now()); if (!r) return false; s.g = r; });
      },
    };
    const track = `<div class="track">${GG_TEAMS[n].map((t, i) => { const r = g.res[i]; return `<div class="tm ${r ? (r.ok ? 'ok' : 'bad') : i === g.res.length && g.phase !== 'over' ? 'cur' : ''}"><b>${r ? (r.ok ? '✅' : '❌') : t}</b><small>${r ? (r.fails ? r.fails + ' sabotaj' : 'temiz') : ggNeed(n, i) > 1 ? '2 sabotaj' : 'kişi'}</small></div>`; }).join('')}</div>
      <p class="hint center">Red sayacı: ${'🔴'.repeat(g.rejects)}${'⚪'.repeat(5 - g.rejects)} · 👑 Lider: <b>${nm(leader)}</b></p>`;
    const top = `<div class="vkbar"><b>🗡️ Görev ${Math.min(g.res.length + 1, 5)}</b><span><button class="chip" data-act="myrole">🎭 Rolüm</button></span></div>`;
    let body = '';
    const last = g.lastVote ? `<details class="rules"><summary>Son ekip oylaması: ${g.lastVote.ok ? '✅ onaylandı' : '❌ reddedildi'}</summary>${g.order.map(id => `${nm(id)}: ${g.lastVote.votes[id] === 'y' ? '👍' : '👎'}`).join('<br>')}</details>` : '';
    const lastRes = g.res.length ? (r => `<div class="news ${r.ok ? 'ok' : 'dead'}">Son görev ${r.ok ? '✅ başarılı' : '❌ sabote edildi'} · ${r.fails} sabotaj kartı · Ekip: ${r.team.map(nm).join(', ')}</div>`)(g.res[g.res.length - 1]) : '';
    if (g.phase === 'roles0') {
      body = `<div class="flip ${FLIP ? 'open' : ''}" data-act="flip"><div class="inner"><div class="face back"><div class="big">👆</div><b>Rolünü görmek için dokun</b></div><div class="face front" style="--c:${R.color}">${cardHtml.replace(/^<div class="card"[^>]*>|<\/div>$/g, '')}</div></div></div>
        <button class="btn big wide ${A.ok ? 'green' : ''}" data-act="ok">${A.ok ? '✅ Bekleniyor…' : 'Rolümü gördüm ✓'}</button>`;
    } else if (g.phase === 'pick') {
      const sel = me === leader ? (A.team || []) : ((ctx.act(leader) || {}).team || []);
      body = lastRes + (me === leader
        ? `<div class="act"><h3>👑 Ekibini seç · ${sel.length}/${size}</h3><p>Göreve kimleri gönderiyorsun? Kendini de seçebilirsin.</p>
            ${pickList(g.order, { act: 'tm', note: id => (sel.includes(id) ? '✅ ekipte' : '') })}
            <button class="btn big wide" data-act="tmok" ${sel.length === size ? '' : 'disabled'}>Ekibi oylamaya sun</button></div>`
        : `<div class="act"><h3>👑 ${nm(leader)} ekip kuruyor</h3><p>${size} kişilik ekip. Konuşun, ikna edin!</p><p>Şu anki seçim: <b>${sel.map(nm).join(', ') || '—'}</b></p></div>`) + last;
    } else if (g.phase === 'vote') {
      const done = g.order.filter(id => ctx.act(id) && ctx.act(id).v).length;
      body = `<div class="act"><h3>🗳️ Bu ekip onaylansın mı?</h3><p>Ekip: <b>${g.team.map(nm).join(', ')}</b></p>
        <div class="row2"><button class="btn ${A.v === 'y' ? 'green' : 'ghost'}" data-act="vy">👍 Onayla</button><button class="btn ${A.v === 'n' ? 'red' : 'ghost'}" data-act="vn">👎 Reddet</button></div>
        <p class="hint center">${done}/${n} oy verdi · oylar herkes verince birlikte açılır · eşitlik = red</p></div>`;
    } else if (g.phase === 'mission') {
      const done = g.team.filter(id => ctx.act(id) && ctx.act(id).m).length;
      body = g.team.includes(me)
        ? `<div class="act"><h3>🎯 Görevdesin</h3><p>Seçimin gizlidir.</p><div class="row2"><button class="btn mv ${A.m === 'ok' ? 'green' : 'ghost'}" data-act="mok">✅<br>Başarılı</button>
            <button class="btn mv ${A.m === 'x' ? 'red' : 'ghost'}" data-act="mx" ${g.roles[me] === 'hain' ? '' : 'disabled'}>❌<br>Sabotaj</button></div>
            ${g.roles[me] === 'hain' ? '' : '<p class="hint center">Sadıklar sabotaj yapamaz.</p>'}</div>`
        : `<div class="pass"><div class="big">🎯</div><h2>Ekip görevde</h2><p>${g.team.map(nm).join(', ')} · ${done}/${g.team.length} seçti</p></div>`;
      body += last;
    } else if (g.phase === 'guess') {
      body = g.roles[me] === 'hain'
        ? `<div class="act"><h3>🔎 Muhbiri bulun!</h3><p>Sadıklar 3 görevi kazandı ama Muhbir'i bulursanız oyunu siz kazanırsınız. Diğer hainlerle konuşup birinizin seçmesi yeterli.</p>${pickList(g.order.filter(id => g.roles[id] !== 'hain'), { act: 'guess' })}</div>`
        : '<div class="pass"><div class="big">🔎</div><h2>Hainler Muhbir\'i arıyor…</h2><p>Sadıklar 3 görevi kazandı! Ama hainler Muhbir\'i bulursa oyunu çalarlar.</p></div>';
    } else if (g.phase === 'over') {
      body = `<div class="win">${g.win === 'hain' ? '🗡️ Hainler kazandı!' : '🛡️ Sadıklar kazandı!'}<small>${esc(g.why)}</small></div>
        <h2>Roller</h2><div class="plist">${g.order.map(id => { const r = GG_ROLES[g.roles[id]]; return `<div class="p" style="--c:${r.color}"><span class="pe">${av(id, 'lg')}<i class="rb">${r.emoji}</i></span><span>${nm(id)}<br><small>${r.name}</small></span></div>`; }).join('')}</div>${overButtons(ctx.R)}`;
    }
    const stuck = ['roles0', 'pick', 'vote', 'mission'].includes(g.phase);
    const hostTools = ctx.isHost && stuck ? `<details class="hostmenu"><summary>👑 Yönetici araçları</summary><button class="btn ghost wide" data-act="force">⏭ Takılanı bekleme, devam et</button><p class="hint">Telefonu kapanan ya da cevap vermeyen biri olursa kullan.</p></details>` : '';
    return { html: top + track + body + hostTools, acts };
  },
};
