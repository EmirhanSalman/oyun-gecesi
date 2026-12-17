'use strict';
/* =========================================================
   Köylü avatarları: 20 komik köylü, SVG ile parça parça çizilir.
   Rollere benzemesin diye pelerin, diş, stetoskop, yay vb. YOK.
   Her avatar: { n: ad, bg, skin, shirt, hat, hair?, ...aksesuar }
   ========================================================= */
const AV_DARK = '#2b1d14';
const AVATARS = [
  { n: 'Çiftçi Cemil', bg: '#9bd36a', skin: '#e8b48a', shirt: '#3d7bd9', hat: 'straw', wheat: 1, mouth: 'smile', cheeks: 1 },
  { n: 'Nine Naciye', bg: '#f5a8c8', skin: '#f3cfae', shirt: '#7a4fb5', hat: 'scarf', scarf: '#d6336c', glasses: 1, cheeks: 1, mouth: 'smile' },
  { n: 'Dede Dursun', bg: '#a7c7e7', skin: '#e0ac85', shirt: '#6b5444', hat: 'cap', cap: '#5b4636', must: 'big', mustC: '#eeeeee', brows: '#ddd', mouth: 'o' },
  { n: 'Fesli Fevzi', bg: '#ffd36b', skin: '#d99c6f', shirt: '#2f6f4f', hat: 'fez', must: 'curl', mustC: AV_DARK, mouth: 'smile' },
  { n: 'Fırıncı Fikri', bg: '#ffb26b', skin: '#f0c19a', shirt: '#ffffff', hat: 'chef', flour: 1, must: 'big', mustC: '#6b3e1f', mouth: 'grin' },
  { n: 'Çoban Cafer', bg: '#8fd3c1', skin: '#c98d5f', shirt: '#8b5a2b', hat: 'beanie', beanie: '#2f5d8a', beard: '#3b2a1e', mouth: 'smile' },
  { n: 'Örgülü Ayşe', bg: '#ffc2a8', skin: '#f6d2b0', shirt: '#e85d75', hair: 'pigtails', hairC: '#7a3e1d', freckles: 1, cheeks: 1, mouth: 'grin' },
  { n: 'Kel Kemal', bg: '#c3b5f0', skin: '#eab48c', shirt: '#c0392b', hair: 'tuft', nose: 'big', mouth: 'smirk', brows: AV_DARK },
  { n: 'Balıkçı Bayram', bg: '#7fc8f8', skin: '#d6a07a', shirt: '#1f4e79', hat: 'rain', beard: '#9a9a9a', mouth: 'smile', cheeks: 1 },
  { n: 'Çiçekçi Çiçek', bg: '#ffe08a', skin: '#f8d9bd', shirt: '#4caf7d', hair: 'flowers', hairC: '#b5651d', cheeks: 1, mouth: 'smile', lashes: 1 },
  { n: 'Kahveci Kâzım', bg: '#d7b899', skin: '#c48b62', shirt: '#3e3e3e', hat: 'cap', cap: '#2f2f2f', pipe: 1, must: 'big', mustC: '#3a2a1e', mouth: 'flat' },
  { n: 'Topuz Teyze', bg: '#f7c6e0', skin: '#f1c8a5', shirt: '#2a9d8f', hair: 'bun', hairC: '#b9b9b9', earrings: 1, glasses: 1, cheeks: 1, mouth: 'smile' },
  { n: 'Bıyıklı Bekir', bg: '#ffa07a', skin: '#d9a07a', shirt: '#264653', hair: 'short', hairC: AV_DARK, must: 'handle', mustC: AV_DARK, unibrow: 1, mouth: 'flat' },
  { n: 'Gözlüklü Gül', bg: '#b5e3f5', skin: '#f6d2b0', shirt: '#f4a261', hair: 'bowl', hairC: '#3b2414', glasses: 1, mouth: 'o', cheeks: 1 },
  { n: 'Çaycı Çetin', bg: '#f28b82', skin: '#e3b08a', shirt: '#ffffff', hat: 'beanie', beanie: '#c0392b', mouth: 'gap', cheeks: 1 },
  { n: 'Yemenili Yeter', bg: '#c5e1a5', skin: '#eec39d', shirt: '#5c6bc0', hat: 'scarf', scarf: '#f4b400', dots: 1, cheeks: 1, mouth: 'grin' },
  { n: 'Bilge Sadık', bg: '#cfd8dc', skin: '#e6b993', shirt: '#795548', hair: 'tuft', beard: '#f2f2f2', long: 1, glasses: 1, brows: '#eee', mouth: 'none' },
  { n: 'Hasatçı Hasan', bg: '#ffcf70', skin: '#b97a4f', shirt: '#d35400', hat: 'straw', mouth: 'gap', freckles: 1 },
  { n: 'Şapşal Şakir', bg: '#a0e7a0', skin: '#f2c9a2', shirt: '#8e44ad', hat: 'beanie', beanie: '#f39c12', tilt: 1, cross: 1, mouth: 'tongue' },
  { n: 'Tavuklu Tülin', bg: '#ffd1dc', skin: '#f5cfb0', shirt: '#16a085', hair: 'short', hairC: '#5a3a22', chicken: 1, mouth: 'o', cheeks: 1 },
];

function avatarSvg(i) {
  const a = AVATARS[((i % AVATARS.length) + AVATARS.length) % AVATARS.length];
  const s = [];
  const P = (d, f, extra = '') => s.push(`<path d="${d}" fill="${f}" ${extra}/>`);
  const C = (x, y, r, f, extra = '') => s.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${extra}/>`);
  const E = (x, y, rx, ry, f, extra = '') => s.push(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${extra}/>`);
  const L = (d, c, w = 2) => s.push(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);

  C(32, 32, 32, a.bg);
  E(32, 66, 23, 16, a.shirt, 'stroke="#0002"');                       // omuzlar
  // arka saç (örgüler, topuz)
  if (a.hair === 'pigtails') {
    C(13, 38, 5.5, a.hairC); C(51, 38, 5.5, a.hairC);
    P('M9 31 L13 34 L9 37 Z M17 31 L13 34 L17 37 Z', '#e74c3c'); P('M47 31 L51 34 L47 37 Z M55 31 L51 34 L55 37 Z', '#e74c3c');
  }
  if (a.hair === 'bun') C(32, 14, 6.5, a.hairC);
  if (a.hat === 'scarf') P('M13 38 Q12 14 32 13 Q52 14 51 38 Q50 50 32 52 Q14 50 13 38 Z', a.scarf);
  // kulaklar + kafa
  C(17, 35, 3.4, a.skin); C(47, 35, 3.4, a.skin);
  C(32, 34, 15, a.skin);
  if (a.earrings) { C(17, 40, 1.8, '#f1c40f'); C(47, 40, 1.8, '#f1c40f'); }
  // sakal (ağız ve bıyıktan önce)
  if (a.beard) P(a.long ? 'M17 35 Q16 62 32 62 Q48 62 47 35 Q45 45 38 46 Q32 48 26 46 Q19 45 17 35 Z' : 'M17 35 Q17 53 32 53 Q47 53 47 35 Q45 45 38 46 Q32 48 26 46 Q19 45 17 35 Z', a.beard);
  // kaşlar
  if (a.unibrow) L('M23 29 Q32 25.5 41 29', AV_DARK, 2.6);
  else if (a.brows) { L('M23.5 29.5 Q26 27.5 28.5 29', a.brows, 1.8); L('M35.5 29 Q38 27.5 40.5 29.5', a.brows, 1.8); }
  // gözler
  const ex = a.cross ? 1.2 : 0;
  C(26, 33, 2.3, '#fff'); C(38, 33, 2.3, '#fff');
  C(26 + ex, 33, 1.4, AV_DARK); C(38 - ex, 33, 1.4, AV_DARK);
  if (a.lashes) { L('M23.5 31 L22.5 29.8', AV_DARK, 1); L('M40.5 31 L41.5 29.8', AV_DARK, 1); }
  // burun
  if (a.nose === 'big') E(32, 37.5, 3.6, 3, '#0000', 'style="fill:color-mix(in srgb,' + a.skin + ' 80%,#a0522d)"');
  else E(32, 37, 1.6, 1.2, '#0000', 'style="fill:color-mix(in srgb,' + a.skin + ' 75%,#a0522d)"');
  if (a.cheeks) { C(22.5, 39, 2.6, '#ff6b6b', 'opacity=".35"'); C(41.5, 39, 2.6, '#ff6b6b', 'opacity=".35"'); }
  if (a.freckles) [[21, 37], [23, 38.5], [24.5, 36.8], [43, 37], [41, 38.5], [39.5, 36.8]].forEach(([x, y]) => C(x, y, 0.55, '#a0522d'));
  if (a.flour) { C(22, 30, 1.1, '#fff'); C(43, 39, 1.3, '#fff'); C(40, 28, 0.9, '#fff'); }
  // ağız
  const m = a.mouth;
  if (m === 'smile') L('M27.5 41.5 Q32 45.5 36.5 41.5', AV_DARK, 1.8);
  else if (m === 'grin') { P('M26.5 41 Q32 48.5 37.5 41 Z', '#7a1f1f'); P('M27.5 41.3 L36.5 41.3 L36 42.6 L28 42.6 Z', '#fff'); }
  else if (m === 'gap') { P('M26.5 41 Q32 48.5 37.5 41 Z', '#7a1f1f'); P('M27.5 41.3 L31.2 41.3 L31.2 43 L28 43 Z M32.8 41.3 L36.5 41.3 L36 43 L32.8 43 Z', '#fff'); }
  else if (m === 'o') E(32, 43, 2, 2.4, '#7a1f1f');
  else if (m === 'smirk') L('M28 42.5 Q33 44 36.5 40.5', AV_DARK, 1.8);
  else if (m === 'flat') L('M28.5 43 L35.5 43', AV_DARK, 1.8);
  else if (m === 'tongue') { L('M27.5 41.5 Q32 45.5 36.5 41.5', AV_DARK, 1.8); P('M30 43.4 Q32.5 49 35 43.4 Z', '#ff7b8a'); }
  // bıyık
  if (a.must === 'big') P('M24.5 40.5 Q27 36.6 32 39.2 Q37 36.6 39.5 40.5 Q36 42 32 40.6 Q28 42 24.5 40.5 Z', a.mustC);
  if (a.must === 'curl') P('M25 40 Q28 37 32 39 Q36 37 39 40 Q41 39 41.5 37 Q42 41 38 41.4 Q35 41 32 40.3 Q29 41 26 41.4 Q22 41 22.5 37 Q23 39 25 40 Z', a.mustC);
  if (a.must === 'handle') P('M19 37 Q20 42 25 40 Q29 37.5 32 39.4 Q35 37.5 39 40 Q44 42 45 37 Q46 43.5 39 42.2 Q35 41.4 32 40.8 Q29 41.4 25 42.2 Q18 43.5 19 37 Z', a.mustC);
  // gözlük
  if (a.glasses) { s.push(`<g fill="#ffffff22" stroke="#333" stroke-width="1.4"><circle cx="26" cy="33" r="4.3"/><circle cx="38" cy="33" r="4.3"/></g>`); L('M30.3 33 L33.7 33', '#333', 1.4); }
  // pipo, başak
  if (a.pipe) { L('M36 42.5 L43.5 44.5', '#5a3a22', 1.8); P('M42.5 42 L47 42 L46.5 47.5 L43 47.5 Z', '#6b4226'); }
  if (a.wheat) { L('M36 42 L49 33', '#c9a227', 1.4); [[45, 35.6], [47, 34.2], [43, 37]].forEach(([x, y]) => E(x, y, 1.6, 0.9, '#e0b83a', `transform="rotate(-35 ${x} ${y})"`)); }
  // saç / şapka (en üstte)
  const h = a.hat, hr = a.hair;
  if (hr === 'short') P('M17 32 Q16 18 32 17.5 Q48 18 47 32 Q44 23 32 23.5 Q20 23 17 32 Z', a.hairC);
  if (hr === 'pigtails' || hr === 'flowers' || hr === 'bun') P('M17 32 Q17 18 32 18 Q47 18 47 32 Q42 24 32 24.5 Q22 24 17 32 Z', a.hairC);
  if (hr === 'bowl') P('M16 35 Q15 17 32 17 Q49 17 48 35 L47 28 L17 28 Z', a.hairC);
  if (hr === 'tuft') { L('M31 19.5 Q28.5 14 33 12.5', AV_DARK, 1.6); L('M33 19.5 Q33 15 36 14', AV_DARK, 1.3); }
  if (hr === 'flowers') [[20, 24, '#ff6b9d'], [26, 20, '#ffd93d'], [32, 18.6, '#6bcBff'], [38, 20, '#ff6b9d'], [44, 24, '#ffd93d']].forEach(([x, y, c]) => { C(x, y, 2.8, c); C(x, y, 1.1, '#fff8'); });
  if (h === 'straw') {
    E(32, 23, 22, 5.2, '#e9c46a', 'stroke="#b8892f" stroke-width="1"');
    P('M21.5 23 Q22 9.5 32 9.5 Q42 9.5 42.5 23 Z', '#f1cf7a', 'stroke="#b8892f" stroke-width="1"');
    P('M21.8 18.5 L42.2 18.5 L42.4 21.5 L21.6 21.5 Z', '#c0392b');
  }
  if (h === 'cap') { P('M17.5 27 Q17.5 15 32 15 Q46.5 15 46.5 27 Z', a.cap); E(25, 27, 12.5, 3, a.cap, 'stroke="#0003"'); }
  if (h === 'fez') { P('M24 22 L25.5 10.5 L38.5 10.5 L40 22 Z', '#c0392b'); L('M32 10.5 Q38 10 40 17', '#1b1b1b', 1.2); C(40, 18, 1.6, '#1b1b1b'); }
  if (h === 'beanie') {
    s.push(`<g ${a.tilt ? 'transform="rotate(-14 32 22)"' : ''}>`);
    P('M17 28 Q17 12.5 32 12.5 Q47 12.5 47 28 Z', a.beanie);
    P('M16 25 L48 25 L48 30 Q32 31.5 16 30 Z', a.beanie, 'stroke="#0003" stroke-width="1.2"');
    C(32, 11.5, 4.2, '#fff');
    s.push('</g>');
  }
  if (h === 'chef') { C(24, 15, 6, '#fff', 'stroke="#ddd"'); C(40, 15, 6, '#fff', 'stroke="#ddd"'); C(32, 11, 7.5, '#fff', 'stroke="#ddd"'); P('M22 15 L42 15 L42 25 L22 25 Z', '#fff', 'stroke="#ddd"'); }
  if (h === 'rain') P('M13 31 Q13 13.5 32 13.5 Q51 13.5 51 31 Q41 25.5 32 25.5 Q23 25.5 13 31 Z', '#f4c430', 'stroke="#c99a00" stroke-width="1"');
  if (h === 'scarf') {
    P('M17 30 Q17 17 32 17 Q47 17 47 30 Q42 23 32 23 Q22 23 17 30 Z', a.scarf, 'stroke="#0002"');
    P('M26 50 L32 58 L38 50 Z', a.scarf);
    if (a.dots) [[22, 24], [28, 20], [36, 20], [42, 24], [15.5, 40], [48.5, 40]].forEach(([x, y]) => C(x, y, 1.2, '#fff'));
  }
  if (a.chicken) {
    L('M29 19 L28 21.5 M35 19 L36 21.5', '#e67e22', 1.2);
    E(32, 14, 9, 6.5, '#ffffff', 'stroke="#ccc"');
    C(40, 9, 4, '#fff', 'stroke="#ccc"');
    P('M38 5.5 Q39 3 40 5 Q41 3 42.5 5.5 L42 6.5 L38.5 6.5 Z', '#e74c3c');
    P('M43.6 9 L47 10 L43.6 11 Z', '#f39c12');
    C(41.2, 8.6, 0.9, AV_DARK);
    P('M22.5 12 Q19 10 21 15 Z', '#eee');
  }
  return `<svg class="avsvg" viewBox="0 0 64 64" role="img" aria-label="${a.n}">${s.join('')}</svg>`;
}
