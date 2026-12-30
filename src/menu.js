/* 펫·트레이 우클릭 메뉴 */
const root = document.querySelector('#menu'), svg = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
const ITEMS = [
  ['open', '다이어리 열기', '<rect x="4" y="5" width="16" height="15" rx="4"/><path d="M4 10h16M9 3v4M15 3v4"/>'], ['add', '일정 추가', '<circle cx="12" cy="12" r="8.500"/><path d="M12 8.500v7M8.500 12h7"/>'], ['hear', '오늘 일정 듣기', '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>'], ['walk', '산책하기', '<ellipse cx="12" cy="16" rx="4.500" ry="3.500"/><path d="M6 11h.01M9.500 7h.01M14.500 7h.01M18 11h.01" stroke-width="3.500"/>'], null,
  ['pet', '바탕화면 아이콘', '<path d="M12 20C5 15 3.500 11.500 4 8.500 4.500 5 9 4 12 8c3-4 7.500-3 8 .5.5 3-1 6.500-8 11.500z"/>', 1], ['sound', '소리', '<path d="M4 10v4h4l5 4V6l-5 4zM16.500 9a4 4 0 0 1 0 6"/>', 1], ['anim', '애니메이션', '<path d="M12 4l1.800 5.200L19 11l-5.200 1.800L12 18l-1.800-5.200L5 11l5.200-1.800z"/>', 1], null,
  ['quit', '종료', '<path d="M12 4v8M7.500 7a7 7 0 1 0 9 0"/>']
];
function draw({ s, left, ox, oy, fresh }) {
  const t = Art.themeOf(s, new Date().getMonth() + 1), st = document.body.style;
  for (const k of ['sheet', 'fg', 'fg2', 'panel', 'ink', 'sub', 'accent']) st.setProperty('--' + k, t[k]);
  st.setProperty('--ox', ox); st.setProperty('--oy', oy); document.body.classList.toggle('still', !s.anim);
  const focus = document.activeElement?.dataset?.k, hd = document.createElement('div'); hd.className = 'hd'; hd.innerHTML = `<div class="p">${Art.pet(s.petKind, s)}</div><div><b></b><span></span></div>`;
  hd.querySelector('b').textContent = s.name ? `${Core.call(s.name)}, 안녕하세요!` : '안녕하세요!'; hd.querySelector('span').textContent = left ? `오늘 남은 일정 ${left}개` : '오늘 남은 일정이 없어요';
  root.replaceChildren(hd, ...ITEMS.filter(it => !(it && it[0] === 'walk' && s.petKind === 'icon')).map(it => {
    if (!it) return document.createElement('hr'); const [k, label, d, sw] = it, b = document.createElement('button');
    b.dataset.k = k; b.className = k; b.setAttribute('role', sw ? 'menuitemcheckbox' : 'menuitem'); if (sw) b.setAttribute('aria-checked', String(!!s[k]));
    b.disabled = (k === 'hear' && !s.pet) || (k === 'walk' && !(s.pet && s.anim)); b.innerHTML = `${svg(d)}<span>${label}</span>${sw ? '<i class="sw"></i>' : ''}`; b.onclick = () => api.menuDo(k); return b;
  }));
  if (fresh) { root.classList.remove('in'); void root.offsetWidth; root.classList.add('in'); } else if (focus) root.querySelector(`[data-k=${focus}]`)?.focus();
  api.menuSize(root.scrollHeight + 28);
}
// 처음 열 때부터 높이를 맞게 재도록 글꼴을 미리 불러온다
for (const w of [400, 500, 700]) document.fonts.load(`${w} 14px Pretendard`, '가a');
api.onMenu(draw);
addEventListener('keydown', e => {
  if (e.key === 'Escape') return api.menuDo('close'); const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!step) return; e.preventDefault();
  const all = [...root.querySelectorAll('button:not(:disabled)')], i = all.indexOf(document.activeElement); all[i < 0 ? (step > 0 ? 0 : all.length - 1) : (i + step + all.length) % all.length].focus();
});
addEventListener('contextmenu', e => e.preventDefault());
