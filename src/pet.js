const $ = s => document.querySelector(s), body = document.body, bubble = $('#bubble'), petEl = $('#pet');
let S = null, cur = null, queue = [], hideT, hopT, downAt = null, moved = false, hit = false, clickT;

function apply(s) {
  if (!S || ['petKind', 'icon', 'iconImg'].some(k => S[k] !== s[k])) petEl.innerHTML = Art.pet(s.petKind, s);
  S = s; body.classList.toggle('still', !s.anim);
  body.style.setProperty('--pet', `${Math.round(110 * s.petSize)}px`);
  const t = Art.themeOf(s, new Date().getMonth() + 1);
  body.style.setProperty('--accent', t.dark ? '#7682e0' : t.accent);
  sleepy();
}
const sleepy = () => { const h = new Date().getHours(); body.classList.toggle('sleep', !cur && (h >= 23 || h < 6)); };
function hop() { clearTimeout(hopT); body.classList.remove('hop'); void body.offsetWidth; body.classList.add('hop'); hopT = setTimeout(() => body.classList.remove('hop'), 1150); }
const textOf = m => Core.voice(S.petKind, m.item ? (m.test ? '(미리 듣기)\n' : '') + Core.message(m.item, Date.now(), S.name) : m.text);

function show(m) {
  clearTimeout(hideT); cur = m; const alert = m.kind === 'alert';
  $('#bubble p').textContent = textOf(m); $('#later').hidden = !!m.test;
  bubble.classList.toggle('alert', alert); bubble.hidden = true; void bubble.offsetWidth; bubble.hidden = false;
  body.classList.toggle('alerting', alert); if (!alert) hop(); sleepy(); api.petBusy(true);
  if (S.sound && !m.silent && m.kind) Chime.play(S.chime, S.volume * (alert ? 1 : .6));
  if (!alert) hideT = setTimeout(next, 5000 + textOf(m).length * 70);
}
function next() { clearTimeout(hideT); cur = null; bubble.hidden = true; body.classList.remove('alerting'); if (queue.length) show(queue.shift()); else { api.petBusy(false); sleepy(); } }
api.onSay(m => {
  if (!S) return;
  // 펫을 꺼 두면 소리만 내고, 글은 Windows 알림이 보여준다
  if (!S.pet) { if (S.sound && !m.silent && m.kind === 'alert') Chime.play(S.chime, S.volume); return; }
  // 확인을 기다리는 알림은 가벼운 말풍선이 덮지 않는다
  if (cur && cur.kind === 'alert') { if (m.kind === 'alert') queue.push(m); return; }
  if (cur && m.kind !== 'alert' && cur.kind) { queue.push(m); return; }
  show(m);
});
setInterval(() => { if (cur && cur.item) $('#bubble p').textContent = textOf(cur); sleepy(); }, 15000);
$('#ok').onclick = next;
$('#later').onclick = () => { api.snooze(cur.item); next(); };
$('#bubble p').onclick = () => { if (cur && cur.item) { api.petOpen(cur.item.occ); next(); } else if (cur) next(); };

// 그림이 있는 곳만 마우스를 받고 나머지는 뒤 창으로 통과시킨다
function setHit(h) { if (h !== hit) { hit = h; api.petHit(h); } }
addEventListener('mousemove', e => { if (!downAt) setHit(!!(e.target.closest && e.target.closest('.hit'))); });
document.addEventListener('mouseleave', () => { if (!downAt) setHit(false); });
petEl.addEventListener('pointerdown', e => { if (e.button) return; petEl.setPointerCapture(e.pointerId); downAt = [e.screenX, e.screenY]; moved = false; api.petDrag(true); });
petEl.addEventListener('pointermove', e => { if (downAt && Math.hypot(e.screenX - downAt[0], e.screenY - downAt[1]) > 4) moved = true; });
const up = () => { if (!downAt) return; downAt = null; api.petDrag(false); };
petEl.addEventListener('pointerup', up); petEl.addEventListener('pointercancel', up);
petEl.addEventListener('click', () => { if (moved) return; clearTimeout(clickT); clickT = setTimeout(() => api.petClick(), 230); });
petEl.addEventListener('dblclick', () => { clearTimeout(clickT); api.petOpen(); });
addEventListener('contextmenu', e => { e.preventDefault(); if (hit) api.petMenu(); });
// 일어서기 → 걷기 → 멈추기 → 앉기
let stepT;
api.onWalk(d => {
  clearTimeout(stepT);
  if (d) { body.style.setProperty('--dir', d); body.classList.add('up'); stepT = setTimeout(() => body.classList.add('walk'), 600); }
  else { body.classList.remove('walk'); stepT = setTimeout(() => body.classList.remove('up'), 260); }
});
api.onHush(() => { if (cur && cur.kind !== 'alert') next(); });
api.onSettings(apply);
api.load().then(d => { apply(d.settings); api.petReady(); });
