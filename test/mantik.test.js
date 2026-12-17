// Oyun mantığı testleri — çalıştırma: node test/mantik.test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const el = { addEventListener() {}, innerHTML: '', contains: () => false, classList: { toggle() {} } };
const ctx = { console, crypto: require('crypto').webcrypto, localStorage: { getItem: () => null, setItem() {} },
  document: { querySelector: () => el, querySelectorAll: () => [] }, window: { addEventListener() {}, scrollTo() {} }, location: { hash: '' }, navigator: {}, setTimeout, clearTimeout, setInterval, clearInterval };
vm.createContext(ctx);
for (const f of ['js/data.js', 'js/app.js', 'js/games/spektrum.js', 'js/games/sifre.js', 'js/games/gorev.js', 'js/games/sizinti.js', 'js/games/kavanoz.js', 'js/games/ipucu.js', 'js/games/sorular.js'])
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
let fail = 0, pass = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('✗', m); } };
const run = code => vm.runInContext(code, ctx);
run(`var R = {}; R.count = (a, x) => a.filter(y => y === x).length;`);
const T = (name, fn) => { try { fn(); } catch (e) { fail++; console.log('✗', name, e.message); } };

T('kod', () => {
  for (const [g, p] of [['V', [8, 2, 11]], ['I', [6, 1, 7, 2]], ['G', [7, 1]], ['S', [6, 3]], ['K', [0]]]) {
    const code = run(`encode(${JSON.stringify(g)}, ${JSON.stringify(p)}, newSeed())`);
    const d = run(`decode(${JSON.stringify(code.toLowerCase().replace('-', ' '))})`);
    ok(d && d.code === code, 'kod gidiş-dönüş ' + code);
  }
  ok(run(`decode('X123-ABCD')`) === null, 'geçersiz oyun harfi');
  ok(run(`decode('V8')`) === null, 'eksik kod');
  ok(run(`decode('V8Z0-ABCD')`) === null, 'fazla rol (Z maskesi)');
});
T('vampir', () => {
  for (let n = 4; n <= 20; n++) for (let v = 1; v <= 3; v++) for (let mask = 0; mask < 32; mask++) {
    const sp = run(`popcount(${mask})`); if (v + sp > n) continue;
    for (let r = 1; r <= 3; r++) {
      const roles = run(`vkDeal({n:${n},v:${v},mask:${mask}}, 'ABCD', ${r})`);
      ok(roles.length === n && roles.filter(x => x === 'vampir').length === v && roles.filter(x => x !== 'vampir' && x !== 'koylu').length === sp, `vk n${n} v${v} m${mask}`);
    }
  }
  ok(JSON.stringify(run(`vkDeal({n:8,v:2,mask:3},'QWER',1)`)) === JSON.stringify(run(`vkDeal({n:8,v:2,mask:3},'QWER',1)`)), 'deterministik');
});
T('imposter', () => {
  for (let n = 3; n <= 20; n++) for (let k = 1; k <= Math.floor((n - 1) / 2); k++) for (const mode of [0, 1, 2]) {
    const d = run(`(() => { const d = impDeal({n:${n},k:${k},cat:7,mode:${mode}}, 'ZXCV', 3); return {s: d.imps.size, st: d.starter, w: d.word, iw: d.impWord, max: Math.max(...d.imps)}; })()`);
    ok(d.s === k && d.max < n && d.st >= 1 && d.st <= n && d.w && (mode !== 2 || (d.iw && d.iw !== d.w)), `imp n${n} k${k} m${mode}`);
  }
  const words = run(`range(IMP_CATS[0].words.length).map(r => impDeal({n:5,k:1,cat:0,mode:0}, 'TYUI', r + 1).word)`);
  ok(new Set(words).size === words.length, 'imposter kelimeleri tekrar etmiyor');
});
T('gorev', () => {
  for (let n = 5; n <= 10; n++) for (const m of [0, 1]) for (let r = 1; r <= 5; r++) {
    const d = run(`ggDeal({n:${n},m:${m}}, 'GHJK', ${r})`);
    ok(d.roles.length === n && d.roles.filter(x => x === 'hain').length === GG_HAIN_N(n) && d.roles.filter(x => x === 'muhbir').length === m && d.leader >= 0 && d.leader < n, `gorev n${n} m${m}`);
    ok(run(`GG_TEAMS[${n}]`).every(s => s <= n), 'ekip boyutu ≤ n');
  }
  function GG_HAIN_N(n) { return run(`GG_HAIN[${n}]`); }
  ok(run(`ggNeed(7,3)`) === 2 && run(`ggNeed(6,3)`) === 1 && run(`ggNeed(7,2)`) === 1, '4. görev kuralı');
});
T('sizinti', () => {
  for (let n = 4; n <= 12; n++) for (let r = 1; r <= 5; r++) {
    const d = run(`szDeal({n:${n},cat:7}, 'BNMA', ${r})`);
    ok(d.yon !== d.siz && d.yon < n && d.siz < n && d.word, `sizinti n${n}`);
  }
});
T('sifre', () => {
  ok(run(`GRID_WORDS.length`) >= 25 && run(`new Set(GRID_WORDS).size === GRID_WORDS.length`), 'kelime listesi benzersiz');
  for (let r = 1; r <= 30; r++) {
    const d = run(`sifreDeal('PLMK', ${r})`);
    const other = d.first === 'r' ? 'b' : 'r';
    ok(new Set(d.words).size === 25, 'tur ' + r + ' 25 farklı kelime');
    ok(R(d.key, d.first) === 9 && R(d.key, other) === 8 && R(d.key, 'n') === 7 && R(d.key, 'x') === 1, 'renk dağılımı ' + r);
  }
  function R(a, x) { return a.filter(y => y === x).length; }
});
T('spektrum', () => {
  ok(run(`spPoints(50,50)`) === 4 && run(`spPoints(50,53)`) === 4 && run(`spPoints(50,54)`) === 3 && run(`spPoints(50,59)`) === 3 && run(`spPoints(50,65)`) === 2 && run(`spPoints(50,66)`) === 0, 'puan bantları');
  ok(run(`SPEKTRUM.every(s => s.split('|').length === 2)`), 'spektrum formatı');
});
T('içerik', () => {
  ok(run(`TABU.every(s => { const p = s.split('|'); return p.length === 2 && p[1].split(',').length === 5; })`), 'tabu kartları 5 yasaklı kelimeli');
  ok(run(`PAIRS.every(p => p.length === 2 && p[0] !== p[1])`), 'imposter çiftleri');
  ok(run(`kvPool().length`) >= 50, 'kavanoz havuzu');
  ok(run(`GAMES.every(g => ROUTES[g.id])`), 'her oyunun sayfası var');
  ok(run(`GAMES.every(g => GAME_GROUPS.some(x => x[0] === g.group))`), 'her oyunun grubu var');
});
console.log(`\n${pass} başarılı, ${fail} başarısız`);
process.exit(fail ? 1 : 0);
