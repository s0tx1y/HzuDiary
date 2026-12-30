/* 첫 만남(이름 묻기)과 직접 해보는 튜토리얼 */
const Guide = (() => {
  const G = { active: false, welcome, tutorial };
  const buddy = () => h('div', { className: 'buddy', html: Art.pet(S.settings.petKind, S.settings) });

  const who = () => ({ icon: '혜주어리', usagi: '우사기' })[S.settings.petKind] || '몽글이';

  /* ── 첫 만남: 게임 대화창처럼 한 글자씩 말한다 ── */
  function welcome() {
    G.active = true; let timer, name = S.settings.name;
    const text = h('p', { 'aria-live': 'polite' }), acts = h('div', { className: 'say-acts' }), pal = buddy();
    const box = h('div', { className: 'say-box' }, h('span', { className: 'say-name' }, who()), text, acts);
    const root = h('div', { id: 'welcome', role: 'dialog', 'aria-modal': 'true', 'aria-label': '첫 만남' }, h('div', { className: 'floor', html: Art.torn(1600, theme().bottom) }), pal, box); document.body.append(root);
    function line(msg, build) {
      clearInterval(timer); acts.replaceChildren(); let i = 0; const chars = [...msg]; pal.classList.add('talk');
      const end = () => { clearInterval(timer); timer = null; text.textContent = msg; pal.classList.remove('talk'); box.onclick = null; const first = build(); acts.replaceChildren(...first); acts.querySelector('input,.pri')?.focus(); };
      if (!S.settings.anim) return end();
      text.textContent = ''; timer = setInterval(() => { text.textContent += chars[i++]; if (i >= chars.length) end(); }, 38); box.onclick = end; // 누르면 바로 다 보여준다
    }
    const b = (t, fn, pri) => h('button', { type: 'button', className: `btn${pri ? ' pri' : ''}`, onclick: e => { e.stopPropagation(); fn(); } }, t);
    const hello = () => line(`안녕하세요! 저는 ${who()}예요. 앞으로 일정을 잊지 않게 옆에서 챙겨드릴게요.`, () => [b('반가워!', ask, true)]);
    const ask = () => line('그런데… 뭐라고 불러드릴까요?', () => {
      const input = h('input', { type: 'text', maxLength: 12, value: name, placeholder: '이름이나 별명', 'aria-label': '이름', onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) ok(); } });
      const ok = () => { name = input.value.trim(); if (name) sure(); else { input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake'); input.focus(); } };
      return [input, b('이렇게 불러줘', ok, true)];
    });
    const sure = () => line(`${Core.call(name)}! 이렇게 부르면 될까요?`, () => [b('다시 적을래', ask), b('응, 좋아!', () => { S.settings.name = name; save('settings'); renderAgenda(); offer(); }, true)]);
    const offer = () => line(`반가워요, ${Core.call(name)}! 사용법을 직접 해보면서 배워볼까요? 3분이면 충분해요.`, () => [b('나중에 할래', () => done(false)), b('해볼래!', () => done(true), true)]);
    function done(go) {
      clearInterval(timer); root.remove(); G.active = false; S.settings.onboarded = true; save('settings');
      if (go) tutorial(); else { api.say(`${Core.call(name)}, 잘 부탁해요!\n튜토리얼은 설정에서 다시 볼 수 있어요`); }
    }
    hello();
  }

  /* ── 튜토리얼: 밝은 곳만 누를 수 있고, 실제로 해내면 다음으로 넘어간다 ── */
  function tutorial() {
    if (G.active) return; G.active = true;
    sheets.slice().reverse().forEach(c => c()); if (document.body.classList.contains('deco')) Decor.toggleMode(false); View.day = Core.ymd(new Date()); Planner.show('cal');
    const evs = new Set(S.events.map(e => e.id)), ids = () => Object.values(S.decor).flat().map(o => o.id), had = new Set(ids());
    const newEv = () => S.events.find(e => !evs.has(e.id)), newObj = () => Object.values(S.decor).flat().find(o => !had.has(o.id));
    const today = Core.ymd(new Date()), note = S.diary[today] && structuredClone(S.diary[today]), track = S.captions._track && structuredClone(S.captions._track), todos = () => ((S.diary[today] || {}).todos || []).length, hearts = () => Object.values(Planner.track().done).filter(l => l.includes(today)).length, line = () => $('.note textarea');
    let i = -1, mark, typed = 0, clicked = false, timer, raf, pos;
    const count = () => ids().filter(x => !had.has(x)).length;
    const STEPS = [
      { at: () => $('#add'), t: '일정부터 하나 만들어 볼까요? + 버튼을 눌러보세요.', ok: () => sheets.length },
      { at: () => $('.sheet .title')?.closest('.it'), t: '일정 이름을 적어보세요. 예를 들면 ‘산책하기’!', init: () => $('.sheet .title').focus(), ok: () => $('.sheet .title').value.trim() && Date.now() - typed > 1300, enter: () => $('.sheet .title').value.trim() },
      { at: () => $('.sheet .sel-chips'), t: '언제 알려드릴까요? 원하는 알림을 눌러 켜고 꺼보세요. 여러 개도 돼요.', ok: () => clicked, wait: 900 },
      { at: () => $('.sheet header button:last-child'), t: '날짜, 반복, 색도 여기서 정해요. 이제 ‘추가’를 눌러 저장해요.', ok: newEv },
      { at: () => $('.agenda .tick'), t: '달력에 들어갔어요! 끝낸 일은 동그라미를 눌러 체크해요.', ok: () => newEv()?.doneDates?.length, wait: 500 },
      { at: () => $('#deco'), t: '이번엔 달력을 꾸며볼게요. ‘꾸미기’를 눌러보세요.', ok: () => document.body.classList.contains('deco') },
      { at: () => $('#drawer .stk'), t: '마음에 드는 스티커를 하나 눌러 붙여보세요.', ok: count },
      { at: () => $(`.obj[data-id="${newObj()?.id}"]`), allow: '#page', pad: 34, t: '스티커를 잡고 끌어서 옮겨보세요. 모서리 점은 크기, 위쪽 점은 회전이에요.', init: () => { const o = newObj(); mark = o.x + '|' + o.y + '|' + o.w + '|' + o.rot; }, ok: () => { const o = newObj(); return !pos && o && mark !== o.x + '|' + o.y + '|' + o.w + '|' + o.rot; }, wait: 500 },
      { at: () => $('#drawer .seg'), t: '글씨, 마스킹 테이프, 내 이미지 스티커도 여기 있어요. ‘글씨’를 눌러 구경해 보세요.', ok: () => $('#drawer .scroll')?.dataset.tab === 'text', wait: 900 },
      { at: () => $('#drawer .top .txt'), t: '다 꾸몄으면 ‘완료’를 눌러 달력으로 돌아가요.', ok: () => !document.body.classList.contains('deco') },
      { at: () => $('.note .face'), t: '하루 기록도 남겨볼까요? 동그란 ‘기분’을 눌러보세요.', ok: () => $('.pop .moods') },
      { at: () => $('.pop .moods') || $('.note .face'), t: '오늘은 어떤 하루였나요? 하나를 고르면 달력에도 작게 붙어요.', ok: () => clicked && !$('.pop') && (S.diary[today] || {}).mood, wait: 700 },
      { at: () => $('.note'), t: '옆에는 한 줄 일기를 적어보세요. 다 적으면 Enter를 눌러요.', init: () => { mark = line().value; line().focus(); }, ok: () => { const v = line().value; return v.trim() && (typed === 1 || (v !== mark && Date.now() - typed > 1800)); }, enter: () => line().value.trim() },
      { at: () => $('#views [data-v=day]'), t: '위쪽 ‘하루’를 눌러보세요. 하루를 한 페이지에 적는 곳이에요.', ok: () => Planner.view() === 'day' },
      { at: () => $('.addline'), t: '할 일을 하나 적고 Enter를 눌러보세요. 하트를 누르면 다 한 일이 돼요.', init: () => { mark = todos(); $('#todo-new').focus(); }, ok: () => todos() > mark, wait: 700 },
      { at: () => $('#views [data-v=track]'), t: '날씨, 시간표, 물도 여기에 적어요. 다음은 ‘습관’이에요.', ok: () => Planner.view() === 'track' },
      { at: () => $('.sheet') || $('.ideas') || $('#habit-add'), t: '매일 이어가고 싶은 습관을 하나 골라보세요.', init: () => { mark = Planner.track().habits.length; }, ok: () => Planner.track().habits.length > mark, wait: 400 },
      { at: () => [...document.querySelectorAll(`.hx[data-d="${today}"]`)].pop(), t: '오늘 칸을 눌러 하트를 채워보세요. 한 달이 하트로 쌓여요.', init: () => { mark = hearts(); }, ok: () => hearts() !== mark, wait: 800 },
      { at: () => $('#views [data-v=cal]'), t: '이제 ‘달력’으로 돌아가요.', ok: () => Planner.view() === 'cal' },
      { at: () => $('#gear'), t: '이번엔 설정을 열어보세요. 테마, 글꼴, 소리, 이름을 바꿀 수 있어요.', ok: () => sheets.length },
      { at: () => $('#try-alert'), t: '‘알림 미리 보기’를 눌러보세요. 화면 구석에서 제가 어떻게 알려드리는지 보여드릴게요.', ok: () => clicked, wait: 1600 },
      { at: () => $('.icons'), t: `앱 아이콘도 고를 수 있어요. 마음에 드는 색을 눌러보세요.${S.settings.pet && S.settings.petKind === 'icon' ? ' 바탕화면에 있는 저도 함께 바뀌어요!' : ''}`, ok: () => clicked, wait: 1200 },
      { at: () => $('#backup'), t: '마지막이에요! ‘저장’을 누르면 모든 기록을 파일 하나로 보관해요. 저장할 곳을 고르거나, 지금은 취소해도 괜찮아요.', init: () => { mark = backup.count || 0; }, ok: () => (backup.count || 0) > mark, wait: 500 }
    ];
    const hole = h('div', { className: 'hole' }), text = h('p', { 'aria-live': 'polite' }), prog = h('i'), num = h('small'), foot = h('div', { className: 'row sp' }, num, h('button', { type: 'button', className: 'txt', onclick: () => finish() }, '그만하기'));
    const card = h('div', { className: 'coach', role: 'dialog', 'aria-label': '튜토리얼' }, buddy(), h('div', { className: 'coach-in' }, text, h('div', { className: 'prog' }, prog), foot));
    const root = h('div', { id: 'coach' }, hole, card); document.body.append(root);
    const cur = () => STEPS[i];
    const allowed = n => { if (!n || !n.closest) return false; if (card.contains(n)) return true; if (!cur()) return false; const t = cur().at(); return !!(t && t.contains(n)) || !!(cur().allow && n.closest(cur().allow)); };
    const gate = e => { if (allowed(e.target)) { if (e.type === 'click' && !card.contains(e.target) && e.target.closest('button')) clicked = true; if (e.type === 'pointerdown') pos = true; return; } e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'pointerdown') { hole.classList.remove('nudge'); void hole.offsetWidth; hole.classList.add('nudge'); } };
    const release = () => { pos = false; };
    const keys = e => {
      if (e.key === 'Enter' && !e.isComposing && cur()?.enter) { e.preventDefault(); e.stopImmediatePropagation(); if (cur().enter()) typed = 1; return; }
      if (e.key === 'Tab' || (e.key !== 'Escape' && allowed(e.target))) return; e.preventDefault(); e.stopImmediatePropagation();
    };
    const type = () => { typed = Date.now(); };
    const GATED = ['pointerdown', 'mousedown', 'click', 'dblclick', 'dragstart', 'paste', 'drop'];
    GATED.forEach(n => addEventListener(n, gate, true)); addEventListener('pointerup', release, true); addEventListener('keydown', keys, true); addEventListener('input', type, true);
    function next() {
      i++; clicked = false; pos = false; typed = Date.now(); timer = null;
      if (i >= STEPS.length) return ending();
      const s = cur(); s.at()?.scrollIntoView({ block: 'nearest' }); s.init && s.init(); text.textContent = s.t; num.textContent = `${i + 1} / ${STEPS.length}`; prog.style.width = `${(i + 1) / STEPS.length * 100}%`;
      card.classList.remove('hopin'); void card.offsetWidth; card.classList.add('hopin');
    }
    function place() {
      raf = requestAnimationFrame(place); const s = cur(); if (!s) return; const t = s.at(), W = innerWidth, H = innerHeight, cw = card.offsetWidth, ch = card.offsetHeight;
      if (!timer && s.ok()) timer = setTimeout(next, s.wait || 250);
      if (!t) return; const r = t.getBoundingClientRect(), p = s.pad || 8, a = { l: Math.max(4, r.left - p), t: Math.max(4, r.top - p), r: Math.min(W - 4, r.right + p), b: Math.min(H - 4, r.bottom + p) }, sc = t.closest('.scroll');
      if (sc) { const q = sc.getBoundingClientRect(); a.t = Math.max(a.t, q.top); a.b = Math.min(a.b, q.bottom); }
      Object.assign(hole.style, { left: `${a.l}px`, top: `${a.t}px`, width: `${a.r - a.l}px`, height: `${a.b - a.t}px` });
      const mx = Math.min(W - cw - 12, Math.max(12, (a.l + a.r - cw) / 2)), my = Math.min(H - ch - 12, Math.max(12, (a.t + a.b - ch) / 2));
      const [x, y] = a.b + ch + 24 < H ? [mx, a.b + 12] : a.t - ch - 24 > 0 ? [mx, a.t - ch - 12] : a.l - cw - 24 > 0 ? [a.l - cw - 12, my] : a.r + cw + 24 < W ? [a.r + 12, my] : [mx, H - ch - 12];
      card.style.transform = `translate(${x}px,${y}px)`;
    }
    function ending() {
      sheets.slice().reverse().forEach(c => c()); cancelAnimationFrame(raf); hole.remove(); root.classList.add('end'); card.style.transform = ''; prog.style.width = '100%';
      text.textContent = `잘했어요, ${Core.call(S.settings.name || '친구')}! 창을 닫아도 저는 바탕화면에 있어요. 한 번 누르면 오늘 일정을 말하고, 두 번 누르면 다이어리를 열어요.`;
      foot.replaceChildren(h('button', { type: 'button', className: 'btn', onclick: () => finish(true) }, '연습한 것 지우기'), h('button', { type: 'button', className: 'btn pri', onclick: () => finish() }, '시작하기')); foot.querySelector('.pri').focus();
    }
    function finish(clean) {
      cancelAnimationFrame(raf); clearTimeout(timer); GATED.forEach(n => removeEventListener(n, gate, true)); removeEventListener('pointerup', release, true); removeEventListener('keydown', keys, true); removeEventListener('input', type, true);
      root.remove(); G.active = false; sheets.slice().reverse().forEach(c => c()); if (document.body.classList.contains('deco')) Decor.toggleMode(false);
      if (clean) { S.events = S.events.filter(e => evs.has(e.id)); for (const k in S.decor) S.decor[k] = S.decor[k].filter(o => had.has(o.id)); if (note) S.diary[today] = note; else delete S.diary[today]; const c = { ...S.captions }; if (track) c._track = track; else delete c._track; S.captions = c; save('captions'); save('decor'); save('diary'); Decor.reset(); eventsChanged(); renderGrid(); renderAgenda(); Decor.render(); }
      Planner.show('cal');
    }
    next(); place();
  }
  return G;
})();
