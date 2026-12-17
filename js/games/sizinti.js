'use strict';
/* =========================================================
   🐀 Sızıntı — 4–12 kişi, gizli rol + evet/hayır soruları
   Roller: Yönetici (herkes bilir, kelimeyi bilir) · Sızıntı (gizli,
   kelimeyi bilir) · Vatandaşlar.
   1) Herkes yöneticiye evet/hayır soruları sorup 5 dk içinde kelimeyi bulur.
   2) Bulunursa herkes aynı anda sızıntı sandığını gösterir.
   Kelime bulunamazsa HERKES kaybeder (sızıntı da) → sızıntı yardım etmek zorunda.
   ========================================================= */
ROUTES.sizinti = szSetup;
GAMEDEF.S = {
  id: 'sizinti', name: 'Sızıntı', len: 2, parse: ([n, cat]) => ({ n, cat }),
  valid: c => c.n >= 4 && c.n <= 20 && c.cat <= IMP_CATS.length,
  describe: c => `${c.n} oyuncu · ${c.cat >= IMP_CATS.length ? '🎲 Karışık' : IMP_CATS[c.cat].emoji + ' ' + IMP_CATS[c.cat].name}`,
  card: szCard, clock: 300,
};
function szDeal(cfg, seed, round) {
  const r = rng(seed + '|S|' + round);
  const order = shuffle(range(cfg.n), r);
  const pool = cfg.cat >= IMP_CATS.length ? IMP_CATS.flatMap((c, ci) => c.words.map(w => [ci, w])) : IMP_CATS[cfg.cat].words.map(w => [cfg.cat, w]);
  const deck = shuffle(pool, rng(seed + '|SD|' + cfg.cat));
  const [ci, word] = deck[(round - 1) % deck.length];
  return { yon: order[0], siz: order[1], word, cat: IMP_CATS[ci] };
}
function szCard(cfg, seed, round, seat) {
  const d = szDeal(cfg, seed, round), i = seat - 1;
  let color, html, clock = 0;
  if (i === d.yon) {
    color = '#eab308'; clock = 300;
    html = `<div class="big">🎩</div><h3>Yöneticisin</h3><div class="small">Gizli kelime</div><div class="word">${esc(d.word)}</div>
      <p>Kendini herkese açıkla ve aşağıdaki sayacı başlat. Soruları sadece <b>Evet / Hayır / Bilmiyorum</b> diye yanıtla. Sen sızıntı değilsin, sızıntıyı yakalamak senin de amacın.</p>`;
  } else if (i === d.siz) {
    color = '#e5484d';
    html = `<div class="big">🐀</div><h3>SIZINTI SENSİN</h3><div class="small">Gizli kelime</div><div class="word">${esc(d.word)}</div>
      <p>Kelimeyi biliyorsun! Soruları ustaca sorarak grubu doğru yöne it ama <b>çok bilmiş görünme</b>. Kelime bulunamazsa sen de kaybedersin.</p>`;
  } else {
    color = '#14b8a6';
    html = `<div class="big">🙋</div><h3>Vatandaş</h3><div class="small">Kategori</div><div class="word sm">${d.cat.emoji} ${d.cat.name}</div>
      <p>Yöneticiye evet/hayır soruları sorarak kelimeyi bulun. Sonra aranızdan kelimeyi önceden bilen <b>sızıntıyı</b> yakalayın.</p>`;
  }
  return {
    color, html, clock,
    extra: `<div class="starter">🎩 Yönetici: <b>Oyuncu ${d.yon + 1}</b> <small>(sayaç onda)</small></div>`,
    reveal: () => `<div class="reveal"><h3>Sonuç</h3><p>Sızıntı: <b>Oyuncu ${d.siz + 1}</b></p><p>Kelime: <b>${esc(d.word)}</b></p></div>`,
  };
}
function szSetup() {
  F = { n: 6, cat: IMP_CATS.length };
  view(`${hdr('🐀 Sızıntı')}
    <div class="rules"><ol>
      <li>Herkes kartına bakar. <b>Yönetici</b> kendini açıklar ve 5 dakikalık sayacı başlatır.</li>
      <li>Herkes yöneticiye <b>evet/hayır</b> soruları sorarak gizli kelimeyi bulmaya çalışır.</li>
      <li>Süre biterse kelime bulunamadı demektir: <b>herkes kaybeder.</b></li>
      <li>Kelime bulunursa kısa bir tartışma yapın, sonra 3'ten geri sayıp herkes (yönetici dahil) <b>sızıntı</b> sandığını göstersin.</li>
      <li>Sızıntı yakalanırsa vatandaşlar + yönetici kazanır, yakalanamazsa sızıntı kazanır.</li></ol>
      İpucu: Kelimeyi çok hızlı bulduran kişi şüphelidir… ama çok yavaş da kalmamalısınız!</div>
    <div class="panel">${stepper('n', 'Oyuncu sayısı', 4, 12)}</div>
    <h2>Kategori</h2>${chips('cat', [[IMP_CATS.length, '🎲 Karışık'], ...IMP_CATS.map((c, i) => [i, c.emoji + ' ' + c.name])])}
    <button class="btn big wide" data-act="start">Oyunu kur</button>`, {
    start() { go('o/' + encode('S', [F.n, F.cat], newSeed())); },
  });
}
