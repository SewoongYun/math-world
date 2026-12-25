/* 수학 섬 여행 — 소리 (효과음과 배경음)
   소리 파일 없이 브라우저가 그 자리에서 만들어 냅니다. 배경음은 섬마다(그리고 도서관 안에서) 다른 곡이 나오고,
   저녁·밤에는 같은 곡이 더 느리고 잔잔해지며 바깥에서는 풀벌레(겨울에는 바람)·부엉이 소리가 깔립니다. 「♪」 단추로 끄고 켤 수 있고, 고른 대로 이 기기에 기억됩니다. */
(function () {
  'use strict';
  const KEY = 'math-world-sound', AC = window.AudioContext || window.webkitAudioContext;
  let on = true; try { on = localStorage.getItem(KEY) !== '0'; } catch (e) {}
  let ctx = null, master = null, music = null, soft = null, timer = null, stepN = 0, nextT = 0, playing = false, held = false;
  const WINTER = !!(window.GATE && window.GATE.season === 'winter');
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);

  function ensure() {
    if (ctx || !AC) return ctx;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = on ? 1 : 0; master.connect(ctx.destination);
    soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 2200; soft.connect(master);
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
    blip: t => tone('square', 430 + Math.random() * 130, 0, t, .03, .012),
    talk: t => { for (let k = 0; k < 3; k++) tone('square', 360 + Math.random() * 200, 0, t + k * .07, .05, .028); },
    right: t => seq('square', [72, 76, 79, 84], t, .08, .16, .045),
    wrong: t => { tone('sawtooth', 208, 150, t, .26, .05); tone('sawtooth', 156, 110, t + .02, .26, .04); },
    stamp: t => { noise(t, .14, .3, 240); tone('sine', 120, 52, t, .22, .3); seq('square', [79, 84, 88, 91], t + .2, .08, .2, .045); },
    day: t => seq('triangle', [67, 72, 76, 79], t, .09, .22, .07),                                            // 낮·저녁·밤 단추
    dusk: t => { seq('triangle', [79, 76, 72, 69], t, .13, .34, .07); tone('sine', midi(57), 0, t, .9, .06); },
    night: t => { seq('sine', [76, 72, 67, 64], t, .16, .5, .08); seq('sine', [91, 96], t + .7, .12, .4, .035); },
    feat: t => { seq('square', [76, 79, 84, 88, 91], t, .075, .16, .045); seq('triangle', [48, 55, 60], t, .15, .3, .1); tone('triangle', midi(96), 0, t + .42, .8, .06); noise(t + .4, .5, .03, 6000); },      // 도전 과제 달성
    snap: t => { tone('square', 1900, 0, t, .018, .03); noise(t, .035, .13, 7000); noise(t + .1, .07, .1, 3200); },      // 사진기 셔터
    mission: t => { seq('square', [79, 83, 86, 91], t, .07, .13, .045); seq('triangle', [55, 62, 67], t, .1, .3, .09); tone('triangle', midi(98), 0, t + .3, .55, .05); noise(t + .28, .35, .025, 7000); },      // 부탁받은 일을 해냄
    hat: t => { seq('triangle', [84, 88, 91, 96], t, .06, .2, .07); tone('sine', midi(100), 0, t + .26, .5, .04); },      // 새 모자가 열림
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
  /* 하루의 때에 따른 분위기 (바깥에서만): slow 느리기 · arp 잔물결 세기 · pad 깔리는 화음 · thin 가락·잔물결을 성기게 · lead 가락 음색 · cut 먹먹한 정도 · amb 바깥 소리 */
  const MOODS = {
    day:   { slow: 1,    arp: 1,   pad: 0,    thin: false, lead: '',     vol: 1,   cut: 2200, amb: 0 },
    dusk:  { slow: 1.16, arp: .8,  pad: .012, thin: false, lead: '',     vol: .92, cut: 1800, amb: .5 },
    night: { slow: 1.38, arp: 1.5, pad: .018, thin: true,  lead: 'sine', vol: 1,   cut: 1500, amb: 1 }
  };
  let theme = THEMES.plaza, bus = null, tod = 'day';
  const mood = () => MOODS[theme === THEMES.library || theme === THEMES.aqua ? 'day' : tod];      // 도서관 안과 바닷속은 늘 그대로
  const tint = () => { if (ctx) soft.frequency.setTargetAtTime(mood().cut, ctx.currentTime, .8); };

  /* 저녁·밤의 바깥 소리: 풀벌레(겨울에는 쉼) · 이따금 부는 바람(겨울에는 더 자주, 더 세게) · 밤의 부엉이 */
  let amb = null, windG = null, windF = null, nextChirp = 0, nextWind = 0, nextOwl = 0;
  function ambient() {
    const now = ctx.currentTime, lv = mood().amb;
    if (!amb) {
      if (!lv) return;
      amb = ctx.createGain(); amb.gain.value = 0; amb.connect(master);
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      windF = ctx.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 340; windF.Q.value = .7;
      windG = ctx.createGain(); windG.gain.value = .0001;
      src.connect(windF); windF.connect(windG); windG.connect(amb); src.start();
    }
    amb.gain.setTargetAtTime(lv, now, .9);
    if (!lv) return;
    if (!WINTER) while (nextChirp < now + .6) {                       // 풀벌레: 높은 소리 두서너 번
      const t = Math.max(nextChirp, now + .02), f = [4300, 4750, 3900][Math.floor(Math.random() * 3)], n = 2 + Math.floor(Math.random() * 3);
      for (let k = 0; k < n; k++) tone('sine', f, 0, t + k * .06, .04, .016, amb);
      nextChirp = t + n * .06 + (lv < 1 ? .9 + Math.random() * 1.6 : .35 + Math.random() * .7);
    }
    if (nextWind < now + .6) {                                         // 바람: 천천히 부풀었다 잦아듦
      const t = Math.max(nextWind, now + .05), dur = 3 + Math.random() * 3, v = (WINTER ? .05 : .022) * (.6 + Math.random() * .4);
      windG.gain.cancelScheduledValues(t); windG.gain.setValueAtTime(.0001, t); windG.gain.linearRampToValueAtTime(v, t + dur * .45); windG.gain.linearRampToValueAtTime(.0001, t + dur);
      windF.frequency.cancelScheduledValues(t); windF.frequency.setValueAtTime(320, t); windF.frequency.linearRampToValueAtTime(520 + Math.random() * 300, t + dur * .5); windF.frequency.linearRampToValueAtTime(300, t + dur);
      nextWind = t + dur + 2 + Math.random() * (WINTER ? 4 : 9);
    }
    if (lv >= 1 && nextOwl < now + .6) {                               // 부엉이: 가끔 "부엉 부우엉"
      const t = Math.max(nextOwl, now + .1);
      if (nextOwl) { tone('sine', 392, 349, t, .28, .035, amb); tone('sine', 349, 311, t + .42, .5, .04, amb); }
      nextOwl = t + 14 + Math.random() * 16;
    }
  }
  /* 빗소리: 고르게 쏟아지는 소리. 도서관 안과 바닷속에서는 멀리서 들리듯 작게, 겨울의 함박눈은 소리 없이 */
  let wx = 'clear', rainG = null;
  function rainy() {
    const want = wx === 'rain' && !WINTER ? (theme === THEMES.library || theme === THEMES.aqua ? .22 : 1) : 0;
    if (!rainG) {
      if (!want) return;
      rainG = ctx.createGain(); rainG.gain.value = 0; rainG.connect(master);
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(); src.buffer = buf; src.loop = true;
      hp.type = 'highpass'; hp.frequency.value = 900; lp.type = 'lowpass'; lp.frequency.value = 5200;
      src.connect(hp); hp.connect(lp); lp.connect(rainG); src.start();
    }
    rainG.gain.setTargetAtTime(.04 * want, ctx.currentTime, .8);
  }
  function schedule() {
    if (!ctx || !playing) return;
    if (!bus) { bus = ctx.createGain(); bus.connect(music); }
    ambient(); rainy();
    const T = theme, M = mood(), BEAT = T.beat * M.slow;
    while (nextT < ctx.currentTime + .6) {
      const s = stepN % 64, bar = s >> 3, k = s & 7, ch = CH[bar === 6 && k >= 4 && T.turn ? T.turn : T.bars[bar]], t = Math.max(nextT, ctx.currentTime + .02);
      if (k === 0) tone('triangle', midi(ch[0] - 12), 0, t, BEAT * 3.6, .1, bus);
      if (k === 4) tone('triangle', midi(ch[2] - 12), 0, t, BEAT * 2.4, .07, bus);
      if (k === 0 && M.pad) for (const n of ch) tone('sine', midi(n + 12), 0, t, BEAT * 7.6, M.pad, bus);        // 저녁·밤에 깔리는 화음
      if (T.arp !== 0 && !(M.thin && (k & 1))) tone(M.thin ? 'triangle' : T.arpType || 'square', midi([ch[0], ch[1], ch[2], ch[0] + 12][ARP[k]] + 12), 0, t, BEAT * (M.thin ? 1.7 : .9), (T.arp || .013) * M.arp, bus);
      if (T.tick && (k & 1) && !(M.thin && k % 4 === 3)) noise(t, .03, M.thin ? .011 : .018, 5200, bus);
      if (T.tune[s] && !(M.thin && (k & 1))) {                          // 밤에는 엇박의 음을 덜어 내고 오르골 같은 음색으로
        let len = 1; while (len < 6 && !T.tune[(s + len) % 64]) len++;
        tone(M.lead || T.lead || 'triangle', midi(T.tune[s]), 0, t, BEAT * (len + .6), M.lead ? Math.max(T.vol || .055, .062) : (T.vol || .055) * M.vol, bus);
      }
      nextT += BEAT; stepN++;
    }
  }
  /* 곡 바꾸기: 치던 곡은 스르르 줄이고, 새 곡은 첫 마디부터 */
  function setTheme(name) {
    const T = THEMES[name]; if (!T || T === theme) return;
    theme = T; tint();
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
    if (amb && !want) amb.gain.setTargetAtTime(0, ctx.currentTime, .15);
  }
  document.addEventListener('visibilitychange', sync);

  window.SFX = {
    on: () => on,
    theme: setTheme,                                                                                          // 섬·건물에 따라 배경음 바꾸기 (world.js 가 부름)
    time(name) { if (!MOODS[name] || name === tod) return; tod = name; tint(); },                               // 낮·저녁·밤에 따라 배경음 분위기 바꾸기 (world.js 가 부름)
    weather(name) { wx = name; },                                                                             // 날씨에 따라 빗소리 (world.js 가 부름. 다음 박자에 반영)
    start() { if (!ensure()) return; if (ctx.state === 'suspended') ctx.resume(); playing = true; tint(); sync(); },   // 여행을 시작할 때(누르는 순간) 부름
    hold(h) { held = !!h; sync(); },                                                                          // 작품을 보는 동안 배경음 멈춤
    set(v) { on = !!v; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} if (ctx) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .03); sync(); },
    note(f, dur = 1.1, vol = .14) { if (!on || !ctx || ctx.state !== 'running') return; const t = ctx.currentTime + .005; try { tone('triangle', f, 0, t, dur, vol); tone('sine', f * 2, 0, t, dur * .6, vol * .3); tone('sine', f * 3, 0, t, dur * .35, vol * .12); } catch (e) {} },      // 줄 뜯는 소리: 진동수 f
    play(name) { if (!on || !ctx || ctx.state !== 'running' || document.hidden || !FX[name]) return; try { FX[name](ctx.currentTime + .005); } catch (e) {} }
  };
})();
