/* 수학 섬 여행 — 소리 (효과음과 배경음)
   소리 파일 없이 브라우저가 그 자리에서 만들어 냅니다. 「♪」 단추로 끄고 켤 수 있고, 고른 대로 이 기기에 기억됩니다. */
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
  function noise(t, dur, vol, freq) {
    if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .3), ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + .02);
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

  /* 배경음: 느긋한 여덟 마디 (다장조) — 낮은 음, 잔물결 같은 화음, 가락 */
  const BEAT = .31, CH = { C: [48, 52, 55], Am: [45, 48, 52], F: [41, 45, 48], G: [43, 47, 50], Em: [40, 43, 47] };
  const BARS = ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'C'];
  const TUNE = [76, 0, 79, 0, 76, 0, 72, 0,  72, 0, 76, 0, 81, 0, 79, 0,  81, 0, 0, 77, 0, 81, 79, 77,  79, 0, 0, 0, 74, 0, 71, 0,
                72, 0, 76, 0, 79, 0, 84, 0,  83, 0, 79, 0, 76, 0, 79, 0,  81, 0, 77, 0, 79, 0, 83, 0,  84, 0, 0, 0, 0, 0, 0, 0];
  const ARP = [0, 1, 2, 1, 3, 2, 1, 2];
  function schedule() {
    if (!ctx || !playing) return;
    while (nextT < ctx.currentTime + 1.2) {
      const s = stepN % 64, bar = s >> 3, k = s & 7, ch = CH[bar === 6 && k >= 4 ? 'G' : BARS[bar]], t = Math.max(nextT, ctx.currentTime + .02);
      if (k === 0) tone('triangle', midi(ch[0] - 12), 0, t, BEAT * 3.6, .1, music);
      if (k === 4) tone('triangle', midi(ch[2] - 12), 0, t, BEAT * 2.4, .07, music);
      tone('square', midi([ch[0], ch[1], ch[2], ch[0] + 12][ARP[k]] + 12), 0, t, BEAT * .9, .013, music);
      if (TUNE[s]) { let len = 1; while (len < 6 && !TUNE[(s + len) % 64]) len++; tone('triangle', midi(TUNE[s]), 0, t, BEAT * (len + .6), .055, music); }
      nextT += BEAT; stepN++;
    }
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
    start() { if (!ensure()) return; if (ctx.state === 'suspended') ctx.resume(); playing = true; sync(); },   // 여행을 시작할 때(누르는 순간) 부름
    hold(h) { held = !!h; sync(); },                                                                          // 작품을 보는 동안 배경음 멈춤
    set(v) { on = !!v; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} if (ctx) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .03); sync(); },
    play(name) { if (!on || !ctx || ctx.state !== 'running' || document.hidden || !FX[name]) return; try { FX[name](ctx.currentTime + .005); } catch (e) {} }
  };
})();
