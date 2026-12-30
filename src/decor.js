/* PPT처럼 스티커·글상자·테이프를 올리고 다듬는 편집기.
   위치(x,y)는 페이지에 대한 비율, 크기(w,h)는 페이지 단위(높이 1000)라 창이나 비율이 바뀌어도 자리를 지킨다. */
const Decor = (() => {
  const H = 1000; let sel = null, tab = 'sticker', undo = [], redo = [], clip = null, clipFresh = false, editing = false;
  const list = k => S.decor[k] || (S.decor[k] = []);
  const all = () => [...list(monthKey()).map(o => [o, monthKey()]), ...list('all').map(o => [o, 'all'])];
  const find = id => all().find(([o]) => o.id === id);
  const cur = () => sel && find(sel)?.[0];
  const snap = () => JSON.stringify([list(monthKey()), list('all')]);
  let base = null; // 마지막으로 확정된 상태
  function commit() { const now = snap(); if (now !== base) { undo.push(base); if (undo.length > 80) undo.shift(); redo = []; base = now; save('decor'); } syncTop(); }
  function restore(from, to) { if (!from.length) return; to.push(base); base = from.pop(); const [a, b] = JSON.parse(base); S.decor[monthKey()] = a; S.decor.all = b; if (!cur()) sel = null; save('decor'); render(); drawer(); }
  function reset() { sel = null; undo = []; redo = []; base = null; editing = false; if (document.body.classList.contains('deco')) setTimeout(drawer); }

  /* ── 그리기 ── */
  function paint(el, o) {
    el.className = `obj ${o.type}${o.motion ? ' m-' + o.motion : ''}`;
    Object.assign(el.style, { left: `${o.x * View.W}px`, top: `${o.y * H}px`, width: `${o.w}px`, height: o.type === 'text' ? 'auto' : `${o.h}px`, opacity: o.opacity ?? 1, transform: `translate(-50%,-50%) rotate(${o.rot || 0}deg)${o.flip ? ' scaleX(-1)' : ''}` });
    const inn = el.firstChild;
    if (o.type === 'tape') inn.style.background = Art.TAPES[o.src];
    if (o.type === 'text') {
      Object.assign(inn.style, { fontFamily: `"${o.font.replace(/["\\]/g, '')}",Pretendard`, fontSize: `${o.size}px`, fontWeight: o.bold ? 700 : 400, fontStyle: o.italic ? 'italic' : 'normal', textDecoration: [o.under && 'underline', o.strike && 'line-through'].filter(Boolean).join(' ') || 'none',
        color: o.color || 'var(--ink)', textAlign: o.align, letterSpacing: `${o.space || 0}em`, textShadow: o.shadow ? '.05em .06em .09em #00000059' : 'none' });
      const m = inn.querySelector('mark'); if (m) Object.assign(m.style, { background: o.hl || 'transparent', color: 'inherit', borderRadius: '.2em', padding: '.04em .14em', boxDecorationBreak: 'clone', webkitBoxDecorationBreak: 'clone' });
      o.h = el.offsetHeight || o.h;
    }
  }
  function make(o) {
    const inn = h('div', { className: 'in' });
    if (o.type === 'sticker') inn.innerHTML = Art.sticker(o.src);
    if (o.type === 'image') inn.append(h('img', { src: `sticker://f/${o.src}`, alt: '', draggable: false }));
    if (o.type === 'text' && o.text) inn.append(h('mark', {}, o.text));
    return h('div', { 'data-id': o.id }, inn);
  }
  function render() {
    if (base === null) base = snap();
    const u = $('.dl.under'), v = $('.dl.over'); if (!u) return; u.replaceChildren(); v.replaceChildren();
    for (const [o] of all()) { const el = make(o); (o.behind ? u : v).append(el); paint(el, o); }
    box();
  }
  const elOf = id => $(`.obj[data-id="${id}"]`);
  function refresh() { const o = cur(); if (o) { paint(elOf(o.id), o); box(); } }
  function box(guides = []) {
    const fx = $('#fx'); if (!fx) return; const o = cur(); fx.replaceChildren(...guides.map(g => h('div', { className: `guide ${g.v != null ? 'v' : 'hz'}`, css: g.v != null ? { left: `${g.v}px` } : { top: `${g.hz}px` } })));
    if (!o || !document.body.classList.contains('deco')) return;
    const hs = [['nw', 0, 0], ['ne', 1, 0], ['sw', 0, 1], ['se', 1, 1]]; if (o.type !== 'sticker' && o.type !== 'image') hs.push(['w', 0, .5], ['e', 1, .5]);
    fx.append(h('div', { className: 'box', css: { left: `${o.x * View.W - o.w / 2}px`, top: `${o.y * H - o.h / 2}px`, width: `${o.w}px`, height: `${o.h}px`, transform: `rotate(${o.rot || 0}deg)` } }, !editing && [
      hs.map(([n, x, y]) => h('div', { className: `h ${n}`, css: { left: `${x * 100}%`, top: `${y * 100}%`, ...(n.length > 1 ? { cursor: (n === 'nw' || n === 'se') ? 'nwse-resize' : 'nesw-resize' } : {}) }, onpointerdown: e => resize(e, o, n) })),
      h('div', { className: 'h rot', title: '돌리기', css: { left: '50%', top: 'calc(-26px*var(--k))' }, onpointerdown: e => rotate(e, o) })]));
  }
  function select(id) { if (sel === id) return; stopEdit(); sel = id; box(); drawer(); }

  /* ── 마우스 조작 ── */
  const pt = e => { const r = $('#page').getBoundingClientRect(); return { x: (e.clientX - r.left) / View.scale, y: (e.clientY - r.top) / View.scale }; };
  function track(e, move, end) {
    e.preventDefault(); e.stopPropagation(); const id = e.pointerId;
    const mv = ev => { if (ev.pointerId === id) move(ev); }, up = ev => { if (ev.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); end && end(); box(); commit(); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  /** 자석 맞춤 기준선: 페이지 가운데·끝, 달력 칸, 다른 개체 */
  function targets(skip) {
    const W = View.W, x = [[0, 'e'], [W / 2, 'c', .01], [W, 'e']], y = [[0, 'e'], [H / 2, 'c', .01], [H, 'e']], px = W * PANEL, cw = (W - px) / 7, rows = cells().length / 7, ch = (H - TOP - BOTTOM) / rows;
    x.push([px / 2, 'c']); for (let i = 0; i <= 7; i++) { x.push([px + i * cw, 'e']); if (i < 7) x.push([px + (i + .5) * cw, 'c']); }
    for (let i = 0; i <= rows; i++) { y.push([TOP + i * ch, 'e']); if (i < rows) y.push([TOP + (i + .5) * ch, 'c']); }
    for (const [o] of all()) if (o.id !== skip) { const cx = o.x * W, cy = o.y * H; x.push([cx, 'c'], [cx - o.w / 2, 'e'], [cx + o.w / 2, 'e']); y.push([cy, 'c'], [cy - o.h / 2, 'e'], [cy + o.h / 2, 'e']); }
    return { x, y };
  }
  function pull(c, half, ts) {
    let best = null; const lim = 7 / View.scale;
    for (const [v, k, pri = 1] of ts) for (const p of k === 'c' ? [0] : [-half, half]) { const d = v - (c + p); if (Math.abs(d) < lim && (!best || Math.abs(d) * pri < best.s)) best = { d, v, s: Math.abs(d) * pri }; }
    return best;
  }
  const aabb = o => { const a = (o.rot || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return [(o.w * c + o.h * s) / 2, (o.w * s + o.h * c) / 2]; };
  function drag(e, o) {
    const p0 = pt(e), x0 = o.x * View.W, y0 = o.y * H, ts = targets(o.id), [hw, hh] = aabb(o); let on = false;
    track(e, ev => {
      const p = pt(ev); let x = x0 + p.x - p0.x, y = y0 + p.y - p0.y; if (!on && Math.hypot(p.x - p0.x, p.y - p0.y) < 3 / View.scale) return; on = true;
      if (ev.shiftKey) Math.abs(x - x0) > Math.abs(y - y0) ? y = y0 : x = x0;
      const g = []; if (S.settings.snap && !ev.altKey) { const a = pull(x, hw, ts.x), b = pull(y, hh, ts.y); if (a) { x += a.d; g.push({ v: a.v }); } if (b) { y += b.d; g.push({ hz: b.v }); } }
      o.x = Math.max(-.02, Math.min(1.02, x / View.W)); o.y = Math.max(-.02, Math.min(1.02, y / H)); paint(elOf(o.id), o); box(g);
    });
  }
  function resize(e, o, n) {
    const a = (o.rot || 0) * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a), sx = n.includes('e') ? 1 : -1, sy = n.includes('s') ? 1 : -1, side = n.length === 1, s0 = { ...o };
    // 반대쪽 모서리를 고정한 채 늘린다
    const local = (x, y) => ({ x: x * cos - y * sin, y: x * sin + y * cos }), off = local(-sx * o.w / 2, side ? 0 : -sy * o.h / 2), fix = { x: o.x * View.W + off.x, y: o.y * H + off.y };
    track(e, ev => {
      const p = pt(ev), dx = p.x - fix.x, dy = p.y - fix.y, lx = (dx * cos + dy * sin) * sx, ly = (-dx * sin + dy * cos) * sy;
      if (side) o.w = Math.max(40, Math.min(3000, lx));
      else { const k = Math.max(16 / Math.min(s0.w, s0.h), Math.min(3000 / s0.w, (lx * s0.w + ly * s0.h) / (s0.w ** 2 + s0.h ** 2))); o.w = s0.w * k; o.h = s0.h * k; if (o.type === 'text') o.size = Math.max(8, Math.min(400, Math.round(s0.size * k * 10) / 10)); }
      if (o.type === 'text') paint(elOf(o.id), o);
      const c = local(sx * o.w / 2, side ? (o.type === 'text' ? (o.h - s0.h) / 2 : 0) : sy * o.h / 2); o.x = (fix.x + c.x) / View.W; o.y = (fix.y + c.y) / H; paint(elOf(o.id), o); box();
    }, () => { if (o.type === 'text') inspector(); });
  }
  function rotate(e, o) {
    track(e, ev => { const p = pt(ev); let d = Math.atan2(p.y - o.y * H, p.x - o.x * View.W) * 180 / Math.PI + 90; const near = Math.round(d / 15) * 15; if (ev.shiftKey || (S.settings.snap && Math.abs(d - near) < 3)) d = near; o.rot = ((Math.round(d) + 180) % 360 + 360) % 360 - 180; paint(elOf(o.id), o); box(); }, inspector);
  }
  function stopEdit() {
    if (!editing) return; editing = false; const o = cur(), inn = o && elOf(o.id)?.firstChild; if (!inn) return;
    o.text = inn.innerText.replace(/\n$/, '');
    if (!o.text.trim()) { drop(o.id); sel = null; } render(); commit();
  }
  function edit(o) {
    const el = elOf(o.id), inn = el.firstChild; editing = true; inn.textContent = o.text; inn.contentEditable = 'plaintext-only'; inn.focus();
    getSelection().selectAllChildren(inn); if (!o.fresh) getSelection().collapseToEnd(); delete o.fresh; box();
    inn.oninput = () => { o.h = el.offsetHeight; box(); }; inn.onblur = () => { if (document.hasFocus() && !document.activeElement.closest('#drawer')) stopEdit(); };
  }
  function pointer(e) {
    if (!document.body.classList.contains('deco') || e.button || e.target.closest('.h')) return;
    const el = e.target.closest('.obj'); if (editing && el && el.dataset.id === sel) return;
    // 겹친 자리에서 이미 고른 개체가 아래에 있으면 그것을 계속 움직인다
    const keep = sel && document.elementsFromPoint(e.clientX, e.clientY).some(n => n.closest && n.closest('.obj')?.dataset.id === sel);
    if (!el) { select(null); return; }
    const id = keep ? sel : el.dataset.id; if (document.activeElement !== document.body) document.activeElement.blur(); select(id); const o = cur(); if (o) drag(e, o);
  }

  /* ── 넣기·빼기 ── */
  function add(o, at) {
    stopEdit(); const n = all().length % 5 * 14;
    const obj = { id: uid(), x: at ? at.x / View.W : .62 + n / View.W, y: at ? at.y / H : .48 + n / H, rot: 0, opacity: 1, ...o }; list(monthKey()).push(obj); sel = null; render(); select(obj.id); commit(); return obj;
  }
  const addSticker = (id, at) => add({ type: 'sticker', src: id, ...Art.size(id) }, at);
  const addTape = (id, at) => add({ type: 'tape', src: id, w: 260, h: 38, rot: -2, opacity: .92 }, at);
  const addImage = (m, at) => { const k = Math.min(1, 300 / Math.max(m.w, m.h)); return add({ type: 'image', src: m.file, w: m.w * k, h: m.h * k }, at); };
  function addText(preset, at) { const o = add({ type: 'text', text: '', w: 300, h: 60, font: 'Gaegu', size: 34, align: 'center', color: '', hl: '', space: 0, ...preset }, at); edit(o); }
  function drop(id) { const f = find(id); if (f) S.decor[f[1]] = list(f[1]).filter(o => o.id !== id); }
  function del() { if (!cur()) return; drop(sel); sel = null; editing = false; render(); drawer(); commit(); }
  function dup(src = cur()) { if (src) add({ ...structuredClone(src), id: uid(), x: Math.min(1, src.x + 20 / View.W), y: Math.min(1, src.y + .02) }); }
  function order(front) { const [o, k] = find(sel), l = list(k).filter(x => x !== o); S.decor[k] = front ? [...l, o] : [o, ...l]; render(); commit(); }
  const set = (p, quiet) => { Object.assign(cur(), p); refresh(); if (!quiet) commit(); };
  function fit(mode) {
    const o = cur(); let X = 0, Y = 0, w = View.W, hh = H;
    if (mode === 'center') { set({ x: .5, y: .5 }); return; }
    if (mode === 'cell') { const px = View.W * PANEL, cw = (View.W - px) / 7, rows = cells().length / 7, ch = (H - TOP - BOTTOM) / rows, c = Math.max(0, Math.min(6, Math.floor((o.x * View.W - px) / cw))), r = Math.max(0, Math.min(rows - 1, Math.floor((o.y * H - TOP) / ch))); w = cw - 6; hh = ch - 6; X = px + c * cw + 3; Y = TOP + r * ch + 3; }
    const k = (mode === 'cover' ? Math.max : Math.min)(w / o.w, hh / o.h), p = { x: (X + w / 2) / View.W, y: (Y + hh / 2) / H, rot: 0, w: o.w * k, h: o.h * k };
    if (o.type === 'text') p.size = Math.max(8, o.size * k); if (o.type === 'tape' && mode !== 'cell') { p.w = w; p.h = o.h; } if (mode === 'cover') p.behind = true;
    Object.assign(o, p); render(); commit(); inspector();
  }

  /** 이미지를 앱 폴더에 저장하고 '내 스티커'에 넣는다. 못 여는 파일이면 null */
  async function store(f) {
    if (!f) return null;
    const r = await api.addSticker(f.name || 'paste.png', new Uint8Array(await f.arrayBuffer())); if (r.error) { toast(r.error); return null; }
    const im = new Image(); im.src = `sticker://f/${r.file}`;
    try { await im.decode(); } catch { api.removeSticker(r.file); toast('이미지를 열 수 없어요. 다른 파일로 해보세요'); return null; }
    const m = { file: r.file, w: im.naturalWidth || 300, h: im.naturalHeight || 300 }; S.myStickers.unshift(m); save('myStickers'); if ($('#drawer .scroll')) drawer(); return m;
  }
  async function importFiles(files, at) {
    let last = null;
    for (const f of files) last = await store(f) || last;
    if (!last) return; tab = 'mine'; if (at || files.length === 1) addImage(last, at); drawer();
  }
  function removeMine(m) {
    S.myStickers = S.myStickers.filter(x => x !== m); save('myStickers');
    // 달력에 붙여 둔 스티커의 그림 파일은 남겨 둔다
    if (!Object.values(S.decor).flat().some(o => o.type === 'image' && o.src === m.file) && !Object.values(S.captions._pic || {}).includes('f:' + m.file) && !Object.values(S.captions._bg || {}).some(b => b.panelImg === m.file || b.paperImg === m.file) && !undo.concat(redo).some(s => s && s.includes(m.file))) api.removeSticker(m.file); drawer();
  }

  /* ── 배경 ── */
  const BGS = ['#ffffff', '#fdece6', '#fdeef1', '#fffae0', '#f0f7e6', '#e6f3fb', '#f0ebfa', '#fbefdf', '#f2f2f4', '#2b2d40'];
  function bgTab() {
    const b = bgOf(), t = theme(), all = !!(S.captions._bg || {}).all;
    const put = (p, redraw = true) => { const m = { ...S.captions._bg }, k = m.all ? 'all' : monthKey(); m[k] = { ...m[k], ...p }; S.captions._bg = m; show(redraw); };
    const show = redraw => { save('captions'); applyTheme(); renderPage(); if (redraw) drawer(); };
    const pic = k => h('input', { type: 'file', id: `bg-${k}`, accept: $('#file').accept, hidden: true, onchange: async e => { const m = await store(e.target.files[0]); if (m) put({ [k + 'Img']: m.file }); } });
    const area = (k, name) => [h('div', { className: 'cat' }, name),
      h('div', { className: 'sws big' }, BGS.map(c => h('button', { className: 'sw', 'aria-label': `${name} ${c}`, 'aria-pressed': String(t[k] === c), css: { '--c': c }, onclick: () => put({ [k]: c }) })), h('input', { type: 'color', 'aria-label': `${name} 직접 고르기`, value: t[k], oninput: e => put({ [k]: e.target.value }, false) })),
      h('div', { className: 'jump' }, [['', '무늬 없음'], ['dot', '물방울'], ['grid', '모눈'], ['line', '줄'], ['check', '체크']].map(([v, n]) => h('button', { 'aria-label': `${name} ${n}`, 'aria-pressed': String((b[k + 'Pat'] || '') === v), onclick: () => put({ [k + 'Pat']: v }) }, n))),
      pic(k), h('div', { className: 'row' }, h('button', { className: 'btn', onclick: e => e.currentTarget.parentNode.previousSibling.click() }, b[k + 'Img'] ? '다른 이미지로' : '내 이미지 넣기'), b[k + 'Img'] && h('button', { className: 'btn red', 'aria-label': `${name} 이미지 빼기`, onclick: () => put({ [k + 'Img']: null }) }, '이미지 빼기')),
      b[k + 'Img'] && h('div', { className: 'row' }, h('span', { className: 'lb' }, '진하기'), range(.1, 1, .05, b[k + 'Op'] ?? (k === 'paper' ? .45 : .8), v => put({ [k + 'Op']: v }, false), `${name} 이미지 진하기`))];
    const col = (k, n) => h('label', { className: 'row sp' }, h('span', {}, n), h('input', { type: 'color', 'aria-label': n, value: t[k], oninput: e => put({ [k]: e.target.value }, false) }));
    return [h('div', { className: 'bgt' }, h('div', { className: 'row sp' }, h('span', {}, '모든 달에 쓰기'), toggle(all, on => { const m = { ...S.captions._bg }; if (on) m.all = { ...bgOf() }; else { m[monthKey()] = m.all; delete m.all; } S.captions._bg = m; show(true); }, '배경 모든 달에 쓰기')),
      area('panel', '왼쪽 배경'), area('paper', '달력 배경'),
      t.deco && [h('div', { className: 'cat' }, '떠다니는 장식'), h('div', { className: 'jump' }, [['snow', '눈'], ['petal', '꽃잎'], ['bubble', '물방울'], ['leaf', '낙엽'], ['star', '별'], ['heart', '하트'], ['none', '없음']].map(([v, n]) => h('button', { 'aria-label': `장식 ${n}`, 'aria-pressed': String((t.float || t.bits) === v), onclick: () => put({ float: v }) }, n)))],
      h('div', { className: 'cat' }, '줄무늬와 아래 띠'), col('a', '줄무늬 색 1'), col('b', '줄무늬 색 2'), col('bottom', '아래 띠 색'),
      h('button', { className: 'btn', onclick: () => { const m = { ...S.captions._bg }; delete m.all; delete m[monthKey()]; S.captions._bg = m; show(true); } }, '처음 배경으로 되돌리기'))];
  }

  /* ── 서랍 ── */
  const dnd = (type, id) => ({ draggable: true, ondragstart: e => { e.dataTransfer.setData('mongle/item', JSON.stringify([type, id])); } });
  const TEXTS = [['손글씨 제목', { font: 'Gaegu', size: 56, bold: true, w: 440 }], ['꾹꾹 펜글씨', { font: 'Nanum Pen Script', size: 44, w: 340 }], ['깔끔한 메모', { font: 'Pretendard', size: 26, w: 300 }], ['형광펜 강조', { font: 'Gowun Dodum', size: 30, hl: '#fff1a8', color: '#4a4140', w: 320 }], ['동글동글', { font: 'Jua', size: 40, color: '#e8837f', w: 320 }], ['잔잔한 문장', { font: 'Nanum Myeongjo', size: 28, w: 360 }]];
  function syncTop() { const u = $('#undo'); if (u) { u.disabled = !undo.length; $('#redo').disabled = !redo.length; } }
  function drawer() {
    const old = $('#drawer .scroll'), keep = old && old.dataset.tab === tab ? old.scrollTop : 0;
    const body = { sticker: () => [h('div', { className: 'jump' }, Art.CATS.map(([n], i) => h('button', { onclick: e => e.currentTarget.closest('.scroll').querySelectorAll('.cat')[i].scrollIntoView({ block: 'start' }) }, n))), Art.CATS.map(([n, ids]) => [h('div', { className: 'cat' }, n), h('div', { className: 'stk' }, ids.map(id => h('button', { 'aria-label': `${id} 스티커`, html: Art.sticker(id), onclick: () => addSticker(id), ...dnd('sticker', id) })))])],
      text: () => [h('button', { className: 'btn pri', onclick: () => addText({}) }, '글상자 넣기'), h('div', { className: 'cat' }, '글씨 스타일'), TEXTS.map(([t, p]) => h('button', { className: 'btn', css: { 'margin-bottom': '8px', 'font-family': `"${p.font}"`, 'font-size': '20px', 'font-weight': p.bold ? 700 : 400 }, onclick: () => addText(p) }, p.hl ? h('mark', { css: { background: p.hl, color: p.color, padding: '0 6px' } }, t) : t)), h('p', { className: 'hint' }, '글상자를 두 번 누르면 내용을 고칠 수 있어요.')],
      tape: () => [h('div', { className: 'cat' }, '마스킹 테이프'), h('div', { className: 'tapes' }, Object.entries(Art.TAPES).map(([id, bg]) => h('button', { 'aria-label': `테이프 ${id}`, css: { background: bg }, onclick: () => addTape(id), ...dnd('tape', id) }))), h('p', { className: 'hint' }, '붙인 뒤 양 끝을 끌면 길이를 바꿀 수 있어요.')],
      bg: bgTab,
      mine: () => [h('button', { className: 'btn pri', onclick: () => $('#file').click() }, '이미지 불러오기'), h('p', { className: 'hint' }, '파일을 달력 위로 끌어다 놓거나, 복사한 이미지를 Ctrl+V로 붙여도 돼요. 배경이 투명한 PNG가 가장 예뻐요.'), h('div', { className: 'stk' }, S.myStickers.map(m => h('div', {}, h('button', { className: 'pick', 'aria-label': '내 스티커 붙이기', onclick: () => addImage(m), ...dnd('image', m.file) }, h('img', { src: `sticker://f/${m.file}`, alt: '', draggable: false })), h('button', { className: 'x', 'aria-label': '목록에서 삭제', onclick: () => removeMine(m) }, '×'))))] }[tab]();
    $('#drawer').replaceChildren(h('div', { className: 'dw' },
      h('div', { className: 'top' }, h('div', { className: 'row sp' }, h('b', { css: { 'font-size': '16px' } }, '꾸미기'), h('div', { className: 'row' }, h('button', { className: 'ic', id: 'undo', 'aria-label': '되돌리기', title: 'Ctrl+Z', html: I.undo, onclick: () => restore(undo, redo) }), h('button', { className: 'ic', id: 'redo', 'aria-label': '다시 하기', title: 'Ctrl+Y', html: I.redo, onclick: () => restore(redo, undo) }), h('button', { className: 'txt', onclick: () => toggleMode(false) }, '완료'))),
        seg([['sticker', '스티커'], ['text', '글씨'], ['tape', '테이프'], ['bg', '배경'], ['mine', '내 스티커']], tab, v => { tab = v; drawer(); }),
        h('div', { className: 'row sp' }, h('span', {}, '자석 맞춤'), toggle(S.settings.snap, v => { S.settings.snap = v; save('settings'); }, '자석 맞춤'))),
      h('div', { className: 'scroll', 'data-tab': tab }, body), h('div', { id: 'insp' })));
    $('#drawer .scroll').scrollTop = keep; inspector(); syncTop();
  }
  const INK = ['', '#1c1c1e', '#ffffff', '#e8837f', '#e6a14a', '#5aa878', '#4a9fd4', '#8b74cf'], HL = ['', '#fff1a8', '#ffd3d0', '#d2efd9', '#d3e8f8', '#e6dcf7'];
  function swatches(vals, v, on, any) { return h('div', { className: 'sws' }, vals.map(c => h('button', { className: `sw${c || any ? '' : ' none'}`, 'aria-label': c || (any ? '테마 기본색' : '없음'), 'aria-pressed': String(v === c), css: { '--c': c || 'var(--ink)' }, onclick: () => { on(c); commit(); inspector(); } })), h('input', { type: 'color', 'aria-label': '직접 고르기', value: v || '#888888', oninput: e => on(e.target.value), onchange: commit })); }
  function inspector() {
    const root = $('#insp'); if (!root) return; const o = cur(); if (!o) { root.replaceChildren(); return; }
    const tb = (t, on, fn, extra = {}) => h('button', { className: 'tb', 'aria-pressed': on == null ? null : String(!!on), onclick: () => { fn(); if (cur()) inspector(); }, onpointerdown: e => e.preventDefault(), ...extra }, extra.html ? null : t);
    const flag = (k, t, css, label) => tb(t, !!o[k], () => set({ [k]: !o[k] }), { css, 'aria-label': label, title: label });
    const size = h('input', { type: 'number', min: 8, max: 400, value: Math.round(o.size), 'aria-label': '글자 크기', css: { width: '66px' }, onchange: e => set({ size: Math.max(8, Math.min(400, +e.target.value || 30)) }) });
    root.replaceChildren(h('div', { className: 'insp' },
      o.type === 'text' && [
        h('div', { className: 'row' }, Object.assign(fontSelect(o.font, v => { set({ font: v }); document.fonts.load(`20px "${v}"`, o.text).then(refresh); inspector(); }), { style: 'flex:1' }), size),
        h('div', { className: 'row' }, flag('bold', '가', { 'font-weight': 800 }, '굵게'), flag('italic', '가', { 'font-style': 'italic' }, '기울임'), flag('under', '가', { 'text-decoration': 'underline' }, '밑줄'), flag('strike', '가', { 'text-decoration': 'line-through' }, '취소선'), flag('shadow', '가', { 'text-shadow': '1.5px 2px 2px #0006' }, '그림자')),
        h('div', { className: 'row' }, ['left', 'center', 'right'].map((a, i) => tb('', o.align === a, () => set({ align: a }), { html: [I.al, I.ac, I.ar][i], 'aria-label': ['왼쪽 정렬', '가운데 정렬', '오른쪽 정렬'][i] }))),
        h('div', { className: 'row' }, h('span', { className: 'lb' }, '자간'), range(-.1, .5, .01, o.space || 0, v => set({ space: v }, true), '글자 간격', commit)),
        h('div', { className: 'row' }, h('span', { className: 'lb' }, '글자색'), swatches(INK, o.color || '', c => set({ color: c }, true), true)),
        h('div', { className: 'row' }, h('span', { className: 'lb' }, '형광펜'), swatches(HL, o.hl || '', c => set({ hl: c }, true)))],
      h('div', { className: 'row' }, tb('정중앙', null, () => fit('center')), tb('칸에 맞춤', null, () => fit('cell')), tb('화면 맞춤', null, () => fit('page')), o.type === 'image' && tb('배경 채움', null, () => fit('cover'))),
      h('div', { className: 'row' }, tb('맨 앞', null, () => order(true)), tb('맨 뒤', null, () => order(false)), tb('달력 뒤로', !!o.behind, () => { o.behind = !o.behind; render(); commit(); }), tb('좌우 반전', !!o.flip, () => set({ flip: !o.flip }))),
      h('div', { className: 'row' }, h('span', { className: 'lb' }, '움직임'), seg([['', '없음'], ['sway', '살랑'], ['float', '둥실'], ['pop', '콩콩']], o.motion || '', v => set({ motion: v }))),
      h('div', { className: 'row' }, h('span', { className: 'lb' }, '투명도'), range(.1, 1, .01, o.opacity ?? 1, v => set({ opacity: v }, true), '투명도', commit)),
      h('div', { className: 'row' }, tb('매달 보이기', find(sel)[1] === 'all', () => { const k = find(sel)[1], to = k === 'all' ? monthKey() : 'all'; drop(o.id); list(to).push(o); render(); commit(); }), tb('복제', null, () => dup()), tb('삭제', null, del, { css: { color: '#ff3b30' } }))));
  }
  function toggleMode(on = !document.body.classList.contains('deco')) {
    stopEdit(); sel = null; document.body.classList.toggle('deco', on); $('#deco').setAttribute('aria-pressed', String(on)); if (on) drawer(); layout(); box();
  }
  function key(e) {
    if (!document.body.classList.contains('deco')) return false;
    const typing = e.target.closest('input:not([type=range]),textarea,select,[contenteditable]'), c = e.ctrlKey || e.metaKey, k = e.code;
    if (e.key === 'Escape') { if (editing) stopEdit(); else if (sel) select(null); else toggleMode(false); return true; }
    if (typing) return false;
    const o = cur();
    if (c && k === 'KeyZ') { e.shiftKey ? restore(redo, undo) : restore(undo, redo); return true; }
    if (c && k === 'KeyY') { restore(redo, undo); return true; }
    if (!o) return false;
    if (k === 'Delete' || k === 'Backspace') { del(); return true; }
    if (c && k === 'KeyD') { dup(); return true; }
    if (c && k === 'KeyC') { clip = structuredClone(o); clipFresh = true; return true; }
    if (k === 'Enter' && o.type === 'text') { edit(o); return true; }
    const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (m && !e.target.matches('input')) { const s = e.shiftKey ? 10 : 1; set({ x: o.x + m[0] * s / View.W, y: o.y + m[1] * s / H }); return true; }
    return false;
  }
  function init() {
    const pg = $('#page');
    $('#stage').addEventListener('pointerdown', pointer);
    pg.addEventListener('dblclick', e => { if (!document.body.classList.contains('deco')) return; const o = cur(); if (o && o.type === 'text' && e.target.closest('.obj') && !editing) edit(o); });
    $('#file').onchange = e => { importFiles([...e.target.files]); e.target.value = ''; };
    addEventListener('dragover', e => { if (!dragEv) e.preventDefault(); });
    addEventListener('drop', e => {
      if (dragEv) return; e.preventDefault(); const inside = e.target.closest && e.target.closest('#page'), at = inside ? pt(e) : null, d = e.dataTransfer.getData('mongle/item');
      if (d) { if (!inside) return; const [t, id] = JSON.parse(d); if (t === 'sticker') addSticker(id, at); else if (t === 'tape') addTape(id, at); else addImage(S.myStickers.find(m => m.file === id), at); return; }
      const files = [...e.dataTransfer.files]; if (files.length) { if (!document.body.classList.contains('deco')) toggleMode(true); importFiles(files, at); }
    });
    addEventListener('blur', () => { clipFresh = false; }); // 다른 앱에서 새로 복사했을 수 있다
    addEventListener('paste', e => {
      if (Planner.view() !== 'cal') return;
      if (!document.body.classList.contains('deco') || editing || e.target.closest?.('input,textarea')) return;
      const files = [...e.clipboardData.files].filter(f => f.type.startsWith('image/'));
      if (files.length && !clipFresh) { e.preventDefault(); importFiles(files); } else if (clip) { e.preventDefault(); dup(clip); }
    });
  }
  return { store, init, render, reset, toggleMode, key, box, drawer };
})();
