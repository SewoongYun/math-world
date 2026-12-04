/* 수학 섬 여행 — 소리 (효과음과 배경음)
   소리 파일 없이 브라우저가 그 자리에서 만들어 냅니다. 배경음은 섬마다(그리고 도서관 안에서) 다른 곡이 나옵니다. 「♪」 단추로 끄고 켤 수 있고, 고른 대로 이 기기에 기억됩니다. */
(function () {
  'use strict';
  const KEY = 'math-world-sound', AC = window.AudioContext || window.webkitAudioContext;
  let on = true; try { on = localStorage.getItem(KEY) !== '0'; } catch (e) {}
  let ctx = null, master = null, music = null, timer = null, stepN = 0, nextT = 0, playing = false, held = false;
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);

  function ensure() {
    if (ctx || !AC) return ctx;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = on ? 1 : 0; master.connect(ctx.destination);
    const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 2200; soft.connect(master);
    music = ctx.createGain(); music.gain.value = .55; music.connect(soft);
    return ctx;
  }
  function tone(type, f0, f1, t, dur, vol, dest) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + .03);
  }
  let noiseBuf = null;
  function noise(t, dur, vol, freq, dest) {
    if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .3), ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || master); s.start(t); s.stop(t + dur + .02);
  }
  const seq = (type, notes, t, gap, dur, vol) => notes.forEach((n, k) => tone(type, midi(n), 0, t + k * gap, dur, vol));

  /* 효과음 */
  const FX = {
    step: t => noise(t, .05, .045, 700 + Math.random() * 500),
    jump: t => tone('square', 280, 600, t, .13, .04),
    land: t => noise(t, .09, .09, 380),
    slide: t => { for (let k = 0; k < 6; k++) noise(t + k * .28, .34, .05 + k * .012, 500 + k * 260); tone('sine', 330, 880, t, 1.5, .035); },
    acorn: t => seq('square', [84, 91], t, .07, .11, .045),
    click: t => tone('square', 540, 0, t, .04, .03),
    open: t => seq('triangle', [72, 79], t, .06, .13, .08),
    door: t => { noise(t, .1, .22, 320); tone('sine', 150, 88, t, .2, .22); tone('square', 233, 175, t + .14, .22, .028); },
    exit: t => seq('triangle', [67, 72], t, .07, .14, .07),
    map: t => tone('triangle', 620, 880, t, .1, .06),
    talk: t => { for (let k = 0; k < 3; k++) tone('square', 360 + Math.random() * 200, 0, t + k * .07, .05, .028); },
    right: t => seq('square', [72, 76, 79, 84], t, .08, .16, .045),
    wrong: t => { tone('sawtooth', 208, 150, t, .26, .05); tone('sawtooth', 156, 110, t + .02, .26, .04); },
    stamp: t => { noise(t, .14, .3, 240); tone('sine', 120, 52, t, .22, .3); seq('square', [79, 84, 88, 91], t + .2, .08, .2, .045); },
    fanfare: t => { seq('square', [72, 72, 72, 76, 79, 76, 79, 84], t, .13, .2, .05); seq('triangle', [48, 48, 55, 60], t, .26, .3, .1); tone('triangle', midi(84), 0, t + 1.04, .9, .08); }
  };

  /* 배경음: 섬마다 다른 여덟 마디 — 낮은 음, 잔물결 같은 화음, 가락 (가락은 한 마디에 여덟 칸, 0 은 쉼)
     beat 한 칸 길이(초) · bars 마디별 화음 · turn 일곱째 마디 뒤쪽 화음 · lead 가락 음색 · arp 0 이면 잔물결 없음 · tick 째깍 소리 */
  const CH = { C: [48, 52, 55], Am: [45, 48, 52], F: [41, 45, 48], G: [43, 47, 50], Em: [40, 43, 47], Dm: [50, 53, 57], D: [50, 54, 57], Bm: [47, 50, 54], A: [45, 49, 52], Bb: [46, 50, 53], 'F#m': [42, 45, 49] };
  const ARP = [0, 1, 2, 1, 3, 2, 1, 2];
  const THEMES = {
    plaza: { beat: .31, bars: ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'C'], turn: 'G',                    // 출발 섬: 느긋한 다장조
      tune: [76, 0, 79, 0, 76, 0, 72, 0,  72, 0, 76, 0, 81, 0, 79, 0,  81, 0, 0, 77, 0, 81, 79, 77,  79, 0, 0, 0, 74, 0, 71, 0,
             72, 0, 76, 0, 79, 0, 84, 0,  83, 0, 79, 0, 76, 0, 79, 0,  81, 0, 77, 0, 79, 0, 83, 0,  84, 0, 0, 0, 0, 0, 0, 0] },
    autumn: { beat: .37, bars: ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'Am'],                             // 도서관 섬: 차분한 가단조
      tune: [69, 0, 72, 0, 76, 0, 72, 0,  77, 0, 76, 0, 72, 0, 69, 0,  67, 0, 72, 0, 76, 0, 79, 0,  74, 0, 0, 71, 0, 74, 0, 0,
             76, 0, 81, 0, 79, 0, 76, 0,  77, 0, 72, 0, 69, 0, 72, 0,  71, 0, 74, 0, 79, 0, 77, 0,  76, 0, 0, 0, 69, 0, 0, 0] },
    carnival: { beat: .23, lead: 'square', vol: .036, bars: ['G', 'C', 'G', 'D', 'Em', 'C', 'D', 'G'],   // 확률과 통계 섬: 통통 튀는 놀이공원
      tune: [79, 0, 83, 79, 86, 0, 83, 0,  76, 0, 79, 76, 84, 0, 79, 0,  79, 0, 83, 79, 86, 0, 83, 0,  81, 0, 78, 81, 74, 0, 0, 0,
             76, 0, 79, 76, 83, 0, 79, 0,  76, 0, 79, 76, 84, 0, 79, 0,  81, 0, 78, 0, 81, 0, 86, 0,  83, 0, 86, 0, 79, 0, 0, 0] },
    harvest: { beat: .34, bars: ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'F'], turn: 'C',                 // 경제 수학 섬: 들판 같은 바장조
      tune: [72, 0, 77, 0, 81, 0, 77, 0,  79, 0, 76, 0, 72, 0, 76, 0,  77, 0, 74, 0, 69, 0, 74, 0,  77, 0, 0, 74, 0, 70, 0, 0,
             72, 0, 77, 0, 81, 0, 84, 0,  79, 0, 76, 0, 79, 0, 84, 0,  82, 0, 77, 0, 76, 0, 79, 0,  77, 0, 0, 0, 0, 0, 0, 0] },
    snow: { beat: .4, lead: 'sine', vol: .07, bars: ['D', 'Bm', 'G', 'A', 'D', 'F#m', 'G', 'D'], turn: 'A',   // 대수 섬: 맑은 종소리
      tune: [78, 0, 81, 0, 86, 0, 81, 0,  78, 0, 83, 0, 86, 0, 83, 0,  79, 0, 83, 0, 86, 0, 0, 83,  85, 0, 0, 0, 81, 0, 76, 0,
             78, 0, 81, 0, 86, 0, 90, 0,  85, 0, 81, 0, 78, 0, 81, 0,  83, 0, 79, 0, 81, 0, 85, 0,  86, 0, 0, 0, 0, 0, 0, 0] },
    steel: { beat: .26, lead: 'square', vol: .034, tick: true, bars: ['Dm', 'Dm', 'G', 'G', 'Bb', 'C', 'A', 'Dm'],   // 수학 발명가의 섬: 째깍째깍 작업장
      tune: [74, 74, 77, 0, 81, 0, 77, 0,  74, 74, 77, 0, 81, 0, 86, 0,  79, 79, 83, 0, 86, 0, 83, 0,  79, 0, 77, 0, 74, 0, 71, 0,
             77, 77, 82, 0, 86, 0, 82, 0,  79, 79, 84, 0, 88, 0, 84, 0,  85, 0, 81, 0, 76, 0, 81, 0,  86, 0, 0, 0, 81, 0, 74, 0] },
    library: { beat: .46, lead: 'sine', vol: .06, arp: 0, bars: ['C', 'F', 'C', 'G', 'Am', 'F', 'G', 'C'],          // 도서관 안: 조용한 자장가
      tune: [76, 0, 0, 0, 79, 0, 0, 0,  81, 0, 0, 0, 77, 0, 0, 0,  76, 0, 0, 79, 0, 0, 84, 0,  83, 0, 0, 0, 79, 0, 0, 0,
             81, 0, 0, 0, 76, 0, 0, 0,  77, 0, 0, 81, 0, 0, 84, 0,  83, 0, 0, 0, 86, 0, 0, 0,  84, 0, 0, 0, 0, 0, 0, 0] },
    aqua: { beat: .43, lead: 'sine', vol: .065, arpType: 'triangle', arp: .02, bars: ['Am', 'F', 'C', 'Em', 'Am', 'F', 'G', 'Am'],   // 바닷속 수족관: 물결처럼 느린 곡
      tune: [81, 0, 0, 76, 0, 0, 84, 0,  81, 0, 0, 0, 77, 0, 0, 0,  79, 0, 0, 76, 0, 0, 84, 0,  83, 0, 0, 0, 79, 0, 0, 0,
             81, 0, 0, 84, 0, 0, 88, 0,  86, 0, 0, 0, 81, 0, 0, 0,  83, 0, 0, 79, 0, 0, 86, 0,  81, 0, 0, 0, 0, 0, 0, 0] }
  };
  let theme = THEMES.plaza, bus = null;
  function schedule() {
    if (!ctx || !playing) return;
    if (!bus) { bus = ctx.createGain(); bus.connect(music); }
    const T = theme, BEAT = T.beat;
    while (nextT < ctx.currentTime + .6) {
      const s = stepN % 64, bar = s >> 3, k = s & 7, ch = CH[bar === 6 && k >= 4 && T.turn ? T.turn : T.bars[bar]], t = Math.max(nextT, ctx.currentTime + .02);
      if (k === 0) tone('triangle', midi(ch[0] - 12), 0, t, BEAT * 3.6, .1, bus);
      if (k === 4) tone('triangle', midi(ch[2] - 12), 0, t, BEAT * 2.4, .07, bus);
      if (T.arp !== 0) tone(T.arpType || 'square', midi([ch[0], ch[1], ch[2], ch[0] + 12][ARP[k]] + 12), 0, t, BEAT * .9, T.arp || .013, bus);
      if (T.tick && (k & 1)) noise(t, .03, .018, 5200, bus);
      if (T.tune[s]) { let len = 1; while (len < 6 && !T.tune[(s + len) % 64]) len++; tone(T.lead || 'triangle', midi(T.tune[s]), 0, t, BEAT * (len + .6), T.vol || .055, bus); }
      nextT += BEAT; stepN++;
    }
  }
  /* 곡 바꾸기: 치던 곡은 스르르 줄이고, 새 곡은 첫 마디부터 */
  function setTheme(name) {
    const T = THEMES[name]; if (!T || T === theme) return;
    theme = T;
    if (!ctx || !bus) return;
    const now = ctx.currentTime, old = bus;
    old.gain.setTargetAtTime(0, now, .12); setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 2500);
    bus = ctx.createGain(); bus.gain.setValueAtTime(0, now); bus.gain.linearRampToValueAtTime(1, now + .6); bus.connect(music);
    stepN = 0; nextT = now + .3;
  }
  function sync() {                                     // 켜져 있고, 여행 중이고, 다른 화면에 가려지지 않았을 때만 배경음
    const want = on && playing && !held && !document.hidden;
    if (!ctx) return;
    if (want && !timer) { nextT = ctx.currentTime + .1; timer = setInterval(schedule, 200); schedule(); }
    if (!want && timer) { clearInterval(timer); timer = null; }
    music.gain.setTargetAtTime(want ? .55 : 0, ctx.currentTime, .15);
  }
  document.addEventListener('visibilitychange', sync);

  window.SFX = {
    on: () => on,
    theme: setTheme,                                                                                          // 섬·건물에 따라 배경음 바꾸기 (world.js 가 부름)
    start() { if (!ensure()) return; if (ctx.state === 'suspended') ctx.resume(); playing = true; sync(); },   // 여행을 시작할 때(누르는 순간) 부름
    hold(h) { held = !!h; sync(); },                                                                          // 작품을 보는 동안 배경음 멈춤
    set(v) { on = !!v; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} if (ctx) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .03); sync(); },
    play(name) { if (!on || !ctx || ctx.state !== 'running' || document.hidden || !FX[name]) return; try { FX[name](ctx.currentTime + .005); } catch (e) {} }
  };
})();
