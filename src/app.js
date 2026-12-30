api.onToast(toast);
(async () => {
  S = await api.load(); S.settings = { ...Core.DEFAULTS, ...S.settings }; syncIcon();
  const now = new Date(); View.year = now.getFullYear(); View.month = now.getMonth();
  $('#prev').innerHTML = I.left; $('#next').innerHTML = I.right; $('#gear').innerHTML = I.gear; $('#add').innerHTML = I.plus; $('#deco').innerHTML = I.brush + '꾸미기';
  $('#prev').onclick = () => go(View.year, View.month - 1); $('#next').onclick = () => go(View.year, View.month + 1);
  const goToday = () => goDay(Core.ymd(new Date()));
  $('#today').onclick = goToday; $('#month').onclick = pickMonth; $('#add').onclick = () => editEvent(null, View.day);
  $('#gear').onclick = openSettings; $('#deco').onclick = () => Decor.toggleMode();
  applyTheme(); layout(); renderPage(); Decor.init();
  // 글꼴이 늦게 준비되면 글상자 높이가 달라지므로 다시 그린다
  document.fonts.ready.then(() => Decor.render());
  addEventListener('resize', () => { if (layout()) renderPage(); else Decor.box(); });
  addEventListener('keydown', e => {
    if (e.isComposing || Guide.active) return;
    if (e.key === 'Escape' && sheets.length) { sheets[sheets.length - 1](); return; }
    if (sheets.length) return;
    if (Decor.key(e)) { e.preventDefault(); return; }
    if (e.target.closest('input,textarea,select,[contenteditable]')) return;
    if (e.ctrlKey && e.code === 'KeyN') { e.preventDefault(); editEvent(null, View.day); }
    else if (e.key === 'PageUp') go(View.year, View.month - 1); else if (e.key === 'PageDown') go(View.year, View.month + 1); else if (e.code === 'KeyT' && !e.ctrlKey) goToday();
  });
  api.onSettings(s => { if (S.settings.anim !== s.anim) document.body.classList.toggle('still', !s.anim); Object.assign(S.settings, { pet: s.pet, sound: s.sound, anim: s.anim }); });
  api.onNewEvent(() => { if (!sheets.length && !Guide.active) editEvent(null, Core.ymd(new Date())); });
  api.onOpenDay(day => { if (Guide.active) return; sheets.slice().forEach(c => c()); goDay(day); });
  if (!S.settings.onboarded) Guide.welcome();
  let day = Core.ymd(new Date());
  setInterval(() => { const d = Core.ymd(new Date()); if (d !== day) { const was = View.day === day; day = d; if (was) goDay(d); else renderGrid(); } }, 30000);
})();
