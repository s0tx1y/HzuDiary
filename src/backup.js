/* 백업 파일: 저장 내용과 스티커 이미지를 담은 JSON을 gzip으로 묶은 것 */
const zlib = require('zlib');
const KIND = 'hyejueori-backup', LIMIT = 400 * 1048576;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v), DATE = /^\d{4}-\d\d-\d\d$/;
const pack = (data, files) => zlib.gzipSync(JSON.stringify({ kind: KIND, v: 1, at: new Date().toISOString(), data, files: Object.fromEntries(Object.entries(files).map(([n, b]) => [n, b.toString('base64')])) }));
/** 다른 파일이거나 망가졌으면 오류를 던진다. 모양이 맞지 않는 항목은 버린다 */
function unpack(buf, safeFile) {
  const j = JSON.parse(zlib.gunzipSync(buf, { maxOutputLength: LIMIT }).toString('utf8'));
  if (!isObj(j) || j.kind !== KIND || !isObj(j.data)) throw new Error('not a backup');
  if (!(j.v <= 1)) throw new Error('newer');
  const d = j.data, obj = v => isObj(v) ? v : {}, only = (o, ok) => Object.fromEntries(Object.entries(obj(o)).filter(([k, v]) => ok(k, v)));
  const files = Object.fromEntries(Object.entries(obj(j.files)).filter(([n, b]) => safeFile(n) && typeof b === 'string').map(([n, b]) => [n, Buffer.from(b, 'base64')]));
  return { at: String(j.at), files, data: {
    events: (Array.isArray(d.events) ? d.events : []).filter(e => isObj(e) && typeof e.id === 'string' && typeof e.title === 'string' && DATE.test(e.date) && (e.allDay || /^\d\d:\d\d$/.test(e.time))),
    decor: only(d.decor, (_k, v) => Array.isArray(v)), captions: obj(d.captions), diary: only(d.diary, (k, v) => DATE.test(k) && isObj(v)),
    myStickers: (Array.isArray(d.myStickers) ? d.myStickers : []).filter(m => isObj(m) && safeFile(String(m.file))), settings: obj(d.settings) } };
}
module.exports = { pack, unpack };
