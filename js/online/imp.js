'use strict';
/* =========================================================
   🕵️ İmposter — çevrimiçi
   Tur: kartlar → sırayla tek kelimelik ipucu → telefondan oylama → sonuç + puan
   Puan: imposter yakalanırsa diğer herkes +1 (imposter kelimeyi bilirse imposter +1),
         yakalanamazsa her imposter +2. Aynı oyunda kelimeler tekrar etmez.
   ========================================================= */
const IMP_POOL = (cat, mode) => (mode === 2
  ? PAIRS.map((p, i) => 'p' + i)
  : cat >= IMP_CATS.length ? impMixed() : IMP_CATS[cat].words.map((w, wi) => cat + ':' + wi));
// Karışık: aynı kelime birden çok kategoride olabilir (ör. Metro) → bir kez say
function impMixed() {
  const seen = new Set(), out = [];
  IMP_CATS.forEach((c, ci) => c.words.forEach((w, wi) => { const k = w.toLocaleLowerCase('tr'); if (!seen.has(k)) { seen.add(k); out.push(ci + ':' + wi); } }));
  return out;
}
function impNewRound(g, cfg, rand, now) {
  let pool = IMP_POOL(cfg.cat, cfg.mode).filter(x => !g.used.includes(x));
  if (!pool.length) { g.used = []; pool = IMP_POOL(cfg.cat, cfg.mode); }
  const key = pool[Math.floor(rand() * pool.length)];
  g.used.push(key);
  const sh = shuffle(g.order, rand);
  g.imps = sh.slice(0, cfg.k);
  const start = Math.floor(rand() * g.order.length);
  g.turn = [...g.order.slice(start), ...g.order.slice(0, start)];
  if (cfg.mode === 2) {
    const p = PAIRS[+key.slice(1)], flip = rand() < 0.5;
    g.word = flip ? p[1] : p[0]; g.impWord = flip ? p[0] : p[1]; g.cat = null;
  } else {
    const [ci, wi] = key.split(':').map(Number);
    g.word = IMP_CATS[ci].words[wi]; g.cat = ci; g.impWord = null;
  }
  g.round += 1; g.phase = 'play'; g.pk = (g.pk || now) + 1; g.res = null;
}
function impTally(g, act) {
  const cnt = {}, votes = {};
  g.order.forEach(id => { const t = act(id) && act(id).t; votes[id] = t || '-'; if (t) cnt[t] = (cnt[t] || 0) + 1; });
  const max = Math.max(0, ...Object.values(cnt));
  const top = Object.keys(cnt).filter(t => cnt[t] === max);
  const out = max && top.length === 1 ? top[0] : null;
  const caught = !!out && g.imps.includes(out);
  if (caught) g.order.forEach(id => { if (!g.imps.includes(id)) g.score[id] = (g.score[id] || 0) + 1; });
  else g.imps.forEach(id => { g.score[id] = (g.score[id] || 0) + 2; });
  g.res = { out, caught, votes, tie: max > 0 && top.length > 1, guessed: false };
  g.phase = 'reveal'; g.pk += 1;
}
ONLINE.imp = {
  defaults: () => ({ mode: 0, cat: IMP_CATS.length, k: 1 }),
  check(ctx) {
    const n = ctx.players.length;
    if (n < 3) return `En az 3 oyuncu gerekli (şu an ${n}).`;
    if (ctx.cfg.k > Math.floor((n - 1) / 2)) return `${n} kişi için en fazla ${Math.max(1, Math.floor((n - 1) / 2))} imposter olabilir.`;
    return '';
  },
  setup(ctx) {
    const n = ctx.players.length, mx = Math.max(1, Math.floor((Math.max(n, 3) - 1) / 2));
    return {
      html: `<h2>Mod</h2>${cfgChips(ctx, 'mode', IMP_MODES.map((m, i) => [i, m]))}<p class="hint">${IMP_MODE_HINT[ctx.cfg.mode]}</p>
        ${ctx.cfg.mode === 2 ? `<p class="hint">${PAIRS.length} kelime çifti var.</p>` : `<h2>Kategori</h2>${cfgChips(ctx, 'cat', [[IMP_CATS.length, '🎲 Karışık'], ...IMP_CATS.map((c, i) => [i, `${c.emoji} ${c.name}`])])}`}
        <h2>İmposter sayısı</h2>${cfgChips(ctx, 'k', range(mx).map(i => [i + 1, String(i + 1)]))}`,
      acts: cfgAct(ctx.R),
    };
  },
  start(ctx, rand) {
    const g = { order: shuffle(ctx.ids, rand), round: 0, used: [], score: {}, pk: Date.now() };
    impNewRound(g, ctx.cfg, rand, Date.now());
    return g;
  },
  host(ctx) {
    const g = ctx.g;
    if (g.phase === 'vote' && g.order.every(id => ctx.act(id) && ctx.act(id).t)) { const g2 = clone(g); impTally(g2, ctx.act); return g2; }
    return null;
  },
  view(ctx) {
    const g = ctx.g, me = ctx.me, cfg = ctx.cfg, R = ctx.R, A = ctx.myAct() || {};
    const imp = g.imps.includes(me);
    const acts = {
      toVote: () => ctx.update(gg => { if (gg.phase !== 'play') return false; gg.phase = 'vote'; gg.pk += 1; }),
      endVote: () => ctx.update(gg => { if (gg.phase !== 'vote') return false; impTally(gg, ctx.act); }),
      pick: t => ctx.send({ t }),
      guessed: () => ctx.update(gg => { if (!gg.res || gg.res.guessed || !gg.res.caught) return false; gg.res.guessed = true; gg.imps.forEach(id => { gg.score[id] = (gg.score[id] || 0) + 1; }); }),
      nextRound: () => ctx.update(gg => { impNewRound(gg, cfg, Math.random, Date.now()); }),
      finish: () => ctx.update(gg => { gg.phase = 'over'; gg.pk += 1; }),
    };
    let card;
    if (cfg.mode === 2) card = { c: '#a78bfa', h: `<div class="small">Gizli kelimen</div><div class="word">${esc(imp ? g.impWord : g.word)}</div><p>Kelimeyi doğrudan söyleme. Sıran gelince tek bir ipucu ver. Farklı kelimeye sahip olanı bul… belki de o sensin?</p>` };
    else if (imp) card = { c: '#e5484d', h: `<div class="big">🕵️</div><h3>İMPOSTER SENSİN</h3>${cfg.mode === 0 ? `<div class="small">Kategori</div><div class="word sm">${IMP_CATS[g.cat].emoji} ${IMP_CATS[g.cat].name}</div>` : '<p>Hiçbir ipucun yok, diğerlerini dinle!</p>'}<p>Belli etme ve kelimeyi tahmin etmeye çalış.</p>${g.imps.length > 1 ? `<div class="mates">Diğer imposter: <b>${g.imps.filter(x => x !== me).map(nm).join(', ')}</b></div>` : ''}` };
    else card = { c: '#2ec4b6', h: `<div class="small">${IMP_CATS[g.cat].emoji} ${IMP_CATS[g.cat].name}</div><div class="word">${esc(g.word)}</div><p>İmposter'ı bul! İpucun ne çok açık ne çok kapalı olsun.</p>` };
    const flip = `<div class="flip ${FLIP ? 'open' : ''}" data-act="flip"><div class="inner"><div class="face back"><div class="big">👆</div><b>Kartını görmek için dokun</b><small>Tekrar dokununca kapanır</small></div><div class="face front" style="--c:${card.c}">${card.h}</div></div></div>`;
    const scores = `<h2>Puanlar · ${g.round}. tur</h2><div class="plist">${g.order.slice().sort((a, b) => (g.score[b] || 0) - (g.score[a] || 0)).map(id => `<div class="p"><span class="pn2">${nmA(id)}${id === me ? ' <small>(sen)</small>' : ''}</span><b class="tg">${g.score[id] || 0}</b></div>`).join('')}</div>`;
    let body = '';
    if (g.phase === 'play') {
      body = flip + `<div class="starter">🗣️ İpucu sırası: ${g.turn.map((id, i) => `<b>${i + 1}. ${nm(id)}</b>`).join(' → ')}<br><small>Sırayla tek kelime söyleyin; 2–3 tur dönün, sonra oylayın.</small></div>
        ${ctx.isHost ? '<button class="btn big wide" data-act="toVote">🗳️ Oylamaya geç</button>' : '<p class="hint center">Hazır olunca yönetici oylamayı başlatır.</p>'}`;
    } else if (g.phase === 'vote') {
      const voters = t => g.order.filter(id => ctx.act(id) && ctx.act(id).t === t);
      const done = g.order.filter(id => ctx.act(id) && ctx.act(id).t).length;
      body = `<div class="act"><h3>🗳️ İmposter kim?</h3><p>Oylar herkese açık, değiştirebilirsin. <b>${done}/${g.order.length}</b></p>
        ${pickList(g.order, { sel: A.t, act: 'pick', disabled: id => id === me, note: id => voters(id).map(nm).join(', ') })}</div>
        ${ctx.isHost ? '<button class="btn ghost wide" data-act="endVote">⏭ Oylamayı bitir</button>' : ''}` + flip;
    } else if (g.phase === 'reveal') {
      const r = g.res;
      body = `<div class="win">${r.caught ? '🎯 İmposter yakalandı!' : r.tie ? '🤝 Oylar eşit, imposter kaçtı!' : '🕵️ İmposter kazandı!'}<small>${r.out ? 'En çok oy: ' + nm(r.out) : ''}</small></div>
        <div class="reveal"><p>İmposter${g.imps.length > 1 ? 'lar' : ''}: <b>${g.imps.map(nm).join(', ')}</b></p><p>Kelime: <b>${esc(g.word)}</b>${g.impWord ? ` · İmposter'ın kelimesi: <b>${esc(g.impWord)}</b>` : ''}</p>
        ${r.caught && cfg.mode !== 2 ? (r.guessed ? '<p>✅ İmposter kelimeyi bildi (+1)</p>' : '<p>Yakalanan imposter kelimeyi tahmin etsin! Bilirse +1 puan alır.</p>') : ''}</div>
        <details class="rules"><summary>Kim kime oy verdi?</summary>${g.order.map(id => `${nm(id)} → ${r.votes[id] === '-' ? '—' : nm(r.votes[id])}`).join('<br>')}</details>
        ${ctx.isHost ? `${r.caught && cfg.mode !== 2 && !r.guessed ? '<button class="btn ghost wide" data-act="guessed">✅ İmposter kelimeyi bildi</button>' : ''}<div class="sticky"><button class="btn big wide" data-act="nextRound">▶ Yeni tur (yeni kelime)</button><button class="btn ghost wide" data-act="finish">🏁 Oyunu bitir</button></div>` : '<p class="hint center">Yeni turu yönetici başlatır.</p>'}`;
    } else if (g.phase === 'over') {
      const best = Math.max(0, ...g.order.map(id => g.score[id] || 0));
      body = `<div class="win">🏆 ${g.order.filter(id => (g.score[id] || 0) === best).map(nm).join(', ')}<small>${best} puan · ${g.round} tur</small></div>` + overButtons(R);
    }
    return { html: body + scores, acts };
  },
};
