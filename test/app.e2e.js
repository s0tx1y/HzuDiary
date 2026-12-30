// 앱을 임시 데이터 폴더로 실제 실행해 주요 흐름을 점검한다: npm run test:app [스크린샷 폴더]
const { _electron } = require('playwright-core'), assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const Core = require('../src/core.js'), root = path.join(__dirname, '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mongle-')), out = process.argv[2];
const read = () => JSON.parse(fs.readFileSync(path.join(dir, 'diary.json'), 'utf8')), wait = ms => new Promise(r => setTimeout(r, ms));
const errors = []; let win, pet, app;
const shot = async (n, p = win) => { if (out) await p.screenshot({ path: path.join(out, n + '.png') }); };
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
  await launch(); await shot('0-hello');
  const lit = s => win.waitForFunction(t => document.querySelector('.coach p')?.textContent.includes(t), s, { timeout: 5000 });
  await step('첫 만남에서 이름 정하기', async () => {
    const vis = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(w => w.getTitle() === '혜주어리 펫').isVisible()); assert.equal(vis, false);
    await win.click('.say-box p'); await win.click('text=반가워!'); await win.click('.say-box p'); await win.click('text=이렇게 불러줘'); await win.waitForSelector('input.shake'); await win.fill('.say-acts input', '하늘'); await wait(500); await shot('0-name'); await win.keyboard.press('Enter');
    await win.click('.say-box p'); await win.click('text=응, 좋아!'); await win.click('.say-box p'); await win.click('text=해볼래!'); await wait(400); const s = read().settings; assert.deepEqual([s.name, s.onboarded, s.theme], ['하늘', true, 'auto']);
  });
  await step('튜토리얼 따라 하기', async () => {
    await lit('+ 버튼'); await wait(400); await shot('t1'); await win.mouse.click(300, 400); await win.keyboard.press('PageDown'); assert.equal(await win.evaluate(() => View.month), new Date().getMonth());
    await win.click('#add'); await lit('이름을 적어'); await wait(400); await shot('t2'); await win.keyboard.press('Escape'); assert.equal(await win.locator('.sheet').count(), 1); await win.keyboard.type('산책하기'); await win.keyboard.press('Enter');
    await lit('언제 알려'); await win.click('text=30분 전'); await lit('추가'); await wait(400); await shot('t4'); await win.click('.sheet header button:last-child'); await lit('동그라미'); await win.click('.tick'); await lit('꾸미기'); await win.click('#deco');
    await lit('붙여보세요'); await wait(500); await shot('t7'); await win.click('#drawer .stk button >> nth=1'); await lit('끌어서'); await wait(500); await shot('t8'); const b = await win.locator('.obj').boundingBox(); await win.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await win.mouse.down(); await win.mouse.move(b.x + 120, b.y + 130, { steps: 5 }); await win.mouse.up();
    await lit('마스킹'); await win.click('.seg >> text=글씨'); await lit('완료'); await win.click('#drawer .top .txt'); await lit('마지막'); await win.click('#gear'); await lit('미리 보기'); await wait(500); await shot('t12'); await win.click('#try-alert'); await pet.waitForSelector('#bubble.alert'); assert.match(await pet.textContent('#bubble p'), /하늘님, /);
    await lit('잘했어요'); await wait(300); await shot('t13'); await win.click('text=연습한 것 지우기'); await wait(400); const d = read(); assert.equal(d.events.length, 0); assert.equal(Object.values(d.decor).flat().length, 0); await pet.evaluate(() => { while (cur) next(); });
  });
  await step('사계절 자동 테마', async () => {
    const seen = await win.evaluate(() => Array.from({ length: 12 }, (_, m) => { go(2027, m); const t = theme(); return { snow: 'winter', petal: 'spring', bubble: 'ocean', leaf: 'autumn' }[t.bits]; }));
    const pan = await win.evaluate(() => [2, 3, 4].map(m => { go(2027, m); return getComputedStyle(document.documentElement).getPropertyValue('--panel').trim(); })); assert.equal(new Set(pan).size, 3);
    assert.deepEqual(seen, ['winter', 'winter', 'spring', 'spring', 'spring', 'ocean', 'ocean', 'ocean', 'autumn', 'autumn', 'autumn', 'winter']);
    for (const m of [2, 3, 4, 7, 9]) { await win.evaluate(x => go(2027, x), m); await wait(450); await shot('m' + (m + 1)); } await win.click('#today'); await wait(400); await shot('1-empty');
  });
  await step('설정에서 이름 바꾸기', async () => { await win.click('#gear'); await wait(400); await shot('s-top'); await win.fill('[aria-label=이름]', '혜주'); await win.keyboard.press('Tab'); await win.click('.sheet header button:last-child'); await wait(400); assert.equal(read().settings.name, '혜주'); });
  await step('이 달의 문구 바꾸기 (꾸미기 모드 포함)', async () => {
    await win.click('#deco'); await wait(450); await win.click('.cap'); await win.keyboard.press('Control+a'); await win.keyboard.type('나의 겨울'); await win.selectOption('.cap-pop select', 'Jua'); await win.click('.cap-pop [aria-label="#4a9fd4"]'); await wait(450); await shot('cap');
    const c = read().captions, k = Core.ymd(new Date()).slice(0, 7); assert.equal(c[k], '나의 겨울'); assert.deepEqual([c._style.font, c._style.color], ['Jua', '#4a9fd4']); await win.keyboard.press('Escape'); assert.equal(await win.locator('.cap-pop').count(), 0); await win.click('.top .txt'); await wait(400);
  });
  await step('이 달의 캐릭터 바꾸기', async () => {
    const k = Core.ymd(new Date()).slice(0, 7), pic = async () => { await wait(400); return read().captions._pic; }, hero = () => win.evaluate(() => $('.mascot').innerHTML), h0 = await hero();
    await win.click('.mas'); await win.click('[aria-label="rabbit 캐릭터"]'); assert.deepEqual(await pic(), { [k]: 'p:rabbit' }); assert.notEqual(await hero(), h0); await shot('hero');
    await win.click('[aria-label="모든 달에 쓰기"]'); await win.keyboard.press('Escape'); const other = await win.evaluate(() => { go(View.year, View.month + 1); return $('.mascot').innerHTML; }); assert(other.includes('g-rab')); await win.click('#today');
    await win.click('#deco'); await wait(450); await win.click('.mas'); await win.setInputFiles('#hero-file', path.join(root, 'build/icon.png')); await win.waitForSelector('.mascot image', { state: 'attached' }); const file = S => S.all.slice(2); const p = await pic(); assert.match(p.all, /^f:/); assert(fs.existsSync(path.join(dir, 'stickers', file(p)))); await wait(300); await shot('hero-mine');
    assert.equal(await win.locator('.obj').count(), 0); await win.evaluate(() => { document.querySelector('.hc img').closest('button'); }); await win.click('.cap-pop >> text=처음 캐릭터로'); assert.deepEqual(await pic(), {}); assert.equal(await hero(), h0);
    await win.click('.cap-pop >> text=스티커 삭제하기'); assert.deepEqual(await pic(), { [k]: 'none' }); assert.equal(await hero(), ''); await shot('hero-none'); await win.keyboard.press('Escape'); await win.click('.mas'); await win.click('.cap-pop >> text=처음 캐릭터로'); assert.equal(await hero(), h0); await wait(400);
    await win.keyboard.press('Escape'); await win.click('.seg >> text=내 스티커'); await win.click('[aria-label="목록에서 삭제"]'); await wait(400); assert.equal(fs.readdirSync(path.join(dir, 'stickers')).length, 0); await win.click('#drawer .top .txt'); await wait(400);
  });
  await step('먼작귀 스티커 38개', async () => {
    const n0 = await win.evaluate(() => (S.decor[monthKey()] || []).length); await win.click('#deco'); await wait(450); await win.click('.seg >> text=스티커'); await wait(200);
    const n = await win.evaluate(async () => (await Promise.all([...document.querySelectorAll('#drawer .stk image')].map(async i => { const m = new Image(); m.src = i.href.baseVal; await m.decode(); return m.naturalWidth > 0; }))).filter(Boolean).length); assert.equal(n, 38); assert.deepEqual(await win.evaluate(() => Art.CATS.slice(0, 4).map(([k, v]) => k + v.length)), ['하치와레9', '치이카와3', '우사기21', '모몽가5']);
    await win.click('[aria-label="chi-santa 스티커"]'); await wait(400); assert.equal(await win.evaluate(() => S.decor[monthKey()].at(-1).src), 'chi-santa'); await shot('chi'); await win.keyboard.press('Control+z'); await wait(400); assert.equal(await win.evaluate(() => (S.decor[monthKey()] || []).length), n0);
    await win.click('.mas'); await win.click('[aria-label="chi-cocoa 그림"]'); await wait(300); await shot('chi-hero'); await win.click('.cap-pop >> text=처음 캐릭터로'); await win.keyboard.press('Escape'); await win.click('.seg >> text=글씨'); await win.click('#drawer .top .txt'); await wait(400);
  });
  await step('배경 바꾸기', async () => {
    const k = Core.ymd(new Date()).slice(0, 7), bg = async () => { await wait(400); return read().captions._bg; }, v = n => win.evaluate(x => getComputedStyle(document.documentElement).getPropertyValue(x).trim(), n), p0 = await v('--panel');
    await win.click('#deco'); await wait(450); await win.click('.seg >> text=배경'); await win.click('[aria-label="왼쪽 배경 #e6f3fb"]'); await win.click('[aria-label="왼쪽 배경 물방울"]'); await win.click('[aria-label="달력 배경 모눈"]'); await win.click('[aria-label="장식 하트"]');
    assert.deepEqual(await bg(), { [k]: { panel: '#e6f3fb', panelPat: 'dot', paperPat: 'grid', float: 'heart' } }); assert.equal(await v('--panel'), '#e6f3fb'); await shot('bg1');
    await win.setInputFiles('#bg-paper', path.join(root, 'build/icon.png')); await win.waitForSelector('.bgw .bgl', { state: 'attached' }); await win.click('[aria-label="배경 모든 달에 쓰기"]'); assert((await bg()).all.paperImg); await shot('bg2');
    await win.click('[aria-label="달력 배경 이미지 빼기"]'); await win.click('[aria-label="달력 배경 #2b2d40"]'); assert.equal(await v('--ink'), '#f4f2f7'); await wait(300); await shot('bg3'); await win.click('text=처음 배경으로'); assert.deepEqual(await bg(), {}); assert.equal(await v('--panel'), p0);
    await win.click('.seg >> text=내 스티커'); await win.click('[aria-label="목록에서 삭제"]'); await wait(400); assert.equal(fs.readdirSync(path.join(dir, 'stickers')).length, 0); await win.click('.seg >> text=글씨'); await win.click('#drawer .top .txt'); await wait(400);
  });
  await step('우클릭 메뉴', async () => {
    const mw = app.windows().find(p => p.url().includes('menu.html')), shown = () => app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows().find(w => w.getTitle() === '혜주어리 메뉴'); return [w.isVisible(), w.getBounds().height]; });
    await pet.evaluate(() => api.petMenu()); await wait(500); let [v, hh] = await shown(); assert(v); assert(Math.abs(await mw.evaluate(() => document.querySelector('#menu').scrollHeight + 28) - hh) <= 1, '메뉴 높이'); // 화면 배율에 따라 1px 반올림
    await shot('menu', mw);
    await mw.click('[data-k=sound]'); await mw.waitForSelector('[data-k=sound][aria-checked=false]'); await wait(400); assert.equal(read().settings.sound, false); assert.equal(await win.evaluate(() => S.settings.sound), false); await mw.click('[data-k=sound]');
    await mw.click('[data-k=add]'); await win.waitForSelector('.sheet .title'); assert.equal((await shown())[0], false); await win.keyboard.press('Escape');
  });
  if (out) { // 새 스티커와 마스코트를 한 장에 모아 본다
    const board = (n, html) => win.evaluate(([x]) => { const b = document.createElement('div'); b.id = 'sheet0'; b.style.cssText = 'position:fixed;inset:0;z-index:99;background:#f3ece6;display:flex;flex-wrap:wrap;gap:12px;padding:16px;align-content:flex-start'; if (x) for (const k in Art.PETS) { const d = document.createElement('div'); d.style.width = '300px'; d.innerHTML = Art.pet(k); b.append(d); } else for (const [, ids] of Art.CATS.slice(0, 5)) for (const id of ids) { const s = Art.size(id), d = document.createElement('div'); d.style.cssText = 'width:' + s.w * .82 + 'px;height:' + s.h * .82 + 'px'; d.innerHTML = Art.sticker(id); b.append(d); } document.body.append(b); }, [html]).then(() => wait(700)).then(() => shot(n)).then(() => win.evaluate(() => document.querySelector('#sheet0').remove()));
    await board('stickers', false); await board('pets', true);
  }
  const now = new Date(), today = Core.ymd(now), soon = new Date(Date.now() + 9 * 60000), sameDay = Core.ymd(soon) === today;
  await step('일어나서 걷고 다시 앉기', async () => {
    await win.evaluate(() => setS('petWalk', false)); await pet.waitForFunction(() => !document.body.classList.contains('up'), null, { timeout: 13000 }); await wait(400); // 저절로 하는 산책과 겹치지 않게
    const x = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(w => w.getTitle() === '혜주어리 펫').getBounds().x), has = c => pet.evaluate(k => document.body.classList.contains(k), c);
    assert.equal(await pet.evaluate(() => Object.keys(Art.PETS).join()), 'usagi,cat,bear,rabbit'); await pet.evaluate(() => { queue = []; while (cur) next(); }); const x0 = await x(); await shot('w0-sit', pet);
    await pet.evaluate(() => api.menuDo('walk')); await wait(550); assert(await has('up')); assert(Math.abs(await x() - x0) < 2, '일어서기 전에 움직임'); await shot('w1-up', pet);
    await pet.waitForSelector('body.walk', { state: 'attached' }); for (let i = 2; i < 6; i++) { await wait(170); await shot('w' + i + '-walk', pet); } assert(Math.abs(await x() - x0) > 10, '걷지 않음');
    await pet.waitForFunction(() => !document.body.classList.contains('up'), null, { timeout: 13000 }); assert(Math.abs(await x() - x0) >= 80); await wait(450); await shot('w6-end', pet);
  });
  await step('우사기: 정면·걷기·말투', async () => {
    await win.evaluate(() => setS('petKind', 'usagi')); await wait(500); await pet.evaluate(() => { queue = []; while (cur) next(); });
    const ok = await pet.evaluate(async () => (await Promise.all([...document.querySelectorAll('#pet image')].map(async i => { const m = new Image(); m.src = i.href.baseVal; await m.decode(); return m.naturalWidth > 0; }))).filter(Boolean).length); assert.equal(ok, 10); const seen = () => pet.evaluate(() => ['.lie', '.stand'].map(q => getComputedStyle(document.querySelector(q)).opacity).join()); assert.equal(await seen(), '1,0');
    await pet.evaluate(() => api.petClick()); await pet.waitForSelector('#bubble:not([hidden])'); assert.match(await pet.locator('#bubble p').textContent(), /^푸루루~\(혜주님, .*\)$/); await wait(1500); await shot('u0-say', pet);
    await pet.evaluate(() => api.menuDo('walk')); await pet.waitForSelector('body.walk', { state: 'attached', timeout: 4000 }); await wait(300); assert.equal(await seen(), '0,1'); await shot('u1-walk', pet);
    await pet.waitForFunction(() => !document.body.classList.contains('up'), null, { timeout: 13000 }); await win.click('#gear'); await wait(400); await win.locator('.pets').scrollIntoViewIfNeeded().catch(() => {}); await wait(200); await shot('u2-set'); await win.keyboard.press('Escape'); await win.evaluate(() => { setS('petKind', 'rabbit'); setS('petWalk', true); }); await wait(400);
  });
  await step('일정 추가', async () => {
    await win.click('#add'); await win.fill('.title', '치과 예약'); await win.fill('input[type=date]', Core.ymd(soon));
    await win.fill('input[type=time]', `${String(soon.getHours()).padStart(2, '0')}:${String(soon.getMinutes()).padStart(2, '0')}`); await shot('2-editor');
    await win.click('text=5분 전'); await win.click('.sheet header button:last-child'); await win.waitForSelector('.chip'); await wait(500); assert.equal(read().events[0].title, '치과 예약');
  });
  await step('펫이 새 일정을 말함', async () => { await pet.waitForFunction(() => /치과 예약/.test(document.querySelector('#bubble p').textContent)); if (sameDay) assert.match(await pet.textContent('#bubble p'), /혜주님, 오늘 \d+분 뒤에 ‘치과 예약’ 일정이 있어요/); await shot('3-pet', pet); });
  await step('실제 알림과 다시 알림', async () => {
    // 저장 시각을 과거로 돌려 "10분 전" 알림이 울릴 차례로 만든다
    await win.evaluate(() => { S.events[0].updatedAt = 0; save('events'); }); await pet.waitForSelector('#bubble.alert'); await shot('4-pet-alert', pet); await wait(600);
    assert(Object.keys(read().fired).length >= 1); await pet.evaluate(() => document.querySelector('#later').click()); await wait(500); assert.equal(read().snoozes.length, 1);
  });
  await step('펫 클릭과 주기 안내', async () => {
    await pet.evaluate(() => { while (cur) next(); }); const b = await pet.locator('#pet').boundingBox(); await pet.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await pet.waitForFunction(() => !document.querySelector('#bubble').hidden); assert.match(await pet.textContent('#bubble p'), /치과 예약/); await wait(400); assert(read().settings.petPos);
    await pet.evaluate(() => next()); await win.evaluate(() => { S.settings.quiet.on = false; S.settings.nudge = .001; save('settings'); }); await wait(150); await win.evaluate(() => save('events')); await pet.waitForFunction(() => cur && cur.kind === 'nudge'); await win.evaluate(() => { S.settings.nudge = 60; save('settings'); });
  });
  await step('완료 표시와 반복 일정', async () => {
    await win.click('.tick'); await win.waitForSelector('.chip.done'); await win.click('.tick');
    await win.click('#add'); await win.fill('.title', '물 마시기'); await win.click('[aria-label=종일]'); await win.selectOption('[aria-label=반복]', 'daily'); await win.keyboard.press('Escape');
    await win.click('#add'); await win.fill('.title', '운동'); await win.click('[aria-label=종일]'); await win.selectOption('[aria-label=반복]', 'daily'); await win.click('.sheet header button:last-child');
    await win.click('#next'); assert(await win.locator('.chip', { hasText: '운동' }).count() >= 28); await win.click('#today');
  });
  await step('스티커 추가·이동·자석·되돌리기', async () => {
    await win.click('#deco'); await wait(500); await win.click('.seg >> text=스티커'); await wait(300); await shot('5-stickers'); await win.click('[aria-label="cat 스티커"]'); await win.click('[aria-label="blossom 스티커"]');
    const o = win.locator('.obj').last(), b = await o.boundingBox(), p = await win.locator('#page').boundingBox();
    await win.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await win.mouse.down(); await win.mouse.move(p.x + p.width / 2 + 40, p.y + p.height / 2 + 40, { steps: 5 }); await win.mouse.move(p.x + p.width / 2 + 3, p.y + p.height / 2 + 3, { steps: 4 });
    assert.equal(await win.locator('.guide').count(), 2); await shot('5-snap'); await win.mouse.up();
    let d = await win.evaluate(() => S.decor[monthKey()][1]); assert(Math.abs(d.x - .5) < 1e-6 && Math.abs(d.y - .5) < 1e-6, JSON.stringify(d));
    await win.keyboard.press('Control+z'); d = await win.evaluate(() => S.decor[monthKey()][1]); assert(Math.abs(d.x - .5) > .01); await win.keyboard.press('Control+y'); assert.equal(await win.evaluate(() => S.decor[monthKey()][1].x), .5);
  });
  await step('크기·회전 손잡이', async () => {
    const o = win.locator('.obj').last(); await o.click(); const w0 = (await o.boundingBox()).width, g = await win.locator('.h.se').boundingBox();
    await win.mouse.move(g.x + 5, g.y + 5); await win.mouse.down(); await win.mouse.move(g.x + 65, g.y + 65, { steps: 4 }); await win.mouse.up(); assert((await o.boundingBox()).width > w0 + 40);
    const r = await win.locator('.h.rot').boundingBox(); await win.mouse.move(r.x + 5, r.y + 5); await win.mouse.down(); await win.mouse.move(r.x + 60, r.y + 40, { steps: 4 }); await win.mouse.up(); assert(await win.evaluate(() => S.decor[monthKey()][1].rot) !== 0);
    await win.click('text=칸에 맞춤'); await win.click('text=살랑');
  });
  await step('글상자와 서식', async () => {
    await win.click('.seg >> text=글씨'); await win.click('text=손글씨 제목'); await win.keyboard.type('메리 크리스마스!'); await win.keyboard.press('Escape');
    await win.selectOption('#insp select', 'Nanum Pen Script'); await win.fill('#insp input[type=number]', '70'); await win.keyboard.press('Tab'); await win.click('[aria-label=밑줄]'); await win.click('#insp [aria-label="#ffd3d0"]');
    const t = await win.evaluate(() => S.decor[monthKey()].at(-1)); assert.deepEqual([t.text, t.font, t.size, t.under, t.hl], ['메리 크리스마스!', 'Nanum Pen Script', 70, true, '#ffd3d0']); assert.equal(await win.locator('.dl.over .obj.text').count(), 1); await win.click('text=달력 뒤로'); assert.equal(await win.locator('.dl.under .obj.text').count(), 1); await win.click('text=달력 뒤로'); await shot('6-text');
  });
  await step('테이프와 커스텀 스티커', async () => {
    await win.click('.seg >> text=테이프'); await win.click('[aria-label="테이프 gGreen"]'); await win.click('.seg >> text=내 스티커');
    await win.setInputFiles('#file', path.join(root, 'build/icon.png')); await win.waitForSelector('.obj.image img'); assert(await win.evaluate(() => document.querySelector('.obj.image img').naturalWidth) > 0); assert.equal(fs.readdirSync(path.join(dir, 'stickers')).length, 1);
    await win.click('text=화면 맞춤'); const o = await win.evaluate(() => S.decor[monthKey()].at(-1)); assert(Math.abs(o.h - 1000) < 1 && o.x === .5); await win.click('text=달력 뒤로'); await shot('7-custom'); await win.keyboard.press('Control+z'); await win.keyboard.press('Control+z'); await win.click('.top .txt');
  });
  await step('공휴일 표시', async () => {
    await win.evaluate(() => go(2027, 1)); assert.deepEqual(await win.evaluate(() => [...document.querySelectorAll('.cell.hol:not(.out)')].map(c => c.dataset.day.slice(8) + c.querySelector('.hname').textContent)), ['06설날 연휴', '07설날', '08설날 연휴', '09대체공휴일']); await wait(450); await shot('h-feb');
    await win.evaluate(() => setS('holidays', false, 'page')); assert.equal(await win.locator('.cell.hol').count(), 0); await win.evaluate(() => { setS('holidays', true, 'page'); goDay(Core.ymd(new Date())); }); await wait(450);
  });
  await step('하루 기록: 기분과 한 줄 일기', async () => {
    const day = Core.ymd(new Date()); await win.click('[aria-label="기분 고르기"]'); await wait(300); await shot('d-pop'); await win.click('[aria-label="신나"]'); await win.fill('[aria-label="한 줄 일기"]', '친구랑 떡볶이 먹은 날'); await win.keyboard.press('Enter'); await wait(500);
    assert.deepEqual(read().diary[day], { mood: 'chi-peace', text: '친구랑 떡볶이 먹은 날' }); assert.equal(await win.locator('.cell.now .mood image').count(), 1); await shot('d-day');
    await win.click('[aria-label="기분 고르기"]'); await win.click('text=다른 스티커에서 고르기'); await wait(300); await shot('d-more'); const b = await win.locator('.pop').boundingBox(), ih = await win.evaluate(() => innerHeight); assert(b.y >= 0 && b.y + b.height <= ih, JSON.stringify(b)); await win.click('[aria-label="chi-santa 기분"]'); await wait(400); assert.equal(read().diary[day].mood, 'chi-santa');
    await win.evaluate(d => selectDay(Core.addDays(d, 1)), day); assert.equal(await win.locator('.note').count(), 0); await win.evaluate(d => selectDay(d), day);
  });
  await step('백업하고 되돌리기', async () => {
    const f = path.join(dir, 'my.hyeju'), name = read().settings.name, n = read().events.length, count = await win.evaluate(() => S.decor[monthKey()].length), pics = fs.readdirSync(path.join(dir, 'stickers')); assert(pics.length > 0);
    await app.evaluate(({ dialog }, f) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: f }); dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [f] }); }, f);
    await win.click('#gear'); await win.click('#backup'); await win.waitForFunction(() => $('#toast').textContent.includes('저장했어요')); assert(fs.statSync(f).size > 100);
    await win.evaluate(() => { S.events = []; save('events'); S.diary = {}; save('diary'); S.decor = {}; save('decor'); setS('name', '다른이름'); }); fs.rmSync(path.join(dir, 'stickers', pics[0])); await wait(600); assert.equal(read().events.length, 0);
    await win.click('#restore'); await win.waitForSelector('#restore-go'); await wait(300); await shot('b-restore'); await win.click('#restore-go'); await win.waitForFunction(() => document.querySelector('#toast')?.textContent.includes('되돌렸어요'), null, { timeout: 6000 });
    const s = read(); assert.equal(s.events.length, n); assert.equal(s.settings.name, name); assert.equal(s.diary[Core.ymd(new Date())].mood, 'chi-santa'); assert.equal(s.decor[Core.ymd(new Date()).slice(0, 7)].length, count);
    assert.deepEqual(fs.readdirSync(path.join(dir, 'stickers')), pics); assert.equal(fs.readdirSync(path.join(dir, 'backups')).length, 1); assert.equal(await win.locator('.sheet').count(), 0); assert.equal(await win.locator('.cell.now .mood').count(), 1);
    fs.writeFileSync(f, 'broken'); await win.click('#gear'); await win.click('#restore'); await win.waitForFunction(() => $('#toast').textContent.includes('망가진')); await win.locator('#backup').scrollIntoViewIfNeeded(); await shot('b-settings'); await win.keyboard.press('Escape'); await wait(300);
  });
  await step('화면 비율을 바꿔도 자리 유지', async () => {
    const at = () => win.evaluate(() => { const p = $('#page').getBoundingClientRect(), o = $('.obj').getBoundingClientRect(); return (o.x + o.width / 2 - p.x) / p.width; });
    await wait(500); const a = await at(); await win.evaluate(() => setS('ratio', '16:9', 'page')); const b = await at(); assert(Math.abs(a - b) < .003, `${a} ${b}`); const p = await win.locator('#page').boundingBox(); assert(Math.abs(p.width / p.height - 16 / 9) < .01); await win.evaluate(() => setS('ratio', '16:10', 'page')); await wait(500); await shot('8-page');
  });
  await step('설정: 테마·애니메이션·소리·펫', async () => {
    await win.click('#gear'); await wait(400); await shot('9-settings'); await win.click('text=깊은 밤'); await win.click('[aria-label=애니메이션]'); assert(await win.evaluate(() => document.body.classList.contains('still')));
    await win.locator('[aria-label=음량]').fill('0.2'); await win.click('text=곰돌이'); await win.click('.sheet header button:last-child'); await wait(500); const s = read().settings; assert.deepEqual([s.theme, s.anim, s.volume, s.petKind], ['dark', false, .2, 'bear']);
    assert(await pet.evaluate(() => document.body.classList.contains('still'))); await shot('10-dark'); await shot('11-bear', pet);
  });
  await step('닫아도 펫은 남고, 재시작 후 그대로', async () => {
    const vis = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().filter(w => !w.getTitle().includes('메뉴')).map(w => [w.getTitle(), w.isVisible()]));
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(w => w.getTitle() === '혜주어리').close()); await wait(300);
    assert.deepEqual(Object.fromEntries(await vis()), { '혜주어리': false, '혜주어리 펫': true });
    await app.close(); await launch(); assert.equal(await win.locator('.obj').count(), 5); assert(await win.evaluate(() => document.body.classList.contains('dark')));
    await win.evaluate(() => { S.settings.anim = true; setS('theme', 'winter', 'page'); }); for (const t of ['blossom', 'ocean', 'autumn', 'lavender', 'mono']) { await win.evaluate(x => setS('theme', x, 'page'), t); await wait(120); await shot('t-' + t); }
  });
  await step('펫이 걷는 중에 종료해도 오류가 없음', async () => {
    const log = path.join(dir, 'main-error.txt'); await win.evaluate(() => setS('petWalk', false)); await pet.waitForFunction(() => !document.body.classList.contains('up'), null, { timeout: 13000 });
    await app.evaluate((_e, log) => { const fs = process.getBuiltinModule('fs'); process.on('uncaughtException', e => fs.appendFileSync(log, e.stack + '\n')); }, log);
    await pet.evaluate(() => { queue = []; while (cur) next(); api.menuDo('walk'); }); await pet.waitForSelector('body.walk', { state: 'attached', timeout: 4000 }); await wait(300); await app.close(); await wait(300); assert(!fs.existsSync(log), fs.existsSync(log) && fs.readFileSync(log, 'utf8'));
  });
  if (errors.length) { process.exitCode = 1; console.log('콘솔 오류:', [...new Set(errors)]); }
  await app.close().catch(() => {}); fs.rmSync(dir, { recursive: true, force: true });
})().catch(e => { console.log(e); process.exit(1); });
