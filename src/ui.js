/* 공용 상태와 작은 UI 부품 */
let S; // { events, decor, captions, myStickers, settings }
const $ = (s, r = document) => r.querySelector(s);
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v; // 앱에 내장된 그림에만 쓴다
    else if (k === 'css') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k in el && !k.includes('-') && k !== 'list') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter(x => x != null && x !== false)); return el;
}
const uid = () => crypto.randomUUID();
const save = key => api.save(key, S[key]);
const icon = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
const I = {
  left: icon('<path d="M15 5l-7 7 7 7"/>'), right: icon('<path d="M9 5l7 7-7 7"/>'), plus: icon('<path d="M12 5v14M5 12h14"/>'), check: icon('<path d="M5 13l5 5 9-11"/>'),
  gear: icon('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>'), brush: icon('<path d="M12 3l2.2 6.3L21 11l-6.4 2.3L12 20l-2.6-6.7L3 11l6.8-1.7z"/>'),
  undo: icon('<path d="M8 5L4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3"/>'), redo: icon('<path d="M16 5l4 4-4 4M20 9H10a6 6 0 0 0 0 12h3"/>'),
  pen: icon('<path d="M5 19l1-4L16 5l3 3L9 18z"/>'),
  al: icon('<path d="M4 6h16M4 12h10M4 18h13"/>'), ac: icon('<path d="M4 6h16M7 12h10M5 18h14"/>'), ar: icon('<path d="M4 6h16M10 12h10M7 18h13"/>')
};
const COLORS = ['#f0837d', '#f5a45c', '#eec84a', '#74c48a', '#5fb3dc', '#7d8fe8', '#b48be0', '#a3a3ab'];
const FONTS = [['Pretendard', '기본 고딕'], ['Gaegu', '개구쟁이'], ['Nanum Pen Script', '나눔 펜'], ['Hi Melody', '하이멜로디'], ['Gamja Flower', '감자꽃'], ['Gowun Dodum', '고운돋움'], ['Jua', '주아'], ['Nanum Myeongjo', '나눔명조']];
let localFonts = [];
async function loadLocalFonts() {
  try { localFonts = [...new Set((await queryLocalFonts()).map(f => f.family))].sort((a, b) => a.localeCompare(b, 'ko')); toast(`글꼴 ${localFonts.length}개를 불러왔어요`); }
  catch { toast('컴퓨터 글꼴을 불러오지 못했어요'); }
}
function fontSelect(value, on) {
  const known = FONTS.some(f => f[0] === value) || localFonts.includes(value);
  const opt = (v, t) => h('option', { value: v, selected: v === value, css: { 'font-family': `"${v}"` } }, t);
  return h('select', { 'aria-label': '글꼴', onchange: async e => { if (e.target.value === '+') { await loadLocalFonts(); on(value); } else on(e.target.value); } },
    h('optgroup', { label: '다이어리 글꼴' }, FONTS.map(f => opt(...f))), !known && opt(value, value),
    localFonts.length ? h('optgroup', { label: '내 컴퓨터 글꼴' }, localFonts.map(f => opt(f, f))) : h('option', { value: '+' }, '내 컴퓨터 글꼴 불러오기…'));
}
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2400); }
const seg = (opts, val, on) => h('div', { className: 'seg', role: 'group' }, opts.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(v === val), onclick: e => { [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); on(v); } }, t)));
const toggle = (val, on, label) => h('button', { type: 'button', className: 'switch', role: 'switch', 'aria-checked': String(!!val), 'aria-label': label, onclick: e => { const n = e.currentTarget.getAttribute('aria-checked') !== 'true'; e.currentTarget.setAttribute('aria-checked', String(n)); on(n); } });
function range(min, max, step, val, on, label, done) {
  const paint = el => el.style.setProperty('--v', `${(el.value - min) / (max - min) * 100}%`);
  const el = h('input', { type: 'range', min, max, step, 'aria-label': label, oninput: () => { paint(el); on(+el.value); }, onchange: () => done && done() }); el.value = val; paint(el); return el;
}
const row = (label, ctl, sub) => h('div', { className: 'it' }, h('div', { className: 'l' }, label, sub && h('small', {}, sub)), ctl);
let sheets = [];
function openSheet({ title, left, right, body, wide, onEnter }) {
  const back = document.activeElement;
  const scrim = h('div', { className: 'scrim', onpointerdown: e => { if (e.target === scrim) close(); } });
  const close = () => { if (!scrim.isConnected) return; scrim.remove(); sheets = sheets.filter(s => s !== close); if (back && back.isConnected) back.focus({ preventScroll: true }); };
  const btn = (b, d) => b ? h('button', { type: 'button', onclick: () => b[1] ? b[1](close) : close() }, b[0]) : h('span', {}, d);
  scrim.append(h('div', { className: `sheet${wide ? ' wide' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title,
    onkeydown: e => { if (e.key === 'Enter' && !e.isComposing && onEnter && e.target.matches('input')) { e.preventDefault(); onEnter(close); } } }, h('header', {}, btn(left, ''), h('h1', {}, title), btn(right, '')), h('div', { className: 'scroll' }, body)));
  $('#layer').append(scrim); sheets.push(close); return close;
}
function openPop(anchor, body, keep) {
  const r = anchor.getBoundingClientRect(), pop = h('div', { className: 'pop', role: 'dialog', css: { left: `${r.left}px`, top: `${r.bottom + 6}px` } }, body);
  const out = e => { if (!pop.contains(e.target) && !(keep && keep.contains(e.target))) close(); };
  const close = () => { pop.remove(); removeEventListener('pointerdown', out, true); sheets = sheets.filter(s => s !== close); };
  addEventListener('pointerdown', out, true); $('#layer').append(pop); pop.style.top = `${Math.min(r.bottom + 6, innerHeight - pop.offsetHeight - 10)}px`; sheets.push(close); return close;
}
