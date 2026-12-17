'use strict';
/* =========================================================
   🧩 Şifre Ağı — çevrimiçi, 2 takım, her takımda 1 lider
   Herkes aynı 25 kelimelik tahtayı kendi telefonunda görür; liderler renkleri de görür.
   Lider tek kelime + sayı söyler (istersen telefona da yazar). Takımı kartları açar:
   kendi rengi → devam, tarafsız/rakip → sıra geçer, 💣 bomba → anında kaybeder.
   Dağılım: başlayan takım 9, diğer 8, 7 tarafsız, 1 bomba.
   ========================================================= */
const SF_COL = { r: { name: 'Kırmızı', emoji: '🔴', color: '#e5484d' }, b: { name: 'Mavi', emoji: '🔵', color: '#3e9bff' } };
const sfOther = t => (t === 'r' ? 'b' : 'r');
function sfReveal(g, i) {
  g.open[i] = true;
  const c = g.key[i];
  const left = t => g.key.filter((k, j) => k === t && !g.open[j]).length;
  g.last = { i, c, by: g.turn };
  if (c === 'x') { g.win = sfOther(g.turn); g.why = `${SF_COL[g.turn].name} takım bombayı açtı!`; g.phase = 'over'; }
  else if (!left('r') || !left('b')) { g.win = left('r') ? 'b' : 'r'; g.why = 'Bütün kelimelerini buldular.'; g.phase = 'over'; }
  else if (c !== g.turn) { g.turn = sfOther(g.turn); g.clue = ''; }
  g.pk += 1;
}
ONLINE.sifre = {
  defaults: () => ({ tm: {}, ld: {} }),
  check(ctx) {
    const { tm, ld } = ctx.cfg;
    const free = ctx.players.filter(p => !tm[p.id]);
    if (ctx.players.length < 4) return `En az 4 oyuncu gerekli (şu an ${ctx.players.length}).`;
    if (free.length) return `Takımı olmayanlar: ${free.map(p => esc(p.name)).join(', ')}`;
    for (const t of ['r', 'b']) {
      const mem = ctx.players.filter(p => tm[p.id] === t);
      if (mem.length < 2) return `${SF_COL[t].name} takımda en az 2 kişi olmalı.`;
      if (!ld[t] || tm[ld[t]] !== t || !mem.some(p => p.id === ld[t])) return `${SF_COL[t].name} takımın lideri seçilmedi (👑).`;
    }
    return '';
  },
  setup(ctx) {
    const R = ctx.R, { tm, ld } = ctx.cfg, host = ctx.isHost;
    const col = t => `<div class="teamcard" style="--c:${t ? SF_COL[t].color : 'var(--line)'}"><b>${t ? SF_COL[t].emoji + ' ' + SF_COL[t].name : '❔ Takımsız'}</b>
      <div class="pchips">${ctx.players.filter(p => (tm[p.id] || '') === t).map(p => `<button class="pchip" ${host ? '' : 'disabled'} data-act="sfp" data-arg="${p.id}">${t && ld[t] === p.id ? '👑 ' : ''}${esc(p.name)}</button>`).join('') || '<small class="hint">—</small>'}</div></div>`;
    return {
      html: `<h2>Takımlar</h2>${host ? '<p class="hint">Bir kişiye dokun: takım değiştirir. Lider yapmak için 👑 seç, sonra kişiye dokun.</p>' : '<p class="hint">Takımları yönetici kuruyor.</p>'}
        ${col('r')}${col('b')}${col('')}
        ${host ? `<div class="row2"><button class="btn ghost" data-act="sfrand">🎲 Rastgele dağıt</button><button class="btn ghost ${F.sfLead ? 'on' : ''}" data-act="sflead">👑 Lider seç${F.sfLead ? ' (açık)' : ''}</button></div>` : ''}`,
      acts: {
        sflead() { F.sfLead = !F.sfLead; R.lastHtml = ''; R.render(); },
        sfp(id) {
          const t2 = Object.assign({}, tm), l2 = Object.assign({}, ld);
          if (F.sfLead) { if (!t2[id]) return toast('Önce bir takıma koy'); l2[t2[id]] = id; F.sfLead = false; }
          else { t2[id] = !t2[id] ? 'r' : t2[id] === 'r' ? 'b' : ''; if (!t2[id]) delete t2[id]; ['r', 'b'].forEach(t => { if (l2[t] === id && t2[id] !== t) delete l2[t]; }); }
          setCfg(R, { tm: t2, ld: l2 });
        },
        sfrand() {
          const sh = shuffle(ctx.players.map(p => p.id)), t2 = {}, l2 = {};
          sh.forEach((id, i) => { t2[id] = i % 2 ? 'b' : 'r'; });
          l2.r = sh[0]; l2.b = sh[1];
          setCfg(R, { tm: t2, ld: l2 });
        },
      },
    };
  },
  start(ctx, rand) {
    const words = shuffle(GRID_WORDS, rand).slice(0, 25);
    const first = rand() < 0.5 ? 'r' : 'b';
    const key = shuffle([...Array(9).fill(first), ...Array(8).fill(sfOther(first)), ...Array(7).fill('n'), 'x'], rand);
    const order = ctx.ids.filter(id => ctx.cfg.tm[id]);
    return { order, tm: clone(ctx.cfg.tm), ld: clone(ctx.cfg.ld), words, key, first, turn: first, open: Array(25).fill(false), clue: '', cn: 0, phase: 'play', pk: Date.now() };
  },
  host(ctx) {
    const g = ctx.g;
    if (g.phase !== 'play') return null;
    const L = g.ld[g.turn], la = ctx.act(L);
    if (la && la.clue && la.cn !== g.cn) { const g2 = clone(g); g2.clue = la.clue; g2.cn = la.cn; return g2; }
    for (const id of g.order) {
      if (g.tm[id] !== g.turn || id === L) continue;
      const a = ctx.act(id);
      if (a && a.open != null && !g.open[a.open]) { const g2 = clone(g); sfReveal(g2, a.open); return g2; }
      if (a && a.end) { const g2 = clone(g); g2.turn = sfOther(g.turn); g2.clue = ''; g2.pk += 1; return g2; }
    }
    return null;
  },
  view(ctx) {
    const g = ctx.g, me = ctx.me, A = ctx.myAct() || {};
    const myT = g.tm[me], leader = g.ld[myT] === me, over = g.phase === 'over';
    const canPlay = !over && myT === g.turn && !leader;
    const left = t => g.key.filter((k, j) => k === t && !g.open[j]).length;
    const selBy = i => g.order.filter(id => g.tm[id] === g.turn && ctx.act(id) && ctx.act(id).sel === i);
    const board = `<div class="kgrid ${leader || over ? 'key' : ''}">${g.words.map((w, i) => {
      const show = g.open[i] || leader || over;
      const cls = ['kc', show ? 'k-' + g.key[i] : '', g.open[i] && (leader || over) ? 'done' : '', leader && !g.open[i] ? '' : '', selBy(i).length ? 'sel' : ''].join(' ');
      return `<button class="${cls}" data-act="${canPlay && !g.open[i] ? 'sel' : 'nop'}" data-arg="${i}">${esc(w)}${g.open[i] && (leader || over) ? ' ✓' : ''}</button>`;
    }).join('')}</div>`;
    const T = SF_COL[g.turn];
    const sel = A.sel != null && !g.open[A.sel] ? A.sel : null;
    const acts = {
      nop() {},
      sel: i => ctx.send({ sel: +i }),
      open() { if (sel == null) return toast('Önce bir kart seç'); ctx.send({ open: sel }); },
      end() { if (confirm('Sıra rakibe geçsin mi?')) ctx.send({ end: 1 }); },
      clue() { const c = (prompt('İpucun (tek kelime + sayı, ör. "Deniz 2"):', g.clue || '') || '').trim().slice(0, 30); if (c) ctx.send({ clue: c, cn: Date.now() }); },
    };
    const lastTxt = g.last ? `Son açılan: <b>${esc(g.words[g.last.i])}</b> → ${g.last.c === 'n' ? 'tarafsız' : g.last.c === 'x' ? '💣' : SF_COL[g.last.c].emoji}` : '';
    const html = `<div class="score"><div style="--c:${SF_COL.r.color}" class="${g.turn === 'r' && !over ? 'cur' : ''}"><small>🔴 Kırmızı · 👑 ${nm(g.ld.r)}</small><b>${left('r')}</b></div><div style="--c:${SF_COL.b.color}" class="${g.turn === 'b' && !over ? 'cur' : ''}"><small>🔵 Mavi · 👑 ${nm(g.ld.b)}</small><b>${left('b')}</b></div></div>
      ${over ? `<div class="win">${SF_COL[g.win].emoji} ${SF_COL[g.win].name} takım kazandı!<small>${esc(g.why)}</small></div>`
        : `<div class="kturn" style="--c:${T.color}">Sıra: <b>${T.emoji} ${T.name}</b>${g.clue ? ` · İpucu: <b>${esc(g.clue)}</b>` : ''}<br><small>${lastTxt}</small></div>`}
      ${board}
      ${canPlay ? `<div class="kbar"><button class="btn" data-act="open" ${sel == null ? 'disabled' : ''}>${sel == null ? 'Bir kart seç' : `“${esc(g.words[sel])}” aç`}</button><button class="btn ghost" data-act="end">Turu bitir</button></div>` : ''}
      ${!over && leader && myT === g.turn ? '<button class="btn wide" data-act="clue">💬 İpucunu ekrana yaz (isteğe bağlı)</button>' : ''}
      ${!over && leader ? '<p class="hint center">👑 Liderisin: renkleri sadece sen görüyorsun. Sadece ipucu konuş!</p>' : ''}
      ${!over && !canPlay && !leader ? `<p class="hint center">${myT === g.turn ? '' : 'Rakip takımın sırası. '}Kartları ${T.name} takım açıyor.</p>` : ''}
      ${over ? overButtons(ctx.R) : ''}`;
    return { html, acts };
  },
};
