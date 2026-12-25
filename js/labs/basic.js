/* 대수 · 미적분Ⅰ · 확률과 통계 섬의 체험 (2022 개정 교육과정). 쓰는 법은 js/labs.js 맨 위 */
(() => {
  const LAB = window.LAB, SFX = window.SFX, K = LAB.kit, { hash, noise, mix, dk, lt, W, H, R, TAU, INK, CR, WOOD, WD, RED, GOLD, BLUE, ORG, LEAF, G, clamp, lerp, fx, num, row, list, box, wood, ballAt, cloud, flower, tree, flag, who, me, burst, bits, PARTY, panel, paper, dash, curve, axes, acorn, star, arrow, land, neg, sg, rnd, near, inBox } = K;
  const comma = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

  /* ═══ 펭귄 합창 무대: 상용로그 [12대수01-04] [12대수01-05] ═══ */
  {
    const PX0 = 196, PY0 = 104, SW = 20, dB = n => 40 + 10 * Math.log10(n), X = n => PX0 + Math.log10(n) * SW, Y = d => PY0 - (d - 30) * 1.55;
    const pen = (P, x, y, s, up) => { if (s > 2) { P.r(x - 4, y - 11, 9, 12, INK).r(x - 3, y - 10, 7, 10, '#3b4a68').r(x - 2, y - 7, 5, 7, '#ffffff').r(x - 2, y - 9, 1, 1, '#ffffff').r(x + 2, y - 9, 1, 1, '#ffffff').r(x - 1, y - (up ? 8 : 7), 3, up ? 3 : 1, ORG).r(x - 3, y, 3, 1, ORG).r(x + 1, y, 3, 1, ORG); } else if (s > 1) P.r(x - 2, y - 6, 5, 7, INK).r(x - 1, y - 4, 3, 5, '#ffffff').p(x, y - (up ? 5 : 4), ORG); else P.r(x - 1, y - 3, 3, 4, INK).p(x, y - 1, '#ffffff'); };
    const CAP = [[40, 3, 12, 14], [240, 2, 6.4, 8], [1e9, 1, 4, 5]];
    LAB.def('choir', {
      btn: '합창단 부르기', host: 'penguin', ground: { none: true },
      ask: { q: '펭귄 한 마리의 노랫소리가 40 dB(데시벨)이에요. 똑같이 부르는 펭귄이 열 마리가 되면 소리의 크기는 얼마일까요?', c: ['400 dB', '50 dB', '44 dB'] },
      todo: '펭귄을 몇 배로 늘리면 몇 dB 가 올라가는지 살펴보세요.',
      init(S) { S.n = 1; S.v = 40; S.sing = 0; S.pts = [1]; S.ten = 0; S.two = 0; S.top = 1; S.set = (n, k) => { n = clamp(R(n), 1, 10000); if (n === S.n) return; S.from = S.n; S.n = n; S.k = k; S.sing = 2.4; if (!S.pts.includes(n)) S.pts.push(n); if (k === 10) S.ten++; if (k === 2) S.two++; S.top = Math.max(S.top, n); SFX.play('open'); if (n >= 1000 && !S.hit) { S.hit = 1; burst(S, 92, 40, 24, PARTY); SFX.play('right'); } }; },
      goals: S => [['10배로 늘려 보기', S.ten, 2], ['2배로 늘려 보기', S.two, 2], ['70 dB 까지 크게 부르기', S.top >= 1000 ? 1 : 0, 1]],
      ctl: S => [{ btn: '10배로', main: true, run: () => S.set(S.n * 10, 10), off: () => S.n > 1000 }, { btn: '2배로', run: () => S.set(S.n * 2, 2), off: () => S.n > 5000 }, { btn: '1마리 더', run: () => S.set(S.n + 1, 0), off: () => S.n >= 10000 }, { btn: '한 마리부터', run: () => { S.set(1, 0); S.pts = [1]; } }],
      tick(S, dt) { S.dt = dt; S.v = lerp(S.v, dB(S.n), Math.min(1, dt * 5)); S.sing = Math.max(0, S.sing - dt); },
      back(P) {
        land(P, 'snow'); P.r(6, 26, 170, 116, INK).r(7, 27, 168, 114, '#3f4f78'); for (let i = 0; i < 50; i++) P.p(10 + hash(i, 1, 4) * 162, 30 + hash(i, 2, 4) * 50, i % 4 ? '#8fa0c8' : '#ffffff'); for (let j = 0; j < 4; j++) P.r(8, 122 - j * 14, 166, 14, INK).r(8, 123 - j * 14, 166, 13, ['#e9f3f8', '#cfe2ee', '#e9f3f8', '#cfe2ee'][j]).r(8, 123 - j * 14, 166, 2, '#ffffff');
        for (let i = 0; i < 13; i++) { const h = 14 + Math.sin(i / 12 * Math.PI) * -7; P.r(6 + i * 13, 24, 14, h + 1, INK).r(7 + i * 13, 24, 12, h, i % 2 ? '#5fa9d6' : '#8cc8e8').r(7 + i * 13, 24, 3, h, '#c8e8f8'); } P.r(4, 20, 174, 6, INK).r(5, 21, 172, 4, '#d9eaf4');
        panel(P, 190, 14, 88, 96, '#2f4358');
      },
      draw(P, S, T) {
        const [, s, dx, dy] = CAP.find(c => S.n <= c[0]), many = S.n > 1200, cnt = many ? R(S.n / 10) : S.n, per = Math.floor(160 / dx), rows = Math.ceil(cnt / per), beat = S.sing > 0;
        for (let i = cnt - 1; i >= 0; i--) { const r = Math.floor(i / per), inRow = r === rows - 1 ? cnt - r * per : per, c = i % per, x = 91 + (c - (inRow - 1) / 2) * dx, y = 138 - r * dy; pen(P, R(x), R(y) - (beat && (i * 7 + Math.floor(S.t * 7)) % 3 === 0 ? 1 : 0), s, beat && (i + Math.floor(S.t * 6)) % 2 === 0); }
        if (beat) for (let i = 0; i < Math.min(9, 2 + Math.log10(S.n) * 2); i++) { const k = (S.t * .7 + i * .17) % 1, x = 22 + (i * 53) % 138, y = 90 - k * 52, c = PARTY[i % 5]; P.r(x + 2, y - 7, 1, 7, c).r(x + 2, y - 7, 4, 2, c).ell(x, y, 2, 1.6, c); }
        axes(P, PX0, PY0, 84, 84); for (let i = 0; i <= 4; i++) { P.r(PX0 + i * SW, PY0 - 1, 1, 3, '#dfe8d8'); T(PX0 + i * SW, PY0 + 7, ['1', '10', '100', '1000', '만'][i], 'lite'); } for (const d of [40, 60, 80]) { P.r(PX0, Y(d), 84, 1, 'rgba(223,232,216,.18)'); }
        curve(P, PX0, PX0 + 82, x => Y(40 + (x - PX0) / SW * 10), 'rgba(255,226,122,.5)', 1); for (const n of S.pts) ballAt(P, X(n), Y(dB(n)), 2, n === S.n ? RED : '#ffe27a'); T(X(S.n) - (S.n > 100 ? 14 : -16), Y(dB(S.n)) - 9, fx(S.v, 0) + ' dB', 'gold'); T(226, 128, '가로 한 칸 = 10배', 'lab');
        T(91, 12, comma(S.n) + '마리' + (many ? ' (그림 하나가 10마리)' : ''), 'tag'); if (beat && S.k) T(91, 44, S.k + '배 → ' + (S.k === 10 ? '+10 dB' : '+3 dB'), 'gold'); who(P, S, me(), 274, 157, { flip: true, joy: S.step === 2 || beat }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('펭귄 수 N', comma(S.n) + '마리'), row('log N', fx(Math.log10(S.n), 2)), row('소리 크기', '40 + 10 × ' + fx(Math.log10(S.n), 2) + ' = ' + fx(dB(S.n), 1) + ' dB'), row('log 2 ≈ 0.3 이라 2배면', '약 +3 dB', 'dim')),
      end: () => ({ ok: 1, fact: '10마리 50 dB, 100마리 60 dB, 1000마리 70 dB', why: '데시벨은 소리의 세기에 상용로그를 써서 만든 눈금이에요. 그래서 세기가 10배가 될 때마다 10 dB 씩 「더해져요」. 곱하기가 더하기로 바뀌는 로그의 성질 log(ab) = log a + log b 덕분이지요. 아주 넓은 범위의 소리도 짧은 눈금 하나에 담을 수 있어요.', key: 'N 이 10배 → log N 은 +1 · 2배 → +log 2 ≈ +0.3' })
    });
  }

  /* ═══ 사인 관람차: 삼각함수의 그래프 [12대수02-02] ═══ */
  {
    const U = 13.5, CX = 60, GY = 134, GX = 122, GW = 154, Y = h => GY - 8 - h * U, TG = [[2, 2, 3], [3, 1, 4], [1, 3, 4]], f = (q, t) => q[0] * Math.sin(q[1] * t) + q[2], CC = ['#ee6f5c', '#f7c74e', '#7fce6a', '#6fb6e0', '#a98fe0', '#ef8fc0', '#f2934e', '#5fbfae'];
    LAB.def('wheel', {
      btn: '관람차 돌리기', host: 'penguin', ground: { none: true },
      ask: { q: '관람차에 탄 친구의 높이를 시간에 따라 그리면 물결 모양 그래프가 돼요. 관람차가 두 배 빨리 돌면 그래프는 어떻게 바뀔까요?', c: ['물결이 두 배 높아진다', '물결이 두 배 촘촘해진다', '모양은 그대로이고 위로 올라간다'] },
      todo: '반지름, 빠르기, 가운데 높이를 바꿔서 점선 물결과 똑같은 그래프를 만들어 보세요.',
      init(S) { S.q = [2, 1, 3]; S.v = [2, 1, 3]; S.k = 0; S.win = 0; S.set = (i, v) => { if (v === S.q[i]) return; S.q = S.q.slice(); S.q[i] = v; SFX.play('click'); if (S.k < 3 && !S.win && S.q.join() === TG[S.k].join()) { S.win = 1.6; SFX.play('right'); burst(S, 200, 60, 26, PARTY); } }; },
      goals: S => [['점선 물결과 똑같이 맞추기', Math.min(3, S.k + (S.win ? 1 : 0)), 3]],
      ctl: S => [{ range: '반지름 a', min: 1, max: 3, step: 1, get: () => S.q[0], set: v => S.set(0, v), fmt: v => 'a = ' + v }, { range: '도는 빠르기 b', min: 1, max: 3, step: 1, get: () => S.q[1], set: v => S.set(1, v), fmt: v => 'b = ' + v }, { range: '가운데 높이 d', min: 3, max: 5, step: 1, get: () => S.q[2], set: v => S.set(2, v), fmt: v => 'd = ' + v }],
      tick(S, dt) { S.dt = dt; for (let i = 0; i < 3; i++) S.v[i] = i === 1 ? S.q[1] : lerp(S.v[i], S.q[i], Math.min(1, dt * 7)); if (S.win) { S.win -= dt; if (S.win <= 0) { S.win = 0; S.k++; } } },
      back(P) { land(P, 'snow'); panel(P, GX - 4, 10, GW + 10, 122, '#2f4358'); axes(P, GX, GY - 8, GW, 114); for (let i = 1; i <= 4; i++) P.r(GX + i * GW / 4, GY - 10, 1, 5, '#dfe8d8'); for (let h = 1; h <= 8; h++) P.r(GX - 1, Y(h), 3, 1, '#dfe8d8'); },
      draw(P, S, T) {
        const t = (S.t * 1.1) % (4 * Math.PI), cy = Y(S.v[2]), r = S.v[0] * U, X = u => GX + u / (4 * Math.PI) * GW, tg = TG[Math.min(2, S.k)];
        ['π', '2π', '3π', '4π'].forEach((s, i) => T(GX + (i + 1) * GW / 4 - (i === 3 ? 4 : 0), 142, s, 'lab'));
        if (S.k < 3) curve(P, GX, GX + GW - 1, x => (x - GX) % 6 < 3 ? Y(f(tg, (x - GX) / GW * 4 * Math.PI)) : null, S.win ? '#d8ff7a' : '#ffffff', 2);
        curve(P, GX, X(t), x => Y(S.v[0] * Math.sin(S.v[1] * (x - GX) / GW * 4 * Math.PI) + S.v[2]), '#ff8f7a', 2); curve(P, X(t), GX + GW - 1, x => Y(S.v[0] * Math.sin(S.v[1] * (x - GX) / GW * 4 * Math.PI) + S.v[2]), 'rgba(255,143,122,.38)', 1); dash(P, GX, cy, GX + GW, cy, 'rgba(255,226,122,.7)', 1, 2, 4);
        P.poly([[CX - 26, GY + 4], [CX - 20, GY + 4], [CX + 1, cy], [CX - 3, cy]], INK).poly([[CX + 26, GY + 4], [CX + 20, GY + 4], [CX - 1, cy], [CX + 3, cy]], INK).poly([[CX - 25, GY + 3], [CX - 22, GY + 3], [CX, cy], [CX - 2, cy]], '#c9d3de').poly([[CX + 25, GY + 3], [CX + 22, GY + 3], [CX, cy], [CX + 2, cy]], '#a9b5c4');
        const a0 = S.v[1] * t; P.ring(CX, cy, r + 1, r + 1, INK).ring(CX, cy, r, r, '#e9b23c').ring(CX, cy, r - 1, r - 1, INK); for (let i = 0; i < 8; i++) { const a = a0 + i / 8 * TAU; P.line(CX, cy, CX + Math.cos(a) * r, cy - Math.sin(a) * r, 'rgba(90,70,60,.55)'); }
        for (let i = 7; i >= 0; i--) { const a = a0 + i / 8 * TAU, x = R(CX + Math.cos(a) * r), y = R(cy - Math.sin(a) * r), s = r < 20 ? 3 : r < 34 ? 5 : 7, m = i === 0, q = m ? s + 1 : s; P.r(x - q, y, q * 2 + 1, q + 3, INK).r(x - q + 1, y + 1, q * 2 - 1, q + 1, m ? RED : CC[i]).r(x - q + 1, y + 1, q * 2 - 1, 1, '#fff6dc').r(x - q - 1, y - 1, q * 2 + 3, 2, INK); }
        ballAt(P, CX, cy, 4, GOLD); const hy = Y(S.v[0] * Math.sin(a0) + S.v[2]), hx = CX + Math.cos(a0) * r; dash(P, hx + 6, hy, X(t), hy, '#ffd84a', 1, 3, 2); ballAt(P, X(t), hy, 3, RED);
        const q = S.q; T(200, 16, `y = ${q[0] > 1 ? q[0] : ''} sin ${q[1] > 1 ? q[1] : ''}x + ${q[2]}`, 'tag'); if (S.win) T(200, 36, '딱 맞았어요!', 'gold'); who(P, S, me(), 14, 156, { joy: S.step === 2 || S.win }); who(P, S, 'penguin', 106, 158, { flip: true, joy: S.win }); bits(P, S, S.dt || 0);
      },
      read(S) { const [a, b, d] = S.q; return list(row('가장 높을 때', `${d} + ${a} = ${d + a}`), row('가장 낮을 때', `${d} − ${a} = ${d - a}`), row('주기 2π ÷ b', b === 1 ? '2π' : b === 2 ? 'π' : '2π/3'), row('4π 동안 도는 바퀴', 2 * b + '바퀴', 'dim')); },
      end: () => ({ ok: 1, fact: '빠르기 b 가 2배면 주기는 절반 — 물결이 두 배 촘촘해져요', why: '높이는 y = a sin bx + d 예요. 반지름 a 는 물결의 높낮이를, 가운데 높이 d 는 그래프의 위아래 자리를 정해요. b 는 같은 시간에 몇 번 오르내리는지를 정해서, 주기가 {2π/b} 로 짧아지지요.', key: 'y = a sin bx + d — 최댓값 a + d, 최솟값 −a + d, 주기 {2π/b} (a, b > 0)' })
    });
  }

  /* ═══ 얼음 하노이 탑: 수열의 귀납적 정의 [12대수03-06] [12대수03-07] ═══ */
  {
    const PX3 = [58, 144, 230], FL = 128, CD = ['#ef8f9f', '#f7c74e', '#8fcf7a', '#6fb6e0', '#a98fe0'], best = n => 2 ** n - 1;
    const next = (pos, n) => { let t = 2, m = null; for (let d = n - 1; d >= 0; d--) if (pos[d] !== t) { m = [d, t]; t = 3 - pos[d] - t; } return m; };
    LAB.def('hanoi', {
      btn: '원판 옮기기', host: 'penguin', ground: { none: true },
      ask: { q: '한 번에 하나씩, 작은 원판이 늘 위에 오도록 탑을 옮겨요. 원판 3개는 7번이면 옮길 수 있어요. 원판 4개는 적어도 몇 번 옮겨야 할까요?', c: ['8번', '14번', '15번'] },
      todo: '기둥을 눌러 맨 위 원판을 집고, 다른 기둥을 눌러 내려놓으세요. 탑을 오른쪽 끝 기둥으로 옮겨요.',
      init(S) { S.done = {}; S.reset = n => { S.n = n; S.pos = new Array(n).fill(0); S.mv = 0; S.hold = -1; S.an = null; S.auto = false; S.ok = false; }; S.reset(3);
        S.top = p => S.pos.findIndex(q => q === p); S.move = (d, p) => { S.an = { d, a: S.pos[d], b: p, t: 0, h0: S.lev(d) }; S.pos[d] = p; S.mv++; S.hold = -1; SFX.play('jump'); }; S.lev = d => { let k = 0; for (let e = S.n - 1; e > d; e--) if (S.pos[e] === S.pos[d]) k++; return k; };
        S.tap = p => { if (S.an || S.auto || S.ok) return; if (S.hold < 0) { const d = S.top(p); if (d >= 0) { S.hold = d; SFX.play('click'); } } else { const d = S.hold, t = S.top(p); if (S.pos[d] === p) S.hold = -1; else if (t >= 0 && t < d) { SFX.play('wrong'); S.bad = 1.4; S.hold = -1; } else S.move(d, p); } }; },
      goals: S => [['원판 3개를 모두 옮기기', S.done[3] || 0, 1], ['원판 4개를 가장 적은 횟수로 옮기기', S.done['b4'] || 0, 1]],
      ctl: S => [{ range: '원판의 수', min: 2, max: 5, step: 1, get: () => S.n, set: v => { if (v !== S.n) S.reset(v); }, fmt: v => v + '개' }, { btn: '한 번 도와줘', run: () => { const m = next(S.pos, S.n); S.hold = -1; if (m) S.move(m[0], m[1]); }, off: () => !!S.an || S.ok || S.auto }, { btn: () => S.auto ? '멈추기' : '가장 빠른 길 보기', main: true, run: () => { if (S.auto) S.auto = false; else { if (S.ok || S.mv) S.reset(S.n); S.auto = true; } } }, { btn: '처음부터', run: () => S.reset(S.n) }],
      hot: (S, x, y) => y > 30 && y < 140 && !S.an, drag(S, x, y, first) { if (first && y > 20) S.tap(clamp(Math.floor((x - 15) / 86), 0, 2)); return false; },
      tick(S, dt) {
        S.dt = dt; S.bad = Math.max(0, (S.bad || 0) - dt); if (S.an) { S.an.t += dt * (S.auto ? 3.6 : 3); if (S.an.t >= 1) { S.an = null; SFX.play('land'); if (S.pos.every(p => p === 2)) { S.ok = true; S.auto = false; S.done[S.n] = 1; if (S.mv === best(S.n)) S.done['b' + S.n] = 1; SFX.play('right'); burst(S, 230, 70, 28, PARTY); } } } else if (S.auto && !S.ok) { const m = next(S.pos, S.n); if (m) S.move(m[0], m[1]); }
      },
      back(P) { land(P, 'snow'); P.r(10, FL, 268, 12, INK).r(11, FL + 1, 266, 10, '#a9cfe2').r(11, FL + 1, 266, 3, '#e4f4fb').r(11, FL + 8, 266, 3, '#84afc8'); for (const x of PX3) { P.r(x - 3, 44, 7, FL - 44, INK).r(x - 2, 45, 5, FL - 45, '#bfe2f0').r(x - 2, 45, 2, FL - 45, '#f2fbff'); P.ell(x, 44, 4, 3, INK).ell(x, 44, 3, 2, '#ffffff'); } },
      draw(P, S, T) {
        const disc = (d, x, y) => { const w = 14 + d * 6.4, c = CD[d]; P.r(x - w, y - 12, w * 2 + 1, 12, INK).r(x - w + 1, y - 11, w * 2 - 1, 10, c).r(x - w + 1, y - 11, w * 2 - 1, 3, lt(c, .5)).r(x - w + 1, y - 3, w * 2 - 1, 2, dk(c, .2)).r(x - w + 3, y - 9, 2, 4, '#ffffff'); };
        for (let d = S.n - 1; d >= 0; d--) { const y1 = FL - S.lev(d) * 12; if (S.an && S.an.d === d) { const q = S.an, t = Math.min(1, q.t), xa = PX3[q.a], xb = PX3[q.b], ya = FL - q.h0 * 12; let x, y; if (t < .3) { x = xa; y = lerp(ya, 40, t / .3); } else if (t < .7) { const u = (t - .3) / .4; x = lerp(xa, xb, u); y = 40 - Math.sin(u * Math.PI) * 4; } else { x = xb; y = lerp(40, y1, (t - .7) / .3); } disc(d, x, y); } else disc(d, PX3[S.pos[d]], y1 - (S.hold === d ? 6 + Math.sin(S.t * 6) * 2 : 0)); }
        T(144, 14, `움직인 횟수 ${S.mv}번 · 원판 ${S.n}개는 적어도 ${S.n === 4 && !S.done.b4 ? '?' : best(S.n)}번`, 'tag'); if (S.bad) T(144, 32, '큰 원판을 작은 원판 위에 놓을 수 없어요', 'red'); if (S.ok) T(144, 32, S.mv === best(S.n) ? '가장 적은 횟수로 성공!' : '성공! 더 적게도 할 수 있어요', 'gold');
        PX3.forEach((x, i) => T(x, 147, ['출발', '도움', '도착'][i], 'lab')); who(P, S, 'penguin', 272, 158, { flip: true, joy: S.ok }); who(P, S, me(), 14, 158, { joy: S.ok || S.step === 2 }); bits(P, S, S.dt || 0);
      },
      read: S => '<table class="vals"><tr><th>원판</th><th>가장 적은 횟수</th></tr>' + [1, 2, 3, 4, 5].map(n => `<tr><td>${n}개</td><td><b>${n < 4 || S.done['b' + n] ? (n > 1 ? `2 × ${best(n - 1)} + 1 = ${best(n)}` : '1') : '?'}</b></td></tr>`).join('') + '</table>',
      end: () => ({ ok: 2, fact: '원판 4개는 15번 — 2 × 7 + 1', why: '맨 아래 큰 원판을 옮기려면, 위의 3개를 먼저 다른 기둥으로 치워야 해요(7번). 큰 원판을 옮기고(1번), 3개를 다시 그 위로 옮기지요(7번). 그래서 앞의 수를 알면 다음 수를 알 수 있어요: aₙ₊₁ = 2aₙ + 1.', key: 'a₁ = 1, aₙ₊₁ = 2aₙ + 1 → aₙ = 2ⁿ − 1 (수학적 귀납법으로 증명할 수 있어요)' })
    });
  }

  /* ═══ 구름다리 잇기: 함수의 극한과 연속 [12미적Ⅰ-01-01] [12미적Ⅰ-01-03] ═══ */
  {
    const CX = 140, U = 46, V = 23, Y0 = 134, X = x => CX + (x - 2) * U, Y = y => Y0 - y * V, L = x => x + 1;
    LAB.def('gap', {
      btn: '다리 이어 건너기', host: 'panda', ground: { none: true },
      ask: { q: '다리의 왼쪽과 오른쪽이 x = 2 에서 같은 높이 3 으로 다가가요. 그런데 딱 그 자리의 발판만 높이 1 에 있어요. x 가 2 에 한없이 가까워질 때 다리 높이의 극한값은?', c: ['발판의 높이인 1', '양쪽이 다가가는 높이인 3', '끊어졌으니 극한값이 없다'] },
      todo: '오른쪽 다리와 가운데 발판을 위아래로 끌어 옮기고, 건너가 보세요.',
      init(S) { S.c = 1; S.p = 1; S.vc = 1; S.vp = 1; S.g = {}; S.walk = 0; S.R = x => S.c - (x - 2) * .5; S.chk = () => { if (S.c === 3 && !S.g.l) { S.g.l = 1; SFX.play('acorn'); burst(S, X(2), Y(3), 14, PARTY); } }; },
      goals: S => [['왼쪽과 오른쪽이 같은 높이로 다가가게 하기 (극한값)', S.g.l || 0, 1], ['발판까지 맞춰 끝까지 건너기 (연속)', S.g.w || 0, 1]],
      ctl: S => [{ range: '오른쪽 다리의 높이', min: 1, max: 5, step: .5, get: () => S.c, set: v => { S.c = v; S.chk(); }, fmt: v => num(v), off: () => S.walk > 0 }, { range: '발판의 높이 f(2)', min: 0, max: 5, step: .5, get: () => S.p, set: v => { S.p = v; }, fmt: v => num(v), off: () => S.walk > 0 }, { btn: '건너가 보기', main: true, run: () => { S.walk = .001; S.fall = 0; SFX.play('step'); }, off: () => S.walk > 0 }],
      hot: (S, x, y) => (x > X(2) + 12 && Math.abs(y - Y(S.R((x - CX) / U + 2))) < 14) || near(x, y, X(2), Y(S.p), 12),
      drag(S, x, y, first) { if (S.walk) return false; if (first) { S.k = near(x, y, X(2), Y(S.p), 15) ? 'p' : x > X(2) + 10 ? 'c' : ''; if (!S.k) return false; } const v = R((Y0 - y) / V * 2) / 2; if (S.k === 'p') { const q = clamp(v, 0, 5); if (q !== S.p) { S.p = q; SFX.play('click'); } } else { const q = clamp(R(((Y0 - y) / V + ((x - CX) / U) * .5) * 2) / 2, 1, 5); if (q !== S.c) { S.c = q; SFX.play('click'); S.chk(); } } },
      tick(S, dt) {
        S.dt = dt; S.vc = lerp(S.vc, S.c, Math.min(1, dt * 12)); S.vp = lerp(S.vp, S.p, Math.min(1, dt * 12)); if (!S.walk) return; const o = S.walk; if (S.fall) { S.fall += dt; if (S.fall > 1.5) { S.walk = 0; S.fall = 0; } return; }
        S.walk += dt * 1.5; const at = v => o < v && S.walk >= v; if (Math.floor(o * 4) !== Math.floor(S.walk * 4)) SFX.play('step'); if (at(2.8) && S.p !== 3) { S.fall = .01; S.why = S.p < 3 ? '발판이 너무 낮아요' : '발판이 너무 높아요'; SFX.play('wrong'); } else if (at(3.05) && S.c !== 3) { S.fall = .01; S.why = '오른쪽 다리가 어긋났어요'; SFX.play('wrong'); } else if (S.walk >= 5.5) { S.walk = 0; S.g.w = 1; SFX.play('right'); burst(S, 262, Y(2), 24, PARTY); S.won = 2; }
      },
      back(P) {
        for (let i = 0; i < 9; i++) cloud(P, 20 + i * 34, 150 + (i % 2) * 5, 1.2); for (let i = -1; i <= 4; i++) P.r(X(i), Y0 + 2, 1, 4, '#8fa9b0'); P.r(0, Y0 + 3, W, 1, '#9cb7bd');
        P.poly([[0, 84], [0, 162], [6, 162], [8, 120], [4, 100]], '#a98c78'); P.r(278, 60, 10, 102, '#a98c78').r(276, 60, 12, 5, '#8fc25e');
      },
      draw(P, S, T) {
        const deck = (f, a, b) => { for (let x = X(a); x <= X(b); x++) { const y = R(Y(f((x - CX) / U + 2))), n = R(x) % 7; P.r(x, y, 1, 7, n === 0 ? INK : '#c98f5c').r(x, y, 1, 2, n === 0 ? INK : '#ecc392').r(x, y + 6, 1, 1, INK).r(x, y - 1, 1, 1, INK); if (R(x) % 22 === 0) P.r(x, y - 15, 2, 15, WD); P.r(x, y - 14 + Math.sin((x % 22) / 22 * Math.PI) * 3, 1, 1, '#f0dcb0'); } };
        deck(L, -.95, 1.93); const Rf = x => S.vc - (x - 2) * .5; deck(Rf, 2.07, 5); const py = Y(S.vp);
        P.ell(X(2), py + 5, 11, 5, INK).ell(X(2), py + 4, 10, 4, '#8f9ab0').ell(X(2), py + 2, 10, 3, S.p === 3 && S.c === 3 ? '#d8ff7a' : '#d5dbe6'); P.r(X(2) - 1, py + 9, 2, Math.max(0, Y0 - py - 6), 'rgba(110,125,150,.35)');
        const k = (S.t * .5) % 1.3, e = 1.4 * (1 - Math.min(1, k)) ** 2 + .1; if (!S.walk) { for (const [s, f, c, n] of [[-1, L, RED, '좌극한'], [1, Rf, BLUE, '우극한']]) { const x = 2 + s * e, y = f(x); P.ell(X(x), Y(y) - 5, 4.5, 4.5, INK).ell(X(x), Y(y) - 5, 3.5, 3.5, c).r(X(x) + (s < 0 ? 0 : -2), Y(y) - 7, 2, 2, '#ffffff'); dash(P, X(2 + s * .12), Y(f(2)), X(2) + s * 26, Y(f(2)), c, 1, 2, 2); void n; } }
        P.ring(X(2) - 4, Y(3) + 1, 2, 2, RED); P.ring(X(2) + 4, Y(S.vc) + 1, 2, 2, BLUE); if (!S.walk) { T(X(2) - 40, Y(3) - 24, '왼쪽에서 3', 'red'); T(X(2) + 44, Math.max(32, Y(S.vc) - 26), '오른쪽에서 ' + num(S.c), 'blue'); } T(X(2), Math.min(150, py + 18), 'f(2) = ' + num(S.p), 'lab'); T(144, 12, S.c !== 3 ? '극한값이 없어요 (좌극한 ≠ 우극한)' : S.p !== 3 ? '극한값 3, 하지만 f(2) 와 달라 불연속' : '극한값 3 = f(2) → x = 2 에서 연속!', S.c === 3 && S.p === 3 ? 'gold' : 'tag');
        let x = -.8, y = L(-.8), o = {}; if (S.walk) { x = Math.min(4.8, S.walk - .85); if (S.fall) { x = S.p !== 3 ? 1.9 : 2.1; } y = x < 1.95 ? L(x) : x < 2.06 ? S.p : S.R(x); if (S.fall) { y = 3 - S.fall ** 2 * 3; o = { air: true, still: true }; T(X(2), 40, S.why + '!', 'red'); } } else if (S.g.w) { x = 4.7; y = Rf(4.7); } who(P, S, me(), X(x), Y(y) + 1, { ...o, joy: S.step === 2 || (S.g.w && !S.walk) }); who(P, S, 'panda', 276, 62, { flip: true, joy: S.g.w }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('왼쪽에서 다가간 값', '3'), row('오른쪽에서 다가간 값', num(S.c)), row('극한값', S.c === 3 ? '3' : '없음'), row('함숫값 f(2)', num(S.p)), row('x = 2 에서', S.c === 3 && S.p === 3 ? '연속' : '불연속')),
      end: () => ({ ok: 1, fact: '극한값은 3 — 발판(함숫값)이 1 이어도 상관없어요', why: '극한값은 x 가 2 가 「아니면서」 2 에 한없이 가까워질 때 다가가는 값이에요. 그래서 딱 그 자리의 발판 높이는 보지 않아요. 좌극한과 우극한이 같으면 극한값이 있고, 그 값이 함숫값과도 같아야 다리가 이어져요(연속).', key: 'x = a 에서 연속 ⇔ f(a) 가 있고, 극한값이 있고, 두 값이 같다' })
    });
  }

  /* ═══ 선물 상자 공방: 도함수의 활용(최대) [12미적Ⅰ-02-07] ═══ */
  {
    const V = x => x * (12 - 2 * x) ** 2, GX = 188, GY = 116, X = x => GX + x * 14, Y = v => GY - v * .66;
    LAB.geo.giftbox = { V };
    LAB.def('giftbox', {
      btn: '상자 접어 보기', host: 'panda',
      ask: { q: '한 변이 12cm 인 정사각형 종이의 네 귀를 똑같은 정사각형으로 잘라 내고 접어 상자를 만들어요. 가장 많이 담으려면 몇 cm 씩 잘라 내야 할까요?', c: ['1cm', '2cm', '3cm — 정육면체에 가깝게'] },
      todo: '잘라 낼 길이를 바꾸고 접어 보세요. 접을 때마다 부피가 그래프에 찍혀요.',
      init(S) { S.x = 4; S.k = 0; S.pts = []; S.fold = 0; S.v = 4; },
      goals: S => [['크기를 바꿔 5번 접어 보기', S.pts.length, 5], ['부피가 가장 큰 상자 찾기', S.pts.includes(2) ? 1 : 0, 1]],
      ctl: S => [{ range: '잘라 낼 길이 x', min: .5, max: 5.5, step: .5, get: () => S.x, set: v => { if (v !== S.x) { S.x = v; S.fold = 0; } }, fmt: v => num(v) + 'cm', off: () => S.fold === 1 && S.k < 1 }, { btn: '접어서 담아 보기', main: true, run: () => { S.fold = 1; SFX.play('open'); }, off: () => S.fold === 1 }],
      tick(S, dt) { S.dt = dt; S.v = lerp(S.v, S.x, Math.min(1, dt * 12)); const o = S.k; S.k = clamp(S.k + (S.fold ? dt * 1.1 : -dt * 4), 0, 1); if (S.fold && o < 1 && S.k >= 1) { const n = !S.pts.includes(S.x); if (n) S.pts.push(S.x); SFX.play(S.x === 2 && n ? 'right' : 'land'); if (S.x === 2 && n) burst(S, 90, 60, 26, PARTY); } },
      back(P) { tree(P, 12, G - 3, LAB.leaf, 9); panel(P, 180, 14, 98, 112, '#34473f'); axes(P, GX, GY, 86, 98); for (let i = 1; i <= 6; i++) P.r(X(i), GY - 1, 1, 3, '#dfe8d8'); P.ell(92, 140, 76, 8, 'rgba(58,60,40,.22)'); wood(P, 18, 126, 148, 14); },
      draw(P, S, T) {
        /* 종이: 2:1 로 비스듬히. 옆면이 서서히 일어섬 */
        const u = 5.6, x = S.v, a = 12 - 2 * x, k = S.k * S.k * (3 - 2 * S.k), an = k * Math.PI / 2, pr = (p, q, z) => [92 + (p - q) * u, yc + (p + q) * u * .5 - z * u * 1.12], h = a / 2, yc = lerp(84, 124 - h * u, k), out = x * Math.cos(an), up = x * Math.sin(an);
        const f = (pts, c) => { const s = pts.map(p => pr(...p)); P.poly(s, c); s.forEach((p, i) => { const q = s[(i + 1) % s.length]; P.line(p[0], p[1], q[0], q[1], INK); }); }, c = '#f2a0a8';
        if (S.k < .05) for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const A = [p * h, q * h, 0], B = [p * 6, q * h, 0], C = [p * 6, q * 6, 0], D = [p * h, q * 6, 0]; const s = [A, B, C, D].map(z => pr(...z)); for (let i = 0; i < 4; i++) dash(P, s[i][0], s[i][1], s[(i + 1) % 4][0], s[(i + 1) % 4][1], '#a08a80', 1, 2, 2); }
        f([[-h, -h, 0], [h, -h, 0], [h, h, 0], [-h, h, 0]], '#f8c6c6'); f([[-h, -h, 0], [h, -h, 0], [h, -h - out, up], [-h, -h - out, up]], lt(c, .15)); f([[-h, -h, 0], [-h, h, 0], [-h - out, h, up], [-h - out, -h, up]], lt(c, .3));
        if (S.k > .8) { const n = R(V(S.x) / 128 * 70), top = Math.min(1, (S.k - .8) * 5); for (let i = 0; i < n * top; i++) { const p = (hash(i, 1, 6) - .5) * (a - .8), q = (hash(i, 2, 6) - .5) * (a - .8), z = hash(i, 3, 6) * x * .8 * (i / n * .6 + .4), [X1, Y1] = pr(p, q, z); P.ell(X1, Y1, 2.6, 2.6, INK).ell(X1, Y1, 1.8, 1.8, PARTY[i % 4]); } }
        f([[-h, h, 0], [h, h, 0], [h, h + out, up], [-h, h + out, up]], c); f([[h, -h, 0], [h, h, 0], [h + out, h, up], [h + out, -h, up]], dk(c, .16)); if (S.k > .9) { const m = pr(0, h, 0), n = pr(0, h, x); P.line(m[0], m[1], n[0], n[1], RED, 3); const q = pr(h, 0, 0), r = pr(h, 0, x); P.line(q[0], q[1], r[0], r[1], dk(RED, .2), 3); }
        if (S.pts.length >= 5) curve(P, X(0), X(6), q => Y(V((q - GX) / 14)), 'rgba(255,240,190,.65)', 1); for (const q of S.pts) ballAt(P, X(q), Y(V(q)), q === S.x ? 3 : 2, q === 2 ? RED : '#ffe27a'); if (S.pts.includes(S.x)) { dash(P, X(S.x), Y(V(S.x)) + 4, X(S.x), GY, '#ffe27a'); T(clamp(X(S.x), 206, 262), Y(V(S.x)) - 9, num(V(S.x)), 'gold'); } if (S.pts.includes(2)) { P.r(X(2) - 14, Y(128) - 2, 29, 1, '#ff8f7a'); }
        for (const i of [2, 4, 6]) T(X(i), GY + 6, i, 'lite'); T(262, GY - 6, 'x', 'lite'); T(258, 22, '부피', 'lite'); T(92, 12, `밑면 ${num(12 - 2 * S.x)} × ${num(12 - 2 * S.x)}, 높이 ${num(S.x)}`, 'tag'); who(P, S, me(), 30, 156, { joy: S.step === 2 }); who(P, S, 'panda', 156, 157, { flip: true, joy: S.fold && S.k >= 1 && S.x === 2 }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('V(x) = x(12 − 2x)²', S.pts.includes(S.x) ? num(V(S.x)) + 'cm³' : '접어 보세요'), row('V′(x) = 12(x − 2)(x − 6)', S.pts.length < 3 ? '–' : neg(num(12 * (S.x - 2) * (S.x - 6)).replace('−', '-'))), row('지금 부피는', S.pts.length < 3 ? '–' : S.x < 2 ? 'x 를 늘리면 커진다' : S.x === 2 ? '극대!' : 'x 를 늘리면 작아진다', 'dim')),
      end: () => ({ ok: 1, fact: 'x = 2cm 일 때 부피가 128cm³ 로 가장 커요', why: '조금만 자르면 얕고, 많이 자르면 밑면이 좁아져요. 부피는 V(x) = x(12 − 2x)² 이고, 도함수 V′(x) = 12(x − 2)(x − 6) 이에요. x = 2 앞에서는 양수(커지는 중), 뒤에서는 음수(작아지는 중)이니 x = 2 에서 가장 커요.', key: 'f′(a) = 0 이고 그 앞뒤에서 부호가 + 에서 − 로 바뀌면 f(a) 는 극대' })
    });
  }

  /* ═══ 속도 그래프 열차: 정적분과 움직인 거리 [12미적Ⅰ-03-03] [12미적Ⅰ-03-06] ═══ */
  {
    const GX = 26, GW = 236, Z = 66, V = 9, T0 = 6, X = t => GX + t / T0 * GW, Y = v => Z - v * V, TX = m => 48 + m * 11, ST = 12;
    const vel = (S, t) => { const i = Math.min(5, Math.floor(t)), f = t - i; return S.p[i] + (S.p[i + 1] - S.p[i]) * f; }, pos = (S, t) => { let s = 0; const n = 240, d = t / n; for (let i = 0; i < n; i++) s += vel(S, (i + .5) * d) * d; return s; }, dist = (S, t) => { let s = 0; const n = 240, d = t / n; for (let i = 0; i < n; i++) s += Math.abs(vel(S, (i + .5) * d)) * d; return s; };
    LAB.def('train', {
      btn: '꼬마 열차 몰기', host: 'panda',
      ask: { q: '열차의 속도 그래프가 t축 아래로 내려갔어요. 속도가 음수인 동안 열차는 어떻게 움직인 걸까요?', c: ['아주 느리게 앞으로 갔다', '뒤로 갔다', '멈춰 있었다'] },
      todo: '노란 점을 위아래로 끌어 속도를 정하고 출발하세요. 6초 뒤 12m 앞 역에 딱 서야 해요.',
      init(S) { S.p = [0, 1, 1, 1, 1, 1, 0]; S.i = 2; S.run = -1; S.g = {}; S.at = 0; S.msg = ''; S.set = (i, v) => { v = clamp(R(v), -3, 5); if (S.p[i] !== v) { S.p[i] = v; S.i = i; S.run = -1; S.msg = ''; SFX.play('click'); } }; },
      goals: S => [['역(12m)에 딱 맞춰 세우기', S.g.a || 0, 1], ['역을 지나쳤다가 되돌아와 세우기', S.g.b || 0, 1]],
      ctl: S => [{ btn: '출발', main: true, run: () => { S.run = 0; S.max = 0; S.msg = ''; SFX.play('slide'); }, off: () => S.run >= 0 && S.run < T0 }, { btn: '속도 지우기', run: () => { S.p = [0, 0, 0, 0, 0, 0, 0]; S.run = -1; S.msg = ''; } }, { range: '고칠 때', min: 1, max: 5, step: 1, get: () => S.i, set: v => { S.i = v; }, fmt: v => v + '초' }, { range: '그때의 속도', min: -3, max: 5, step: 1, get: () => S.p[S.i], set: v => S.set(S.i, v), fmt: v => neg(v) + 'm/s' }],
      hot: (S, x, y) => [1, 2, 3, 4, 5].some(i => near(x, y, X(i), Y(S.p[i]), 9)), drag(S, x, y, first) { if (first) { const i = R((x - GX) / GW * T0); if (i < 1 || i > 5 || Math.abs(x - X(i)) > 15 || y > 108) return false; S.k = i; } S.set(S.k, (Z - y) / V); },
      tick(S, dt) { S.dt = dt; if (S.run < 0 || S.run >= T0) return; S.run = Math.min(T0, S.run + dt * 1.5); S.at = pos(S, S.run); S.max = Math.max(S.max, S.at); if (S.run === T0) { const e = pos(S, T0); S.end = e; if (Math.abs(e - ST) < .06) { const b = S.max > ST + .2; if (b) S.g.b = 1; else S.g.a = 1; S.msg = b ? '되돌아와 도착!' : '딱 맞춰 도착!'; S.good = true; SFX.play('right'); burst(S, TX(ST), 110, 26, PARTY); } else { S.good = false; S.msg = e > ST ? num(R((e - ST) * 10) / 10) + 'm 지나쳤어요' : num(R((ST - e) * 10) / 10) + 'm 모자라요'; SFX.play('land'); } } },
      back(P) {
        panel(P, 8, 10, 272, 90, '#34473f'); for (let i = 1; i <= 6; i++) P.r(X(i), 14, 1, 82, 'rgba(223,232,216,.16)'); P.r(GX, 14, 1, 82, '#dfe8d8').r(GX, Z, GW + 8, 1, '#dfe8d8');
        P.r(0, 134, W, 3, INK).r(0, 135, W, 1, '#c9cdd6'); for (let x = 2; x < W; x += 9) P.r(x, 137, 5, 3, WD); for (let m = 0; m <= 20; m += 2) P.r(TX(m), 140, 1, 4, INK); P.r(TX(ST) + 14, 112, 3, 22, INK).r(TX(ST) + 6, 104, 34, 12, INK).r(TX(ST) + 7, 105, 32, 10, CR);
      },
      draw(P, S, T) {
        const t1 = S.run < 0 ? 0 : S.run; for (let x = R(X(0)); x <= X(T0); x++) { const t = (x - GX) / GW * T0, v = vel(S, t), y = R(Y(v)), on = t <= t1; if (Math.abs(y - Z) > 0) { const a = Math.min(y, Z), h = Math.abs(y - Z); for (let j = 0; j < h; j++) if (on || (x + a + j) % 4 === 0) P.p(x, a + j, v > 0 ? '#f0a04a' : '#5fb0e0'); } }
        curve(P, X(0), X(T0), x => Y(vel(S, (x - GX) / GW * T0)), '#fff3c4', 2); for (let i = 0; i <= 6; i++) { if (i && i < 6) ballAt(P, X(i), Y(S.p[i]), i === S.i ? 4 : 3, GOLD); T(X(i) + (i ? 0 : 5), Z + (S.p[i] < 0 ? -8 : 8), i ? i + '초' : '0', 'lite'); } if (S.run >= 0) P.r(X(t1), 14, 1, 82, '#ff8f7a'); T(50, 19, '속도 (m/s)', 'lite');
        T(TX(ST) + 23, 110, '12m 역', ''); T(TX(0), 149, '0m', 'lab'); const x = TX(S.run < 0 ? 0 : S.at), v = S.run >= 0 && S.run < T0 ? vel(S, S.run) : 0, j = v ? Math.floor(S.t * 12) % 2 : 0, y = 134 - j;
        P.r(x - 26, y - 16, 24, 13, INK).r(x - 25, y - 15, 22, 11, BLUE).r(x - 25, y - 15, 22, 3, '#a4d6f2').r(x - 2, y - 9, 5, 2, INK).r(x + 1, y - 13, 24, 11, INK).r(x + 2, y - 12, 22, 9, RED).r(x + 2, y - 12, 22, 3, '#f08a78').r(x + 1, y - 24, 11, 12, INK).r(x + 2, y - 23, 9, 9, RED).r(x + 4, y - 21, 5, 5, '#dff2f6').r(x + 18, y - 20, 4, 8, INK).r(x + 16, y - 21, 8, 2, INK); for (const u of [-21, -8, 6, 14, 21]) ballAt(P, x + u, y - 2, 3, '#8d95a5');
        if (v) for (let i = 0; i < 3; i++) { const k = (S.t * 1.4 + i / 3) % 1; P.ell(x + 20 - k * 24 * Math.sign(v), y - 24 - k * 16, 2 + k * 4, 2 + k * 3, 'rgba(255,255,255,' + fx(.9 - k * .8, 2) + ')'); }
        who(P, S, me(), x - 14, y - 13, { air: true, still: true }); if (S.msg) T(clamp(TX(S.end), 50, 236), 88, S.msg, S.good ? 'gold' : 'red'); who(P, S, 'panda', 276, 157, { flip: true, joy: S.good && S.msg }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('그래프의 넓이 (위 − 아래)', S.run >= T0 ? num(R(S.end * 10) / 10) + 'm' : S.run >= 0 ? fx(S.at, 1) + 'm …' : '–'), row('실제로 움직인 거리', S.run >= T0 ? num(R(dist(S, T0) * 10) / 10) + 'm' : '–'), row('위쪽 넓이', '앞으로 간 거리', 'dim'), row('아래쪽 넓이', '뒤로 간 거리', 'dim')),
      end: () => ({ ok: 1, fact: '속도가 음수인 동안 열차는 뒤로 갔어요. 위치의 변화는 (위쪽 넓이) − (아래쪽 넓이)', why: '아주 짧은 시간 동안 움직인 거리는 (속도) × (시간) — 가느다란 막대의 넓이예요. 이 막대를 모두 더하면 그래프와 t축 사이의 넓이가 되지요. 아래쪽 넓이는 뒤로 간 만큼이라 빼야 해요. 움직인 거리를 셈할 때는 둘 다 더해요.', key: '위치의 변화 = ∫v(t)dt · 움직인 거리 = ∫|v(t)|dt' })
    });
  }

  /* ═══ 도토리 나눠 담기: 중복조합 [12확통01-02] ═══ */
  {
    const FR = ['rabbit', 'cat', 'fox'], X8 = i => 36 + i * 24, ALL = []; for (let a = 0; a <= 6; a++) for (let b = 0; a + b <= 6; b++) ALL.push([a, b, 6 - a - b]);
    const TX = ([a, b]) => 236 + (b - (6 - a - b)) * 6, TY = ([a]) => 134 - a * 11;
    LAB.def('share', {
      btn: '칸막이로 나눠 담기', host: 'frog',
      ask: { q: '똑같은 도토리 6개를 세 친구에게 나눠 줘요. 하나도 못 받는 친구가 있어도 돼요. 나눠 주는 방법은 모두 몇 가지일까요?', c: ['18가지', '28가지', '729가지'] },
      todo: '나무 칸막이 두 개를 끌어 옮겨 보세요. 왼쪽, 가운데, 오른쪽 칸의 도토리가 세 친구의 몫이에요.',
      init(S) { S.d = [2, 5]; S.v = [2, 5]; S.done = new Map(); S.mine = 0; S.q = 0; S.w = 0; S.cut = () => { const [p, q] = S.d; return [p, q - p - 1, 7 - q]; }; S.add = own => { const k = S.cut().join(); if (S.done.has(k)) return; S.done.set(k, S.t); if (own) S.mine++; SFX.play('acorn'); if (S.done.size === 28) { SFX.play('right'); burst(S, 236, 90, 26, PARTY); } }; S.add(true); S.put = (i, v) => { v = clamp(v, 0, 7); if (v === S.d[1 - i]) v += v > S.d[i] ? 1 : -1; if (v < 0 || v > 7) return; S.d[i] = v; if (S.d[0] > S.d[1]) { S.d.reverse(); S.v.reverse(); S.k = 1 - (S.k ?? i); } S.add(true); }; },
      goals: S => [['칸막이를 옮겨 서로 다르게 나눠 보기', S.mine, 6], ['모든 방법 채우기', S.done.size, 28]],
      ctl: S => [{ btn: '왼쪽 칸막이 ◀', run: () => S.d[0] > 0 && S.put(0, S.d[0] - 1), off: () => S.d[0] < 1 || S.q }, { btn: '▶', run: () => S.put(0, S.d[0] + 1), off: () => S.d[0] + 1 >= S.d[1] || S.q }, { btn: '오른쪽 칸막이 ◀', run: () => S.put(1, S.d[1] - 1), off: () => S.d[1] - 1 <= S.d[0] || S.q }, { btn: '▶', run: () => S.put(1, S.d[1] + 1), off: () => S.d[1] > 6 || S.q }, { btn: '남은 방법 모두 채우기', main: true, run: () => { S.q = 1; }, off: () => S.mine < 6 || !!S.q || S.done.size === 28 }],
      hot: (S, x, y) => S.d.some(d => Math.abs(x - X8(d)) < 9 && y > 22 && y < 66), drag(S, x, y, first) { if (S.q) return false; if (first) { S.k = S.d.findIndex(d => Math.abs(x - X8(d)) < 13); if (S.k < 0 || y < 14 || y > 76) return false; } const v = clamp(R((x - 36) / 24), 0, 7); if (v !== S.d[S.k] && v !== S.d[1 - S.k]) S.put(S.k, v); },
      tick(S, dt) { S.dt = dt; for (let i = 0; i < 2; i++) S.v[i] = lerp(S.v[i], S.d[i], Math.min(1, dt * 14)); if (S.q) { S.w -= dt; if (S.w <= 0) { S.w = .09; const n = ALL.find(a => !S.done.has(a.join())); if (n) { S.d = [n[0], n[0] + n[1] + 1]; S.add(false); } else S.q = 0; } } },
      back(P) { tree(P, 10, G - 4, LAB.leaf, 8); wood(P, 18, 54, 206, 12); P.ell(122, 68, 104, 3, 'rgba(58,60,40,.18)'); panel(P, 194, 60, 84, 84, '#34473f'); for (const a of ALL) P.r(TX(a) - 1, TY(a) - 1, 3, 3, '#5d7a6c'); },
      draw(P, S, T) {
        const c = S.cut(); let k = 0; for (let i = 0; i < 8; i++) if (!S.d.includes(i)) { const o = i < S.d[0] ? 0 : i < S.d[1] ? 1 : 2; acorn(P, X8(i), 46 - Math.abs(Math.sin(S.t * 2 + i)) * 1.2, 1.7); P.r(X8(i) - 5, 56, 11, 2, ['#f6b0c0', '#9fb0e0', '#f5b27a'][o]); k++; }
        for (const v of S.v) { const x = X8(v); P.r(x - 4, 22, 9, 42, INK).r(x - 3, 23, 7, 40, '#d99a5e').r(x - 3, 23, 7, 3, '#ffe2b4').r(x + 2, 26, 2, 36, '#b87a42').r(x - 1, 38, 3, 8, RED); }
        FR.forEach((f, i) => { const x = 40 + i * 56; who(P, S, f, x, 154, { joy: c[i] >= 4 || S.step === 2 }); T(x, 102, c[i] + '개', c[i] ? 'gold' : 'lab'); for (let j = 0; j < c[i]; j++) acorn(P, x - 14 + (j % 3) * 7 - 4, 154 - Math.floor(j / 3) * 6, .8); });
        for (const [q, t] of S.done) { const a = q.split(',').map(Number), n = Math.max(0, 1 - (S.t - t) * 2); P.ell(TX(a), TY(a), 3 + n * 4, 3 + n * 4, q === c.join() ? RED : GOLD); } P.ring(TX(c), TY(c), 5, 5, '#ffffff'); T(236, 52, `찾은 방법 ${S.done.size}가지`, 'tag'); T(122, 12, '도토리 6개 + 칸막이 2개 = 여덟 자리', 'tag'); bits(P, S, S.dt || 0);
      },
      read: S => { const c = S.cut(); return list(row('토끼 · 고양이 · 여우', c.join(' + ') + ' = 6'), row('여덟 자리에서 칸막이 둘 고르기', '₈C₂ = 28', 'dim'), row('찾은 방법', S.done.size + '가지')); },
      end: () => ({ ok: 1, fact: '모두 28가지 — 여덟 자리에서 칸막이 자리 두 곳을 고르는 방법의 수', why: '도토리는 똑같으니 「누가 몇 개」만 중요해요. 도토리 6개와 칸막이 2개를 한 줄로 놓으면 나누는 방법 하나가 정해지지요. 여덟 자리 가운데 칸막이 놓을 두 자리를 고르면 되니 ₈C₂ = 28가지. 729 = 3⁶ 은 도토리가 모두 다를 때(중복순열)의 답이에요.', key: '중복조합 ₃H₆ = ₃₊₆₋₁C₆ = ₈C₆ = ₈C₂ = 28' })
    });
  }

  /* ═══ 세 개의 문: 조건부확률 [12확통02-04] ═══ */
  {
    const XB = [62, 144, 226];
    const auto = (S, sw) => { const m = sw ? S.sw : S.st; const a = rnd(0, 2), b = rnd(0, 2); m[0]++; if (sw ? a !== b : a === b) m[1]++; };
    LAB.def('monty', {
      btn: '왕도토리 찾기', host: 'frog',
      ask: { q: '세 상자 가운데 하나에만 왕도토리가 있어요. 하나를 고르자, 답을 아는 개구리가 남은 둘 가운데 빈 상자를 열어 보여 주며 묻네요. 「바꿀래?」', c: ['바꾸는 게 좋다', '바꾸나 마나 똑같이 1/2 이다', '처음 고른 상자를 지키는 게 좋다'] },
      todo: '상자를 고르고, 바꿀지 그대로 둘지 정해 보세요. 세 판을 한 뒤에는 백 판씩 해 볼 수 있어요.',
      init(S) { S.ph = 0; S.pick = -1; S.op = -1; S.n = 0; S.sw = [0, 0]; S.st = [0, 0]; S.lid = [0, 0, 0]; S.q = null; S.new = () => { S.a = rnd(0, 2); S.ph = 0; S.pick = S.op = -1; }; S.new();
        S.choose = i => { if (S.ph || S.q) return; S.pick = i; const c = [0, 1, 2].filter(j => j !== i && j !== S.a); S.op = c[rnd(0, c.length - 1)]; S.ph = 1; SFX.play('click'); setTimeout(() => SFX.play('door'), 250); };
        S.end = sw => { if (S.ph !== 1) return; if (sw) S.pick = 3 - S.pick - S.op; S.win = S.pick === S.a; S.ph = 2; S.n++; const m = sw ? S.sw : S.st; m[0]++; if (S.win) m[1]++; SFX.play(S.win ? 'right' : 'wrong'); if (S.win) burst(S, XB[S.a], 80, 24, PARTY); }; },
      goals: S => [['직접 세 판 해 보기', S.n, 3], ['늘 바꾸면서 100판 넘기기', S.sw[0], 100], ['늘 그대로 두면서 100판 넘기기', S.st[0], 100]],
      ctl: S => [...[0, 1, 2].map(i => ({ btn: i + 1 + '번 상자', run: () => S.choose(i), off: () => S.ph !== 0 || !!S.q })), { btn: '바꾼다', main: true, run: () => S.end(true), off: () => S.ph !== 1 }, { btn: '그대로 둔다', run: () => S.end(false), off: () => S.ph !== 1 }, { btn: '다음 판', run: S.new, off: () => S.ph !== 2 }, { btn: '바꾸며 100판', run: () => { S.q = [true, 100]; }, off: () => S.n < 3 || !!S.q }, { btn: '그대로 100판', run: () => { S.q = [false, 100]; }, off: () => S.n < 3 || !!S.q }],
      hot: (S, x, y) => S.ph < 2 && y > 60 && y < 130 && XB.some((b, i) => Math.abs(x - b) < 28 && i !== S.op), drag(S, x, y, first) { if (first && y > 56 && y < 134) { const i = XB.findIndex(b => Math.abs(x - b) < 32); if (i >= 0) { if (!S.ph) S.choose(i); else if (S.ph === 1 && i !== S.op) S.end(i !== S.pick); else if (S.ph === 2) S.new(); } } return false; },
      tick(S, dt) { S.dt = dt; for (let i = 0; i < 3; i++) { const o = i === S.op || S.ph === 2; S.lid[i] = clamp(S.lid[i] + (o ? dt * 3 : -dt * 6), 0, 1); } if (S.q) { for (let k = 0; k < 2 && S.q[1] > 0; k++) { auto(S, S.q[0]); S.q[1]--; } if (S.q[1] % 10 === 0) SFX.play('click'); if (S.q[1] <= 0) { S.q = null; SFX.play('acorn'); } } },
      back(P) { for (let x = 0; x < W; x += 24) { P.r(x, 0, 12, 12, RED).r(x + 12, 0, 12, 12, CR); P.ell(x + 6, 12, 6, 4, RED).ell(x + 18, 12, 6, 4, CR); } P.r(0, 0, W, 2, INK); tree(P, 14, G - 4, LAB.leaf, 9); tree(P, 276, G - 4, LAB.leaf, 9); P.ell(144, 138, 122, 9, 'rgba(58,60,40,.2)'); },
      draw(P, S, T) {
        const bar = (x, m, c, t) => { const r = m[0] ? m[1] / m[0] : 0; P.r(x, 28, 104, 13, INK).r(x + 1, 29, 102, 11, '#f3e6c4').r(x + 1, 29, 102 * r, 11, c).r(x + 1, 29, 102 * r, 3, lt(c, .4)); T(x + 52, 21, t, 'lab'); T(x + 52, 35, m[0] ? `${m[1]} / ${m[0]} = ${fx(r)}` : '아직 없음', ''); }; bar(30, S.sw, LEAF, '바꿨을 때 찾은 비율'); bar(154, S.st, BLUE, '그대로 뒀을 때 찾은 비율');
        XB.forEach((x, i) => {
          const k = S.lid[i], y = 132, on = S.pick === i, has = S.a === i && S.ph === 2; P.r(x - 25, y - 34, 51, 34, INK).r(x - 24, y - 33, 49, 32, '#b9783f'); for (let j = 0; j < 4; j++) P.r(x - 24, y - 26 + j * 8, 49, 1, '#8f5a2e'); P.r(x - 24, y - 33, 49, 3, '#e0a868').r(x - 20, y - 34, 4, 33, GOLD).r(x + 17, y - 34, 4, 33, GOLD);
          if (k > .2) { P.r(x - 22, y - 36, 45, 5, '#4a2f22'); if (has) { acorn(P, x, y - 40 - k * 10 + Math.sin(S.t * 5) * 2, 3.2); for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + S.t * 2; P.r(x + Math.cos(a) * 20, y - 48 + Math.sin(a) * 15, 2, 2, '#ffe27a'); } } else T(x, y - 42, '텅!', 'lab'); }
          const ly = y - 34 - k * 34; P.r(x - 27, ly - 13, 55, 14, INK).r(x - 26, ly - 12, 53, 12, '#d18f50').r(x - 26, ly - 12, 53, 4, '#f0bd84').r(x - 20, ly - 13, 4, 14, GOLD).r(x + 17, ly - 13, 4, 14, GOLD); if (k < .3) P.r(x - 4, y - 38, 9, 10, INK).r(x - 3, y - 37, 7, 8, GOLD).r(x, y - 34, 1, 3, INK);
          T(x, y - 14, i + 1, 'lite'); if (on) { const b = Math.abs(Math.sin(S.t * 4)) * 3; P.poly([[x - 6, 54 - b], [x + 7, 54 - b], [x, 62 - b]], INK).poly([[x - 4, 55 - b], [x + 5, 55 - b], [x, 60 - b]], RED); }
        });
        T(144, 150, S.ph === 0 ? '상자를 하나 고르세요' : S.ph === 1 ? `${S.op + 1}번은 비었네요. 바꿀래요?` : S.win ? '왕도토리를 찾았어요!' : '아쉬워요, 비어 있었어요', S.ph === 2 ? (S.win ? 'gold' : 'red') : 'tag'); who(P, S, 'frog', 185, 154, { joy: S.ph === 1 }); who(P, S, me(), 103, 154, { joy: S.ph === 2 && S.win }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('바꿨을 때', S.sw[0] ? fx(S.sw[1] / S.sw[0]) : '–'), row('그대로 뒀을 때', S.st[0] ? fx(S.st[1] / S.st[0]) : '–'), row('2/3 ≈ 0.67', '1/3 ≈ 0.33', 'dim')),
      end: S => ({ ok: 0, fact: `바꾸면 ${fx(S.sw[1] / S.sw[0])}, 그대로 두면 ${fx(S.st[1] / S.st[0])} — 바꾸는 쪽이 두 배쯤 잘 찾아요`, why: '처음에 왕도토리를 고를 확률은 1/3, 빈 상자를 고를 확률은 2/3 이에요. 빈 상자를 골랐다면 개구리가 나머지 빈 상자를 열 수밖에 없으니, 바꾸면 꼭 찾지요. 그래서 바꾸면 2/3 이에요. 「개구리가 알고 열어 준 것」이 새 정보가 된 거예요.', key: '조건부확률 — 새로 알게 된 사실이 확률을 바꾼다' })
    });
  }

  /* ═══ 신뢰구간 낚시터: 모비율의 추정 [12확통03-06] [12확통03-07] ═══ */
  {
    const P0 = .4, X = p => 24 + p * 240, TOP = 34, BOT = 126;
    LAB.def('nets', {
      btn: '그물 던지기', host: 'frog', ground: { none: true },
      ask: { q: '연못에 빨간 물고기가 얼마나 섞여 있는지 표본으로 짐작해요. 「신뢰도 95%」로 만든 신뢰구간을 그물처럼 100번 던지면, 진짜 비율을 몇 번쯤 담을까요?', c: ['100번 모두', '95번쯤', '50번쯤'] },
      todo: '표본을 뽑을 때마다 신뢰구간 그물이 하나 생겨요. 진짜 비율(빨간 물고기)을 놓친 그물은 빨갛게 보여요.',
      init(S) { S.n = 100; S.a = []; S.all = 0; S.hit = 0; S.q = 0; S.w = 0; S.sizes = new Set(); S.cast = () => { let k = 0; for (let i = 0; i < S.n; i++) if (Math.random() < P0) k++; const p = k / S.n, m = 1.96 * Math.sqrt(p * (1 - p) / S.n), ok = Math.abs(p - P0) <= m; S.a.push({ p, m, ok, t: S.t, n: S.n }); if (S.a.length > 18) S.a.shift(); S.all++; if (ok) S.hit++; S.sizes.add(S.n); S.last = S.a[S.a.length - 1]; if (S.all === 100) { SFX.play('right'); S.h100 = S.hit; } else if (S.q < 5 || !ok) SFX.play(ok ? 'click' : 'land'); }; },
      goals: S => [['그물 100번 던지기', S.all, 100], ['표본 크기를 바꿔 그물의 폭 견주기', S.sizes.size - 1, 2]],
      ctl: S => [{ btn: '그물 1번', run: () => { S.q++; } }, { btn: '그물 20번', main: true, run: () => { S.q += 20; }, off: () => S.q > 80 }, { btn: '표본 25마리', on: () => S.n === 25, run: () => { S.n = 25; } }, { btn: '100마리', on: () => S.n === 100, run: () => { S.n = 100; } }, { btn: '400마리', on: () => S.n === 400, run: () => { S.n = 400; } }],
      tick(S, dt) { S.dt = dt; if (S.q > 0) { S.w -= dt; if (S.w <= 0) { S.w = S.q > 8 ? .06 : .2; S.q--; S.cast(); } } },
      back(P) {
        for (let y = 0; y < 24; y++) P.r(0, y, W, 1, mix('#a4dcd9', '#d8eddb', y / 24)); for (let y = 22; y < H; y++) { const v = (y - 22) / 140; P.r(0, y, W, 1, mix('#86cfd8', '#2f6f9f', R(v * 9) / 9)); } for (let i = 0; i < 60; i++) P.r(hash(i, 1, 5) * W, 22 + (i % 3), 6, 1, '#e4f8fb');
        for (const [x, w] of [[40, 20], [130, 26], [220, 18]]) for (let y = 24; y < 130; y++) for (let i = 0; i < w; i += 3) if ((i + y) % 2) P.p(x + i + (y - 24) * .25, y, '#a4dfe4'); for (let x = 0; x < W; x++) P.r(x, 142 - noise(x / 14, 1, 8) * 5, 1, 24, noise(x / 4, 2, 1) > .5 ? '#f0d9a0' : '#e4c98a');
        P.r(20, BOT + 4, 250, 9, INK).r(21, BOT + 5, 248, 7, CR); for (let i = 0; i <= 10; i++) P.r(X(i / 10), BOT + 5, 1, i % 5 ? 3 : 6, INK);
      },
      draw(P, S, T) {
        for (let i = 0; i < 14; i++) { const d = i % 2 ? 1 : -1, x = ((i * 61 + S.t * (10 + i % 5 * 4) * d) % (W + 20) + W + 20) % (W + 20) - 10, y = 34 + (i * 37) % 86, c = i % 5 < 2 ? '#ee6f5c' : '#8fb8c8'; P.r(x - 3, y - 2, 7, 4, dk(c, .2)).r(x - 3, y - 1, 7, 2, c).r(x - d * 5, y - 2, 2, 4, c); }
        const x = X(P0); dash(P, x, 26, x, BOT + 4, '#ffe27a', 1, 3, 3, S.t * 6);
        S.a.forEach((q, i) => { const y = TOP + 4 + (S.a.length - 1 - i) * 5, k = Math.min(1, (S.t - q.t) * 5), a = X(q.p) - q.m * 240 * k, b = X(q.p) + q.m * 240 * k, c = q.ok ? '#f6f0dd' : '#ff7f6a'; P.r(a, y, b - a, 2, INK).r(a, y - 1, b - a, 2, c).r(a, y - 2, 1, 5, c).r(b, y - 2, 1, 5, c).r(X(q.p) - 1, y - 2, 3, 4, q.ok ? GOLD : '#ffffff'); });
        const f = Math.sin(S.t * 3) * 1.5; P.ell(x, 136 + f, 9, 6, INK).ell(x, 136 + f, 8, 5, RED).ell(x - 1, 134 + f, 5, 2, '#f59a88').poly([[x - 7, 136 + f], [x - 14, 131 + f], [x - 14, 141 + f]], RED).r(x + 4, 134 + f, 2, 2, INK); T(x + 30, 145, '진짜 비율 0.4', 'red'); T(X(0) + 3, BOT + 20, '0', 'lite'); T(X(1) - 3, BOT + 20, '1', 'lite');
        P.r(196, 18, 66, 7, INK).r(197, 19, 64, 5, '#c98f5c'); who(P, S, 'frog', 246, 20, { air: true, flip: true, joy: S.step === 2 }); who(P, S, me(), 214, 20, { air: true, joy: S.step === 2 }); if (S.all) T(80, 12, `${S.all}번 가운데 ${S.hit}번 담았어요`, 'tag'); else T(80, 12, '그물을 던져 보세요', 'tag'); bits(P, S, S.dt || 0);
      },
      read: S => { const q = S.last; return list(row('이번 표본비율', q ? fx(q.p, 3) : '–'), row('이번 신뢰구간', q ? `${fx(q.p - q.m)} ~ ${fx(q.p + q.m)}` : '–'), row('그물의 폭', q ? fx(q.m * 2, 3) + ` (n = ${q.n})` : '–'), row('담은 비율', S.all ? fx(S.hit / S.all * 100, 1) + '%' : '–')); },
      end: S => ({ ok: 1, fact: `100번 가운데 ${S.h100 ?? S.hit}번 진짜 비율을 담았어요`, why: '표본은 뽑을 때마다 달라서 그물(신뢰구간)의 자리도 조금씩 달라져요. 신뢰도 95% 는 「이렇게 만든 그물 100개 가운데 95개쯤이 진짜 비율을 담는다」는 뜻이에요. 표본을 4배로 늘리면 그물의 폭은 절반으로 좁아져 더 정밀해지지요.', key: '모비율 p 의 신뢰도 95% 신뢰구간: p̂ ± 1.96 √{p̂(1 − p̂)/n}' })
    });
  }

  /* ═══ 못 가는 곳까지 재기: 사인법칙 [12대수02-03] ═══ */
  {
    const M = 2.2, AX = 42, AY = 132, TG = [['얼음 나무', 138, 40], ['등대', 196, 34], ['눈사람', 74, 46]], deg = 180 / Math.PI;
    LAB.def('triang', {
      btn: '강 건너 재기', host: 'penguin', ground: { none: true },
      ask: { q: '얼어붙지 않은 강 건너편 나무까지의 거리를 알고 싶어요. 건너갈 수 없다면, 이쪽 강가에서 무엇을 재면 알 수 있을까요?', c: ['나무의 겉보기 높이만 잰다', '강가의 두 곳 사이 거리와, 두 곳에서 나무를 본 각을 잰다', '건너가지 않고는 알 수 없다'] },
      todo: '빨간 망원경과 파란 망원경을 돌려 목표에 맞추세요. 두 각과 두 곳 사이의 거리로 셈할 수 있어요.',
      init(S) { S.i = 0; S.c = 50; S.a = 90; S.b = 90; S.d = {}; S.ang = () => { const [, x, y] = TG[S.i], bx = AX + S.c * M; return [Math.atan2(AY - y, x - AX) * deg, Math.atan2(AY - y, bx - x) * deg]; }; S.hit = () => { const [p, q] = S.ang(); return [Math.abs(S.a - p) < 1.2, Math.abs(S.b - q) < 1.2]; }; S.dist = () => Math.hypot(TG[S.i][1] - AX, TG[S.i][2] - AY) / M; },
      goals: S => [['강 건너까지의 거리 셈하기', Object.keys(S.d).length, 3]],
      ctl: S => [{ range: '두 곳 사이의 거리', min: 30, max: 90, step: 5, get: () => S.c, set: v => { S.c = v; }, fmt: v => v + 'm' }, { range: '빨간 망원경의 각 A', min: 20, max: 140, step: 1, get: () => S.a, set: v => { S.a = v; if (S.hit()[0]) SFX.play('click'); }, fmt: v => v + '°' }, { range: '파란 망원경의 각 B', min: 20, max: 140, step: 1, get: () => S.b, set: v => { S.b = v; if (S.hit()[1]) SFX.play('click'); }, fmt: v => v + '°' }, { btn: '사인법칙으로 셈하기', main: true, run: () => { S.d[S.i] = 1; SFX.play('right'); burst(S, TG[S.i][1], TG[S.i][2], 22, PARTY); }, off: () => !S.hit().every(Boolean) || !!S.d[S.i] }, { btn: '다음 목표', run: () => { S.i = (S.i + 1) % 3; SFX.play('open'); } }],
      hot: (S, x, y) => y < 128 && y > 30, drag(S, x, y, first) { const bx = AX + S.c * M; if (first) S.h = Math.hypot(x - AX, y - AY) < Math.hypot(x - bx, y - AY) ? 'a' : 'b'; if (y > 128) return; S[S.h] = clamp(R(Math.atan2(AY - y, S.h === 'a' ? x - AX : bx - x) * deg), 20, 140); const [p, q] = S.ang(), t = S.h === 'a' ? p : q; if (Math.abs(S[S.h] - t) < 2) S[S.h] = R(t); },
      tick(S, dt) { S.dt = dt; },
      back(P) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) { const n = noise(x / 18, y / 7, 3), a = 56 + noise(x / 11, 1, 4) * 6, b = 112 + noise(x / 10, 2, 4) * 5; P.r(x, y, 2, 1, y < a ? (n > .55 ? '#ffffff' : '#eaf3f7') : y < a + 3 ? '#b9cddb' : y > b ? (y < b + 3 ? '#b9cddb' : n > .55 ? '#ffffff' : '#e4eff4') : n > .62 ? '#7fb9dc' : n < .3 ? '#5a94c0' : '#6aa6cd'); } for (let i = 0; i < 14; i++) { const x = hash(i, 1, 6) * W, y = 66 + hash(i, 2, 6) * 40; P.ell(x, y, 6 + hash(i, 3, 6) * 6, 2.4, '#dff0f8').r(x - 3, y - 1, 5, 1, '#ffffff'); } for (let i = 0; i < 8; i++) P.r(8 + i * 38, 14 + (i % 3) * 7, 10, 1, '#cfe0ea'); },
      draw(P, S, T) {
        const bx = AX + S.c * M, [ha, hb] = S.hit(), ray = (x, a, c, on) => { const dx = Math.cos(a / deg), dy = -Math.sin(a / deg); dash(P, x, AY - 6, x + dx * 150, AY - 6 + dy * 150, on ? '#fff3b0' : c, on ? 2 : 1, 4, 3, S.t * 16); }; P.line(AX, AY, bx, AY, INK, 4).line(AX, AY, bx, AY, GOLD, 2); ray(AX, S.a, RED, ha); ray(bx, 180 - S.b, BLUE, hb);
        TG.forEach(([n, x, y], i) => { if (i === 0) { P.r(x - 2, y - 6, 5, 8, INK).r(x - 1, y - 6, 3, 7, WD); for (let j = 0; j < 3; j++) { const w = 12 - j * 3, v = y - 5 - j * 7; P.poly([[x - w - 1, v], [x + w + 1, v], [x, v - 13]], INK).poly([[x - w + 1, v - 1], [x + w - 1, v - 1], [x, v - 11]], '#7fb8b0').poly([[x - w * .5, v - 6], [x + w * .5, v - 6], [x, v - 11]], '#ffffff'); } } else if (i === 1) { P.r(x - 5, y - 24, 11, 26, INK); for (let j = 0; j < 24; j++) P.r(x - 4, y - 23 + j, 9, 1, (j / 6 | 0) % 2 ? '#ffffff' : RED); P.r(x - 3, y - 30, 7, 7, INK).r(x - 2, y - 29, 5, 5, '#fff0a0').poly([[x - 6, y - 29], [x + 7, y - 29], [x, y - 36]], INK); } else { P.ell(x, y - 5, 8, 7, INK).ell(x, y - 5, 7, 6, '#ffffff').ell(x, y - 15, 6, 5.4, INK).ell(x, y - 15, 5, 4.4, '#ffffff').r(x - 2, y - 16, 1, 1, INK).r(x + 2, y - 16, 1, 1, INK).r(x, y - 15, 3, 1, ORG).r(x - 5, y - 21, 11, 2, INK).r(x - 3, y - 27, 7, 6, INK); } if (i === S.i) { const q = Math.abs(Math.sin(S.t * 4)) * 3; P.poly([[x - 5, y - 44 - q], [x + 5, y - 44 - q], [x, y - 38 - q]], INK).poly([[x - 3, y - 43 - q], [x + 3, y - 43 - q], [x, y - 40 - q]], RED); } if (S.d[i]) T(x, y + 9, `${fx(Math.hypot(x - AX, y - AY) / M, 0)}m`, 'gold'); });
        for (const [x, c, a] of [[AX, RED, S.a], [bx, BLUE, 180 - S.b]]) { P.line(x, AY - 5, x - 5, AY + 4, INK, 2).line(x, AY - 5, x + 5, AY + 4, INK, 2); const dx = Math.cos(a / deg) * 11, dy = -Math.sin(a / deg) * 11; P.line(x - dx * .5, AY - 7 - dy * .5, x + dx, AY - 7 + dy, INK, 6).line(x - dx * .5, AY - 7 - dy * .5, x + dx, AY - 7 + dy, c, 4); } T((AX + bx) / 2, AY + 9, `${S.c}m`, 'lab'); T(AX + 2, AY + 13, `${S.a}°`, 'red'); T(bx, AY + 13, `${S.b}°`, 'blue');
        T(66, 11, ha && hb ? `각 C = ${180 - S.a - S.b}° — 셈할 수 있어요` : `${TG[S.i][0]}에 두 망원경을 맞추세요`, ha && hb ? 'gold' : 'tag'); who(P, S, me(), 14, 160, { joy: S.step === 2 }); who(P, S, 'penguin', 272, 160, { flip: true, joy: ha && hb }); bits(P, S, S.dt || 0);
      },
      read: S => { const [ha, hb] = S.hit(), ok = ha && hb, C = 180 - S.a - S.b; return list(row('각 A · 각 B', `${S.a}° ${ha ? '✓' : ''} · ${S.b}° ${hb ? '✓' : ''}`), row('각 C = 180° − A − B', ok ? C + '°' : '–'), row('b ÷ sin B = c ÷ sin C', ok ? `${S.c} ÷ ${fx(Math.sin(C / deg), 3)} = ${fx(S.c / Math.sin(C / deg), 1)}` : '–', 'dim'), row('A 에서 목표까지 b', ok && S.d[S.i] ? `× sin ${S.b}° = ${fx(S.c / Math.sin(C / deg) * Math.sin(S.b / deg), 0)}m` : '셈해 보세요')); },
      end: () => ({ ok: 1, fact: '한 변과 두 각만 알면 사인법칙으로 못 가는 곳까지의 거리를 알 수 있어요', why: '삼각형은 한 변의 길이와 그 양 끝 각이 정해지면 하나로 정해져요. 나머지 각 C 는 180° 에서 빼서 구하고, 사인법칙 {b/sin B} = {c/sin C} 에 넣으면 b 가 나와요. 옛날 사람들은 이 방법으로 산의 높이와 나라의 크기를 쟀고, 지금도 지도와 별까지의 거리를 재는 데 써요.', key: '사인법칙 {a/sin A} = {b/sin B} = {c/sin C} = 2R · 코사인법칙 a² = b² + c² − 2bc cos A' })
    });
  }

  /* ═══ 구간 단속 카메라: 평균값 정리 [12미적Ⅰ-02-06] ═══ */
  {
    const GX = 26, GY = 112, GW = 168, GH = 84, X = t => GX + t / 3 * GW, Y = s => GY - s / 6 * GH, PR = [['처음에 빨리', [0, 1.6, 3, 4, 4.8, 5.5, 6]], ['나중에 빨리', [0, .5, 1.1, 1.9, 2.9, 4.3, 6]], ['카메라 앞에서만 천천히', [0, .6, 1.9, 3.3, 4.6, 5.5, 6]]];
    const mk = p => { const d = p.slice(1).map((v, i) => (v - p[i]) * 2), m = p.map((_, i) => i === 0 ? d[0] * .7 : i === 6 ? d[5] * .7 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); const at = t => { const i = Math.min(5, Math.floor(t * 2)), u = t * 2 - i, h = .5; return [i, u, h]; }; return { s: t => { const [i, u, h] = at(t); return p[i] * (1 + 2 * u) * (1 - u) ** 2 + m[i] * h * u * (1 - u) ** 2 + p[i + 1] * u * u * (3 - 2 * u) + m[i + 1] * h * u * u * (u - 1); }, v: t => { const [i, u, h] = at(t); return 60 * ((p[i] - p[i + 1]) * (6 * u * u - 6 * u) / h + m[i] * (3 * u * u - 4 * u + 1) + m[i + 1] * (3 * u * u - 2 * u)); } }; };
    LAB.def('meanval', {
      btn: '구간 단속 해 보기', host: 'panda',
      ask: { q: '제한 속도가 시속 100km 인 6km 구간을 어떤 차가 3분 만에 지났어요. 두 카메라 앞에서는 분명 천천히 달렸다는데, 과속했다고 말할 수 있을까요?', c: ['카메라 앞에서 느렸으니 과속이 아니다', '평균이 시속 120km 이니, 어느 순간엔가 꼭 시속 120km 였다', '순간순간 재지 않았으니 알 수 없다'] },
      todo: '빨간 점의 때를 옮겨, 그 순간의 속도(접선)가 평균 속도(점선)와 나란해지는 곳을 찾으세요. 노란 점을 끌면 운전도 바꿀 수 있어요.',
      init(S) { S.t0 = 0.2; S.i = 0; S.p = PR[0][1].slice(); S.f = mk(S.p); S.got = new Set(); S.cam = 0; S.sec = 0; S.key = () => S.p.map(v => R(v * 10)).join(); S.set = p => { S.p = p; S.f = mk(p); if (S.f.v(0) < 100 && S.f.v(3) < 100) S.cam = 1; }; S.chk = () => { if (Math.abs(S.f.v(S.t0) - 120) < 5 && !S.got.has(S.key())) { S.got.add(S.key()); SFX.play('right'); burst(S, X(S.t0), Y(S.f.s(S.t0)), 20, PARTY); } }; },
      goals: S => [['평균 속도와 같아지는 순간 찾기 (서로 다른 운전)', S.got.size, 3], ['두 카메라 앞에서 모두 100km 아래로 달려 보기', S.cam, 1]],
      ctl: S => [{ range: '살펴볼 때 t', min: 0, max: 3, step: .05, get: () => S.t0, set: v => { S.t0 = v; S.chk(); }, fmt: v => fx(v, 2) + '분' }, ...PR.map(([n, p], i) => ({ btn: n, on: () => S.p.join() === p.join(), run: () => { S.set(p.slice()); S.t0 = .2; SFX.play('click'); } }))],
      hot: (S, x, y) => [1, 2, 3, 4, 5].some(i => near(x, y, X(i / 2), Y(S.p[i]), 8)) || near(x, y, X(S.t0), Y(S.f.s(S.t0)), 8),
      drag(S, x, y, first) { if (first) { S.h = 0; if (near(x, y, X(S.t0), Y(S.f.s(S.t0)), 11)) S.h = 9; else for (let i = 1; i < 6; i++) if (near(x, y, X(i / 2), Y(S.p[i]), 11)) S.h = i; if (!S.h) return false; } if (S.h === 9) { S.t0 = clamp(R((x - GX) / GW * 60) / 20, 0, 3); S.chk(); } else { const p = S.p.slice(), i = S.h; p[i] = clamp(R((GY - y) / GH * 60) / 10, p[i - 1] + .1, p[i + 1] - .1); S.set(p); } },
      tick(S, dt) { S.dt = dt; S.sec = (S.sec + dt * .5) % 3.6; },
      back(P) { panel(P, 12, 14, 196, 108, '#34473f'); axes(P, GX, GY, GW + 6, 94); for (let i = 1; i <= 3; i++) P.r(X(i), GY - 1, 1, 3, '#dfe8d8'); P.r(0, 138, W, 14, INK).r(0, 139, W, 12, '#7d8088'); for (let x = 4; x < W; x += 16) P.r(x, 144, 9, 2, '#fff3c4'); for (const x of [20, 258]) { P.r(x, 122, 3, 17, INK).r(x - 5, 116, 13, 8, INK).r(x - 4, 117, 11, 6, '#c9d3de').ell(x + 3, 120, 2, 2, INK); } },
      draw(P, S, T) {
        const f = S.f, t = S.t0, v = f.v(t), ok = Math.abs(v - 120) < 5; dash(P, X(0), Y(0), X(3), Y(6), '#ffe27a', 1, 4, 3); curve(P, X(0), X(3), x => Y(f.s(clamp((x - GX) / GW * 3, 0, 2.999))), '#8fcf6a', 2); const x = X(t), y = Y(f.s(Math.min(2.999, t))), sl = v / 60 * (GH / 6) / (GW / 3), dx = Math.min(40, 40 / Math.hypot(1, sl)); P.line(x - dx, y + sl * dx, x + dx, y - sl * dx, ok ? '#ffffff' : '#ff8f7a', 2); for (let i = 1; i < 6; i++) ballAt(P, X(i / 2), Y(S.p[i]), 3, GOLD); ballAt(P, x, y, 4, RED); T(38, 22, '거리', 'lite'); T(X(3) - 6, GY + 6, '3분', 'lite'); T(X(1), GY + 6, '1분', 'lite'); T(X(2), GY + 6, '2분', 'lite'); T(110, 122 + 7, ok ? '접선이 점선과 나란해요!' : v > 120 ? '지금은 평균보다 빨라요' : '지금은 평균보다 느려요', ok ? 'gold' : 'lab');
        P.ell(246, 60, 31, 31, INK).ell(246, 60, 29, 29, '#fff6dc'); for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.2 - i / 8 * 1.4); P.r(246 + Math.cos(a) * 25 - 1, 60 - Math.sin(a) * 25 - 1, 2, 2, i > 3 ? RED : INK); } const a = Math.PI * (1.2 - clamp(v, 0, 240) / 240 * 1.4); P.line(246, 60, 246 + Math.cos(a) * 21, 60 - Math.sin(a) * 21, RED, 2); ballAt(P, 246, 60, 3, GOLD); T(246, 77, fx(v, 0) + 'km/h', 'num'); T(246, 20, '그 순간의 속도', 'tag'); T(246, 102, '평균 120km/h', 'gold');
        const c = S.sec < 3 ? 22 + f.s(Math.min(2.999, S.sec)) / 6 * 238 : 262, w = Math.floor(S.t * 12) % 2; P.r(c - 13, 136, 27, 9, INK).r(c - 12, 137, 25, 7, BLUE).r(c - 7, 130, 15, 7, INK).r(c - 6, 131, 6, 5, '#dff2f6').r(c + 1, 131, 6, 5, '#dff2f6').r(c - 12, 137, 25, 2, '#a4d6f2'); ballAt(P, c - 7, 146 - w * 0, 3, '#8d95a5'); ballAt(P, c + 7, 146, 3, '#8d95a5'); who(P, S, me(), 232, 160, { joy: S.step === 2 || ok, air: true }); who(P, S, 'panda', 272, 160, { flip: true, joy: ok, air: true }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('평균 속도', '6km ÷ 3분 = 시속 120km'), row(`t = ${fx(S.t0, 2)}분일 때`, '시속 ' + fx(S.f.v(S.t0), 0) + 'km'), row('첫 카메라 · 끝 카메라', `${fx(S.f.v(0), 0)} · ${fx(S.f.v(2.999), 0)}km`, 'dim')),
      end: () => ({ ok: 1, fact: '어떻게 운전하든 순간 속도가 평균 속도 120km 와 같아지는 때가 꼭 있어요', why: '늘 120 보다 느렸다면 3분 동안 6km 를 갈 수 없어요. 그러니 120 보다 빠른 때가 있었고, 느린 때와 빠른 때 사이에 딱 120 인 순간이 있지요. 그래프로 보면 처음과 끝을 이은 직선과 나란한 접선이 반드시 있다는 뜻이에요. 구간 단속은 이 정리 덕분에 속일 수 없답니다.', key: '평균값 정리: {f(b) − f(a)/b − a} = f′(c) 인 c 가 a 와 b 사이에 적어도 하나 있다' })
    });
  }
})();
