/* 앱 아이콘을 바꾸면 시작 메뉴·바탕 화면·작업 표시줄에 고정한 바로가기의 그림도 맞춘다 */
const path = require('path');
/** PNG 여러 장을 하나의 .ico로 묶는다: [[한 변 크기, PNG 버퍼], ...] */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(images.length, 4);
  let at = head.length;
  images.forEach(([size, png], i) => { const o = 6 + 16 * i; head[o] = head[o + 1] = size % 256; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(png.length, o + 8); head.writeUInt32LE(at, o + 12); at += png.length; });
  return Buffer.concat([head, ...images.map(x => x[1])]);
}
const places = app => [path.join(app.getPath('desktop'), '혜주어리.lnk'), path.join(app.getPath('appData'), 'Microsoft/Windows/Start Menu/Programs/혜주어리.lnk'), path.join(app.getPath('appData'), 'Microsoft/Internet Explorer/Quick Launch/User Pinned/TaskBar/혜주어리.lnk')];
/** 이 앱을 가리키는 바로가기만 바꾼다. 없는 곳은 건너뛴다 */
function dress(shell, links, exe, icon) {
  let n = 0;
  for (const f of links) try {
    const l = shell.readShortcutLink(f); if (path.normalize(l.target).toLowerCase() !== path.normalize(exe).toLowerCase() || l.icon === icon) continue;
    if (shell.writeShortcutLink(f, 'update', { ...l, icon, iconIndex: 0 })) n++;
  } catch {}
  return n;
}
module.exports = { ico, places, dress };
