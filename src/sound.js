/* 알림음: 파일 없이 WebAudio로 합성 */
const Chime = (() => {
  let ctx;
  // 한 옥타브쯤 낮은 음을 천천히 울리고, 날카로운 높은 소리는 걸러 낸다
  const SETS = {
    bell: ['딩동', [[440, 0], [349, .24]], 'sine', 1.1], marimba: ['마림바', [[262, 0], [330, .14], [392, .28]], 'sine', .5], drop: ['물방울', [[392, 0], [523, .16]], 'sine', .28], music: ['오르골', [[523, 0], [440, .22], [392, .44], [440, .7]], 'sine', 1.3]
  };
  function play(name, volume) {
    if (volume <= 0) return;
    ctx = ctx || new AudioContext(); ctx.resume();
    const [, notes, type, len] = SETS[name] || SETS.bell, t0 = ctx.currentTime + .03, soft = ctx.createBiquadFilter();
    soft.type = 'lowpass'; soft.frequency.value = 1400; soft.connect(ctx.destination);
    for (const [f, at] of notes) for (const [mul, g] of [[1, 1], [2, .1]]) {
      const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = f * mul;
      a.gain.setValueAtTime(0, t0 + at); a.gain.linearRampToValueAtTime(.2 * g * volume * volume, t0 + at + .035); a.gain.exponentialRampToValueAtTime(.0001, t0 + at + len);
      o.connect(a).connect(soft); o.start(t0 + at); o.stop(t0 + at + len + .05);
    }
  }
  return { SETS, play };
})();
