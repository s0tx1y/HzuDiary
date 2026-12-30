// 앱 아이콘(build/icon.png)과 설치 창 배경(build/setup-*.bmp)을 만든다: npm run icon
const { app, BrowserWindow } = require('electron'), fs = require('fs'), path = require('path');
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs><clipPath id="k"><rect x="40" y="64" width="432" height="408" rx="96"/></clipPath></defs>' +
  '<g clip-path="url(#k)"><rect width="512" height="512" fill="#ffdfe4"/><rect width="512" height="196" fill="#f78fa7"/></g>' +
  '<g fill="#fff" stroke="#f78fa7" stroke-width="14"><rect x="140" y="24" width="46" height="100" rx="23"/><rect x="326" y="24" width="46" height="100" rx="23"/></g>' +
  '<path d="M256 408c-62-42-80-74-72-104 8-30 50-38 72-6 22-32 64-24 72 6 8 30-10 62-72 104z" fill="#f78fa7"/></svg>';
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false }); await w.loadURL('about:blank');
  const url = await w.webContents.executeJavaScript('new Promise(r=>{const i=new Image();i.onload=()=>{const c=document.createElement("canvas");c.width=c.height=512;c.getContext("2d").drawImage(i,0,0);r(c.toDataURL())};i.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(' + JSON.stringify(SVG) + ')})');
  fs.writeFileSync(path.join(__dirname, '../build/icon.png'), Buffer.from(url.split(',')[1], 'base64')); 
  // 설치 창 배경: 화면 배율마다 한 장씩 그려 글자가 흐려지지 않게 한다
  await w.loadFile(path.join(__dirname, 'setup.html'));
  const JOBS = { setup: [440, 460, 'draw(Z)'], where: [440, 460, 'draw(Z, true)'], change: [90, 44, 'button(Z, "바꾸기", 90, 44, "#f8dcda", "#8a5a56")'], cancel: [114, 50, 'button(Z, "취소", 114, 50, "#f8dcda", "#8a5a56")'], install: [260, 50, 'button(Z, "설치하기", 260, 50, "#f78fa7", "#ffffff")'] };
  for (const z of [100, 125, 150, 200]) for (const [name, [w0, h0, js]] of Object.entries(JOBS)) {
    const px = Buffer.from(await w.webContents.executeJavaScript(js.replace('Z', z / 100)), 'base64'), W = Math.floor(w0 * z / 100), H = Math.floor(h0 * z / 100), line = Math.ceil(W * 3 / 4) * 4, out = Buffer.alloc(54 + line * H);
    out.write('BM'); out.writeUInt32LE(out.length, 2); out.writeUInt32LE(54, 10); out.writeUInt32LE(40, 14); out.writeInt32LE(W, 18); out.writeInt32LE(H, 22); out.writeUInt16LE(1, 26); out.writeUInt16LE(24, 28); out.writeUInt32LE(line * H, 34);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = (y * W + x) * 4, d = 54 + (H - 1 - y) * line + x * 3; out[d] = px[s + 2]; out[d + 1] = px[s + 1]; out[d + 2] = px[s]; }
    fs.writeFileSync(path.join(__dirname, '../build/' + name + '-' + z + '.bmp'), out);
  }
  app.quit();
});
