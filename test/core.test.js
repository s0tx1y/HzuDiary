const test = require('node:test'), assert = require('node:assert');
const C = require('../src/core.js');
const at = (s, h = 0, m = 0) => { const d = C.parse(s); d.setHours(h, m); return d.getTime(); };
const ev = o => ({ id: 'a', title: '치과', date: '2026-12-30', time: '15:00', allDay: false, repeat: 'none', alerts: [0, 10, 60], updatedAt: 0, ...o });

test('반복: 매주 / 매월 말일 / 윤년', () => {
  assert(C.startsOn(ev({ repeat: 'weekly' }), '2027-01-06')); assert(!C.startsOn(ev({ repeat: 'weekly' }), '2027-01-07'));
  assert(C.startsOn(ev({ date: '2027-01-31', repeat: 'monthly' }), '2027-02-28')); assert(!C.startsOn(ev({ date: '2027-01-31', repeat: 'monthly' }), '2027-03-30'));
  assert(C.startsOn(ev({ date: '2024-02-29', repeat: 'yearly' }), '2027-02-28'));
  assert(!C.startsOn(ev({ repeat: 'daily', exdates: ['2026-12-31'] }), '2026-12-31'));
});
test('여러 날 일정', () => {
  const e = ev({ endDate: '2027-01-02' });
  assert.equal(C.occurrenceOn(e, '2027-01-02'), '2026-12-30'); assert.equal(C.occurrenceOn(e, '2027-01-03'), null);
});
test('알림: 제때 한 번, 밀린 것은 묶어서', () => {
  const fired = {}, e = [ev()];
  assert.equal(C.dueAlerts(e, at('2026-12-30', 13, 59), fired).length, 0);
  let d = C.dueAlerts(e, at('2026-12-30', 14, 0), fired); assert.equal(d.length, 1); d[0].keys.forEach(k => fired[k] = 1);
  assert.equal(C.dueAlerts(e, at('2026-12-30', 14, 1), fired).length, 0);
  d = C.dueAlerts(e, at('2026-12-30', 15, 5), fired); assert.equal(d.length, 1); assert.equal(d[0].keys.length, 2);
  assert.equal(C.dueAlerts(e, at('2026-12-30', 15, 11), fired).length, 0);
});
test('알림: 완료·저장 이전 시각 제외, 하루 전, 종일', () => {
  assert.equal(C.dueAlerts([ev({ doneDates: ['2026-12-30'] })], at('2026-12-30', 14), {}).length, 0);
  assert.equal(C.dueAlerts([ev({ alerts: [1440], updatedAt: at('2026-12-30', 9) })], at('2026-12-30', 9, 1), {}).length, 0);
  assert.equal(C.dueAlerts([ev({ alerts: [1440] })], at('2026-12-29', 15), {}).length, 1);
  assert.equal(C.dueAlerts([ev({ alerts: [0], allDay: true })], at('2026-12-30', 8, 59), {}).length, 0);
  assert.equal(C.dueAlerts([ev({ alerts: [0], allDay: true })], at('2026-12-30', 18), {}).length, 1);
});
test('문장', () => {
  const it = { title: '치과', start: at('2026-12-30', 15) };
  assert.equal(C.message(it, at('2026-12-30', 12)), '오늘 3시간 뒤에 ‘치과’ 일정이 있어요~');
  assert.equal(C.message(it, at('2026-12-29', 20)), '내일 오후 3시에 ‘치과’ 일정이 있어요~');
  assert.equal(C.message(it, at('2026-12-30', 15)), '지금 ‘치과’ 시간이에요!');
  assert.equal(C.message(it, at('2026-12-30', 12), '하늘'), '하늘님, 오늘 3시간 뒤에 ‘치과’ 일정이 있어요~'); assert.equal(C.call('선생님'), '선생님');
  assert.match(C.message(it, at('2026-12-30', 15, 20)), /20분 전에 시작/);
});
test('요약·조용한 시간·달력 칸', () => {
  const list = [ev(), ev({ id: 'b', title: '생일', allDay: true }), ev({ id: 'c', time: '09:00' })];
  assert.match(C.digest(list, at('2026-12-30', 12)), /3시간 뒤에 ‘치과’.*\n남은 일정은 모두 2개/);
  assert(C.inQuiet({ on: true, from: '22:00', to: '08:00' }, at('2026-12-30', 23))); assert(!C.inQuiet({ on: true, from: '22:00', to: '08:00' }, at('2026-12-30', 8)));
  const g = C.monthGrid(2026, 11, 0); assert.equal(g[0], '2026-11-29'); assert.equal(g.length, 35);
});

test('우사기 말투', () => {
  assert.equal(C.voice('rabbit', '안녕'), '안녕');
  assert.equal(C.voice('usagi', '안녕하세요!'), '우나!(안녕하세요!)');
  assert.equal(C.voice('usagi', '(미리 듣기)\n오늘 1시간 뒤에 ‘안녕 파티’ 일정이 있어요~'), '(미리 듣기)\n야하!(오늘 1시간 뒤에 ‘안녕 파티’ 일정이 있어요~)');
  assert.equal(C.voice('usagi', '지금 ‘수업’ 시간이에요!'), '끼야!!(지금 ‘수업’ 시간이에요!)');
});

test('공휴일과 대체공휴일', () => {
  const subs = y => Object.entries(C.holidays(y)).filter(([, n]) => n.includes('대체')).map(([d]) => d.slice(5)).sort();
  assert.deepEqual(subs(2024), ['02-12', '05-06']); assert.deepEqual(subs(2025), ['03-03', '05-06', '10-08']);
  assert.deepEqual(subs(2026), ['03-02', '05-25', '08-17', '10-05']); assert.deepEqual(subs(2028), ['10-05']);
  assert.deepEqual(subs(2027), ['02-09', '05-03', '07-19', '08-16', '10-04', '10-11', '12-27']);
  assert.equal(C.holidayOn('2027-02-07'), '설날'); assert.equal(C.holidayOn('2027-09-14'), '추석 연휴'); assert.equal(C.holidayOn('2028-01-27'), '설날');
  assert.equal(C.holidayOn('2025-05-05'), '어린이날 · 부처님오신날'); assert.equal(C.holidayOn('2025-07-17'), ''); assert.equal(C.holidayOn('2026-07-17'), '제헌절'); assert.equal(C.holidayOn('2026-12-30'), '');
});
test('백업 묶고 풀기', () => {
  const B = require('../src/backup.js'), f = '01234567-89ab-cdef-0123-456789abcdef.png', safe = n => /^[0-9a-f-]{36}\.\w{3,4}$/.test(n);
  const data = { events: [ev(), { id: 1 }], decor: { '2026-12': [{ id: 'x' }], bad: 3 }, captions: { a: 'b' }, diary: { '2026-12-30': { text: '좋은 날' }, x: 1 }, myStickers: [{ file: f }, { file: '../x' }], settings: { name: '하늘' } };
  const r = B.unpack(B.pack(data, { [f]: Buffer.from([1, 2, 3]), '../evil.png': Buffer.from([1]) }), safe);
  assert.equal(r.data.events.length, 1); assert.deepEqual(Object.keys(r.data.decor), ['2026-12']); assert.deepEqual(r.data.diary, { '2026-12-30': { text: '좋은 날' } }); assert.equal(r.data.myStickers.length, 1);
  assert.deepEqual(Object.keys(r.files), [f]); assert.deepEqual([...r.files[f]], [1, 2, 3]);
  assert.throws(() => B.unpack(Buffer.from('hello'), safe)); assert.throws(() => B.unpack(require('zlib').gzipSync('{"a":1}'), safe));
});
