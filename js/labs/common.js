/* 공통수학1 · 공통수학2 섬의 체험 (2022 개정 교육과정). 쓰는 법은 js/labs.js 맨 위 */
(() => {
  const LAB = window.LAB, SFX = window.SFX, K = LAB.kit, { hash, noise, mix, dk, lt, W, H, R, TAU, INK, CR, WOOD, WD, RED, GOLD, BLUE, ORG, LEAF, G, clamp, lerp, fx, num, row, list, box, wood, ballAt, flower, tree, flag, who, me, burst, bits, PARTY, panel, paper, dash, curve, axes, acorn, star, neg, sg, near, inBox } = K;

  /* ═══ 나머지 보물 탐지기: 나머지정리와 인수정리 [10공수1-01-02] [10공수1-01-03] ═══ */
  {
    const f = a => a * a * a - 2 * a * a - 5 * a + 6, X = a => 38 + (a + 3) * 31, Y0 = 78, U = 2, A = [-3, -2, -1, 0, 1, 2, 3, 4];
    LAB.def('remain', {
      btn: '보물 찾으러 가기', host: 'lamb', ground: { none: true },
      ask: { q: '다항식 x³ − 2x² − 5x + 6 을 x − 2 로 나눈 나머지를, 나눗셈을 하지 않고도 알 수 있을까요?', c: ['직접 나누어 보아야만 안다', 'x 에 2 를 넣은 값이 나머지다', 'x 에 −2 를 넣은 값이 나머지다'] },
      todo: '자리 a 로 걸어가 x − a 로 나눈 나머지를 재 보세요. 나머지가 0 인 자리에 보물이 묻혀 있어요.',
      init(S) { S.a = 2; S.x = X(2); S.got = new Map(); S.run = 0; },
      goals: S => [['나머지가 0 인 자리 모두 찾기', [...S.got.keys()].filter(a => !f(a)).length, 3], ['0 이 아닌 자리도 재 보기', [...S.got.keys()].filter(a => f(a)).length, 3]],
      ctl(S) { const go = () => Math.abs(S.x - X(S.a)) > 1 || S.run > 0; return [{ range: '걸어갈 자리 a', min: -3, max: 4, step: 1, get: () => S.a, set: v => { S.a = v; }, fmt: v => 'a = ' + neg(v) }, { btn: '여기서 나누어 보기', main: true, run: () => { S.run = .01; SFX.play('slide'); }, off: () => go() || S.got.has(S.a) }]; },
      hot: (S, x, y) => y > 30 && y < 150, drag(S, x, y) { const a = clamp(R((x - 38) / 31) - 3, -3, 4); if (a !== S.a && !S.run) { S.a = a; SFX.play('click'); } },
      tick(S, dt) {
        S.dt = dt; const d = X(S.a) - S.x; S.x += clamp(d, -dt * 120, dt * 120); S.walk = Math.abs(d) > 1;
        if (S.run) { S.run += dt / .8; if (S.run >= 1) { S.run = 0; const v = f(S.a); S.got.set(S.a, S.t); if (!v) { SFX.play('acorn'); burst(S, X(S.a), Y0 + 6, 20, ['#ffe27a', '#f0bd4a', '#ffffff']); } else SFX.play('land'); if ([...S.got.keys()].filter(a => !f(a)).length === 3 && !v) SFX.play('right'); } }
      },
      back(P) {
        tree(P, 12, Y0 + 2, LAB.leaf, 9); tree(P, 279, Y0 + 2, LAB.leaf, 9);
        for (let x = 0; x < W; x++) for (let y = Y0; y < H; y++) { const d = y - Y0 - noise(x / 9, 1, 4) * 3, n = noise(x / 12, y / 7, 6); P.p(x, y, d < 1 ? '#cbe28d' : d < 5 ? (n > .5 ? '#a6d272' : '#8fc25e') : d < 7 ? '#6d5a45' : n > .66 ? '#b48a68' : n < .34 ? '#94694f' : y > 140 ? '#8d6552' : '#a37858'); }
        for (let k = 0; k < 30; k++) { const x = hash(k, 1, 31) * W, y = Y0 + 14 + hash(k, 2, 31) * 66; P.ell(x, y, 2 + k % 3, 1.5, '#c5a27f').p(x - 1, y - 1, '#e0c4a2'); }
        for (const a of A) { P.r(X(a) - 1, Y0 - 1, 3, 4, INK).r(X(a), Y0 - 1, 1, 3, '#ffffff'); }
      },
      draw(P, S, T) {
        if (S.got.size === 8) curve(P, X(-3), X(4), x => Y0 - f((x - 38) / 31 - 3) * U, '#fff3c4', 2);
        for (const [a, t] of S.got) {
          const v = f(a), k = Math.min(1, (S.t - t) * 3 + .1), h = R(Math.abs(v) * U * k), x = X(a);
          if (v > 0) { P.r(x - 6, Y0 - h, 13, h, INK).r(x - 5, Y0 - h + 1, 11, h - 1, ORG).r(x - 5, Y0 - h + 1, 3, h - 1, '#ffc083'); for (let y = 6; y < h; y += 6) P.r(x - 5, Y0 - y, 11, 1, '#c96f33'); }
          else if (v < 0) { P.r(x - 6, Y0 + 3, 13, h, INK).r(x - 5, Y0 + 3, 11, h - 1, BLUE).r(x - 5, Y0 + 3, 3, h - 1, '#a4d6f2'); for (let y = 6; y < h; y += 6) P.r(x - 5, Y0 + 3 + y, 11, 1, '#397fae'); }
          else { const y = Y0 + 22 - k * 14; P.r(x - 11, y - 2, 23, 16, INK).r(x - 10, y + 4, 21, 9, '#a8693c').r(x - 10, y - 1, 21, 5, '#c98848').r(x - 10, y + 3, 21, 1, INK).r(x - 2, y + 2, 5, 5, GOLD).r(x - 7, y - 1, 2, 14, GOLD).r(x + 6, y - 1, 2, 14, GOLD); if ((S.t * 2 + a) % 1.4 < .5) star(P, x + 9, y - 6, 3, '#ffe27a'); }
          T(x, v > 0 ? Y0 - h - 9 : v < 0 ? Y0 + h + 11 : Y0 + 31, v ? neg(v) : '0', v > 0 ? 'gold' : v < 0 ? 'blue' : 'red');
        }
        for (const a of A) T(X(a), 150, neg(a), 'lite'); T(262, 150, 'a', 'lite');
        const x = S.x, j = S.run ? Math.sin(S.t * 40) : 0; if (S.run) { for (let i = 0; i < 4; i++) { const r = ((S.run * 3 + i / 4) % 1) * 26; P.ring(x, Y0 + 2, r, r * .3, i % 2 ? '#fff3b8' : '#ffd866'); } }
        P.line(x - 10, Y0 - 14, x + j, Y0 - 4, INK, 2).ell(x + j, Y0 - 1, 7, 2.6, INK).ell(x + j, Y0 - 1.6, 5.5, 1.6, '#ffd866');
        who(P, S, me(), x - 17, Y0 + 2, { joy: S.step === 2, still: S.walk && Math.floor(S.t * 8) % 2 === 0 }); T(144, 12, 'x³ − 2x² − 5x + 6 = (x − a) × (몫) + (나머지)', 'tag'); bits(P, S, S.dt || 0);
      },
      read(S) { const a = S.a, b = a - 2, c = a * b - 5, on = S.got.has(a); return list(row('나누는 식', a ? `x ${sg(-a)}` : 'x'), row('몫', on ? `x² ${b ? sg(b).replace(/ 1$/, ' ') + 'x' : ''} ${c ? sg(c) : ''}` : '–'), row('나머지', on ? neg(f(a)) : '–'), row(`x 에 ${neg(a)} 를 넣으면`, neg(a ** 3) + ' ' + sg(-2 * a * a) + ' ' + sg(-5 * a) + ' + 6 = ' + neg(f(a)), 'dim')); },
      end: () => ({ ok: 1, fact: 'a = −2, 1, 3 에서 나머지가 0 — x³ − 2x² − 5x + 6 = (x + 2)(x − 1)(x − 3)', why: 'x³ − 2x² − 5x + 6 = (x − a) × (몫) + (나머지) 는 x 에 무엇을 넣어도 성립하는 항등식이에요. x 에 a 를 넣으면 (x − a) 가 0 이 되어 나머지만 남지요. 나머지가 0 이면 x − a 로 나누어떨어지니, x − a 가 인수예요.', key: '나머지정리: 다항식 P(x) 를 x − a 로 나눈 나머지는 P(a)' })
    });
  }

  /* ═══ 아이스크림 가게: 순열과 조합 [10공수1-03-02] [10공수1-03-03] ═══ */
  {
    const COL = ['#f29ab0', '#8a5a3c', '#a9d98a', '#fff0c0', '#8fc4ea'], NAME = ['딸기', '초코', '녹차', '바닐라', '소다'], SETS = [], PM = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]], SX = 113, SY = 9, C = 17;
    for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) for (let c = b + 1; c < 5; c++) SETS.push([a, b, c]);
    const at = o => { const s = [...o].sort(), i = SETS.findIndex(q => q.join() === s.join()), j = PM.findIndex(p => p.map(k => s[k]).join() === o.join()); return [i, j]; };
    const mini = (P, x, y, o) => { P.poly([[x - 3, y + 1], [x + 3, y + 1], [x, y + 7]], '#d99a4e').r(x - 3, y + 1, 7, 1, '#f0c486'); o.forEach((c, k) => P.r(x - 2, y - 2 - k * 3, 5, 3, COL[c]).r(x - 2, y - 2 - k * 3, 5, 1, lt(COL[c], .4))); };
    LAB.def('cones', {
      btn: '아이스크림 쌓기', host: 'raccoon',
      ask: { q: '다섯 가지 맛에서 서로 다른 세 가지를 골라요. 콘에 쌓을 때(쌓는 순서가 다르면 다른 아이스크림)는 컵에 담을 때보다 가짓수가 몇 배 많을까요?', c: ['3배', '6배', '똑같다'] },
      todo: '통을 눌러 콘에 세 덩어리를 쌓아 보세요. 완성한 콘은 진열장에 놓이고, 맛이 같은 콘은 같은 줄에 모여요.',
      init(S) { S.cur = []; S.done = new Map(); S.mine = 0; S.fly = null; S.q = 0; S.wait = 0; S.add = (o, own) => { const k = o.join(), [i, j] = at(o); if (S.done.has(k)) { if (own) { SFX.play('wrong'); S.dup = 1.6; } return false; } S.done.set(k, S.t); if (own) S.mine++; S.last = [i, j]; SFX.play(own ? 'acorn' : 'click'); return true; }; S.scoop = c => { if (S.cur.includes(c) || S.cur.length > 2 || S.fly) return; S.cur.push(c); S.pop = 1; SFX.play('jump'); if (S.cur.length === 3) S.fly = { o: S.cur.slice(), t: 0 }; }; },
      goals: S => [['직접 콘 쌓아 진열하기', S.mine, 3], ['서로 다른 콘을 모두 진열하기', S.done.size, 60]],
      ctl: S => [...NAME.map((n, c) => ({ btn: n, run: () => S.scoop(c), off: () => S.cur.includes(c) || !!S.fly || S.done.size === 60 })), { btn: '남은 콘 모두 쌓기', main: true, run: () => { S.q = 60; }, off: () => S.mine < 3 || S.q > 0 || S.done.size === 60 }],
      hot: (S, x, y) => inBox(x, y, 6, 116, 100, 24), drag(S, x, y, first) { if (first && inBox(x, y, 6, 112, 100, 30)) S.scoop(clamp(Math.floor((x - 6) / 20), 0, 4)); return false; },
      tick(S, dt) {
        S.dt = dt; S.pop = Math.max(0, (S.pop || 0) - dt * 4); S.dup = Math.max(0, (S.dup || 0) - dt); if (S.fly) { S.fly.t += dt * 1.8; if (S.fly.t >= 1) { S.add(S.fly.o, true); S.fly = null; S.cur = []; } }
        if (S.q > 0) { S.wait -= dt; if (S.wait <= 0) { S.wait = .045; let ok = false; for (const s of SETS) { for (const p of PM) { const o = p.map(k => s[k]); if (!S.done.has(o.join())) { S.add(o); ok = true; break; } } if (ok) break; } if (S.done.size === 60) { S.q = 0; SFX.play('right'); burst(S, 198, 40, 30, PARTY); } } }
      },
      back(P) {
        wood(P, 104, 2, 182, 137, '#c98f5c'); P.r(109, 6, 172, 129, '#6d4636'); for (let j = 0; j < 6; j++) P.r(109, SY + 16 + j * C, 172, 2, '#a8744c').r(109, SY + 18 + j * C, 172, 1, '#4f3127'); P.r(109, 113, 172, 1, '#f0d6a2'); for (let i = 0; i < 10; i++) if (i % 2) P.r(SX + i * C - 1, 7, C - 1, 104, 'rgba(255,240,210,.07)');
        box(P, 4, 116, 98, 30, '#e98a78'); for (let i = 0; i < 12; i++) P.r(5 + i * 8, 106, 8, 9, i % 2 ? CR : RED).r(5 + i * 8, 115, 8, 2, i % 2 ? '#dcccac' : '#a9402f'); P.r(4, 105, 98, 1, INK);
        for (let i = 0; i < 5; i++) { const x = 16 + i * 19; P.ell(x, 125, 8.5, 4.5, INK).ell(x, 125, 7.5, 3.6, dk(COL[i], .15)).ell(x - .5, 124, 6, 2.6, COL[i]).r(x - 4, 123, 3, 1, lt(COL[i], .6)); }
      },
      draw(P, S, T) {
        for (const [k, t] of S.done) { const o = k.split(',').map(Number), [i, j] = at(o), b = Math.max(0, 1 - (S.t - t) * 4) * 4; mini(P, SX + 7 + i * C, SY + 9 + j * C - b, o); }
        SETS.forEach((s, i) => { const n = PM.filter(p => S.done.has(p.map(k => s[k]).join())).length, x = SX + 7 + i * C, y = 126; if (!n) { P.r(x - 5, y, 11, 1, '#8a6250'); return; } P.r(x - 6, y - 3, 13, 9, INK).r(x - 5, y - 2, 11, 7, '#e9f3f6'); s.forEach((c, k) => P.r(x - 4 + k * 3, y - 5 + (k === 1 ? -1 : 0), 3, 5, COL[c])); if (n === 6) P.r(x - 6, y + 7, 13, 1, GOLD); });
        const cx = 40, by = 84, f = S.fly, u = f ? Math.min(1, f.t) : 0, [i, j] = f ? at(f.o) : [0, 0], x = lerp(cx, SX + 7 + i * C, u * u), y = lerp(by, SY + 9 + j * C, u * u) - Math.sin(u * Math.PI) * 20, s = 1 - u * .75, o = f ? f.o : S.cur;
        P.poly([[x - 13 * s, y], [x + 13 * s, y], [x, y + 28 * s]], INK).poly([[x - 11 * s, y + 1], [x + 11 * s, y + 1], [x, y + 25 * s]], '#d99a4e'); if (s > .6) for (let q = -1; q < 2; q++) P.line(x - 6 + q * 5, y + 2, x + q * 4, y + 15, '#b87a38').line(x + 6 + q * 5, y + 2, x + q * 4, y + 15, '#b87a38');
        o.forEach((c, k) => { const r = 11 * s, Y = y - (6 + k * 14) * s - (k === o.length - 1 ? S.pop * 8 : 0); P.ell(x, Y, r + 1, r * .86 + 1, INK).ell(x, Y, r, r * .86, dk(COL[c], .1)).ell(x - 1, Y - 1.5 * s, r * .8, r * .6, COL[c]); if (s > .5) P.r(x - 6 * s, Y - 5 * s, 4 * s, 2 * s, lt(COL[c], .6)); });
        T(197, 146, '세로 한 줄 = 고른 맛이 같은 콘 6개 → 컵으로는 1가지', 'lab'); if (S.dup) T(52, 20, '이미 진열한 콘이에요', 'red'); if (!o.length && !S.done.size) T(52, 40, '맛을 골라 쌓아 보세요', 'lab');
        who(P, S, me(), 84, 106, { joy: S.step === 2 || f, air: true }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('진열한 콘', S.done.size + ' / 60'), row('모인 맛 묶음(컵)', SETS.filter(s => PM.some(p => S.done.has(p.map(k => s[k]).join()))).length + ' / 10'), row('콘: 5 × 4 × 3', '₅P₃ = 60', 'dim'), row('컵: 60 ÷ 6', '₅C₃ = 10', 'dim')),
      end: () => ({ ok: 1, fact: '콘은 60가지, 컵은 10가지 — 꼭 6배', why: '맨 아래 5가지, 가운데 4가지, 맨 위 3가지라서 콘은 5 × 4 × 3 = 60가지예요. 그런데 고른 세 가지 맛이 같으면 쌓는 순서만 3 × 2 × 1 = 6가지지요. 순서를 따지지 않는 컵은 6개씩 하나로 묶여 60 ÷ 6 = 10가지예요.', key: '순열 ₙPᵣ 는 순서까지, 조합 ₙCᵣ 는 고르기만 · ₙCᵣ = ₙPᵣ ÷ r!' })
    });
  }

  /* ═══ 행렬 재활용 센터: 행렬의 곱셈 [10공수1-04-01] [10공수1-04-02] ═══ */
  {
    const A = [[4, 2], [3, 5]], B = [[2, 1], [3, 2]], mul = (M, N) => [0, 1].map(i => [0, 1].map(j => M[i][0] * N[0][j] + M[i][1] * N[1][j])), BX = [34, 128, 222], BY = 38, C = 24;
    const sun = (P, x, y) => { for (let i = 0; i < 8; i++) P.r(x + Math.cos(i / 8 * TAU) * 6 - .5, y + Math.sin(i / 8 * TAU) * 6 - .5, 2, 2, ORG); P.ell(x, y, 4, 4, INK).ell(x, y, 3, 3, GOLD); }, moon = (P, x, y) => { P.ell(x, y, 5, 5, INK).ell(x, y, 4, 4, '#b7c6ee').ell(x + 2, y - 1, 3, 3, '#5a6aa0'); };
    const pet = (P, x, y) => P.r(x - 2, y - 7, 5, 3, INK).r(x - 1, y - 6, 3, 2, BLUE).r(x - 4, y - 4, 9, 11, INK).r(x - 3, y - 3, 7, 9, '#cfeefa').r(x - 3, y, 7, 3, '#7fc4ea').r(x - 2, y - 3, 1, 9, '#ffffff'), can = (P, x, y) => P.r(x - 4, y - 5, 9, 12, INK).r(x - 3, y - 4, 7, 10, RED).r(x - 3, y - 4, 7, 2, '#e9eef0').r(x - 3, y + 4, 7, 2, '#b9c4cc').r(x - 2, y - 2, 1, 6, '#f5a08e');
    const kg = (P, x, y) => P.r(x - 2, y - 6, 5, 3, INK).poly([[x - 4, y - 3], [x + 5, y - 3], [x + 7, y + 6], [x - 6, y + 6]], INK).poly([[x - 3, y - 2], [x + 4, y - 2], [x + 6, y + 5], [x - 5, y + 5]], '#8d9bb0'), pt = (P, x, y) => star(P, x, y, 5, GOLD);
    LAB.def('recycle', {
      btn: '행렬로 셈하기', host: 'lamb',
      ask: { q: '해마을은 페트병 4묶음, 캔 2묶음을 모았어요. 한 묶음에 페트병은 2점, 캔은 3점이에요. 해마을의 점수를 행렬로 셈하려면?', c: ['같은 자리에 있는 수끼리만 곱한다', '행과 열의 수를 차례로 곱해서 더한다', '모두 더한 다음 곱한다'] },
      todo: '오른쪽 행렬의 빈칸을 눌러 채워 보세요. 왼쪽 행렬의 행과 가운데 행렬의 열이 만나요.',
      init(S) { S.rev = false; S.v = {}; S.run = null; S.all = 0; S.back = 0; S.M = () => S.rev ? [B, A] : [A, B]; S.go = (i, j) => { const k = (S.rev ? 'r' : 'f') + i + j; if (S.run || S.v[k]) return; S.run = { i, j, k, t: 0, n: 0 }; SFX.play('open'); }; S.cnt = c => Object.keys(S.v).filter(k => k[0] === c).length; },
      goals: S => [['AB 의 네 칸 채우기', S.cnt('f'), 4], ['순서를 바꾼 BA 의 네 칸 채우기', S.cnt('r'), 4]],
      ctl(S) { const o = []; for (const [i, j, a] of [[0, 0, '1행 1열'], [0, 1, '1행 2열'], [1, 0, '2행 1열'], [1, 1, '2행 2열']]) o.push({ btn: a, run: () => S.go(i, j), off: () => !!S.run || !!S.v[(S.rev ? 'r' : 'f') + i + j] }); return [...o, { btn: () => S.rev ? 'AB 로 돌아가기' : '순서 바꿔 BA 셈하기', main: true, run: () => { S.rev = !S.rev; SFX.play('exit'); }, off: () => !!S.run || (S.cnt('f') < 4) }]; },
      hot: (S, x, y) => inBox(x, y, BX[2], BY, C * 2, C * 2), drag(S, x, y, first) { if (first && inBox(x, y, BX[2], BY, C * 2, C * 2)) S.go(Math.floor((y - BY) / C), Math.floor((x - BX[2]) / C)); return false; },
      tick(S, dt) { S.dt = dt; const q = S.run; if (!q) return; q.t += dt / 2.6; const n = q.t > .75 ? 3 : q.t > .42 ? 2 : q.t > .12 ? 1 : 0; if (n > q.n) { q.n = n; SFX.play(n === 3 ? 'acorn' : 'click'); if (n === 3) { const [M, N] = S.M(); S.v[q.k] = mul(M, N)[q.i][q.j]; burst(S, BX[2] + q.j * C + 12, BY + q.i * C + 12, 10, PARTY); if (S.cnt(q.k[0]) === 4) SFX.play('right'); } } if (q.t >= 1) S.run = null; },
      back(P) {
        for (const x of BX) { panel(P, x - 2, BY - 2, C * 2 + 4, C * 2 + 4, '#3d5a4c'); } tree(P, 10, G - 2, LAB.leaf, 8); tree(P, 280, G - 2, LAB.leaf, 8);
        for (const [x, c] of [[78, BLUE], [196, RED]]) { P.r(x - 17, 112, 35, 28, INK).r(x - 16, 113, 33, 26, c).r(x - 16, 113, 33, 3, lt(c, .4)).r(x - 19, 108, 39, 6, INK).r(x - 18, 109, 37, 4, dk(c, .2)).r(x + 12, 116, 4, 22, dk(c, .16)); P.poly([[x - 6, 131], [x + 6, 131], [x, 121]], CR); } pet(P, 78, 128); can(P, 196, 127);
      },
      draw(P, S, T) {
        const [M, N] = S.M(), q = S.run, pre = S.rev ? 'r' : 'f';
        const cell = (b, i, j, v, on) => { const x = BX[b] + j * C, y = BY + i * C; P.r(x + 1, y + 1, C - 2, C - 2, on ? '#ffe27a' : '#547864'); if (v != null) T(x + C / 2, y + C / 2, v, on ? '' : 'lite'); };
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { cell(0, i, j, M[i][j], q && q.i === i && (q.n === 1 ? j === 0 : q.n === 2 ? j === 1 : true)); cell(1, i, j, N[i][j], q && q.j === j && (q.n === 1 ? i === 0 : q.n === 2 ? i === 1 : true)); const v = S.v[pre + i + j]; cell(2, i, j, v, q && q.i === i && q.j === j); if (v == null && !q) T(BX[2] + j * C + 12, BY + i * C + 12, '?', 'lite'); }
        T(105, BY + C, '×', 'lab'); T(199, BY + C, '=', 'lab'); T(BX[0] + C, 12, S.rev ? 'B 한 묶음의 값' : 'A 모은 묶음', 'tag'); T(BX[1] + C, 12, S.rev ? 'A 모은 묶음' : 'B 한 묶음의 값', 'tag'); T(BX[2] + C, 12, S.rev ? 'BA' : 'AB', 'tag');
        const ic = (b, rows, cols) => { rows.forEach((f, i) => f(P, BX[b] - 13, BY + i * C + 12)); cols.forEach((f, j) => f(P, BX[b] + j * C + 12, BY - 13)); }; if (S.rev) { ic(0, [pet, can], [pt, kg]); ic(1, [sun, moon], [pet, can]); } else { ic(0, [sun, moon], [pet, can]); ic(1, [pet, can], [pt, kg]); ic(2, [sun, moon], [pt, kg]); }
        if (q) { const a = M[q.i][0], b = N[0][q.j], c = M[q.i][1], d = N[1][q.j]; T(137, 104, q.n < 1 ? `왼쪽 ${q.i + 1}행 · 가운데 ${q.j + 1}열` : q.n === 1 ? `${a} × ${b}` : q.n === 2 ? `${a} × ${b} + ${c} × ${d}` : `${a} × ${b} + ${c} × ${d} = ${a * b + c * d}`, 'gold'); } else if (S.rev && S.cnt('r') === 4) T(137, 104, 'AB 와 BA 가 달라요!', 'red'); else if (S.rev) T(137, 104, '페트병 칸에 마을 수를 곱하게 돼요. 뜻이 통하나요?', 'lab');
        who(P, S, 'lamb', 118, 154, { joy: S.step === 2 }); who(P, S, me(), 156, 154, { flip: true, joy: S.step === 2 || (q && q.n === 3) }); bits(P, S, S.dt || 0);
      },
      read(S) { const m = k => [0, 1].map(i => [0, 1].map(j => S.v[k + i + j] ?? '·')), s = q => `(${q[0].join(', ')} / ${q[1].join(', ')})`; return list(row('해마을', '점수 ' + (S.v.f00 ?? '–') + ' · 무게 ' + (S.v.f01 ?? '–') + 'kg'), row('달마을', '점수 ' + (S.v.f10 ?? '–') + ' · 무게 ' + (S.v.f11 ?? '–') + 'kg'), row('AB (1행 / 2행)', s(m('f')), 'dim'), row('BA (1행 / 2행)', s(m('r')), 'dim')); },
      end: () => ({ ok: 1, fact: '해마을의 점수 = 4 × 2 + 2 × 3 = 14점, 그리고 AB ≠ BA', why: 'A 의 행은 마을, 열은 재활용품이에요. B 의 행은 재활용품, 열은 점수와 무게지요. 재활용품끼리 짝을 맞춰 곱하고 더하면 「마을마다의 점수와 무게」가 나와요. 순서를 바꾸면 짝이 어긋나서 값도 뜻도 달라져요.', key: '행렬의 곱 AB 의 (i, j) 성분 = A 의 i행과 B 의 j열을 차례로 곱해 더한 값' })
    });
  }

  /* ═══ 등대와 뱃길: 원과 직선, 점과 직선 사이의 거리 [10공수2-01-03] [10공수2-01-05] ═══ */
  {
    const U = 11.5, OX = 134, OY = 82, X = x => OX + x * U, Y = y => OY - y * U;
    LAB.def('harbor', {
      btn: '뱃길 정하기', host: 'duck', ground: { none: true },
      ask: { q: '등대 불빛은 반지름이 5 인 원 안을 비춰요. 등대에서 3 만큼 떨어진 곧은 뱃길로 배가 지나가면, 불빛 안을 지나는 길이는 얼마일까요?', c: ['6', '8', '10'] },
      todo: '하얀 뱃길을 끌어서 옮겨 보세요. 등대에서 뱃길까지의 거리 d 와 불빛 반지름 5 를 견주어 보세요.',
      init(S) { S.c = 5; S.v = 5; S.got = {}; S.b = 0; S.see = () => { const d = Math.abs(S.c) / 5, k = d === 5 ? 't' : d > 5 ? 'n' : d === 3 ? 'c' : ''; if (k && !S.got[k]) { S.got[k] = 1; SFX.play('acorn'); burst(S, X(3 * S.c / 25), Y(4 * S.c / 25), 16, PARTY); } }; },
      goals: S => [['불빛 안을 8 만큼 지나는 뱃길 찾기', S.got.c ? 1 : 0, 1], ['불빛에 딱 스치는(접하는) 뱃길 찾기', S.got.t ? 1 : 0, 1], ['불빛에 닿지 않는 뱃길 찾기', S.got.n ? 1 : 0, 1]],
      ctl: S => [{ range: '뱃길 3x + 4y = k', min: -35, max: 35, step: 5, get: () => S.c, set: v => { S.c = v; S.see(); }, fmt: v => 'k = ' + neg(v) }],
      hot: (S, x, y) => Math.abs(3 * (x - OX) / U + 4 * (OY - y) / U - S.c) < 6, drag(S, x, y, first) { const k = 3 * (x - OX) / U + 4 * (OY - y) / U; if (first && Math.abs(k - S.c) > 12) return false; const c = clamp(R(k / 5) * 5, -35, 35); if (c !== S.c) { S.c = c; SFX.play('click'); S.see(); } },
      tick(S, dt) { S.dt = dt; S.v = lerp(S.v, S.c, Math.min(1, dt * 10)); S.b = (S.b + dt * .16) % 1; },
      back(P) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) { const n = noise(x / 22, y / 9, 3), w = (y + R(Math.sin(x / 13) * 2)) % 11 === 0 && noise(x / 9, y / 5, 5) > .5; P.r(x, y, 2, 1, w ? '#8fd3e2' : n > .6 ? '#5fb2cb' : n < .3 ? '#4a9cba' : '#55a8c3'); }
        for (const [x, y, r] of [[14, 20, 13], [276, 146, 15]]) P.ell(x, y, r + 3, r * .7 + 2, '#a9e0e6').ell(x, y, r, r * .7, '#f0dcae').ell(x, y - 2, r - 3, r * .5, '#93c46a'); tree(P, 13, 21, LAB.leaf, 7); tree(P, 277, 147, LAB.leaf, 8);
        for (let i = -11; i <= 13; i++) if (i % 5) P.r(X(i), OY - 1, 1, 3, 'rgba(255,255,255,.55)'); for (let i = -6; i <= 7; i++) if (i % 5) P.r(OX - 1, Y(i), 3, 1, 'rgba(255,255,255,.55)');
      },
      draw(P, S, T) {
        const r = 5 * U; for (let y = -r; y <= r; y++) { const w = Math.sqrt(r * r - y * y); for (let x = -R(w); x <= w; x++) if ((x + y + 400) % 3) { const on = Math.cos(Math.atan2(y, x) - S.t * .9) > .93; if (on || (x + y * 2) % 2 === 0) P.p(OX + x, OY + y, on ? 'rgba(255,246,180,.75)' : 'rgba(255,238,150,.42)'); } } P.ring(OX, OY, r, r, '#fff3b0'); P.ring(OX, OY, r + 1, r + 1, '#ffd866');
        P.r(4, OY, W - 8, 1, 'rgba(255,255,255,.6)').r(OX, 4, 1, H - 8, 'rgba(255,255,255,.6)');
        const c = S.v, yl = x => (c - 3 * x) / 4, xa = (4 - OX) / U, xb = (W - 4 - OX) / U; dash(P, X(xa), Y(yl(xa)), X(xb), Y(yl(xb)), '#ffffff', 2, 6, 4, S.t * 14);
        const d = Math.abs(S.c) / 5, fx0 = 3 * c / 25, fy0 = 4 * c / 25, h = d < 5 ? Math.sqrt(25 - d * d) : 0;
        if (d < 5) { const p = [fx0 - .8 * h, fy0 + .6 * h], q = [fx0 + .8 * h, fy0 - .6 * h]; P.line(X(p[0]), Y(p[1]), X(q[0]), Y(q[1]), INK, 4).line(X(p[0]), Y(p[1]), X(q[0]), Y(q[1]), '#ffcf3f', 2); ballAt(P, X(p[0]), Y(p[1]), 3, RED); ballAt(P, X(q[0]), Y(q[1]), 3, RED); if (h) T(X(q[0]) + 14, Y(q[1]) + 12, '길이 ' + num(2 * h), 'gold'); } else if (d === 5) { ballAt(P, X(fx0), Y(fy0), 4, RED); T(X(fx0), Y(fy0) + (c > 0 ? -14 : 14), '딱 스쳐요', 'red'); }
        if (Math.abs(c) > 1) { dash(P, OX, OY, X(fx0), Y(fy0), INK, 2, 2, 2); T(X(fx0 / 2) + (c > 0 ? 18 : -18), Y(fy0 / 2) + (c > 0 ? 7 : -7), 'd = ' + num(d), 'lab'); }
        P.ell(OX, OY + 5, 11, 5, '#8d95a5').ell(OX, OY + 3, 9, 4, '#c9cdd6').r(OX - 5, OY - 18, 11, 21, INK); for (let j = 0; j < 19; j++) P.r(OX - 4, OY - 17 + j, 9, 1, (j / 5 | 0) % 2 ? '#ffffff' : RED); P.r(OX - 6, OY - 20, 13, 3, INK).r(OX - 3, OY - 26, 7, 6, INK).r(OX - 2, OY - 25, 5, 5, '#fff0a0').poly([[OX - 6, OY - 25], [OX + 1, OY - 32], [OX + 7, OY - 25]], RED);
        const u = lerp(xa + 1, xb - 1, S.b), bx = X(u), by = Y(yl(u)); if (by > -20 && by < H + 20) { P.ell(bx, by + 3, 15, 4, '#bfeaf0').poly([[bx - 14, by - 5], [bx + 14, by - 5], [bx + 9, by + 4], [bx - 9, by + 4]], INK).poly([[bx - 12, by - 4], [bx + 12, by - 4], [bx + 8, by + 2], [bx - 8, by + 2]], '#c98f5c'); who(P, S, me(), bx, by - 2, { air: true, still: true }); P.r(bx - 12, by - 4, 25, 2, '#e2b27c'); }
        bits(P, S, S.dt || 0); T(52, 150, 'x² + y² = 25', 'gold');
      },
      read(S) { const d = Math.abs(S.c) / 5; return list(row('등대에서 뱃길까지 d', `|${neg(S.c)}| ÷ √(3² + 4²) = ${num(d)}`), row('불빛 반지름', '5'), row('만나는 점', d < 5 ? '2개 (d < 5)' : d === 5 ? '1개 (d = 5)' : '없음 (d > 5)'), row('불빛 안을 지나는 길이', d < 5 ? '2√(5² − ' + num(d) + '²) = ' + num(2 * Math.sqrt(25 - d * d)) : '0', 'dim')); },
      end: () => ({ ok: 1, fact: 'd = 3 이면 불빛 안을 지나는 길이는 8', why: '등대에서 뱃길에 수선을 내리면 직각삼각형이 생겨요. 빗변은 반지름 5, 한 변은 거리 3 이니 나머지 한 변은 √(5² − 3²) = 4. 양쪽으로 두 번이라 8 이에요. d 가 반지름과 같으면 딱 한 점에서 스치고, 더 크면 만나지 않아요.', key: '원의 중심과 직선 사이의 거리 d 와 반지름 r — d < r 두 점, d = r 접한다, d > r 만나지 않는다' })
    });
  }

  /* ═══ 명제 탐정 사무소: 명제와 대우 [10공수2-02-05] [10공수2-02-06] ═══ */
  {
    const CX4 = [42, 110, 178, 246], CY = 62, FR = ['모자 썼다', '모자 없다', '도토리 있다', '도토리 없다'];
    const face = (P, x, y, hat) => { for (const s of [-1, 1]) P.ell(x + s * 9, y - 8, 4, 4, INK).ell(x + s * 9, y - 8, 3, 3, '#c98f5c'); P.ell(x, y, 13, 11, INK).ell(x, y, 12, 10, '#e2b27c').ell(x, y + 4, 6, 4, '#fbe6c4').r(x - 6, y - 1, 2, 3, INK).r(x + 5, y - 1, 2, 3, INK).r(x - 1, y + 2, 3, 2, INK).r(x - 10, y + 3, 3, 2, '#f0a08c').r(x + 8, y + 3, 3, 2, '#f0a08c'); if (hat) P.r(x - 14, y - 9, 29, 4, INK).r(x - 13, y - 8, 27, 2, BLUE).r(x - 8, y - 20, 17, 12, INK).r(x - 7, y - 19, 15, 10, BLUE).r(x - 7, y - 12, 15, 2, GOLD).r(x - 6, y - 18, 3, 5, '#a4d6f2'); };
    const bag = (P, x, y, has) => { P.ell(x, y + 10, 15, 3, 'rgba(58,44,42,.2)'); if (has) { acorn(P, x, y + 1, 2.3); } else { for (let a = 0; a < 20; a++) if (a % 2) P.r(x + Math.cos(a / 20 * TAU) * 9, y + Math.sin(a / 20 * TAU) * 11, 2, 2, '#b7a78c'); P.line(x - 5, y - 5, x + 5, y + 5, RED, 2).line(x + 5, y - 5, x - 5, y + 5, RED, 2); } };
    const deal = S => { const hat = Math.random() < .5; S.back = [Math.random() < .62, Math.random() < .5, Math.random() < .5, Math.random() < .38]; S.f = [0, 0, 0, 0]; S.on = [false, false, false, false]; S.msg = null; void hat; };
    LAB.def('cards', {
      btn: '사건 맡기', host: 'duck', ground: { none: true },
      ask: { q: '카드 한 면에는 모자가 있는지, 다른 면에는 도토리가 있는지 그려져 있어요. 「모자를 썼으면 도토리가 있다」가 참인지 확인하려면 꼭 뒤집어 보아야 할 카드는?', c: ['「모자 썼다」 카드만', '「모자 썼다」와 「도토리 있다」 카드', '「모자 썼다」와 「도토리 없다」 카드'] },
      todo: '카드를 눌러 뒤집은 다음 「판정하기」를 누르세요. 꼭 필요한 카드만 뒤집어야 명탐정이에요.',
      init(S) { S.ok = 0; S.no = 0; S.flip = i => { if (S.msg || S.on[i]) return; S.on[i] = true; SFX.play('jump'); }; deal(S); },
      goals: S => [['필요한 카드만 뒤집어 판정하기', S.ok, 3]],
      ctl: S => [...FR.map((t, i) => ({ btn: t, run: () => S.flip(i), off: () => S.on[i] || !!S.msg })), { btn: '판정하기', main: true, run: () => {
        const bad = (S.on[0] && !S.back[0]) || (S.on[3] && S.back[3]), extra = S.on[1] || S.on[2], full = S.on[0] && S.on[3];
        if (!bad && !full) { S.msg = [S.on[0] ? '「도토리 없다」 뒤에 모자가 있으면 거짓이에요. 확인해야 해요!' : '「모자 썼다」 뒤에 도토리가 없으면 거짓이에요. 확인해야 해요!', 'red', false]; }
        else if (extra) S.msg = [(S.on[1] ? '「모자 없다」' : '「도토리 있다」') + ' 카드는 뒤가 무엇이든 규칙과 상관없어요', 'red', false];
        else S.msg = [bad ? '반례를 찾았다 — 거짓인 명제!' : '반례가 없다 — 참인 명제!', 'gold', true];
        if (S.msg[2]) { S.ok++; SFX.play('right'); burst(S, 144, 60, 24, PARTY); } else { S.no++; SFX.play('wrong'); }
      }, off: () => !!S.msg || !S.on.some(Boolean) }, { btn: '새 사건', run: () => { deal(S); SFX.play('open'); }, off: () => !S.msg }],
      hot: (S, x, y) => !S.msg && CX4.some((c, i) => !S.on[i] && Math.abs(x - c) < 26 && Math.abs(y - CY) < 34), drag(S, x, y, first) { if (first) CX4.forEach((c, i) => { if (Math.abs(x - c) < 27 && Math.abs(y - CY) < 35) S.flip(i); }); return false; },
      tick(S, dt) { S.dt = dt; for (let i = 0; i < 4; i++) S.f[i] = Math.min(1, Math.max(0, S.f[i] + (S.on[i] ? dt * 3.4 : -1))); },
      back(P) {
        for (let y = 0; y < 116; y++) for (let x = 0; x < W; x += 2) P.r(x, y, 2, 1, x % 26 < 2 ? '#8b6a55' : (x / 26 | 0) % 2 ? '#b08a6c' : '#a98264'); P.r(0, 104, W, 12, '#7a5a48').r(0, 104, W, 2, '#c9a27f'); for (let y = 116; y < H; y++) for (let x = 0; x < W; x++) P.p(x, y, (x + y * 2) % 40 < 1 || y % 12 === 8 ? '#6b4a3a' : noise(x / 20, y / 3, 5) > .6 ? '#96694c' : '#8a5f45');
        box(P, 6, 126, 276, 34, '#a8744c', { t: 3 }); P.r(16, 118, 34, 9, INK).r(17, 119, 32, 7, CR).r(20, 121, 22, 1, '#8a7a70').r(20, 123, 16, 1, '#8a7a70'); P.r(246, 100, 3, 24, INK).r(236, 122, 24, 5, INK).r(237, 123, 22, 3, GOLD).poly([[232, 100], [262, 100], [254, 86], [240, 86]], INK).poly([[235, 98], [259, 98], [252, 88], [242, 88]], '#7fb89c');
      },
      draw(P, S, T) {
        P.poly([[230, 102], [264, 102], [288, 126], [206, 126]], 'rgba(255,240,170,.16)');
        CX4.forEach((x, i) => {
          const f = S.f[i], back = f > .5, w = Math.max(2, Math.abs(Math.cos(f * Math.PI)) * 25), y = CY + (S.on[i] ? 0 : Math.sin(S.t * 2 + i) * 1.5), key = (i === 0 && back && !S.back[0]) || (i === 3 && back && S.back[3]);
          P.r(x - w - 1 + 3, y - 31, w * 2 + 3, 66, 'rgba(40,24,20,.3)').r(x - w - 1, y - 34, w * 2 + 3, 68, INK).r(x - w, y - 33, w * 2 + 1, 66, back ? '#fff3cf' : '#fbf3df').r(x - w, y - 33, w * 2 + 1, 4, back ? ORG : BLUE).r(x - w, y + 29, w * 2 + 1, 4, back ? ORG : BLUE); if (key) P.ring(x, y - 7, 21, 20, RED);
          if (w > 15) { const hatSide = back ? i > 1 : i < 2, yes = back ? S.back[i] : i % 2 === 0; if (hatSide) face(P, x, y - 2, yes); else bag(P, x, y - 4, yes); T(x, y + 22, hatSide ? (yes ? '모자 썼다' : '모자 없다') : yes ? '도토리 있다' : '도토리 없다', ''); }
        });
        T(144, 13, '모자를 썼으면 → 도토리가 있다', 'tag'); if (S.msg) T(144, 112, S.msg[0], S.msg[1]);
        who(P, S, me(), 82, 158, { joy: S.step === 2 || (S.msg && S.msg[2]), air: true }); P.ring(108, 138, 7, 7, INK).ring(108, 138, 6, 6, GOLD).ell(108, 138, 5, 5, 'rgba(200,235,245,.6)').line(112, 143, 118, 150, INK, 3); who(P, S, 'duck', 200, 158, { flip: true, joy: S.msg && S.msg[2], air: true }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('명제', '모자 → 도토리'), row('역', '도토리 → 모자', 'dim'), row('대우', '도토리 없음 → 모자 없음'), row('명탐정 판정', S.ok + '번' + (S.no ? ' (다시 생각 ' + S.no + '번)' : ''))),
      end: () => ({ ok: 2, fact: '「모자 썼다」와 「도토리 없다」 두 장이면 충분해요', why: '규칙이 거짓이 되는 때는 「모자는 썼는데 도토리가 없는」 친구가 있을 때뿐이에요. 그런 친구는 「모자 썼다」 뒤나 「도토리 없다」 뒤에만 숨을 수 있지요. 도토리가 있는 친구가 모자를 썼는지는 규칙(역이 아니에요)과 상관없어요.', key: '명제 p → q 와 대우 ~q → ~p 는 참·거짓이 늘 같다. 역 q → p 는 다를 수 있다' })
    });
  }

  /* ═══ 강가의 지름길: 대칭이동 [10공수2-01-07] ═══ */
  {
    const U = 12, OX = 74, OY = 84, X = x => OX + x * U, Y = y => OY - y * U, F = [[3, 12, 6, 4, 15], [3, 12, 2, 7.2, 13]], len = (f, x) => Math.hypot(x, f[0]) + Math.hypot(f[1] - x, f[2]);
    LAB.def('mirror', {
      btn: '물 길러 가기', host: 'duck', ground: { none: true },
      ask: { q: '집에서 나와 강가에 들러 물을 긷고 꽃밭으로 가요. 강가의 어디에 들러야 걷는 길이 가장 짧을까요?', c: ['집에서 가장 가까운 강가', '집과 꽃밭의 한가운데 앞 강가', '강물에 비친 꽃밭을 향해 곧장 걸어가 닿는 강가'] },
      todo: '들를 자리를 옮기고 걸어 보세요. 세 번 걸은 뒤에는 꽃밭을 강물에 비춰 볼 수 있어요.',
      init(S) { S.f = 0; S.x = 0; S.k = -1; S.log = [{}, {}]; S.mir = 0; S.show = false; S.g = {}; S.put = v => { v = clamp(R(v * 5) / 5, 0, 12); if (v !== S.x) { S.x = v; S.k = -1; } }; },
      goals: S => [['들를 자리를 바꿔 걸어 보기', Object.keys(S.log[0]).length + Object.keys(S.log[1]).length, 4], ['첫째 꽃밭까지 가장 짧은 길', S.g[0] || 0, 1], ['둘째 꽃밭까지 가장 짧은 길', S.g[1] || 0, 1]],
      ctl: S => [{ range: '강가에 들를 자리 x', min: 0, max: 12, step: .2, get: () => S.x, set: S.put, fmt: v => num(R(v * 10) / 10), off: () => S.k >= 0 }, { btn: '걸어 보기', main: true, run: () => { S.k = 0; SFX.play('step'); }, off: () => S.k >= 0 }, { btn: () => S.show ? '비친 꽃밭 지우기' : '꽃밭을 강물에 비추기', run: () => { S.show = !S.show; SFX.play('open'); }, off: () => Object.keys(S.log[S.f]).length < 3 && !S.show }, { btn: () => S.f ? '첫째 꽃밭으로' : '둘째 꽃밭으로', run: () => { S.f = 1 - S.f; S.k = -1; SFX.play('click'); }, off: () => S.k >= 0 || !S.g[0] }],
      hot: (S, x, y) => near(x, y, X(S.x), OY, 13), drag(S, x, y, first) { if (S.k >= 0 || (first && Math.abs(y - OY) > 22)) return false; S.put((x - OX) / U); },
      tick(S, dt) { S.dt = dt; if (S.k < 0) return; const f = F[S.f], L = len(f, S.x), o = Math.floor(S.k); S.k += dt * 6; if (Math.floor(S.k) !== o && S.k < L) SFX.play('step'); if (S.k >= L) { S.k = -1; S.log[S.f][S.x] = L; if (Math.abs(S.x - f[3]) < .05) { S.g[S.f] = 1; SFX.play('right'); burst(S, X(f[1]), Y(f[2]), 24, PARTY); } else SFX.play('land'); } },
      back(P) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) { const n = noise(x / 14, y / 9, 3), e = OY + noise(x / 9, 1, 4) * 3 - 1; P.r(x, y, 2, 1, y < e ? (n > .58 ? '#b7dc85' : n < .3 ? '#95c867' : '#a5d176') : y < e + 3 ? '#e6cf92' : n > .62 ? '#7cc7da' : n < .32 ? '#57a6c4' : '#67b6cf'); }
        for (const [x, y] of [[20, 40], [262, 60], [44, 22], [270, 26]]) tree(P, x, y, LAB.leaf, 8); for (let i = 0; i < 16; i++) flower(P, 90 + hash(i, 1, 5) * 190, 10 + hash(i, 2, 5) * 60, PARTY[i % 4]); for (let i = 0; i < 24; i++) P.r(hash(i, 3, 5) * W, 94 + hash(i, 4, 5) * 64, 8, 1, '#a9e0ec'); for (let i = 0; i <= 12; i += 4) P.r(X(i), OY - 2, 1, 4, INK);
      },
      draw(P, S, T) {
        const f = F[S.f], hx = X(0), hy = Y(f[0]), gx = X(f[1]), gy = Y(f[2]), px = X(S.x); P.r(hx - 13, hy - 13, 27, 17, INK).r(hx - 12, hy - 12, 25, 15, '#fff3d8').poly([[hx - 17, hy - 12], [hx + 17, hy - 12], [hx, hy - 27]], INK).poly([[hx - 14, hy - 13], [hx + 14, hy - 13], [hx, hy - 25]], RED).r(hx - 3, hy - 6, 7, 10, INK).r(hx - 2, hy - 5, 5, 9, '#a8693c');
        const bed = (y, m) => { P.ell(gx, y, 15, 8, m ? 'rgba(40,70,100,.45)' : INK).ell(gx, y - (m ? 0 : 1), 13, 6, m ? 'rgba(170,120,90,.7)' : '#a87850'); for (let i = 0; i < 6; i++) { const u = gx - 10 + (i % 3) * 10, v = y - 3 + (i > 2 ? 5 : 0); if (m) P.r(u, v - 2, 1, 3, '#5f8a6a').r(u - 1, v + 1, 3, 3, mix(PARTY[i % 4], '#67b6cf', .35)); else flower(P, u, v, PARTY[i % 4]); } }; bed(gy, false);
        P.line(hx, hy + 2, px, OY, '#fff3c4', 2).line(px, OY, gx, gy + 4, '#fff3c4', 2); if (S.show) { bed(2 * OY - gy, true); dash(P, gx, gy + 8, gx, 2 * OY - gy - 6, '#ffffff', 1, 2, 3); dash(P, px, OY, gx, 2 * OY - gy, '#ffe27a', 2, 4, 3, S.t * 12); T(gx + 26, 2 * OY - gy, '비친 꽃밭', 'blue'); }
        P.poly([[px - 6, OY - 12], [px + 6, OY - 12], [px, OY - 3]], INK).poly([[px - 4, OY - 11], [px + 4, OY - 11], [px, OY - 5]], RED); const a = Math.hypot(S.x, f[0]), b = Math.hypot(f[1] - S.x, f[2]); T((hx + px) / 2 - 14, (hy + OY) / 2 + 6, fx(a, 1), 'lab'); T((px + gx) / 2 + 14, (gy + OY) / 2 + 8, fx(b, 1), 'lab');
        let x = hx + 22, y = hy + 5; if (S.k >= 0) { const t = S.k; if (t < a) { x = lerp(hx, px, t / a); y = lerp(hy, OY, t / a); } else { x = lerp(px, gx, Math.min(1, (t - a) / b)); y = lerp(OY, gy, Math.min(1, (t - a) / b)); } if (t > a) P.r(x + 9, y - 14, 8, 9, INK).r(x + 10, y - 12, 6, 6, '#8fd3e2'); } who(P, S, me(), x, y, { joy: S.step === 2 || (S.g[S.f] && S.k < 0), still: S.k >= 0 && Math.floor(S.t * 8) % 2 === 0 }); who(P, S, 'duck', 26, 112, { air: true }); P.ell(26, 112, 13, 3, '#c9eef4');
        const L = S.log[S.f][S.x]; T(72, 147, L ? `모두 ${fx(L, 2)}` : '걸어 보면 길이를 알 수 있어요', L && Math.abs(S.x - f[3]) < .05 ? 'gold' : 'tag'); const v = Object.values(S.log[S.f]); if (v.length) T(72, 132, `가장 짧았던 길 ${fx(Math.min(...v), 2)}`, 'lab'); bits(P, S, S.dt || 0);
      },
      read: S => { const f = F[S.f]; return list(row('집', `(0, ${f[0]})`), row('꽃밭', `(${f[1]}, ${f[2]})`), row('강(x축)에 대칭이동하면', S.show ? `(${f[1]}, −${f[2]})` : '?'), row('곧은 길의 길이', S.show ? `√(${f[1]}² + ${f[0] + f[2]}²) = ${f[4]}` : '–', 'dim')); },
      end: () => ({ ok: 2, fact: '강물에 비친 꽃밭으로 곧게 간 길 — x = 4 에 들르면 15', why: '강가에서 꽃밭까지의 거리는, 꽃밭을 강(x축)에 대칭이동한 자리까지의 거리와 똑같아요. 그러니 「집 → 강가 → 꽃밭」은 「집 → 강가 → 비친 꽃밭」과 길이가 같지요. 두 점을 잇는 가장 짧은 길은 곧은 선이라, 그 선이 강과 만나는 곳에 들르면 돼요. 빛이 거울에서 튕기는 길도 이와 같아요.', key: '점 (x, y) 를 x축에 대칭이동하면 (x, −y) · y축이면 (−x, y) · 원점이면 (−x, −y) · 직선 y = x 이면 (y, x)' })
    });
  }

  /* ═══ 언덕 너머 불꽃: 이차부등식 [10공수1-02-11] ═══ */
  {
    const GY = 138, X0 = 34, h = (v, t) => v * t - 5 * t * t, span = (v, k) => { const d = v * v / 100 - k / 5; return d <= 0 ? null : [v / 10 - Math.sqrt(d), v / 10 + Math.sqrt(d)]; }, PX0 = 178, PY = 122, tx = t => PX0 + t * 11.6, ty = m => PY - m * 1.1;
    LAB.def('firework', {
      btn: '불꽃 쏘아 올리기', host: 'lamb', ground: { none: true },
      ask: { q: '불꽃이 쏘아 올린 지 t초 뒤에 높이 30t − 5t² (m) 에 있어요. 높이 25m 인 언덕 너머에 사는 친구에게는 불꽃이 몇 초 동안 보일까요?', c: ['2초', '4초', '6초'] },
      todo: '쏘는 빠르기와 언덕의 높이를 바꾸며 쏘아 보세요. 불꽃이 언덕보다 높이 있는 동안만 친구에게 보여요.',
      init(S) { S.v = 30; S.k = 25; S.t0 = -1; S.shot = new Set(); S.four = new Set(); S.no = 0; S.sp = []; },
      goals: S => [['불꽃 쏘아 올리기', S.shot.size, 3], ['꼭 4초 동안 보이게 쏘기 (서로 다른 언덕)', S.four.size, 2], ['한순간도 보이지 않게 쏘기', S.no, 1]],
      ctl: S => [{ range: '쏘는 빠르기 v', min: 10, max: 40, step: 5, get: () => S.v, set: v => { S.v = v; S.res = null; }, fmt: v => v + 'm/s', off: () => S.t0 >= 0 }, { range: '언덕의 높이 k', min: 0, max: 60, step: 5, get: () => S.k, set: v => { S.k = v; S.res = null; }, fmt: v => v + 'm', off: () => S.t0 >= 0 }, { btn: '쏘아 올리기', main: true, run: () => { S.t0 = 0; S.see = 0; S.res = null;  SFX.play('open'); }, off: () => S.t0 >= 0 }],
      tick(S, dt) {
        S.dt = dt; for (const p of S.sp) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 26 * dt; } S.sp = S.sp.filter(p => p.t < p.l); if (S.t0 < 0) return; const T = S.v / 5, a = S.t0; S.t0 += dt * 1.25; const y = GY - h(S.v, Math.min(T, S.t0));
        if (Math.random() < dt * 40) S.sp.push({ x: X0 + (Math.random() - .5) * 3, y, vx: (Math.random() - .5) * 12, vy: 6, t: 0, l: .7, c: PARTY[Math.floor(Math.random() * 4)] }); if (a < T / 2 && S.t0 >= T / 2) { SFX.play('acorn'); for (let i = 0; i < 46; i++) { const q = i / 46 * TAU, r = 18 + (i % 3) * 9; S.sp.push({ x: X0, y, vx: Math.cos(q) * r, vy: Math.sin(q) * r - 4, t: 0, l: 1.3, c: PARTY[i % 4] }); } }
        if (S.t0 >= T) { S.t0 = -1; const s = span(S.v, S.k), key = S.v + ',' + S.k; S.shot.add(key); S.res = s ? s[1] - s[0] : 0; if (!s) { if (!S.no) SFX.play('right'); S.no = 1; } else if (Math.abs(S.res - 4) < .01) { if (!S.four.has(key)) SFX.play('right'); S.four.add(key); } else SFX.play('land'); }
      },
      back(P) { for (let y = 0; y < H; y++) P.r(0, y, W, 1, mix('#232a52', '#6b6fa8', Math.floor(y / 162 * 9) / 9)); for (let i = 0; i < 80; i++) P.p(hash(i, 1, 4) * W, hash(i, 2, 4) * 90, i % 5 ? '#aab2e0' : '#ffffff'); for (let x = 0; x < W; x++) { const g = GY + noise(x / 9, 1, 4) * 2; P.r(x, g, 1, H - g, '#4f7a58').r(x, g, 1, 2, '#6f9d6a'); } panel(P, 168, 14, 110, 116, '#2f3f38'); axes(P, PX0, PY, 96, 96); for (let t = 2; t <= 8; t += 2) P.r(tx(t), PY - 1, 1, 3, '#dfe8d8'); },
      draw(P, S, T) {
        const k = S.k, ht = GY - k, hx = 92; for (let x = -34; x <= 34; x++) { const y = ht + (1 - Math.cos(x / 34 * Math.PI)) / 2 * k; P.r(hx + x, y, 1, GY + 2 - y, x > 8 ? '#3d6248' : '#4f7a58').r(hx + x, y, 1, 2, '#83b07a'); } if (k) { dash(P, X0, ht, 160, ht, '#ffe27a', 1, 3, 3); T(hx, ht + 10, `${k}m`, 'lite'); }
        const t = S.t0, on = t >= 0, y = on ? h(S.v, Math.min(S.v / 5, t)) : 0, see = on && y > k; who(P, S, 'bear', 142, 157, { joy: see || (S.res > 0 && !on) }); if (see) { dash(P, 138, 116, X0 + 3, GY - y, '#fff0a0', 1, 2, 3); T(140, 98, '보인다!', 'gold'); } P.r(X0 - 6, GY - 4, 13, 7, INK).r(X0 - 5, GY - 3, 11, 5, RED).r(X0 - 3, GY - 9, 7, 6, INK).r(X0 - 2, GY - 9, 5, 5, '#8d95a5');
        for (const p of S.sp) P.r(p.x, p.y, 2, 2, p.t > p.l * .6 ? dk(p.c, .3) : p.c); if (on) { P.ell(X0, GY - y, 5, 5, 'rgba(255,240,170,.35)'); ballAt(P, X0, GY - y, 3, '#ffd24a'); }
        const s = span(S.v, k); if (s) for (let x = tx(s[0]); x < tx(s[1]); x += 2) P.r(x, ty(h(S.v, (x - PX0) / 11.6)), 1, Math.max(0, ty(k) - ty(h(S.v, (x - PX0) / 11.6))), 'rgba(255,226,122,.35)'); curve(P, tx(0), Math.min(tx(S.v / 5), 274), x => ty(h(S.v, (x - PX0) / 11.6)), '#8fc4ea', 2); dash(P, PX0, ty(k), 274, ty(k), '#ffe27a', 1, 4, 3); if (on) ballAt(P, tx(Math.min(S.v / 5, t)), ty(y), 3, RED); if (s && S.res != null) { P.r(tx(s[0]), PY - 1, tx(s[1]) - tx(s[0]), 3, GOLD); T((tx(s[0]) + tx(s[1])) / 2, PY - 9, `${fx(s[1] - s[0], 1)}초`, 'gold'); } for (let q = 2; q <= 8; q += 2) T(tx(q), PY + 6, q, 'lite'); T(PX0 + 16, 21, '높이', 'lite');
        T(84, 12, S.res == null ? (on ? `${fx(Math.max(0, t), 1)}초 · 높이 ${fx(y, 0)}m` : '준비됐어요') : S.res ? `친구에게 ${fx(S.res, 1)}초 동안 보였어요` : '언덕에 가려 보이지 않았어요', S.res ? 'gold' : 'tag'); who(P, S, me(), 14, 161, { joy: S.step === 2 }); who(P, S, 'lamb', 272, 161, { flip: true, joy: S.res > 0 }); bits(P, S, S.dt || 0);
      },
      read: S => { const s = span(S.v, S.k), v = S.v / 5, k = S.k / 5; return list(row('부등식', `${S.v}t − 5t² > ${S.k}`), row('양변을 −5 로 나누면', `t² − ${v}t ${k ? '+ ' + k + ' ' : ''}< 0`), row('해', S.res == null ? '쏘아 보면 알 수 있어요' : s ? `${num(R(s[0] * 100) / 100)} < t < ${num(R(s[1] * 100) / 100)}` : '없다')); },
      end: () => ({ ok: 1, fact: '30t − 5t² > 25 → t² − 6t + 5 < 0 → 1 < t < 5, 꼭 4초', why: '불꽃이 언덕보다 높이 있다는 말은 포물선이 직선 h = 25 보다 위에 있다는 뜻이에요. (t − 1)(t − 5) < 0 이니 1초와 5초 사이지요. 이차부등식은 식만 보지 말고, 이차함수의 그래프가 어디에서 위에 있는지 그려 보면 금방 보여요. 그래프가 직선에 닿지 못하면 해가 없어요.', key: 'α < β 일 때 (x − α)(x − β) < 0 ⇔ α < x < β' })
    });
  }

  /* ═══ 훌라후프 집합: 집합의 연산 [10공수2-02-03] ═══ */
  {
    const AX = 104, BX = 168, CY = 76, RX = 54, RY = 42, inA = (x, y) => ((x - AX) / RX) ** 2 + ((y - CY) / RY) ** 2 < 1, inB = (x, y) => ((x - BX) / RX) ** 2 + ((y - CY) / RY) ** 2 < 1, reg = (x, y) => (inA(x, y) ? 1 : 0) + (inB(x, y) ? 2 : 0);
    const SLOT = { 1: [[70, 62], [82, 80], [66, 92], [90, 100], [88, 52]], 3: [[136, 64], [136, 88], [126, 76]], 2: [[205, 66], [180, 74], [196, 99], [184, 54]], 0: [[26, 44], [250, 44], [250, 104]] }, COL = ['#f1c9a0', '#cfd6e2', '#f6d77a', '#e9a88f', '#b9d49a', '#d9b8e4', '#f3efe6', '#a9cfe6', '#c99a73', '#f4b8c8'], KIND = [1, 3, 2, 1, 0, 2, 1, 3, 2, 1];
    const EX = [['A ∩ B', [3]], ['A − B', [1]], ['A ∪ B', [1, 2, 3]], ['(A ∪ B)ᶜ', [0]], ['Aᶜ ∩ B', [2]], ['Aᶜ ∪ Bᶜ', [0, 1, 2]]];
    const kid = (P, x, y, i, k, t) => { const b = Math.abs(Math.sin(t * 3 + i)) * 1.5; y -= b; if (k & 2) { P.line(x + 7, y, x + 9, y - 13, INK).ell(x + 9, y - 18, 5, 6, INK).ell(x + 9, y - 18, 4, 5, '#6fb6e0').p(x + 7, y - 20, '#ffffff'); } P.ell(x, y + 8 + b, 6, 2, 'rgba(60,70,40,.3)').ell(x, y + 4, 5, 4, INK).ell(x, y + 4, 4, 3, lt(COL[i], .3)).r(x - 6, y - 9, 4, 5, INK).r(x + 3, y - 9, 4, 5, INK).r(x - 5, y - 8, 2, 4, COL[i]).r(x + 4, y - 8, 2, 4, COL[i]).ell(x, y - 2, 7, 6, INK).ell(x, y - 2, 6, 5, COL[i]).r(x - 3, y - 2, 2, 2, INK).r(x + 2, y - 2, 2, 2, INK).r(x - 4, y + 1, 2, 1, '#ef8f9f').r(x + 4, y + 1, 2, 1, '#ef8f9f'); if (k & 1) P.r(x - 7, y - 8, 15, 2, INK).r(x - 4, y - 14, 9, 7, INK).r(x - 3, y - 13, 7, 5, RED).r(x - 3, y - 10, 7, 1, '#fff'); };
    LAB.def('hoops', {
      btn: '친구들 자리 찾아 주기', host: 'duck', ground: { none: true },
      ask: { q: '모자를 쓴 친구는 6마리, 풍선을 든 친구는 5마리예요. 둘 다 가진 친구는 2마리랍니다. 모자나 풍선을 가진 친구는 모두 몇 마리일까요?', c: ['11마리', '9마리', '13마리'] },
      todo: '빨간 후프에는 모자를 쓴 친구(A), 파란 후프에는 풍선을 든 친구(B)가 들어가요. 알맞은 자리를 눌러 주세요.',
      init(S) { S.i = 0; S.fly = null; S.cnt = [0, 0, 0, 0]; S.pos = []; S.e = 0; S.sel = new Set(); S.put = r => { if (S.fly || S.i >= 10) return; if (r !== KIND[S.i]) { SFX.play('wrong'); S.bad = { r, t: 0 }; return; } const p = SLOT[r][S.cnt[r]++]; S.fly = { p, t: 0 }; SFX.play('land'); }; S.tog = r => { S.sel.has(r) ? S.sel.delete(r) : S.sel.add(r); SFX.play('click'); }; S.on = () => S.step === 2 ? [] : S.i < 10 ? [] : [...S.sel]; },
      goals: S => [['친구들 자리 찾아 주기', S.i, 10], ['집합을 나타내는 곳 색칠하기', S.e, 6]],
      ctl: S => S.i < 10 ? [{ btn: 'A 에만', run: () => S.put(1) }, { btn: 'A ∩ B', run: () => S.put(3) }, { btn: 'B 에만', run: () => S.put(2) }, { btn: '후프 밖', run: () => S.put(0) }] : [{ btn: '이 자리예요!', main: true, run: () => { const [, a] = EX[S.e]; if (a.length === S.sel.size && a.every(r => S.sel.has(r))) { S.e++; S.sel.clear(); SFX.play(S.e === 6 ? 'right' : 'acorn'); burst(S, 136, 60, 18, PARTY); } else { SFX.play('wrong'); S.no = 1.2; } }, off: () => S.e > 5 || !S.sel.size }, ...[['A 에만', 1], ['A ∩ B', 3], ['B 에만', 2], ['후프 밖', 0]].map(([t, r]) => ({ btn: t, on: () => S.sel.has(r), run: () => S.tog(r), off: () => S.e > 5 }))],
      hot: (S, x, y) => y < 122 && S.e < 6, drag(S, x, y, first) { if (first && y < 122 && S.e < 6) S.i < 10 ? S.put(reg(x, y)) : S.tog(reg(x, y)); return false; },
      tick(S, dt) { S.dt = dt; if (S.no) S.no = Math.max(0, S.no - dt); if (S.bad && (S.bad.t += dt) > .7) S.bad = null; if (S.fly) { S.fly.t += dt * 2.4; if (S.fly.t >= 1) { S.pos.push(S.fly.p); S.fly = null; S.i++; if (S.i === 10) { SFX.play('right'); S.flash = 1; } } } },
      back(P) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) { const n = noise(x / 14, y / 9, 3); P.r(x, y, 2, 1, y > 124 ? (y < 127 ? '#7a9a50' : n > .5 ? '#e4cf9c' : '#dcc58e') : n > .58 ? '#b7dc85' : n < .3 ? '#95c867' : '#a5d176'); } for (let i = 0; i < 26; i++) flower(P, hash(i, 1, 9) * W, 14 + hash(i, 2, 9) * 106, PARTY[i % 4]); },
      draw(P, S, T) {
        const on = new Set(S.i < 10 ? (S.bad ? [S.bad.r] : []) : S.sel), c = S.bad ? 'rgba(217,72,56,.35)' : 'rgba(255,222,90,.55)'; if (on.size) for (let y = 14; y < 124; y += 2) for (let x = 0; x < W; x += 2) if (on.has(reg(x, y)) && (on.has(0) || true)) P.r(x, y, 2, 2, c);
        for (const [x, q] of [[AX, RED], [BX, BLUE]]) { for (const [w, c0, e] of [[5, INK, 0], [3, q, 0], [1, lt(q, .45), -1]]) for (let a = 0; a < 420; a++) P.r(x + Math.cos(a / 420 * TAU) * (RX - 1) - (w >> 1), CY + Math.sin(a / 420 * TAU) * (RY - 1) - (w >> 1) + e, w, w, c0); } T(64, 34, 'A 모자', 'red'); T(208, 34, 'B 풍선', 'blue'); S.pos.forEach((p, i) => kid(P, p[0], p[1], i, KIND[i], S.t));
        if (S.i < 10) { const q = S.fly ? [lerp(144, S.fly.p[0], S.fly.t), lerp(142, S.fly.p[1], S.fly.t) - Math.sin(S.fly.t * Math.PI) * 18] : [144, 142]; for (let i = Math.min(9, S.i + 4); i > S.i; i--) kid(P, 144 + (i - S.i) * 21, 144, i, KIND[i], S.t); kid(P, q[0], q[1], S.i, KIND[S.i], S.t); if (!S.fly) P.poly([[139, 116], [149, 116], [144, 121]], INK); T(136, 12, S.bad ? '다시 살펴보세요' : '이 친구는 어디로 갈까요?', S.bad ? 'red' : 'tag'); }
        else T(136, 12, S.e > 5 ? '여섯 가지를 모두 찾았어요!' : S.no ? '그 자리가 아니에요' : `${EX[S.e][0]} 를 색칠하세요`, S.no ? 'red' : S.e > 5 ? 'gold' : 'tag'); if (S.i >= 10) { T(94, 144, 'n(A ∪ B) = 6 + 5 − 2 = 9', 'lab'); } who(P, S, me(), 26, 160, { joy: S.step === 2 || S.i > 9 }); who(P, S, 'duck', 266, 160, { flip: true, joy: S.e > 5 }); bits(P, S, S.dt || 0);
      },
      read: S => { const c = [0, 0, 0, 0]; for (let i = 0; i < S.i; i++) c[KIND[i]]++; return list(row('n(A) 모자를 쓴 친구', c[1] + c[3]), row('n(B) 풍선을 든 친구', c[2] + c[3]), row('n(A ∩ B) 둘 다', c[3]), row('n(A ∪ B) 하나라도', c[1] + c[2] + c[3]), row('(A ∪ B)ᶜ 둘 다 없음', c[0], 'dim')); },
      end: () => ({ ok: 1, fact: '6 + 5 − 2 = 9마리', why: '모자를 쓴 친구와 풍선을 든 친구를 그냥 더하면, 둘 다 가진 2마리를 두 번 세게 돼요. 그래서 한 번 빼 주어야 하지요. 또 「모자도 풍선도 없는 친구」는 「모자나 풍선을 가진 친구」의 밖이고, (A ∩ B)ᶜ 는 Aᶜ ∪ Bᶜ 와 같은 자리예요. 이것을 드모르간의 법칙이라고 해요.', key: 'n(A ∪ B) = n(A) + n(B) − n(A ∩ B) · (A ∪ B)ᶜ = Aᶜ ∩ Bᶜ · (A ∩ B)ᶜ = Aᶜ ∪ Bᶜ' })
    });
  }
})();
