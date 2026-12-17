// Oyun mantığı testleri — çalıştırma: node test/mantik.test.js
// Tarayıcı olmadan tüm betikleri yükler; çevrimiçi oyunları rastgele "bot" oyuncularla
// yüzlerce kez baştan sona oynatıp kuralların bozulmadığını kontrol eder.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const el = { addEventListener() {}, innerHTML: '', contains: () => false, classList: { toggle() {} } };
const mem = {};
const storage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
const ctx = { console, crypto: require('crypto').webcrypto, localStorage: storage, sessionStorage: storage, URLSearchParams,
  document: { querySelector: () => el, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {} },
  window: { addEventListener() {}, removeEventListener() {}, scrollTo() {} }, location: { hash: '', search: '?yerel', href: 'http://x/' }, navigator: {},
  setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {} };
vm.createContext(ctx);
const FILES = ['js/config.js', 'js/data.js', 'js/kelimeler-ek.js', 'js/app.js', 'js/net.js', 'js/avatars.js', 'js/room.js', 'js/online/vk.js', 'js/online/imp.js', 'js/online/sizinti.js', 'js/online/gorev.js', 'js/online/sifre.js',
  'js/games/spektrum.js', 'js/games/kavanoz.js', 'js/games/ipucu.js', 'js/games/sorular.js'];
for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8').replace(/window\.OG_CONFIG/g, 'globalThis.OG_CONFIG'), ctx, { filename: f });
let fail = 0, pass = 0;
const fails = {};
const ok = (c, m) => { if (c) pass++; else { fail++; fails[m] = (fails[m] || 0) + 1; if (fails[m] <= 3) console.log('✗', m); } };
const run = code => vm.runInContext(code, ctx);
const T = (name, fn) => { try { fn(); } catch (e) { fail++; console.log('✗', name, e.stack); } };
const cnt = (a, x) => a.filter(y => y === x).length;
let seed = 12345;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pickR = a => a[Math.floor(rand() * a.length)];

/* ---------------- Tek telefon modu ---------------- */
T('kod', () => {
  for (const [g, p] of [['V', [8, 2, 11]], ['I', [6, 1, 7, 2]]]) {
    const code = run(`encode(${JSON.stringify(g)}, ${JSON.stringify(p)}, newSeed())`);
    const d = run(`decode(${JSON.stringify(code.toLowerCase().replace('-', ' '))})`);
    ok(d && d.code === code, 'kod gidiş-dönüş ' + code);
  }
  ok(run(`decode('X123-ABCD')`) === null, 'geçersiz oyun harfi');
  ok(run(`decode('V8Z0-ABCD')`) === null, 'fazla rol (Z maskesi)');
});
T('tek telefon vampir', () => {
  for (let n = 4; n <= 20; n++) for (let v = 1; v <= 3; v++) for (let mask = 0; mask < 32; mask++) {
    const sp = run(`popcount(${mask})`); if (v + sp > n) continue;
    const roles = run(`vkDeal({n:${n},v:${v},mask:${mask}}, 'ABCD', 2)`);
    ok(roles.length === n && cnt(roles, 'vampir') === v && roles.filter(x => x !== 'vampir' && x !== 'koylu').length === sp, 'vkDeal dağılımı');
  }
});
T('tek telefon imposter', () => {
  for (let n = 3; n <= 20; n++) for (let k = 1; k <= Math.floor((n - 1) / 2); k++) for (const mode of [0, 1, 2]) {
    const d = run(`(() => { const d = impDeal({n:${n},k:${k},cat:${run('IMP_CATS.length')},mode:${mode}}, 'ZXCV', 3); return {s: d.imps.size, w: d.word, iw: d.impWord}; })()`);
    ok(d.s === k && d.w && (mode !== 2 || (d.iw && d.iw !== d.w)), 'impDeal');
  }
});

/* ---------------- Vampir Köylü: rol dağılımı ---------------- */
T('vk rol dağılımı', () => {
  const SP = run('VK_SP');
  for (let n = 4; n <= 20; n++) {
    const a = ctx.vkAuto(n);
    ok(a.v >= 1 && a.v <= run(`vkMaxV(${n})`) && a.v + a.sp.length <= n, 'otomatik dağılım sığar n=' + n);
    ok(a.v < n - a.v, 'vampirler başta azınlıkta n=' + n);
    for (let t = 0; t < 30; t++) {
      const rvs = Array.from({ length: n }, () => { const o = { v: 1 + Math.floor(rand() * 5) }; SP.forEach(r => { o[r] = pickR([1, -1, 0]); }); return o; });
      const r = ctx.vkResolve({ mode: 'vote' }, n, rvs);
      ok(r.v >= 1 && r.v <= run(`vkMaxV(${n})`) && r.v + r.sp.length <= n && new Set(r.sp).size === r.sp.length, 'oylama dağılımı geçerli');
      const yes = x => rvs.reduce((s, o) => s + o[x], 0);
      ok(r.sp.every(x => yes(x) > 0), 'oylamada sadece 👍 fazla olan roller');
      const m = ctx.vkResolve({ mode: 'manual', v: 9, sp: SP }, n, []);
      ok(m.v <= run(`vkMaxV(${n})`) && m.v + m.sp.length <= n, 'elle seçim taşarsa kırpılır');
    }
  }
  const r = ctx.vkResolve({ mode: 'vote' }, 10, [{ v: 3, cadi: 1 }, { v: 3, cadi: -1 }, { v: 2 }]);
  ok(r.v === 3 && !r.sp.includes('cadi'), 'oy çokluğu: vampir 3, cadı eşit → yok');
  ok(ctx.vkResolve({ mode: 'vote' }, 10, [{ v: 3 }, { v: 2 }]).v === ctx.vkAuto(10).v, 'vampir sayısı eşitse otomatik');
});

/* ---------------- Vampir Köylü: rastgele botlarla tam oyunlar ---------------- */
function vkSim(n, cfg) {
  const ids = Array.from({ length: n }, (_, i) => 'p' + i);
  let now = 1e12;
  const rvs = ids.map(() => null);
  let g = ctx.vkStart(cfg, ids, 'p0', rvs, rand, now);
  const acts = {}, data = {};
  ids.forEach(id => { data[id] = { will: { g: g.gid, t: 'mektup ' + id } }; });
  const io = () => ({ act: id => acts[id] || null, data: id => data[id] || {}, will: id => data[id].will.t, name: id => id, now, cfg, rand });
  const protHist = [];
  let steps = 0, sawHunter = false;
  const alive = () => g.order.filter(id => g.alive[id]);
  while (g.phase !== 'over' && steps++ < 400) {
    const pk = g.pk, A = alive();
    const send = (id, o) => { acts[id] = Object.assign({ pk }, o); };
    const lazy = rand() < 0.1; // bazen kimse hamle yapmaz → süre dolar
    if (g.phase === 'roles') g.order.forEach(id => send(id, { ok: 1 }));
    else if (g.phase === 'night' && !lazy) A.forEach(id => {
      const r = g.roles[id];
      if (r === 'vampir') send(id, { t: pickR(A.filter(x => g.roles[x] !== 'vampir')) });
      if (r === 'doktor') { const c = A.filter(x => x !== g.lastProt); send(id, { t: pickR(c) }); }
      if (r === 'gozcu') send(id, { t: pickR(A.filter(x => x !== id)) });
    });
    else if (g.phase === 'witch') { const c = g.order.find(x => g.roles[x] === 'cadi'); send(c, { heal: rand() < 0.5, p: rand() < 0.3 ? pickR(A.filter(x => x !== c)) : null, done: true }); }
    else if (g.phase === 'hunter') { sawHunter = true; send(g.hunter, { t: rand() < 0.8 ? pickR(A) : 'none' }); }
    else if (g.phase === 'news') {
      ok(g.news && Array.isArray(g.news.items), 'haber var');
      g.news.items.forEach(x => ok(x.w === 'mektup ' + x.id, 'ölenin mektubu okunur'));
      const g2 = JSON.parse(JSON.stringify(g));
      if (g.news.next === 'day') run('vkPhase')(g2, 'day', cfg.dt, now); else ctx.vkNight(g2, cfg, now);
      g = g2; continue;
    } else if (g.phase === 'day') { if (!lazy) A.forEach(id => send(id, { skip: true })); if (rand() < 0.3 && A.some(id => g.roles[id] === 'muhtar')) { const m = A.find(id => g.roles[id] === 'muhtar'); data[m].mx = g.gid; } }
    else if (g.phase === 'vote' && !lazy) A.forEach(id => send(id, { t: rand() < 0.15 ? 'pas' : pickR(A.filter(x => x !== id)) }));
    else if (g.phase === 'verdict' && !lazy) A.filter(x => x !== g.accused).forEach(id => send(id, { v: rand() < 0.6 ? 'y' : 'n' }));
    let g2 = ctx.vkStep(g, io());
    if (!g2) { now += 600000; g2 = ctx.vkStep(g, io()); } // süre doldu
    if (!g2) { ok(false, 'vk takıldı: ' + g.phase); break; }
    if (g.phase === 'night' && g2.lastProt) protHist.push([g.day, g2.lastProt]);
    // ölüler dirilmez
    g.order.forEach(id => { if (!g.alive[id]) ok(!g2.alive[id], 'ölü dirilmez'); });
    if (g2.phase === 'witch') ok(g2.night && (g2.night.victim === null || g2.alive[g2.night.victim]), 'cadı kurbanı canlı');
    if (g.phase === 'vote' && g2.phase === 'defense') ok(g2.alive[g2.accused], 'suçlanan canlı');
    g = g2;
  }
  ok(g.phase === 'over', 'vk oyun bitiyor (' + n + ')');
  for (let i = 1; i < protHist.length; i++) if (protHist[i][0] === protHist[i - 1][0] + 1) ok(protHist[i][1] !== protHist[i - 1][1], 'doktor aynı kişiyi üst üste koruyamaz');
  const al = alive(), v = al.filter(id => g.roles[id] === 'vampir').length;
  if (g.winner === 'koy') ok(v === 0, 'köylü zaferi: vampir kalmadı');
  if (g.winner === 'vamp') ok(v > 0 && v >= al.length - v, 'vampir zaferi: çoğunluk');
  if (g.winner === 'deli') { const d = g.order.find(id => g.roles[id] === 'deli'); ok(!g.alive[d] && g.log.some(l => l.includes(d + ' asıldı')), 'deli asılarak kazanır'); }
  ok(['koy', 'vamp', 'deli'].includes(g.winner), 'kazanan belli');
  const c = {}; g.order.forEach(id => { c[g.roles[id]] = (c[g.roles[id]] || 0) + 1; });
  ok(c.vampir === g.setup.v && g.setup.sp.every(r => c[r] === 1), 'roller ayarlara uygun');
  return { w: g.winner, sawHunter };
}
T('vk tam oyun simülasyonu', () => {
  const wins = {}; let hunters = 0, games = 0;
  for (let n = 4; n <= 16; n++) for (const trial of [true, false]) for (const mode of ['auto', 'manual']) for (let k = 0; k < 12; k++) {
    const cfg = { mode, v: 1 + Math.floor(rand() * 3), sp: run('VK_SP').filter(() => rand() < 0.7), nt: 60, dt: 180, reveal: rand() < 0.5, trial, narr: false };
    const r = vkSim(n, cfg); games++;
    wins[r.w] = (wins[r.w] || 0) + 1; if (r.sawHunter) hunters++;
  }
  ok(hunters > 0, 'avcı aşaması en az bir kez oynandı');
  ok(wins.koy && wins.vamp, 'iki taraf da kazanabiliyor');
  console.log(`  vk: ${games} oyun · kazananlar ${JSON.stringify(wins)} · avcı ${hunters}`);
});
T('vk anlatıcı modu', () => {
  const g = ctx.vkStart({ mode: 'auto', narr: true, nt: 60 }, ['h', 'a', 'b', 'c', 'd'], 'h', [], rand, 1);
  ok(!g.order.includes('h') && g.order.length === 4 && g.narr === 'h', 'anlatıcı rol almaz');
});
T('vk özel kurallar', () => {
  const base = (roles, extra = {}) => Object.assign({ gid: 1, order: Object.keys(roles), roles, alive: Object.fromEntries(Object.keys(roles).map(k => [k, true])), phase: 'night', pk: 5, dl: 99, day: 1, heal: true, poison: true, lastProt: null, mayor: null, priv: {}, log: [], setup: { v: 1, sp: [] } }, extra);
  const io = (acts, cfg = {}) => ({ act: id => (acts[id] ? Object.assign({ pk: 5 }, acts[id]) : null), data: () => ({}), will: () => '', name: x => x, now: 0, rand, cfg: Object.assign({ nt: 60, dt: 180, trial: true, reveal: true }, cfg) });
  // doktor korursa kimse ölmez
  let g = ctx.vkStep(base({ v: 'vampir', d: 'doktor', a: 'koylu', b: 'koylu', c: 'koylu' }), io({ v: { t: 'a' }, d: { t: 'a' } }));
  ok(g.phase === 'news' && g.news.items.length === 0, 'doktor kurtarır');
  // gözcü sonucu sadece gözcüye
  g = ctx.vkStep(base({ v: 'vampir', s: 'gozcu', a: 'koylu', b: 'koylu', c: 'koylu' }), io({ v: { t: 'a' }, s: { t: 'v' } }));
  ok(g.priv.s && g.priv.s[0].vamp === true && Object.keys(g.priv).length === 1, 'gözcü vampiri görür');
  // cadı iyileştirir, iksir biter
  g = ctx.vkStep(base({ v: 'vampir', w: 'cadi', a: 'koylu', b: 'koylu', c: 'koylu' }), io({ v: { t: 'a' } }));
  ok(g.phase === 'witch' && g.night.victim === 'a', 'cadı sırası gelir');
  const pk = g.pk;
  const g2 = ctx.vkStep(g, Object.assign(io({}), { act: id => (id === 'w' ? { pk, heal: true, p: 'v', done: true } : null) }));
  ok(g2.alive.a && !g2.alive.v && !g2.heal && !g2.poison && g2.winner === 'koy', 'cadı iyileştirir + zehirler, köy kazanır');
  // deli asılırsa kazanır
  g = base({ v: 'vampir', x: 'deli', a: 'koylu', b: 'koylu', c: 'koylu' }, { phase: 'vote' });
  g = ctx.vkStep(g, io({ v: { t: 'x' }, a: { t: 'x' }, b: { t: 'x' }, c: { t: 'v' }, x: { t: 'v' } }, { trial: false }));
  ok(g.phase === 'over' && g.winner === 'deli', 'deli kazanır');
  // eşit oy → kimse asılmaz
  g = ctx.vkStep(base({ v: 'vampir', a: 'koylu', b: 'koylu', c: 'koylu' }, { phase: 'vote' }), io({ v: { t: 'a' }, a: { t: 'v' }, b: { t: 'pas' }, c: { t: 'b' } }));
  ok(g.phase === 'news' && g.news.items.length === 0 && g.news.extra.why, 'eşitlikte kimse asılmaz');
  // muhtar oyu 2 sayılır
  g = ctx.vkStep(base({ v: 'vampir', m: 'muhtar', a: 'koylu', b: 'koylu', c: 'koylu' }, { phase: 'vote', mayor: 'm' }), io({ m: { t: 'v' }, a: { t: 'a' }, v: { t: 'a' }, b: { t: 'v' }, c: { t: 'pas' } }, { trial: false }));
  ok(g.phase === 'over' && g.winner === 'koy', 'muhtar oyu 2 sayılır (3-2)');
  // avcı ölünce vurur
  g = ctx.vkStep(base({ v: 'vampir', h: 'avci', a: 'koylu', b: 'koylu', c: 'koylu' }), io({ v: { t: 'h' } }));
  ok(g.phase === 'hunter' && g.hunter === 'h', 'avcı sırası gelir');
  const pk2 = g.pk;
  g = ctx.vkStep(g, Object.assign(io({}), { act: id => (id === 'h' ? { pk: pk2, t: 'v' } : null) }));
  ok(g.phase === 'over' && g.winner === 'koy' && !g.alive.v, 'avcı vampiri vurur');
  // savunma + son karar: eşitlik bağışlar
  g = base({ v: 'vampir', a: 'koylu', b: 'koylu', c: 'koylu' }, { phase: 'verdict', accused: 'a' });
  g = ctx.vkStep(g, io({ v: { v: 'y' }, b: { v: 'n' }, c: { v: 'n' } }));
  ok(g.phase === 'news' && g.alive.a && g.news.extra.spared === 'a', 'son kararda çoğunluk yoksa bağışlanır');
});

/* ---------------- İmposter ---------------- */
T('imposter çevrimiçi', () => {
  for (const mode of [0, 1, 2]) for (const cat of [0, 3, run('IMP_CATS.length')]) {
    const cfg = { mode, cat, k: 1 };
    const g = { order: ['a', 'b', 'c', 'd', 'e'], round: 0, used: [], score: {}, pk: 1 };
    const pool = run(`IMP_POOL(${cat}, ${mode})`).length;
    const seen = new Set();
    for (let r = 0; r < pool; r++) { ctx.impNewRound(g, cfg, rand, 1); seen.add(g.word + '|' + (g.impWord || '')); ok(g.imps.length === 1 && g.turn.length === 5 && g.word, 'tur geçerli'); }
    ok(seen.size === pool, 'havuz bitene kadar kelime tekrar etmez');
    ctx.impNewRound(g, cfg, rand, 1);
    ok(g.used.length === 1, 'havuz bitince baştan başlar');
    const imp = g.imps[0];
    ctx.impTally(g, id => ({ t: imp }));
    ok(g.res.caught && g.order.filter(id => id !== imp).every(id => g.score[id] >= 1), 'yakalanınca diğerleri puan alır');
  }
});

/* ---------------- Gizli Görev ---------------- */
T('gizli görev simülasyonu', () => {
  const W = {};
  for (let n = 5; n <= 10; n++) for (const m of [0, 1]) for (let k = 0; k < 40; k++) {
    const ids = Array.from({ length: n }, (_, i) => 'p' + i);
    const c = { ids, cfg: { m }, players: ids.map(id => ({ id })) };
    let g = run('ONLINE.gorev').start(c, rand);
    ok(cnt(Object.values(g.roles), 'hain') === run(`GG_HAIN[${n}]`) && cnt(Object.values(g.roles), 'muhbir') === m, 'görev rolleri');
    g.phase = 'pick';
    const acts = {};
    let steps = 0;
    while (g.phase !== 'over' && steps++ < 300) {
      const pk = g.pk, send = (id, o) => { acts[id] = Object.assign({ pk }, o); };
      const L = g.order[g.leader];
      if (g.phase === 'pick') send(L, { team: [...ids].sort(() => rand() - 0.5).slice(0, run(`GG_TEAMS[${n}]`)[g.res.length]), done: true });
      if (g.phase === 'vote') ids.forEach(id => send(id, { v: rand() < 0.6 ? 'y' : 'n' }));
      if (g.phase === 'mission') g.team.forEach(id => send(id, { m: g.roles[id] === 'hain' && rand() < 0.6 ? 'x' : 'ok' }));
      if (g.phase === 'guess') send(ids.find(id => g.roles[id] === 'hain'), { t: pickR(ids.filter(id => g.roles[id] !== 'hain')) });
      const g2 = ctx.ggStep(g, id => acts[id] || null, 0);
      if (!g2) { ok(false, 'görev takıldı ' + g.phase); break; }
      if (g.phase === 'vote' && g2.lastVote && !g2.lastVote.ok) ok(g2.rejects === g.rejects + 1, 'red sayacı artar');
      g = g2;
    }
    ok(g.phase === 'over' && ['hain', 'sadik'].includes(g.win), 'görev oyunu biter');
    const okc = g.res.filter(r => r.ok).length, bad = g.res.length - okc;
    if (g.win === 'sadik') ok(okc >= 3, 'sadık zaferi 3 başarı');
    if (g.win === 'hain') ok(bad >= 3 || g.rejects >= 5 || g.guess, 'hain zaferi geçerli');
    g.res.forEach(r => ok(r.fails <= r.team.filter(id => g.roles[id] === 'hain').length, 'sabotajı sadece hain yapar'));
    W[g.win] = (W[g.win] || 0) + 1;
  }
  ok(W.hain && W.sadik, 'iki taraf da kazanabiliyor');
});

/* ---------------- Şifre Ağı ---------------- */
T('şifre ağı', () => {
  ok(run(`GRID_WORDS.length`) >= 25 && run(`new Set(GRID_WORDS).size === GRID_WORDS.length`), 'kelime listesi benzersiz');
  for (let k = 0; k < 200; k++) {
    const ids = ['a', 'b', 'c', 'd'];
    const g = run('ONLINE.sifre').start({ ids, cfg: { tm: { a: 'r', b: 'r', c: 'b', d: 'b' }, ld: { r: 'a', b: 'c' } } }, rand);
    const o = g.first === 'r' ? 'b' : 'r';
    ok(new Set(g.words).size === 25 && cnt(g.key, g.first) === 9 && cnt(g.key, o) === 8 && cnt(g.key, 'n') === 7 && cnt(g.key, 'x') === 1, 'şifre dağılımı');
    let steps = 0;
    while (g.phase !== 'over' && steps++ < 30) {
      const t = g.turn, i = pickR(g.open.map((x, j) => (x ? -1 : j)).filter(j => j >= 0));
      ctx.sfReveal(g, i);
      if (g.key[i] === 'x') ok(g.win && g.win !== t, 'bomba açan kaybeder');
      else if (g.phase !== 'over' && g.key[i] !== t) ok(g.turn !== t, 'yanlış kartta sıra geçer');
    }
    ok(g.phase === 'over', 'şifre oyunu biter');
    if (g.why.includes('Bütün')) ok(g.key.every((c, j) => c !== g.win || g.open[j]), 'kazanan tüm kartlarını açtı');
  }
});

/* ---------------- Oyundan ayrılma, takılma, avatar ---------------- */
T('ayrılma ve takılma', () => {
  const cfg = { mode: 'auto', nt: 60, dt: 180, reveal: false, trial: true };
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  const g = ctx.vkStart(cfg, ids, 'a', [], Math.random, 1);
  const vil = ids.filter(id => g.roles[id] !== 'vampir');
  g.phase = 'defense'; g.accused = vil[0]; g.day = 1;
  const r = ctx.vkRemove(JSON.parse(JSON.stringify(g)), vil[0], cfg, 5);
  ok(r && r.phase === 'news' && r.news.extra.why === 'sanık oyundan ayrıldı', 'sanık ayrılınca kimse asılmaz, oyun devam eder');
  ok(r && !r.log.join(' ').includes(run('ROLES')[g.roles[vil[0]]].name + ')'), 'gizli rol modunda ayrılanın rolü yazılmaz');
  const vamp = ids.find(id => g.roles[id] === 'vampir');
  const r2 = ctx.vkRemove(JSON.parse(JSON.stringify(Object.assign({}, g, { phase: 'day' }))), vamp, cfg, 5);
  ok(r2 && r2.phase === 'over' && r2.winner === 'koy', 'tek vampir ayrılınca köylüler kazanır');
  ok(ctx.vkRemove(JSON.parse(JSON.stringify(r2)), vil[1], cfg, 6) === null, 'bitmiş oyunda çıkarma yok');

  // Gizli Görev: takılan oyuncu
  const order = ['a', 'b', 'c', 'd', 'e'];
  const gg = { order, roles: { a: 'hain', b: 'hain', c: 'sadik', d: 'sadik', e: 'sadik' }, leader: 0, res: [], rejects: 0, phase: 'vote', team: ['a', 'c'], pk: 10 };
  const acts = { a: { pk: 10, v: 'y' }, b: { pk: 10, v: 'y' }, c: { pk: 10, v: 'y' } };
  const f1 = ctx.ggForce(gg, id => acts[id] || null, 1);
  ok(f1 && f1.phase === 'mission', 'oy vermeyenler red sayılır (3/5 evet → onay)');
  const f2 = ctx.ggForce(Object.assign({}, gg, { phase: 'mission' }), id => (id === 'a' ? { pk: 10, m: 'x' } : null), 1);
  ok(f2 && f2.res.length === 1 && !f2.res[0].ok, 'görevde seçmeyen ✅ sayılır, hain sabotajı geçerli');
  const f3 = ctx.ggForce(Object.assign({}, gg, { phase: 'pick' }), () => null, 1);
  ok(f3 && f3.leader === 1 && f3.phase === 'pick', 'seçim yapmayan liderin sırası geçer');

  // Avatarlar: odada herkes farklı
  for (let n = 1; n <= 20; n++) {
    const pl = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, data: { av: i % 3 } }));
    const m = ctx.assignAvatars(pl);
    ok(new Set(Object.values(m)).size === n, 'avatarlar çakışmaz');
  }
  ok(run(`AVATARS.every((a, i) => /^<svg/.test(avatarSvg(i)) && !/undefined|NaN/.test(avatarSvg(i)))`), 'avatar çizimleri');
});

/* ---------------- İçerik ---------------- */
T('içerik', () => {
  ok(run(`TABU.every(s => { const p = s.split('|'); return p.length === 2 && p[1].split(',').length === 5; })`), 'tabu kartları 5 yasaklı kelimeli');
  const tw = run(`TABU.map(s => s.split('|')[0].toLocaleLowerCase('tr'))`);
  ok(new Set(tw).size === tw.length, 'tabu kelimeleri benzersiz');
  ok(run(`PAIRS.every(p => p.length === 2 && p[0] !== p[1])`), 'imposter çiftleri');
  ok(run(`IMP_CATS.every(c => new Set(c.words).size === c.words.length)`), 'imposter kategorilerinde tekrar yok');
  ok(run(`SPEKTRUM.every(s => s.split('|').length === 2)`), 'spektrum formatı');
  ok(run(`kvPool().length`) >= 50, 'kavanoz havuzu');
  ok(run(`GAMES.every(g => g.online ? !!ONLINE[g.id] : !!ROUTES[g.solo])`), 'her oyun ya çevrimiçi ya tek telefon');
  ok(run(`GAMES.filter(g => g.solo).every(g => ROUTES[g.solo])`), 'tek telefon sayfaları var');
  ok(run(`GAMES.every(g => GAME_GROUPS.some(x => x[0] === g.group))`), 'her oyunun grubu var');
  ok(run(`spPoints(50,50)`) === 4 && run(`spPoints(50,66)`) === 0, 'spektrum puanı');
  console.log(`  içerik: imposter ${run('IMP_CATS.reduce((s,c)=>s+c.words.length,0)')} kelime/${run('IMP_CATS.length')} kategori · çift ${run('PAIRS.length')} · tabu ${run('TABU.length')} · sinema ${run('SINEMA.reduce((s,c)=>s+c.words.length,0)')} · şifre ${run('GRID_WORDS.length')} · spektrum ${run('SPEKTRUM.length')} · soru ${run('SORULAR.reduce((s,d)=>s+d.items.length,0)')}`);
});
console.log(`\n${pass} başarılı, ${fail} başarısız`);
process.exit(fail ? 1 : 0);
