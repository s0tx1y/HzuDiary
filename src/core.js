/* 날짜·반복·알림 계산. 화면/메인/펫/테스트가 함께 쓰는 순수 함수 모음 */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Core = make();
})(this, function () {
  const MIN = 60000, DAY = 86400000;
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
  const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / DAY);
  const lastDom = d => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

  /** day가 이 일정의 (반복 포함) 시작일인가 */
  function startsOn(ev, day) {
    if (day < ev.date) return false;
    if (ev.until && day > ev.until) return false;
    if (ev.exdates && ev.exdates.includes(day)) return false;
    if (day === ev.date) return true;
    const a = parse(ev.date), b = parse(day);
    const sameDom = b.getDate() === Math.min(a.getDate(), lastDom(b));
    switch (ev.repeat) {
      case 'daily': return true;
      case 'weekly': return diffDays(ev.date, day) % 7 === 0;
      case 'monthly': return sameDom;
      case 'yearly': return a.getMonth() === b.getMonth() && sameDom;
      default: return false;
    }
  }
  /** day에 걸쳐 있는 회차의 시작일, 없으면 null */
  function occurrenceOn(ev, day) {
    const span = ev.endDate ? Math.max(0, Math.min(60, diffDays(ev.date, ev.endDate))) : 0;
    for (let k = 0; k <= span; k++) { const s = addDays(day, -k); if (startsOn(ev, s)) return s; }
    return null;
  }
  function eventsOn(events, day) {
    const out = [];
    for (const ev of events) { const occ = occurrenceOn(ev, day); if (occ) out.push({ ev, occ, done: isDone(ev, occ) }); }
    return out.sort((a, b) => (b.ev.allDay - a.ev.allDay) || (a.ev.time || '').localeCompare(b.ev.time || '') || a.ev.title.localeCompare(b.ev.title));
  }
  const isDone = (ev, occ) => !!(ev.doneDates && ev.doneDates.includes(occ));
  /** 종일 일정은 아침 9시를 기준으로 알린다 */
  function startTime(ev, occ) {
    const d = parse(occ); const [h, m] = (ev.allDay ? '09:00' : ev.time).split(':').map(Number);
    d.setHours(h, m, 0, 0); return d.getTime();
  }
  function clock(ms) {
    const d = new Date(ms), h = d.getHours(), m = d.getMinutes();
    return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${m ? ` ${m}분` : ''}`;
  }
  function span(ms) {
    const t = Math.max(1, Math.round(ms / MIN)), h = Math.floor(t / 60), m = t % 60;
    return h ? `${h}시간${m ? ` ${m}분` : ''}` : `${m}분`;
  }
  /** 펫이 말하는 문장. item = {title,start,allDay} */
  const call = name => /님$/.test(name) ? name : `${name}님`;
  function message(item, now, name) {
    const s = plain(item, now); return name ? `${call(name)}, ${s}` : s;
  }
  function plain(item, now) {
    const t = `‘${item.title}’`;
    const days = diffDays(ymd(new Date(now)), ymd(new Date(item.start)));
    const dayWord = days === 1 ? '내일' : days === 2 ? '모레' : `${days}일 뒤에`;
    if (item.allDay) {
      if (days === 0) return `오늘은 ${t} 있는 날이에요~`;
      if (days < 0) return `${t} 일정이 지나갔어요`;
      return `${dayWord} ${t} 일정이 있어요~`;
    }
    const d = item.start - now;
    if (d < -MIN) return d > -DAY ? `${t} 일정이 ${span(-d)} 전에 시작됐어요` : `${t} 일정이 지나갔어요`;
    if (d < MIN / 2) return `지금 ${t} 시간이에요!`;
    if (days === 0) return `오늘 ${span(d)} 뒤에 ${t} 일정이 있어요~`;
    return `${dayWord} ${clock(item.start)}에 ${t} 일정이 있어요~`;
  }
  /** 펫별 말투: 우사기는 줄마다 "야하!(뜻)"처럼 소리와 뜻을 함께 말한다 */
  const SOUNDS = [[/지금 .*시간이에요/, '끼야!!'], [/안녕|아침|오후|저녁|반가|부탁/, '우나!'], [/없어요/, '푸루루~'], [/지나갔|시작됐/, '하아?'], [/모두 \d+개/, '오에?'], [/알려줄게|지켜볼게/, '우라!'], [/일정이 있어요|있는 날/, '야하!']];
  function voice(kind, text) {
    if (kind !== 'usagi') return text;
    return text.split('\n').map(l => { if (!l || l[0] === '(') return l; const bare = l.replace(/‘.*’/g, ''); return `${(SOUNDS.find(([re]) => re.test(bare)) || [0, '하!'])[1]}(${l})`; }).join('\n');
  }
  const item = (ev, occ) => ({ id: ev.id, occ, title: ev.title, start: startTime(ev, occ), allDay: !!ev.allDay });

  /**
   * 지금 울려야 할 알림. fired에 있는 키는 제외한다.
   * 컴퓨터가 꺼져 있던 동안 놓친 알림도 일정 시작 10분 뒤까지는 울리고,
   * 한 일정에 밀린 알림이 여럿이면 한 번으로 묶는다. (일정을 저장하기 전 시각의 알림은 건너뜀)
   */
  function dueAlerts(events, now, fired) {
    const today = ymd(new Date(now)), out = [];
    for (const ev of events) {
      const alerts = ev.alerts || []; if (!alerts.length) continue;
      const maxDays = Math.ceil(Math.max(...alerts) / 1440) + 1;
      for (let k = -1; k <= maxDays; k++) {
        const occ = addDays(today, k);
        if (!startsOn(ev, occ) || isDone(ev, occ)) continue;
        const start = startTime(ev, occ);
        const limit = ev.allDay ? parse(addDays(occ, 1)).getTime() : start + 10 * MIN;
        if (now >= limit) continue;
        const keys = alerts.filter(a => { const t = start - a * MIN; return t <= now && t >= (ev.updatedAt || 0) - MIN; })
          .map(a => `${ev.id}|${start}|${a}`).filter(key => !fired[key]);
        if (keys.length) out.push({ keys, item: item(ev, occ) });
      }
    }
    return out.sort((a, b) => a.item.start - b.item.start);
  }
  /** 오늘 남은 일정 (완료 제외). 종일 일정은 뒤로 */
  function todayLeft(events, now) {
    const today = ymd(new Date(now));
    return eventsOn(events, today).filter(x => !x.done && (x.ev.allDay || (x.occ === today && startTime(x.ev, x.occ) > now)))
      .map(x => x.ev.allDay ? { ...item(x.ev, x.occ), start: startTime(x.ev, today) } : item(x.ev, x.occ))
      .sort((a, b) => (a.allDay - b.allDay) || a.start - b.start);
  }
  function digest(events, now, name) {
    const left = todayLeft(events, now);
    if (!left.length) return `${name ? call(name) + ', ' : ''}오늘 남은 일정이 없어요. 편하게 보내요~`;
    const first = message(left[0], now, name);
    return left.length === 1 ? first : `${first}\n남은 일정은 모두 ${left.length}개예요`;
  }
  /** 조용한 시간. from>to이면 자정을 넘긴다 */
  function inQuiet(q, now) {
    if (!q || !q.on || q.from === q.to) return false;
    const d = new Date(now), t = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    return q.from < q.to ? t >= q.from && t < q.to : t >= q.from || t < q.to;
  }
  function monthGrid(year, month, weekStart) {
    const first = new Date(year, month, 1), lead = (first.getDay() - weekStart + 7) % 7;
    const rows = Math.ceil((lead + new Date(year, month + 1, 0).getDate()) / 7), start = ymd(new Date(year, month, 1 - lead));
    return Array.from({ length: rows * 7 }, (_, i) => addDays(start, i));
  }
  /* ── 공휴일 ── 이름, 월일(l: 음력), 대체공휴일이 시작된 해, 공휴일이 된 해 */
  const FIXED = [['신정', '01-01'], ['삼일절', '03-01', 2022], ['노동절', '05-01', 2026, 2026], ['어린이날', '05-05', 2014], ['현충일', '06-06'], ['제헌절', '07-17', 2026, 2026], ['광복절', '08-15', 2021], ['개천절', '10-03', 2021], ['한글날', '10-09', 2021], ['성탄절', '12-25', 2023]];
  // 선거일과 임시공휴일은 그때그때 정해지므로 직접 적는다
  const EXTRA = { '2024-04-10': '국회의원 선거일', '2024-10-01': '임시공휴일', '2025-01-27': '임시공휴일', '2025-06-03': '대통령 선거일', '2026-06-03': '지방선거일', '2028-04-12': '국회의원 선거일' };
  const LUNAR = new Intl.DateTimeFormat('en-u-ca-dangi', { month: 'numeric', day: 'numeric', timeZone: 'UTC' });
  const years = {};
  /** 그해의 공휴일 { '2026-12-25': '성탄절' } */
  function holidays(y) {
    if (years[y]) return years[y];
    const names = {}, put = (d, n) => { (names[d] = names[d] || []).push(n); }, subs = [], lunar = {};
    for (let d = `${y}-01-15`; d < `${y}-10-20`; d = addDays(d, 1)) {
      const [yy, m, dd] = d.split('-').map(Number), k = LUNAR.formatToParts(Date.UTC(yy, m - 1, dd)).filter(p => p.type === 'month' || p.type === 'day').map(p => p.value).join('/');
      if (k === '1/1' || k === '4/8' || k === '8/15') lunar[k] = lunar[k] || d;
    }
    for (const [n, md, , from] of FIXED) if (!from || y >= from) put(`${y}-${md}`, n);
    put(lunar['4/8'], '부처님오신날');
    for (const [k, n] of [['1/1', '설날'], ['8/15', '추석']]) { put(addDays(lunar[k], -1), n + ' 연휴'); put(lunar[k], n); put(addDays(lunar[k], 1), n + ' 연휴'); }
    for (const d in EXTRA) if (d.startsWith(y + '-')) put(d, EXTRA[d]);
    // 설·추석은 일요일이나 다른 공휴일과 겹칠 때 연휴 다음 날, 나머지는 토·일요일이나 다른 공휴일과 겹칠 때 쉰다
    const wd = d => parse(d).getDay(), done = new Set();
    for (const [k, n] of [['1/1', '설날'], ['8/15', '추석']]) {
      const block = [-1, 0, 1].map(i => addDays(lunar[k], i)), hit = y >= 2014 && block.find(d => !wd(d) || names[d].length > 1);
      if (hit) { subs.push([block[2], n]); block.forEach(d => done.add(d)); }
    }
    for (const [n, md, since] of [...FIXED, ['부처님오신날', lunar['4/8'].slice(5), 2023]]) {
      const d = `${y}-${md}`; if (!since || y < since || done.has(d)) continue;
      if (wd(d) % 6 === 0 || names[d].length > 1) { subs.push([d, n]); done.add(d); }
    }
    for (const [from, n] of subs.sort()) { let d = addDays(from, 1); while (names[d] || wd(d) % 6 === 0) d = addDays(d, 1); put(d, `대체공휴일(${n})`); }
    return years[y] = Object.fromEntries(Object.entries(names).map(([d, n]) => [d, n.join(' · ')]));
  }
  const holidayOn = day => holidays(+day.slice(0, 4))[day] || '';
  const DEFAULTS = {
    v: 0, name: '', onboarded: false, theme: 'auto', custom: { panel: '#fdece6', a: '#f9c4c4', b: '#fff8d2', bottom: '#b1dbcf', accent: '#e8837f' },
    ratio: '16:10', weekStart: 0, holidays: true, font: 'Pretendard', textSize: 1, snap: true,
    anim: true, sound: true, volume: 0.4, chime: 'bell',
    pet: true, icon: 'pink', iconImg: '', petKind: 'icon', petSize: 1, petWalk: true, petPos: null,
    nudge: 60, greet: true, quiet: { on: true, from: '22:00', to: '08:00' }, notify: false, autoStart: false
  };
  return { MIN, DAY, ymd, parse, addDays, diffDays, startsOn, occurrenceOn, eventsOn, isDone, startTime, clock, span, call, message, voice, dueAlerts, todayLeft, digest, inQuiet, monthGrid, holidays, holidayOn, DEFAULTS };
});
