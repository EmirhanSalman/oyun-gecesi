'use strict';
/* =========================================================
   🧩 Şifre Ağı — 2 takım, her takımda 1 lider
   - Masa ekranı (ortadaki telefon/tablet): 25 kelime, kart açma, sıra, kazanan
   - Lider anahtarı (liderlerin telefonu): hangi kelime hangi renk
   İkisi de oda kodundan aynı tabloyu hesaplar → sunucu gerekmez.
   Dağılım: başlayan takım 9, diğer 8, 7 tarafsız, 1 bomba.
   ========================================================= */
ROUTES.sifre = sifreSetup;
const SF_COL = { r: { name: 'Kırmızı', emoji: '🔴', color: '#e5484d' }, b: { name: 'Mavi', emoji: '🔵', color: '#3e9bff' } };
GAMEDEF.K = {
  id: 'sifre', name: 'Şifre Ağı', len: 1, parse: ([x]) => ({ x }), valid: c => c.x === 0,
  describe: () => '25 kelime · 2 takım · her takımda 1 lider',
  room: sifreRoom,
  subs: { masa: c => sifreBoard(c), lider: c => sifreKey(c) },
};

function sifreDeal(seed, round) {
  const deck = shuffle(GRID_WORDS, rng(seed + '|KD'));
  const s = ((round - 1) * 25) % deck.length;
  const words = range(25).map(i => deck[(s + i) % deck.length]); // deck ≥ 25 farklı kelime → tekrar yok
  const r = rng(seed + '|K|' + round);
  const first = r() < 0.5 ? 'r' : 'b';
  const second = first === 'r' ? 'b' : 'r';
  const key = shuffle([...Array(9).fill(first), ...Array(8).fill(second), ...Array(7).fill('n'), 'x'], r);
  return { words, key, first };
}

function sifreSetup() {
  view(`${hdr('🧩 Şifre Ağı')}
    <div class="rules">
      <b>Kurulum:</b> İki takım (Kırmızı, Mavi). Her takım bir <b>lider</b> seçer. Ortaya bir telefon/tablet koyup <b>Masa ekranı</b>nı açın; liderler kendi telefonlarında <b>Lider anahtarı</b>nı açar.<br><br>
      <b>Oynanış:</b> Sırası gelen takımın lideri <b>tek kelime + sayı</b> söyler (ör. "Deniz, 2"). Takım, masadan kartları tek tek açar:
      kendi renginiz → devam edebilirsiniz (en fazla sayı+1 tahmin), tarafsız ya da rakip kart → sıra geçer, <b>💣 bomba → anında kaybedersiniz!</b><br><br>
      Kendi kartlarının hepsini ilk açan takım kazanır. Liderler sadece ipucu konuşur; mimik, işaret yok!
    </div>
    <button class="btn big wide" data-act="start">Oyunu kur</button>`, {
    start() { go('o/' + encode('K', [0], newSeed())); },
  });
}

function sifreRoom(c) {
  const round = getRound(c);
  view(`${hdr('🧩 Şifre Ağı', 'sifre')}
    <div class="codebox"><small>Oda kodu</small><div class="code">${c.code}</div><div class="cfg">${c.d.describe(c.cfg)}</div>
      <div class="row2"><button class="btn ghost" data-act="share">🔗 Linki paylaş</button><button class="btn ghost" data-act="copy">📋 Kodu kopyala</button></div></div>
    <h2>Bu telefon ne olacak?</h2>
    <a class="btn big wide" href="#/o/${c.code}/masa">🗺️ Masa ekranı <small>(ortaya konur, herkes görür)</small></a>
    <button class="btn ghost wide" data-act="key">🔑 Lider anahtarı <small>(sadece 2 lider açar)</small></button>
    <p class="hint center">Masa ve liderler aynı <b>Tur</b> numarasında olmalı (şu an bu telefonda: Tur ${round}).</p>`, {
    share: () => shareRoom(c),
    copy: () => copyText(c.code),
    key() { if (confirm('Lider anahtarı tüm renkleri gösterir. Sadece liderler açmalı. Devam?')) go('o/' + c.code + '/lider'); },
  });
}

function sifreKey(c) {
  let round = getRound(c);
  const render = () => {
    setRound(c, round);
    const d = sifreDeal(c.seed, round);
    const f = SF_COL[d.first];
    view(`${hdr('🔑 Lider anahtarı', 'o/' + c.code)}${roundBar(round)}
      <div class="starter" style="border-color:${f.color}">${f.emoji} <b>${f.name}</b> başlar (9 kart) · diğer takım 8 kart</div>
      <div class="kgrid key">${d.words.map((w, i) => `<div class="kc k-${d.key[i]}">${d.key[i] === 'x' ? '💣 ' : ''}${esc(w)}</div>`).join('')}</div>
      <p class="hint center">🔴 Kırmızı · 🔵 Mavi · ⬜ Tarafsız · ⬛ Bomba<br>Masadaki kelimelerle aynı mı? Değilse Tur numaralarını eşitleyin.</p>`, {
      prev() { if (round > 1) { round--; render(); } },
      next() { round++; render(); },
    });
  };
  render();
}

function sifreBoard(c) {
  let round = getRound(c), sel = -1;
  let d, st, sk;
  const load = () => {
    setRound(c, round);
    d = sifreDeal(c.seed, round);
    sk = 'kb:' + c.code + ':' + round;
    st = store.get(sk, null) || { rev: [], turn: d.first, win: null, why: '' };
    sel = -1;
  };
  const left = col => d.key.filter((k, i) => k === col && !st.rev.includes(i)).length;
  const paint = () => {
    const t = SF_COL[st.turn];
    $('#kstat').innerHTML = `<span style="color:${SF_COL.r.color}">🔴 ${left('r')} kaldı</span><span style="color:${SF_COL.b.color}">🔵 ${left('b')} kaldı</span>`;
    $('#kturn').innerHTML = st.win
      ? `<div class="win" style="background:${SF_COL[st.win].color}">${SF_COL[st.win].emoji} ${SF_COL[st.win].name} kazandı! <small>${st.why}</small></div>`
      : `<div class="kturn" style="--c:${t.color}">Sıra: ${t.emoji} <b>${t.name}</b> takımında</div>`;
    $('#kgrid').innerHTML = d.words.map((w, i) => {
      const open = st.rev.includes(i) || st.win; // oyun bitince hepsi açılır
      const cls = open ? `kc k-${d.key[i]} ${st.rev.includes(i) ? 'done' : 'ghost'}` : `kc ${i === sel ? 'sel' : ''}`;
      return `<button class="${cls}" data-act="sel" data-arg="${i}">${open && d.key[i] === 'x' ? '💣 ' : ''}${esc(w)}</button>`;
    }).join('');
    $('#kopen').disabled = sel < 0 || !!st.win;
    $('#kopen').textContent = sel < 0 ? 'Bir kart seç' : `“${d.words[sel]}” kartını aç`;
    $('#kpass').disabled = !!st.win;
  };
  const render = () => {
    load();
    view(`${hdr('🗺️ Masa', 'o/' + c.code)}${roundBar(round)}
      <div class="stat" id="kstat"></div>
      <div id="kturn"></div>
      <div class="kgrid" id="kgrid"></div>
      <div class="kbar"><button class="btn" id="kopen" data-act="open">Bir kart seç</button><button class="btn ghost" id="kpass" data-act="pass">Turu bitir ⏭</button></div>
      <p class="hint center">Kartı seçip “aç” deyin (yanlış dokunmalara karşı iki adım).</p>
      <button class="btn ghost wide" data-act="reset">↺ Bu masayı sıfırla</button>`, {
      sel(a) { if (st.win) return; const i = +a; if (st.rev.includes(i)) return; sel = sel === i ? -1 : i; paint(); },
      open() {
        if (sel < 0 || st.win) return;
        const i = sel, col = d.key[i], other = st.turn === 'r' ? 'b' : 'r';
        st.rev.push(i); sel = -1;
        if (col === 'x') { st.win = other; st.why = 'Bomba açıldı 💣'; beep(150, 0.6, 0.3); }
        else if (left('r') === 0 && left('b') === 0) { st.win = st.turn; st.why = ''; } // teorik olarak oluşmaz
        else if (col !== 'n' && left(col) === 0) { st.win = col; st.why = 'Tüm kartlar bulundu'; }
        else if (col !== st.turn) { st.turn = other; beep(330, 0.15); toast(col === 'n' ? 'Tarafsız kart — sıra geçti' : 'Rakibin kartı — sıra geçti'); }
        else beep(880, 0.1);
        store.set(sk, st); paint();
        if (st.win) alarm();
      },
      pass() { if (st.win) return; st.turn = st.turn === 'r' ? 'b' : 'r'; sel = -1; store.set(sk, st); paint(); },
      reset() { if (confirm('Bu masadaki tüm açılan kartlar sıfırlansın mı?')) { store.set(sk, null); render(); } },
      prev() { if (round > 1 && confirm('Önceki tura dönülsün mü?')) { round--; render(); } },
      next() { if (confirm('Yeni kelimelerle yeni oyun? (Liderler de Tur numarasını ilerletmeli)')) { round++; render(); } },
    });
    paint(); keepAwake();
  };
  render();
}
