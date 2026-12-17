'use strict';
/* =========================================================
   🐀 Sızıntı — çevrimiçi
   Yönetici (herkes bilir) ve gizli Sızıntı kelimeyi bilir. Herkes yöneticiye
   evet/hayır soruları sorarak kelimeyi süre bitmeden bulmaya çalışır.
   Süre biterse HERKES kaybeder (sızıntı da). Bulunursa herkes telefondan
   sızıntıyı oylar: yakalanırsa köy kazanır, yakalanmazsa sızıntı.
   ========================================================= */
ONLINE.sizinti = {
  defaults: () => ({ cat: IMP_CATS.length, time: 300 }),
  check: ctx => (ctx.players.length < 4 ? `En az 4 oyuncu gerekli (şu an ${ctx.players.length}).` : ''),
  setup(ctx) {
    return {
      html: `<h2>Kategori</h2>${cfgChips(ctx, 'cat', [[IMP_CATS.length, '🎲 Karışık'], ...IMP_CATS.map((c, i) => [i, `${c.emoji} ${c.name}`])])}
        <h2>Soru süresi</h2>${cfgChips(ctx, 'time', [[180, '3 dk'], [300, '5 dk'], [420, '7 dk']])}`,
      acts: cfgAct(ctx.R),
    };
  },
  start(ctx, rand) {
    const cfg = ctx.cfg, now = Date.now();
    const order = shuffle(ctx.ids, rand);
    const pool = cfg.cat >= IMP_CATS.length ? IMP_CATS.flatMap((c, ci) => c.words.map(w => [ci, w])) : IMP_CATS[cfg.cat].words.map(w => [cfg.cat, w]);
    const [ci, word] = pool[Math.floor(rand() * pool.length)];
    return { order, yon: order[0], siz: order[1], word, cat: ci, phase: 'ask', pk: now, dl: now + cfg.time * 1000, found: 0 };
  },
  host(ctx) {
    const g = ctx.g, now = ctx.now;
    if (g.phase === 'ask') {
      const a = ctx.act(g.yon);
      if (a && a.found) { const g2 = clone(g); g2.found = Math.round((now - (g.dl - ctx.cfg.time * 1000)) / 1000); g2.phase = 'vote'; g2.pk += 1; g2.dl = now + 120000; return g2; }
      if (now >= g.dl) { const g2 = clone(g); g2.phase = 'over'; g2.res = 'time'; g2.pk += 1; g2.dl = 0; return g2; }
    }
    if (g.phase === 'vote' && (g.order.every(id => ctx.act(id) && ctx.act(id).t) || now >= g.dl)) {
      const g2 = clone(g), cnt = {};
      g2.votes = {};
      g.order.forEach(id => { const t = ctx.act(id) && ctx.act(id).t; g2.votes[id] = t || '-'; if (t) cnt[t] = (cnt[t] || 0) + 1; });
      const max = Math.max(0, ...Object.values(cnt));
      const top = Object.keys(cnt).filter(t => cnt[t] === max);
      g2.out = max && top.length === 1 ? top[0] : null;
      g2.res = g2.out === g.siz ? 'caught' : 'escaped';
      g2.phase = 'over'; g2.pk += 1; g2.dl = 0;
      return g2;
    }
    return null;
  },
  view(ctx) {
    const g = ctx.g, me = ctx.me, A = ctx.myAct() || {};
    const C = IMP_CATS[g.cat];
    const acts = { found: () => { if (confirm('Kelime bulundu mu?')) ctx.send({ found: 1 }); }, pick: t => ctx.send({ t }),
      endVote: () => ctx.update(gg => { gg.dl = Date.now(); }) };
    let card;
    if (me === g.yon) card = { c: '#eab308', h: `<div class="big">🎩</div><h3>Yöneticisin</h3><div class="small">Gizli kelime</div><div class="word">${esc(g.word)}</div><p>Soruları sadece <b>Evet / Hayır / Bilmiyorum</b> diye yanıtla. Kelime bilinince aşağıdaki düğmeye bas.</p>` };
    else if (me === g.siz) card = { c: '#e5484d', h: `<div class="big">🐀</div><h3>SIZINTI SENSİN</h3><div class="small">Gizli kelime</div><div class="word">${esc(g.word)}</div><p>Grubu doğru yöne it ama <b>çok bilmiş görünme</b>. Kelime bulunamazsa sen de kaybedersin.</p>` };
    else card = { c: '#14b8a6', h: `<div class="big">🙋</div><h3>Vatandaş</h3><div class="small">Kategori</div><div class="word sm">${C.emoji} ${C.name}</div><p>Yöneticiye evet/hayır soruları sorarak kelimeyi bulun. Sonra kelimeyi önceden bilen <b>sızıntıyı</b> yakalayın.</p>` };
    const flip = `<div class="flip ${FLIP ? 'open' : ''}" data-act="flip"><div class="inner"><div class="face back"><div class="big">👆</div><b>Kartını görmek için dokun</b></div><div class="face front" style="--c:${card.c}">${card.h}</div></div></div>`;
    let body = '';
    if (g.phase === 'ask') {
      body = `<div class="vkbar"><b>❓ Soru zamanı</b>${countdown(g.dl)}</div>
        <div class="starter">🎩 Yönetici: <b>${nm(g.yon)}</b> · ona evet/hayır soruları sorun</div>${flip}
        ${me === g.yon ? '<button class="btn big wide green" data-act="found">✅ Kelime bulundu!</button>' : ''}`;
    } else if (g.phase === 'vote') {
      const voters = t => g.order.filter(id => ctx.act(id) && ctx.act(id).t === t);
      body = `<div class="vkbar"><b>🗳️ Sızıntı kim?</b>${countdown(g.dl)}</div>
        <p class="center">Kelime <b>${esc(g.word)}</b> ${g.found} saniyede bulundu. Kim fazla biliyordu?</p>
        ${pickList(g.order, { sel: A.t, act: 'pick', disabled: id => id === me || id === g.yon, note: id => voters(id).map(nm).join(', ') })}
        ${ctx.isHost ? '<button class="btn ghost wide" data-act="endVote">⏭ Oylamayı bitir</button>' : ''}`;
    } else {
      const W = { time: ['⏰', 'Süre doldu, herkes kaybetti!', 'Sızıntı da dahil. Bir dahakine daha hızlı!'], caught: ['🎯', 'Sızıntı yakalandı!', 'Vatandaşlar ve yönetici kazandı.'], escaped: ['🐀', 'Sızıntı kazandı!', g.out ? 'Yanlış kişi suçlandı.' : 'Oylar dağıldı.'] }[g.res];
      body = `<div class="win">${W[0]} ${W[1]}<small>${W[2]}</small></div>
        <div class="reveal"><p>Sızıntı: <b>${nm(g.siz)}</b></p><p>Kelime: <b>${esc(g.word)}</b></p></div>
        ${g.votes ? `<details class="rules"><summary>Kim kime oy verdi?</summary>${g.order.filter(id => g.votes[id] !== '-').map(id => `${nm(id)} → ${nm(g.votes[id])}`).join('<br>') || '—'}</details>` : ''}
        ${overButtons(ctx.R)}`;
    }
    return { html: body, acts };
  },
};
