/* 기하 · 경제 수학 · 미적분Ⅱ · 인공지능 수학 섬의 체험 (2022 개정 교육과정). 쓰는 법은 js/labs.js 맨 위 */
(() => {
  const LAB = window.LAB, SFX = window.SFX, K = LAB.kit, { hash, noise, mix, dk, lt, W, H, R, TAU, INK, CR, WOOD, WD, RED, GOLD, BLUE, ORG, LEAF, G, clamp, lerp, fx, num, row, list, box, wood, ballAt, cloud, flower, tree, flag, who, me, burst, bits, PARTY, panel, paper, dash, curve, axes, acorn, star, arrow, land, neg, sg, rnd, near, inBox } = K;
  const pick = (S, k) => { if (!S.g[k]) { S.g[k] = 1; return true; } return false; };

  /* ═══ 속삭이는 방: 타원의 초점 [12기하01-02] ═══ */
  {
    const U = 11, CX = 144, CY = 82, A = 10, B = 6, X = x => CX + x * U, Y = y => CY - y * U, N = 24, SP = 9;
    const hit = (x, y, dx, dy) => { const a = dx * dx / 100 + dy * dy / 36, b = 2 * (x * dx / 100 + y * dy / 36), c = x * x / 100 + y * y / 36 - 1; return (-b + Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a); };
    const ray = (x, i) => { const t = (i + .5) / N * TAU, dx = Math.cos(t), dy = Math.sin(t), d = hit(x, 0, dx, dy), qx = x + dx * d, qy = dy * d; let nx = qx / 100, ny = qy / 36; const l = Math.hypot(nx, ny); nx /= l; ny /= l; const k = 2 * (dx * nx + dy * ny), ex = dx - k * nx, ey = dy - k * ny, d2 = hit(qx + ex * .01, qy + ey * .01, ex, ey); return { dx, dy, d, qx, qy, ex, ey, d2 }; };
    LAB.def('whisper', {
      btn: '속삭여 보기', host: 'hedgehog', ground: { none: true },
      ask: { q: '벽이 타원 모양인 방이에요. 한 친구가 타원의 초점에 서서 아주 작게 속삭이면, 벽에 부딪혀 돌아온 소리는 어디에서 가장 잘 들릴까요?', c: ['방 한가운데', '속삭인 친구 바로 옆', '반대쪽 초점'] },
      todo: '두 친구의 자리를 옮기며 속삭여 보세요. 벽을 누르면 소리가 지나온 길의 길이도 잴 수 있어요.',
      init(S) { S.a = -4; S.b = 2; S.k = 0; S.g = {}; S.best = 0; S.pts = []; S.rays = []; S.heard = null; S.say = () => { S.rays = Array.from({ length: N }, (_, i) => ray(S.a, i)); S.heard = null; S.k = .001; S.n = S.rays.filter(r => { const px = S.b - r.qx, py = -r.qy, t = px * r.ex + py * r.ey; return t > 0 && t < r.d2 && Math.hypot(px - r.ex * t, py - r.ey * t) < .45; }).length; SFX.play('slide'); }; },
      goals: S => [['소리 24줄기를 모두 모으기', S.best, 24], ['초점 두 곳과 벽을 잇는 길의 길이 재기', S.pts.length, 3]],
      ctl: S => [{ range: '속삭이는 친구 자리', min: -9, max: 9, step: 1, get: () => S.a, set: v => { S.a = v; S.k = 0; S.heard = null; }, fmt: v => neg(v), off: () => S.k > 0 }, { range: '듣는 친구 자리', min: -9, max: 9, step: 1, get: () => S.b, set: v => { S.b = v; S.k = 0; S.heard = null; }, fmt: v => neg(v), off: () => S.k > 0 }, { btn: '속삭이기', main: true, run: () => S.say(), off: () => S.k > 0 || S.a === S.b }],
      hot: (S, x, y) => Math.abs(Math.hypot((x - CX) / U / 10, (CY - y) / U / 6) - 1) < .16 || near(x, y, X(S.a), Y(0) - 10, 14) || near(x, y, X(S.b), Y(0) - 10, 14),
      drag(S, x, y, first) {
        if (first) { const r = Math.hypot((x - CX) / U / 10, (CY - y) / U / 6); S.h = S.k ? '' : near(x, y, X(S.a), Y(0) - 10, 16) ? 'a' : near(x, y, X(S.b), Y(0) - 10, 16) ? 'b' : ''; if (!S.h) { if (Math.abs(r - 1) > .2) return false; const t = Math.atan2((CY - y) / 6, (x - CX) / 10), p = [10 * Math.cos(t), 6 * Math.sin(t)]; S.p = p; if (!S.pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 2.4)) { S.pts.push(p); SFX.play('acorn'); } else SFX.play('click'); return false; } }
        const v = clamp(R((x - CX) / U), -9, 9); if (v !== S[S.h] && v !== S[S.h === 'a' ? 'b' : 'a']) { S[S.h] = v; S.heard = null; SFX.play('click'); }
      },
      tick(S, dt) { S.dt = dt; if (!S.k) return; const o = S.k; S.k += dt * SP; if (o < 26 && S.k >= 26) { S.k = 0; S.heard = S.n; S.best = Math.max(S.best, S.n); if (S.n === N) { SFX.play('right'); burst(S, X(S.b), Y(0) - 20, 26, PARTY); } else SFX.play(S.n > 5 ? 'acorn' : 'land'); } },
      back(P) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) { const n = noise(x / 14, y / 10, 3); P.r(x, y, 2, 1, n > .6 ? '#b0d488' : n < .3 ? '#8fbe68' : '#9dca76'); } for (let i = 0; i < 26; i++) flower(P, hash(i, 1, 9) * W, 8 + hash(i, 2, 9) * 150, PARTY[i % 4]);
        const rx = A * U, ry = B * U; P.ell(CX + 3, CY + 7, rx + 10, ry + 8, 'rgba(58,60,40,.25)').ell(CX, CY + 4, rx + 8, ry + 7, INK).ell(CX, CY + 3, rx + 7, ry + 6, '#c7a383').ell(CX, CY - 2, rx + 7, ry + 6, '#efdcc0').ell(CX, CY - 2, rx + 5, ry + 4, '#fff2da').ell(CX, CY, rx + 1, ry + 1, INK);
        for (let y = -ry; y <= ry; y++) { const w = rx * Math.sqrt(1 - y * y / ry / ry); for (let x = -R(w); x <= w; x++) { const q = ((R(x + 400) / 12 | 0) + (R(y + 400) / 12 | 0)) % 2; P.p(CX + x, CY + y, y < -ry * Math.sqrt(Math.max(0, 1 - x * x / rx / rx)) + 7 ? '#c79f7f' : q ? '#f3e3c6' : '#ead5b2'); } }
        for (const s of [-8, 8]) P.ring(X(s), Y(0), 6, 6, '#d98a6c').ring(X(s), Y(0), 5, 5, '#d98a6c').r(X(s) - 1, Y(0) - 1, 3, 3, '#d98a6c'); P.r(X(-10), Y(0), 1, 1, INK);
      },
      draw(P, S, T) {
        for (const p of S.pts) P.r(X(p[0]) - 1, Y(p[1]) - 1, 3, 3, BLUE); if (S.p) { const [x, y] = S.p, d1 = Math.hypot(x + 8, y), d2 = Math.hypot(x - 8, y); P.line(X(-8), Y(0), X(x), Y(y), RED, 2).line(X(8), Y(0), X(x), Y(y), BLUE, 2); ballAt(P, X(x), Y(y), 3, GOLD); T(144, 14, `${fx(d1, 1)} + ${fx(d2, 1)} = ${fx(d1 + d2, 1)}m`, 'gold'); }
        if (S.k) for (const r of S.rays) for (let j = 0; j < 9; j++) { const s = S.k - j * .22; if (s < 0 || s > r.d + r.d2) continue; const u = s < r.d ? [S.a + r.dx * s, r.dy * s] : [r.qx + r.ex * (s - r.d), r.qy + r.ey * (s - r.d)]; P.r(X(u[0]) - (j ? 0 : 1), Y(u[1]) - (j ? 0 : 1), j ? 1 : 3, j ? 1 : 3, j ? '#f2a07c' : RED); }
        T(X(-8), Y(0) + 14, '초점', 'lab'); T(X(8), Y(0) + 14, '초점', 'lab'); const L = [[S.a, 1], [S.b, 0]].sort((p, q) => p[0] - q[0]); for (const [x, m] of L) who(P, S, m ? me() : 'hedgehog', X(x), Y(0) + 3, { flip: m ? S.b < S.a : S.b > S.a, joy: S.step === 2 || (!m && S.heard > 15), still: S.k > 0 });
        if (S.heard != null) T(X(S.b), Y(0) - 56, S.heard === N ? '또렷하게 들려요!' : S.heard > 5 ? '조금 들려요' : '잘 안 들려요', S.heard === N ? 'gold' : 'lab'); bits(P, S, S.dt || 0);
      },
      read: S => list(row('들린 소리', S.heard == null ? '–' : S.heard + ' / 24줄기'), row('두 친구 자리', `${neg(S.a)} , ${neg(S.b)}`), row('초점의 자리', '(−8, 0), (8, 0)', 'dim'), row('타원', 'x²/100 + y²/36 = 1', 'dim')),
      end: () => ({ ok: 2, fact: '두 친구가 두 초점에 서면 24줄기가 모두 모여요', why: '타원은 두 초점에서 거리의 합이 일정한 점들의 모임이에요. 이 방에서는 벽의 어디를 거쳐도 길의 길이가 늘 20m. 한 초점에서 나간 소리는 벽에서 튕겨 모두 반대쪽 초점으로 가고, 길이가 같으니 동시에 도착해서 크게 들려요.', key: '타원 {x²/a²} + {y²/b²} = 1 (a > b > 0) — 초점 (±c, 0), c² = a² − b², 거리의 합 2a' })
    });
  }

  /* ═══ 그림자 정원: 정사영의 넓이 [12기하02-03] ═══ */
  {
    const u = 5.4, OX = 122, OY = 78, pr = (p, q, z) => [OX + (p - q) * u, OY + (p + q) * u * .5 - z * u * 1.08], SH = { sq: [[-5, 0], [5, 0], [5, 10], [-5, 10]], tri: [[-6.3, 0], [6.3, 0], [0, 15.87]], disc: Array.from({ length: 28 }, (_, i) => [5.64 * Math.cos(i / 28 * TAU), 5.64 + 5.64 * Math.sin(i / 28 * TAU)]) }, NM = { sq: '네모', tri: '세모', disc: '동그라미' }, rad = d => d * Math.PI / 180;
    const GX = 214, GY = 116, X = d => GX + d * .68, Y = s => GY - s * .84;
    LAB.def('shadow', {
      btn: '판 기울이기', host: 'hedgehog',
      ask: { q: '넓이가 100 인 판을 바닥과 60°가 되게 기울였어요. 해가 바로 위에 있을 때, 바닥에 생기는 그림자의 넓이는 얼마일까요?', c: ['약 33 (60° 는 90° 의 2/3 이니까)', '50', '약 87'] },
      todo: '판을 기울이고 그림자의 넓이를 재 보세요. 판의 모양을 바꾸면 어떻게 될까요?',
      init(S) { S.d = 15; S.v = 15; S.s = 'sq'; S.pts = {}; S.f = new Set(); },
      goals: S => [['네모 판의 그림자를 여러 각도에서 재기', Object.keys(S.pts).filter(k => k.startsWith('sq')).length, 5], ['다른 모양으로 60°에서 재기', ['tri60', 'disc60'].filter(k => S.pts[k] != null).length, 2]],
      ctl: S => [{ range: '바닥과 이루는 각 θ', min: 0, max: 90, step: 15, get: () => S.d, set: v => { S.d = v; }, fmt: v => v + '°' }, ...Object.keys(NM).map(k => ({ btn: NM[k], on: () => S.s === k, run: () => { S.s = k; SFX.play('click'); } })), { btn: '그림자 재기', main: true, run: () => { S.pts[S.s + S.d] = 100 * Math.cos(rad(S.d)); S.flash = 1; SFX.play('acorn'); }, off: () => S.pts[S.s + S.d] != null || Math.abs(S.v - S.d) > 1 }],
      tick(S, dt) { S.dt = dt; S.v = lerp(S.v, S.d, Math.min(1, dt * 7)); S.flash = Math.max(0, (S.flash || 0) - dt); },
      back(P) {
        const f = (a, c) => P.poly(a.map(q => pr(...q)), c); f([[-9, -2, -1.4], [9, -2, -1.4], [9, 17.5, -1.4], [-9, 17.5, -1.4]], INK); f([[-8.6, -1.6, -.6], [8.6, -1.6, -.6], [8.6, 17, -.6], [-8.6, 17, -.6]], '#b98a5e'); f([[-8.6, -1.6, 0], [8.6, -1.6, 0], [8.6, 17, 0], [-8.6, 17, 0]], '#cde79a'); for (let i = -8; i <= 8; i++) for (let j = -1; j < 17; j++) if ((i + j + 40) % 2) f([[i, j, 0], [i + 1, j, 0], [i + 1, j + 1, 0], [i, j + 1, 0]], '#bddc88');
        panel(P, 208, 20, 72, 106, '#34473f'); axes(P, GX, GY, 64, 90);
      },
      draw(P, S, T) {
        const t = rad(S.v), c = Math.cos(t), s = Math.sin(t), pts = SH[S.s], sun = 12 + Math.sin(S.t) * 1.5; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + S.t * .3; P.line(OX - 27 + Math.cos(a) * 14, sun + Math.sin(a) * 14, OX - 27 + Math.cos(a) * 18, sun + Math.sin(a) * 18, '#ffd84a', 2); } P.ell(OX - 27, sun, 11, 11, INK).ell(OX - 27, sun, 10, 10, '#ffcf3f').ell(OX - 29, sun - 2, 6, 6, '#ffe88a');
        const sh = pts.map(([p, q]) => pr(p, q * c, 0)), bd = pts.map(([p, q]) => pr(p, q * c, q * s)); P.poly(sh, S.flash ? '#e08a5a' : '#6f8f55'); const n = pts.length; for (let i = 0; i < n; i += S.s === 'disc' ? 7 : 1) dash(P, bd[i][0], bd[i][1], sh[i][0], sh[i][1], '#fff6c4', 1, 2, 3, S.t * 14);
        const m = pr(0, 0, 0); void m; P.poly(bd, '#f0a04a'); const e = pts.map(([p, q]) => pr(p * .86, (q - 5) * .86 + 5, 0) && pr(p * .84, ((q - 5) * .84 + 5) * c, ((q - 5) * .84 + 5) * s)); P.poly(e, '#ffc983'); for (let i = 0; i < n; i++) { const a = bd[i], b = bd[(i + 1) % n]; P.line(a[0], a[1], b[0], b[1], INK, 1); }
        const h0 = pr(-7, 0, 0), h1 = pr(7, 0, 0); P.line(h0[0], h0[1], h1[0], h1[1], INK, 3).line(h0[0], h0[1], h1[0], h1[1], '#8d95a5', 1); if (S.d > 10) { const a = pr(S.s === 'sq' ? 5 : 0, 0, 0); void a; const o = pr(7, 0, 0); for (let i = 0; i <= 12; i++) { const w = t * i / 12, q = pr(7, 3.6 * Math.cos(w), 3.6 * Math.sin(w)); P.r(q[0], q[1], 1, 1, RED); } const l1 = pr(7, 4.6, 0), l2 = pr(7, 4.6 * c, 4.6 * s); P.line(o[0], o[1], l1[0], l1[1], RED).line(o[0], o[1], l2[0], l2[1], RED); T(l1[0] + 17, l1[1] - 4, S.d + '°', 'red'); }
        const A = 100 * Math.cos(rad(S.d)), q = pr(0, 16, 0); T(q[0] + 22, q[1] - 12, S.pts[S.s + S.d] != null ? `그림자 ${fx(A, 0)}` : '그림자 ?', 'gold'); T(172, 12, `${NM[S.s]} 판의 넓이 100`, 'tag');
        if (Object.keys(S.pts).length > 4) curve(P, X(0), X(90), x => Y(100 * Math.cos(rad((x - GX) / .68))), 'rgba(255,243,196,.6)', 1); for (const [k, v] of Object.entries(S.pts)) { const d = +k.replace(/\D/g, ''); ballAt(P, X(d), Y(v), k.startsWith('sq') ? 2 : 3, k.startsWith('sq') ? GOLD : k[0] === 't' ? RED : BLUE); } T(X(45), GY + 6, '45°', 'lite'); T(X(88), GY + 6, '90°', 'lite'); T(GX + 14, 26, '넓이', 'lite');
        who(P, S, me(), 14, 157, { joy: S.step === 2 || S.flash > .4 }); who(P, S, 'hedgehog', 196, 157, { flip: true, joy: S.step === 2 }); bits(P, S, S.dt || 0);
      },
      read: S => { const c = Math.cos(rad(S.d)); return list(row('판의 넓이 S', '100'), row('cos ' + S.d + '°', fx(c, 3)), row('그림자의 넓이', S.pts[S.s + S.d] != null ? '100 × ' + fx(c, 3) + ' = ' + fx(100 * c, 1) : '재어 보세요')); },
      end: () => ({ ok: 1, fact: '60° 로 기울이면 cos 60° = 0.5 라서 그림자는 50', why: '판을 기울이면 기울인 방향의 길이만 cos θ 배로 줄어들고, 돌쩌귀 방향의 길이는 그대로예요. 그래서 넓이는 cos θ 배가 되지요. 어떤 모양이든 가느다란 네모로 잘게 자르면 하나하나가 cos θ 배가 되니, 모양이 달라도 결과가 같아요.', key: '넓이가 S 인 도형과 정사영이 이루는 각이 θ 일 때 S′ = S cos θ' })
    });
  }

  /* ═══ 벡터 나룻배: 벡터의 덧셈 [12기하03-01] [12기하03-02] ═══ */
  {
    const U = 2.2, X0 = 144, Y0 = 130, X = m => X0 + m * U, Y = m => Y0 - m * U, VU = 9;
    LAB.def('ferry', {
      btn: '강 건너기', host: 'hedgehog', ground: { none: true },
      ask: { q: '강물은 오른쪽으로 1초에 3m 씩 흐르고, 배는 1초에 5m 씩 나아가요. 똑바로 맞은편에 있는 나루에 곧장 닿으려면 뱃머리를 어디로 돌려야 할까요?', c: ['맞은편 나루를 똑바로 본다', '물살을 거슬러 왼쪽으로 튼다', '물살을 따라 오른쪽으로 튼다'] },
      todo: '빨간 화살표(배의 벡터)를 돌려 놓고 출발해 보세요. 노란 화살표가 배가 실제로 움직이는 방향이에요.',
      init(S) { S.a = 0; S.w = 3; S.k = -1; S.g = {}; S.x = 0; S.y = 0; S.tr = []; S.b = a => Math.sqrt(25 - a * a); S.put = a => { a = clamp(a, -5, 5); if (a === S.a) return; S.a = a; S.k = -1; S.x = S.y = 0; S.msg = ''; SFX.play('click'); }; },
      goals: S => [['뱃머리를 똑바로 하고 건너 보기', S.g.s || 0, 1], ['맞은편 나루에 닿기', S.g.a || 0, 1], ['물살이 4m 일 때도 맞은편에 닿기', S.g.b || 0, 1]],
      ctl: S => [{ range: '뱃머리의 가로 방향', min: -5, max: 5, step: 1, get: () => S.a, set: S.put, fmt: v => `(${neg(v)}, ${num(R(S.b(v) * 100) / 100)})`, off: () => S.k >= 0 }, { btn: '출발', main: true, run: () => { S.x = S.y = 0; S.k = 0; S.tr = []; S.msg = ''; SFX.play('slide'); }, off: () => S.k >= 0 }, { btn: () => `물살 ${S.w}m → ${7 - S.w}m`, run: () => { S.w = 7 - S.w; S.x = S.y = 0; S.tr = []; S.msg = ''; }, off: () => S.k >= 0 }],
      hot: (S, x, y) => S.k < 0 && near(x, y, X0 + S.a * VU, Y0 - S.b(S.a) * VU, 9), drag(S, x, y, first) { if (S.k >= 0) return false; const a = X0 + S.a * VU, b = Y0 - S.b(S.a) * VU; if (first && !near(x, y, a, b, 16)) return false; const l = Math.hypot(x - X0, Y0 - y) || 1; S.put(R((x - X0) / l * 5)); },
      tick(S, dt) {
        S.dt = dt; if (S.k < 0) return; const d = dt * 3; S.k += d; S.x += (S.a + S.w) * d; S.y += S.b(S.a) * d; if (!S.tr.length || Math.hypot(S.x - S.tr[S.tr.length - 1][0], S.y - S.tr[S.tr.length - 1][1]) > 2) S.tr.push([S.x, S.y]);
        if (S.y >= 40) { S.y = 40; const t = 40 / S.b(S.a); S.x = (S.a + S.w) * t; S.k = -1; if (S.a === 0) S.g.s = 1; if (Math.abs(S.x) < .1) { S.g[S.w === 3 ? 'a' : 'b'] = 1; S.msg = `딱 맞은편! ${fx(t, 1)}초`; S.good = true; SFX.play('right'); burst(S, X(0), Y(40), 26, PARTY); } else { S.good = false; S.msg = `${S.x > 0 ? '오른쪽' : '왼쪽'}으로 ${fx(Math.abs(S.x), 0)}m 빗나갔어요`; SFX.play('land'); } }
        else if (Math.abs(S.x) > 62) { S.k = -1; S.good = false; S.msg = '멀리 떠내려갔어요'; SFX.play('wrong'); }
      },
      back(P) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) { const n = noise(x / 20, y / 7, 3), t = 40 + noise(x / 9, 1, 4) * 5, b = 134 + noise(x / 8, 2, 4) * 5; let c; if (y < t) c = n > .55 ? '#b0d488' : '#9dca76'; else if (y < t + 3) c = '#c79a63'; else if (y > b) c = y < b + 3 ? '#e6cf92' : n > .55 ? '#b0d488' : '#9dca76'; else c = n > .62 ? '#6fc0d6' : n < .32 ? '#4f9fbf' : '#5db0cb'; P.r(x, y, 2, 1, c); }
        for (const x of [18, 60, 226, 270]) tree(P, x, 34, LAB.leaf, 9); for (const [x, y] of [[X0, 41], [X0, 139]]) { P.r(x - 15, y - 5, 31, 9, INK); for (let i = 0; i < 6; i++) P.r(x - 14 + i * 5, y - 4, 4, 7, i % 2 ? '#c98f5c' : '#b87a42'); } flag(P, X0 + 12, 36, RED, 1); for (let i = 0; i < 12; i++) flower(P, hash(i, 1, 9) * W, 14 + hash(i, 2, 9) * 20, PARTY[i % 4]);
      },
      draw(P, S, T) {
        for (let i = 0; i < 26; i++) { const x = (hash(i, 1, 7) * 330 + S.t * S.w * 7) % 330 - 20, y = 52 + hash(i, 2, 7) * 76; P.r(x, y, 9, 1, '#a9e0ec').r(x + 3, y + 1, 9, 1, '#a9e0ec'); }
        dash(P, X0, 132, X0, 48, 'rgba(255,255,255,.7)', 1, 3, 4); for (const [x, y] of S.tr) P.r(X(x), Y(y), 2, 2, '#fff3b0');
        const x = X(S.x), y = Y(S.y), a = S.a * VU, b = S.b(S.a) * VU, w = S.w * VU, on = S.k < 0 && !S.msg;
        P.ell(x, y + 4, 16, 4, '#cdeef4').poly([[x - 15, y - 5], [x + 15, y - 5], [x + 9, y + 5], [x - 9, y + 5]], INK).poly([[x - 13, y - 4], [x + 13, y - 4], [x + 8, y + 3], [x - 8, y + 3]], '#c98f5c'); if (!on) who(P, S, me(), x, y - 1, { air: true, still: true, joy: S.good && S.msg }); P.r(x - 13, y - 4, 27, 2, '#e8bc8a');
        if (on) { dash(P, x + a, y - b, x + a + w, y - b, '#bfe6f5', 1, 2, 2); dash(P, x + w, y, x + w + a, y - b, '#f7b5a6', 1, 2, 2); arrow(P, x, y, x + w, y, BLUE); arrow(P, x, y, x + a, y - b, RED); arrow(P, x, y, x + a + w, y - b, GOLD, 3); T(x + w + 14, y + 6, '물살', 'blue'); T(x + a - 16, y - b - 6, '배', 'red'); T(x + a + w + 24, y - b - 8, '실제', 'gold'); } else if (!S.msg) arrow(P, x, y - 12, x + (S.a + S.w) * 5, y - 12 - S.b(S.a) * 5, GOLD, 3);
        who(P, S, 'hedgehog', X0 - 24, 41, { joy: S.good && S.msg }); if (on) who(P, S, me(), X0 - 30, 154, {}); if (S.msg) T(144, 88, S.msg, S.good ? 'gold' : 'red'); T(60, 12, `강의 폭 40m · 물살 ${S.w}m`, 'tag'); bits(P, S, S.dt || 0);
      },
      read: S => { const b = S.b(S.a), B = num(R(b * 100) / 100); return list(row('배의 벡터', `(${neg(S.a)}, ${B})`), row('물살의 벡터', `(${S.w}, 0)`), row('더한 벡터', `(${neg(S.a + S.w)}, ${B})`), row('건너는 데 걸리는 시간', b ? `40 ÷ ${B} = ${fx(40 / b, 1)}초` : '못 건너요', 'dim')); },
      end: () => ({ ok: 1, fact: '배의 벡터 (−3, 4) + 물살 (3, 0) = (0, 4) — 곧장 건너가요', why: '배가 실제로 움직이는 방향은 두 벡터를 더한 것이에요. 가로 성분의 합이 0 이 되어야 똑바로 건너니, 뱃머리를 왼쪽으로 3 만큼 틀어야 하지요. 배의 빠르기가 5 라서 앞으로 가는 성분은 √(5² − 3²) = 4 가 돼요.', key: '벡터의 덧셈: (a₁, a₂) + (b₁, b₂) = (a₁ + b₁, a₂ + b₂)' })
    });
  }

  /* ═══ 과일 장터: 수요·공급과 균형가격, 세금 [12경수02-04] [12경수02-05] ═══ */
  {
    const GX = 178, GY = 114, X = q => GX + q * 1.62, Y = p => GY - p * 7.6, D = p => 60 - 4 * p, SS = (p, t) => 6 * Math.max(0, p - t), FR = ['rabbit', 'cat', 'fox', 'bear', 'frog', 'penguin'];
    const fruit = (P, x, y, r = 3) => P.ell(x, y, r + 1, r + 1, INK).ell(x, y, r, r, '#f2934e').ell(x - 1, y - 1, r * .5, r * .5, '#ffc48a').r(x, y - r - 1, 2, 1, LEAF);
    LAB.def('market', {
      btn: '귤 값 정하기', host: 'raccoon',
      ask: { q: '귤 장터에 값이 잘 맞아 모자라지도 남지도 않아요. 이제 귤 하나를 팔 때마다 파는 쪽이 세금 500원을 내야 한다면, 손님이 내는 값은 어떻게 될까요?', c: ['500원이 그대로 오른다', '오르지만 500원보다는 적게 오른다', '파는 쪽이 내는 세금이니 그대로다'] },
      todo: '값을 정하고 장을 열어 보세요. 사려는 귤과 팔려는 귤의 수가 똑같아지는 값을 찾아요.',
      init(S) { S.p = 3; S.t5 = 0; S.g = {}; S.k = 0; S.r = null; S.pts = {}; S.off = 0; S.go = () => { S.k = .001; S.r = null; SFX.play('open'); }; },
      goals: S => [['딱 맞는 값(균형가격) 찾기', S.g.a || 0, 1], ['값이 어긋난 장을 열어 보기', S.off, 2], ['세금이 있을 때의 균형가격 찾기', S.g.b || 0, 1]],
      ctl: S => [{ range: '귤 하나의 값', min: 1, max: 12, step: 1, get: () => S.p, set: v => { S.p = v; S.r = null; }, fmt: v => v * 100 + '원', off: () => S.k > 0 }, { btn: '장 열기', main: true, run: S.go, off: () => S.k > 0 || !!S.r }, { btn: () => S.t5 ? '세금 없애기' : '세금 500원 매기기', run: () => { S.t5 = S.t5 ? 0 : 5; S.r = null; SFX.play('click'); }, off: () => S.k > 0 || !S.g.a }],
      tick(S, dt) { S.dt = dt; if (!S.k) return; S.k += dt / 1.8; if (S.k >= 1) { S.k = 0; const d = Math.max(0, D(S.p)), s = SS(S.p, S.t5); S.r = [d, s]; S.pts[S.p + (S.t5 ? 't' : '')] = 1; if (d === s) { S.g[S.t5 ? 'b' : 'a'] = 1; SFX.play('right'); burst(S, 80, 90, 26, PARTY); } else { S.off++; SFX.play('land'); } } },
      back(P) { tree(P, 160, G - 3, LAB.leaf, 9); panel(P, 172, 14, 106, 112, '#34473f'); axes(P, GX, GY, 98, 96); for (let i = 1; i <= 5; i++) P.r(X(i * 10), GY - 1, 1, 3, '#dfe8d8'); for (let i = 2; i <= 12; i += 2) P.r(GX - 1, Y(i), 3, 1, '#dfe8d8'); P.r(22, 58, 4, 82, WD).r(126, 58, 4, 82, WD); },
      draw(P, S, T) {
        curve(P, X(4), X(56), x => { const p = (60 - (x - GX) / 1.62) / 4; return p < 12.3 ? Y(p) : null; }, '#7fc4ea', 2); curve(P, X(0), X(58), x => { const p = (x - GX) / 1.62 / 6; return p < 12.4 ? Y(p) : null; }, S.t5 ? 'rgba(242,147,78,.4)' : '#f2934e', S.t5 ? 1 : 2); if (S.t5) curve(P, X(0), X(46), x => Y((x - GX) / 1.62 / 6 + 5), '#f2934e', 2); T(X(51), Y(4.3), '사려는', 'lite'); T(X(52), Y(10.6), '팔려는', 'lite');
        const d = Math.max(0, D(S.p)), s = SS(S.p, S.t5), y = Y(S.p); dash(P, GX, y, GX + 98, y, '#ffe27a', 1, 3, 2); ballAt(P, X(d), y, 3, BLUE); ballAt(P, X(s), y, 3, ORG); if (S.g.a) P.ring(X(36), Y(6), 5, 5, '#fff3c4'); if (S.g.b) P.ring(X(24), Y(9), 5, 5, '#ffb0a0'); T(GX + 7, 20, '값', 'lite'); T(268, GY + 6, '귤의 수', 'lite'); if (S.t5 && S.r && d === s) { P.r(X(24) - 1, Y(9), 3, Y(4) - Y(9), RED); T(X(24) - 18, Y(6.5), '세금', 'red'); }
        for (let i = 0; i < 12; i++) P.r(16 + i * 10, 46, 10, 11, i % 2 ? CR : ORG).ell(21 + i * 10, 57, 5, 3, i % 2 ? CR : ORG); P.r(15, 45, 122, 1, INK); box(P, 18, 106, 116, 28, '#c98f5c', { t: 3 }); for (let b = 0; b < 4; b++) { const x = 34 + b * 28; P.r(x - 12, 100, 25, 9, INK).r(x - 11, 101, 23, 7, '#e8c48a'); }
        const left = S.r ? Math.max(0, s - d) : S.k ? Math.max(0, s - Math.min(s, d) * S.k) : s, n = R(left / 2.4); for (let i = 0; i < Math.min(28, n); i++) { const b = i % 4, j = Math.floor(i / 4); fruit(P, 34 + b * 28 - 7 + (j % 3) * 7, 99 - Math.floor(j / 3) * 6); }
        const un = R(Math.max(0, S.r ? d - s : S.k ? d - Math.min(s, d) * S.k : d) / 12); for (let i = 0; i < Math.min(5, un); i++) who(P, S, FR[i], 32 + i * 25, 158, { flip: true, joy: S.k > 0 }); who(P, S, 'raccoon', 150, 157, { flip: true, joy: S.r && d === s }); who(P, S, me(), 76, 104, { air: true, joy: S.step === 2 || S.k });
        T(76, 35, S.p * 100 + '원' + (S.t5 ? ' (세금 500원 포함)' : ''), 'tag'); if (S.r) T(76, 16, d === s ? '딱 맞아요!' : d > s ? `${d - s}개 모자라요` : `${s - d}개 남았어요`, d === s ? 'gold' : 'red'); bits(P, S, S.dt || 0);
      },
      read: S => list(row('사려는 귤', S.r ? S.r[0] + '개' : '장을 열어 보세요'), row('팔려는 귤', S.r ? S.r[1] + '개' : '–'), row('손님이 내는 값', S.p * 100 + '원'), row('파는 쪽이 갖는 값', Math.max(0, S.p - S.t5) * 100 + '원', 'dim')),
      end: () => ({ ok: 1, fact: '균형가격은 600원 → 900원. 세금은 500원인데 값은 300원만 올랐어요', why: '세금만큼 값을 다 올리면 사려는 사람이 줄어 귤이 남아요. 그래서 값은 조금만 오르고, 나머지는 파는 쪽이 떠안아요. 손님은 300원 더 내고 파는 쪽은 200원 덜 받아 500원을 나누어 내는 셈이에요. 사고파는 귤도 36개에서 24개로 줄지요.', key: '균형가격 — 수요 함수와 공급 함수의 그래프가 만나는 점. 세금은 공급 그래프를 위로 밀어 올린다' })
    });
  }

  /* ═══ 행렬 빵집: 역행렬과 연립일차방정식 [12경수03-02] [12경수03-03] ═══ */
  {
    const DAY = [[19, 13], [13, 10], [27, 19], [20, 15], [10, 8], [23, 16]], sol = ([f, e]) => [f - e, 3 * e - 2 * f];
    const bread = (P, x, y) => P.ell(x, y, 6, 4.4, INK).ell(x, y, 5, 3.4, '#d99a4e').ell(x - 1, y - 1, 3, 1.6, '#f5cf92').r(x - 3, y - 2, 1, 2, '#a8693c').r(x, y - 3, 1, 2, '#a8693c'), cookie = (P, x, y) => P.ell(x, y, 4.6, 4, INK).ell(x, y, 3.6, 3, '#e8c07c').r(x - 2, y - 1, 1, 1, '#6d4636').r(x + 1, y, 1, 1, '#6d4636').r(x, y - 2, 1, 1, '#6d4636');
    LAB.def('bakery', {
      btn: '빵 굽기', host: 'raccoon',
      ask: { q: '빵 하나에 밀가루 3컵·달걀 2개, 쿠키 하나에 밀가루 1컵·달걀 1개가 들어요. 날마다 다른 양의 재료가 와도 남김없이 구울 개수를 금방 알아내려면?', c: ['날마다 이것저것 넣어 보며 맞춘다', '역행렬을 한 번 구해 두고 재료 행렬에 곱한다', '밀가루와 달걀을 더해서 반으로 나눈다'] },
      todo: '첫날은 개수를 바꿔 가며 직접 맞춰 보세요. 그다음에는 역행렬 기계를 쓸 수 있어요.',
      init(S) { S.d = 0; S.x = 2; S.y = 2; S.hand = 0; S.fast = 0; S.zero = 0; S.k = 0; S.bad = 0; S.m = 0; S.need = () => [3 * S.x + S.y, 2 * S.x + S.y]; S.ok = () => { const n = S.need(), b = DAY[S.d]; return n[0] === b[0] && n[1] === b[1]; }; S.bake = () => { if (!S.ok()) return; S.k = .001; SFX.play('open'); }; },
      goals: S => [['첫날: 직접 맞춰 남김없이 굽기', S.hand, 1], ['역행렬 기계로 사흘 더 굽기', S.fast, 3], ['역행렬이 없는 조리법 살펴보기', S.zero, 1]],
      ctl: S => [{ range: '빵 x', min: 0, max: 9, step: 1, get: () => S.x, set: v => { S.x = v; S.m = 0; SFX.play('click'); }, fmt: v => v + '개', off: () => S.k > 0 || S.bad }, { range: '쿠키 y', min: 0, max: 9, step: 1, get: () => S.y, set: v => { S.y = v; S.m = 0; SFX.play('click'); }, fmt: v => v + '개', off: () => S.k > 0 || S.bad }, { btn: '굽기', main: true, run: S.bake, off: () => !S.ok() || S.k > 0 || S.bad }, { btn: '역행렬 기계', run: () => { [S.x, S.y] = sol(DAY[S.d]); S.m = 1; SFX.play('acorn'); }, off: () => !S.hand || S.k > 0 || S.m > 0 || S.bad }, { btn: () => S.bad ? '처음 조리법으로' : '쿠키에도 3컵·2개 넣기', run: () => { S.bad = S.bad ? 0 : 1; S.zero = 1; SFX.play(S.bad ? 'wrong' : 'click'); }, off: () => !S.hand || S.k > 0 }],
      tick(S, dt) { S.dt = dt; if (!S.k) return; S.k += dt / 1.6; if (S.k >= 1) { S.k = 0; if (!S.hand) S.hand = 1; else if (S.m) S.fast++; SFX.play('right'); burst(S, 60, 70, 24, PARTY); S.d = (S.d + 1) % DAY.length; S.m = 0; S.x = 2; S.y = 2; } },
      back(P) {
        for (let y = 0; y < 132; y++) for (let x = 0; x < W; x += 2) P.r(x, y, 2, 1, y > 104 ? (x % 16 < 2 || y % 12 === 0 ? '#e0b48a' : '#f0cda4') : (x + y) % 22 < 2 ? '#fbe6cc' : '#fdeeda'); P.r(0, 103, W, 2, '#c98f5c').r(0, 130, W, 3, '#a8744c');
        P.r(14, 34, 92, 98, INK).r(15, 35, 90, 96, '#c96f57'); for (let j = 0; j < 12; j++) for (let i = 0; i < 6; i++) P.r(15 + i * 16 - (j % 2) * 8 + 8, 35 + j * 8, 1, 7, '#a9523f').r(15, 42 + j * 8, 90, 1, '#a9523f'); P.ell(60, 84, 34, 26, INK).r(26, 84, 69, 30, INK).ell(60, 84, 32, 24, '#5b3426').r(28, 84, 65, 28, '#5b3426'); P.r(20, 112, 80, 5, INK).r(21, 113, 78, 3, '#e9dcc8').r(44, 8, 32, 27, INK).r(45, 9, 30, 26, '#b85f49');
        wood(P, 118, 118, 162, 14);
      },
      draw(P, S, T) {
        const b = DAY[S.d], n = S.need(), glow = S.k ? 1 : .3 + Math.sin(S.t * 5) * .1; for (let i = 0; i < 12; i++) { const h = 4 + Math.abs(Math.sin(S.t * 6 + i * 1.9)) * 9 * (S.k ? 1.6 : 1); P.r(30 + i * 5, 111 - h, 4, h, i % 2 ? '#ff9a4a' : '#ffd24a'); } void glow;
        const up = S.k ? 0 : 0; for (let i = 0; i < S.x; i++) bread(P, 38 + (i % 4) * 14, 76 + Math.floor(i / 4) * 9 - up); for (let i = 0; i < S.y; i++) cookie(P, 38 + (i % 5) * 11, 95 + Math.floor(i / 5) * 8);
        const bar = (y, a, m, c, t) => { P.r(122, y, 78, 13, INK).r(123, y + 1, 76, 11, '#fff8e6').r(123, y + 1, Math.min(1, a / 30) * 76, 11, a > m ? RED : c).r(123 + m / 30 * 76, y - 2, 2, 17, INK); T(161, y + 7, `${t} ${a} / ${m}`, ''); }; bar(82, S.bad ? 3 * (S.x + S.y) : n[0], b[0], '#e9d6b0', '밀가루'); bar(99, S.bad ? 2 * (S.x + S.y) : n[1], b[1], '#ffdf7e', '달걀');
        box(P, 206, 30, 74, 86, S.hand ? '#8fb9c9' : '#b9c3c8', { t: 4 }); P.r(214, 40, 58, 30, INK).r(215, 41, 56, 28, '#23383c'); const L = S.bad ? ['3', '3', '2', '2'] : ['1', '−1', '−2', '3']; if (S.hand) L.forEach((v, i) => T(229 + (i % 2) * 28, 49 + (i >> 1) * 13, v, 'lite')); else T(243, 55, '잠김', 'lite'); T(243, 22, S.bad ? 'A = (3 3 / 2 2)' : '역행렬 A⁻¹', 'tag'); if (S.hand) for (let i = 0; i < 3; i++) P.ell(222 + i * 20, 82, 5, 5, INK).ell(222 + i * 20, 82, 4, 4, S.m ? (Math.floor(S.t * 6 + i) % 3 ? LEAF : '#ffe27a') : '#dfe8e8'); T(243, 102, S.bad ? 'ad − bc = 0' : S.m ? `x = ${S.x}, y = ${S.y}` : S.hand ? '재료를 넣어요' : '첫날을 해내면 열려요', S.bad ? 'red' : 'lab');
        if (S.bad) for (let i = 0; i < 4; i++) { const k = (S.t * .7 + i / 4) % 1; P.ell(236 + i * 6, 28 - k * 20, 3 + k * 6, 3 + k * 5, 'rgba(120,120,130,' + fx(.7 - k * .6, 2) + ')'); }
        T(161, 16, `${S.d + 1}일째 재료`, 'tag'); for (let i = 0; i < Math.ceil(b[0] / 5); i++) { const x = 126 + i * 15; P.r(x, 40, 13, 17, INK).r(x + 1, 41, 11, 15, '#f7efdd').r(x + 1, 41, 11, 4, '#e0d2b4').r(x + 4, 48, 5, 4, '#d9a35c'); } for (let i = 0; i < b[1]; i++) P.ell(126 + (i % 10) * 8, 63 + Math.floor(i / 10) * 9, 3, 3.8, INK).ell(126 + (i % 10) * 8, 63 + Math.floor(i / 10) * 9, 2, 2.8, '#ffe9cf').r(125 + (i % 10) * 8, 61 + Math.floor(i / 10) * 9, 1, 2, '#ffffff'); T(161, 32, `밀가루 ${b[0]}컵 · 달걀 ${b[1]}개`, 'lab');
        who(P, S, me(), 111, 158, { joy: S.step === 2 || S.k }); who(P, S, 'raccoon', 260, 158, { flip: true, joy: S.k || S.m }); bits(P, S, S.dt || 0);
      },
      read: S => { const [f, e] = DAY[S.d]; return S.bad ? list(row('밀가루', '3x + 3y = ' + f), row('달걀', '2x + 2y = ' + e), row('ad − bc', '3×2 − 3×2 = 0'), row('역행렬', '없음 — 하나로 정할 수 없어요', 'dim')) : list(row('밀가루', `3x + y = ${S.need()[0]} (${f} 이어야)`), row('달걀', `2x + y = ${S.need()[1]} (${e} 이어야)`), row('x = 1×밀 − 1×달', S.hand ? `${f} − ${e} = ${f - e}` : '–', 'dim'), row('y = −2×밀 + 3×달', S.hand ? `−${2 * f} + ${3 * e} = ${3 * e - 2 * f}` : '–', 'dim')); },
      end: () => ({ ok: 1, fact: '역행렬 하나로 날마다 곧바로 답이 나와요. 첫날은 빵 6개, 쿠키 1개', why: '연립방정식을 행렬로 쓰면 AX = B 예요. 양쪽 왼쪽에 A⁻¹ 을 곱하면 X = A⁻¹B — 재료 B 만 바꿔 넣으면 되지요. 그런데 빵과 쿠키의 재료 비율이 똑같으면 ad − bc = 0 이라 역행렬이 없어요. 밀가루와 달걀이 같은 이야기를 두 번 하는 셈이라 개수를 하나로 정할 수 없거든요.', key: 'A = (a b / c d) 의 역행렬은 ad − bc ≠ 0 일 때 있고, AX = B 의 해는 X = A⁻¹B' })
    });
  }

  /* ═══ 레모네이드 가게: 이윤의 최대, 탄력성 [12경수04-03] [12경수04-04] ═══ */
  {
    const Q = p => 120 - 10 * p, PF = p => (p - 2) * Q(p), RV = p => p * Q(p), GX = 176, GY = 116, X = p => GX + (p - 2) * 9.4, Y = v => GY - v * .235, el = p => p / (12 - p);
    LAB.def('lemon', {
      btn: '레모네이드 팔기', host: 'raccoon',
      ask: { q: '레모네이드 한 잔을 만드는 데 200원이 들어요. 값을 100원 올릴 때마다 하루에 10잔씩 덜 팔려요. 가장 많이 남기려면 값을 어떻게 정해야 할까요?', c: ['되도록 싸게 해서 많이 판다', '되도록 비싸게 해서 한 잔마다 많이 남긴다', '이익의 도함수가 0 이 되는 값으로 정한다'] },
      todo: '값을 정하고 하루씩 팔아 보세요. 이익 그래프의 꼭대기를 찾아요.',
      init(S) { S.p = 4; S.k = 0; S.pts = []; S.sold = 0; S.cup = 0; },
      goals: S => [['값을 바꾸며 5일 팔아 보기', S.pts.length, 5], ['이익이 가장 큰 값 찾기', S.pts.includes(7) ? 1 : 0, 1], ['수입(판 돈)이 가장 큰 값도 찾기', S.pts.includes(6) ? 1 : 0, 1]],
      ctl: S => [{ range: '한 잔의 값', min: 3, max: 11, step: 1, get: () => S.p, set: v => { S.p = v; }, fmt: v => v * 100 + '원', off: () => S.k > 0 }, { btn: '하루 팔아 보기', main: true, run: () => { S.k = .001; S.sold = 0; SFX.play('open'); }, off: () => S.k > 0 || S.pts.includes(S.p) }],
      tick(S, dt) { S.dt = dt; if (!S.k) return; S.k += dt / 2; const n = Math.floor(Math.min(1, S.k) * Q(S.p)); if (Math.floor(n / 12) > Math.floor(S.sold / 12)) SFX.play('acorn'); S.sold = n; if (S.k >= 1) { S.k = 0; S.pts.push(S.p); SFX.play(S.p === 7 ? 'right' : 'land'); if (S.p === 7) burst(S, 80, 70, 26, PARTY); } },
      back(P) { tree(P, 10, G - 3, LAB.leaf, 9); panel(P, 170, 14, 108, 114, '#34473f'); axes(P, GX, GY, 100, 98); for (let i = 2; i <= 12; i++) P.r(X(i), GY - 1, 1, 3, '#dfe8d8'); P.r(30, 40, 4, 98, WD).r(126, 40, 4, 98, WD); },
      draw(P, S, T) {
        if (S.pts.length > 4) { curve(P, X(2), X(12), x => Y(PF((x - GX) / 9.4 + 2)), 'rgba(255,226,122,.7)', 1); curve(P, X(2), X(12), x => Y(RV((x - GX) / 9.4 + 2)), 'rgba(127,196,234,.6)', 1); } for (const p of S.pts) { ballAt(P, X(p), Y(RV(p)), 2, BLUE); ballAt(P, X(p), Y(PF(p)), p === 7 ? 3 : 2, p === 7 ? RED : GOLD); }
        if (S.pts.includes(S.p)) { const m = 140 - 20 * S.p, x = X(S.p), y = Y(PF(S.p)), dx = 15, dy = m * .235 / 9.4 * dx; P.line(x - dx, y + dy, x + dx, y - dy, m > 0 ? '#d8ff7a' : m < 0 ? '#ff9f8a' : '#ffffff', 2); T(X(7), GY - 10, m > 0 ? '더 올려도 좋아요' : m < 0 ? '너무 비싸요' : '여기가 꼭대기!', m ? 'lab' : 'gold'); } for (const i of [3, 5, 7, 9, 11]) T(X(i), GY + 6, i * 100, 'lite'); T(X(9.6), 22, '판 돈', 'blue'); T(X(4.4) - 12, 22, '이익', 'gold');
        for (let i = 0; i < 12; i++) P.r(22 + i * 10, 34, 10, 12, i % 2 ? CR : '#ffd84a').ell(27 + i * 10, 46, 5, 3, i % 2 ? CR : '#ffd84a'); P.r(21, 33, 122, 1, INK); box(P, 24, 104, 112, 32, '#ffd970', { t: 3 }); P.ell(80, 120, 9, 8, INK).ell(80, 120, 8, 7, '#ffe95e').ell(80, 120, 5, 4.4, '#fff8b8'); for (let i = 0; i < 6; i++) P.line(80, 120, 80 + Math.cos(i / 6 * TAU) * 7, 120 + Math.sin(i / 6 * TAU) * 6, '#ffe95e');
        P.r(38, 82, 22, 23, INK).r(39, 83, 20, 21, '#e8f6f6').r(39, 88 + S.sold / 12, 20, 16 - S.sold / 12, '#ffe26a').r(42, 85, 2, 17, '#ffffff').r(60, 87, 5, 2, INK).r(63, 87, 2, 11, INK).r(60, 97, 5, 2, INK); for (let i = 0; i < 4; i++) { const x = 100 + i * 9; P.r(x - 3, 95, 7, 10, INK).r(x - 2, 96, 5, 8, '#ffe26a').r(x - 2, 96, 5, 2, '#ffffff').line(x, 95, x + 3, 88, RED); }
        const n = Math.ceil(Q(S.p) / 20), sp = S.k ? (S.t * 34) % 26 : 0; for (let i = 0; i < n; i++) who(P, S, ['rabbit', 'cat', 'fox', 'bear', 'frog'][(i + (S.k ? Math.floor(S.t * 34 / 26) : 0)) % 5], 24 + i * 26 - sp + (S.k ? 12 : 0), 158, { flip: false, joy: S.k > 0 }); who(P, S, me(), 80, 103, { air: true, joy: S.step === 2 || S.k }); who(P, S, 'raccoon', 162, 157, { flip: true, joy: S.p === 7 && S.pts.includes(7) });
        T(82, 22, `${S.p * 100}원 · ${S.k ? S.sold : S.pts.includes(S.p) ? Q(S.p) : '?'}잔`, 'tag'); bits(P, S, S.dt || 0);
      },
      read: S => { const p = S.p, on = S.pts.includes(p); return list(row('팔린 잔 수 120 − 10p', on ? Q(p) + '잔' : '팔아 보세요'), row('판 돈', on ? (RV(p) * 100).toLocaleString() + '원' : '–'), row('이익', on ? (PF(p) * 100).toLocaleString() + '원' : '–'), row('가격 탄력성', on ? fx(el(p)) + (el(p) < .999 ? ' (값을 올리면 수입 ↑)' : el(p) > 1.001 ? ' (값을 올리면 수입 ↓)' : ' (수입 최대)') : '–', 'dim')); },
      end: () => ({ ok: 2, fact: '한 잔 700원일 때 이익이 25,000원으로 가장 커요', why: '값을 p(백 원)라 하면 이익은 (p − 2)(120 − 10p). 미분하면 140 − 20p 이고, p = 7 에서 0 이 되면서 +에서 −로 바뀌니 가장 커요. 판 돈만 보면 600원이 가장 커요. 그 값에서 탄력성이 딱 1 이지요. 탄력성이 1 보다 작으면 값을 올릴수록, 크면 내릴수록 판 돈이 늘어요.', key: '이윤 = 수입 − 비용, 이윤의 도함수가 0 이 되는 곳에서 최대. 수요의 가격탄력성 = − {p/q} × {dq/dp}' })
    });
  }

  /* ═══ 통통 낙타: 등비급수 [12미적Ⅱ-01-04] [12미적Ⅱ-01-05] ═══ */
  {
    const GY = 126, X = m => 18 + m * 7.6, RS = [[.25, '1/4', 32 / 3], [.5, '1/2', 16], [.75, '3/4', 32], [1, '1', Infinity]];
    const camel = (P, x, y, f) => { const c = '#e0a860', d = '#b98044'; for (const [u, k] of [[-7, 0], [-3, 1], [5, 1], [9, 0]]) P.r(x + u - 1, y - 9, 4, 9 - (k === f ? 1 : 0), INK).r(x + u, y - 9, 2, 8 - (k === f ? 1 : 0), k ? c : d); P.ell(x + 1, y - 13, 11, 6, INK).ell(x + 1, y - 19, 6, 5, INK).ell(x + 1, y - 13, 10, 5, c).ell(x + 1, y - 18.5, 5, 4.4, c).ell(x, y - 20, 3, 2, lt(c, .35)).r(x - 4, y - 16, 11, 6, RED).r(x - 4, y - 12, 11, 1, GOLD); P.line(x + 10, y - 14, x + 15, y - 25, INK, 5).line(x + 10, y - 14, x + 15, y - 25, c, 3).ell(x + 18, y - 27, 5, 4, INK).ell(x + 18, y - 27, 4, 3, c).r(x + 19, y - 29, 2, 2, INK).r(x + 14, y - 33, 2, 4, INK).r(x + 21, y - 26, 2, 1, d); P.line(x - 10, y - 15, x - 13, y - 9, INK, 2); };
    LAB.def('camel', {
      btn: '낙타 뛰게 하기', host: 'fennec', ground: { none: true },
      ask: { q: '낙타가 처음에 8m 를 뛰고, 다음부터는 바로 앞에 뛴 거리의 반씩만 뛰어요. 이렇게 끝없이 뛰면 어디까지 갈까요?', c: ['끝없이 뛰니까 끝없이 멀리 간다', '16m 에 한없이 가까워진다', '12m 쯤에서 멈춘다'] },
      todo: '낙타를 뛰게 해 보세요. 돋보기로 보면 남은 거리도 보여요. 줄어드는 비율도 바꿔 보세요.',
      init(S) { S.i = 1; S.g = {}; S.set = i => { S.i = i; S.n = 0; S.s = 0; S.a = 8; S.k = 0; S.q = 0; S.hops = []; }; S.set(1); S.start = () => { if (S.k || S.s > 60) return; S.k = .001; S.from = S.s; SFX.play('jump'); }; },
      goals: S => [['반씩 줄여 10번 뛰기', Math.min(10, S.g[1] || 0), 10], ['3/4 씩 줄여 15번 뛰기', Math.min(15, S.g[2] || 0), 15], ['줄이지 않고 뛰면 어떻게 되는지 보기', S.g[3] >= 4 ? 1 : 0, 1]],
      ctl: S => [...RS.map(([, t], i) => ({ btn: '비율 {' + t + '}', on: () => S.i === i, run: () => { S.set(i); SFX.play('click'); } })), { btn: '한 번 뛰기', run: S.start, off: () => S.k > 0 || S.q > 0 || S.s > 36 }, { btn: '이어서 다섯 번', main: true, run: () => { S.q = 5; }, off: () => S.k > 0 || S.q > 0 || S.s > 36 }],
      tick(S, dt) {
        S.dt = dt; const r = RS[S.i][0]; if (S.k) { S.k += dt * (S.q ? 3.4 : 2.2); if (S.k >= 1) { S.k = 0; S.hops.push([S.s, S.a]); S.s += S.a; S.a *= r; S.n++; S.g[S.i] = Math.max(S.g[S.i] || 0, S.n); SFX.play('land'); if (S.q) S.q--; if (S.i === 1 && S.n === 10) SFX.play('right'); } } else if (S.q) { if (S.s > 36) S.q = 0; else S.start(); }
        S.x = S.k ? S.from + S.a * S.k : S.s; S.z = S.k ? Math.sin(S.k * Math.PI) * Math.min(30, 3 + S.a * 3.6) : 0;
      },
      back(P) { land(P, 'sand'); P.ell(252, 26, 12, 12, '#fff0b0').ell(252, 26, 9, 9, '#ffe27a'); for (let y = GY; y < 152; y++) P.r(0, y, W, 1, y < GY + 2 ? '#fbe8bc' : y % 9 < 2 ? '#e2b977' : '#eecb8e'); for (let m = 0; m <= 34; m += 2) P.r(X(m), GY + 6, 1, m % 8 ? 3 : 6, '#8a5f3c'); },
      draw(P, S, T) {
        const L = RS[S.i][2], r = RS[S.i][0]; for (let m = 0; m <= 32; m += 8) T(X(m), GY + 18, m + 'm', 'lab'); if (L < 40) { const x = X(L); P.ell(x + 8, GY + 1, 15, 4, '#5fb0cb').ell(x + 8, GY, 12, 2.6, '#a4dfe8').r(x, GY - 34, 2, 36, INK); for (const [a, b] of [[-14, 5], [14, 5], [-11, -4], [12, -4]]) P.line(x + 1, GY - 33, x + a, GY - 33 + b, '#4f8f45', 3); T(clamp(x, 20, 262), GY - 48, num(R(L * 100) / 100) + 'm', 'gold'); }
        for (const [s, a] of S.hops) { const n = 14; for (let i = 0; i <= n; i++) { const u = i / n; P.p(X(s + a * u), GY - Math.sin(u * Math.PI) * Math.min(30, 3 + a * 3.6), '#c98a4a'); } P.r(X(s + a) - 1, GY - 1, 3, 3, RED); } if (S.s < 40) camel(P, X(S.x) - (S.x > 1 ? 10 : 0), GY - S.z, S.k ? Math.floor(S.t * 10) % 2 : 9); else T(210, 100, '벌써 지평선 너머로…', 'red');
        if (S.n > 2 && L < 40) { /* 돋보기: 남은 거리 */ const cx = 62, cy = 52, z = 26, gap = L - S.s, w = gap * z / Math.max(gap * 1.25, 1e-9) * 1.9; P.line(cx + 24, cy + 24, cx + 40, cy + 40, INK, 6).line(cx + 24, cy + 24, cx + 40, cy + 40, '#b87a42', 3).ell(cx, cy, 33, 33, INK).ell(cx, cy, 31, 31, '#dff2ee').r(cx - 30, cy + 10, 61, 12, '#eecb8e').r(cx - 30, cy + 10, 61, 1, '#b98044').ring(cx, cy, 32, 32, GOLD); let s = S.s, a = S.a; const f = m => cx + 20 - (L - m) / gap * w; P.r(cx + 20, cy - 12, 2, 23, INK).poly([[cx + 21, cy - 12], [cx + 13, cy - 8], [cx + 21, cy - 5]], RED); for (let i = 0; i < 6; i++) { for (let j = 0; j <= 10; j++) { const u = j / 10; P.p(f(s + a * u), cy + 9 - Math.sin(u * Math.PI) * a / gap * w * .7, ORG); } P.r(f(s) - 1, cy + 9, 3, 3, RED); s += a; a *= r; } T(cx, cy + 27, `남은 거리 ${gap < .001 ? '0.001m 미만' : fx(gap, 3) + 'm'}`, 'lab'); T(cx, cy - 21, '돋보기', 'lab'); }
        T(160, 14, `${S.n}번 뛰어 ${S.s < 1000 ? fx(S.s, 3) : R(S.s)}m`, 'tag'); who(P, S, me(), 276, 158, { flip: true, joy: S.step === 2 }); who(P, S, 'fennec', 14, 158, { joy: S.k }); bits(P, S, S.dt || 0);
      },
      read: S => { const r = RS[S.i]; return list(row('이번에 뛸 거리', S.a < .001 ? '0.001m 미만' : num(R(S.a * 1000) / 1000) + 'm'), row('지금까지의 합', fx(S.s, 3) + 'm'), row('8 ÷ (1 − r)', r[2] < 99 ? num(R(r[2] * 100) / 100) + 'm' : '나눌 수 없어요 (r = 1)', 'dim'), row('끝없이 더하면', r[2] < 99 ? '수렴' : '발산')); },
      end: () => ({ ok: 1, fact: '반씩 줄이면 16m 에 한없이 가까워져요. 3/4 씩 줄이면 32m', why: '한 번 뛸 때마다 16m 까지 남은 거리가 정확히 반이 돼요. 남은 거리가 0 에 한없이 가까워지니 합은 16 으로 수렴하지요. 끝없이 더해도 유한한 값이 될 수 있어요! 하지만 줄어들지 않으면(r = 1) 합은 끝없이 커져요.', key: '등비급수 a + ar + ar² + … 은 |r| < 1 이면 {a/1 − r} 로 수렴 → {8/1 − 0.5} = 16' })
    });
  }

  /* ═══ 모래 진자 그림판: 매개변수로 나타낸 함수 [12미적Ⅱ-02-06] ═══ */
  {
    const CX = 96, CY = 78, A = 58, B = 48, TG = [[1, 2, 0], [1, 1, 1], [3, 2, 0], [2, 3, 1]], NM = ['누운 8자', '동그라미', '리본 매듭', '물결 왕관'], px = (q, t) => Math.sin(q[0] * t + (q[2] ? Math.PI / 2 : 0)), py = (q, t) => Math.sin(q[1] * t);
    LAB.def('sand', {
      btn: '모래로 그리기', host: 'fennec', ground: { none: true },
      ask: { q: '구멍 난 모래주머니가 흔들리며 그림을 그려요. 가로로 한 번 오가는 동안 세로로 두 번 오가면 어떤 무늬가 될까요?', c: ['비스듬한 곧은 줄', '동그라미', '옆으로 누운 8자'] },
      todo: '가로와 세로가 흔들리는 빠르기를 바꾸어 본보기와 같은 무늬를 그려 보세요. 잠깐 멈추면 그 자리의 접선도 보여요.',
      init(S) { S.q = [1, 1, 0]; S.u = 0; S.run = true; S.k = 0; S.stop = 0; S.done = 0; S.wait = 0; S.pts = []; S.wipe = () => { S.u = 0; S.pts = []; }; S.set = (i, v) => { if (S.q[i] === v) return; S.q = S.q.slice(); S.q[i] = v; S.wipe(); S.run = true; SFX.play('click'); }; },
      goals: S => [['본보기 무늬 그리기', S.done, 3], ['멈춰서 접선의 기울기 보기', S.stop, 3]],
      ctl: S => [{ range: '가로로 오가는 빠르기 a', min: 1, max: 4, step: 1, get: () => S.q[0], set: v => S.set(0, v), fmt: v => 'a = ' + v }, { range: '세로로 오가는 빠르기 b', min: 1, max: 4, step: 1, get: () => S.q[1], set: v => S.set(1, v), fmt: v => 'b = ' + v }, { btn: () => S.q[2] ? '가운데에서 출발' : '오른쪽 끝에서 출발', run: () => S.set(2, 1 - S.q[2]) }, { btn: () => S.run ? '멈추고 접선 보기' : '다시 흔들기', main: true, run: () => { S.run = !S.run; if (!S.run) S.stop++; SFX.play('click'); } }],
      tick(S, dt) {
        S.dt = dt; if (S.wait) { S.wait -= dt; if (S.wait <= 0) { S.wait = 0; S.k = (S.k + 1) % 4; S.wipe(); } return; } if (!S.run) return; const o = S.u; for (let i = 0; i < 6; i++) { S.u += dt * .17; if (S.u < TAU * 1.02) S.pts.push([px(S.q, S.u), py(S.q, S.u)]); }
        const t = TG[S.k]; if (o < TAU && S.u >= TAU && S.q.join() === t.join()) { S.done++; S.wait = 1.8; SFX.play('right'); burst(S, CX, 60, 30, PARTY); }
      },
      back(P) { land(P, 'sand', { near: true }); wood(P, CX - A - 16, CY - B - 16, A * 2 + 32, B * 2 + 32); P.r(CX - A - 9, CY - B - 9, A * 2 + 18, B * 2 + 18, INK).r(CX - A - 8, CY - B - 8, A * 2 + 16, B * 2 + 16, '#4b4a63'); for (let i = 0; i < 60; i++) P.p(CX - A - 6 + hash(i, 1, 3) * (A * 2 + 12), CY - B - 6 + hash(i, 2, 3) * (B * 2 + 12), '#5a5975'); P.r(CX - A, CY, A * 2, 1, '#62617f').r(CX, CY - B, 1, B * 2, '#62617f'); panel(P, 206, 22, 68, 58, '#4b4a63'); },
      draw(P, S, T) {
        const f = (q, cx, cy, a, b, c, w) => { let o = null; for (let i = 0; i <= 180; i++) { const t = i / 180 * TAU, x = cx + px(q, t) * a, y = cy - py(q, t) * b; if (o) P.line(o[0], o[1], x, y, c, w); o = [x, y]; } }; f(TG[S.k], 240, 51, 28, 23, '#ffe27a', 2); T(240, 12, `본보기: ${NM[S.k]}`, 'tag');
        for (let i = 0; i < S.pts.length; i++) { const [x, y] = S.pts[i], h = hash(i, 5, 3); P.r(CX + x * A - 1 + h, CY - y * B, 2, 2, h > .6 ? '#fff0c4' : h > .25 ? '#f2cf8c' : '#dcae62'); }
        const X = CX + px(S.q, S.u) * A, Y = CY - py(S.q, S.u) * B; if (!S.run) { const q = S.q, dx = q[0] * Math.cos(q[0] * S.u + (q[2] ? Math.PI / 2 : 0)) * A, dy = q[1] * Math.cos(q[1] * S.u) * B, l = Math.hypot(dx, dy) || 1; P.line(X - dx / l * 34, Y + dy / l * 34, X + dx / l * 34, Y - dy / l * 34, INK, 4).line(X - dx / l * 34, Y + dy / l * 34, X + dx / l * 34, Y - dy / l * 34, '#ff8f7a', 2); arrow(P, X, Y, X + dx * .3, Y, BLUE); arrow(P, X, Y, X, Y - dy * .3, LEAF); }
        P.line(CX, -4, X, Y - 14, '#7a5a48', 1).poly([[X - 7, Y - 15], [X + 7, Y - 15], [X + 1, Y - 2], [X - 1, Y - 2]], INK).poly([[X - 5, Y - 14], [X + 5, Y - 14], [X, Y - 4]], '#d98a4a').r(X - 7, Y - 17, 15, 3, INK).r(X - 6, Y - 16, 13, 1, '#f0bd84'); if (S.run) P.r(X, Y - 3, 1, 4, '#f2cf8c');
        const q = S.q; T(240, 100, `x = ${q[2] ? 'cos' : 'sin'} ${q[0] > 1 ? q[0] : ''}t`, 'blue'); T(240, 116, `y = sin ${q[1] > 1 ? q[1] : ''}t`, 'lab'); if (S.wait) T(CX, CY, '똑같아요!', 'gold'); who(P, S, me(), 220, 158, { joy: S.step === 2 || S.wait }); who(P, S, 'fennec', 262, 158, { flip: true, joy: S.wait }); bits(P, S, S.dt || 0);
      },
      read(S) { const q = S.q, dx = q[0] * Math.cos(q[0] * S.u + (q[2] ? Math.PI / 2 : 0)), dy = q[1] * Math.cos(q[1] * S.u); return list(row('가로 속도 {dx/dt}', S.run ? '…' : neg(fx(dx))), row('세로 속도 {dy/dt}', S.run ? '…' : neg(fx(dy))), row('접선의 기울기 {dy/dx}', S.run ? '멈춰 보세요' : Math.abs(dx) < .03 ? '세로로 서 있음' : neg(fx(dy / dx))), row('무늬', `가로 ${q[0]} : 세로 ${q[1]}`, 'dim')); },
      end: () => ({ ok: 2, fact: 'x = sin t, y = sin 2t 는 옆으로 누운 8자를 그려요', why: '가로 x 와 세로 y 를 모두 시각 t 로 나타낸 거예요. x 가 한 번 오가는 동안 y 는 두 번 오르내리니 고리가 두 개 생기지요. 이런 무늬는 y 를 x 의 식 하나로 쓰기 어렵지만, 어느 순간의 접선은 (세로 속도) ÷ (가로 속도) 로 바로 구할 수 있어요.', key: 'x = f(t), y = g(t) 일 때 {dy/dx} = {g′(t)/f′(t)} (f′(t) ≠ 0)' })
    });
  }

  /* ═══ 층층 피라미드: 정적분과 급수의 합, 입체의 부피 [12미적Ⅱ-03-04] [12미적Ⅱ-03-06] ═══ */
  {
    const NS = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32], out = n => 36 * (n + 1) * (2 * n + 1) / n / n, inn = n => 36 * (n - 1) * (2 * n - 1) / n / n;
    LAB.def('pyramid', {
      btn: '피라미드 쌓기', host: 'fennec', ground: { none: true },
      ask: { q: '밑면과 높이가 같은 사각뿔과 상자가 있어요. 상자에 모래를 가득 채우려면 사각뿔로 몇 번을 부어야 할까요?', c: ['두 번', '세 번', '네 번'] },
      todo: '피라미드를 얇은 판으로 쌓아 부피를 어림해 보세요. 판이 많을수록 매끈해져요. 모래도 부어 보세요.',
      init(S) { S.i = 1; S.v = 2; S.side = 1; S.seen = [new Set(), new Set([2])]; S.pour = 0; S.k = 0; S.n = () => NS[S.i]; },
      goals: S => [['바깥쪽 판으로 24층 넘게 쌓기', Math.max(...S.seen[1]) >= 24 ? 1 : 0, 1], ['안쪽 판으로 24층 넘게 쌓기', Math.max(0, ...S.seen[0]) >= 24 ? 1 : 0, 1], ['모래를 부어 상자 채우기', S.pour, 3]],
      ctl: S => [{ range: '층의 수 n', min: 0, max: 9, step: 1, get: () => S.i, set: v => { S.i = v; S.seen[S.side].add(NS[v]); SFX.play('click'); }, fmt: v => NS[v] + '층' }, { btn: '바깥쪽 판 (조금 크게)', on: () => S.side === 1, run: () => { S.side = 1; S.seen[1].add(S.n()); SFX.play('click'); } }, { btn: '안쪽 판 (조금 작게)', on: () => S.side === 0, run: () => { S.side = 0; S.seen[0].add(S.n()); SFX.play('click'); } }, { btn: '모래 붓기', main: true, run: () => { S.k = .001; SFX.play('slide'); }, off: () => S.k > 0 || S.pour > 2 }],
      tick(S, dt) { S.dt = dt; if (S.k) { S.k += dt / 1.7; if (S.k >= 1) { S.k = 0; S.pour++; SFX.play(S.pour === 3 ? 'right' : 'acorn'); if (S.pour === 3) burst(S, 226, 60, 28, PARTY); } } },
      back(P) { land(P, 'sand'); P.ell(258, 20, 11, 11, '#fff0b0').ell(258, 20, 8, 8, '#ffe27a'); for (let y = 126; y < 152; y++) P.r(0, y, W, 1, y % 9 < 2 ? '#e2b977' : '#eecb8e'); },
      draw(P, S, T) {
        const cube = (cx, by, w, h, c) => { const a = w / 2, q = a * .5; P.poly([[cx - a, by - q], [cx, by], [cx, by - h], [cx - a, by - q - h]], c).poly([[cx, by], [cx + a, by - q], [cx + a, by - q - h], [cx, by - h]], dk(c, .2)).poly([[cx - a, by - q - h], [cx, by - h], [cx + a, by - q - h], [cx, by - 2 * q - h]], lt(c, .32)); };
        const n = S.n(), CX = 84, BY = 137, Wd = 120, HH = 80; P.ell(CX + 8, BY - 24, 76, 30, 'rgba(120,80,40,.22)'); for (let k = n; k >= 1; k--) { const m = S.side ? k : k - 1; if (!m) continue; const w = Wd * m / n, h = HH / n, by = BY - (n - k) * h - (Wd - w) / 4; cube(CX, by, w, Math.max(1, h), k % 2 && n < 17 ? '#e8b768' : '#edc27a'); if (n < 13) { P.line(CX - w / 2, by - w / 4, CX, by, INK).line(CX, by, CX + w / 2, by - w / 4, INK).line(CX - w / 2, by - w / 4 - h, CX, by - h, '#fff0cc').line(CX, by - h, CX + w / 2, by - w / 4 - h, '#fff0cc'); } }
        const ap = [CX, BY - HH - Wd / 4], L = [CX - Wd / 2, BY - Wd / 4], F = [CX, BY], Q = [CX + Wd / 2, BY - Wd / 4]; for (const e of [L, F, Q]) dash(P, ap[0], ap[1], e[0], e[1], RED, 1, 3, 2); dash(P, L[0], L[1], F[0], F[1], RED, 1, 3, 2); dash(P, F[0], F[1], Q[0], Q[1], RED, 1, 3, 2);
        /* 오른쪽: 유리 상자에 모래 */ const x = 224, y = 128, w = 66, h = 47, lv = (S.pour + (S.k ? clamp((S.k - .25) / .75, 0, 1) : 0)) / 3; P.poly([[x - 33, y - 16.5], [x, y - 33], [x + 33, y - 16.5], [x, y]], 'rgba(200,235,240,.5)'); if (lv > 0) cube(x, y, w - 2, h * lv, '#f0c878'); const e = (a, b) => P.line(a[0], a[1], b[0], b[1], INK), b0 = [x - 33, y - 16.5], b1 = [x, y], b2 = [x + 33, y - 16.5], up = p => [p[0], p[1] - h], b3 = [x, y - 33]; e(b0, b1); e(b1, b2); e(b0, up(b0)); e(b1, up(b1)); e(b2, up(b2)); e(up(b0), up(b1)); e(up(b1), up(b2)); e(up(b2), up(b3)); e(up(b3), up(b0)); P.line(x - 26, y - 20, x - 26, y - 50, 'rgba(255,255,255,.6)', 2);
        if (S.k) { const t = Math.min(1, S.k * 4), py = 38, a = t * 2.4; P.poly([[x - 20, py - 14], [x + 4, py - 22], [x + 8 + a * 4, py + 4 + a * 3]], INK).poly([[x - 17, py - 13], [x + 3, py - 20], [x + 6 + a * 4, py + 1 + a * 3]], '#e8b768'); if (S.k > .2) P.r(x + 6, py + 8, 4, 128 - 33 - py + 20 - h * lv, '#f0c878'); } T(x, 144, S.pour >= 3 && !S.k ? '세 번에 가득!' : `모래 ${S.pour}번`, S.pour >= 3 ? 'gold' : 'lab');
        T(92, 12, `${n}층 · 부피 약 ${fx(S.side ? out(n) : inn(n), 1)}`, 'tag'); who(P, S, me(), 14, 158, { joy: S.step === 2 || S.pour >= 3 }); who(P, S, 'fennec', 174, 158, { flip: true, joy: S.k > 0 }); bits(P, S, S.dt || 0);
      },
      read(S) { const n = S.n(); return list(row('바깥쪽 판의 합', S.seen[1].has(n) ? fx(out(n), 2) : '–'), row('안쪽 판의 합', S.seen[0].has(n) ? fx(inn(n), 2) : '–'), row('상자의 부피 6 × 6 × 6', '216'), row('높이 x 에서 자른 넓이', '(6 − x)²', 'dim')); },
      end: () => ({ ok: 1, fact: '32층이면 바깥쪽 75.4, 안쪽 68.7 — 둘 다 72 = 216 ÷ 3 으로 다가가요', why: '판을 얇게 할수록 바깥쪽 합은 줄고 안쪽 합은 늘어서 같은 값 72 로 다가가요. 이 극한값이 정적분이에요. 꼭대기에서 x 만큼 내려온 곳의 단면은 넓이가 x² 이니, 부피는 x² 을 0 에서 6 까지 적분한 72. 상자의 딱 3분의 1이라 세 번이면 가득 차요.', key: '단면의 넓이가 S(x) 인 입체의 부피 V = ∫S(x)dx · 정적분은 급수의 극한' })
    });
  }

  /* ═══ 퍼셉트론 문지기: 인공지능과 논리 [12인수01-02] ═══ */
  {
    const IN = [[0, 0], [1, 0], [0, 1], [1, 1]], RU = { and: ['둘 다 있어야', ([a, b]) => a && b], or: ['하나라도 있으면', ([a, b]) => a || b], xor: ['딱 하나만 있어야', ([a, b]) => a !== b ? 1 : 0] }, WH = ['bear', 'rabbit', 'cat', 'fox'], X4 = i => 32 + i * 40;
    LAB.def('gatekeep', {
      btn: '문지기 가르치기', host: 'koala',
      ask: { q: '문지기 로봇은 모자와 이름표에 점수를 매겨 더하고, 기준을 넘으면 들여보내요. 이런 문지기 하나로는 절대 만들 수 없는 규칙은 무엇일까요?', c: ['모자와 이름표가 둘 다 있어야 통과', '둘 가운데 하나라도 있으면 통과', '둘 가운데 딱 하나만 있어야 통과'] },
      todo: '모자 점수, 이름표 점수, 기준을 바꾸어 규칙대로 들여보내는 문지기를 만들어 보세요.',
      init(S) { S.r = 'and'; S.w = [1, 1, 1]; S.g = {}; S.try = 0; S.two = false; S.seen = new Set(); S.f = v => S.two && S.r === 'xor' ? (v[0] + v[1] >= 1 && -v[0] - v[1] >= -1 ? 1 : 0) : S.w[0] * v[0] + S.w[1] * v[1] >= S.w[2] ? 1 : 0; S.right = () => IN.filter(v => S.f(v) === +RU[S.r][1](v)).length; S.k = 0;
        S.test = () => { S.k = .001; SFX.play('open'); }; S.set = (i, v) => { if (S.w[i] === v) return; S.w[i] = v; S.res = null; SFX.play('click'); }; S.rule = r => { S.r = r; S.res = null; S.two = false; SFX.play('click'); }; },
      goals: S => [['「둘 다 있어야」 문지기 만들기', S.g.and || 0, 1], ['「하나라도 있으면」 문지기 만들기', S.g.or || 0, 1], ['「딱 하나만」 문에 도전하기', S.g.xor ? 1 : 0, 1]],
      ctl: S => [...Object.keys(RU).map(k => ({ btn: RU[k][0], on: () => S.r === k, run: () => S.rule(k), off: () => S.k > 0 })), { range: '모자 점수', min: -2, max: 2, step: 1, get: () => S.w[0], set: v => S.set(0, v), fmt: v => neg(v) + '점', off: () => S.two || S.k > 0 }, { range: '이름표 점수', min: -2, max: 2, step: 1, get: () => S.w[1], set: v => S.set(1, v), fmt: v => neg(v) + '점', off: () => S.two || S.k > 0 }, { range: '들여보내는 기준', min: -2, max: 3, step: 1, get: () => S.w[2], set: v => S.set(2, v), fmt: v => neg(v) + '점 이상', off: () => S.two || S.k > 0 }, { btn: '네 손님 맞이하기', main: true, run: S.test, off: () => S.k > 0 || !!S.res }, { btn: '문지기 둘 더 부르기', run: () => { S.two = true; S.res = null; SFX.play('acorn'); }, off: () => S.r !== 'xor' || S.seen.size < 3 || S.two }],
      tick(S, dt) { S.dt = dt; if (!S.k) return; const o = Math.floor(S.k * 4); S.k += dt / 2.4; if (Math.floor(S.k * 4) !== o && S.k < 1) SFX.play('step'); if (S.k >= 1) { S.k = 0; const n = S.right(); S.res = n; if (S.r === 'xor' && !S.two) S.seen.add(S.w.join()); if (n === 4) { S.g[S.r] = 1; SFX.play('right'); burst(S, 150, 60, 26, PARTY); } else SFX.play('wrong'); } },
      back(P) { land(P, 'teal'); panel(P, 196, 16, 82, 82, '#2f4358'); P.r(212, 88, 60, 1, '#dfe8d8').r(212, 26, 1, 62, '#dfe8d8'); P.r(10, 54, 162, 5, INK).r(11, 55, 160, 3, '#c9d3de'); for (const x of [12, 164]) P.r(x, 30, 8, 104, INK).r(x + 1, 31, 6, 102, '#aebbc9').r(x + 1, 31, 2, 102, '#e2eaf0'); },
      draw(P, S, T) {
        const ok = S.res === 4, w = S.w; T(92, 14, `규칙: ${RU[S.r][0]} 통과`, 'tag');
        IN.forEach((v, i) => { const x = X4(i), on = S.k ? S.k * 4 > i + .5 : S.res != null, out = S.f(v), good = out === +RU[S.r][1](v), y = 128; P.r(x - 15, 60, 31, 14, INK).r(x - 14, 61, 29, 12, on ? (out ? '#8fcf6a' : '#e98a78') : '#8d9bb0'); T(x, 67, on ? (out ? '통과' : '멈춤') : '?', on ? '' : 'lite'); who(P, S, WH[i], x, y, { joy: on && good }); if (v[0]) P.r(x - 11, y - 41, 23, 4, INK).r(x - 10, y - 40, 21, 2, BLUE).r(x - 7, y - 51, 15, 11, INK).r(x - 6, y - 50, 13, 9, BLUE).r(x - 6, y - 43, 13, 2, GOLD); if (v[1]) P.r(x - 7, y - 12, 15, 9, INK).r(x - 6, y - 11, 13, 7, '#fff8e6').r(x - 4, y - 9, 9, 1, RED).r(x - 4, y - 7, 6, 1, INK); if (on) T(x, y + 8, good ? '맞아요' : '틀려요', good ? 'gold' : 'red'); });
        /* 두 입력을 점으로: 하얀 줄이 문지기의 기준 */ const X = a => 222 + a * 38, Y = b => 78 - b * 38; const side = v => S.two && S.r === 'xor' ? v[0] + v[1] >= .5 && v[0] + v[1] <= 1.5 : w[0] * v[0] + w[1] * v[1] >= w[2] ? 1 : 0; for (let x = 214; x < 276; x += 3) for (let y = 28; y < 87; y += 3) if (side([(x - 222) / 38, (78 - y) / 38])) P.p(x, y, '#8fcf6a'); const ln = (a, b, c) => { for (let k = 0; k <= 62; k++) { if (b) { const y = Y((c - a * ((213 + k - 222) / 38)) / b); if (y > 26 && y < 88) P.r(213 + k, y, 1, 2, '#ffffff'); } if (a) { const yy = 26 + k, x = X((c - b * ((78 - yy) / 38)) / a); if (x > 212 && x < 276 && yy < 88) P.r(x, yy, 2, 1, '#ffffff'); } } }; if (S.two && S.r === 'xor') { ln(1, 1, .5); ln(-1, -1, -1.5); } else ln(w[0], w[1], w[2]);
        for (const v of IN) ballAt(P, X(v[0]), Y(v[1]), 4, RU[S.r][1](v) ? GOLD : '#7d8aa0'); T(248, 105, '모자 →', 'lab'); T(205, 58, '이름표 ↑', 'lab'); if (S.two) T(237, 120, '문지기 셋이 힘을 합쳐요', 'gold'); else if (S.r === 'xor' && S.seen.size >= 3 && !S.g.xor) T(237, 120, '줄 하나로는 나눌 수 없어요', 'red');
        const bot = (x, y) => { P.r(x - 9, y - 26, 19, 17, INK).r(x - 8, y - 25, 17, 15, '#cfdbe6').r(x - 6, y - 22, 13, 8, INK).r(x - 5, y - 21, 11, 6, '#27424a').r(x - 3, y - 19, 2, 3, '#8ff0c0').r(x + 2, y - 19, 2, 3, '#8ff0c0').r(x, y - 31, 1, 5, INK).ell(x, y - 32, 2, 2, ok ? LEAF : RED).r(x - 7, y - 9, 15, 8, INK).r(x - 6, y - 8, 13, 6, '#9fb3c6').r(x - 5, y - 1, 4, 2, INK).r(x + 2, y - 1, 4, 2, INK); }; bot(210, 156); if (S.two) { bot(232, 156); bot(254, 156); } who(P, S, me(), S.two ? 278 : 240, 157, { flip: true, joy: S.step === 2 || ok }); if (!S.two) who(P, S, 'koala', 270, 157, { flip: true, joy: ok }); bits(P, S, S.dt || 0);
      },
      read: S => '<table class="vals"><tr><th>모자</th><th>이름표</th><th>점수의 합</th><th>판단</th></tr>' + IN.map(v => { const s = S.w[0] * v[0] + S.w[1] * v[1]; return `<tr><td>${v[0]}</td><td>${v[1]}</td><td>${S.two ? '–' : neg(s) + (s >= S.w[2] ? ' ≥ ' : ' < ') + neg(S.w[2])}</td><td><b>${S.f(v)}</b></td></tr>`; }).join('') + '</table>',
      end: () => ({ ok: 2, fact: '「딱 하나만」은 문지기 하나로는 안 되고, 셋이 힘을 합치면 돼요', why: '문지기 하나는 평면을 곧은 줄 하나로 나누는 것과 같아요. 「둘 다」와 「하나라도」는 줄 하나로 나뉘지만, 「딱 하나만」은 통과할 점 둘이 대각선으로 마주 보고 있어 줄 하나로 나눌 수 없어요. 문지기를 여러 층으로 쌓으면 줄 여러 개로 나눌 수 있지요. 인공신경망이 층을 쌓는 까닭이에요.', key: '퍼셉트론: w₁x₁ + w₂x₂ ≥ (기준) 이면 1, 아니면 0. AND·OR 는 하나로, XOR 는 여러 층으로' })
    });
  }

  /* ═══ 리뷰 나침반: 텍스트의 벡터 표현과 유사도 [12인수02-02] [12인수02-03] ═══ */
  {
    const OX = 24, OY = 128, U = 12.2, X = a => OX + a * U, Y = b => OY - b * U, RV = [[8, 2, '#f7c74e', '솜사탕'], [1, 4, '#6fb6e0', '금 사과'], [3, 3, '#8fcf7a', '군밤'], [0, 5, '#a98fe0', '진주 주스'], [6, 0, '#ef8f9f', '붕어빵']], cs = (a, b) => { const l = Math.hypot(...a) * Math.hypot(b[0], b[1]); return l ? (a[0] * b[0] + a[1] * b[1]) / l : 0; };
    LAB.def('review', {
      btn: '비슷한 리뷰 찾기', host: 'koala',
      ask: { q: '리뷰에 나온 「맛있다」와 「비싸다」의 횟수를 세어 벡터로 바꿨어요. 내 리뷰가 (4, 1) 일 때, 긴 리뷰 (8, 2) 와 짧은 리뷰 (1, 4) 가운데 어느 쪽과 더 비슷할까요?', c: ['(8, 2) — 화살표의 방향이 같다', '(1, 4) — 리뷰의 길이가 비슷하다', '둘 다 똑같이 비슷하다'] },
      todo: '빨간 화살표(내 리뷰)의 끝을 끌어 보세요. 사이의 각이 작을수록 비슷한 리뷰예요.',
      init(S) { S.a = [4, 1]; S.v = [4, 1]; S.i = 0; S.g = new Set(); S.z = 0; S.put = (a, b) => { a = clamp(a, 0, 9); b = clamp(b, 0, 8); if (!a && !b) return; if (a === S.a[0] && b === S.a[1]) return; S.a = [a, b]; SFX.play('click'); S.see(); }; S.see = () => { for (let i = 0; i < 5; i++) { const c = cs(S.a, RV[i]); if (c > .9999 && !(S.a[0] === RV[i][0] && S.a[1] === RV[i][1])) { if (!S.g.has(i)) { S.g.add(i); SFX.play('acorn'); burst(S, X(S.a[0]), Y(S.a[1]), 14, PARTY); } } if (c < 1e-6 && !S.z) { S.z = 1; SFX.play('acorn'); } } }; S.see(); },
      goals: S => [['길이는 다른데 방향이 똑같은 리뷰 만들기', S.g.size, 3], ['유사도가 0 인 짝 만들기 (직각)', S.z, 1]],
      ctl: S => [{ range: '「맛있다」가 나온 횟수', min: 0, max: 9, step: 1, get: () => S.a[0], set: v => S.put(v, S.a[1]), fmt: v => v + '번' }, { range: '「비싸다」가 나온 횟수', min: 0, max: 8, step: 1, get: () => S.a[1], set: v => S.put(S.a[0], v), fmt: v => v + '번' }, ...RV.map((r, i) => ({ btn: r[3], on: () => S.i === i, run: () => { S.i = i; SFX.play('click'); } }))],
      hot: (S, x, y) => near(x, y, X(S.a[0]), Y(S.a[1]), 9), drag(S, x, y, first) { if (first) { const i = RV.findIndex(r => near(x, y, X(r[0]), Y(r[1]), 7)); if (!near(x, y, X(S.a[0]), Y(S.a[1]), 15)) { if (i >= 0) { S.i = i; SFX.play('click'); } return false; } } S.put(R((x - OX) / U), R((OY - y) / U)); },
      tick(S, dt) { S.dt = dt; S.v = S.v.map((v, i) => lerp(v, S.a[i], Math.min(1, dt * 14))); },
      back(P) { land(P, 'teal'); panel(P, 16, 14, 128, 124, '#2f4358'); for (let i = 0; i <= 9; i++) P.r(X(i), 20, 1, OY - 20, i ? 'rgba(223,232,216,.13)' : '#dfe8d8'); for (let i = 0; i <= 8; i++) P.r(OX, Y(i), 116, 1, i ? 'rgba(223,232,216,.13)' : '#dfe8d8'); },
      draw(P, S, T) {
        const b = RV[S.i], c = cs(S.a, b), a0 = Math.atan2(b[1], b[0]), a1 = Math.atan2(S.a[1], S.a[0]); RV.forEach((r, i) => i !== S.i && arrow(P, X(0), Y(0), X(r[0]), Y(r[1]), mix(r[2], '#2f4358', .45), 1)); for (let i = 0; i <= 20; i++) { const t = lerp(a0, a1, i / 20); P.r(X(0) + Math.cos(t) * 24, Y(0) - Math.sin(t) * 24, 2, 2, '#ffffff'); } arrow(P, X(0), Y(0), X(b[0]), Y(b[1]), b[2], 2); arrow(P, X(0), Y(0), X(S.v[0]), Y(S.v[1]), RED, 2); ballAt(P, X(S.v[0]), Y(S.v[1]), 3, RED);
        T(120, OY + 6, '맛있다', 'lite'); T(37, 20, '비싸다', 'lite'); const q = RV.map((r, i) => [i, cs(S.a, r)]).sort((x, y) => y[1] - x[1]); T(216, 12, '내 리뷰와 비슷한 차례', 'tag');
        q.forEach(([i, v], k) => { const y = 22 + k * 18.5, r = RV[i], on = i === S.i; P.r(156, y, 124, 17, INK).r(157, y + 1, 122, 15, on ? '#fff3cf' : '#f3ead4').r(157, y + 1, 4, 15, r[2]).r(212, y + 6, 40, 7, '#d9cbb0').r(212, y + 6, 40 * v, 7, r[2]).r(212, y + 6, 40 * v, 2, lt(r[2], .4)); T(186, y + 9, `${r[3]} (${r[0]}, ${r[1]})`, 'num'); T(266, y + 9, fx(v), 'num'); });
        who(P, S, me(), 152, 159, { joy: S.step === 2 || c > .9999 }); who(P, S, 'koala', 262, 158, { flip: true, joy: c > .9999 }); T(216, 146, c > .9999 ? '방향이 똑같아요!' : c < 1e-6 ? '겹치는 말이 하나도 없어요' : `사이의 각 ${fx(Math.acos(Math.min(1, c)) * 180 / Math.PI, 0)}°`, c > .9999 ? 'gold' : 'lab'); bits(P, S, S.dt || 0);
      },
      read: S => { const b = RV[S.i], [x, y] = S.a, d = x * b[0] + y * b[1]; return list(row('내 리뷰 · ' + b[3], `(${x}, ${y}) · (${b[0]}, ${b[1]})`), row('곱해서 더한 값', `${x}×${b[0]} + ${y}×${b[1]} = ${d}`), row('두 길이의 곱', `${fx(Math.hypot(x, y))} × ${fx(Math.hypot(b[0], b[1]))}`), row('코사인 유사도', fx(cs(S.a, b), 3)), row('화살표 끝 사이의 거리', fx(Math.hypot(x - b[0], y - b[1]), 2), 'dim')); },
      end: () => ({ ok: 0, fact: '(4, 1) 과 (8, 2) 의 코사인 유사도는 1, (1, 4) 와는 0.47', why: '긴 리뷰에는 같은 말이 더 많이 나와서 화살표가 길어질 뿐, 방향은 그대로예요. 그래서 컴퓨터는 두 화살표가 이루는 각의 코사인으로 비슷한 정도를 재요. 1 에 가까우면 하는 말의 비율이 같고, 0 이면 겹치는 말이 없는 거예요. 화살표 끝 사이의 거리로 재면 4.1 과 4.2 로 거의 같아서 가려내지 못해요.', key: '코사인 유사도 = (x₁x₂ + y₁y₂) ÷ (두 벡터의 크기의 곱)' })
    });
  }

  /* ═══ 픽셀 판독기: 이미지의 행렬 표현과 분류 [12인수03-01] [12인수03-03] ═══ */
  {
    const F = ['01110100011001110101110011000101110', '00100011000010000100001000010001110', '01110100010000100010001000100011111', '01110100010000100110000011000101110', '00010001100101010010111110001000010', '11111100001111000001000011000101110', '00110010001000011110100011000101110', '11111000010001000100010000100001000', '01110100011000101110100011000101110', '01110100011000101111000010001001100'].map(s => [...s].map(Number)), GX = 26, GY = 22, C = 15, dist = (a, b) => a.reduce((s, v, i) => s + (v !== b[i] ? 1 : 0), 0);
    LAB.def('pixel', {
      btn: '숫자 그려 보기', host: 'koala',
      ask: { q: '컴퓨터는 손으로 그린 숫자를 어떻게 알아볼까요?', c: ['사람처럼 한눈에 그냥 알아본다', '칸마다 0과 1로 바꾼 다음, 외워 둔 그림과 다른 칸의 수를 센다', '선을 그은 차례를 기억한다'] },
      todo: '왼쪽 칸에 손가락이나 마우스로 숫자를 그리고 「읽어 봐」를 눌러 보세요. 다른 칸이 가장 적은 숫자를 골라요.',
      init(S) { S.a = new Array(35).fill(0); S.got = new Set(); S.r = null; S.spot = 0; S.pen = 1; S.k = 0; S.want = 7; S.min = () => { const d = F.map(f => dist(S.a, f)), m = Math.min(...d); return [d, m, d.indexOf(m), d.filter(v => v === m).length]; }; S.read = () => { S.k = .001; SFX.play('slide'); }; S.noisy = 0; },
      goals: S => [['서로 다른 숫자 그려서 알아보게 하기', S.got.size, 3], ['얼룩이 묻어도 알아보는지 보기', S.spot, 1]],
      ctl: S => [{ btn: '읽어 봐', main: true, run: S.read, off: () => S.k > 0 || !S.a.some(Boolean) }, { btn: '얼룩 4칸 묻히기', run: () => { const q = K.shuffle([...Array(35).keys()]).slice(0, 4); for (const i of q) S.a[i] = 1 - S.a[i]; S.noisy = 1; S.was = S.r && S.r[2]; S.r = null; SFX.play('land'); }, off: () => S.k > 0 || !S.r || S.noisy }, { btn: '지우기', run: () => { S.a.fill(0); S.r = null; S.noisy = 0; SFX.play('click'); } }, { btn: '숫자 본보기 넣기', run: () => { S.a = F[S.want].slice(); S.want = (S.want * 3 + 1) % 10; S.r = null; S.noisy = 0; SFX.play('click'); }, off: () => S.k > 0 }],
      hot: (S, x, y) => inBox(x, y, GX, GY, C * 5, C * 7), drag(S, x, y, first) { if (S.k) return false; if (!inBox(x, y, GX, GY, C * 5, C * 7)) return first ? false : undefined; const i = Math.floor((y - GY) / C) * 5 + Math.floor((x - GX) / C); if (first) S.pen = 1 - S.a[i]; if (S.a[i] !== S.pen) { S.a[i] = S.pen; S.r = null; SFX.play('click'); } },
      tick(S, dt) { S.dt = dt; if (!S.k) return; const o = Math.floor(S.k * 10); S.k += dt / 1.5; if (Math.floor(S.k * 10) !== o) SFX.play('click'); if (S.k >= 1) { S.k = 0; S.r = S.min(); if (S.r[3] === 1 && S.r[1] < 9) { if (S.noisy && S.was === S.r[2]) S.spot = 1; if (!S.noisy) S.got.add(S.r[2]); SFX.play('right'); burst(S, 150, 60, 18, PARTY); } else { if (S.noisy) S.spot = 1; SFX.play('wrong'); } } },
      back(P) { land(P, 'teal'); wood(P, GX - 7, GY - 7, C * 5 + 14, C * 7 + 14); P.r(GX - 1, GY - 1, C * 5 + 2, C * 7 + 2, INK); box(P, 172, 16, 108, 108, '#8fa6bb', { t: 4 }); P.r(180, 26, 92, 90, INK).r(181, 27, 90, 88, '#1f3438'); },
      draw(P, S, T) {
        for (let i = 0; i < 35; i++) { const x = GX + (i % 5) * C, y = GY + Math.floor(i / 5) * C; P.r(x, y, C - 1, C - 1, S.a[i] ? '#4b4a63' : '#fdf6e0'); if (S.a[i]) P.r(x + 1, y + 1, C - 3, 3, '#75749a'); if (S.k || S.r) T(x + C / 2, y + C / 2, S.a[i], S.a[i] ? 'lite' : ''); }
        const r = S.r || (S.k ? S.min() : null), show = S.k ? Math.floor(S.k * 10) : S.r ? 10 : 0; for (let d = 0; d < 10; d++) { const x = 187 + (d % 2) * 44, y = 32 + (d >> 1) * 16; for (let i = 0; i < 35; i++) if (F[d][i]) P.r(x + (i % 5) * 2, y + Math.floor(i / 5) * 2, 2, 2, r && d < show && !S.k && d === r[2] ? '#ffe27a' : '#8ff0c0'); else P.r(x + (i % 5) * 2, y + Math.floor(i / 5) * 2, 1, 1, '#2f5054'); if (r && d < show) { P.r(x + 13, y + 4, 24, 5, '#2f5054').r(x + 13, y + 4, r[0][d], 5, !S.k && r[0][d] === r[1] ? GOLD : '#5fb0cb'); T(x + 30, y + 7, r[0][d], 'lite'); } }
        const wire = (y, c) => { for (let x = 110; x < 172; x += 3) P.r(x, y + Math.sin(x / 8) * 2, 2, 2, (x + R(S.t * 40)) % 24 < 6 && S.k ? '#ffe27a' : c); }; wire(60, '#5f7088'); wire(70, '#7d8aa0'); if (S.r) T(140, 36, S.r[3] > 1 || S.r[1] > 8 ? '음… 헷갈려요' : `${S.r[2]} 이에요!`, S.r[3] > 1 || S.r[1] > 8 ? 'red' : 'gold'); else if (!S.a.some(Boolean)) T(GX + 37, 146, '여기에 그려요', 'lab'); T(226, 134, '외워 둔 그림 10장', 'lab');
        who(P, S, me(), 126, 157, { joy: S.step === 2 || (S.r && S.r[3] === 1) }); who(P, S, 'koala', 160, 157, { flip: true, joy: S.k }); bits(P, S, S.dt || 0);
      },
      read: S => { if (!S.r) return list(row('칠한 칸(1)', S.a.filter(Boolean).length + '칸'), row('빈칸(0)', S.a.filter(v => !v).length + '칸'), row('다른 칸이 가장 적은 숫자', '읽어 보게 하세요')); const o = S.r[0].map((v, i) => [i, v]).sort((a, b) => a[1] - b[1]).slice(0, 3); return list(...o.map(([d, v], i) => row(i + 1 + '등: ' + d, `다른 칸 ${v}개`, i ? 'dim' : '')), row('알아본 숫자', [...S.got].sort().join(', ') || '–')); },
      end: () => ({ ok: 1, fact: '35칸을 0과 1로 바꾸고, 외워 둔 그림과 다른 칸이 가장 적은 숫자를 골라요', why: '컴퓨터에게 그림은 수가 늘어선 행렬이에요. 두 그림에서 다른 칸의 수를 세면 얼마나 다른지 잴 수 있지요. 얼룩이 조금 묻어도 가장 가까운 숫자는 잘 바뀌지 않아요. 하지만 3 과 8 처럼 원래 가까운 숫자는 헷갈리기 쉬워요. 실제 인공지능은 훨씬 많은 그림을 보고 무엇이 중요한지 스스로 배워요.', key: '이미지 → 행렬(0과 1) → 거리(다른 칸의 수)가 가장 가까운 것으로 분류' })
    });
  }

  /* ═══ 햇빛 접시: 포물선의 초점 [12기하01-01] ═══ */
  {
    const U = 12.5, CX = 116, BY = 138, X = x => CX + x * U, Y = y => BY - y * U, RX = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
    const shape = (S, x) => S.round ? 2 * S.p - Math.sqrt(Math.max(0, 4 * S.p * S.p - x * x)) : x * x / 4 / S.p, slope = (S, x) => S.round ? x / Math.sqrt(Math.max(.01, 4 * S.p * S.p - x * x)) : x / 2 / S.p;
    const bounce = (S, x) => { const y = shape(S, x), m = slope(S, x), l = 1 + m * m, dx = 2 * m / l * -1, dy = -(m * m - 1) / l; return [x, y, dx, dy]; };
    LAB.def('dish', {
      btn: '햇빛 모으기', host: 'hedgehog',
      ask: { q: '포물선 모양의 반짝이는 접시에 햇빛이 나란히 들어와요. 접시에서 튕긴 빛은 어디로 모일까요?', c: ['접시의 맨 아래 한가운데', '초점이라는 한 점', '접시의 양쪽 끝'] },
      todo: '냄비의 높이를 옮겨 햇빛 열두 줄기를 모두 받아 보세요. 접시의 휜 정도를 바꾸면 자리가 달라져요.',
      init(S) { S.p = 3; S.y = 6; S.round = false; S.heat = 0; S.ok = new Set(); S.rd = 0; S.n = 0; S.cnt = () => RX.filter(x => { const [a, b, dx, dy] = bounce(S, x), t = ((0 - a) * dx + (S.y - b) * dy); return t > 0 && Math.hypot(a + dx * t, b + dy * t - S.y) < .26; }).length; S.reset = () => { S.heat = 0; S.boil = false; }; },
      goals: S => [['열두 줄기를 모두 모아 끓이기 (서로 다른 접시)', S.ok.size, 3], ['둥근(원) 접시로도 해 보기', S.rd, 1]],
      ctl: S => [{ range: '냄비의 높이', min: 1, max: 9, step: .5, get: () => S.y, set: v => { S.y = v; S.reset(); }, fmt: v => num(v) }, { range: '접시의 휜 정도 p', min: 3, max: 6, step: 1, get: () => S.p, set: v => { S.p = v; S.reset(); }, fmt: v => 'p = ' + v }, { btn: () => S.round ? '포물선 접시로' : '둥근 접시로', run: () => { S.round = !S.round; S.reset(); SFX.play('click'); } }],
      hot: (S, x, y) => near(x, y, X(0), Y(S.y), 13), drag(S, x, y, first) { if (first && !near(x, y, X(0), Y(S.y), 18)) return false; const v = clamp(R((BY - y) / U * 2) / 2, 1, 9); if (v !== S.y) { S.y = v; S.reset(); } },
      tick(S, dt) { S.dt = dt; S.n = S.cnt(); if (S.round && S.step > 0) { S.rt = (S.rt || 0) + dt; if (S.rt > 2.5 && !S.rd) { S.rd = 1; SFX.play('acorn'); } } S.heat = clamp(S.heat + (S.n / 12 - .55) * dt * 1.1, 0, 1); if (S.heat >= 1 && !S.boil) { S.boil = true; if (!S.round) S.ok.add(S.p); SFX.play('right'); burst(S, X(0), Y(S.y) - 14, 20, PARTY); } },
      back(P) { tree(P, 16, G - 3, LAB.leaf, 9); panel(P, 222, 34, 56, 92, '#34473f'); },
      draw(P, S, T) {
        const f = x => shape(S, x); for (const x of RX) { const [a, b, dx, dy] = bounce(S, x), hit = Math.abs(a + dx * ((0 - a) * dx + (S.y - b) * dy)) < .4 && S.n > 0, L = 13; dash(P, X(x), 0, X(x), Y(b) - 1, '#fff0a0', 1, 5, 3, S.t * 30); const t = ((0 - a) * dx + (S.y - b) * dy), near1 = Math.hypot(a + dx * t, b + dy * t - S.y) < .26, e = near1 ? t : L; void hit; dash(P, X(a), Y(b), X(a + dx * e), Y(b + dy * e), near1 ? '#ffb03a' : '#ffe08a', 1, 5, 3, S.t * 30); }
        const E = S.round ? Math.min(6.6, 2 * S.p) : 6.6, bowl = (w, c, o) => { for (let i = 0; i < 48; i++) { const a = E * Math.sin((i / 24 - 1) * Math.PI / 2), b = E * Math.sin(((i + 1) / 24 - 1) * Math.PI / 2); P.line(X(a), Y(f(a)) + o, X(b), Y(f(b)) + o, c, w); } }; bowl(8, INK, 3); bowl(5, '#aebccb', 3); bowl(2, '#ffffff', 1); P.r(X(0) - 2, BY + 6, 5, 6, INK).r(X(0) - 12, BY + 11, 25, 4, INK).r(X(0) - 11, BY + 12, 23, 2, WOOD);
        const y = Y(S.y); P.line(X(-7.6), G + 6, X(-7.6), y, INK, 3).line(X(-7.6), y, X(0), y, INK, 3).line(X(-7.6), y, X(0), y, '#a9b5c4', 1); P.r(X(0) - 12, y - 8, 25, 15, INK).r(X(0) - 11, y - 7, 23, 13, mix('#6f86a0', '#e8593c', S.heat)).r(X(0) - 11, y - 7, 23, 3, '#dfe8ef').r(X(0) - 15, y - 5, 4, 3, INK).r(X(0) + 12, y - 5, 4, 3, INK); if (S.heat > .5) for (let i = 0; i < 4; i++) { const k = (S.t * .9 + i / 4) % 1; P.ell(X(0) - 8 + i * 5, y - 12 - k * 16, 2 + k * 3, 2 + k * 2, 'rgba(255,255,255,' + fx(.8 - k * .7, 2) + ')'); }
        T(250, 24, S.round ? '둥근 접시' : '포물선 접시', 'tag'); P.r(232, 52, 14, 64, INK).r(233, 53, 12, 62, '#dfe8e8').r(233, 115 - 62 * S.heat, 12, 62 * S.heat, RED); T(264, 60, S.n, 'gold'); T(264, 72, '줄기', 'lite'); T(262, 98, S.heat >= 1 ? '보글!' : fx(20 + S.heat * 80, 0) + '°', 'lite'); if (S.ok.has(S.p) && !S.round) T(X(0) + 34, y - 14, `초점 (0, ${S.p})`, 'gold');
        who(P, S, me(), 206, 158, { joy: S.step === 2 || S.heat >= 1 }); who(P, S, 'hedgehog', 264, 158, { flip: true, joy: S.heat >= 1 }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('접시의 식', S.round ? `x² + (y − ${2 * S.p})² = ${4 * S.p * S.p}` : `x² = ${4 * S.p}y`), row('냄비의 자리', `(0, ${num(S.y)})`), row('모인 햇빛', S.n + ' / 12줄기'), row('끓인 접시', [...S.ok].sort().map(p => `p = ${p}`).join(', ') || '–', 'dim')),
      end: () => ({ ok: 1, fact: '포물선 x² = 4py 에 나란히 들어온 빛은 모두 초점 (0, p) 로 모여요', why: '포물선은 초점까지의 거리와 준선까지의 거리가 같은 점들의 모임이에요. 그래서 위에서 내려온 빛은 어디에 부딪혀도 같은 시간에 초점에 닿고, 튕기는 방향도 모두 초점을 향하지요. 둥근 접시는 한 점으로 모이지 않고 조금씩 어긋나요. 위성 안테나와 자동차 전조등이 포물선 모양인 까닭이에요.', key: '포물선 x² = 4py — 초점 (0, p), 준선 y = −p' })
    });
  }

  /* ═══ 별 줍는 드론: 좌표공간과 구 [12기하02-04] [12기하02-05] ═══ */
  {
    const u = 12, OX = 118, OY = 72, pr = (x, y, z) => [OX + (y - x) * u * .86, OY + (x + y) * u * .43 - z * u * .92 + 18], ST = [[6, 2, 3], [1, 5, 4], [4, 4, 1]];
    LAB.def('drone', {
      btn: '드론 띄우기', host: 'hedgehog', ground: { none: true },
      ask: { q: '드론이 원점에서 떠올라 (2, 3, 6) 까지 곧장 날아가려고 해요. 몇 m 를 날게 될까요?', c: ['11m (2 + 3 + 6)', '7m (2² + 3² + 6² 의 제곱근)', '6m (가장 큰 수)'] },
      todo: '세 좌표를 맞추어 별을 주워 보세요. 드론의 줄은 7m 라서, 원점에서 7m 까지만 갈 수 있어요.',
      init(S) { S.p = [0, 0, 0]; S.v = [0, 0, 0]; S.got = {}; S.sph = new Set(); S.far = 0; S.set = (i, v) => { const q = S.p.slice(); q[i] = v; const d = Math.hypot(...q); S.p = q; S.far = d > 7.001 ? 1 : 0; SFX.play(S.far ? 'wrong' : 'click'); if (!S.far) { ST.forEach((s, k) => { if (!S.got[k] && s.join() === q.join()) { S.got[k] = 1; SFX.play('acorn'); S.pop = k; const c = pr(...s); burst(S, c[0], c[1], 18, PARTY); } }); if (Math.abs(d - 7) < .001 && !S.sph.has(q.join())) { S.sph.add(q.join()); SFX.play('right'); } } }; },
      goals: S => [['별 세 개 줍기', Object.keys(S.got).length, 3], ['거리가 꼭 7 인 자리(구 위의 점) 찾기', S.sph.size, 3]],
      ctl: S => ['x (왼쪽 앞으로)', 'y (오른쪽 앞으로)', 'z (위로)'].map((t, i) => ({ range: t, min: 0, max: 7, step: 1, get: () => S.p[i], set: v => S.set(i, v), fmt: v => v })),
      tick(S, dt) { S.dt = dt; S.v = S.v.map((v, i) => lerp(v, S.p[i], Math.min(1, dt * 5))); },
      back(P) { for (let y = 0; y < H; y++) P.r(0, y, W, 1, mix('#2b3560', '#8f86b8', Math.floor(y / 162 * 9) / 9)); for (let i = 0; i < 70; i++) P.p(hash(i, 1, 4) * W, hash(i, 2, 4) * 90, i % 5 ? '#b9c0e8' : '#ffffff'); P.ell(258, 26, 13, 13, '#fff3c4').ell(253, 23, 11, 11, '#454d80'); const f = (a, c) => P.poly(a.map(q => pr(...q)), c); f([[-.6, -.6, -.7], [7.6, -.6, -.7], [7.6, 7.6, -.7], [-.6, 7.6, -.7]], INK); f([[-.4, -.4, 0], [7.4, -.4, 0], [7.4, 7.4, 0], [-.4, 7.4, 0]], '#7fb573'); for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) f([[i, j, 0], [i + 1, j, 0], [i + 1, j + 1, 0], [i, j + 1, 0]], (i + j) % 2 ? '#94c985' : '#a4d694'); },
      draw(P, S, T) {
        const ln = (a, b, c, w = 1) => { const p = pr(...a), q = pr(...b); P.line(p[0], p[1], q[0], q[1], c, w); }, ds = (a, b, c) => { const p = pr(...a), q = pr(...b); dash(P, p[0], p[1], q[0], q[1], c, 1, 2, 2); }; ln([0, 0, 0], [7.6, 0, 0], RED, 2); ln([0, 0, 0], [0, 7.6, 0], '#5fd0ff', 2); ln([0, 0, 0], [0, 0, 7.4], '#ffe27a', 2); let q = pr(8.1, 0, 0); T(q[0], q[1], 'x', 'red'); q = pr(0, 8.1, 0); T(q[0], q[1], 'y', 'blue'); q = pr(0, 0, 7.9); T(q[0] + 11, Math.max(8, q[1] + 6), 'z', 'gold');
        /* 7m 안의 바닥 */ for (let i = 0; i <= 30; i++) { const a = i / 30 * Math.PI / 2, p = pr(7 * Math.cos(a), 7 * Math.sin(a), 0), r = pr(7 * Math.cos(a), 0, 7 * Math.sin(a)), s = pr(0, 7 * Math.cos(a), 7 * Math.sin(a)); for (const z of [p, r, s]) P.r(z[0], z[1], 1, 1, '#ffffff'); }
        ST.forEach((s, k) => { if (S.got[k]) return; const g = pr(s[0], s[1], 0), c = pr(...s); P.ell(g[0], g[1], 4, 2, 'rgba(40,60,40,.4)'); dash(P, g[0], g[1], c[0], c[1], '#fff3c4', 1, 1, 3); star(P, c[0], c[1] + Math.sin(S.t * 3 + k) * 1.5, 6, '#ffe27a'); T(c[0], c[1] - 13, `(${s.join(', ')})`, 'num lite'); });
        const [x, y, z] = S.v, d = Math.hypot(...S.p), g = pr(x, y, 0), c = pr(x, y, z); ds([0, 0, 0], [x, 0, 0], RED); ds([x, 0, 0], [x, y, 0], '#5fd0ff'); ds([x, y, 0], [x, y, z], '#ffe27a'); ln([0, 0, 0], [x, y, 0], 'rgba(255,255,255,.5)'); ln([0, 0, 0], [x, y, z], S.far ? RED : '#ffffff', 2); P.ell(g[0], g[1], 6, 3, 'rgba(30,50,40,.5)');
        const w = Math.floor(S.t * 20) % 2 ? 7 : 4, by = c[1] + Math.sin(S.t * 4); P.r(c[0] - 7, by - 4, 15, 8, INK).r(c[0] - 6, by - 3, 13, 6, S.far ? '#e98a78' : '#f7f2e8').r(c[0] - 2, by - 1, 5, 3, '#2f4358').r(c[0] - 12, by - 6, 7, 2, INK).r(c[0] + 6, by - 6, 7, 2, INK).r(c[0] - 9 - w / 2, by - 8, w, 1, '#ffffff').r(c[0] + 9 - w / 2, by - 8, w, 1, '#ffffff'); T(70, 30, `거리 ${num(R(d * 100) / 100)}`, S.far ? 'red' : Math.abs(d - 7) < .001 ? 'gold' : 'lab');
        T(70, 14, S.far ? '줄이 팽팽! 7m 를 넘었어요' : Math.abs(d - 7) < .001 ? '꼭 7m — 구 위의 점이에요' : `드론 (${S.p.join(', ')})`, S.far ? 'red' : 'tag'); who(P, S, me(), 22, 158, { joy: S.step === 2 }); who(P, S, 'hedgehog', 262, 158, { flip: true, joy: Object.keys(S.got).length === 3 }); T(248, 92, [0, 1, 2].map(k => S.got[k] ? '★' : '☆').join(' '), 'gold'); bits(P, S, S.dt || 0);
      },
      read: S => { const [x, y, z] = S.p, d = Math.hypot(x, y, z); return list(row('바닥에서의 거리', `√(${x}² + ${y}²) = ${fx(Math.hypot(x, y))}`), row('드론까지의 거리', `√(${x}² + ${y}² + ${z}²) = ${fx(d)}`), row('x² + y² + z²', `${x * x + y * y + z * z} ${d > 7.001 ? '> 49' : Math.abs(d - 7) < .001 ? '= 49' : '< 49'}`), row('찾은 구 위의 점', [...S.sph].map(s => `(${s})`).join(' ') || '–', 'dim')); },
      end: () => ({ ok: 1, fact: '(2, 3, 6) 까지는 √(4 + 9 + 36) = √49 = 7m', why: '먼저 바닥에서 피타고라스 정리로 √(x² + y²) 을 구하고, 그 길이와 높이 z 로 직각삼각형을 한 번 더 만들면 √(x² + y² + z²) 이 돼요. 원점에서 거리가 7 인 점을 모두 모으면 구가 되고, 그 식이 x² + y² + z² = 49 예요. (2, 3, 6) 의 차례를 바꾼 점들도 모두 이 구 위에 있어요.', key: '중심이 (a, b, c), 반지름이 r 인 구: (x − a)² + (y − b)² + (z − c)² = r²' })
    });
  }

  /* ═══ 물결 합치기: 삼각함수의 덧셈정리 [12미적Ⅱ-02-02] ═══ */
  {
    const GX = 18, GW = 174, M = 62, V = 6.3, w = GW / (3 * Math.PI), num0 = v => v < 0 ? '−' + -v : v;
    LAB.def('wave', {
      btn: '물결 만들기', host: 'fennec', ground: { none: true },
      ask: { q: '높이가 3 인 사인 물결과 높이가 4 인 코사인 물결을 한곳에서 합쳤어요. 합친 물결의 높이는 얼마가 될까요?', c: ['7 (3 + 4)', '5', '1 (4 − 3)'] },
      todo: '두 물결의 높이를 바꾸고, 합친 물결(하얀 선)이 얼마나 높은지 오른쪽 화살표와 견주어 보세요.',
      init(S) { S.a = 2; S.b = 1; S.v = [2, 1]; S.five = new Set(); S.eq = 0; S.neg = 0; S.chk = () => { const r = S.a * S.a + S.b * S.b; if (r === 25 && !S.five.has(S.a + ',' + S.b)) { S.five.add(S.a + ',' + S.b); SFX.play(S.five.size === 3 ? 'right' : 'acorn'); burst(S, 236, 70, 16, PARTY); } if (Math.abs(S.a) === Math.abs(S.b) && S.a && !S.eq) { S.eq = 1; SFX.play('acorn'); } }; },
      goals: S => [['합친 물결의 높이가 5 가 되는 짝 찾기', S.five.size, 3], ['두 물결의 높이가 같을 때도 보기', S.eq, 1]],
      ctl: S => [{ range: '사인 물결 a sin x', min: -5, max: 5, step: 1, get: () => S.a, set: v => { S.a = v; S.chk(); SFX.play('click'); }, fmt: v => 'a = ' + num0(v) }, { range: '코사인 물결 b cos x', min: -5, max: 5, step: 1, get: () => S.b, set: v => { S.b = v; S.chk(); SFX.play('click'); }, fmt: v => 'b = ' + num0(v) }],
      hot: (S, x, y) => near(x, y, 240 + S.a * 7, 70 - S.b * 7, 9), drag(S, x, y, first) { if (first && !near(x, y, 240 + S.a * 7, 70 - S.b * 7, 16)) return false; const a = clamp(R((x - 240) / 7), -5, 5), b = clamp(R((70 - y) / 7), -5, 5); if (a !== S.a || b !== S.b) { S.a = a; S.b = b; S.chk(); SFX.play('click'); } },
      tick(S, dt) { S.dt = dt; S.v = [lerp(S.v[0], S.a, Math.min(1, dt * 8)), lerp(S.v[1], S.b, Math.min(1, dt * 8))]; },
      back(P) { land(P, 'sand', { near: true }); panel(P, GX - 4, 12, GW + 8, 100, '#2f5f7c'); for (let i = 0; i < 40; i++) P.r(GX + hash(i, 1, 6) * GW, 14 + hash(i, 2, 6) * 96, 6, 1, '#3a6e8c'); panel(P, 204, 34, 72, 72, '#2f4358'); for (let i = -5; i <= 5; i++) P.r(240 + i * 7, 34, 1, 72, i ? 'rgba(223,232,216,.1)' : '#dfe8d8').r(204, 70 + i * 7, 72, 1, i ? 'rgba(223,232,216,.1)' : '#dfe8d8'); },
      draw(P, S, T) {
        const [a, b] = S.v, r = Math.hypot(a, b), t = S.t * .9, f = x => (x - GX) / w + t; P.r(GX, M, GW, 1, 'rgba(255,255,255,.35)'); curve(P, GX, GX + GW - 1, x => M - a * Math.sin(f(x)) * V, '#ff9f8a', 1); curve(P, GX, GX + GW - 1, x => M - b * Math.cos(f(x)) * V, '#7fd0f4', 1); const y = x => M - (a * Math.sin(f(x)) + b * Math.cos(f(x))) * V; for (let x = GX; x < GX + GW; x++) if (x % 2) P.p(x, y(x) + 4, 'rgba(255,255,255,.35)'); curve(P, GX, GX + GW - 1, y, '#ffffff', 2); if (r > .2) { dash(P, GX, M - r * V, GX + GW, M - r * V, '#ffe27a', 1, 3, 3); dash(P, GX, M + r * V, GX + GW, M + r * V, '#ffe27a', 1, 3, 3); }
        const bx = 104, by = y(bx), sl = (y(bx + 4) - y(bx - 4)) / 8; P.poly([[bx - 11, by - 5 - sl * 11], [bx + 11, by - 5 + sl * 11], [bx + 7, by + 2 + sl * 7], [bx - 7, by + 2 - sl * 7]], INK).poly([[bx - 9, by - 4 - sl * 9], [bx + 9, by - 4 + sl * 9], [bx + 6, by + 1 + sl * 6], [bx - 6, by + 1 - sl * 6]], '#d99a5e').r(bx, by - 18, 1, 14, INK).poly([[bx + 2, by - 18], [bx + 2, by - 7], [bx + 10, by - 8]], RED);
        const cx = 240, cy = 70, ex = cx + a * 7, ey = cy - b * 7; P.line(cx, cy, ex, cy, '#ff9f8a', 2).line(ex, cy, ex, ey, '#7fd0f4', 2); arrow(P, cx, cy, ex, ey, '#ffffff', 2); if (r > .3) { const al = Math.atan2(b, a); for (let i = 0; i <= 10; i++) P.r(cx + Math.cos(al * i / 10) * 9, cy - Math.sin(al * i / 10) * 9, 1, 1, GOLD); } for (let i = 0; i < 36; i++) P.p(cx + Math.cos(i / 36 * TAU) * 35, cy - Math.sin(i / 36 * TAU) * 35, 'rgba(255,226,122,.6)');
        const R2 = S.a * S.a + S.b * S.b, q = Math.sqrt(R2), al = Math.atan2(S.b, S.a) * 180 / Math.PI; T(240, 20, `높이 ${Number.isInteger(q) ? q : '√' + R2}`, R2 === 25 ? 'gold' : 'tag'); T(104, 124, `${num0(S.a)} sin x ${S.b < 0 ? '−' : '+'} ${Math.abs(S.b)} cos x = ${Number.isInteger(q) ? q : '√' + R2} sin(x ${al < 0 ? '−' : '+'} ${fx(Math.abs(al), 0)}°)`, 'lab'); who(P, S, me(), 226, 158, { joy: S.step === 2 }); who(P, S, 'fennec', 264, 158, { flip: true, joy: R2 === 25 }); bits(P, S, S.dt || 0);
      },
      read: S => { const q = S.a * S.a + S.b * S.b; return list(row('사인 물결의 높이', Math.abs(S.a)), row('코사인 물결의 높이', Math.abs(S.b)), row('합친 물결의 높이', `√(${S.a * S.a} + ${S.b * S.b}) = ${fx(Math.sqrt(q))}`), row('찾은 짝', [...S.five].map(s => `(${s.replace(/-/g, '−')})`).join(' ') || '–', 'dim')); },
      end: () => ({ ok: 1, fact: '3 sin x + 4 cos x 의 높이는 5 — 물결은 여전히 하나의 사인 물결이에요', why: '두 물결의 꼭대기가 같은 자리에 오지 않아서 높이가 그대로 더해지지 않아요. 가로 3, 세로 4 인 직각삼각형의 빗변이 5 이니 3 = 5cos α, 4 = 5sin α 로 쓸 수 있고, 덧셈정리를 거꾸로 쓰면 5(sin x cos α + cos x sin α) = 5 sin(x + α) 가 돼요.', key: 'sin(α + β) = sin α cos β + cos α sin β → a sin x + b cos x = √(a² + b²) sin(x + α)' })
    });
  }

  /* ═══ 사진 요술 상자: 행렬의 연산과 이미지 변환 [12인수03-02] ═══ */
  {
    const N = 16, C = 5, TG = [['더 밝게', 1, 60, 0], ['음화로 바꾸기', -1, 240, 0], ['두 장 겹치기', 1, 0, .5]], RAMP = v => mix('#3a2f4e', '#fff6dc', v / 240);
    const moon = Array.from({ length: N * N }, (_, i) => { const x = i % N - 7.5, y = Math.floor(i / N) - 7.5; const m = Math.hypot(x, y) < 6 && Math.hypot(x + 3, y + 2) > 5; return m ? 240 : (i * 37) % 53 === 0 ? 180 : 0; });
    const face = () => { const c = LAB.body(me()); const out = new Array(N * N).fill(0); if (!c) return moon.slice(); let d; try { d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; } catch (e) { return moon.slice(); } const q3 = v => clamp(R((v - .28) / .66 * 3), 0, 3) * 60; let y0 = 0; o: for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 100) { y0 = y; break o; } const s = Math.min(c.width, c.height) / N * 1.02, ox = (c.width - N * s) / 2; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = Math.floor(ox + (i + .5) * s), y = Math.floor(y0 + (j + .5) * s), k = (y * c.width + x) * 4; out[j * N + i] = d[k + 3] > 100 ? q3((d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11) / 255) : 0; } return out; };
    LAB.def('photo', {
      btn: '사진 바꾸기', host: 'koala', ground: { none: true },
      ask: { q: '컴퓨터 속 사진은 칸마다 밝기(0 은 어둠, 240 은 밝음)를 적은 행렬이에요. 사진 전체를 더 밝게 하려면 행렬을 어떻게 해야 할까요?', c: ['모든 성분에 같은 수를 더한다', '행과 열의 개수를 늘린다', '성분이 놓인 차례를 뒤집는다'] },
      todo: '곱하는 수, 더하는 수, 섞는 비율을 바꾸어 오른쪽 본보기와 똑같은 사진을 만들어 보세요.',
      init(S) { S.A = face(); S.q = [1, 0, 0]; S.i = 0; S.done = 0; S.win = 0; S.f = (q, i) => clamp(q[0] * ((1 - q[2]) * S.A[i] + q[2] * moon[i]) + q[1], 0, 240); S.set = (i, v) => { if (S.q[i] === v || S.win) return; S.q = S.q.slice(); S.q[i] = v; SFX.play('click'); const t = TG[S.i]; if (S.i >= S.done && t && S.q[0] === t[1] && S.q[1] === t[2] && S.q[2] === t[3]) { S.done++; S.win = 1.8; SFX.play('right'); burst(S, 110, 60, 24, PARTY); } }; },
      goals: S => [['본보기와 똑같은 사진 만들기', S.done, 3]],
      ctl: S => [{ range: '모든 성분에 곱하기 k', min: -1, max: 2, step: .5, get: () => S.q[0], set: v => S.set(0, v), fmt: v => '× ' + neg(v) }, { range: '모든 성분에 더하기 c', min: -120, max: 240, step: 60, get: () => S.q[1], set: v => S.set(1, v), fmt: v => (v < 0 ? '− ' : '+ ') + Math.abs(v) }, { range: '달 사진을 섞는 비율 t', min: 0, max: 1, step: .25, get: () => S.q[2], set: v => S.set(2, v), fmt: v => num(v) }, { btn: '처음 사진으로', run: () => { S.q = [1, 0, 0]; SFX.play('click'); } }],
      tick(S, dt) { S.dt = dt; if (S.win) { S.win -= dt; if (S.win <= 0) { S.win = 0; S.i = Math.min(2, S.i + 1); if (S.done < 3) S.q = [1, 0, 0]; } } },
      back(P) { land(P, 'teal'); wood(P, 50, 14, N * C + 14, N * C + 14); P.r(56, 20, N * C + 2, N * C + 2, INK); wood(P, 184, 14, 62, 62); P.r(190, 20, 50, 50, INK); },
      draw(P, S, T) {
        const im = (q, x, y, c) => { for (let i = 0; i < N * N; i++) P.r(x + (i % N) * c, y + Math.floor(i / N) * c, c, c, RAMP(S.f(q, i))); }; im(S.q, 57, 21, C); const t = TG[S.i]; im(t.slice(1), 191, 21, 3); T(215, 10, `본보기: ${t[0]}`, 'tag'); T(97, 10, S.win ? '똑같아요!' : '내 사진', S.win ? 'gold' : 'tag');
        /* 확대: 3 × 3 칸의 수 */ const cx = 7, cy = 5; P.r(56 + cx * C, 20 + cy * C, C * 3 + 2, C * 3 + 2, '#ff8f7a').r(57 + cx * C, 21 + cy * C, C * 3, C * 3, '#fff'); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) P.r(57 + (cx + i) * C, 21 + (cy + j) * C, C, C, RAMP(S.f(S.q, (cy + j) * N + cx + i))); dash(P, 58 + (cx + 3) * C, 21 + cy * C, 160, 84, '#ff8f7a'); dash(P, 58 + (cx + 3) * C, 22 + (cy + 3) * C, 160, 132, '#ff8f7a'); P.r(160, 84, 80, 50, INK); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const v = S.f(S.q, (cy + j) * N + cx + i); P.r(161 + i * 26, 85 + j * 16, 26, 16, RAMP(v)); T(174 + i * 26, 93 + j * 16, R(v), v < 140 ? 'lite' : 'num'); }
        const [k, c, m] = S.q; T(97, 114, `${k === 1 ? '' : neg(k) + ' × '}${m ? `(${num(1 - m)}A + ${num(m)}B)` : 'A'}${c ? (c < 0 ? ' − ' : ' + ') + Math.abs(c) : ''}`, 'gold'); who(P, S, me(), 34, 158, { joy: S.step === 2 || S.win }); who(P, S, 'koala', 264, 158, { flip: true, joy: S.win }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('사진의 크기', '16 × 16 행렬'), row('A', '내 얼굴 사진'), row('B', '달 사진'), row('0 보다 작거나 240 보다 크면', '0 · 240 으로 맞춘다', 'dim')),
      end: () => ({ ok: 0, fact: '모든 성분에 60 을 더하면 밝아지고, −1 을 곱하고 240 을 더하면 음화가 돼요', why: '사진이 행렬이니 사진을 바꾸는 일은 행렬의 계산이에요. 같은 수를 더하면 밝기가, 수를 곱하면 밝고 어두운 차이(대비)가 바뀌어요. 두 사진의 행렬에 0.5 씩 곱해 더하면 겹쳐 보이지요. 인공지능은 이렇게 바꾼 사진까지 함께 배워 어두운 사진도 잘 알아보게 된답니다.', key: 'A + cE (모든 성분에 c 더하기) · kA (실수배) · (1 − t)A + tB (두 이미지의 합성)' })
    });
  }

  /* ═══ 번개를 찾아라: 쌍곡선 [12기하01-03] ═══ */
  {
    const U = 10, OX = 112, OY = 78, X = x => OX + x * U, Y = y => OY - y * U, F = [[-5, 0], [5, 0], [0, -6]], P0 = [3.75, 3], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), D1 = 6, D3 = d(P0, F[2]) - d(P0, F[1]);
    const post = (P, x, y, c) => { P.ell(x, y + 5, 9, 3, 'rgba(20,24,40,.4)').r(x - 6, y - 7, 13, 12, INK).r(x - 5, y - 6, 11, 10, '#efe3cc').poly([[x - 9, y - 6], [x + 9, y - 6], [x, y - 14]], INK).poly([[x - 7, y - 7], [x + 7, y - 7], [x, y - 12]], c).r(x - 2, y - 2, 5, 6, INK).r(x - 1, y - 1, 3, 5, '#ffd86a'); };
    LAB.def('thunder', {
      btn: '번개 자리 찾기', host: 'hedgehog', ground: { none: true },
      ask: { q: '번개가 쳤는데, 서쪽 초소는 동쪽 초소보다 천둥을 18초 늦게 들었어요. 「두 초소까지의 거리의 차가 6km」라는 것만 알 때, 번개가 친 곳은 어디일까요?', c: ['두 초소의 한가운데', '동쪽 초소를 중심으로 하는 원 위의 어딘가', '두 초소를 초점으로 하는 쌍곡선 위의 어딘가'] },
      todo: '깃발을 끌어 옮겨서 두 거리의 차가 6km 인 곳을 찾고 점을 찍어 보세요. 다섯 곳을 찾으면 숨은 모양이 드러나요.',
      init(S) { S.q = [0, 4]; S.pts = []; S.third = 0; S.hit = 0; S.fl = 2; S.set = (x, y) => { S.q = [clamp(x, -9.6, 10), clamp(y, -7, 6.4)]; }; S.dif = () => d(S.q, F[0]) - d(S.q, F[1]); S.ok = () => Math.abs(S.dif() - D1) < .22; S.ok3 = () => Math.abs(d(S.q, F[2]) - d(S.q, F[1]) - D3) < .4; },
      goals: S => [['거리의 차가 6km 인 곳에 점 찍기', S.pts.length, 5], ['남쪽 초소의 소식까지 듣고 번개 자리 찾기', S.hit, 1]],
      ctl: S => [{ btn: '여기에 점 찍기', main: true, run: () => { if (!S.ok()) { SFX.play('wrong'); S.say = '차가 6km 가 아니에요'; return; } if (S.pts.some(p => d(p, S.q) < 1)) { S.say = '조금 더 떨어진 곳을 찾아보세요'; SFX.play('wrong'); return; } S.pts.push(S.q.slice()); S.say = ''; SFX.play(S.pts.length === 5 ? 'right' : 'acorn'); burst(S, X(S.q[0]), Y(S.q[1]), 12, PARTY); }, off: () => S.pts.length > 4 }, { btn: '남쪽 초소에 물어보기', run: () => { S.third = 1; S.say = ''; SFX.play('open'); }, off: () => S.pts.length < 5 || !!S.third }, { btn: '번개는 여기!', main: true, run: () => { if (d(S.q, P0) < .55) { S.hit = 1; S.fl = 1.6; S.q = P0.slice(); SFX.play('right'); burst(S, X(P0[0]), Y(P0[1]), 26, PARTY); } else { SFX.play('wrong'); S.say = '두 조건이 모두 맞는 곳이에요'; } }, off: () => !S.third || !!S.hit }, ...[['←', -1, 0], ['→', 1, 0], ['↑', 0, 1], ['↓', 0, -1]].map(([t, a, b]) => ({ btn: t, run: () => S.set(S.q[0] + a * .25, S.q[1] + b * .25) }))],
      hot: (S, x, y) => near(x, y, X(S.q[0]), Y(S.q[1]) - 6, 13), drag(S, x, y, first) { if (x > 214) return false; S.set((x - OX) / U, (OY - y) / U); S.say = ''; },
      tick(S, dt) { S.dt = dt; S.fl = Math.max(0, S.fl - dt); },
      back(P) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) { const n = noise(x / 16, y / 11, 4); P.r(x, y, 2, 1, n > .62 ? '#4c6a68' : n < .3 ? '#3b5560' : '#435f64'); } for (let i = 0; i < 40; i++) { const x = hash(i, 1, 3) * 210, y = hash(i, 2, 3) * 156; P.r(x, y - 3, 1, 3, '#2f4650').ell(x, y - 5, 3, 3, '#35504f').ell(x, y - 6, 2, 1.6, '#4f7468'); } for (let x = -9; x <= 9; x += 3) P.r(X(x), 0, 1, H, 'rgba(255,255,255,.05)'); for (let y = -6; y <= 6; y += 3) P.r(0, Y(y), 214, 1, 'rgba(255,255,255,.05)'); P.r(214, 0, 74, H, '#2c3350').r(213, 0, 2, H, INK); for (let i = 0; i < 20; i++) P.p(218 + hash(i, 4, 3) * 66, hash(i, 5, 3) * 90, '#aab2e0'); },
      draw(P, S, T) {
        const [qx, qy] = S.q, d1 = d(S.q, F[0]), d2 = d(S.q, F[1]), ok = S.ok(); if (S.pts.length > 4) for (let y = -72; y <= 72; y++) { const yy = y / 10, x = 3 * Math.sqrt(1 + yy * yy / 16); P.r(X(x), Y(yy), 2, 1, '#ffe27a'); if (y % 3) P.r(X(-x), Y(yy), 1, 1, 'rgba(255,226,122,.35)'); } 
        if (S.third) { for (let y = -70; y <= 66; y++) { let pv = null; for (let x = -40; x <= 100; x++) { const p = [x / 10, y / 10], v = d(p, F[2]) - d(p, F[1]) - D3; if (pv !== null && pv * v <= 0) P.r(X(p[0]), Y(p[1]), 2, 1, '#8fd3f4'); pv = v; } } for (let x = -40; x <= 100; x++) { let pv = null; for (let y = -70; y <= 66; y++) { const p = [x / 10, y / 10], v = d(p, F[2]) - d(p, F[1]) - D3; if (pv !== null && pv * v <= 0) P.r(X(p[0]), Y(p[1]), 1, 2, '#8fd3f4'); pv = v; } } }
        for (const p of S.pts) ballAt(P, X(p[0]), Y(p[1]), 2, GOLD); post(P, X(-5), Y(0), RED); post(P, X(5), Y(0), BLUE); if (S.third) post(P, X(0), Y(-6), LEAF); T(X(-5), Y(0) + 13, '서쪽 초소', 'lite'); T(X(5) + 27, Y(0) - 7, '동쪽 초소', 'lite'); if (S.third) T(X(0) + 30, Y(-6), '남쪽 초소', 'lite');
        P.line(X(qx), Y(qy), X(-5), Y(0), ok ? '#ffd24a' : '#ff9f8a', 1).line(X(qx), Y(qy), X(5), Y(0), ok ? '#ffd24a' : '#8fc4ea', 1); if (S.third) P.line(X(qx), Y(qy), X(0), Y(-6), '#b9e59a', 1); T((X(qx) + X(-5)) / 2, (Y(qy) + Y(0)) / 2 - 6, fx(d1, 1), 'red'); T((X(qx) + X(5)) / 2 + 8, (Y(qy) + Y(0)) / 2 - 6, fx(d2, 1), 'blue'); flag(P, X(qx), Y(qy) + 1, ok ? GOLD : '#ffffff', S.t); P.ell(X(qx), Y(qy) + 1, 2, 1, INK);
        if (S.fl > 0 || S.hit) { const a = S.fl > 1.2 || (S.fl > .2 && Math.floor(S.t * 14) % 2); if (S.fl > 0 && a) P.r(0, 0, W, H, 'rgba(255,250,220,.28)'); if (S.hit) { const x = X(P0[0]), y = Y(P0[1]); P.poly([[x + 4, y - 42], [x + 14, y - 42], [x + 6, y - 24], [x + 12, y - 24], [x, y], [x + 3, y - 18], [x - 3, y - 18]], INK).poly([[x + 6, y - 40], [x + 11, y - 40], [x + 4, y - 22], [x + 9, y - 22], [x + 2, y - 6], [x + 5, y - 20], [x, y - 20]], '#ffe27a'); } }
        T(250, 14, `거리의 차`, 'lite'); T(250, 30, `${fx(d1 - d2, 1)}km`, ok ? 'gold' : 'lab'); if (S.third) { T(250, 48, '남쪽 − 동쪽', 'lite'); T(250, 63, `${fx(d(S.q, F[2]) - d2, 1)}km`, S.ok3() ? 'gold' : 'lab'); T(250, 78, `목표 ${fx(D3, 1)}km`, 'blue'); } T(106, 10, S.hit ? '찾았어요! 두 곡선이 만나는 곳' : S.say || (S.pts.length < 5 ? `찍은 점 ${S.pts.length} / 5` : S.third ? '두 곡선이 만나는 곳을 찾으세요' : '점들이 쌍곡선을 이뤄요'), S.hit ? 'gold' : S.say ? 'red' : 'tag'); who(P, S, me(), 232, 158, { joy: S.step === 2 || S.hit, air: true }); who(P, S, 'hedgehog', 268, 158, { flip: true, joy: S.hit, air: true }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('소리의 빠르기', '1km 를 가는 데 약 3초'), row('18초 늦게 들었다면', '6km 더 멀다'), row('서쪽까지 − 동쪽까지', `${fx(d(S.q, F[0]), 1)} − ${fx(d(S.q, F[1]), 1)} = ${fx(S.dif(), 1)}`), row('쌍곡선의 식', S.pts.length > 4 ? '{x²/9} − {y²/16} = 1' : '?', 'dim')),
      end: () => ({ ok: 2, fact: '거리의 차가 6 인 점들은 쌍곡선 {x²/9} − {y²/16} = 1 위에 있어요', why: '두 점(초점)까지의 거리의 차가 늘 같은 점들을 모으면 쌍곡선이 돼요. 초소가 둘이면 쌍곡선 하나까지만 알 수 있고, 초소를 하나 더하면 쌍곡선이 하나 더 생겨 두 곡선이 만나는 곳이 바로 번개 자리지요. 배와 비행기의 자리를 찾는 데에도 이 방법을 써 왔어요.', key: '쌍곡선 {x²/a²} − {y²/b²} = 1 — 거리의 차 2a, 초점 (±c, 0), c² = a² + b²' })
    });
  }

  /* ═══ 추세선 긋기: 손실함수 [12인수04-02] [12인수04-03] ═══ */
  {
    const D = [[1, 2.5], [2, 3.4], [3, 6.8], [4, 7.4], [5, 10.9], [6, 11.6]], GX = 26, GY = 120, X = x => GX + x * 15, Y = y => GY - y * 5.1, loss = a => D.reduce((s, [x, y]) => s + (y - a * x) ** 2, 0) / 6, LX = 176, LY = 98, lx = a => LX + a * 24, ly = v => LY - Math.min(66, v * 1.45);
    LAB.def('trend', {
      btn: '추세선 긋기', host: 'koala', ground: { none: true },
      ask: { q: '코알라가 x시간 동안 딴 유칼립투스 잎 y장을 점으로 찍었어요. 점들에 가장 잘 맞는 직선 y = ax 를 고르려면 무엇을 견주어야 할까요?', c: ['직선이 지나는 점의 개수', '점과 직선 사이의 세로 차이를 제곱해 평균 낸 값', '직선이 가파른 정도'] },
      todo: '기울기 a 를 바꿔 가며 손실을 기록해 보세요. 빨간 정사각형이 작을수록 잘 맞는 직선이에요.',
      init(S) { S.a = .8; S.v = .8; S.log = {}; S.best = 0; S.pred = 0; S.x = 0; S.rec = () => { const k = R(S.a * 10) / 10; S.log[k] = loss(k); SFX.play('stamp'); if (k === 2 && !S.best) { S.best = 1; SFX.play('right'); burst(S, lx(2), ly(loss(2)), 20, PARTY); } }; },
      goals: S => [['기울기를 바꿔 손실 기록하기', Object.keys(S.log).length, 5], ['손실이 가장 작은 기울기 찾기', S.best, 1], ['그 직선으로 8시간일 때를 예측하기', S.pred, 1]],
      ctl: S => [{ range: '기울기 a', min: 0, max: 4, step: .1, get: () => S.a, set: v => { S.a = R(v * 10) / 10; S.x = 0; }, fmt: v => 'a = ' + num(R(v * 10) / 10) }, { btn: '손실 기록하기', main: true, run: S.rec }, { btn: '8시간일 때 예측하기', run: () => { S.x = .01; if (R(S.a * 10) === 20) { S.pred = 1; SFX.play('right'); } else SFX.play('wrong'); }, off: () => !S.best }],
      hot: (S, x, y) => x > GX && x < 160 && Math.abs(y - Y(S.a * (x - GX) / 15)) < 9, drag(S, x, y) { if (x < GX + 14 || x > 164) return false; S.a = clamp(R((GY - y) / 5.1 / ((x - GX) / 15) * 10) / 10, 0, 4); S.x = 0; },
      tick(S, dt) { S.dt = dt; S.v = lerp(S.v, S.a, Math.min(1, dt * 10)); if (S.x) S.x = Math.min(1, S.x + dt * 1.4); },
      back(P) { land(P, 'teal', { near: true }); panel(P, 14, 14, 148, 118, '#34473f'); axes(P, GX, GY, 132, 102); for (let i = 1; i <= 8; i++) P.r(X(i), GY - 1, 1, 3, '#dfe8d8'); panel(P, 172, 24, 104, 86, '#2f3f58'); axes(P, LX, LY, 98, 68); for (let i = 1; i <= 4; i++) P.r(lx(i), LY - 1, 1, 3, '#dfe8d8'); },
      draw(P, S, T) {
        const a = S.v; for (const [x, y] of D) { const e = Math.abs(y - a * x), s = Math.min(52, e * 5.1), y0 = Math.min(Y(y), Math.max(24, Y(a * x))); if (s > .6) P.r(X(x), y0, s, s, 'rgba(255,120,100,.28)').r(X(x), y0, 1, s, '#ff8f7a').r(X(x) + s, y0, 1, s, '#ff8f7a').r(X(x), y0, s, 1, '#ff8f7a').r(X(x), y0 + s, s + 1, 1, '#ff8f7a'); } const mxx = a > 0 ? Math.min(8.6, 19 / a) : 8.6; P.line(X(0), Y(0), X(mxx), Y(a * mxx), INK, 3).line(X(0), Y(0), X(mxx), Y(a * mxx), '#ffe27a', 2); D.forEach(([x, y]) => { P.ell(X(x), Y(y), 4, 3, INK).ell(X(x), Y(y), 3, 2, '#8fcf6a').r(X(x) + 2, Y(y) - 4, 2, 2, INK); });
        if (S.x) { const y = S.a * 8 * S.x; dash(P, X(8), GY, X(8), Y(Math.min(19, y)), '#8fd3f4', 1, 2, 2); if (S.x === 1) { ballAt(P, X(8), Y(Math.min(19, y)), 3, '#8fd3f4'); T(X(8) - 16, Y(Math.min(19, y)) - 9, `약 ${fx(S.a * 8, 0)}장`, 'blue'); } } T(X(8), GY + 7, 8, 'lite'); T(X(4), GY + 7, 4, 'lite'); T(GX + 9, 21, '잎', 'lite'); T(X(6.2), GY + 7, '시간', 'lite'); T(74, 11, `y = ${num(S.a)}x`, 'tag');
        const v = loss(a), ks = Object.keys(S.log).map(Number).sort((p, q) => p - q); if (ks.length > 4) curve(P, lx(0), lx(4), x => { const q = loss((x - LX) / 24); return q > 45.5 ? null : ly(q); }, 'rgba(143,211,244,.7)', 1); for (const k of ks) ballAt(P, lx(k), ly(S.log[k]), 2, k === 2 ? GOLD : '#8fd3f4'); if (v <= 45.5) { P.r(lx(a), ly(v), 1, LY - ly(v), 'rgba(255,143,122,.7)'); ballAt(P, lx(a), ly(v), 3, RED); } for (let i = 1; i <= 4; i++) T(lx(i), LY + 6, i, 'lite'); T(LX + 14, 31, '손실', 'lite'); T(224, 17, `손실 ${fx(loss(S.a), 2)}`, S.a === 2 ? 'gold' : 'tag'); T(lx(4) - 4, LY - 7, 'a', 'lite');
        who(P, S, me(), 192, 159, { joy: S.step === 2 || S.pred }); who(P, S, 'koala', 254, 159, { flip: true, joy: S.best }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('손실 L(a)', '(실제 − 예측)² 의 평균'), row(`a = ${num(S.a)} 일 때`, fx(loss(S.a), 2)), row('가장 작았던 손실', Object.keys(S.log).length ? fx(Math.min(...Object.values(S.log)), 2) : '–'), row('L(a) 의 모양', Object.keys(S.log).length > 4 ? 'a 에 대한 이차함수' : '?', 'dim')),
      end: () => ({ ok: 1, fact: '기울기 a = 2 일 때 손실이 가장 작아요 — 8시간이면 약 16장', why: '차이를 그냥 더하면 위쪽 차이와 아래쪽 차이가 서로 지워져요. 그래서 제곱한 다음 평균을 내요. 이 값은 a 에 대한 이차함수라 바닥이 하나뿐인 골짜기 모양이고, 그 바닥이 가장 잘 맞는 기울기예요. 인공지능은 이 골짜기를 경사하강법으로 내려가며 배운답니다.', key: 'L(a) = {1/n}Σ(yᵢ − axᵢ)² — 평균제곱오차가 가장 작은 직선이 추세선' })
    });
  }
})();
