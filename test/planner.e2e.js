// 앱을 임시 데이터 폴더로 실제 실행해 주요 흐름을 점검한다: npm run test:app [스크린샷 폴더]
const { _electron } = require('playwright-core'), assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const Core = require('../src/core.js'), root = path.join(__dirname, '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mongle-')), out = process.argv[2];
const read = () => JSON.parse(fs.readFileSync(path.join(dir, 'diary.json'), 'utf8')), wait = ms => new Promise(r => setTimeout(r, ms));
const errors = []; let win, pet, app;
const shot = async (n, p = win) => { if (out) await p.screenshot({ path: path.join(out, n + '.png'), timeout: 10000 }); };
const step = async (n, f) => { try { await f(); console.log('ok  ', n); } catch (e) { process.exitCode = 1; console.log('FAIL', n, '\n', e.message.slice(0, 600)); await shot('fail-' + n.replace(/\W+/g, '_')).catch(() => {}); await win.keyboard.press('Escape').catch(() => {}); } };
async function launch() {
  app = await _electron.launch({ args: [root, `--user-data-dir=${dir}`], cwd: root });
  for (let i = 0; i < 60 && app.windows().length < 3; i++) await wait(100);
  for (const p of app.windows()) { p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text())); await p.waitForLoadState(); p.setDefaultTimeout(2000); if (p.url().includes('pet.html')) pet = p; else if (!p.url().includes('menu.html')) win = p; }
  // 점검 중에도 컴퓨터를 쓸 수 있게, 점검용 창들은 실제 마우스를 받지 않는다 (playwright의 입력은 그대로 들어간다)
  await app.evaluate(({ ipcMain, BrowserWindow }) => { ipcMain.removeAllListeners('pet:hit'); BrowserWindow.getAllWindows().forEach(w => { w.setIgnoreMouseEvents(true); }); });
  await win.waitForSelector('.cell'); assert.equal(await app.evaluate(({ app }) => app.getPath('userData')), dir);
}
(async () => {
  const T = Core.ymd(new Date()), day = () => read().diary[T] || {}, tr = () => (read().captions || {})._track || {}, tick = () => wait(450);
  fs.writeFileSync(path.join(dir, 'diary.json'), JSON.stringify({ events: [{ id: 'a', title: '도서관', date: T, endDate: null, allDay: false, time: '14:00', repeat: 'none', color: '#5fb3dc', alerts: [], memo: '', doneDates: [], exdates: [] }, { id: 'b', title: '방학', date: T, endDate: null, allDay: true, time: '09:00', repeat: 'none', color: '#74c48a', alerts: [], memo: '', doneDates: [], exdates: [] }], settings: { v: 4, name: '혜주', onboarded: true, greet: false } }));
  await launch();
  const fits = async m => assert.deepEqual(await win.evaluate(() => [...document.querySelectorAll('.pscroll,.pc,.ht,.pday,#bar,.wx button,.tt>div>div')].filter(e => e.offsetWidth && e.scrollWidth > e.clientWidth + 1).map(e => e.className || e.id)), [], m);
  await step('하루: 기분, 날씨, 할 일, 물, 글', async () => {
    await win.click('#views >> text=하루'); await win.click('#planner .face'); await win.click('.moods >> text=설레'); await win.click('.wx >> text=눈'); for (const t of ['아침 산책', '방 정리', '편지 쓰기']) { await win.fill('#todo-new', t); await win.keyboard.press('Enter'); } await win.click('[aria-label="방 정리 완료"]'); await win.hover('.todo li >> nth=2'); await win.click('[aria-label="편지 쓰기 지우기"]'); await win.fill('.todo input >> nth=0', '저녁 산책'); await win.keyboard.press('Enter');
    await win.click('[aria-label="물 5잔"]'); await win.click('[aria-label="물 5잔"]'); await win.fill('[aria-label="고마운 순간"]', '따뜻한 차를 건네준 친구'); await win.fill('[aria-label="자유롭게 쓰기"]', '첫 줄\n둘째 줄'); await win.fill('[aria-label="9시 계획"]', '커피 한 잔'); await tick();
    const n = day(); assert.deepEqual([n.mood, n.weather, n.todos.map(t => [t.t, t.done]), n.water, n.thanks, n.memo, n.times], ['chi-heart', 'snowflake', [['저녁 산책', false], ['방 정리', true]], 4, '따뜻한 차를 건네준 친구', '첫 줄\n둘째 줄', { '09': '커피 한 잔' }]); assert.match(await win.textContent('#planner'), /14:00도서관/); assert.match(await win.textContent('.allday'), /방학/); await win.evaluate(() => { $('.pscroll').scrollTop = 0; }); await shot('d0-day');
  });
  await step('하루씩 넘기기, 일정 편집, 달력과 이어짐', async () => {
    await win.click('#next'); assert.equal(await win.evaluate(() => View.day), Core.addDays(T, 1)); assert.equal(await win.locator('.cups').count(), 0); await win.keyboard.press('PageUp'); assert.equal(await win.evaluate(() => View.day), T); await win.click('.tt .ev'); await win.fill('.title', '큰 도서관'); await win.click('.sheet header button:last-child'); await win.waitForFunction(() => /큰 도서관/.test($('.tt .ev').textContent));
    await win.click('#views >> text=달력'); assert.equal(await win.locator('.cell.now .mood').count(), 1); assert.equal(await win.evaluate(() => $('#planner').hidden && !$('#stage').inert), true); await win.click('[aria-label="기분 고르기"]'); await win.click('.moods >> text=신나'); await tick(); assert.equal(day().mood, 'chi-peace'); assert.equal(day().todos.length, 2);
  });
  await step('습관: 추가, 체크, 고치기, 지우기, 돌아보기', async () => {
    await win.click('#views >> text=습관'); await win.click('.ideas >> text=물 마시기'); await win.click('#habit-add'); await win.keyboard.type('피아노'); await win.keyboard.press('Enter'); await win.waitForFunction(() => document.querySelectorAll('.hn').length === 2);
    await win.evaluate(t => { const x = Planner.track(), l = Array.from({ length: 24 }, (_, i) => Core.addDays(t, -i)); S.captions._track = { ...x, done: { [x.habits[0].id]: l.slice(1).filter((_, i) => i % 5 !== 3), [x.habits[1].id]: l.slice(2).filter((_, i) => i % 3) } }; for (const [i, m] of ['chi-peace', 'chi-heart', 'chi-hachi-calm', 'chi-pillow'].entries()) S.diary[Core.addDays(t, -2 * i - 1)] = { mood: m }; save('captions'); save('diary'); Planner.render(); }, T);
    await win.click(`.hx[data-d="${T}"] >> nth=0`); assert.match(await win.textContent('.hn >> nth=0'), /4일째!/); assert.match(await win.textContent('.pdate'), /오늘 1 \/ 2/); await win.fill('.rv textarea >> nth=0', '눈 오는 날의 산책'); await tick(); assert(tr().done[tr().habits[0].id].includes(T)); assert.deepEqual(tr().review[T.slice(0, 7)], { good: '눈 오는 날의 산책' }); await win.evaluate(() => { document.activeElement.blur(); $('.pscroll').scrollTop = 0; }); await shot('d1-track');
    await win.click('[aria-label="피아노 고치기"]'); await win.click('text=습관과 체크한'); await tick(); assert.equal(tr().habits.length, 1); assert.equal(Object.keys(tr().done).length, 1); await win.click('.mm .now'); assert.equal(await win.evaluate(() => Planner.view()), 'day');
  });
  await step('작은 창, 큰 글씨, 어두운 테마, 이상한 값', async () => {
    for (const [w, h, ts] of [[940, 640, 1.18], [940, 640, .88], [1600, 900, 1.18]]) { await app.evaluate(({ BrowserWindow }, [w, h]) => BrowserWindow.getAllWindows().find(x => x.getTitle() === '혜주어리').setSize(w, h), [w, h]); await win.evaluate(ts => setS('textSize', ts, 'page'), ts); for (const v of ['day', 'track']) { await win.click(`#views [data-v=${v}]`); await wait(200); await fits(w + ' ' + ts + ' ' + v); if (w === 940 && ts > 1) await shot('d2-small-' + v); } }
    await win.evaluate(() => { setS('textSize', 1); setS('theme', 'dark', 'page'); Planner.show('track'); }); await wait(300); await shot('d3-dark'); await win.evaluate(() => Planner.show('cal')); await wait(200); await shot('d4-cal');
    assert.deepEqual(await win.evaluate(t => { S.diary[t] = { todos: 'x', times: [1], water: 99, memo: 5 }; S.captions._track = { habits: [{ name: 3 }, { id: 1, name: '<b>', color: 'red' }], done: [], review: 'x' }; Planner.show('day'); Planner.show('track'); return Planner.track().habits.map(x => [x.name, x.color]); }, T), [['<b>', '#f0837d']]);
  });
  if (errors.length) { process.exitCode = 1; console.log('콘솔 오류:', [...new Set(errors)]); }
  await app.close().catch(() => {}); fs.rmSync(dir, { recursive: true, force: true });
})().catch(e => { console.log(e); process.exit(1); });
