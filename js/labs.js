/* 체험 아홉 가지의 그림과 규칙 (창과 차례는 lab.js). 그림은 288 × 162 칸 도트.
   LAB.def(장소의 kind, {
     btn 카드 단추에 적을 이름 · ask { q 예상 질문, c 보기 } · todo 실험할 때 할 말 · host 안내하는 주민
     init(S) 처음 상태 · goals(S) [[할 일, 지금, 채울 만큼]…] 모두 채워야 확인으로 · ctl(S) 단추와 막대 · tick(S, dt) · back(P, S) 안 움직이는 그림 · draw(P, S, T) 매번 그리는 그림, T 는 글자
     read(S) 옆에 보여 줄 값 · drag/hot/drop 그림을 직접 끌 때 · end(S) { ok 맞는 보기 번호(0부터), fact 결과, why 까닭, key 한 줄 정리 } }) */
(() => {
  const LAB = window.LAB, PX = window.PX, SFX = window.SFX, { hash, noise, mix, dark: dk, lite: lt } = PX, { W, H } = LAB, R = Math.round, TAU = Math.PI * 2;
  const INK = '#3a2c2a', CR = '#fbf3df', WOOD = '#a8744c', WD = '#7a5238', RED = '#d65442', GOLD = '#f0bd4a', BLUE = '#4f9fd0', ORG = '#ee9148', LEAF = '#8fbf5a', G = 138;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, fx = (v, n = 2) => { const t = v.toFixed(n); return /^-0\.?0*$/.test(t) ? t.slice(1) : t; };
  const num = v => String(R(v * 1000) / 1000).replace('-', '−'), row = (a, b, c = '') => `<li class="${c}"><span>${a}</span><b>${b}</b></li>`, list = (...r) => `<ul class="vals">${r.join('')}</ul>`;

  LAB.geo = {};                                             // 3D 로 크게 보기(lab3d.js)가 같이 쓰는 모양과 식

  /* ── 같이 쓰는 도트 그림 ── */
  const box = (P, x, y, w, h, c, o = {}) => { P.r(x, y, w, h, o.ink || INK).r(x + 1, y + 1, w - 2, h - 2, c).r(x + 1, y + 1, w - 2, o.t || 2, lt(c, .35)).r(x + w - 3, y + 3, 2, h - 4, dk(c, .18)).r(x + 1, y + h - 3, w - 2, 2, dk(c, .24)); return P; };
  const wood = (P, x, y, w, h, c = WOOD) => { box(P, x, y, w, h, c); const up = h > w; for (let i = 4; i < (up ? h : w) - 4; i += 7) up ? P.r(x + 2 + i % 3, y + i, 1, 4, dk(c, .2)) : P.r(x + i, y + 2 + i % 3, 4, 1, dk(c, .2)); };
  const ballAt = (P, x, y, r, c) => { P.ell(x, y, r + 1, r + 1, INK).ell(x, y, r, r, dk(c, .16)).ell(x - .5, y - .7, r - .8, r - .8, c); if (r > 1) P.r(x - r * .5, y - r * .6, Math.max(1, r * .4), Math.max(1, r * .3), lt(c, .7)); };
  const cloud = (P, x, y, s) => { const b = [[-14, 3, 8], [-5, -1, 10], [6, 0, 11], [16, 4, 7]]; for (const [u, v, r] of b) P.ell(x + u * s, y + v * s + 2, r * s, r * s * .7, '#dcebee'); for (const [u, v, r] of b) P.ell(x + u * s, y + v * s, r * s, r * s * .68, '#ffffff'); };
  const flower = (P, x, y, c) => { P.r(x, y - 3, 1, 3, '#5f8a4a').r(x - 1, y - 5, 3, 1, c).r(x, y - 6, 1, 3, c).p(x, y - 5, '#fff3b8'); };
  const tree = (P, x, y, c, r = 11) => { P.r(x - 2, y - 14, 4, 14, INK).r(x - 1, y - 14, 2, 14, WD); for (const [u, v, q] of [[-r * .55, -14, r * .72], [r * .55, -14, r * .72], [0, -20, r]]) P.ell(x + u, y + v, q + 1, q * .9 + 1, INK); for (const [u, v, q] of [[-r * .55, -14, r * .72], [r * .55, -14, r * .72], [0, -20, r]]) P.ell(x + u, y + v, q, q * .9, dk(c, .14)).ell(x + u - 1, y + v - 1.5, q * .78, q * .66, c); for (let k = 0; k < 12; k++) P.p(x + (hash(k, x, 1) - .5) * r * 2, y - 13 - hash(k, x, 2) * r * 1.3, lt(c, .4)); };
  const flag = (P, x, y, c, t) => { P.r(x, y - 16, 1, 16, INK); for (let i = 0; i < 9; i++) P.r(x + 1 + i, y - 16 + Math.sin(t * 5 + i * .7) * 1.2, 1, 6, i % 4 === 3 ? dk(c, .15) : c); };
  /* 캐릭터: 발끝이 (x, y) */
  const kids = new Map();
  const who = (P, S, kind, x, y, o = {}) => {
    let c = LAB.body(kind); if (!c) return; if (o.flip) { let f = kids.get(c); if (!f) kids.set(c, f = PX.flip(c)); c = f; }
    const hop = o.joy ? Math.abs(Math.sin(S.t * 9 + x)) * 5 : o.still ? 0 : Math.sin(S.t * 2.4 + x) > .6 ? 1 : 0;
    if (!o.air) P.ell(x, y, 11, 2.5, 'rgba(58,60,40,.28)'); P.img(c, x - c.width / 2, y - c.height - hop + 1);
  };
  const me = () => window.UI.char();
  const Bits = S => { S.bits = S.bits || []; return S.bits; };
  const burst = (S, x, y, n, cs) => { for (let i = 0; i < n; i++) Bits(S).push({ x, y, vx: (Math.random() - .5) * 90, vy: -30 - Math.random() * 70, t: 0, c: cs[i % cs.length] }); };
  const bits = (P, S, dt) => { for (const b of Bits(S)) { b.t += dt; b.vy += 170 * dt; b.x += b.vx * dt; b.y += b.vy * dt; P.r(b.x, b.y, 2, 2, b.c); } S.bits = S.bits.filter(b => b.t < .9 && b.y < H); };
  const PARTY = ['#f0bd4a', '#ee7f6b', '#8fcf6a', '#7fc4ea', '#ffffff'];
  LAB.kit = { hash, noise, mix, dk, lt, W, H, R, TAU, INK, CR, WOOD, WD, RED, GOLD, BLUE, ORG, LEAF, G, clamp, lerp, fx, num, row, list, box, wood, ballAt, cloud, flower, tree, flag, who, me, burst, bits, PARTY };      // js/labs/*.js 의 체험들이 같이 쓰는 도구

  /* 어느 체험에나 깔리는 배경: 하늘·구름·먼 돌섬, 그리고 떠 있는 섬의 풀밭 (계절 따라) */
  LAB.scene = (P, o) => {
    const sn = window.GATE && window.GATE.season || 'summer', band = ['#a4dcd9', '#b3e2da', '#c5e8da', '#d8eddb', '#e9f0da', '#f4eed7'];
    for (let y = 0; y < H; y++) { const v = y / 128 * 5, i = Math.min(4, Math.floor(v)), f = v - i; for (let x = 0; x < W; x += 2) P.r(x, y, 2, 1, band[f > [.2, .7, .45, .95][(y % 2) * 2 + (x / 2) % 2] ? i + 1 : i]); }
    cloud(P, 34, 26, .9); cloud(P, 236, 18, 1.1); cloud(P, 262, 62, .7); cloud(P, 14, 78, .7);
    for (const [x, y, w] of [[18, 52, 9], [270, 92, 8]]) { for (let j = 0; j < w * 1.6; j++) P.r(x - w + j * .6, y + j, (w - j * .6) * 2, 1, j < 3 ? '#a5c98c' : mix('#b9a99f', '#cfd6dd', j / w / 1.6)); P.ell(x, y - 3, 4, 4, '#93bf7b'); }
    LAB.leaf = { spring: '#f2b7cb', summer: '#84b95c', autumn: '#dd8a45', winter: '#e4f0f0' }[sn] || '#84b95c'; if (o.none) return;
    const C = { spring: ['#a9cf74', '#bcdc88', '#f4b6cc'], summer: ['#8fc25e', '#a6d272', '#fff1b0'], autumn: ['#d3a955', '#e2bd6c', '#d9683f'], winter: ['#a9c98a', '#f4fafb', '#f4fafb'] }[sn] || [];
    for (let x = 0; x < W; x++) {
      const e = 151 + R(noise(x / 9, 1, 4) * 4), d = 157 + R(noise(x / 6, 2, 5) * 5);
      for (let y = G - 6; y < e; y++) { const n = noise(x / 13, y / 4, 6); P.p(x, y, sn === 'winter' ? (n > .42 ? C[1] : C[0]) : n > .56 ? C[1] : C[0]); }
      P.r(x, e, 1, 2, dk(C[0], .22)).r(x, e + 2, 1, d - e, '#a0785e').r(x, d, 1, H - d, noise(x / 5, 3, 2) > .5 ? '#8f8796' : '#a19aa8');
    }
    P.r(0, G - 6, W, 1, lt(C[0], .3));
    for (let k = 0; k < 26; k++) { const x = R(hash(k, 3, 9) * W), y = G + 2 + R(hash(k, 4, 9) * 10); if (k % 3) P.r(x, y - 2, 1, 2, dk(C[0], .22)).r(x + 2, y - 1, 1, 1, dk(C[0], .18)); else flower(P, x, y, k % 2 ? C[2] : ['#ffffff', '#f2a3a0', '#ffd66b'][k % 3]); }
  };

  /* ═══ 갈톤 보드: 못마다 반반 → 가운데가 볼록 (이항분포) ═══ */
  {
    const N = 10, CXX = 144, SP = 13, Y0 = 29, RH = 5.6, FL = 131, bino = p => { const a = []; let c = 1; for (let i = 0; i <= N; i++) { a.push(c * p ** i * (1 - p) ** (N - i)); c = c * (N - i) / (i + 1); } return a; };
    LAB.def('galton', {
      btn: '구슬 떨어뜨리기', host: 'frog',
      ask: { q: '구슬은 못을 만날 때마다 왼쪽·오른쪽으로 반반 갈라져요. 구슬 100개를 떨어뜨리면 어느 칸에 가장 많이 쌓일까요?', c: ['양쪽 끝 칸', '가운데 칸', '어느 칸이나 비슷하게'] },
      todo: '구슬을 떨어뜨려서 어디에 쌓이는지 지켜보세요.',
      init(S) { S.p = .5; S.line = false; S.best = 0; S.reset = () => { S.n = new Array(N + 1).fill(0); S.sum = 0; S.q = 0; S.acc = 0; S.balls = []; }; S.reset(); },
      goals: S => [['구슬 100개 떨어뜨리기', S.best, 100]],
      ctl: S => [{ btn: '구슬 1개', run: () => { S.q++; } }, { btn: '구슬 50개', main: true, run: () => { S.q += 50; }, off: () => S.q > 200 }, { btn: '비우기', run: S.reset }, { btn: '계산한 예측', on: () => S.line, run: () => { S.line = !S.line; } },
        { range: '오른쪽으로 갈 확률', min: .1, max: .9, step: .1, get: () => S.p, set: v => { if (v !== S.p) { S.p = R(v * 10) / 10; S.reset(); } }, fmt: v => v.toFixed(1), off: () => S.best < 100 }],
      tick(S, dt) {
        S.acc += dt; while (S.q > 0 && S.acc > .035) { S.acc -= .035; S.q--; const path = [0]; let kk = 0; for (let i = 0; i < N; i++) { if (Math.random() < S.p) kk++; path.push(kk); } S.balls.push({ t: -Math.random() * .5, path, k: kk }); } if (!S.q) S.acc = 0;
        for (const b of S.balls) { const o = Math.floor(b.t); b.t += dt * 9; if (b.t >= N + 2.4 && !b.end) { b.end = true; S.n[b.k]++; S.sum++; if (S.p === .5) { S.best = Math.max(S.best, S.sum); if (S.sum === 100) { S.mid = S.n[4] + S.n[5] + S.n[6]; S.ends = S.n[0] + S.n[10]; burst(S, CXX, 20, 24, PARTY); } } } else if (S.balls.length < 6 && Math.floor(b.t) !== o && o >= 0 && o < N) SFX.play('click'); }
        S.balls = S.balls.filter(b => !b.end); S.dt = dt;
      },
      back(P) {
        tree(P, 30, G - 2, LAB.leaf); P.ell(144, 141, 92, 5, 'rgba(58,60,40,.25)');
        box(P, 66, 10, 156, 126, '#4b4266'); for (let k = 0; k < 40; k++) P.p(70 + hash(k, 1, 3) * 146, 14 + hash(k, 2, 3) * 70, '#6d6390');
        wood(P, 60, 4, 9, 136); wood(P, 219, 4, 9, 136); wood(P, 58, 132, 172, 9); box(P, 56, 2, 176, 10, RED); for (let i = 0; i < 11; i++) P.r(60 + i * 16, 4, 8, 6, CR);
        P.poly([[126, 12], [162, 12], [149, 24], [139, 24]], INK).poly([[129, 12], [159, 12], [147, 22], [141, 22]], GOLD).r(130, 12, 28, 2, '#ffe08a');
        for (let i = 0; i < N; i++) for (let j = 0; j <= i; j++) { const x = CXX + (j - i / 2) * SP, y = Y0 + i * RH; P.r(x - 1, y - 1, 3, 3, INK).r(x - 1, y - 1, 2, 2, '#ffd978'); }
        for (let i = 0; i <= N + 1; i++) P.r(CXX + (i - 5.5) * SP, 87, 1, FL - 86, '#a99fc6');
      },
      draw(P, S, T) {
        const top = Math.max(10, ...S.n), u = 42 / top, e = bino(S.p);
        for (let i = 0; i <= N; i++) {
          const x = R(CXX + (i - 5) * SP) - 5, h = R(S.n[i] * u); if (h) { P.r(x, FL - h, 11, h, '#e0813f').r(x, FL - h, 11, Math.min(2, h), '#ffc56e').r(x + 9, FL - h, 2, h, '#b9602f'); for (let y = 3; y < h; y += 4) P.r(x + 1, FL - y, 8, 1, '#eda05c'); }
          if (S.line && S.sum) { const y = FL - Math.min(44, R(e[i] * S.sum * u)); P.r(x - 1, y, 13, 2, '#d8ff7a'); }
          if (S.n[i] && S.sum >= 20) T(x + 5.5, FL - h - 4, S.n[i], 'lite');
        }
        for (const b of S.balls) { if (b.t < 0) continue; const i = Math.min(N, Math.floor(b.t)), f = b.t - i, xa = j => CXX + (b.path[Math.min(N, j)] - Math.min(N, j) / 2) * SP, ya = j => j <= N ? Y0 + j * RH - 4 : FL - 3; let x, y; if (b.t < N) { x = lerp(xa(i), xa(i + 1), f); y = lerp(ya(i), ya(i + 1), f) - Math.sin(f * Math.PI) * 3; } else { x = xa(N); y = lerp(ya(N), FL - S.n[b.k] * u - 2, Math.min(1, (b.t - N) / 2.4) ** 2); } P.r(x - 2, y - 2, 5, 5, INK).r(x - 1, y - 1, 3, 3, '#fff3c4').p(x + 1, y + 1, '#e8c987'); }
        who(P, S, me(), 40, 146, { joy: S.best >= 100 && S.step === 2 }); who(P, S, 'frog', 252, 147, { flip: true }); bits(P, S, S.dt || 0);
      },
      read(S) { const e = bino(S.p), m = S.n[4] + S.n[5] + S.n[6]; return list(row('떨어뜨린 구슬', S.sum + '개'), row('가운데 세 칸에', S.sum ? fx(m / S.sum * 100, 1) + '%' : '–'), row('계산한 예측', fx((e[4] + e[5] + e[6]) * 100, 1) + '%', 'dim')); },
      end: S => ({ ok: 1, fact: `100개 가운데 ${S.mid}개가 가운데 세 칸에, 양쪽 끝 칸에는 ${S.ends}개`, why: '맨 끝 칸으로 가려면 열 번 모두 같은 쪽으로 가야 해서 길이 1가지뿐이에요. 한가운데로 가는 길은 ₁₀C₅ = 252가지나 되지요. 길이 많은 칸에 구슬이 많이 쌓여요.', key: '이항분포 B(10, 1/2) — 가운데가 볼록한 종 모양' })
    });
  }

  /* ═══ 주사위 마당: 많이 던질수록 1/6 로 (큰 수의 법칙) ═══ */
  {
    const PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
    const die = (P, x, y, f, tilt) => {
      const s = 26; x = R(x); y = R(y);
      P.poly([[x - 1, y], [x + 8, y - 9], [x + s + 9, y - 9], [x + s + 9, y + s - 9], [x + s + 1, y + s + 1], [x - 1, y + s + 1]], INK).poly([[x + 1, y], [x + 9, y - 8], [x + s + 7, y - 8], [x + s, y]], '#ffffff').poly([[x + s, y], [x + s + 8, y - 8], [x + s + 8, y + s - 9], [x + s, y + s]], '#cdbfa6').r(x, y, s, s, '#f6ead0').r(x, y, s, 2, '#fffaf0').r(x, y + s - 2, s, 2, '#dfcfae');
      for (const [a, b] of PIP[f]) { const c = f === 1 ? RED : INK; P.ell(x + s / 2 - .5 + (tilt ? b : a) * 7, y + s / 2 - .5 + (tilt ? a : b) * 7, 2.4, 2.4, c); }
    };
    const GX = 136, GY = 18, GW = 136, GH = 92;
    LAB.def('dice', {
      btn: '주사위 던지기', host: 'frog',
      ask: { q: '주사위를 자꾸 던지면서 「6의 눈이 나온 비율」을 적어 가요. 던지는 횟수가 늘어나면 이 비율은 어떻게 될까요?', c: ['1/6 에 점점 가까워진다', '점점 커진다', '끝까지 크게 들쭉날쭉하다'] },
      todo: '주사위를 던지며 빨간 선이 어디로 가는지 보세요.',
      init(S) { S.reset = () => { S.n = 0; S.c = [0, 0, 0, 0, 0, 0]; S.h = []; S.q = 0; }; S.reset(); S.best = 0; S.f = [6, 3]; S.hop = 0; S.acc = 0; },
      goals: S => [['주사위 300번 던지기', S.best, 300]],
      ctl: S => [{ btn: '1번', run: () => { S.q++; } }, { btn: '10번', run: () => { S.q += 10; } }, { btn: '100번', main: true, run: () => { S.q += 100; }, off: () => S.q > 300 }, { btn: '처음부터', run: S.reset }],
      tick(S, dt) {
        S.dt = dt; S.acc += dt; const gap = S.q > 20 ? .012 : .16;
        while (S.q > 0 && S.acc > gap) { S.acc -= gap; S.q--; const f = 1 + Math.floor(Math.random() * 6); S.c[f - 1]++; S.n++; S.h.push(S.c[5] / S.n); S.f = [f, 1 + (f + S.n) % 6]; S.hop = 1; if (f === 6 && gap > .1) burst(S, 62, 82, 8, PARTY); if (gap > .1 || S.n % 8 === 0) SFX.play('click'); if (S.n === 300) { S.six = S.c[5]; S.at300 = S.c[5] / 300; } S.best = Math.max(S.best, S.n); }
        if (!S.q) S.acc = 0; S.hop = Math.max(0, S.hop - dt * 5);
      },
      back(P) {
        tree(P, 118, G - 3, LAB.leaf, 9);
        P.poly([[10, 146], [28, 118], [110, 118], [122, 146]], INK).poly([[12, 145], [29, 119], [109, 119], [120, 145]], '#c9564a'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) P.r(26 + i * 22 - j * 5, 121 + j * 8, 20 + j * 2, 7, '#dc7a66');
        wood(P, GX - 14, 8, 160, 118); box(P, GX - 8, 13, 148, 107, '#34473f'); for (const x of [GX + 4, GX + 124]) wood(P, x, 124, 6, 20);
      },
      draw(P, S, T) {
        const Y = v => GY + GH - Math.min(.5, v) / .5 * GH, m = Math.max(60, S.h.length), X = i => GX + i / m * GW;
        P.r(GX - 1, GY, 1, GH, '#dfe8d8').r(GX - 1, GY + GH, GW + 4, 1, '#dfe8d8');
        for (let x = 0; x < GW; x += 6) P.r(GX + x, Y(1 / 6), 3, 1, '#ffe07a'); T(GX + GW - 10, Y(1 / 6) - 13, '1/6', 'gold'); T(GX + 34, GY + 1, '6이 나온 비율', 'lite'); T(GX + GW - 14, GY + GH + 6, S.n + '번', 'lite');
        let py = null; const st = Math.max(1, S.h.length / GW); for (let i = 0; i < S.h.length; i += st) { const x = R(X(i)), y = R(Y(S.h[Math.floor(i)])); if (py != null) P.r(x, Math.min(y, py), 1, Math.abs(y - py) + 2, '#ff8f7a'); py = y; }
        if (S.h.length) { const y = Y(S.h[S.h.length - 1]), x = Math.min(GX + GW, X(S.h.length)); ballAt(P, x, y, 2, '#ff8f7a'); }
        const h = Math.sin(S.hop * Math.PI) * 18; P.ell(48, 137, 18 - h * .4, 3, 'rgba(70,20,20,.35)').ell(90, 140, 18, 3, 'rgba(70,20,20,.35)'); die(P, 32, 108 - h, S.f[0], S.hop > .5); die(P, 76, 112 - h * .6, S.f[1], S.hop > .3);
        who(P, S, 'frog', 26, 104, { joy: S.hop > 0 && S.f[0] === 6, air: true }); who(P, S, me(), 70, 100, { joy: S.step === 2, air: true }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('던진 횟수', S.n + '번'), row('6이 나온 횟수', S.c[5] + '번'), row('6이 나온 비율', S.n ? fx(S.c[5] / S.n, 3) : '–'), row('1/6 을 소수로', '0.167', 'dim')),
      end: S => ({ ok: 0, fact: `300번 가운데 6이 ${S.six}번 — 비율 ${fx(S.at300, 3)}`, why: '처음 몇 번은 우연에 크게 흔들려요. 하지만 횟수가 쌓이면 한 번 한 번의 우연이 비율에 끼치는 힘이 작아져서, 비율이 1/6 ≈ 0.167 근처에 머물러요.', key: '큰 수의 법칙 — 많이 해 볼수록 통계적 확률이 수학적 확률에 가까워진다' })
    });
  }

  /* ═══ 복리 기둥 길: 단리(등차수열)와 복리(등비수열) ═══ */
  {
    const sim = (r, n) => 100 * (1 + r * n / 100), com = (r, n) => 100 * (1 + r / 100) ** n, X0 = 24, BW = 12, FL = 136;
    const coins = (P, x, h, c) => { h = R(h); if (h < 1) return; P.r(x - 1, FL - h - 1, 7, h + 1, INK); for (let y = 0; y < h; y++) P.r(x, FL - 1 - y, 5, 1, y % 3 === 2 ? dk(c, .25) : c).p(x, FL - 1 - y, lt(c, .5)); P.r(x, FL - h, 5, 1, lt(c, .6)); };
    LAB.geo.interest = { X0, BW, sim, com };
    LAB.def('interest', {
      btn: '돈기둥 키우기', host: 'raccoon',
      ask: { q: '100만 원을 연 10%로 20년 동안 맡겨요. 단리로는 300만 원이 돼요. 복리로는 얼마가 될까요?', c: ['300만 원 조금 넘게', '450만 원쯤', '600만 원이 넘는다'] },
      todo: '해를 보내며 파란 단리 기둥과 노란 복리 기둥을 견주어 보세요.',
      init(S) { S.r = 10; S.y = 0; S.v = 0; S.go = 0; S.top = 0; S.rates = new Set(); S.max = com(10, 20); S.acc = 0; },
      goals: S => [['연 10%로 20년까지 보내기', S.top, 20], ['이자율을 바꿔 보기', S.rates.size, 1]],
      ctl: S => [{ btn: '1년 보내기', run: () => { S.go = Math.min(20 - S.y, S.go + 1); }, off: () => S.y >= 20 }, { btn: '끝까지 보내기', main: true, run: () => { S.go = 20 - S.y; }, off: () => S.y >= 20 }, { btn: '처음으로', run: () => { S.y = S.go = 0; } },
        { range: '몇 년', min: 0, max: 20, step: 1, get: () => S.y, set: v => { S.y = v; S.go = 0; if (S.r === 10) S.top = Math.max(S.top, v); }, fmt: v => v + '년' },
        { range: '이자율', min: 2, max: 20, step: 1, get: () => S.r, set: v => { S.r = v; if (v !== 10) S.rates.add(v); }, fmt: v => '연 ' + v + '%' }],
      tick(S, dt) { S.dt = dt; S.acc += dt; if (S.go > 0 && S.acc > .16) { S.acc = 0; S.go--; S.y++; SFX.play('click'); if (S.r === 10) S.top = Math.max(S.top, S.y); if (S.y === 20) burst(S, 262, 40, 18, ['#f0bd4a', '#ffe9a0']); } S.v = lerp(S.v, S.y, Math.min(1, dt * 12)); S.max = lerp(S.max, com(S.r, 20), Math.min(1, dt * 6)); },
      back(P) { for (const x of [12, 276]) tree(P, x, G - 3, LAB.leaf, 9); wood(P, 16, 135, 258, 7); },
      draw(P, S, T) {
        const u = 112 / S.max, two = Math.ceil(Math.log(2) / Math.log(1 + S.r / 100));
        const ty = FL - 200 * u; if (ty > 10) { for (let x = 18; x < 270; x += 6) P.r(x, ty, 3, 1, '#ffffff'); T(32, ty - 6, '2배', 'lab'); }
        for (let i = 0; i <= 20; i++) { const k = clamp(S.v - i + 1, 0, 1); if (k <= 0) break; coins(P, X0 + i * BW, sim(S.r, i) * u * k, BLUE); coins(P, X0 + 5 + i * BW, com(S.r, i) * u * k, GOLD); if (i % 5 === 0) T(X0 + 5 + i * BW, 146, i + '년', 'lab'); }
        if (S.y >= two) { const x = X0 + 7 + two * BW, y = FL - com(S.r, two) * u; flag(P, x, y, RED, S.t); T(x + 5, y - 22, '여기서 2배!', 'tag'); }
        who(P, S, 'raccoon', clamp(X0 + S.v * BW - 26, 26, 239), 158 - 6, { joy: S.step === 2 || S.go > 0 }); bits(P, S, S.dt || 0);
      },
      read(S) { const a = sim(S.r, S.y), b = com(S.r, S.y); return list(row('단리 <i style="background:#4f9fd0"></i>', R(a) + '만 원'), row('복리 <i style="background:#f0bd4a"></i>', R(b) + '만 원'), row('차이', R(b - a) + '만 원'), row(`72 ÷ ${S.r}`, '약 ' + fx(72 / S.r, 1) + '년이면 2배', 'dim')); },
      end: () => ({ ok: 2, fact: '단리 300만 원, 복리 약 673만 원 — 두 배가 넘게 차이 나요', why: '단리는 해마다 10만 원씩 똑같이 더해지지만, 복리는 불어난 돈에 다시 이자가 붙어서 해마다 1.1배가 돼요. 100 × 1.1²⁰ ≈ 673. 처음엔 비슷해 보여도 시간이 갈수록 크게 벌어지지요.', key: '단리는 등차수열, 복리는 등비수열 · 2배가 되는 햇수는 약 72 ÷ 이자율' })
    });
  }

  /* ═══ 사이클로이드 미끄럼틀: 가장 빠른 길, 어디서 놓아도 같은 시간 ═══ */
  {
    const r = 45, SX = 74, SY = 44, EX = SX + Math.PI * r, EY = SY + 2 * r, w = Math.PI / 2.3, TC = 2.3, TL = TC * Math.sqrt(Math.PI ** 2 + 4) / Math.PI, REAL = Math.PI * Math.sqrt(3 / 9.8) / TC;
    const cyc = q => [SX + r * (q - Math.sin(q)), SY + r * (1 - Math.cos(q))], line = u => [lerp(SX, EX, u), lerp(SY, EY, u)], STR = [0, Math.PI * .38, Math.PI * .68], CC = ['#ee6f5c', '#f7c74e', '#7fce6a'];
    LAB.geo.cycloid = { SX, SY, EX, EY, w, TC, TL, REAL, cyc, line, STR, CC };
    LAB.def('cycloid', {
      btn: '미끄럼틀 타기', host: 'sledder',
      ask: { q: '같은 높이에서 내려오는 두 길이 있어요. 나와 미끄럼 펭귄이 한 길씩 골라 동시에 출발하면 누가 먼저 도착할까요?', c: ['곧은 길 — 가장 짧으니까', '굽은 길 — 처음에 빨라지니까', '똑같이 도착한다'] },
      todo: '길을 골라 타면 미끄럼 펭귄이 다른 길로 같이 내려와요.',
      init(S) { S.race = 0; S.balls = 0; S.mode = ''; S.run = 0; S.mine = 'c'; },
      goals: S => [['펭귄과 같이 타 보기', S.race, 1], ['높이가 다른 공 셋 굴려 보기', S.balls, 1]],
      ctl(S) { const go = m => () => { S.mine = m; S.mode = 'ride'; S.run = 0; SFX.play('slide'); }, busy = () => S.mode && S.run < TL + .3; return [{ btn: '굽은 길 타기', main: true, run: go('c'), off: busy }, { btn: '곧은 길 타기', run: go('l'), off: busy }, { btn: '공 셋 굴리기', run: () => { S.mode = 'balls'; S.run = 0; SFX.play('slide'); }, off: busy }]; },
      tick(S, dt) { S.dt = dt; if (!S.mode) return; const o = S.run; S.run += dt; if (o < TC && S.run >= TC) { SFX.play(S.mode === 'balls' ? 'right' : 'land'); burst(S, EX, EY - 6, 16, S.mode === 'balls' ? CC : PARTY); if (S.mode === 'balls') S.balls = 1; } if (S.mode === 'ride' && o < TL && S.run >= TL) { S.race = 1; SFX.play('land'); } },
      back(P) {
        tree(P, 24, G - 3, LAB.leaf); tree(P, 268, G - 3, LAB.leaf, 9);
        for (const x of [44, 66]) wood(P, x, SY, 5, G - SY + 2); for (let y = 56; y < 134; y += 11) P.r(49, y, 17, 3, INK).r(49, y, 17, 2, WOOD); wood(P, 38, SY, 38, 6); P.r(38, SY - 14, 2, 14, WD).r(38, SY - 14, 16, 2, WD);
        for (const x of [120, 168]) { const u = (x - SX) / (EX - SX); P.r(x, SY + u * 2 * r, 3, G - SY - u * 2 * r, INK).r(x, SY + u * 2 * r, 2, G - SY - u * 2 * r, '#8a93a8'); }
        for (let i = 0; i <= 300; i++) { const [x, y] = line(i / 300); P.r(x - 1, y, 4, 7, INK); } for (let i = 0; i <= 300; i++) { const [x, y] = line(i / 300); P.r(x, y + 1, 2, 5, '#4f8fd0').r(x, y + 1, 2, 1, '#a9d6f7'); }
        for (let i = 0; i <= 500; i++) { const [x, y] = cyc(i / 500 * Math.PI); P.r(x - 1, y, 4, 7, INK); } for (let i = 0; i <= 500; i++) { const [x, y] = cyc(i / 500 * Math.PI); P.r(x, y + 1, 2, 5, '#eeb33c').r(x, y + 1, 2, 1, '#ffe9a0'); }
        P.ell(EX + 18, EY + 6, 26, 4, '#e9d3a0'); wood(P, EX + 34, EY - 26, 4, 32); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) P.r(EX + 38 + i * 4, EY - 26 + j * 3, 4, 3, (i + j) % 2 ? INK : '#ffffff');
      },
      draw(P, S, T) {
        const t = S.run, qa = Math.min(Math.PI, w * t), ua = Math.min(1, (t / TL) ** 2), on = S.mode === 'ride', A = on ? cyc(qa) : cyc(0), B = on ? line(ua) : line(0), doneA = on && t >= TC, doneB = on && t >= TL;
        T(118, 122, '굽은 길', 'gold'); T(176, 82, '곧은 길', 'blue');
        if (S.mode === 'balls') { STR.forEach((q0, i) => { const c = Math.cos(q0 / 2) * Math.cos(w * Math.min(t, TC) / 2), [x, y] = cyc(2 * Math.acos(clamp(c, 0, 1))), [x0, y0] = cyc(q0); P.ring(x0, y0 - 4, 5, 5, CC[i]); ballAt(P, x + (t >= TC ? i * 9 : 0), y - 4, 4, CC[i]); }); who(P, S, me(), 24, 150, { joy: t >= TC }); who(P, S, 'sledder', 262, 152, { flip: true, joy: t >= TC }); if (t >= TC) T(EX + 6, EY - 40, '셋이 동시에!', 'tag'); }
        else { const c = S.mine === 'c' ? me() : 'sledder', l = S.mine === 'c' ? 'sledder' : me(); const pa = doneA ? [EX + 18, EY + 6] : A, pb = doneB ? [EX + 2, EY + 10] : on ? B : [SX - 24, SY]; if (!on) { who(P, S, l, 48, SY + 1, { air: true }); who(P, S, c, 70, SY + 1, { air: true }); } else { who(P, S, l, pb[0], pb[1] + 2, { air: !doneB, still: !doneB }); who(P, S, c, pa[0], pa[1] + 2, { air: !doneA, still: !doneA, joy: doneA }); if (doneA) T(EX + 18, EY - 42, '도착! ' + fx(TC * REAL) + '초', 'tag'); if (doneB) T(EX - 28, EY - 30, fx(TL * REAL) + '초', 'blue'); } }
        bits(P, S, S.dt || 0);
      },
      read: S => { const t = S.mode === 'ride' ? S.run : 0; return list(row('굽은 길 <i style="background:#eeb33c"></i>', t ? fx(Math.min(t, TC) * REAL) + '초' : '–'), row('곧은 길 <i style="background:#4f8fd0"></i>', t ? fx(Math.min(t, TL) * REAL) + '초' : '–'), row('높이 6m, 마찰 없음', '천천히 보여 줘요', 'dim')); },
      end: () => ({ ok: 1, fact: '굽은 길 1.74초, 곧은 길 2.06초 — 굽은 길이 먼저! 높이가 다른 공 셋은 동시에 도착', why: '굽은 길은 더 길지만, 처음에 가파르게 떨어져서 일찍 빨라져요. 그 속도로 나머지를 달리니 먼저 도착하지요. 공 셋도 높은 곳의 공일수록 더 빨라져서 먼 거리를 따라잡아요.', key: '사이클로이드 x = r(θ − sin θ), y = r(1 − cos θ) — 가장 빨리 내려오는 길' })
    });
  }

  /* ═══ 포물선 분수대: 만나는 점의 개수와 판별식 ═══ */
  {
    const U = 34, V = 17, OX = 144, OY = 112, X = x => OX + x * U, Y = y => OY - y * V;
    LAB.def('fountain', {
      btn: '줄 높이 맞춰 보기',
      ask: { q: '물줄기는 포물선 y = −x² + 4, 빨간 줄은 직선 y = m 이에요. 줄을 아래에서 위로 천천히 올리면 만나는 점의 개수는 어떻게 바뀔까요?', c: ['2개 → 1개 → 0개', '2개 → 0개 (1개인 때는 없다)', '높이와 상관없이 늘 2개'] },
      todo: '빨간 줄을 끌거나 막대를 움직여 만나는 점이 2개, 1개, 0개인 때를 모두 찾아보세요.',
      init(S) { S.m = 1; S.v = 1; S.got = new Set(); S.cnt = () => S.m < 4 ? 2 : S.m === 4 ? 1 : 0; S.see = () => { const c = S.cnt(); if (!S.got.has(c)) { S.got.add(c); burst(S, OX, Y(Math.min(S.m, 5)), 14, PARTY); SFX.play('acorn'); } }; S.moved = false; },
      goals: S => [['두 점에서 만나는 높이 찾기', S.got.has(2) ? 1 : 0, 1], ['딱 한 점에서 닿는 높이 찾기', S.got.has(1) ? 1 : 0, 1], ['만나지 않는 높이 찾기', S.got.has(0) ? 1 : 0, 1]],
      ctl: S => [{ range: '빨간 줄의 높이 m', min: 0, max: 6, step: .5, get: () => S.m, set: v => { S.m = v; S.see(); }, fmt: v => 'm = ' + v }],
      hot: (S, x, y) => Math.abs(y - Y(S.m)) < 9, drag(S, x, y, first) { if (first && Math.abs(y - Y(S.m)) > 16) return false; const m = clamp(R((OY - y) / V * 2) / 2, 0, 6); if (m !== S.m) { S.m = m; SFX.play('click'); S.see(); } },
      tick(S, dt) { S.dt = dt; S.v = lerp(S.v, S.m, Math.min(1, dt * 14)); },
      back(P) {
        tree(P, 20, G - 3, LAB.leaf); tree(P, 270, G - 3, LAB.leaf, 9);
        P.ell(144, 134, 104, 17, INK).ell(144, 133, 102, 16, '#cfc3a8').ell(144, 130, 102, 14, '#e6dcc4').ell(144, 129, 94, 11, INK).ell(144, 130, 93, 10, '#58aacb').ell(144, 128, 86, 7, '#7cc7de');
        for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI; P.r(144 + Math.cos(a) * 100, 135 + Math.sin(a) * 13, 1, 4, '#b3a688'); }
        for (const x of [46, 238]) { wood(P, x, 4, 6, 136); ballAt(P, x + 2.5, 4, 3, GOLD); } for (const s of [-1, 1]) box(P, X(s * 2) - 6, OY, 12, 16, '#a59a86');
      },
      draw(P, S, T) {
        for (let i = 0; i <= 260; i++) { const x = -2 + i / 65, y = Y(4 - x * x); P.r(X(x) - 1, y - 1, 4, 4, '#dff5fb'); } for (let i = 0; i <= 260; i++) { const x = -2 + i / 65, y = Y(4 - x * x), f = (i * 3 - Math.floor(S.t * 60)) % 14; P.r(X(x), y, 2, 2, f > -5 && f < 0 || f > 9 ? '#ffffff' : '#6fc3e2'); }
        for (let k = 0; k < 10; k++) { const a = S.t * 3 + k, x = X(k % 2 ? 2 : -2) + Math.sin(k * 5) * 8, y = OY + 14 - Math.abs(Math.sin(a)) * 9; P.r(x, y, 2, 2, '#e9fbff'); }
        const y = R(Y(S.v)); P.r(50, y - 1, 190, 4, INK).r(50, y, 190, 2, RED).r(50, y, 190, 1, '#f58f7c'); for (const x of [46, 238]) ballAt(P, x + 2.5, y + .5, 4, RED); T(262, y / 1, 'y = ' + S.m, 'red');
        const c = S.cnt(); if (c) { const q = Math.sqrt(4 - S.m); for (const s of c === 2 ? [-1, 1] : [0]) { ballAt(P, X(s * q), y, 4 + (Math.sin(S.t * 6) > 0 ? 1 : 0), GOLD); T(X(s * q), y + (S.m > 3 ? 13 : -12), 'x = ' + (c === 1 ? 0 : (s < 0 ? '−' : '') + num(q)), 'tag'); } } else T(OX, Y(4) + 14, '만나지 않아요', 'tag');
        who(P, S, me(), 24, 154, { joy: S.step === 2 }); bits(P, S, S.dt || 0);
      },
      read(S) { const D = 16 - 4 * S.m, k = 4 - S.m; return list(row('−x² + 4 = ' + S.m, 'x²' + (k > 0 ? ' − ' + k : k < 0 ? ' + ' + -k : '') + ' = 0'), row('판별식 D', num(D) + (D > 0 ? ' > 0' : D < 0 ? ' < 0' : '')), row('만나는 점', S.cnt() + '개')); },
      end: () => ({ ok: 0, fact: 'm < 4 이면 2개, m = 4 이면 1개, m > 4 이면 0개', why: '만나는 점의 x 좌표는 방정식 −x² + 4 = m, 곧 x² + m − 4 = 0 의 실근이에요. 판별식 D = 16 − 4m 이 양수면 두 점, 0이면 꼭대기에서 살짝 닿고(접함), 음수면 만나지 않아요.', key: 'D > 0 두 점 · D = 0 한 점(접한다) · D < 0 만나지 않는다' })
    });
  }

  /* ═══ 함수 기계: 순서를 바꾸면 달라지는 합성함수, 거꾸로 돌리는 역함수 ═══ */
  {
    const F = { k: 'f', c: '#ee8b45', name: 'f : 2배', go: x => 2 * x, un: y => y / 2 }, Q = { k: 'g', c: '#4c9bd0', name: 'g : +3', go: x => x + 3, un: y => y - 3 }, SL = [94, 194], BY = 122;
    const mac = (P, S, m, x, busy) => {
      const j = busy ? (Math.floor(S.t * 24) % 2) : 0; x = R(x); const y = 62 - j;
      box(P, x - 14 + 32, y - 16, 12, 18, dk(m.c, .2)); for (let i = 0; i < 3; i++) if (busy || i < 1) P.ell(x + 24 + Math.sin(S.t * 3 + i) * 3, y - 22 - ((S.t * 26 + i * 9) % 26), 3 + i, 3 + i, '#ffffff');
      box(P, x - 32, y, 64, 68 + j, m.c, { t: 3 }); P.r(x - 30, y + 58, 60, 6, dk(m.c, .22)); box(P, x - 20, y + 8, 40, 24, '#2f3a48'); for (let i = 0; i < 3; i++) P.r(x - 14 + i * 12, y + 38, 6, 6, INK).r(x - 13 + i * 12, y + 39, 4, 4, busy && (Math.floor(S.t * 8) + i) % 3 === 0 ? '#ffffff' : [RED, GOLD, LEAF][i]);
      for (const s of [-1, 1]) { P.r(x + s * 32 - 4, BY - 26, 8, 26, INK); for (let i = 0; i < 4; i++) P.r(x + s * 32 - 3, BY - 25 + i * 6, 6, 3, '#e9e2cf'); }
    };
    LAB.def('machine', {
      btn: '함수 기계 돌리기',
      ask: { q: '주황 기계 f 는 수를 두 배로, 파란 기계 g 는 3 을 더해요. 3 을 넣는다면 어느 순서로 지나야 더 큰 수가 나올까요?', c: ['f 먼저 (두 배 한 다음 3 더하기)', 'g 먼저 (3 더한 다음 두 배)', '순서와 상관없이 같다'] },
      todo: '순서를 바꿔 돌려 보고, 나온 수를 거꾸로도 돌려 보세요.',
      init(S) { S.ord = [F, Q]; S.px = { f: SL[0], g: SL[1] }; S.x = 3; S.t0 = -1; S.log = []; S.did = {}; S.out = null; },
      goals: S => [['f 먼저 돌려 보기', S.did.f ? 1 : 0, 1], ['g 먼저 돌려 보기', S.did.g ? 1 : 0, 1], ['거꾸로 돌려 처음 수 되찾기', S.did.back ? 1 : 0, 1]],
      ctl(S) { const busy = () => S.t0 >= 0, set = a => () => { S.ord = a; S.out = null; }; return [{ btn: 'f 먼저', on: () => S.ord[0] === F, run: set([F, Q]), off: busy }, { btn: 'g 먼저', on: () => S.ord[0] === Q, run: set([Q, F]), off: busy }, { btn: '넣고 돌리기', main: true, run: () => { S.rev = false; S.t0 = 0; S.seen = 0; SFX.play('open'); }, off: busy }, { btn: '거꾸로 돌리기', run: () => { S.rev = true; S.t0 = 0; S.seen = 0; SFX.play('open'); }, off: () => busy() || S.out == null }, { range: '넣을 수 x', min: 1, max: 9, step: 1, get: () => S.x, set: v => { S.x = v; S.out = null; }, fmt: v => 'x = ' + v, off: busy }]; },
      val(S, bx) { const a = S.ord[0].go(S.x), b = S.ord[1].go(a); return bx < SL[0] ? S.x : bx < SL[1] ? a : b; },
      tick(S, dt) {
        S.dt = dt; S.ord.forEach((m, i) => { S.px[m.k] = lerp(S.px[m.k], SL[i], Math.min(1, dt * 8)); });
        if (S.t0 >= 0) { S.t0 += dt / 3.4; const n = S.t0 > .62 ? 2 : S.t0 > .27 ? 1 : 0; if (n > S.seen) { S.seen = n; SFX.play('jump'); } if (S.t0 >= 1) { S.t0 = -1; const a = S.ord[0].go(S.x), b = S.ord[1].go(a); if (S.rev) { S.did.back = 1; S.out = null; SFX.play('right'); burst(S, 22, 100, 18, PARTY); } else { S.out = b; S.did[S.ord[0].k] = 1; S.log.push([S.ord[0].k, S.x, a, b]); if (S.log.length > 4) S.log.shift(); SFX.play('acorn'); burst(S, 268, 100, 14, PARTY); } } }
      },
      back(P) { tree(P, 12, G - 4, LAB.leaf, 9); tree(P, 276, G - 4, LAB.leaf, 9); },
      draw(P, S, T) {
        const u = S.t0 >= 0 ? (S.rev ? 1 - S.t0 : S.t0) : S.out != null ? 1 : 0, bx = lerp(20, 268, clamp(u, 0, 1)), near = x => S.t0 >= 0 && Math.abs(bx - x) < 34;
        P.r(4, BY + 6, 280, 12, INK).r(5, BY + 7, 278, 10, '#6c6470').r(5, BY + 7, 278, 2, '#8d8593'); for (let x = 0; x < 280; x += 10) P.r(5 + (x + (S.t0 >= 0 ? S.t * (S.rev ? -40 : 40) : 0) % 10 + 10) % 278, BY + 9, 4, 2, '#4d4653'); for (const x of [12, 100, 188, 272]) P.r(x, BY + 18, 5, 12, INK).r(x + 1, BY + 18, 2, 12, '#8d8593');
        const ball = () => { const y = BY - 5; ballAt(P, bx, y, 9, '#fff0c8'); T(bx, y, num(LAB.defs.machine.val(S, bx)), 'num'); };
        if (!near(SL[0]) && !near(SL[1])) ball();
        for (const m of [F, Q]) { const x = S.px[m.k]; mac(P, S, m, x, near(x)); T(x, 82, m.name, 'lite'); }
        T(144, 14, S.ord[0] === F ? '(g ∘ f)(x) = 2x + 3' : '(f ∘ g)(x) = 2(x + 3)', 'tag'); if (S.rev && S.t0 >= 0) T(144, 32, '거꾸로: 나중에 한 일부터 되돌려요', 'lab');
        who(P, S, me(), 262, 158, { joy: S.step === 2, flip: true }); bits(P, S, S.dt || 0);
      },
      read: S => S.log.length ? '<table class="vals"><tr><th>순서</th><th>x</th><th>첫 기계</th><th>결과</th></tr>' + S.log.map(q => `<tr><td>${q[0]} 먼저</td><td>${q[1]}</td><td>${q[2]}</td><td><b>${q[3]}</b></td></tr>`).join('') + '</table>' : '<p class="vals empty">기계를 돌리면 결과가 여기에 적혀요</p>',
      end: () => ({ ok: 1, fact: 'x = 3 일 때 f 먼저는 9, g 먼저는 12', why: 'f 먼저면 2 × 3 + 3 = 9, g 먼저면 2 × (3 + 3) = 12. g 를 먼저 지나면 더한 3 까지 두 배가 되거든요. 거꾸로 돌릴 때는 나중에 한 일부터 되돌려야 처음 수로 돌아와요.', key: '합성함수는 순서가 중요해요: g ∘ f ≠ f ∘ g · 역함수는 순서도 거꾸로' })
    });
  }

  /* ═══ 접선 언덕: 두 점을 지나는 직선이 접선이 되는 순간 (미분계수) ═══ */
  {
    const U = 46, V = 17, OX = 34, OY = 130, X = x => OX + x * U, Y = y => OY - y * V, f = x => x * x / 4;
    LAB.def('tangent', {
      btn: '접선 만들어 보기', host: 'owl',
      ask: { q: '언덕 y = x²/4 위의 점 A(2, 1) 과 점 B 를 지나는 직선이 있어요. B 가 A 에 아주 가까이 다가가면 직선의 기울기는 어떤 값에 가까워질까요?', c: ['0 에 가까워진다', '1 에 가까워진다', '끝없이 커진다'] },
      todo: '파란 점 B 를 끌어서 빨간 점 A 바로 옆까지, 양쪽에서 다가가 보세요.',
      init(S) { S.h = 2; S.r = S.l = 0; S.set = h => { h = R(clamp(h, -2, 2.7) * 100) / 100; if (h === 0) h = S.h > 0 ? .01 : -.01; S.h = h; if (Math.abs(h) <= .1) { const s = h > 0 ? 'r' : 'l'; if (!S[s]) { S[s] = 1; SFX.play('acorn'); burst(S, X(2), Y(1), 16, PARTY); } } }; },
      goals: S => [['오른쪽에서 h = 0.1 안으로 다가가기', S.r, 1], ['왼쪽에서 h = −0.1 안으로 다가가기', S.l, 1]],
      ctl: S => [{ range: 'A 에서 B 까지 h', min: -2, max: 2.7, step: .01, get: () => S.h, set: S.set, fmt: v => 'h = ' + num(v) }, { btn: '왼쪽 끝으로', run: () => S.set(-2) }, { btn: 'A 바로 왼쪽', run: () => S.set(-.05), off: () => S.h > 0 && !S.r }, { btn: 'A 바로 오른쪽', run: () => S.set(.05) }, { btn: '오른쪽 끝으로', run: () => S.set(2.7) }],
      hot: (S, x, y) => Math.hypot(x - X(2 + S.h), y - Y(f(2 + S.h))) < 11, drag(S, x, y, first) { if (first && Math.hypot(x - X(2 + S.h), y - Y(f(2 + S.h))) > 18) return false; S.set((x - OX) / U - 2); },
      tick(S, dt) { S.dt = dt; },
      back(P, S) {
        for (let x = 0; x < W; x++) { const y = R(Y(f((x - OX) / U))); for (let v = y; v < G + 4; v++) { const n = noise(x / 8, v / 6, 3), d = v - y; P.p(x, v, d < 1 ? '#5c8a3f' : d < 4 ? '#b6dc7c' : d < 6 ? '#86b957' : n > .58 ? '#94c566' : '#7fb255'); } }
        for (let k = 0; k < 9; k++) { const u = 1.2 + k * .42; flower(P, R(X(u)), R(Y(f(u))) + 14 + k % 3 * 7, ['#ffffff', '#ffd66b', '#f2a3a0'][k % 3]); } tree(P, 16, R(Y(f(-.4))) + 2, LAB.leaf, 9);
      },
      draw(P, S, T) {
        const m = 1 + S.h / 4, yl = x => 1 + m * (x - 2), near = Math.abs(S.h) <= .1; let pr = null;
        for (let x = 2; x < W - 2; x++) { const y = R(Y(yl((x - OX) / U))); if (y > 4 && y < 150) { const p = pr == null ? y : pr; P.r(x, Math.min(y, p) - 1, 1, Math.abs(y - p) + 4, INK); } pr = y; } pr = null;
        for (let x = 2; x < W - 2; x++) { const y = R(Y(yl((x - OX) / U))); if (y > 4 && y < 150) { const p = pr == null ? y : pr; P.r(x, Math.min(y, p), 1, Math.abs(y - p) + 2, near ? '#ffe27a' : '#ff8a72'); } pr = y; }
        const bx = X(2 + S.h), by = Y(f(2 + S.h)); if (Math.abs(S.h) > .35) { const hx = Math.min(X(2), bx), w = Math.abs(bx - X(2)); for (let i = 0; i < w; i += 4) P.r(hx + i, Y(Math.min(1, f(2 + S.h))), 2, 1, '#fff9e0'); const y0 = Math.min(by, Y(1)), hh = Math.abs(by - Y(1)), vx = S.h > 0 ? bx : X(2); for (let i = 0; i < hh; i += 4) P.r(vx, y0 + i, 1, 2, '#fff9e0'); T((X(2) + bx) / 2, Y(Math.min(1, f(2 + S.h))) + 8, 'h', 'lab'); }
        ballAt(P, bx, by, 5, BLUE); ballAt(P, X(2), Y(1), 4, RED); T(X(2) - 4, Y(1) + 15, 'A(2, 1)', 'red'); if (Math.abs(S.h) > .25) T(bx + (S.h > 0 ? -4 : 0), by - 14, 'B', 'blue'); T(214, 142, near ? '거의 접선!' : '기울기 ' + num(m), 'tag');
        who(P, S, 'owl', 70, 78, { joy: S.step === 2, air: true }); P.ell(70, 79, 14, 4, '#ffffff').ell(62, 81, 8, 3, '#e6f1f3').ell(79, 81, 8, 3, '#ffffff'); bits(P, S, S.dt || 0);
      },
      read: S => list(row('B 의 x 좌표', '2 + h = ' + num(2 + S.h)), row('h', num(S.h)), row('직선의 기울기', num(1 + S.h / 4)), row('f(x) = x²/4', '기울기 = 1 + h/4', 'dim')).replace('x²/4', window.UI.math('{x²/4}')).replace('h/4', window.UI.math('{h/4}')),
      end: () => ({ ok: 1, fact: 'h = 0.05 일 때 1.0125, h = −0.05 일 때 0.9875 — 양쪽 모두 1 로 다가가요', why: '두 점을 지나는 직선의 기울기(평균변화율)를 셈하면 1 + {h/4} 이에요. h 가 0 에 가까워질수록 {h/4} 가 사라져서 1 만 남지요. 이때 직선은 언덕에 살짝 닿는 접선이 돼요.', key: '미분계수 f′(2) = 1 — 점 A 에서 그은 접선의 기울기' })
    });
  }

  /* ═══ 경사하강법 골짜기: 걸음의 크기(학습률) ═══ */
  {
    const U = 38, X = w => 144 + (w - 3) * U, Y = w => 126 - (w - 3) ** 2 * 11, KIND = e => e <= .25 ? 'a' : e >= .4 && e <= .6 ? 'b' : e > 1 ? 'c' : '';
    LAB.def('descent', {
      btn: '공 굴려 바닥 찾기',
      ask: { q: '인공지능은 기울기를 보고 골짜기 바닥(오차가 가장 작은 곳)을 찾아가요. 한 걸음의 크기인 학습률을 1.1처럼 아주 크게 하면 어떻게 될까요?', c: ['바닥에 더 빨리 닿는다', '바닥을 지나쳐 점점 멀어진다', '그 자리에 멈춘다'] },
      todo: '학습률을 바꿔 가며 공을 굴려 보세요. 공을 끌어서 출발 자리도 바꿀 수 있어요.',
      init(S) { S.e = .1; S.w0 = 5; S.did = {}; S.reset = () => { S.w = S.w0; S.from = S.w0; S.k = 1; S.n = 0; S.auto = false; S.hist = []; S.out = false; }; S.reset(); },
      goals: S => [['작은 걸음 (0.25 아래)', S.did.a || 0, 3], ['알맞은 걸음 (0.4 ~ 0.6)', S.did.b || 0, 2], ['큰 걸음 (1 보다 크게)', S.did.c || 0, 3]],
      ctl(S) { return [{ range: '학습률 (걸음의 크기)', min: .05, max: 1.2, step: .05, get: () => S.e, set: v => { S.e = R(v * 100) / 100; S.reset(); }, fmt: v => v.toFixed(2) }, { btn: '한 걸음', run: () => { S.auto = false; S.want = true; }, off: () => S.out || S.k < 1 }, { btn: () => S.auto ? '멈추기' : '계속 굴리기', main: true, run: () => { if (S.out || S.n >= 14) S.reset(); S.auto = !S.auto; } }, { btn: '다시 놓기', run: S.reset }]; },
      hot: (S, x, y) => Math.hypot(x - X(S.w), y - Y(S.w)) < 13, drag(S, x, y, first) { if (first && (S.out || Math.hypot(x - X(S.w), y - Y(S.w) + 5) > 20)) return false; S.w0 = clamp(R(((x - 144) / U + 3) * 10) / 10, 0, 6); S.reset(); },
      tick(S, dt) {
        S.dt = dt; if (S.k < 1) { S.k = Math.min(1, S.k + dt * 2.6); if (S.k === 1) { SFX.play('land'); if (Math.abs(S.w - 3) < .03 && !S.hit) { S.hit = true; burst(S, X(3), Y(3) - 6, 18, PARTY); SFX.play('right'); } } return; }
        S.wait = (S.wait || 0) - dt; if (!S.want && !(S.auto && S.wait <= 0)) return; S.want = false; if (S.out || S.n >= 14) { S.auto = false; return; }
        S.hist.push(S.w); if (S.hist.length > 7) S.hist.shift(); S.from = S.w; S.w -= S.e * 2 * (S.w - 3); S.n++; S.k = 0; S.wait = .12; S.hit = S.hit && Math.abs(S.w - 3) < .03; const kk = KIND(S.e); if (kk) S.did[kk] = (S.did[kk] || 0) + 1; if (S.w < -.3 || S.w > 6.3) { S.out = true; S.auto = false; }
      },
      back(P) {
        for (let x = 0; x < W; x++) { const w = (x - 144) / U + 3, y = R(Math.max(10, Y(w))); for (let v = y; v < G + 6; v++) { const n = noise(x / 9, v / 7, 5), d = v - y; P.p(x, v, d < 1 ? INK : d < 3 ? '#c9e58a' : d < 5 ? '#8fb667' : n > .6 ? '#8496b6' : n < .36 ? '#647597' : '#7385a6'); } }
        for (let k = 0; k < 8; k++) { const w = [.2, .7, 1.2, 1.8, 4.3, 4.9, 5.4, 5.9][k]; P.poly([[X(w) - 3, Y(w) + 16], [X(w), Y(w) + 9], [X(w) + 3, Y(w) + 16]], ['#bfe6f7', '#d8c4f2'][k % 2]); }
      },
      draw(P, S, T) {
        P.r(X(3), Y(3) - 1, 1, 6, INK); flag(P, X(3) + 1, Y(3) + 2, LEAF, S.t); T(X(3), Y(3) + 16, '바닥 w = 3', 'tag');
        S.hist.forEach((w, i) => { P.ell(X(w), Y(w) - 3, 2, 2, mix('#7385a6', '#fff3c4', (i + 1) / S.hist.length)); });
        const to = clamp(S.w, -.6, 6.6), fr = clamp(S.from, -.6, 6.6), w = lerp(fr, to, S.k), y = lerp(Y(fr), Y(to), S.k) - Math.sin(S.k * Math.PI) * (8 + Math.abs(to - fr) * 7);
        const mw = S.k >= 1 && !S.out ? S.w : null; if (mw != null && Math.abs(mw - 3) > .05) { const g = 2 * (mw - 3), s = -Math.sign(g), L = clamp(Math.abs(g) * S.e * U, 4, 170), yy = Y(mw) - 18; P.r(Math.min(X(mw), X(mw) + s * L), yy, L, 2, RED); for (let i = 0; i < 4; i++) P.r(X(mw) + s * (L - i), yy - i, 1, 2 + i * 2, RED); }
        if (!(S.out && S.k >= 1)) { ballAt(P, X(w), y - 6, 6, GOLD); P.p(X(w) - 2, y - 7, INK).p(X(w) + 2, y - 7, INK).r(X(w) - 1, y - 4, 3, 1, INK); } else T(144, 76, '골짜기 밖으로 튕겨 나갔어요!', 'red');
        T(40, 12, S.n + '걸음', 'lab'); who(P, S, me(), 144, 52 + Math.sin(S.t) * 2, { air: true, joy: S.step === 2 }); P.ell(144, 53 + Math.sin(S.t) * 2, 16, 5, '#ffffff').ell(134, 55, 9, 4, '#e6f1f3'); bits(P, S, S.dt || 0);
      },
      read(S) { const q = 1 - 2 * S.e, d = Math.abs(S.w - 3); return list(row('지금 자리 w', S.out ? '골짜기 밖' : fx(S.w)), row('바닥까지 거리', S.out ? '점점 멀어짐' : fx(d)), row('기울기 2(w − 3)', S.out ? '–' : fx(2 * (S.w - 3))), row('한 걸음마다 거리가', num(Math.abs(q)) + '배', 'dim')); },
      end: () => ({ ok: 1, fact: '학습률이 1 보다 크면 바닥을 지나쳐 점점 멀어졌어요', why: '새 자리는 w − (학습률) × (기울기) 예요. 이 골짜기에서는 한 걸음마다 바닥까지의 거리가 |1 − 2 × 학습률| 배가 돼요. 0.1이면 0.8배씩 천천히, 0.5면 단번에 0, 1.1이면 1.2배씩 멀어지지요.', key: '학습률은 너무 작아도 느리고, 너무 커도 바닥을 놓친다' })
    });
  }

  /* ═══ 바닷속 수족관: 표시하고 다시 건지기 (표본으로 추정) ═══ */
  {
    const M = 25, TY = 18, TB = 128, COL = ['#ee9148', '#5fb0dc', '#e77f9b', '#8fcf6a', '#b79be6'];
    const fish = (P, x, y, dir, c, mark, big) => { x = R(x); y = R(y); P.r(x - 3, y - 2, 7, 4, dk(c, .3)).r(x - 3, y - 1, 7, 2, c).r(x - 2, y - 2, 5, 1, lt(c, .25)).r(x - dir * 5, y - 2, 2, 1, c).r(x - dir * 5, y + 1, 2, 1, c).r(x - dir * 4, y - 1, 1, 2, c).p(x + dir * 2, y - 1, INK); if (mark) P.r(x - 1, y - 4, 3, 3, INK).r(x - 1, y - 4, 2, 2, '#ffee5a'); };
    LAB.def('aquarium', {
      btn: '물고기 수 알아내기', host: 'penguin',
      ask: { q: '큰 수조 안에서 물고기들이 쉬지 않고 헤엄쳐요. 하나하나 셀 수는 없는데, 눈으로 어림하면 몇 마리쯤 될까요?', c: ['60마리쯤', '100마리쯤', '160마리쯤'] },
      todo: '25마리에 표시한 뒤 다시 건져서, 표시된 비율로 전체를 추정해 보세요.',
      init(S) { S.g = Math.floor(Math.random() * 3); S.N = [60, 100, 160][S.g] + Math.floor(Math.random() * 13) - 6; S.f = Array.from({ length: S.N }, (_, i) => ({ x: 24 + Math.random() * 240, y: TY + 12 + Math.random() * 84, d: Math.random() < .5 ? -1 : 1, v: 9 + Math.random() * 16, p: Math.random() * TAU, c: COL[i % 5], m: false })); S.tr = []; S.net = -1; S.up = []; S.mk = false; },
      goals: S => [['25마리에 표시하기', S.mk ? 1 : 0, 1], ['다시 25마리씩 건져 보기', S.tr.length, 5]],
      est: S => { const s = S.tr.reduce((a, b) => a + b, 0); return s ? M * M * S.tr.length / s : 0; },
      ctl(S) { const busy = () => S.net >= 0, dip = () => { S.net = 0; S.up = S.f.slice().sort(() => Math.random() - .5).slice(0, M); SFX.play('slide'); }; return [{ btn: '25마리 건져 표시하기', main: true, run: dip, off: () => S.mk || busy() }, { btn: '다시 25마리 건지기', run: dip, off: () => !S.mk || busy() }]; },
      tick(S, dt) {
        S.dt = dt; for (const f of S.f) { f.x += f.d * f.v * dt; if (f.x < 22 || f.x > 266) { f.d *= -1; f.x = clamp(f.x, 22, 266); } }
        if (S.net >= 0) { const o = S.net; S.net += dt / 2.6; if (o < .5 && S.net >= .5) { if (!S.mk) { for (const f of S.up) f.m = true; S.mk = true; SFX.play('stamp'); } else { S.tr.push(S.up.filter(f => f.m).length); SFX.play('acorn'); } } if (S.net >= 1) { S.net = -1; for (const f of S.up) { f.x = 24 + Math.random() * 240; f.y = TY + 12 + Math.random() * 84; } S.up = []; } }
      },
      back(P) {
        P.r(8, TY - 8, 272, TB - TY + 18, INK).r(10, TY - 6, 268, TB - TY + 14, '#d7ccb2'); for (let y = TY; y < TB; y++) { const v = (y - TY) / (TB - TY); P.r(14, y, 260, 1, mix('#8fdbe4', '#2f7fae', R(v * 8) / 8)); }
        for (const [x, w] of [[50, 16], [120, 22], [204, 14]]) for (let y = TY; y < TB - 14; y++) for (let i = 0; i < w; i += 2) if ((i / 2 + y) % 2) P.p(x + i + (y - TY) * .3, y, '#bdeef0');
        for (let x = 14; x < 274; x++) P.r(x, TB - 7 - R(noise(x / 14, 1, 8) * 5), 1, 14, noise(x / 4, 2, 1) > .5 ? '#f0d9a0' : '#e4c98a'); P.r(14, TB, 260, 8, '#d7ccb2').r(8, TB + 2, 272, 1, INK);
        for (const [x, c, h] of [[34, '#e77f9b', 14], [70, '#ee9148', 9], [236, '#b79be6', 15], [256, '#e77f9b', 9]]) for (const [u, v] of [[0, h], [-4, h * .6], [4, h * .75], [-7, h * .35], [7, h * .4]]) P.r(x + u, TB - 8 - v, 3, v + 2, c).r(x + u, TB - 8 - v, 3, 2, lt(c, .4)); P.ell(160, TB - 6, 12, 6, '#8d95a5').ell(158, TB - 8, 8, 3, '#b3bac6');
      },
      draw(P, S, T) {
        for (const x of [100, 108, 200, 208, 216]) for (let j = 0; j < 26; j++) P.r(x + Math.sin(S.t * 1.6 + j * .25 + x) * (j / 9), TB - 8 - j, 2, 1, j % 5 < 2 ? '#7fcf8a' : '#4f9f72');
        const k = S.net < 0 ? 0 : S.net < .25 ? S.net * 4 : S.net < .85 ? 1 : (1 - S.net) / .15, held = S.net > .22 && S.net < .85, in_ = new Set(held ? S.up : []);
        for (const f of S.f) if (!in_.has(f)) fish(P, f.x, f.y + Math.sin(S.t * 2 + f.p) * 2, f.d, f.c, f.m);
        for (let i = 0; i < 7; i++) { const y = TB - 14 - (S.t * 16 + i * 27) % 96; P.ring(40 + i * 34 + Math.sin(S.t * 2 + i) * 3, y, 1.5, 1.5, '#e9fbff'); }
        if (S.net >= 0) { const y = S.net < .25 ? lerp(-10, 80, k) : S.net < .5 ? lerp(80, 44, (S.net - .25) * 4) : 44; P.r(143, 0, 3, Math.max(0, y - 20), INK).r(144, 0, 1, Math.max(0, y - 20), WOOD); P.r(96, y - 22, 96, 3, INK).r(97, y - 21, 94, 1, '#e9e2cf'); for (let x = 98; x < 192; x += 5) P.r(x, y - 18, 1, 42 - Math.abs(x - 144) * .25, '#f6f0dd'); for (let v = 0; v < 40; v += 5) P.r(98 + v * .2, y - 17 + v, 92 - v * .4, 1, '#f6f0dd'); if (held) S.up.forEach((f, i) => fish(P, 106 + i % 7 * 12, y - 12 + Math.floor(i / 7) * 9, i % 2 ? 1 : -1, f.c, f.m)); if (S.net >= .5) T(144, y + 32, S.tr.length ? `25마리 가운데 표시 ${S.tr[S.tr.length - 1]}마리` : '25마리에 노란 표시!', 'tag'); }
        P.r(10, TY - 6, 268, 4, '#f4ecd6'); who(P, S, 'penguin', 262, 159, { flip: true, joy: S.step === 2 }); who(P, S, me(), 26, 159, { joy: S.step === 2 }); if (S.step === 2) T(144, 12, '실제로는 ' + S.N + '마리!', 'tag'); bits(P, S, S.dt || 0);
      },
      read(S) { const e = LAB.defs.aquarium.est(S), s = S.tr.reduce((a, b) => a + b, 0); return list(row('표시한 물고기', S.mk ? M + '마리' : '–'), row('다시 건진 물고기', S.tr.length * M + '마리'), row('그 가운데 표시된 것', S.tr.length ? s + '마리' : '–'), row('추정한 전체 수', e ? '약 ' + R(e) + '마리' : '–')); },
      end(S) { const e = R(LAB.defs.aquarium.est(S)); return { ok: S.g, fact: `추정은 약 ${e}마리, 실제로는 ${S.N}마리`, why: `잘 섞였다면 「다시 건진 것 가운데 표시된 비율」은 「전체 가운데 표시된 비율」과 비슷해요. 그래서 전체 수는 25 × (다시 건진 수) ÷ (표시된 수) 로 어림해요. 여러 번 건져 모을수록 추정이 덜 흔들려요.`, key: '표본의 비율로 모집단을 추정한다 (표시하고 다시 잡기)' }; }
    });
  }
})();
