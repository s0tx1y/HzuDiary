const { app, BrowserWindow, Tray, ipcMain, screen, protocol, session, nativeImage, Notification, powerMonitor, dialog, shell } = require('electron');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const Core = require('./src/core.js'), Backup = require('./src/backup.js'), Shortcut = require('./src/shortcut.js');

protocol.registerSchemesAsPrivileged([{ scheme: 'sticker', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);
app.setAppUserModelId('com.mongle.diary');
if (!app.requestSingleInstanceLock()) app.exit(0);

let win, pet, tray, quitting = false;
const ICON = path.join(__dirname, 'build', 'icon.png');

/* ───────── 저장소: 임시 파일에 쓴 뒤 바꿔치기하고, 직전 본은 .bak으로 남긴다 ───────── */
const DIR = app.getPath('userData'), FILE = path.join(DIR, 'diary.json'), STICKERS = path.join(DIR, 'stickers');
fs.mkdirSync(STICKERS, { recursive: true });
// 앱 이름이 '몽글 다이어리'였을 때의 데이터를 처음 한 번 옮겨 온다 (원본은 그대로 둔다)
if (!fs.existsSync(FILE) && !app.commandLine.hasSwitch('user-data-dir')) bringOld(path.join(app.getPath('appData'), '몽글 다이어리'));
function bringOld(old) {
  if (!fs.existsSync(path.join(old, 'diary.json'))) return;
  try { fs.cpSync(path.join(old, 'stickers'), STICKERS, { recursive: true }); } catch {}
  try { fs.copyFileSync(path.join(old, 'diary.json'), FILE); } catch (e) { console.error('import failed', e.message); }
}
const EMPTY = { events: [], decor: {}, captions: {}, diary: {}, myStickers: [], settings: {}, fired: {}, snoozes: [] };
function readStore() {
  for (const f of [FILE, FILE + '.bak']) {
    if (!fs.existsSync(f)) continue;
    try { return { ...EMPTY, ...JSON.parse(fs.readFileSync(f, 'utf8')) }; }
    catch (e) { console.error('read failed', f, e.message); try { fs.copyFileSync(f, `${f}.broken-${Date.now()}`); } catch {} }
  }
  return structuredClone(EMPTY);
}
const store = readStore();
// 1.0에서는 '겨울'이 기본값이었다. 그대로 쓰던 사람은 계절 자동으로 옮긴다
if (!store.settings.v && store.settings.theme === 'winter') store.settings.theme = 'auto';
store.settings = migrate({ ...Core.DEFAULTS, ...store.settings });
function migrate(s) {
  // 1.1에서 알림음을 낮고 작게 바꾸며 기본 음량도 내렸다
  if (!(s.v >= 3)) s.volume = Math.min(s.volume, Core.DEFAULTS.volume);
  // 1.6에서 바탕화면 펫을 앱 아이콘으로 바꿨다. 그 뒤에 다시 고른 모양은 그대로 둔다
  if (!(s.v >= 4)) { s.petKind = 'icon'; s.v = 4; }
  return s;
}
let timer = null;
function flush() {
  clearTimeout(timer); timer = null;
  try {
    fs.writeFileSync(FILE + '.tmp', JSON.stringify(store));
    if (fs.existsSync(FILE)) fs.copyFileSync(FILE, FILE + '.bak');
    fs.renameSync(FILE + '.tmp', FILE);
  } catch (e) { console.error('save failed', e); }
}
const saveSoon = () => { if (!timer) timer = setTimeout(flush, 300); };

/* ───────── 앱 아이콘: 고른 그림을 창·트레이·알림·바로가기에 함께 쓴다 ───────── */
const OWN = path.join(DIR, 'icon.png'), iconFile = () => store.settings.icon !== 'pink' && fs.existsSync(OWN) ? OWN : ICON;
function trayImage() {
  const small = nativeImage.createEmpty(), full = nativeImage.createFromPath(iconFile());
  for (const f of [1, 1.25, 1.5, 2, 3]) small.addRepresentation({ scaleFactor: f, buffer: full.resize({ width: 16 * f, height: 16 * f, quality: 'best' }).toPNG() });
  return small;
}
/** Windows는 바로가기 그림을 파일 이름으로 기억하므로 그림마다 다른 이름의 .ico를 만든다 */
function dressLinks() {
  if (!app.isPackaged || app.commandLine.hasSwitch('user-data-dir')) return; // 점검용 실행이 실제 바로가기를 건드리지 않게
  try {
    let icon = process.execPath; const olds = fs.readdirSync(DIR).filter(f => /^icon-[0-9a-f]{8}\.ico$/.test(f));
    if (iconFile() === OWN) {
      const png = fs.readFileSync(OWN), full = nativeImage.createFromBuffer(png); icon = path.join(DIR, `icon-${crypto.createHash('sha1').update(png).digest('hex').slice(0, 8)}.ico`);
      if (!fs.existsSync(icon)) fs.writeFileSync(icon, Shortcut.ico([16, 24, 32, 48, 256].map(n => [n, full.resize({ width: n, height: n, quality: 'best' }).toPNG()])));
    }
    Shortcut.dress(shell, Shortcut.places(app), process.execPath, icon);
    for (const f of olds) if (path.join(DIR, f) !== icon) fs.rmSync(path.join(DIR, f), { force: true });
  } catch (e) { console.error('shortcut icon failed', e.message); }
}
function setIcon(url) {
  let png = null;
  if (typeof url === 'string' && url.startsWith('data:image/png;base64,') && url.length < 2e6) { png = Buffer.from(url.slice(22), 'base64'); if (nativeImage.createFromBuffer(png).isEmpty()) return; }
  const had = fs.existsSync(OWN); if (!png && !had) return;
  try { if (!png) fs.rmSync(OWN, { force: true }); else if (!had || !fs.readFileSync(OWN).equals(png)) fs.writeFileSync(OWN, png); } catch (e) { console.error('icon save failed', e.message); return; }
  win.setIcon(nativeImage.createFromPath(iconFile())); if (tray) tray.setImage(trayImage()); dressLinks();
}

/* ───────── 창 ───────── */
const prefs = { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' };
function lockDown(w) {
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  w.webContents.on('will-navigate', e => e.preventDefault());
}
const CLEAR = '#00000000'; // 창 버튼 뒤를 비워 두면 설정창이 열려 화면이 어두워질 때 함께 어두워진다
function createMain(show) {
  win = new BrowserWindow({
    width: 1340, height: 900, minWidth: 940, minHeight: 640, show: false, backgroundColor: '#f2f2f7', icon: iconFile(), title: '혜주어리',
    titleBarStyle: 'hidden', titleBarOverlay: { color: CLEAR, symbolColor: '#3a3a3c', height: 52 }, webPreferences: prefs
  });
  lockDown(win); win.setMenu(null);
  win.loadFile('src/index.html');
  if (show) win.once('ready-to-show', () => win.show());
  win.on('close', e => {
    if (quitting) return;
    e.preventDefault(); win.hide();
    if (store.settings.pet) say({ text: '저는 여기서 일정을 지켜볼게요!' });
  });
}
function openMain(ch, ...args) {
  if (win.isMinimized()) win.restore();
  win.show(); win.focus();
  if (ch) win.webContents.send(ch, ...args);
}

/* ───────── 데스크탑 펫 ───────── */
const gone = () => quitting || !pet || pet.isDestroyed(); // 종료하는 동안에는 창이 먼저 사라지므로 타이머가 건드리지 않게 한다
const petDims = () => { const k = store.settings.petSize; return { width: Math.round(200 + 80 * k), height: Math.round(150 + 120 * k) }; };
function clampPet(x, y) {
  const { width, height } = petDims(), a = screen.getDisplayNearestPoint({ x: Math.round(x + width / 2), y: Math.round(y + height / 2) }).workArea;
  return { x: Math.round(Math.min(Math.max(x, a.x), a.x + a.width - width)), y: Math.round(Math.min(Math.max(y, a.y), a.y + a.height - height)), width, height };
}
// 배율이 100%가 아닌 화면에서 창 크기가 조금씩 변하지 않도록 늘 크기까지 함께 지정한다
const placePet = (x, y) => { if (!gone()) pet.setBounds(clampPet(x, y)); };
function createPet() {
  const a = screen.getPrimaryDisplay().workArea, d = petDims(), p = store.settings.petPos || { x: a.x + a.width - d.width - 24, y: a.y + a.height - d.height };
  pet = new BrowserWindow({
    ...clampPet(p.x, p.y), show: false, frame: false, transparent: true, hasShadow: false, resizable: false, maximizable: false, minimizable: false,
    fullscreenable: false, skipTaskbar: true, alwaysOnTop: true, focusable: false, title: '혜주어리 펫', webPreferences: prefs
  });
  lockDown(pet);
  pet.setAlwaysOnTop(true, 'floating'); pet.setIgnoreMouseEvents(true, { forward: true });
  pet.on('close', e => { if (!quitting) e.preventDefault(); });
  pet.loadFile('src/pet.html');
}
let petReady = false, waiting = [];
function say(msg) {
  if (gone()) return;
  const s = store.settings, quiet = Core.inQuiet(s.quiet, Date.now());
  const out = { ...msg, silent: quiet || msg.silent };
  if (petReady) pet.webContents.send('say', out); else waiting.push(out);
  if (msg.item && (s.notify || !s.pet) && Notification.isSupported()) {
    const n = new Notification({ title: '혜주어리', body: Core.message(msg.item, Date.now(), store.settings.name), silent: true, icon: iconFile() });
    n.on('click', () => openMain('open-day', msg.item.occ)); n.show();
  }
}
function showPet() { if (!petReady || gone()) return; if (store.settings.pet && (store.settings.onboarded || store.events.length)) pet.showInactive(); else pet.hide(); }

let drag = null, busy = false, walk = null;
function dragPet(down) {
  if (gone()) return;
  if (drag) { clearInterval(drag); drag = null; const b = pet.getBounds(); store.settings.petPos = { x: b.x, y: b.y }; saveSoon(); }
  if (!down) return;
  stopWalk();
  const c = screen.getCursorScreenPoint(), b = pet.getBounds(), dx = c.x - b.x, dy = c.y - b.y;
  drag = setInterval(() => { const q = screen.getCursorScreenPoint(); placePet(q.x - dx, q.y - dy); }, 16);
}
function stopWalk() { if (walk) { clearTimeout(walk.wait); clearInterval(walk.move); walk = null; if (!gone()) pet.webContents.send('walk', 0); } }
/** 일어설 시간을 준 다음 걷고, 도착하면 앉는다. asked는 메뉴에서 시킨 산책 */
function startWalk(asked) {
  const s = store.settings;
  if (gone() || !s.pet || s.petKind === 'icon' || !s.anim || (!s.petWalk && !asked) || busy || drag || walk || !petReady || !pet.isVisible()) return;
  const b = pet.getBounds(), far = 140 + Math.random() * 200, reach = d => clampPet(b.x + d * far, b.y).x;
  let dir = Math.random() < .5 ? -1 : 1; if (Math.abs(reach(dir) - b.x) < 80) dir = -dir; // 벽 앞이면 돌아선다
  const goal = reach(dir); if (Math.abs(goal - b.x) < 30) return;
  let x = b.x; walk = {}; const me = walk; pet.webContents.send('walk', dir);
  walk.wait = setTimeout(() => { me.move = setInterval(() => { x += dir; placePet(x, b.y); if (x === goal) stopWalk(); }, 24); }, 750);
}

/* ───────── 알림 ───────── */
let lastNudge = Date.now(), lastDay = Core.ymd(new Date());
function tick() {
  if (gone()) return;
  const now = Date.now(), s = store.settings, today = Core.ymd(new Date(now));
  const due = Core.dueAlerts(store.events, now, store.fired);
  for (const d of due) { d.keys.forEach(k => { store.fired[k] = now; }); say({ kind: 'alert', item: d.item }); }
  const ring = store.snoozes.filter(z => z.at <= now);
  if (ring.length) {
    store.snoozes = store.snoozes.filter(z => z.at > now);
    for (const z of ring) {
      const ev = store.events.find(e => e.id === z.item.id);
      if (ev && !Core.isDone(ev, z.item.occ)) say({ kind: 'alert', item: { ...z.item, title: ev.title } });
    }
  }
  if (due.length || ring.length) {
    for (const k in store.fired) if (now - store.fired[k] > 40 * Core.DAY) delete store.fired[k];
    lastNudge = now; saveSoon();
  } else if (today !== lastDay) {
    // 날이 바뀌면 조용한 시간이 끝난 뒤 첫 인사를 한다
    if (!Core.inQuiet(s.quiet, now)) { lastDay = today; lastNudge = now; if (s.greet) greet(); }
  } else if (s.nudge && now - lastNudge >= s.nudge * Core.MIN) {
    lastNudge = now;
    const left = Core.todayLeft(store.events, now);
    if (left.length && !Core.inQuiet(s.quiet, now)) say({ kind: 'nudge', item: null, text: Core.message(left[0], now, s.name) });
  }
}
function greet() {
  const h = new Date().getHours(), hi = h < 5 ? '늦은 밤이네요' : h < 12 ? '좋은 아침이에요!' : h < 18 ? '좋은 오후예요!' : '좋은 저녁이에요!';
  const s = store.settings;
  say({ kind: 'nudge', text: `${s.name ? `${Core.call(s.name)}, ` : ''}${hi}\n${Core.digest(store.events, Date.now())}` });
}

/* ───────── 설정 반영 ───────── */
function applySettings(prev) {
  const s = store.settings;
  for (const w of [win, pet]) w.webContents.send('settings', s);
  if (!prev || prev.pet !== s.pet || prev.onboarded !== s.onboarded) showPet();
  if (prev && prev.petSize !== s.petSize) { const b = pet.getBounds(), d = petDims(); placePet(b.x + (b.width - d.width) / 2, b.y + b.height - d.height); }
  if (!s.anim || !s.petWalk || s.petKind === 'icon') stopWalk();
  if (prev && prev.nudge !== s.nudge) lastNudge = Date.now();
  if (prev && prev.autoStart !== s.autoStart && app.isPackaged) app.setLoginItemSettings({ openAtLogin: s.autoStart, args: ['--hidden'] });
}
function setSetting(k, v) { const prev = store.settings; store.settings = { ...prev, [k]: v }; saveSoon(); applySettings(prev); }

/* ───────── 우클릭 메뉴: 기본 메뉴는 꾸밀 수 없어 작은 창으로 직접 그린다 ───────── */
let menu, menuAt = null, menuH = 400, menuHidden = 0;
const MENU_W = 262;
function createMenu() {
  menu = new BrowserWindow({ width: MENU_W, height: menuH, show: false, frame: false, transparent: true, hasShadow: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false, skipTaskbar: true, alwaysOnTop: true, title: '혜주어리 메뉴', webPreferences: prefs });
  lockDown(menu); menu.setAlwaysOnTop(true, 'pop-up-menu'); menu.loadFile('src/menu.html');
  menu.on('blur', closeMenu); menu.on('close', e => { if (!quitting) { e.preventDefault(); closeMenu(); } });
}
function closeMenu() { if (menu.isVisible()) { menuHidden = Date.now(); menu.hide(); } }
function sendMenu(fresh) {
  const a = screen.getDisplayNearestPoint(menuAt).workArea;
  menu.webContents.send('menu', { s: store.settings, left: Core.todayLeft(store.events, Date.now()).length, fresh, ox: menuAt.x + MENU_W > a.x + a.width ? '100%' : '0%', oy: menuAt.y + menuH > a.y + a.height ? '100%' : '0%' });
}
function openMenu() { if (Date.now() - menuHidden < 150) return; menuAt = screen.getCursorScreenPoint(); sendMenu(true); }
function placeMenu(px) {
  menuH = Math.max(120, Math.min(700, Math.round(px))); if (!menuAt) return;
  const a = screen.getDisplayNearestPoint(menuAt).workArea, x = menuAt.x + MENU_W > a.x + a.width ? menuAt.x - MENU_W + 14 : menuAt.x - 14, y = menuAt.y + menuH > a.y + a.height ? menuAt.y - menuH + 14 : menuAt.y - 14;
  menu.setBounds({ x: Math.round(Math.max(a.x - 14, Math.min(x, a.x + a.width - MENU_W + 14))), y: Math.round(Math.max(a.y - 14, Math.min(y, a.y + a.height - menuH + 14))), width: MENU_W, height: menuH });
  if (!menu.isVisible()) { menu.show(); menu.focus(); }
}
function menuDo(key) {
  if (['pet', 'sound', 'anim'].includes(key)) { setSetting(key, !store.settings[key]); sendMenu(false); return; } // 스위치는 메뉴를 열어 둔 채 바뀐다
  closeMenu();
  if (key === 'open') openMain(); else if (key === 'add') openMain('new-event'); else if (key === 'quit') app.quit();
  else if (key === 'walk') { pet.webContents.send('hush'); setTimeout(() => startWalk(true), 250); }
  else if (key === 'hear') say({ text: Core.digest(store.events, Date.now(), store.settings.name) });
}

/* ───────── 백업과 복원 ───────── */
let pending = null, restoring = false; // restoring: 되돌린 뒤 화면이 새로 열릴 때까지 옛 화면의 저장을 막는다
const packAll = () => Backup.pack(Object.fromEntries(SAVABLE.map(k => [k, store[k]])), Object.fromEntries(fs.readdirSync(STICKERS).filter(safeFile).map(f => [f, fs.readFileSync(path.join(STICKERS, f))])));
const stamp = () => { const d = new Date(); return `${Core.ymd(d)}-${d.toTimeString().slice(0, 8).replace(/:/g, '')}`; };
const KINDS = [{ name: '혜주어리 백업', extensions: ['hyeju'] }];
ipcMain.handle('backup:save', async () => {
  const r = await dialog.showSaveDialog(win, { title: '백업 파일 저장', defaultPath: path.join(app.getPath('documents'), `혜주어리-백업-${Core.ymd(new Date())}.hyeju`), filters: KINDS });
  if (r.canceled || !r.filePath) return null;
  try { fs.writeFileSync(r.filePath + '.tmp', packAll()); fs.renameSync(r.filePath + '.tmp', r.filePath); return { ok: true }; }
  catch (e) { console.error('backup failed', e.message); return { error: '백업 파일을 저장하지 못했어요. 다른 폴더를 골라 보세요' }; }
});
ipcMain.handle('backup:open', async () => {
  const r = await dialog.showOpenDialog(win, { title: '백업 파일 고르기', filters: KINDS, properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return null;
  try { pending = Backup.unpack(fs.readFileSync(r.filePaths[0]), safeFile); }
  catch (e) { pending = null; return { error: e.message === 'newer' ? '더 새로운 혜주어리에서 만든 백업이에요. 앱을 먼저 업데이트해 주세요' : '혜주어리 백업 파일이 아니거나 망가진 파일이에요' }; }
  const d = pending.data;
  return { at: pending.at, events: d.events.length, months: Object.values(d.decor).filter(v => v.length).length, diary: Object.keys(d.diary).length, stickers: d.myStickers.length };
});
ipcMain.handle('backup:apply', () => {
  if (!pending) return { error: '백업 파일을 다시 골라 주세요' };
  try {
    const keep = path.join(DIR, 'backups'); fs.mkdirSync(keep, { recursive: true });
    fs.writeFileSync(path.join(keep, `되돌리기-전-${stamp()}.hyeju`), packAll()); // 지금 내용을 못 남기면 바꾸지 않는다
    for (const [f, b] of Object.entries(pending.files)) fs.writeFileSync(path.join(STICKERS, f), b);
  } catch (e) { console.error('restore failed', e.message); return { error: '되돌리지 못했어요. 지금 내용은 그대로예요' }; }
  const prev = store.settings, { settings, ...rest } = pending.data; pending = null; restoring = true;
  // 펫 자리와 자동 실행은 이 컴퓨터의 것을 그대로 쓴다
  Object.assign(store, rest, { snoozes: [], settings: migrate({ ...Core.DEFAULTS, ...settings, petPos: prev.petPos, autoStart: prev.autoStart, onboarded: true }) });
  flush(); applySettings(prev);
  win.webContents.once('did-finish-load', () => setTimeout(() => win.webContents.send('toast', '백업한 내용으로 되돌렸어요'), 600));
  win.webContents.reload(); return { ok: true };
});

/* ───────── IPC ───────── */
const SAVABLE = ['events', 'decor', 'captions', 'diary', 'myStickers', 'settings'];
ipcMain.handle('store:load', () => { restoring = false; return Object.fromEntries(SAVABLE.map(k => [k, store[k]])); });
ipcMain.on('store:save', (_e, key, value) => {
  if (restoring || !SAVABLE.includes(key) || !value || typeof value !== 'object') return;
  if (key === 'settings') { const prev = store.settings; store.settings = { ...prev, ...value, petPos: prev.petPos }; applySettings(prev); }
  else store[key] = value;
  saveSoon(); if (key === 'events') tick();
});
const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml' };
ipcMain.handle('sticker:add', (_e, name, bytes) => {
  const ext = path.extname(String(name)).slice(1).toLowerCase();
  if (!TYPES[ext]) return { error: 'PNG, JPG, WEBP, GIF, SVG 이미지만 넣을 수 있어요' };
  if (bytes.byteLength > 20 * 1048576) return { error: '20MB보다 작은 이미지를 골라주세요' };
  const file = `${crypto.randomUUID()}.${ext}`;
  try { fs.writeFileSync(path.join(STICKERS, file), Buffer.from(bytes)); } catch { return { error: '이미지를 저장하지 못했어요' }; }
  return { file };
});
const safeFile = f => /^[0-9a-f-]{36}\.\w{3,4}$/.test(f);
ipcMain.on('sticker:remove', (_e, f) => { if (safeFile(f)) fs.rm(path.join(STICKERS, f), { force: true }, () => {}); });
ipcMain.on('win:titlebar', (_e, symbolColor) => { try { win.setTitleBarOverlay({ color: CLEAR, symbolColor, height: 52 }); } catch {} });
ipcMain.on('icon:set', (_e, url) => setIcon(url));
ipcMain.on('pet:ready', () => { petReady = true; showPet(); waiting.forEach(m => pet.webContents.send('say', m)); waiting = []; });
ipcMain.on('pet:hit', (_e, hit) => { if (hit) stopWalk(); if (!drag) pet.setIgnoreMouseEvents(!hit, { forward: true }); });
ipcMain.on('pet:drag', (_e, d) => dragPet(d));
ipcMain.on('pet:busy', (_e, b) => { busy = b; if (b) stopWalk(); });
ipcMain.on('pet:click', () => say({ text: Core.digest(store.events, Date.now(), store.settings.name) }));
ipcMain.on('pet:open', (_e, day) => day ? openMain('open-day', day) : openMain());
ipcMain.on('pet:menu', openMenu);
ipcMain.on('menu:do', (_e, key) => menuDo(key));
ipcMain.on('menu:size', (_e, px) => placeMenu(px));
ipcMain.on('pet:say', (_e, text, mood) => { if (store.settings.pet) say({ text: String(text), mood, silent: true }); });
ipcMain.on('pet:test', () => say({ kind: 'alert', test: true, item: { id: 'test', occ: Core.ymd(new Date()), title: '테스트 일정', start: Date.now() + 10 * Core.MIN, allDay: false } }));
ipcMain.on('pet:snooze', (_e, item) => { store.snoozes.push({ at: Date.now() + 10 * Core.MIN, item }); saveSoon(); });

app.on('second-instance', () => win && openMain());
app.on('before-quit', () => { quitting = true; stopWalk(); clearInterval(drag); drag = null; flush(); });
app.on('window-all-closed', () => {});
app.whenReady().then(() => {
  protocol.handle('sticker', async req => {
    const f = path.basename(new URL(req.url).pathname);
    if (!safeFile(f)) return new Response('', { status: 404 });
    try { return new Response(await fs.promises.readFile(path.join(STICKERS, f)), { headers: { 'content-type': TYPES[f.split('.')[1]] || 'application/octet-stream' } }); }
    catch { return new Response('', { status: 404 }); }
  });
  // 글꼴 목록 읽기 외의 권한은 모두 거절
  session.defaultSession.setPermissionRequestHandler((_w, p, cb) => cb(p === 'local-fonts'));
  session.defaultSession.setPermissionCheckHandler((_w, p) => p === 'local-fonts');
  createMain(!process.argv.includes('--hidden')); createPet(); createMenu();
  // 다른 폴더에 다시 설치했을 수 있으니 자동 실행 경로를 지금 위치로 맞춘다
  if (app.isPackaged && store.settings.autoStart && !app.commandLine.hasSwitch('user-data-dir')) app.setLoginItemSettings({ openAtLogin: true, args: ['--hidden'] });
  tray = new Tray(trayImage());
  tray.setToolTip('혜주어리'); tray.on('click', () => openMain()); tray.on('right-click', openMenu);
  setTimeout(() => { if (store.settings.greet && store.settings.onboarded && !Core.inQuiet(store.settings.quiet, Date.now())) greet(); tick(); }, 3500);
  setInterval(tick, 10000); setInterval(() => startWalk(false), 25000);
  powerMonitor.on('resume', tick);
  screen.on('display-metrics-changed', () => { const b = pet.getBounds(); placePet(b.x, b.y); });
  screen.on('display-removed', () => { const b = pet.getBounds(); placePet(b.x, b.y); });
});
