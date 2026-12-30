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
  fs.writeFileSync(path.join(dir, 'diary.json'), JSON.stringify({ settings: { v: 3, name: '혜주', onboarded: true, petKind: 'usagi', petWalk: true, greet: false, quiet: { on: false, from: '22:00', to: '08:00' } } }));
  await launch();
  const PET = '혜주어리 펫', at = () => app.evaluate(({ BrowserWindow }, t) => BrowserWindow.getAllWindows().find(w => w.getTitle() === t).getBounds().x, PET);
  await step('업데이트하면 펫이 움직이지 않는 앱 아이콘이 됨', async () => {
    await wait(400); const s = await win.evaluate(() => S.settings); assert.deepEqual([s.petKind, s.icon, s.v, s.name], ['icon', 'pink', 4, '혜주']);
    const x = await at(); await pet.evaluate(() => api.menuDo('walk')); await wait(1300); assert.equal(await at(), x); assert(!await pet.evaluate(() => document.body.classList.contains('up'))); assert.equal(await pet.locator('#pet svg').count(), 1); await shot('i0-rest', pet);
    await pet.evaluate(() => api.petClick()); await pet.waitForSelector('#bubble:not([hidden])'); assert.match(await pet.textContent('#bubble p'), /^혜주님, /); await wait(1300); await shot('i1-say', pet);
  });
  await step('앱 아이콘 고르기와 내 이미지', async () => {
    const file = path.join(dir, 'icon.png'), px = () => fs.readFileSync(file), svg = () => pet.evaluate(() => document.querySelector('#pet').innerHTML); const before = await svg();
    await win.click('#gear'); await wait(300); await win.click('.icons >> text=하늘'); await wait(500); assert.equal(read().settings.icon, 'sky'); const sky = px(); assert.equal(sky.readUInt32BE(16), 256); assert.notEqual(await svg(), before);
    await win.locator('#icon-file').setInputFiles(path.join(root, 'docs/calendar.webp')); await win.waitForSelector('.icons >> text=내 이미지'); await wait(500); assert.equal(read().settings.icon, 'mine'); assert(!px().equals(sky)); assert.match(await svg(), /data:image\/png/);
    await win.locator('.icons').scrollIntoViewIfNeeded(); await wait(250); await shot('i2-settings'); await shot('i3-mine', pet);
    await win.locator('#icon-file').setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('not an image') }); await wait(300); assert.equal(read().settings.icon, 'mine');
    await win.click('.icons >> text=분홍'); await wait(500); assert(!fs.existsSync(file)); assert.equal(await svg(), before); await win.click('.icons >> text=밤'); await wait(500); assert(fs.existsSync(file)); assert.match(await win.locator('.pets:not(.icons) button').first().innerHTML(), /#333a63/); await win.locator('.pets:not(.icons)').scrollIntoViewIfNeeded(); await wait(200); await shot('i4-kinds'); await win.keyboard.press('Escape');
    await app.close(); await launch(); assert.equal(await win.evaluate(() => S.settings.icon), 'night'); assert(fs.existsSync(file)); assert.equal(await win.evaluate(() => Art.appIcon('mine', '"><script>').includes('script')), false);
  });
  await step('바로가기 그림 바꾸기', async () => {
    const r = await app.evaluate(({ shell, nativeImage }, a) => {
      const need = process.getBuiltinModule('module').createRequire(a.root + '/main.js'), X = need('./src/shortcut.js'), fs = need('fs'), exe = process.execPath, full = nativeImage.createFromPath(a.dir + '/icon.png');
      const mine = a.dir + '\\a.lnk', other = a.dir + '\\b.lnk', ico = a.dir + '\\t.ico'; fs.writeFileSync(ico, X.ico([16, 256].map(n => [n, full.resize({ width: n, height: n }).toPNG()])));
      shell.writeShortcutLink(mine, 'create', { target: exe, args: '--x', icon: exe, iconIndex: 0 }); shell.writeShortcutLink(other, 'create', { target: 'C:\\Windows\\notepad.exe' });
      const n = X.dress(shell, [mine, other, a.dir + '\\none.lnk'], exe, ico), l = shell.readShortcutLink(mine); return { n, icon: l.icon === ico, args: l.args, other: shell.readShortcutLink(other).icon, size: nativeImage.createFromPath(ico).getSize().width, again: X.dress(shell, [mine], exe, ico) };
    }, { root, dir }); assert.deepEqual([r.n, r.icon, r.args, r.again], [1, true, '--x', 0]); assert(!/t\.ico/.test(r.other)); assert(r.size > 0);
  });
  await win.evaluate(() => { setS('petKind', 'rabbit'); }); await wait(500);
  await step('일어나서 걷고 다시 앉기', async () => {
    await win.evaluate(() => setS('petWalk', false)); await pet.waitForFunction(() => !document.body.classList.contains('up'), null, { timeout: 13000 }); await wait(400); // 저절로 하는 산책과 겹치지 않게
    const x = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(w => w.getTitle() === '혜주어리 펫').getBounds().x), has = c => pet.evaluate(k => document.body.classList.contains(k), c);
    assert.equal(await pet.evaluate(() => Object.keys(Art.PETS).join()), 'icon,usagi,cat,bear,rabbit'); await pet.evaluate(() => { queue = []; while (cur) next(); }); const x0 = await x(); await shot('w0-sit', pet);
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
  await step('펫이 걷는 중에 종료해도 오류가 없음', async () => {
    const log = path.join(dir, 'main-error.txt'); await win.evaluate(() => setS('petWalk', false)); await pet.waitForFunction(() => !document.body.classList.contains('up'), null, { timeout: 13000 });
    await app.evaluate((_e, log) => { const fs = process.getBuiltinModule('fs'); process.on('uncaughtException', e => fs.appendFileSync(log, e.stack + '\n')); }, log);
    await pet.evaluate(() => { queue = []; while (cur) next(); api.menuDo('walk'); }); await pet.waitForSelector('body.walk', { state: 'attached', timeout: 4000 }); await wait(300); await app.close(); await wait(300); assert(!fs.existsSync(log), fs.existsSync(log) && fs.readFileSync(log, 'utf8'));
  });
  if (errors.length) { process.exitCode = 1; console.log('콘솔 오류:', [...new Set(errors)]); }
  await app.close().catch(() => {}); fs.rmSync(dir, { recursive: true, force: true });
})().catch(e => { console.log(e); process.exit(1); });
