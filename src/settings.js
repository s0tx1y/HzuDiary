/* 설정창 */
function setS(k, v, how) {
  S.settings[k] = v; save('settings'); applyTheme();
  if (how === 'page') { layout(); renderPage(); if (document.body.classList.contains('deco')) Decor.drawer(); }
}
/** 고른 아이콘을 PNG로 그려 창·트레이·바로가기에 쓰도록 넘긴다 */
async function syncIcon() {
  const s = S.settings; if (s.icon === 'pink') return api.setIcon(null);
  try { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Art.appIcon(s.icon, s.iconImg).replace('<svg ', '<svg width="256" height="256" ')); await im.decode(); api.setIcon(square(im)); } catch (e) { toast('아이콘을 바꾸지 못했어요'); }
}
/** 가운데를 정사각형으로 잘라 256px PNG 데이터 주소로 만든다 */
function square(im) {
  const c = h('canvas', { width: 256, height: 256 }), w = im.naturalWidth || 256, t = im.naturalHeight || 256, k = Math.min(w, t), g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(im, (w - k) / 2, (t - k) / 2, k, k, 0, 0, 256, 256); return c.toDataURL('image/png');
}
async function ownIcon(file) {
  if (!file) return false; const url = URL.createObjectURL(file);
  try { const im = new Image(); im.src = url; await im.decode(); S.settings.iconImg = square(im); setIconTo('mine'); return true; } catch { toast('이 이미지는 열 수 없어요. PNG나 JPG를 골라주세요'); return false; } finally { URL.revokeObjectURL(url); }
}
function setIconTo(k) { setS('icon', k); syncIcon(); }
async function backup() { const r = await api.backup(); backup.count = (backup.count || 0) + 1; if (r) toast(r.error || '백업 파일을 저장했어요'); } // count: 튜토리얼이 저장 창이 닫힌 것을 안다
async function restore() {
  const r = await api.openBackup(); if (!r) return; if (r.error) { toast(r.error); return; }
  const at = new Date(r.at);
  const line = (t, n) => row(t, h('span', {}, n));
  openSheet({ title: '백업에서 되돌리기', left: ['취소'], body: [
    h('div', { className: 'list' }, line('백업한 날', isNaN(at) ? '알 수 없음' : `${at.getFullYear()}년 ${at.getMonth() + 1}월 ${at.getDate()}일 ${Core.clock(at.getTime())}`), line('일정', `${r.events}개`), line('꾸민 달', `${r.months}개`), line('하루 기록', `${r.diary}개`), line('내 스티커', `${r.stickers}개`)),
    h('p', { className: 'warn', css: { 'margin-top': '14px' } }, '지금 앱에 있는 내용이 모두 이 백업으로 바뀌어요. 바꾸기 전에 지금 내용도 자동으로 따로 저장해 둬요.'),
    h('button', { type: 'button', className: 'btn pri', id: 'restore-go', onclick: async e => { e.currentTarget.disabled = true; const b = e.currentTarget, x = await api.applyBackup(); if (x && x.error) { b.disabled = false; toast(x.error); } } }, '이 백업으로 바꾸기')] });
}
function openSettings() {
  const body = h('div'), s = S.settings, sect = (t, ...k) => [h('div', { className: 'gl' }, t), h('div', { className: 'list' }, k)];
  const pick = (cls, items, val, on) => h('div', { className: `blk ${cls}` }, items.map(([v, kids]) => h('button', { type: 'button', 'aria-pressed': String(v === val), onclick: e => { [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); on(v); } }, kids)));
  const opts = (list, val, on, label) => h('select', { 'aria-label': label, onchange: e => on(list.find(o => String(o[0]) === e.target.value)[0]) }, list.map(([v, t]) => h('option', { value: String(v), selected: v === val }, t)));
  const draw = () => {
    const y = body.parentNode ? body.parentNode.scrollTop : 0;
    const col = (k, t) => row(t, h('input', { type: 'color', value: s.custom[k], 'aria-label': t, oninput: e => { s.custom = { ...s.custom, [k]: e.target.value }; setS('custom', s.custom, 'page'); } }));
    body.replaceChildren(...[
      ...sect('나', row('이름', h('input', { type: 'text', value: s.name, maxLength: 12, 'aria-label': '이름', placeholder: '뭐라고 불러드릴까요?', css: { 'text-align': 'right' }, onchange: e => { const v = e.target.value.trim(); if (!v) { e.target.value = s.name; toast('이름을 한 글자 이상 적어주세요'); return; } setS('name', v); renderAgenda(); api.say(`이제 ${Core.call(v)}이라고 부를게요!`); } }))),
      ...sect('테마', pick('themes', [['auto', [h('span', { className: 'th quad' }, ['winter', 'spring', 'ocean', 'autumn'].map(k => h('b', { css: { background: `linear-gradient(${Art.THEMES[k].a} 40%,${Art.THEMES[k].panel} 40%)` } }))), '사계절 자동']], ...Object.entries(Art.THEMES).map(([id, t]) => { const c = id === 'custom' ? s.custom : t; return [id, [h('span', { className: 'th', css: { '--p': t.paper, '--a': c.a, '--b': c.b, '--bt': c.bottom, '--pn': c.panel, '--ac': c.accent } }, h('i'), h('u')), t.name]]; })], s.theme, v => { setS('theme', v, 'page'); draw(); }),
        s.theme === 'auto' && h('p', { className: 'blk hint', css: { margin: 0, 'padding-top': 0 } }, '12~2월 겨울, 3~5월 봄, 6~8월 여름, 9~11월 가을로 바뀌어요'), s.theme === 'custom' && [col('accent', '강조색'), col('panel', '왼쪽 면'), col('a', '차양 줄무늬'), col('b', '차양 바탕'), col('bottom', '아래 종이')]),
      ...sect('화면', row('화면 비율', seg([['16:10', '16:10'], ['16:9', '16:9'], ['4:3', '4:3'], ['fill', '창에 맞춤']], s.ratio, v => setS('ratio', v, 'page'))),
        row('한 주의 시작', seg([[0, '일요일'], [1, '월요일']], s.weekStart, v => setS('weekStart', v, 'page'))),
        row('공휴일 표시', toggle(s.holidays, v => setS('holidays', v, 'page'), '공휴일 표시'), '대체공휴일도 함께 나와요. 새로 정해지는 임시공휴일은 나오지 않아요'), row('달력 글꼴', fontSelect(s.font, v => { setS('font', v); draw(); })), row('글자 크기', seg([[.88, '작게'], [1, '보통'], [1.18, '크게']], s.textSize, v => setS('textSize', v, 'page')))),
      ...sect('움직임과 소리', row('애니메이션', toggle(s.anim, v => setS('anim', v), '애니메이션'), '화면 전환, 스티커, 말풍선의 움직임'),
        row('소리', toggle(s.sound, v => { setS('sound', v); draw(); }, '소리')),
        s.sound && row('음량', range(0, 1, .01, s.volume, v => { s.volume = v; }, '음량', () => { setS('volume', s.volume); Chime.play(s.chime, s.volume); })),
        s.sound && row('알림음', opts(Object.entries(Chime.SETS).map(([k, v]) => [k, v[0]]), s.chime, v => { setS('chime', v); Chime.play(v, s.volume); }, '알림음'))),
      ...sect('알림', row('오늘 일정 다시 알려주기', opts([[0, '안 함'], [30, '30분마다'], [60, '1시간마다'], [120, '2시간마다'], [180, '3시간마다']], s.nudge, v => setS('nudge', v), '다시 알려주기 간격'), '다음 일정까지 몇 시간 남았는지 작게 말해줘요'),
        row('켤 때 오늘 일정 요약', toggle(s.greet, v => setS('greet', v), '켤 때 요약')), row('Windows 알림도 받기', toggle(s.notify, v => setS('notify', v), 'Windows 알림')),
        row('조용한 시간', toggle(s.quiet.on, v => { setS('quiet', { ...s.quiet, on: v }); draw(); }, '조용한 시간'), '소리와 반복 안내를 쉬어요. 일정 알림은 말풍선으로 떠요'),
        s.quiet.on && row('시간대', h('div', { className: 'row' }, ['from', 'to'].map((k, i) => h('input', { type: 'time', value: s.quiet[k], 'aria-label': i ? '끝' : '시작', onchange: e => { if (e.target.value) setS('quiet', { ...s.quiet, [k]: e.target.value }); } })))),
        h('div', { className: 'it' }, h('button', { type: 'button', className: 'btn', id: 'try-alert', onclick: () => api.testAlert() }, '알림 미리 보기'))),
      ...sect('앱 아이콘', pick('pets icons', [...Object.entries(Art.ICONS).map(([k, v]) => [k, [h('div', { html: Art.appIcon(k) }), v[0]]]), s.iconImg && ['mine', [h('div', { html: Art.appIcon('mine', s.iconImg) }), '내 이미지']]].filter(Boolean), s.icon, v => { setIconTo(v); draw(); }),
        row('내 이미지로 만들기', [h('input', { type: 'file', id: 'icon-file', accept: 'image/png,image/jpeg,image/webp,image/svg+xml', hidden: true, onchange: async e => { const f = e.target.files[0]; e.target.value = ''; if (await ownIcon(f)) draw(); } }), h('button', { type: 'button', className: 'btn mini', onclick: () => $('#icon-file').click() }, '고르기')], '가운데가 정사각형으로 잘려요')),
      ...sect('바탕화면 아이콘', row('보이기', toggle(s.pet, v => { setS('pet', v); draw(); }, '바탕화면 아이콘 보이기'), s.pet ? '끌어서 옮기고, 한 번 누르면 오늘 일정을 말해요' : '꺼 두면 Windows 알림으로 알려드려요'),
        s.pet && [pick('pets', Object.entries(Art.PETS).map(([k, v]) => [k, [h('div', { html: Art.pet(k, s) }), v[0]]]), s.petKind, v => { setS('petKind', v); draw(); }),
          row('크기', seg([[.75, '작게'], [1, '보통'], [1.35, '크게']], s.petSize, v => setS('petSize', v))), s.petKind !== 'icon' && row('돌아다니기', toggle(s.petWalk, v => setS('petWalk', v), '돌아다니기'))]),
      ...sect('백업', row('백업 파일 만들기', h('button', { type: 'button', className: 'btn mini', id: 'backup', onclick: backup }, '저장'), '일정, 꾸미기, 하루 기록, 내 스티커를 모두 담아요'), row('백업에서 되돌리기', h('button', { type: 'button', className: 'btn mini', id: 'restore', onclick: restore }, '불러오기'), '파일을 고르면 내용을 먼저 보여드려요')),
      ...sect('일반', row('컴퓨터 켤 때 자동 실행', toggle(s.autoStart, v => setS('autoStart', v), '자동 실행'), '설치한 앱에서 동작해요'), h('div', { className: 'it' }, h('button', { type: 'button', className: 'btn', onclick: () => Guide.tutorial() }, '튜토리얼 다시 하기')))
    ].flat(3).filter(Boolean));
    if (body.parentNode) body.parentNode.scrollTop = y;
  };
  draw(); openSheet({ title: '설정', wide: true, right: ['완료'], body });
}
