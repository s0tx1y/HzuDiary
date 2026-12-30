/* 달력 페이지와 일정 편집 */
const View = { year: 0, month: 0, day: Core.ymd(new Date()), W: 1600, scale: 1 };
const monthKey = () => `${View.year}-${String(View.month + 1).padStart(2, '0')}`;
/* 직접 고른 배경: 달마다(_bg['2026-12']) 또는 모든 달(_bg.all) */
const bgOf = () => { const b = S.captions._bg || {}; return b.all || b[monthKey()] || {}; };
const isDark = hex => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114 < 130; };
const INKS = { true: { ink: '#f4f2f7', sub: '#c3bfce', line: '#ffffff33', head: '#dcd8e6' }, false: { ink: '#4a4140', sub: '#8f827c', line: '#0000001f', head: '#8f827c' } };
function theme() {
  const t = { ...Art.themeOf(S.settings, View.month + 1) }, b = bgOf();
  for (const k of ['panel', 'paper', 'a', 'b', 'bottom', 'float']) if (b[k]) t[k] = b[k];
  if (b.paper && isDark(b.paper) !== !!t.dark) Object.assign(t, INKS[isDark(b.paper)]);
  const pd = isDark(t.panel), same = pd === isDark(t.paper); t.pink = same ? t.ink : INKS[pd].ink; t.psub = same ? t.sub : INKS[pd].sub; return t;
}
const PATTERNS = { dot: ['radial-gradient(circle,C 2.6px,transparent 3.2px)', '26px 26px'], grid: ['linear-gradient(C 1.5px,transparent 1.5px),linear-gradient(90deg,C 1.5px,transparent 1.5px)', '30px 30px'], line: ['linear-gradient(C 1.5px,transparent 1.5px)', '100% 32px'], check: ['linear-gradient(C 50%,transparent 50%),linear-gradient(90deg,C 50%,transparent 50%)', '44px 44px'] };
function bgLayers(k, css) {
  const b = bgOf(), p = PATTERNS[b[k + 'Pat']], img = b[k + 'Img'], c = `color-mix(in srgb,var(--accent) ${b[k + 'Pat'] === 'check' ? 9 : 24}%,transparent)`;
  return [img && h('div', { className: 'bgl', css: { ...css, 'background-image': `url("sticker://f/${img}")`, 'background-size': 'cover', opacity: b[k + 'Op'] ?? (k === 'paper' ? .45 : .8) } }), p && h('div', { className: 'bgl', css: { ...css, 'background-image': p[0].replaceAll('C ', c + ' '), 'background-size': p[1] } })];
}
const PANEL = .3, TOP = 102, BOTTOM = 56;
const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'], KDAY = '일월화수목금토';
const REPEAT = { none: '반복 안 함', daily: '매일', weekly: '매주', monthly: '매월', yearly: '매년' };
const dayLabel = s => { const d = Core.parse(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${KDAY[d.getDay()]}요일`; };
/** 밝은 강조색 위에서는 어두운 글자를 쓴다 */
const onColor = hex => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114) > 186 ? '#1c1c1e' : '#ffffff'; };

function applyTheme() {
  const t = theme(), st = document.documentElement.style, s = S.settings;
  for (const k of ['paper', 'sub', 'ink', 'line', 'head', 'bg', 'sheet', 'fg', 'fg2', 'panel', 'accent', 'pink', 'psub']) st.setProperty('--' + k, t[k]);
  st.setProperty('--on', onColor(t.accent)); st.setProperty('--group', t.dark ? '#1b1c28' : '#f2f2f7'); st.setProperty('--paperish', t.dark ? '#4a4d68' : '#ffffff');
  st.setProperty('--cal', `"${s.font.replace(/["\\]/g, '')}"`); st.setProperty('--ts', s.textSize);
  document.body.classList.toggle('dark', !!t.dark); document.body.classList.toggle('still', !s.anim);
  api.titlebar(t.fg);
}
/** 화면 비율 설정에 맞춰 페이지 폭을 정하고, 남는 공간에 꼭 맞게 확대·축소 */
function layout() {
  const st = $('#stage'), full = innerWidth - 28, availH = st.clientHeight - 18, r = S.settings.ratio, old = View.W;
  View.W = Math.round(1000 * (r === 'fill' ? Math.max(1.15, Math.min(2.4, full / availH)) : r.split(':')[0] / r.split(':')[1]));
  const open = document.body.classList.contains('deco'), availW = open ? innerWidth - 324 - 28 : full;
  View.scale = Math.min(availW / View.W, availH / 1000);
  const pg = $('#page');
  pg.style.width = View.W + 'px';
  pg.style.transform = `translate(${14 + (availW - View.W * View.scale) / 2}px,${4 + Math.max(0, (availH - 1000 * View.scale) / 2)}px) scale(${View.scale})`;
  pg.style.setProperty('--k', 1 / View.scale);
  return old !== View.W;
}
function renderPage(dir) {
  const t = theme(), W = View.W, pw = W * PANEL, pg = $('#page');
  pg.className = dir ? (dir < 0 ? 'goL' : 'goR') : '';
  const illoH = pw * 450 / 480;
  const cap = S.captions[monthKey()];
  const caption = h('textarea', { className: 'cap', 'aria-label': '이 달의 문구', maxLength: 40, spellcheck: false, placeholder: '이 달의 문구', value: cap ?? t.caption,
    css: t.deco ? { left: `${pw * .2}px`, width: `${pw * .6}px`, top: `${44 + illoH * .7}px`, height: '96px' } : { left: '34px', width: `${pw - 64}px`, top: '190px', height: '96px', 'text-align': 'left', 'font-family': 'inherit', 'font-size': '28px' },
    oninput: e => { S.captions[monthKey()] = e.target.value; save('captions'); } });
  styleCaption(caption); caption.addEventListener('click', () => captionPop(caption));
  const side = t.deco ? h('div', { className: 'illo', css: { width: `${pw}px` }, html: Art.panel(t, View.month + 1, picOf()) })
    : h('div', { className: 'illo', css: { left: '34px', top: '84px', 'font-size': '84px', 'font-weight': 700, 'letter-spacing': '-.04em', 'line-height': 1.1 } }, String(View.month + 1));
  const k = pw / 480, hero = t.deco && h('button', { className: 'mas', 'aria-label': '이 달의 캐릭터 바꾸기', title: '눌러서 캐릭터 바꾸기', css: { left: `${148 * k}px`, top: `${44 + 14 * k}px`, width: `${184 * k}px`, height: `${178 * k}px` }, onclick: e => heroPop(e.currentTarget) }, h('span', { className: 'cap-pen', html: I.pen }));
  const gw = `${W - pw}px`;
  pg.replaceChildren(
    h('div', { className: 'bgw', css: { left: `${pw}px` } }, bgLayers('paper')),
    h('div', { className: 'side', css: { width: `${pw}px` } }, bgLayers('panel')),
    h('div', { className: 'dl under' }),
    h('div', { id: 'cal' }, side, hero, caption, h('span', { className: 'cap-pen', html: I.pen, css: { left: caption.style.left, width: caption.style.width, top: caption.style.top } }),
      h('section', { className: 'agenda', css: { top: `${t.deco ? 44 + illoH + 14 : 310}px`, left: '34px', width: `${pw - 64}px`, right: 'auto' } }),
      h('div', { className: 'week', css: { width: gw } }, DAYS.map((_, i) => h('span', {}, DAYS[(i + S.settings.weekStart) % 7]))),
      h('div', { className: 'grid', css: { width: gw } })),
    h('div', { className: 'awn', html: Art.awning(W, t.a, t.b) }), h('div', { className: 'torn', html: Art.torn(W, t.bottom) }), h('div', { className: 'torn', html: Art.foot(t, W) }),
    h('div', { className: 'dl over' }), h('div', { id: 'fx' }));
  $('#month').textContent = `${View.year}년 ${View.month + 1}월`;
  renderGrid(); renderAgenda(); Decor.render();
}
/* 이 달의 문구: 글은 달마다, 글꼴·크기·색은 모든 달이 함께 쓴다 */
const capStyle = () => S.captions._style || {};
function styleCaption(el) {
  const c = capStyle(), z = c.size || (theme().deco ? 40 : 28);
  if (c.font) el.style.fontFamily = `"${c.font.replace(/["\\]/g, '')}",Pretendard`;
  Object.assign(el.style, { fontSize: `${z}px`, lineHeight: 1.15 }); if (c.color) el.style.color = c.color;
}
let capOpen = false;
function captionPop(el) {
  if (capOpen) return; capOpen = true;
  const set = p => { S.captions._style = { ...capStyle(), ...p }; save('captions'); styleCaption(el); };
  const body = h('div', { className: 'cap-pop' }), draw = () => body.replaceChildren(
    h('b', {}, '이 달의 문구'),
    h('div', { className: 'row' }, h('span', { className: 'lb' }, '글꼴'), fontSelect(capStyle().font || (theme().deco ? 'Gaegu' : S.settings.font), v => { set({ font: v }); draw(); })),
    h('div', { className: 'row' }, h('span', { className: 'lb' }, '크기'), range(20, 64, 1, capStyle().size || (theme().deco ? 40 : 28), v => set({ size: v }), '문구 크기')),
    h('div', { className: 'row' }, h('span', { className: 'lb' }, '색'), h('div', { className: 'sws' }, ['#4a4140', '#e8837f', '#e67f9c', '#d2803f', '#5aa878', '#4a9fd4', '#8b74cf'].map(c => h('button', { className: 'sw', 'aria-label': c, 'aria-pressed': String(capStyle().color === c), css: { '--c': c }, onclick: () => { set({ color: c }); draw(); } })), h('input', { type: 'color', 'aria-label': '직접 고르기', value: capStyle().color || theme().accent, oninput: e => set({ color: e.target.value }) }))),
    h('button', { className: 'btn', onclick: () => { delete S.captions._style; delete S.captions[monthKey()]; save('captions'); done(); renderPage(); } }, '처음 문구로 되돌리기'));
  draw(); const close = openPop(el, body, el), pop = body.parentNode, done = () => close();
  new MutationObserver((_, o) => { if (!pop.isConnected) { capOpen = false; o.disconnect(); } }).observe($('#layer'), { childList: true });
}
/* 달력 위 캐릭터: 달마다 고르거나(_pic['2026-12']) 모든 달에 같은 것을 쓴다(_pic.all) */
const picOf = () => { const p = S.captions._pic || {}; return p.all || p[monthKey()]; };
function heroPop(el) {
  const setPic = f => { const p = { ...S.captions._pic }; f(p); S.captions._pic = p; save('captions'); $('.illo').innerHTML = Art.panel(theme(), View.month + 1, picOf()); draw(); };
  const now = () => picOf() || Art.heroOf(theme()), all = () => !!(S.captions._pic || {}).all;
  const use = v => setPic(p => { p[p.all ? 'all' : monthKey()] = v; });
  const cell = (v, name, inner) => h('button', { className: 'hc', 'aria-label': name, 'aria-pressed': String(now() === v), onclick: () => use(v), ...inner });
  const file = h('input', { type: 'file', accept: $('#file').accept, hidden: true, id: 'hero-file', onchange: async e => { const m = await Decor.store(e.target.files[0]); e.target.value = ''; if (m) use('f:' + m.file); } });
  const list = h('div', { className: 'hero-list' }), foot = h('div', { className: 'cap-pop' });
  const body = h('div', { className: 'cap-pop' }, h('b', {}, '이 달의 캐릭터'), h('button', { className: 'btn pri', onclick: () => file.click() }, '내 이미지로 바꾸기'), file, list, foot);
  function draw() {
    const y = list.scrollTop;
    list.replaceChildren(...[
      S.myStickers.length && ['내 이미지', S.myStickers.map(m => { const b = cell('f:' + m.file, '내 이미지', {}); b.append(h('img', { src: `sticker://f/${m.file}`, alt: '', draggable: false })); return b; })],
      ['마스코트', [...Object.keys(Art.PETS).filter(k => k !== 'icon'), 'snowman'].map(k => cell('p:' + k, `${k} 캐릭터`, { html: Art.pet(k) }))],
      ...Art.CATS.filter(([n]) => HERO.includes(n)).map(([n, ids]) => [n, ids.map(id => cell('s:' + id, `${id} 그림`, { html: Art.sticker(id) }))])
    ].filter(Boolean).flatMap(([n, b]) => [h('div', { className: 'cat' }, n), h('div', { className: 'hero-grid' }, b)]));
    foot.replaceChildren(h('div', { className: 'row sp' }, h('span', {}, '모든 달에 쓰기'), toggle(all(), on => setPic(p => { if (on) p.all = now(); else { p[monthKey()] = p.all; delete p.all; } }), '모든 달에 쓰기')),
      h('button', { className: 'btn', onclick: () => setPic(p => { delete p.all; delete p[monthKey()]; }) }, '처음 캐릭터로 되돌리기'),
      h('button', { className: 'btn red', disabled: now() === 'none', onclick: () => { use('none'); toast('캐릭터를 지웠어요. 빈자리를 누르면 다시 넣을 수 있어요'); } }, '스티커 삭제하기'));
    list.scrollTop = y;
  }
  draw(); openPop(el, body); 
}
const cells = () => Core.monthGrid(View.year, View.month, S.settings.weekStart);
function renderGrid() {
  const grid = $('.grid'), days = cells(), rows = days.length / 7, today = Core.ymd(new Date()), ts = S.settings.textSize;
  const fit = Math.max(1, Math.floor(((1000 - TOP - BOTTOM) / rows - 46) / (27 * ts))), fitMood = Math.max(1, Math.floor(((1000 - TOP - BOTTOM) / rows - 86) / (27 * ts)));
  grid.replaceChildren(...days.map(day => {
    const d = Core.parse(day), list = Core.eventsOn(S.events, day), wd = d.getDay();
    const mood = moodPic((S.diary[day] || {}).mood), room = mood ? fitMood : fit, shown = list.length > room ? list.slice(0, Math.max(0, room - 1)) : list, hol = holiday(day);
    const cell = h('div', { className: ['cell', day === View.day && 'sel', day === today && 'now', d.getMonth() !== View.month && 'out', wd === 0 && 'sun', wd === 6 && 'sat', hol && 'hol'].filter(Boolean).join(' '), 'data-day': day,
      onclick: () => selectDay(day), ondblclick: e => { if (!e.target.closest('button')) editEvent(null, day); },
      ondragover: e => { if (dragEv) { e.preventDefault(); cell.classList.add('drop'); } }, ondragleave: () => cell.classList.remove('drop'), ondrop: e => { e.preventDefault(); dropEvent(day); } },
      h('span', { className: 'num', 'aria-label': dayLabel(day) }, String(d.getDate())), hol && h('span', { className: 'hname', title: hol }, hol.replace(/\(.*/, '')), h('button', { className: 'plus', 'aria-label': `${dayLabel(day)}에 일정 추가`, onclick: e => { e.stopPropagation(); selectDay(day); editEvent(null, day); } }, '+'),
      shown.map(x => chip(x)), list.length > shown.length && h('div', { className: 'more' }, `+${list.length - shown.length}개 더`), mood && h('div', { className: 'mood', title: S.diary[day].text || '', html: mood }));
    return cell;
  }));
}
const HERO = ['하치와레', '치이카와', '우사기', '모몽가', '하늘 바다', '친구들', '겨울', '계절', '하루', '플래너'];
const holiday = day => S.settings.holidays ? Core.holidayOn(day) : '';
/* 하루 기록: S.diary['2026-12-30'] = { mood: 스티커 이름, text: 한 줄 } */
const MOODS = [['chi-momo-smile', '행복해'], ['chi-peace', '신나'], ['chi-heart', '설레'], ['chi-hachi-calm', '평온해'], ['chi-pillow', '피곤해'], ['chi-cry', '슬퍼'], ['chi-pout', '화나'], ['chi-momo-sweat', '힘들어']];
const moodPic = id => id ? Art.sticker(id) : '';
function setNote(day, part) {
  const n = { ...S.diary[day], ...part }; for (const k in n) if (!n[k] || (typeof n[k] === 'object' && !Object.keys(n[k]).length)) delete n[k];
  if (Object.keys(n).length) S.diary[day] = n; else delete S.diary[day]; save('diary');
}
function moodPop(el, day) {
  const body = h('div', { className: 'cap-pop' }), now = () => (S.diary[day] || {}).mood;
  const use = id => { setNote(day, { mood: id }); close(); renderGrid(); renderAgenda(); };
  const cell = (id, name, label) => h('button', { type: 'button', className: 'hc', 'aria-label': label, 'aria-pressed': String(now() === id), onclick: () => use(id) }, h('div', { html: Art.sticker(id) }), name && h('small', {}, name));
  const more = h('div', { className: 'hero-list' });
  const open = h('button', { type: 'button', className: 'btn', onclick: () => { open.remove(); more.append(...Art.CATS.filter(([n]) => HERO.includes(n)).flatMap(([n, ids]) => [h('div', { className: 'cat' }, n), h('div', { className: 'hero-grid' }, ids.map(id => cell(id, '', `${id} 기분`)))])); const p = body.parentNode; p.style.top = `${Math.max(10, Math.min(p.offsetTop, innerHeight - p.offsetHeight - 10))}px`; } }, '다른 스티커에서 고르기');
  body.append(h('b', {}, '어떤 하루였나요?'), h('div', { className: 'hero-grid moods' }, MOODS.map(([id, n]) => cell(id, n, n))), open, more, now() ? h('button', { type: 'button', className: 'btn red', onclick: () => use('') }, '기분 지우기') : '');
  const close = openPop(el, body);
}
function noteBox(day) {
  if (day > Core.ymd(new Date())) return ''; // 아직 오지 않은 날은 적을 것이 없다
  const n = S.diary[day] || {}, pic = moodPic(n.mood);
  return h('div', { className: 'note' }, h('button', { type: 'button', className: 'face', 'aria-label': '기분 고르기', title: '기분 고르기', onclick: e => moodPop(e.currentTarget, day) }, pic ? h('div', { html: pic }) : h('span', {}, '기분')),
    h('textarea', { value: n.text || '', maxLength: 80, rows: 2, spellcheck: false, 'aria-label': '한 줄 일기', placeholder: '오늘 하루를 한 줄로 남겨요'.replace('오늘', day === Core.ymd(new Date()) ? '오늘' : '이날'), onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.target.blur(); } }, oninput: e => setNote(day, { text: e.target.value.replace(/\n/g, ' ') }), onblur: () => { const m = document.querySelector(`.cell[data-day="${day}"] .mood`); if (m) m.title = (S.diary[day] || {}).text || ''; } }));
}
let dragEv = null;
function chip({ ev, occ, done }) {
  return h('button', { className: `chip${ev.allDay || ev.endDate ? ' bar' : ''}${done ? ' done' : ''}`, draggable: ev.repeat === 'none', css: { '--c': ev.color }, title: ev.title,
    onclick: e => { e.stopPropagation(); editEvent(ev, occ); }, ondragstart: e => { dragEv = { ev, occ }; e.dataTransfer.effectAllowed = 'move'; }, ondragend: () => { dragEv = null; document.querySelectorAll('.drop').forEach(c => c.classList.remove('drop')); } },
    h('i'), !ev.allDay && h('em', {}, ev.time), h('span', {}, ev.title));
}
function dropEvent(day) {
  if (!dragEv) return; const { ev } = dragEv, n = Core.diffDays(ev.date, day); dragEv = null;
  if (n) { ev.date = day; if (ev.endDate) ev.endDate = Core.addDays(ev.endDate, n); ev.doneDates = []; ev.updatedAt = Date.now(); eventsChanged(); toast(`${dayLabel(day)}로 옮겼어요`); } else renderGrid();
}
function eventsChanged() { save('events'); renderGrid(); renderAgenda(); }
function selectDay(day) {
  View.day = day; document.querySelectorAll('.cell').forEach(c => c.classList.toggle('sel', c.dataset.day === day)); renderAgenda();
}
function renderAgenda() {
  const list = Core.eventsOn(S.events, View.day), today = Core.ymd(new Date());
  $('.agenda').replaceChildren(h('h2', {}, dayLabel(View.day), h('small', {}, [holiday(View.day), View.day === today ? '오늘' : list.length ? `${list.length}개` : ''].filter(Boolean).join(' · '))),
    list.length ? h('ul', {}, list.map(({ ev, occ, done }) => h('li', { className: done ? 'done' : '', css: { '--c': ev.color } },
      h('button', { className: 'tick', 'aria-label': `${ev.title} 완료`, 'aria-pressed': String(done), html: I.check, onclick: () => { ev.doneDates = done ? ev.doneDates.filter(d => d !== occ) : [...(ev.doneDates || []), occ]; eventsChanged(); } }),
      h('button', { className: 'what', onclick: () => editEvent(ev, occ) }, h('b', {}, ev.title), h('span', {}, [ev.allDay ? '종일' : Core.clock(Core.startTime(ev, occ)), ev.repeat !== 'none' && REPEAT[ev.repeat], ev.memo].filter(Boolean).join(' · ').slice(0, 40))))))
      : h('p', { className: 'empty' }, `${S.settings.name ? Core.call(S.settings.name) + ', ' : ''}일정이 없어요. 날짜를 두 번 누르면 바로 추가할 수 있어요.`), noteBox(View.day));
  Planner.render();
}
function go(year, month, day) {
  const d = new Date(year, month, 1), dir = (d.getFullYear() - View.year) * 12 + d.getMonth() - View.month;
  View.year = d.getFullYear(); View.month = d.getMonth();
  const today = Core.ymd(new Date()); View.day = day || (today.startsWith(monthKey()) ? today : `${monthKey()}-01`);
  if (dir) { Decor.reset(); applyTheme(); } renderPage(dir);
}
const goDay = day => { const d = Core.parse(day); go(d.getFullYear(), d.getMonth(), day); };
function pickMonth() {
  let y = View.year; const box = h('div');
  const close = openPop($('#month'), box);
  (function draw() {
    box.replaceChildren(h('div', { className: 'row sp' }, h('button', { className: 'ic', 'aria-label': '이전 해', html: I.left, onclick: () => { y--; draw(); } }), h('b', {}, `${y}년`), h('button', { className: 'ic', 'aria-label': '다음 해', html: I.right, onclick: () => { y++; draw(); } })),
      h('div', { className: 'months' }, Array.from({ length: 12 }, (_, m) => h('button', { 'aria-pressed': String(y === View.year && m === View.month), onclick: () => { close(); go(y, m); } }, `${m + 1}월`))));
  })();
}

const ALERTS = [[0, '정시'], [5, '5분 전'], [10, '10분 전'], [30, '30분 전'], [60, '1시간 전'], [180, '3시간 전'], [1440, '하루 전'], [10080, '일주일 전']], DAY_ALERTS = [[0, '당일 아침 9시'], [1440, '하루 전 아침'], [10080, '일주일 전 아침']];
function editEvent(ev, day) {
  const next = new Date(Math.min(Date.now() + 3600000, new Date().setHours(23, 0, 0, 0)));
  const d = ev ? structuredClone(ev) : { id: uid(), title: '', date: day || View.day, endDate: null, allDay: false, time: `${String(next.getHours()).padStart(2, '0')}:00`, repeat: 'none', color: COLORS[S.events.length % 7], alerts: [10, 60], memo: '', doneDates: [], exdates: [] };
  if (ev) d.endDate = ev.endDate || null;
  const title = h('input', { className: 'title', placeholder: '무슨 일정인가요?', maxLength: 80, value: d.title, 'aria-label': '일정 이름', oninput: e => { d.title = e.target.value; } });
  const when = h('div', { className: 'list' }), alerts = h('div', { className: 'blk sel-chips' });
  const drawWhen = () => when.replaceChildren(
    row('종일', toggle(d.allDay, v => { d.allDay = v; d.alerts = v ? [0] : [10, 60]; drawWhen(); drawAlerts(); }, '종일')),
    row(d.repeat === 'none' ? '시작' : '첫 날짜', h('div', { className: 'row' }, h('input', { type: 'date', value: d.date, 'aria-label': '시작 날짜', onchange: e => { if (e.target.value) { d.date = e.target.value; if (d.endDate && d.endDate < d.date) d.endDate = null; drawWhen(); } } }), !d.allDay && h('input', { type: 'time', value: d.time, 'aria-label': '시작 시간', oninput: e => { if (e.target.value) d.time = e.target.value; } }))),
    row('종료 날짜', h('input', { type: 'date', value: d.endDate || d.date, min: d.date, 'aria-label': '종료 날짜', onchange: e => { d.endDate = e.target.value > d.date ? e.target.value : null; } })),
    row('반복', h('select', { 'aria-label': '반복', onchange: e => { d.repeat = e.target.value; drawWhen(); } }, Object.entries(REPEAT).map(([v, t]) => h('option', { value: v, selected: d.repeat === v }, t)))),
    d.repeat !== 'none' && row('반복 종료', h('div', { className: 'row' }, h('input', { type: 'date', value: d.until || '', min: d.date, 'aria-label': '반복 종료 날짜', onchange: e => { d.until = e.target.value || null; } })), '비워 두면 계속 반복해요') || '');
  const drawAlerts = () => alerts.replaceChildren(...(d.allDay ? DAY_ALERTS : ALERTS).map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(d.alerts.includes(v)), onclick: e => { const on = d.alerts.includes(v); d.alerts = on ? d.alerts.filter(a => a !== v) : [...d.alerts, v]; e.currentTarget.setAttribute('aria-pressed', String(!on)); } }, t)));
  drawWhen(); drawAlerts();
  const submit = close => {
    d.title = d.title.trim(); if (!d.title) { title.focus(); toast('일정 이름을 적어주세요'); return; }
    if (d.endDate && d.endDate <= d.date) d.endDate = null;
    if (d.until && d.until < d.date) d.until = null;
    if (ev && (ev.date !== d.date || ev.repeat !== d.repeat)) d.doneDates = [];
    d.updatedAt = Date.now();
    if (ev) S.events[S.events.findIndex(x => x.id === d.id)] = d; else S.events.push(d);
    close(); save('events'); if (ev && d.repeat !== 'none') { renderGrid(); renderAgenda(); } else goDay(d.date);
    const now = Date.now(), st = Core.startTime(d, d.date);
    if (!ev && (st > now || d.date === Core.ymd(new Date()))) api.say(`${Core.message({ title: d.title, start: st, allDay: d.allDay }, now, S.settings.name)}\n${d.alerts.length ? '잊지 않게 알려줄게요!' : ''}`.trim());
  };
  const remove = one => { if (one) ev.exdates = [...(ev.exdates || []), day]; else S.events = S.events.filter(x => x.id !== ev.id); close(); eventsChanged(); toast('일정을 지웠어요'); };
  const close = openSheet({ title: ev ? '일정 편집' : '새 일정', left: ['취소'], right: [ev ? '저장' : '추가', submit], onEnter: submit, body: [
    h('div', { className: 'list' }, h('div', { className: 'it' }, title), h('div', { className: 'it' }, h('div', { className: 'sws', css: { gap: '12px' } }, COLORS.map((c, i) => h('button', { type: 'button', className: 'sw', css: { '--c': c }, 'aria-label': `색 ${i + 1}`, 'aria-pressed': String(d.color === c), onclick: e => { d.color = c; [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }))))),
    when, h('div', { className: 'gl' }, '알림'), h('div', { className: 'list' }, alerts),
    h('div', { className: 'gl' }, '메모'), h('div', { className: 'list' }, h('div', { className: 'it' }, h('textarea', { value: d.memo || '', maxLength: 1000, 'aria-label': '메모', placeholder: '준비물, 장소, 하고 싶은 말', oninput: e => { d.memo = e.target.value; } }))),
    ev && ev.repeat !== 'none' && h('button', { className: 'btn red', type: 'button', css: { 'margin-top': '14px' }, onclick: () => remove(true) }, `${dayLabel(day)}만 삭제`),
    ev && h('button', { className: 'btn red', type: 'button', css: { 'margin-top': '10px' }, onclick: () => remove(false) }, ev.repeat !== 'none' ? '반복 일정 모두 삭제' : '일정 삭제')
  ] });
  if (!ev) title.focus();
}
