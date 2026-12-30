/* 스티커·테이프·테마·펫 그림. 모두 코드로 그린 SVG라 확대해도 깨지지 않는다 */
const Art = (() => {
  const K = '#8d6460';
  const svg = (inner, vb = '0 0 100 100') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="none" stroke="${K}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const P = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
  const C = (x, y, r, f = 'none', e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
  const E = (x, y, a, b, f = 'none', e = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`;
  const R = (x, y, w, h, r, f = 'none', e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`;
  const spin = (n, fn) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${i * 360 / n} 50 50)">${fn(i)}</g>`).join('');
  const face = (x, y, s = 1) => C(x - 8 * s, y, 1.6 * s, K, 'stroke="none"') + C(x + 8 * s, y, 1.6 * s, K, 'stroke="none"') + P(`M${x - 3 * s} ${y + 4 * s}q${3 * s} ${3 * s} ${6 * s} 0`) +
    E(x - 13 * s, y + 5 * s, 3 * s, 1.8 * s, '#f6b7b2', 'stroke="none"') + E(x + 13 * s, y + 5 * s, 3 * s, 1.8 * s, '#f6b7b2', 'stroke="none"');
  const heart = (f, t = '') => `<g transform="${t}">${P('M50 82C22 62 14 48 16 34c2-13 22-18 34 0 12-18 32-13 34 0 2 14-6 28-34 48z', f)}</g>`;
  const star = f => P('M50 14l10.6 22.6 24.8 3.2-18.2 17.1 4.7 24.5L50 69.5 28.1 81.4l4.7-24.5L14.6 39.8l24.8-3.2z', f);
  const cloud = f => P('M28 72c-20 0-20-26-2-27 2-20 30-24 37-8 18-3 24 14 16 21 8 6 2 14-6 14z', f);
  const flower = (f, c, n = 5) => spin(n, () => E(50, 29, 12, 16, f)) + C(50, 50, 9, c);
  const leaf = (f, t) => `<g transform="${t}">${P('M0 0c4-16 20-20 32-14C28 0 14 6 0 0zM0 0c10-4 18-8 24-10', f)}</g>`;
  const snowman = P('M30 40q-6-4-12-10m4 4l-5 1m4-7l1 6M70 40q8-4 12-9m-5 4l6 1m-3-8l-3 7') + P('M50 90C22 90 20 58 36 48h28c16 10 14 42-14 42z', '#fff') + C(50, 32, 19, '#fff') +
    P('M44 14c2-9 14-8 14-1l-1 3z', '#f7c7c2') + P('M31 41q19 10 38 0l2 8q-21 10-42 0z', '#ef918b') + P('M62 48l8 16-9 3-6-17z', '#ef918b') + face(50, 30, .9);
  const animal = (ears, body, inner, extra = '') => ears(body, inner) + P('M20 92c0-20 12-28 30-28s30 8 30 28z', body) + E(50, 48, 31, 26, body) + face(50, 48, 1.3) + extra;
  const ears = {
    cat: (b, i) => P('M24 36l-2-22 20 10zM76 36l2-22-20 10z', b) + P('M27 28l0-7 7 4zM73 28l0-7-7 4z', i, 'stroke="none"'),
    bear: (b, i) => C(26, 27, 10, b) + C(74, 27, 10, b) + C(26, 27, 4.5, i, 'stroke="none"') + C(74, 27, 4.5, i, 'stroke="none"'),
    rabbit: (b, i) => E(37, 18, 8, 17, b) + E(63, 18, 8, 17, b) + E(37, 18, 3.5, 11, i, 'stroke="none"') + E(63, 18, 3.5, 11, i, 'stroke="none"')
  };
  const whale = P('M12 56c0-22 20-30 36-28 22 2 28 18 34 18 0-8-4-12-8-16 8-2 12 2 14 6 2-4 6-6 10-4-1 10-6 14-8 22-3 18-20 26-38 26-26 0-40-8-40-24z', '#a9d4ee') + P('M14 62c14 8 40 8 54 2-4 10-14 16-28 16-16 0-25-6-26-18z', '#fff') + C(28, 52, 2, K, 'stroke="none"') + P('M46 22q-2-10-10-10M46 22q2-10 10-10');


  /* ── 다꾸 스티커: 하늘 바다 / 플래너 / 말풍선 글씨 / 외침 글자 / 띠지 ── */
  const L = '#6f858c', NOTE = 'Gaegu,Pretendard', POPF = 'Jua,Pretendard';
  const cut = s => '<g filter="url(#cut)" stroke="' + L + '" stroke-width="2.2">' + s + '</g>'; // 흰 칼선 테두리
  const tx = (s, x, y, z, f = K, font = NOTE, e = '') => '<text x="' + x + '" y="' + y + '" font-size="' + z + '" fill="' + f + '" font-family="' + font + '" font-weight="700" text-anchor="middle" stroke="none" ' + e + '>' + s + '</text>';
  const dotEyes = (x, y, d, c = L) => C(x - d, y, 1.7, c, 'stroke="none"') + C(x + d, y, 1.7, c, 'stroke="none"') + P('M' + (x - 2.5) + ' ' + (y + 3) + 'q2.5 2.5 5 0', 'none', 'stroke="' + c + '"');
  const puff = (x, y, s, f = '#fff') => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + P('M10 30c-12-1-11-17 1-17C13 0 32-2 36 9c13-3 19 10 11 16 2 5-3 6-8 5z', f) + dotEyes(27, 17, 6) + '</g>';
  const twinkle = (x, y, s, f = '#fbf1c4') => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + P('M0-20C2-6 6-2 18 0 6 2 2 6 0 20-2 6-6 2-18 0-6-2-2-6 0-20z', f) + '</g>';
  const peek = (ear, b, i, note, more = '') => '<g transform="translate(12 -6) scale(.76)">' + ear(b, i) + E(50, 48, 31, 26, b) + face(50, 46, 1.2) + more + '</g>' + R(10, 42, 80, 50, 4, note) + E(30, 43, 6, 5, b) + E(70, 43, 6, 5, b);
  const dogEar = b => P('M24 34C8 34 8 62 20 64q8-8 10-24zM76 34c16 0 16 28 4 30q-8-8-10-24z', b);
  const squirrel = P('M64 84c30 4 32-34 18-46-10-9-26 0-20 12 6 10-4 18-6 26z', '#c99a72') + P('M72 74c12-6 12-22 6-28', 'none', 'stroke="#f6e2c8" stroke-width="4"') + P('M28 34l0-12 9 7zM52 34l0-12-9 7z', '#d9ab82') + P('M26 90c-2-22 6-32 18-32s22 12 18 32z', '#d9ab82') + E(44, 78, 9, 11, '#fff4e4', 'stroke="none"') + E(40, 44, 20, 16, '#d9ab82') + face(40, 43, .85) + E(44, 72, 6, 7, '#b98a5e') + P('M38 70q6-7 12 0', '#8d6a4c');
  const acorn = P('M30 46h40c2 24-12 34-20 42-8-8-22-18-20-42z', '#e3b98b') + P('M24 46c0-28 52-28 52 0q-26 8-52 0zM50 26v-10', '#a97d5a') + face(50, 58, .8);
  const penguin = P('M50 14c-26 0-32 28-32 46 0 20 14 30 32 30s32-10 32-30c0-18-6-46-32-46z', '#7f9cb8') + P('M50 30c-14-10-24 2-20 16-8 26 6 38 20 38s28-12 20-38c4-14-6-26-20-16z', '#fff') + C(40, 42, 2.4, K, 'stroke="none"') + C(60, 42, 2.4, K, 'stroke="none"') + P('M45 47h10l-5 6z', '#f3b765') + P('M27 60q23 11 46 0l1 8q-24 11-48 0z', '#ef918b') + P('M18 56q-10 8-7 18M82 56q10 8 7 18') + E(39, 91, 9, 4, '#f3b765') + E(61, 91, 9, 4, '#f3b765');
  const W = {}; // 정사각형이 아닌 스티커의 그림 영역
  const wide = (id, w, hh, s) => { W[id] = [w, hh]; return s; };
  const SKY = {
    skyfish: wide('skyfish', 130, 90, cut(P('M14 46C28 20 74 20 98 44l20-14c-2 12-2 22 2 34L98 54C76 78 30 74 14 46z', '#bcdcdc') + P('M44 30c10 8 10 26 0 38M62 27c10 10 10 32 0 42', 'none', 'stroke="#fff" stroke-width="4"') + C(28, 44, 2.4, L, 'stroke="none"') + P('M56 70l8 10 6-13', '#a9cfd6') + puff(40, 2, .8))),
    turtle: wide('turtle', 120, 90, cut(E(36, 74, 10, 7, '#cfe3cf') + E(82, 74, 10, 7, '#cfe3cf') + P('M88 56c4-18 26-16 24-2-1 12-14 14-24 12z', '#cfe3cf') + P('M14 66c0-44 76-44 78 0q-39 14-78 0z', '#a7ccc4') + P('M40 40l12-6 14 6 0 14-14 6-12-6zM40 54l-14 8M66 54l14 8', '#c3ded6') + C(102, 52, 2, L, 'stroke="none"') + puff(30, 6, .72))),
    jelly: cut(P('M20 50C14 6 86 6 80 50q-8 8-15 0-7 8-15 0-8 8-15 0-7 8-15 0z', '#cfe0ee') + P('M28 56q-6 12 0 20t0 16M43 58q-6 10 0 18t0 16M58 58q6 10 0 18t0 16M72 56q6 12 0 20t0 16') + dotEyes(50, 36, 9) + E(34, 40, 4, 2.4, '#f6c3c0', 'stroke="none"') + E(66, 40, 4, 2.4, '#f6c3c0', 'stroke="none"')),
    boat: wide('boat', 120, 90, cut(P('M6 72c12-12 96-12 108 0-6 14-100 14-108 0z', '#bcdcdc') + P('M14 48h92L90 72H30z', '#fff') + P('M34 48l26-36 26 36z', '#fdfaf0') + P('M60 12v36M14 48l30 10M106 48L76 58') + twinkle(100, 20, .5))),
    moonnap: cut(P('M64 12C30 6 10 38 22 64c12 26 46 28 62 6C52 74 42 38 64 12z', '#fbf1c4') + puff(38, 46, .9) + twinkle(76, 26, .5, '#cfe0ee')),
    twinkles: cut(twinkle(40, 46, 1.6) + twinkle(76, 24, .8, '#cfe0ee') + twinkle(74, 76, .9, '#f8d3d0')),
    parasol: cut(P('M50 22v60c0 12 16 12 16 0') + P('M12 52C16 8 84 8 88 52q-8-7-13 0-6-8-12 0-7-8-13 0-6-8-13 0-6-7-12 0-5-7-13 0z', '#bcdcdc') + C(34, 34, 5, '#f6c3c0') + C(56, 26, 4, '#fff') + C(68, 40, 5, '#fbf1c4')),
    goldfish: cut(P('M12 52c10-22 38-24 52-6 8-14 20-16 26-12-6 8-6 24 0 34-8 4-20 0-26-12-14 18-42 16-52-4z', '#f3b5ac') + C(26, 48, 2.6, L, 'stroke="none"') + P('M40 40q6 11 0 24M36 34q8-12 20 2') + C(12, 30, 4, '#fff') + C(20, 18, 2.6, '#fff')),
    planet: cut(C(50, 50, 27, '#cfe0ee') + P('M30 40q14 8 38 0M26 58q22 8 46-2', 'none', 'stroke="#fff" stroke-width="4"') + P('M24 56C2 74 22 80 52 66c30-14 48-34 30-36q-6 0-10 2', 'none', 'stroke-width="3.4"') + dotEyes(50, 48, 8) + twinkle(82, 78, .5)),
    pond: wide('pond', 130, 84, cut(P('M26 66C4 66 4 40 22 38 24 14 54 10 64 22c14-14 42-8 44 12 18 2 18 32-4 34-20 8-58 8-78-2z', '#bcdcdc') + P('M66 30c-14 0-18 22 0 26-8-8-8-18 0-26z', '#fbf1c4') + twinkle(94, 42, .5, '#fff') + twinkle(38, 46, .5, '#fff') + P('M48 66q12 5 30 0', 'none', 'stroke="#fff" stroke-width="3"'))),
    shell: cut(P('M50 82L16 50C18 12 82 12 84 50z', '#f8d3d0') + P('M50 82L32 26M50 82V20M50 82l18-56M50 82L22 38M50 82l28-44M38 82h24')),
    bottle: cut('<g transform="rotate(18 50 50)">' + P('M42 22h16v14c14 6 16 14 16 22v24c0 6-4 8-8 8H34c-4 0-8-2-8-8V58c0-8 2-16 16-22z', '#e6f1f1') + P('M26 66q12-8 24 0t24 0v16c0 6-4 8-8 8H34c-4 0-8-2-8-8z', '#a9cfd6') + R(41, 12, 18, 11, 3, '#d8b592') + twinkle(50, 52, .5) + '</g>')
  };
  const pill = (id, t, f, c = '#fff', w = 84) => wide(id, w, 36, R(3, 3, w - 6, 30, 15, f, 'stroke-width="2"') + tx(t, w / 2, 24, 19, c));
  const PLAN = {
    squirrel, acorn,
    checklist: wide('checklist', 100, 130, R(6, 6, 88, 118, 5, '#fdf6e6') + tx('checklist', 50, 27, 17) + [44, 60, 76, 92, 108].map((y, i) => C(19, y, 4.5, '#fff') + P('M30 ' + (y + 5) + 'h54', 'none', 'stroke="#d8c4b0" stroke-width="1.6"') + (i < 2 ? P('M16 ' + y + 'l3 3 6-8', 'none', 'stroke="#ef7f7a"') : '')).join('')),
    notecat: peek(ears.cat, '#f6d2a8', '#f6b7b2', '#fdeeb5'), notebear: peek(ears.bear, '#c9a07e', '#f1dcc4', '#d5e5d0'), noterabbit: '<g transform="translate(0 6) scale(1 .94)">' + peek(ears.rabbit, '#fff', '#f9cfd0', '#d0e3ee') + '</g>', notedog: peek(dogEar, '#e8d2b8', '#fff', '#f9d6cd'),
    memolined: P('M14 14h72v72H14z', '#fff') + P('M14 14h72v14H14z', '#f9cfd0') + P('M24 44h52M24 56h52M24 68h34', 'none', 'stroke="#e3cfc8"'),
    ...Object.fromEntries(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((d, i) => ['day' + d, pill('day' + d, d, ['#a89684', '#c2b09c', '#a89684', '#c2b09c', '#a89684', '#8fb0cc', '#e39a93'][i])])),
    ...Object.fromEntries([['휴가', '#8fb8cc'], ['약속', '#f2b38b'], ['시험', '#e39a93'], ['생일', '#f3b1c0'], ['병원', '#9cc4ae'], ['월급날', '#e6bd5c'], ['여행', '#a5a9dc'], ['마감', '#8d6460']].map(([t, c], i) => ['tag' + i, pill('tag' + i, t, c)])),
    arrowlong: wide('arrowlong', 160, 28, P('M8 14h144M18 5L8 14l10 9M142 5l10 9-10 9')), tulips: wide('tulips', 120, 90, [['#f6b0ae', 26], ['#fbdc7e', 60], ['#c9b6e8', 94]].map(([c, x], i) => P('M' + x + ' 38v44M' + x + ' 72q-12-2-13-14 12 2 13 14zM' + x + ' 72q12-2 13-14-12 2-13 14z', '#a9d8b2') + P('M' + (x - 12) + ' 14l6 6 6-9 6 9 6-6c3 18-4 26-12 26s-15-8-12-26z', c)).join(''))
  };
  const ov = (t, w = 120, f = '#fff', c = K) => E(w / 2, 26, w / 2 - 4, 21, f) + tx(t, w / 2, 33, 20, c);
  const say = (t, w = 124, f = '#fff', c = K) => P('M16 5h' + (w - 32) + 'q12 0 12 12v14q0 12-12 12H42l-12 13-1-13H16Q4 43 4 31V17Q4 5 16 5z', f) + tx(t, w / 2, 31, 20, c);
  const mist = (t, w = 124, f = '#fff', c = K) => { const n = Math.round(w / 21), s = (w - 24) / n; let d = 'M12 14'; for (let i = 0; i < n; i++) d += 'a' + s / 2 + ' 5.5 0 0 1 ' + s + ' 0'; d += 'a9 14 0 0 1 0 28'; for (let i = 0; i < n; i++) d += 'a' + s / 2 + ' 5.5 0 0 1 ' + -s + ' 0'; return P(d + 'a9 14 0 0 1 0-28z', f) + tx(t, w / 2, 35, 20, c); };
  const talk = [['say0', say, '나 왔다!', 110], ['say1', ov, '귀여워…!', 120], ['say2', mist, '느낌 좋은 날', 140], ['say3', ov, '졸려…', 96, '#4a4140', '#fff'], ['say4', say, '배고파요', 116, '#fff3c4'], ['say5', mist, '쿨쿨 zZ', 110, '#dcecf8'], ['say6', say, '오늘 뭐 하지?', 150], ['say7', ov, '집에 갈래', 122, '#f9dedb'], ['say8', mist, '수고했어 ♥', 136, '#fdeef1'], ['say9', say, '커피 한 잔만', 142, '#f0e2d3'], ['say10', ov, '아무튼 화이팅', 156, '#e3f1e3'], ['say11', say, '기대된다!!', 128, '#4a4140', '#fff']];
  const SAY = Object.fromEntries(talk.map(([id, fn, t, w, f, c]) => [id, wide(id, w, 58, fn(t, w, f, c))]));
  const big = (t, x, y, z, f, line) => tx(t, x, y, z, f, POPF, 'style="paint-order:stroke;stroke:' + line + ';stroke-width:5px;stroke-linejoin:round"');
  const shout = (id, t, fill, line, w = 120) => wide(id, w, 74, '<g filter="url(#cut)"><g stroke="' + line + '" stroke-width="3">' + mist('', w, fill).replace(/<text.*/, '').replace('<path', '<path transform="translate(0 -7) scale(1 1.5)"') + '</g>' + big(t, w / 2, 48, 32, '#fff', line) + '</g>');
  const spike = f => { let d = ''; for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14, r = i % 2 ? .74 : 1; d += (i ? 'L' : 'M') + (60 + Math.cos(a) * 56 * r).toFixed(1) + ' ' + (45 + Math.sin(a) * 42 * r).toFixed(1); } return P(d + 'z', f); };
  const tiles = (t, cs) => [...t].map((c, i) => '<g transform="translate(' + (23 + i * 38) + ' ' + (i % 2 ? 40 : 34) + ') rotate(' + (i % 2 ? 7 : -7) + ')">' + R(-17, -18, 34, 36, 4, cs[i % cs.length], 'stroke="none"') + tx(c, 0, 10, 28, '#fff', POPF) + '</g>').join('');
  const SHOUT = {
    pop0: shout('pop0', '뿌듯', '#b9dfb4', '#5b9c68'), pop1: shout('pop1', '깜짝', '#f9c9d0', '#dd7186'), pop2: shout('pop2', '두근', '#d5cbf1', '#8a76c9'), pop3: shout('pop3', '야호!', '#bfe0f2', '#4f94bd', 130),
    pop4: wide('pop4', 120, 90, '<g filter="url(#cut)">' + spike('#fde08d') + big('최고', 60, 57, 34, '#e8655f', '#fff') + '</g>'), pop5: wide('pop5', 120, 90, '<g filter="url(#cut)">' + spike('#f9c4c4') + big('중요', 60, 57, 34, '#fff', '#dd6a66') + '</g>'),
    pop6: wide('pop6', 122, 76, '<g filter="url(#cut)">' + tiles('신난다', ['#e8837f', '#5fa8cf', '#eab54a']) + '</g>'), pop7: wide('pop7', 160, 76, '<g filter="url(#cut)">' + tiles('주말최고', ['#8cc29a', '#e99ab0', '#8f9be0', '#eaa65a']) + '</g>'), pop8: wide('pop8', 110, 62, '<g filter="url(#cut)">' + E(55, 31, 47, 24, '#f5a45c', 'stroke="#c9722d"') + big('오예', 55, 42, 30, '#fff', '#c9722d') + '</g>')
  };
  const strip = (id, t, f, c, w) => wide(id, w, 34, P('M2 4l' + (w - 5) + '-1 1 27-' + (w - 6) + ' 1z', f, 'stroke="none"') + tx(t, w / 2, 24, 18, c, 'Pretendard'));
  const BAND = {
    band0: strip('band0', '오늘 할 일', '#fff09a', '#4a4140', 116), band1: strip('band1', '★ 잊지 말기 ★', '#f9c6d2', '#4a4140', 150), band2: strip('band2', '할 수 있다!!', '#c4e8c6', '#4a4140', 126), band3: strip('band3', '♥ 내 하루 ♥', '#4a4140', '#fff', 128), band4: strip('band4', '이번 달 목표', '#c8e2f6', '#4a4140', 130), band5: strip('band5', '느긋하게 가도 돼', '#e2d8f6', '#4a4140', 158),
    barcode: wide('barcode', 130, 56, R(3, 3, 124, 50, 5, '#f9d0cc', 'stroke="none"') + tx('MY DIARY', 36, 25, 11, '#6b4b46', 'Pretendard') + tx('No. 365', 32, 41, 10, '#6b4b46', 'Pretendard') + [0, 4, 7, 12, 15, 20, 24, 27, 33, 36, 41, 45].map((x, i) => R(72 + x, 12, i % 3 ? 1.6 : 2.8, 32, 0, '#6b4b46', 'stroke="none"')).join('')),
    ticket: wide('ticket', 130, 60, P('M4 6h122v16a8 8 0 0 0 0 16v16H4V38a8 8 0 0 0 0-16z', '#fdeeb5') + P('M94 10v40', 'none', 'stroke-dasharray="3 5"') + tx('행복 이용권', 53, 35, 15) + heart('#f5a9a4', 'translate(99 19) scale(.22)'))
  };

  /* 먼작귀: 사용자가 준 그림을 오린 것(src/chiikawa, scripts/cut-stickers.py). 우사기 펫처럼 개인용이라 배포하지 않는다 */
  const CHI = Object.fromEntries(Object.entries({"santa":[84,100],"tree":[88,100],"parka":[67,100],"cocoa":[97,100],"hachi-lens":[92,100],"usagi-lens":[97,100],"glasses":[87,100],"books":[91,100],"nurse":[94,100],"hachi-nurse":[88,100],"chii-nurse":[78,100],"heart":[100,92],"lying":[100,60],"cry":[91,100],"rest":[96,100],"clover":[100,99],"momo-clover":[100,99],"momo-smile":[100,93],"momo-sweat":[100,96],"pout":[100,85],"cool":[100,94],"melt":[100,97],"hachi-calm":[100,89],"hachi-drop":[100,88],"hachi-look":[85,100],"sofa":[95,100],"momo-tail":[100,96],"momo-cry":[88,100],"pillow":[100,79],"peace":[100,91],"headphone":[97,100],"shark-hachi":[100,66],"shark-chii":[100,66],"orca":[100,70],"sunfish":[90,100],"dolphin":[100,89],"chicken":[82,100],"shrimp":[80,100]}).map(([k, [w, h]]) => ['chi-' + k, wide('chi-' + k, w, h, '<image href="chiikawa/' + k + '.webp" width="' + w + '" height="' + h + '"/>')]));
  const chi = names => Object.fromEntries(names.split(' ').map(n => ['chi-' + n, CHI['chi-' + n]]));
  const S = [
    ['하치와레', chi('cocoa hachi-lens hachi-nurse cry hachi-calm hachi-drop hachi-look headphone shark-hachi')],
    ['치이카와', chi('chii-nurse pout shark-chii')],
    ['우사기', chi('santa tree parka usagi-lens glasses books nurse heart lying rest clover cool melt sofa pillow peace orca sunfish dolphin chicken shrimp')],
    ['모몽가', chi('momo-clover momo-smile momo-sweat momo-tail momo-cry')],
    ['하늘 바다', SKY], ['플래너', PLAN], ['말풍선', SAY], ['외침', SHOUT], ['띠지', BAND],
    ['겨울', {
      snowman, snowflake: spin(6, () => P('M50 50V14M50 26l-8-8M50 26l8-8M50 38l-6-6M50 38l6-6')) ,
      mitten: P('M30 74V38c0-26 36-26 36 0v6c6-8 18-4 14 6-3 8-10 12-14 24z', '#f7b9b5') + R(27, 72, 42, 14, 5, '#fff') + heart('#fff', 'translate(35 34) scale(.27)'),
      beanie: P('M18 70c0-54 64-54 64 0z', '#a9d8b2') + P('M24 52l8 8 9-9 9 9 9-9 9 9 8-8', 'none', 'stroke="#fff" stroke-width="4"') + R(14, 66, 72, 15, 7, '#fff7dd') + C(50, 21, 9, '#fff7dd'),
      muffler: P('M22 26c10-12 46-12 56 0 6 10-2 18-10 20H32c-8-2-16-10-10-20z', '#ef918b') + P('M56 44l20 34-14 8-20-38z', '#f5aaa4') + P('M62 86l-2 6M68 83l1 7M74 79l3 6'),
      earmuff: P('M20 56C16 6 84 6 80 56', 'none', 'stroke-width="5"') + R(10, 48, 20, 30, 10, '#f7b9b5') + R(70, 48, 20, 30, 10, '#f7b9b5'),
      cocoa: P('M22 40h46v30c0 10-6 16-14 16H36c-8 0-14-6-14-16z', '#f3b4ae') + P('M68 48c16-4 16 24 0 20') + E(45, 40, 23, 6, '#9c6b57') + R(34, 34, 9, 8, 3, '#fff') + R(46, 35, 9, 8, 3, '#fff') + P('M36 26q-4-6 0-12M50 26q-4-6 0-12'),
      tree: P('M50 12L30 36h9L22 58h11L16 80h68L67 58h11L61 36h9z', '#a5cfa8') + R(44, 80, 12, 11, 2, '#c69a78') + C(44, 46, 3, '#f7c8a0') + C(58, 60, 3, '#ef918b') + C(38, 70, 3, '#fbe08a') + C(62, 73, 3, '#a9d4ee'),
      gift: R(20, 44, 60, 42, 5, '#fbd9d5') + R(15, 32, 70, 15, 4, '#ef918b') + P('M45 32h10v54H45z', '#fff7dd') + P('M50 32C30 32 28 12 40 14c7 1 10 12 10 18 0-6 3-17 10-18 12-2 10 18-10 18z', '#fff7dd'),
      yarn: C(48, 52, 30, '#f5aaa4') + P('M24 36q26 6 34 44M34 27q30 10 36 40M20 52q20 6 26 29M46 22q22 10 30 26M70 74q12 12 22 4')
    }],
    ['계절', {
      blossom: flower('#fbd0d6', '#f6e3a1'), daisy: flower('#fff', '#fbdc7e', 8), tulip: P('M50 54v36M50 78q-18 0-20-18 18 2 20 18zM50 78q18 0 20-18-18 2-20 18z', '#a9d8b2') + P('M32 22l9 9 9-13 9 13 9-9c4 24-6 36-18 36S28 46 32 22z', '#f7b9b5'),
      clover: P('M50 54q2 22 12 36') + [0, 90, 180, 270].map(a => `<g transform="rotate(${a} 50 50) translate(29 7) scale(.42)">${P('M50 98C22 66 14 48 16 34c2-13 22-18 34 0 12-18 32-13 34 0 2 14-6 32-34 64z', '#b5dcae', 'stroke-width="5"')}</g>`).join(''),
      sun: spin(8, () => P('M50 12v10')) + C(50, 50, 22, '#fde08d') + face(50, 48), cloud: cloud('#fff') + face(50, 54), rain: `<g transform="translate(0 -12)">${cloud('#dbe8f6')}</g>` + P('M34 72l-4 10M50 72l-4 10M66 72l-4 10', 'none', 'stroke="#8fb9dc" stroke-width="4"'),
      rainbow: ['#f5a9a4', '#fbd59b', '#fbeea5', '#b5dcae', '#a9d4ee'].map((c, i) => P(`M${14 + i * 6} 72a${36 - i * 6} ${36 - i * 6} 0 0 1 ${72 - i * 12} 0`, 'none', `stroke="${c}" stroke-width="6.5" stroke-linecap="butt"`)).join('') + `<g transform="translate(-4 48) scale(.42)">${cloud('#fff')}</g><g transform="translate(60 48) scale(.42)">${cloud('#fff')}</g>`,
      umbrella: P('M50 20v56c0 14 18 14 18 0') + P('M14 54c2-46 70-46 72 0-8-8-16-8-24 0-8-8-16-8-24 0-8-8-16-8-24 0z', '#a9d4ee') + P('M38 54c0-18 6-30 12-34 6 4 12 16 12 34'),
      leaf: P('M24 80C14 36 44 16 82 18c4 40-18 68-58 62zM24 80q20-34 42-46M18 88l6-8M42 58l0-16M42 58l18 2', '#f3bf8b'),
      moon: P('M62 14C30 12 14 38 24 62c10 24 42 28 58 8C54 74 40 40 62 14z', '#fde59a') + P('M74 26l2 6 6 2-6 2-2 6-2-6-6-2 6-2z', '#fff'), whale
    }],
    ['하루', {
      heart: heart('#f5a9a4'), star: star('#fde08d'), check: C(50, 50, 32, '#cfe9cf') + P('M34 51l12 12 21-25', 'none', 'stroke-width="5"'), alarm: C(26, 26, 10, '#fbd59b') + C(74, 26, 10, '#fbd59b') + C(50, 54, 31, '#fff') + P('M50 36v18l12 8M28 80l-6 8M72 80l6 8'),
      coffee: P('M28 34h44l-5 52H33z', '#fff') + P('M31 50h38l-2 20H33z', '#dcb798') + R(24, 25, 52, 10, 4, '#b98f73') + heart('#fff', 'translate(39 48) scale(.22)'),
      cake: P('M18 52l58-20c10 4 10 12 8 20z', '#fff') + P('M18 52h66v30H18z', '#fde9c4') + P('M18 66h66', 'none', 'stroke="#f5a9a4" stroke-width="5"') + P('M18 52h66v30H18z') + P('M50 36c-10-10-2-20 6-16 8 0 10 10 0 15z', '#ef7f7a') + P('M56 20q2-6 8-6'),
      book: P('M50 30C38 20 24 20 14 24v52c12-4 26-2 36 6 10-8 24-10 36-6V24c-10-4-24-4-36 6zM50 30v52', '#fff') + P('M22 36q10-2 20 3M22 47q10-2 20 3M22 58q10-2 20 3M58 39q10-5 20-3M58 50q10-5 20-3M58 61q10-5 20-3', 'none', 'stroke="#d9b9b3"'),
      pencil: P('M22 78l5-20 40-40 15 15-40 40z', '#fde08d') + P('M22 78l5-20 15 15z', '#fff') + P('M60 25l15 15 7-7c4-6-9-19-15-15z', '#f5a9a4'),
      plane: P('M12 50L88 16 66 84 46 62z', '#fff') + P('M88 16L46 62l-2 20 10-12', '#dbe8f6'), camera: P('M34 32l6-10h20l6 10', '#dcc7e8') + R(12, 32, 76, 48, 9, '#eee3f5') + C(50, 56, 16, '#fff') + C(50, 56, 8, '#a9d4ee') + C(76, 42, 3, '#f5a9a4'),
      music: P('M36 70V26l38-8v44') + P('M36 38l38-8') + E(27, 71, 10, 8, '#b9d9f0') + E(65, 63, 10, 8, '#b9d9f0'), cart: P('M10 24h12l10 40h42l10-30H26', '#fbd9d5') + C(38, 78, 6, '#fff') + C(68, 78, 6, '#fff'),
      dumbbell: P('M34 50h32', 'none', 'stroke-width="6"') + R(20, 30, 14, 40, 5, '#c5d8f1') + R(66, 30, 14, 40, 5, '#c5d8f1') + R(11, 39, 9, 22, 4, '#a9c4e8') + R(80, 39, 9, 22, 4, '#a9c4e8'), pill: `<g transform="rotate(-40 50 50)">${R(16, 34, 68, 32, 16, '#fff')}${P('M50 34h18a16 16 0 0 1 0 32H50z', '#f5a9a4')}</g>`,
      ribbon: P('M50 46C30 20 10 24 14 42c2 14 22 14 36 4 14 10 34 10 36-4 4-18-16-22-36 4z', '#f5a9a4') + P('M46 50L30 82l12-4 6 10 4-36M54 50l16 32-12-4-6 10', '#f5a9a4') + R(43, 39, 14, 14, 5, '#ef7f7a'), home: P('M20 46v38h60V46', '#fff7dd') + P('M10 50l40-34 40 34z', '#f5a9a4') + R(42, 58, 16, 26, 3, '#c69a78')
    }],
    ['친구들', {
      penguin, cat: animal(ears.cat, '#fdeccb', '#f6b7b2', P('M14 52l12 1M15 61l11-3M86 52l-12 1M85 61l-11-3')), bear: animal(ears.bear, '#e6c3a0', '#fff1dd'), rabbit: animal(ears.rabbit, '#fff', '#f9cfd0'),
      chick: P('M50 18q-4-8 3-9M50 18q6-6 9-2') + C(50, 54, 34, '#fde795') + C(39, 48, 2.2, K, 'stroke="none"') + C(61, 48, 2.2, K, 'stroke="none"') + P('M44 54h12l-6 7z', '#f3a765') + P('M18 54q-8 8 4 14M82 54q8 8-4 14') + P('M42 88v6M58 88v6'),
      ghost: P('M22 86V46c0-40 56-40 56 0v40l-9-8-9 8-10-8-10 8-9-8z', '#fff') + face(50, 46, 1.2), sprout: P('M50 88V50') + leaf('#b5dcae', 'translate(50 52) scale(1.1)') + leaf('#b5dcae', 'translate(50 58) scale(-1 1)') + P('M24 88q26-14 52 0z', '#d5ad8b')
    }],
    ['메모', {
      speech: P('M14 26q0-12 12-12h48q12 0 12 12v28q0 12-12 12H46L30 84V66h-4q-12 0-12-12z', '#fff'), think: P('M30 66c-22 2-24-22-10-26-4-20 20-26 30-16 12-12 34-2 30 14 16 6 8 28-10 26-8 10-30 12-40 2z', '#fff') + C(28, 78, 5, '#fff') + C(18, 89, 3, '#fff'),
      burst: P('M50 10l8 15 15-9 1 17 17 1-9 15 9 15-17 2-2 17-14-9-8 15-8-15-15 9-1-17-17-2 9-15-9-15 17-1 2-17 14 9z', '#fff6cf'), note: P('M16 16h68v52L68 84H16z', '#fff3b0') + P('M84 68H68v16', '#fbe08a'), noteblue: P('M16 16h68v52L68 84H16z', '#dcecf8') + P('M84 68H68v16', '#b9d9f0'),
      label: P('M10 34h80l-10 16 10 16H10l10-16z', '#f9cfd0'), frame: E(50, 50, 42, 30, '#fff') + E(50, 50, 37, 25, 'none', 'stroke-dasharray="1 5"'), circle: P('M52 14C16 10 4 50 24 72c22 24 64 8 62-24C84 20 58 10 34 20', 'none', 'stroke="#ef7f7a" stroke-width="3.4"'), underline: P('M8 50q42-10 84-4Q50 48 24 58', 'none', 'stroke="#ef7f7a" stroke-width="3.4"'), arrow: P('M12 62q34-34 72-14M70 34l15 14-18 11', 'none', 'stroke-width="3.4"')
    }]
  ];
  const map = {}; S.forEach(([, g]) => Object.entries(g).forEach(([k, v]) => { map[k] = svg(v, W[k] && `0 0 ${W[k].join(' ')}`); }));
  const size = id => { const [w, hh] = W[id] || [100, 100], k = W[id] ? 1.35 : 1.3; return { w: w * k, h: hh * k }; };

  const stripes = (a, b, w, ang = 90) => `repeating-linear-gradient(${ang}deg,${a} 0 ${w}px,${b} ${w}px ${w * 2}px)`;
  const gingham = c => `repeating-linear-gradient(90deg,${c} 0 9px,transparent 9px 18px),repeating-linear-gradient(0deg,${c} 0 9px,#fff 9px 18px)`;
  const dots = (d, b) => `radial-gradient(circle,${d} 3px,transparent 3.6px) 0 0/16px 16px,${b}`;
  const TAPES = {
    gGreen: gingham('#a9d39a99'), gPink: gingham('#f7b1b199'), gBlue: gingham('#9cc7ea99'), sYellow: stripes('#fdeaa7', '#fff8dc', 10, 45), sPink: stripes('#f9c4c4', '#fde6e4', 10, 45), sMint: stripes('#b1dbcf', '#dff2ec', 10, 45),
    dBlue: dots('#fff', '#a9cdec'), dPink: dots('#fff', '#f5b5b2'), dKraft: dots('#fff', '#d9bd9c'), pLav: 'linear-gradient(#d9cdf0,#d9cdf0)', pMint: 'linear-gradient(#bfe3d6,#bfe3d6)', pGray: 'linear-gradient(#dfe0e4,#dfe0e4)'
  };

  const T = (name, o) => ({ name, paper: '#ffffff', sub: '#a78f86', ink: '#4a4140', line: '#ecdcd3', head: '#b98d62', bg: '#f2f2f7', chrome: '#f2f2f7', sheet: '#ffffff', fg: '#1c1c1e', fg2: '#8a8a8e', deco: true, ...o });
  const THEMES = {
    winter: T('겨울', { panel: '#fdece6', a: '#f9c4c4', b: '#fff8d2', bottom: '#b1dbcf', accent: '#e8837f', mascot: 'snowman', bits: 'snow', caption: 'Warm winter' }),
    spring: T('봄', { panel: '#f0f7e6', a: '#bfe0b0', b: '#fffbe0', bottom: '#f8dfa6', accent: '#5fa56b', line: '#e2ecd6', head: '#86a873', sub: '#8d9a83', mascot: 'sprout', bits: 'petal', caption: 'Hello, spring' }),
    blossom: T('벚꽃', { panel: '#fdeef1', a: '#f8c3d0', b: '#ffffff', bottom: '#cfe5c1', accent: '#e67f9c', line: '#f2dde2', head: '#c98598', mascot: 'rabbit', bits: 'petal', caption: 'Spring walk' }),
    ocean: T('여름', { panel: '#e6f3fb', a: '#a9d4ee', b: '#ffffff', bottom: '#f7e6bd', accent: '#4a9fd4', line: '#d9e8f1', head: '#6f9dbb', sub: '#829baa', mascot: 'whale', bits: 'bubble', caption: 'Blue summer' }),
    autumn: T('가을', { panel: '#fbefdf', a: '#efbf8f', b: '#fdf3dc', bottom: '#c9b28f', accent: '#d2803f', line: '#eee0cc', head: '#b98d62', mascot: 'bear', bits: 'leaf', caption: 'Cozy autumn' }),
    lavender: T('라벤더 밤', { panel: '#f0ebfa', a: '#d0c1ee', b: '#fdf7e3', bottom: '#b9c4ea', accent: '#8b74cf', line: '#e4deef', head: '#9783bd', sub: '#988fa8', mascot: 'moon', bits: 'star', caption: 'Sweet dreams' }),
    mono: T('미니멀', { panel: '#f7f7f8', a: '#ececef', b: '#ffffff', bottom: '#ececef', accent: '#007aff', line: '#e5e5ea', head: '#8e8e93', sub: '#8e8e93', ink: '#1c1c1e', deco: false, caption: '' }),
    dark: T('깊은 밤', { panel: '#26283a', a: '#4b4f74', b: '#34374f', bottom: '#3c5560', accent: '#9aa5f5', paper: '#1f2130', ink: '#e8e8f0', sub: '#9a9cb3', line: '#383b52', head: '#a6a9c6', bg: '#15161f', chrome: '#15161f', sheet: '#262837', fg: '#f2f2f7', fg2: '#9a9cb0', dark: true, mascot: 'moon', bits: 'star', caption: 'Good night' }),
    custom: T('나만의 색', { mascot: 'cat', bits: 'snow', caption: 'My diary' })
  };

  /* 계절 자동: 보고 있는 달에 맞춰 테마·마스코트·문구가 바뀐다 */
  const SEASON = m => m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'ocean' : 'autumn';
  const MONTHS = [['penguin', 'Happy new year'], ['cat', 'Almost spring'], ['chick', 'Hello, spring', { panel: '#fffae0', a: '#fbe08f', b: '#ffffff', bottom: '#cfe5c1', accent: '#d9962b', line: '#f1ead2', head: '#c09a4e', sub: '#a0957a' }], ['rabbit', 'Spring walk', { panel: '#f4eefb', a: '#dccbf0', b: '#fdeaf0', bottom: '#cfe5c1', accent: '#a274c4', line: '#ebe2f2', head: '#a585bb', sub: '#978ca3' }], ['sprout', 'Green days'], ['turtle', 'Early summer'], ['whale', 'Blue summer'], ['jelly', 'Summer night'], ['squirrel', 'Hello, autumn'], ['ghost', 'Trick or treat'], ['bear', 'Cozy autumn'], ['snowman', 'Warm winter']];
  const FOOT = { snow: ['tree', 'snowflake', 'mitten', 'cocoa'], petal: ['tulip', 'daisy', 'blossom', 'clover'], bubble: ['shell', 'goldfish', 'parasol', 'boat'], leaf: ['acorn', 'leaf', 'squirrel', 'coffee'], star: ['twinkles', 'moonnap'] };
  function themeOf(set, month) {
    if (set.theme === 'custom') return { ...THEMES.custom, ...set.custom };
    if (THEMES[set.theme]) return THEMES[set.theme];
    const [mascot, caption, tint] = MONTHS[month - 1]; return { ...THEMES[SEASON(month)], ...tint, mascot, caption };
  }
  function foot(t, w) {
    if (!t.deco || !FOOT[t.bits]) return ''; const n = 9;
    return `<svg viewBox="0 0 ${w} 70" width="${w}" height="70" fill="none" stroke="${K}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${Array.from({ length: n }, (_, i) => ill(FOOT[t.bits][i % FOOT[t.bits].length], (i + .5) * w / n - 18, 27, 36)).join('')}</svg>`;
  }

  const ill = (id, x, y, s, extra = '') => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 ${(W[id] || [100, 100]).join(' ')}" ${extra}>${map[id].replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
  const BIT = {
    none: '', heart: P('M0 6C-9 0-7-7-3-7q2 0 3 3 1-3 3-3c4 0 6 7-3 13z', '#f8b9c4', 'stroke="#d98fa3" stroke-width="1.6"'),
    snow: C(0, 0, 5.5, '#fff', 'stroke-width="2"'), bubble: C(0, 0, 6, '#ffffff88', 'stroke="#7fb4d6" stroke-width="2"'),
    petal: P('M0-8c8 4 7 12 0 15-7-3-8-11 0-15z', '#f8c3d0', 'stroke="#d98fa3" stroke-width="1.6"'), star: P('M0-8l2.2 5.8L8 0 2.2 2.2 0 8-2.2 2.2-8 0l5.8-2.2z', '#fdeaa7', 'stroke="#a99bcf" stroke-width="1.4"'), leaf: P('M-7 5C-7-5 0-8 8-7 8 2 2 8-7 5zM-7 5L2-2', '#efbf8f', 'stroke="#b98d62" stroke-width="1.6"')
  };
  const SPOTS = [[62, 46], [205, 24], [330, 38], [432, 20], [396, 92], [118, 110], [42, 178], [352, 158], [420, 210], [176, 196], [92, 262], [446, 306], [40, 396], [112, 420], [388, 416], [448, 380]];
  /** 달력 위 캐릭터. v는 'p:펫', 's:스티커', 'f:내 이미지 파일', 비웠으면 'none' */
  function hero(v) {
    const id = v.slice(2);
    if (v[0] === 'f' && /^[\w.-]+$/.test(id)) return '<image href="sticker://f/' + id + '" x="156" y="22" width="168" height="164" preserveAspectRatio="xMidYMid meet"/>';
    if (v[0] === 'p' && (PETS[id] || FIGURES[id])) return pet(id).replace('<svg', '<svg x="156" y="20" width="168" height="166"');
    return v[0] === 's' && map[id] ? ill(id, 168, 24, 160) : '';
  }
  const heroOf = t => (PETS[t.mascot] || FIGURES[t.mascot] ? 'p:' : 's:') + t.mascot;
  function panel(t, month, pic) {
    const strong = t.dark ? '#c3b7e8' : K;
    const bits = SPOTS.map(([x, y], i) => `<g transform="translate(${x} ${y}) rotate(${i * 47 % 90})"><g class="bit" style="--i:${i}">${BIT[t.float || t.bits]}</g></g>`).join('');
    const cap = t.bits === 'snow' ? P('M126 258c20-34 70-28 116-24 46 2 96 6 104 30 3 14-12 18-22 24-12 14-28 6-36-4-12-10-30 2-44-6-28-12-60-4-92-6-20 0-34-4-26-18z', '#fff') : ill({ petal: 'blossom', bubble: 'cloud', leaf: 'leaf', star: 'star' }[t.bits], 104, 226, 74);
    return `<svg viewBox="0 0 480 450" fill="none" stroke="${strong}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${bits}
      <g class="mascot">${pic === 'none' ? '' : (pic && hero(pic)) || hero(heroOf(t))}</g>
      ${E(240, 334, 178, 88, t.dark ? '#ffffff0a' : '#ffffff55', 'stroke-width="3"')}${cap}${ill('ribbon', 214, 398, 50)}
      <g stroke="none"><circle cx="318" cy="166" r="27" fill="${t.accent}"/><text x="318" y="176" text-anchor="middle" font-size="28" font-weight="700" font-family="Pretendard" fill="${t.dark ? '#1f2130' : '#fff'}">${month}</text></g></svg>`;
  }
  function awning(w, a, b) {
    const n = Math.round(w / 29) | 1, s = w / n; let d = '';
    for (let i = 0; i < n; i += 2) d += `M${i * s} 0h${s}v38a${s / 2} 9 0 0 1 ${-s} 0z`;
    return `<svg viewBox="0 0 ${w} 48" width="${w}" height="48"><path d="M0 0h${w}v42H0z" fill="${b}"/><path d="${d}" fill="${a}"/></svg>`;
  }
  function torn(w, c) {
    let d = `M0 14`, seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let x = 0; x < w;) { x = Math.min(w, x + 6 + rnd() * 16); d += `L${x.toFixed(1)} ${(8 + rnd() * 9).toFixed(1)}`; }
    return `<svg viewBox="0 0 ${w} 70" width="${w}" height="70"><path d="${d}V70H0z" fill="${c}"/></svg>`;
  }

  /* 마스코트: 색을 톤으로만 나누고, 눈·귀·머리·몸·팔·꼬리를 따로 움직일 수 있게 묶는다 */
  const INKP = '#6d4f49', NS = 'stroke="none"';
  const tone = (id, a, b) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>';
  const look = (y, d, mouth) => '<g class="eyes" ' + NS + '>' + [60 - d, 60 + d].map(x => E(x, y, 3.3, 4.1, '#4a3632') + C(x + 1.1, y - 1.5, 1.25, '#fff')).join('') + '</g>' + mouth +
    E(60 - d - 7.5, y + 7.5, 5, 3, '#f5a8a4', NS + ' opacity=".6"') + E(60 + d + 7.5, y + 7.5, 5, 3, '#f5a8a4', NS + ' opacity=".6"');
  const HEAD = 'M60 25C83 25 96 37 96 54S83 80 60 80 24 71 24 54 37 25 60 25z', BODY = 'M44 74C34 82 30 97 33 108c1 5 5 6 10 6h34c5 0 9-1 10-6 3-11-1-26-11-34z';
  const omega = y => P('M55.5 ' + y + 'q2.2 3.2 4.5 0 2.3 3.2 4.5 0', 'none', 'stroke-width="1.8"');
  const leg = (x, side, a, b) => '<g class="leg ' + side + '">' + P('M' + (x - 7) + ' 92v14c-3 1-4 3-4 5 0 3 3 4 8 4h6c5 0 6-3 6-5V92z', b) + '</g>';
  const critter = ({ id, a, b, ears, belly = '#fffaf3', tail = '', wear, mouth, mark = '' }) => '<defs>' + tone('g-' + id, a, b) + '</defs><g class="legs" opacity="0">' + leg(49, 'l', a, a) + leg(71, 'r', a, a) + '</g>' +
    '<g class="upper"><g class="tail">' + tail + '</g><g class="body">' + P(BODY, 'url(#g-' + id + ')') + P('M60 86c-10 0-14 9-14 17 0 6 5 9 14 9s14-3 14-9c0-8-4-17-14-17z', belly, NS) +
    '<g class="arm2">' + P('M39 86c-5 4-7 10-5 13 3 3 8-1 10-6', a) + '</g><g class="arm">' + P('M81 86c5 4 7 10 5 13-3 3-8-1-10-6', a) + '</g></g><g class="head">' + ears + P(HEAD, 'url(#g-' + id + ')') + '<g class="face">' + mark + look(56, 15, mouth) + '</g></g><g class="wear">' + wear + '</g></g>' +
    '<g class="sit">' + E(47, 112, 9.5, 5, a) + E(73, 112, 9.5, 5, a) + '</g>';
  const bow = (x, y, f, d) => P('M' + x + ' ' + y + 'c-9-8-15-4-14 1s7 7 14 1c7 6 13 4 14-1s-5-9-14-1z', f, 'stroke-width="1.8"') + C(x, y + .5, 3, d, 'stroke-width="1.8"');
  const FIGURES = { snowman: ['눈사람', '<defs>' + tone('g-snow', '#ffffff', '#e6edf5') + tone('g-hat', '#f8b6b1', '#ef9791') + '</defs><g class="body">' + P('M60 62c20 0 32 12 32 28 0 17-13 25-32 25s-32-8-32-25c0-16 12-28 32-28z', 'url(#g-snow)') + C(60, 91, 1.9, INKP, NS) + C(60, 101, 1.9, INKP, NS) + P('M30 84q-9-2-15-9M20 79l-6 1', 'none', 'stroke="#9b7362"') + '<g class="arm">' + P('M90 84q9-2 15-9M100 79l6 1', 'none', 'stroke="#9b7362"') + '</g></g><g class="head">' +
      P('M60 20c19 0 30 11 30 26S79 71 60 71 30 61 30 46s11-26 30-26z', 'url(#g-snow)') + look(48, 12.5, P('M56.5 57.5q3.5 3 7 0', 'none', 'stroke-width="1.8"')) + P('M58.6 51.5c3-1.4 9 0 11.4 2.4-3.4 1.4-9 2-11.2.4-1-.8-1-2.2-.2-2.8z', '#f6b06f', 'stroke-width="1.6"') +
      P('M36 31C35 10 50 5 62 5s25 6 23 26q-24-8-49 0z', 'url(#g-hat)') + P('M33 32c0-5 3-7 6-7.500q21-5 43 0c3 .5 6 2.500 6 7.500s-3 6-6 5q-21-5-43 0c-3 1-6 0-6-5z', '#fff6ec') + P('M46 25v8.500M56 23.500v9M66 23.500v9M76 25v8.500', 'none', 'stroke="#ead7c8" stroke-width="1.6"') + C(61, 5, 6, '#fff6ec') + '</g><g class="wear">' + P('M36 65q24 11 48 0c4 1 5 8 1 10q-25 11-50 0c-4-2-3-9 1-10z', 'url(#g-hat)') + P('M72 75l9-2 6 17c-2 3-7 4-10 3z', '#f8b6b1') + P('M80 86l1.500 5M84 85l1 4', 'none', 'stroke="#fff6ec" stroke-width="1.6"') + '</g>'] }; // 겨울 달력 그림. 펫 목록에는 없다
  /* 우사기: 사용자가 준 그림을 조각낸 것(src/usagi, scripts/cut-usagi.py). 개인용이라 배포하지 않는다 */
  const UB = {"body":[20.27,33.71,79.46,83.36],"ear":[51.42,2.29,27.79,35.9],"arml":[24.16,84.33,10.1,7.92],"armr":[85.74,88.29,10.96,8.78],"feet":[42.44,106.77,45.67,9.97],"face":[28.39,42.62,55.44,33.86],"eyes":[40.13,57.4,32.14,10.43]};
  Object.assign(UB, {"lie": [10.46, 60.04, 99.01, 56.96], "lie-ear": [35.74, 27.91, 24.0, 36.29], "lie-eyes": [29.79, 87.43, 32.13, 9.79]});
  const up = (n, cls = '') => '<image' + (cls && ' class="' + cls + '"') + ' href="usagi/' + n + '.png" x="' + UB[n][0] + '" y="' + UB[n][1] + '" width="' + UB[n][2] + '" height="' + UB[n][3] + '" preserveAspectRatio="none"/>';
  const nub = (x, side) => '<g class="leg ' + side + '">' + P('M' + (x - 4.4) + ' 104h8.800v7h-8.800z', '#fdeecc', NS) + P('M' + (x - 5) + ' 108c-1.200 3-1.600 5-.8 6.600 1 2 3 2.400 5.600 2.400s4.800-.4 5.800-2.400c.8-1.600.4-3.600-.8-6.600', '#fdeecc') + '</g>';
  /* 걸을 때만 쓰는 팔다리: 발은 몸 가운데 아래에서 번갈아 내딛고 팔은 배 앞에서 흔든다. 먼 발은 몸 뒤에 있다 */
  const INKU = ' opacity="0" stroke="#050509" stroke-width="2.2">';
  const foot2 = c => '<g class="st ' + c + '">' + P('M58.600 101h9v9h-9z', '#fdeecc', NS) + P('M58.400 108c-.6 2.600-2.200 4-3.200 6-1.200 2.600.4 4.600 3.400 4.600 4.400 0 8-1.600 8.800-5.200.4-1.800.4-3.600.4-5.400', '#fdeecc') + '</g>';
  const paws = '<g class="paws"' + INKU + '<g class="pw f">' + P('M50 88.500c3.500-.8 7 .2 9.600 2.600 2 2 .8 4.600-1.800 4.600-2.400 0-4.400-.8-6-2', '#fdeecc') + '</g><g class="pw n">' + P('M69 89c-4.500-1.200-9.500.6-12.200 4-1.800 2.600-.2 5.200 2.800 4.800 3.200-.4 6.400-1.600 9.400-3.200', '#fdeecc') + '</g></g>';
  const usagi = '<g class="usagi"><g class="stand"><g class="stride"' + INKU + foot2('b') + '</g><g class="upper"><g class="body">' + up('body') + up('ear', 'ear') + up('arml', 'arm2') + up('armr', 'arm') + '<g class="face">' + up('face') + up('eyes', 'eyes') + '</g>' + paws + '</g></g><g class="stride"' + INKU + foot2('a') + P('M84 117.500h7M88 120.500h5', 'none', 'class="dust" stroke-width="1.4"') + '</g><g class="legs" opacity="0" stroke="#050509" stroke-width="2.2">' + nub(54, 'l') + nub(73, 'r') + '</g><g class="sit">' + up('feet') + '</g></g><g class="lie" opacity="0"><g class="body">' + up('lie') + up('lie-ear', 'ear') + up('lie-eyes', 'eyes') + '</g></g></g>'; // 펫 창에서는 누워 쉬고, 다른 화면에서는 정면으로 선다
  // 앱 아이콘: [이름, 윗부분, 바탕, 하트]
  const ICONS = { pink: ['분홍', '#f78fa7', '#ffdfe4'], sky: ['하늘', '#7db4e8', '#dfeefb'], mint: ['민트', '#6fc4a5', '#dcf3ea'], butter: ['노랑', '#f0b84c', '#fff0cc'], lilac: ['보라', '#a48fdd', '#eae3fa'], night: ['밤', '#333a63', '#525b8f', '#ffd98a'] };
  /** img는 설정에 저장된 PNG 데이터 주소만 받는다 (백업에서 온 값이 그림 밖으로 새지 않게) */
  const appIcon = (id, img, vb = '0 0 512 512') => {
    const mine = id === 'mine' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(img || ''), [, a, b, c] = ICONS[id] || ICONS.pink, open = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '">';
    if (mine) return open + '<defs><clipPath id="ic-mine"><rect x="32" y="32" width="448" height="448" rx="104"/></clipPath></defs><image href="' + img + '" x="32" y="32" width="448" height="448" preserveAspectRatio="xMidYMid slice" clip-path="url(#ic-mine)"/></svg>';
    return open + '<defs><clipPath id="ic-cal"><rect x="40" y="64" width="432" height="408" rx="96"/></clipPath></defs><g clip-path="url(#ic-cal)"><path fill="' + b + '" d="M0 0h512v512H0z"/><path fill="' + a + '" d="M0 0h512v196H0z"/></g><g fill="#fff" stroke="' + a + '" stroke-width="14"><rect x="140" y="24" width="46" height="100" rx="23"/><rect x="326" y="24" width="46" height="100" rx="23"/></g><path d="M256 408c-62-42-80-74-72-104 8-30 50-38 72-6 22-32 64-24 72 6 8 30-10 62-72 104z" fill="' + (c || a) + '"/></svg>';
  };
  const PETS = {
    icon: ['앱 아이콘', ''],
    usagi: ['우사기', usagi],
    cat: ['고양이', critter({ id: 'cat', a: '#fff3dd', b: '#f8dfba', ears: '<g class="ear">' + P('M29 45c-3-12-3-24 0-29 1-2 4-2 6 0l16 12z', '#fbe7c8') + P('M33 32c-1-5-1-8 0-10l8 7z', '#f7b9b3', NS) + '</g>' + P('M91 45c3-12 3-24 0-29-1-2-4-2-6 0L69 28z', '#fbe7c8') + P('M87 32c1-5 1-8 0-10l-8 7z', '#f7b9b3', NS), tail: P('M82 108c18 2 24-10 18-22', 'none', 'stroke-width="9.500"') + P('M82 108c18 2 24-10 18-22', 'none', 'stroke="#f8dfba" stroke-width="5.500"'),
      mark: P('M60 26v8M52 27.500l1 6M68 27.500l-1 6', 'none', 'stroke="#e5b984" stroke-width="3.200"'), mouth: P('M58 60.500h4l-2 2z', '#ef948d', 'stroke="#ef948d" stroke-width="1.6"') + omega(63.500) + P('M22 57l-8-1M23 62l-8 2M98 57l8-1M97 62l8 2', 'none', 'stroke-width="1.5" opacity=".55"'), wear: P('M42 78q18 7 36 0', 'none', 'stroke="#ef948d" stroke-width="4"') + C(60, 83, 4, '#f7cf72', 'stroke-width="1.8"') })],
    bear: ['곰돌이', critter({ id: 'bear', a: '#e9c8a6', b: '#d9ad84', belly: '#f8e8d3', ears: '<g class="ear">' + C(35, 31, 11.500, '#e0ba94') + C(35, 32, 5.500, '#f8e0c8', NS) + '</g>' + C(85, 31, 11.500, '#e0ba94') + C(85, 32, 5.500, '#f8e0c8', NS), tail: C(89, 106, 6, '#d9ad84'), mouth: E(60, 64, 10.500, 7.500, '#fbeedd', NS) + E(60, 60.500, 3.400, 2.400, '#5b413b', NS) + P('M60 63v2.500q-3 3-5 .5M60 65.500q3 3 5 .5', 'none', 'stroke-width="1.6"'), wear: P('M41 77q19 8 38 0c4 1 4 7 1 8q-20 8-40 0c-3-1-3-7 1-8z', '#a9cdbd') + P('M70 85l8-2 4 13-8 2z', '#b9d9cb') })],
    rabbit: ['토끼', critter({ id: 'rab', a: '#ffffff', b: '#f3e9e6', ears: '<g class="ear">' + P('M42 34C31 20 30-1 39-2s14 18 12 33z', '#fff') + P('M42 25c-5-8-6-19-2.500-20s6 10 6 19z', '#f9cfcd', NS) + '</g>' + P('M78 34c11-14 12-35 3-36S67 16 69 31z', '#fff') + P('M78 25c5-8 6-19 2.500-20s-6 10-6 19z', '#f9cfcd', NS), tail: C(89, 105, 7, '#fff'), mouth: P('M58 60.500h4l-2 2z', '#f09a98', 'stroke="#f09a98" stroke-width="1.6"') + omega(63.500), wear: bow(60, 81, '#f3a9b6', '#e88a9c') })]
  };
  const pet = (k, s = {}) => k === 'icon' ? appIcon(s.icon, s.iconImg, '-50 10 612 480') : svg((PETS[k] || FIGURES[k] || PETS.rabbit)[1], '-4 -6 128 126').replace(`stroke="${K}" stroke-width="2.4"`, `stroke="${INKP}" stroke-width="1.9"`);
  return { CATS: S.map(([n, g]) => [n, Object.keys(g)]), sticker: id => map[id] || '', size, themeOf, foot, TAPES, THEMES, PETS, pet, ICONS, appIcon, heroOf, panel, awning, torn };
})();
