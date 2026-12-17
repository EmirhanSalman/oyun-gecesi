'use strict';
/* =========================================================
   ❓ Soru Kartları — tek telefon, ısınma / ara oyunu
   Desteler: Kim Daha Olası? · Ortak Akıl · Hiç Yapmadım
   ========================================================= */
ROUTES.sorular = sqSetup;
function sqSetup() {
  view(`${hdr('❓ Soru Kartları')}
    <p class="hint">Bir deste seç. Telefonu ortaya koyun ya da okuyan kişi her kartta değişsin.</p>
    ${SORULAR.map((d, i) => `<button class="deck" data-act="open" data-arg="${i}"><span>${d.emoji}</span><b>${d.name}</b><small>${d.how}</small></button>`).join('')}`, {
    open(a) { sqPlay(+a); },
  });
}
function sqPlay(di) {
  const D = SORULAR[di];
  const order = shuffle(range(D.items.length));
  let k = 0;
  const paint = () => {
    $('#q').textContent = D.items[order[k]];
    $('#qn').textContent = `${k + 1} / ${order.length}`;
  };
  view(`${hdr(D.emoji + ' ' + D.name, 'sorular')}
    <div class="rules">${D.how}</div>
    <div class="tcard qcard"><div class="tw" id="q"></div><div class="tcat" id="qn"></div></div>
    <div class="row2"><button class="btn ghost" data-act="prev">◀ Önceki</button><button class="btn" data-act="next">Sonraki ▶</button></div>`, {
    prev() { if (k > 0) { k--; paint(); } },
    next() {
      if (k < order.length - 1) k++;
      else { toast('Deste bitti! Yeniden karıştırıldı'); order.splice(0, order.length, ...shuffle(order)); k = 0; }
      paint();
    },
  });
  paint();
}
