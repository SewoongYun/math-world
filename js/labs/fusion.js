/* 수학과 문화 · 실용 통계 섬의 체험 (2022 개정 교육과정). 쓰는 법은 js/labs.js 맨 위 */
(() => {
  const LAB = window.LAB, SFX = window.SFX, K = LAB.kit, { hash, noise, mix, dk, lt, W, H, R, TAU, INK, CR, WOOD, WD, RED, GOLD, BLUE, ORG, LEAF, G, clamp, lerp, fx, num, row, list, box, wood, ballAt, cloud, flower, tree, flag, who, me, burst, bits, PARTY, panel, paper, dash, curve, axes, acorn, star, arrow, land, neg, sg, rnd, near, inBox } = K;
  /* 천막 무대: 축제 섬의 배경 */
  const tent = (P, a = RED, b = CR) => { for (let i = 0; i < 24; i++) { P.r(i * 12, 0, 12, 9, i % 2 ? a : b).ell(i * 12 + 6, 9, 6, 4, i % 2 ? a : b); } P.r(0, 0, W, 1, INK); for (let i = 0; i < 23; i++) { const y = 18 + Math.sin(i / 23 * Math.PI) * 5; P.poly([[i * 13 - 3, y], [i * 13 + 6, y], [i * 13 + 1, y + 7]], PARTY[i % 5]); } };

  /* ═══ 피타고라스 하프: 음악과 수학 [12수문01-01] ═══ */
  {
    const F0 = 262, X0 = 40, U = 3, GOOD = { 30: ['1/2', '한 옥타브 위의 도'], 40: ['2/3', '솔'], 45: ['3/4', '파'], 48: ['4/5', '미'], 36: ['3/5', '라'] }, SC = [1, 8 / 9, 64 / 81, 3 / 4, 2 / 3, 16 / 27, 128 / 243, 1 / 2], NM = ['도', '레', '미', '파', '솔', '라', '시', '도'];
    LAB.def('harp', {
      btn: '줄 튕기기', host: 'parrot', ground: { none: true },
      ask: { q: '길이가 60cm 인 줄을 튕기면 「도」 소리가 나요. 줄의 길이를 꼭 반으로 줄이면 어떤 소리가 날까요?', c: ['한 옥타브 위의 「도」', '바로 위의 「레」', '훨씬 낮은 소리'] },
      todo: '아래 줄의 받침을 옮겨 길이를 바꾸고 두 줄을 같이 튕겨 보세요. 소리가 잘 어울리는 길이를 찾아요.',
      init(S) { S.l = 55; S.a = 0; S.b = 0; S.got = new Set(); S.bad = 0; S.song = -1; S.play = () => { S.a = S.b = 1; S.heard = S.l; SFX.note(F0, 1.4); SFX.note(F0 * 60 / S.l, 1.4); if (GOOD[S.l]) { if (!S.got.has(S.l)) { S.got.add(S.l); burst(S, X0 + S.l * U, 96, 16, PARTY); } } else if (S.l < 60) S.bad++; }; },
      goals: S => [['잘 어울리는 길이 찾기', S.got.size, 3], ['어울리지 않는 길이도 들어 보기', S.bad, 1], ['피타고라스 음계 들어 보기', S.sang || 0, 1]],
      ctl: S => [{ range: '아래 줄의 길이', min: 30, max: 60, step: 1, get: () => S.l, set: v => { S.l = v; S.heard = 0; }, fmt: v => v + 'cm', off: () => S.song >= 0 }, { btn: '두 줄 같이 튕기기', main: true, run: S.play, off: () => S.song >= 0 }, { btn: '아래 줄만', run: () => { S.b = 1; SFX.note(F0 * 60 / S.l, 1.4); }, off: () => S.song >= 0 }, { btn: '피타고라스 음계 연주', run: () => { S.song = 0; S.w = 0; }, off: () => S.song >= 0 || S.got.size < 3 }],
      hot: (S, x, y) => near(x, y, X0 + S.l * U, 98, 12), drag(S, x, y, first) { if (S.song >= 0) return false; if (first && !near(x, y, X0 + S.l * U, 98, 16)) { if (y > 50 && y < 78) { S.a = 1; SFX.note(F0, 1.4); } else if (y > 82 && y < 112) { S.b = 1; SFX.note(F0 * 60 / S.l, 1.4); } return false; } const v = clamp(R((x - X0) / U), 30, 60); if (v !== S.l) { S.l = v; S.heard = 0; } },
      tick(S, dt) { S.dt = dt; S.a = Math.max(0, S.a - dt * .7); S.b = Math.max(0, S.b - dt * .7); if (S.song >= 0) { S.w -= dt; if (S.w <= 0) { if (S.song >= 8) { S.song = -1; S.sang = 1; SFX.play('acorn'); } else { S.w = .42; S.b = 1; SFX.note(F0 / SC[S.song], .7); S.song++; } } } },
      back(P) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) P.r(x, y, 2, 1, y < 122 ? (Math.floor(x / 14) % 2 ? '#7a3f58' : '#8a4a64') : y < 125 ? INK : (x + y * 3) % 44 < 2 ? '#a8744c' : '#c08a5a'); for (let i = 0; i < 14; i++) P.r(i * 21, 0, 11, 122, 'rgba(255,220,230,.05)'); tent(P, '#e0a030', CR);
        P.r(X0 - 16, 52, 212, 66, INK).r(X0 - 15, 53, 210, 64, '#c98f5c').r(X0 - 15, 53, 210, 4, '#e8bc8a').r(X0 - 15, 111, 210, 6, '#a8744c'); P.ell(X0 + 90, 84, 16, 12, INK).ell(X0 + 90, 84, 14, 10, '#4a2f22'); for (let c = 0; c <= 60; c += 5) P.r(X0 + c * U, 111, 1, c % 10 ? 3 : 5, INK); P.r(X0 - 3, 58, 4, 48, INK).r(X0 - 2, 59, 2, 46, '#f0dcb0').r(X0 + 60 * U - 1, 58, 4, 24, INK).r(X0 + 60 * U, 59, 2, 22, '#f0dcb0');
      },
      draw(P, S, T) {
        const str = (y, l, amp, c, f) => { for (let x = 0; x <= l * U; x++) { const d = Math.sin(x / (l * U) * Math.PI) * amp * 6 * Math.sin(S.t * f); P.r(X0 + x, y + d, 1, 2, c).p(X0 + x, y + d + 2, 'rgba(60,40,30,.5)'); if (amp > .1 && x % 2) P.p(X0 + x, y - d, 'rgba(255,240,200,.5)'); } };
        str(68, 60, S.a, '#fff3c4', 34); const l = S.song > 0 ? 60 * SC[S.song - 1] : S.l; str(98, l, S.b, '#ffcf6a', 34 * 60 / l); if (l < 60) P.r(X0 + l * U, 98, (60 - l) * U, 1, 'rgba(60,40,30,.35)'); const x = X0 + l * U; P.poly([[x - 7, 110], [x + 7, 110], [x, 93]], INK).poly([[x - 5, 109], [x + 5, 109], [x, 96]], RED);
        T(X0 - 26, 68, '도', 'lab'); T(X0 - 26, 98, S.song > 0 ? NM[S.song - 1] : S.heard && GOOD[S.heard] ? GOOD[S.heard][1].split(' ').pop() : '?', 'lab'); for (const c of [0, 30, 60]) T(X0 + c * U, 122, c + 'cm', 'lite');
        /* 두 소리의 물결 */ panel(P, 240, 42, 42, 72, '#2f4358'); for (let i = 0; i < 72; i++) { const w = i / 72 * TAU * 6, a = Math.sin(w), b = Math.sin(w * 60 / l), on = Math.abs(a) < .13 && Math.abs(b) < .2 && Math.cos(w) * Math.cos(w * 60 / l) > 0; P.r(251 + a * 8, 42 + i, 2, 1, '#fff3c4').r(270 + b * 8, 42 + i, 2, 1, '#ffcf6a'); if (on) P.r(240, 42 + i, 42, 1, '#ff8f7a'); } T(259, 131, '물결이 만나는 곳', 'lite');
        if (S.heard) { const g = GOOD[S.heard]; T(130, 36, g ? `길이가 {${g[0]}} 이면 ${g[1]} — 잘 어울려요!` : S.heard === 60 ? '똑같은 소리예요' : `60 : ${S.heard} — 왠지 어긋나는 느낌`, g ? 'gold' : 'lab'); } for (let i = 0; i < 5; i++) if (S.a + S.b > .2) { const k = (S.t * .6 + i / 5) % 1; P.r(60 + i * 36 + Math.sin(S.t * 2 + i) * 4, 48 - k * 24, 1, 7, PARTY[i]).ell(59 + i * 36 + Math.sin(S.t * 2 + i) * 4, 55 - k * 24, 2, 1.6, PARTY[i]); }
        who(P, S, me(), 92, 157, { joy: S.step === 2 || S.a > .4 }); who(P, S, 'parrot', 176, 157, { flip: true, joy: S.b > .4 }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('길이의 비 60 : ' + S.l, GOOD[S.l] ? GOOD[S.l][0] + ' 배' : S.l === 60 ? '1배' : `${S.l}/60 배`), row('1초에 떨리는 횟수', `${F0} · ${R(F0 * 60 / S.l)}번`), row('찾은 길이', [...S.got].sort((a, b) => a - b).map(v => GOOD[v][0]).join(', ') || '–'), row('짧을수록', '빨리 떨려 높은 소리', 'dim')),
      end: () => ({ ok: 0, fact: '길이가 1/2 이면 한 옥타브 위의 도, 2/3 이면 솔, 3/4 이면 파', why: '줄의 길이가 반이 되면 떨리는 횟수는 두 배가 돼요. 두 소리의 물결이 자주 딱딱 만날수록 잘 어울려 들리는데, 길이의 비가 1 : 2, 2 : 3, 3 : 4 처럼 작은 자연수로 되면 그렇답니다. 피타고라스는 2/3 를 거듭 곱하고 옥타브를 맞춰 음계를 만들었다고 해요.', key: '(떨리는 횟수) 는 (줄의 길이) 에 반비례 — 1 : 2 옥타브, 2 : 3 완전5도, 3 : 4 완전4도' })
    });
  }

  /* ═══ 쪽매맞춤 광장: 미술과 수학 [12수문01-02] ═══ */
  {
    const CX = 104, CY = 82, L = 27, PC = { 3: '#f7c74e', 4: '#6fb6e0', 5: '#ef8f9f', 6: '#8fcf7a', 8: '#a98fe0' }, NM = { 3: '정삼각형', 4: '정사각형', 5: '정오각형', 6: '정육각형', 8: '정팔각형' }, ang = n => 180 - 360 / n, rad = d => d * Math.PI / 180;
    const pts = (x, y, n, a0, l) => { const p = [[x, y]]; let a = a0; for (let i = 0; i < n - 1; i++) { x += Math.cos(rad(a)) * l; y -= Math.sin(rad(a)) * l; p.push([x, y]); a += 360 / n; } return p; };
    const tile = (P, p, c, o = {}) => { P.poly(p, c); const mx = p.reduce((s, q) => s + q[0], 0) / p.length, my = p.reduce((s, q) => s + q[1], 0) / p.length; if (!o.flat) P.poly(p.map(q => [mx + (q[0] - mx) * .72, my + (q[1] - my) * .72 - .6]), lt(c, .24)); for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; P.line(p[i][0], p[i][1], q[0], q[1], INK); } };
    LAB.def('tiles', {
      btn: '타일 붙이기', host: 'parrot', ground: { none: true },
      ask: { q: '한 가지 모양의 정다각형 타일만으로 바닥을 빈틈없이 덮으려고 해요. 덮을 수 없는 모양은 무엇일까요?', c: ['정삼각형', '정오각형', '정육각형'] },
      todo: '가운데 점 둘레에 타일을 붙여 보세요. 한 점에 모인 각이 딱 360° 가 되면 바닥이 채워져요.',
      init(S) { S.p = []; S.ok = new Set(); S.mix = new Set(); S.no = 0; S.k = 0; S.sum = () => S.p.reduce((s, n) => s + ang(n), 0); S.add = n => { if (S.done || S.over) return; S.p.push(n); S.pop = 1; const s = S.sum(); SFX.play('land'); if (Math.abs(s - 360) < .01) { S.done = true; S.k = .01; const u = new Set(S.p); if (u.size === 1) S.ok.add(n); else S.mix.add(S.p.slice().sort().join()); SFX.play('right'); burst(S, CX, CY, 26, PARTY); } else if (s > 360 || (S.p.length > 1 && 360 - s < 60)) { S.over = true; S.no++; S.wait = .4; } }; S.clear = () => { S.p = []; S.done = S.over = false; S.k = 0; }; },
      goals: S => [['한 가지로 바닥을 덮는 정다각형 모두 찾기', S.ok.size, 3], ['두 가지 넘게 섞어서 덮기', S.mix.size, 1], ['빈틈이 남거나 겹치는 경우 보기', S.no, 1]],
      ctl: S => [...[3, 4, 5, 6, 8].map(n => ({ btn: NM[n], run: () => S.add(n), off: () => !!(S.done || S.over) })), { btn: '걷어 내고 다시', main: true, run: () => { S.clear(); SFX.play('click'); }, off: () => !S.p.length }],
      tick(S, dt) { S.dt = dt; S.pop = Math.max(0, (S.pop || 0) - dt * 4); if (S.done) S.k = Math.min(1, S.k + dt * .7); if (S.wait) { S.wait -= dt; if (S.wait <= 0) { S.wait = 0; SFX.play('wrong'); } } },
      back(P) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) { const n = noise(x / 10, y / 8, 5); P.r(x, y, 2, 1, n > .6 ? '#ded0b8' : n < .3 ? '#cdbda2' : '#d6c7ad'); } P; },
      draw(P, S, T) {
        const s = S.sum(), clip = p => p.every(q => q[0] > -40 && q[0] < 240 && q[1] > -40 && q[1] < 200), grow = S.k * 190, put = (x, y, n, a, c) => { const p = pts(x, y, n, a, L), mx = p.reduce((u, q) => u + q[0], 0) / n, my = p.reduce((u, q) => u + q[1], 0) / n; if (Math.hypot(mx - CX, my - CY) < grow && clip(p) && mx < 215) tile(P, p, c); };
        if (S.done) { /* 온 바닥으로 번짐 */ const u = [...S.p].sort().join(), h = L * Math.sqrt(3) / 2; if (u === '4,4,4,4') for (let i = -7; i < 6; i++) for (let j = -5; j < 5; j++) put(CX + i * L, CY + j * L, 4, 0, (i + j) % 2 ? PC[4] : '#a4d6f2'); else if (u === '3,3,3,3,3,3') for (let j = -5; j < 6; j++) for (let i = -8; i < 8; i++) { const x = CX + i * L + (((j % 2) + 2) % 2) * L / 2, y = CY + j * h; put(x, y, 3, 0, PC[3]); put(x + L, y, 3, 60 + 0, '#f5b27a') || 0; } else if (u === '6,6,6') for (let i = -4; i < 5; i++) for (let j = -5; j < 6; j++) { const x = CX + i * L * 1.5, y = CY + j * h * 2 + (((i % 2) + 2) % 2) * h; put(x, y, 6, 0, ['#8fcf7a', '#b7e09a', '#6fb86a'][(((i % 2) + 2) % 2 + ((j % 3) + 3) * 1) % 3]); } else if (u === '4,8,8') { const D = L * (1 + Math.SQRT2), r = L / Math.SQRT2; for (let i = -3; i < 4; i++) for (let j = -3; j < 4; j++) { const x = CX + i * D, y = CY + j * D; put(x, y, 8, 0, (i + j) % 2 ? '#c3aef0' : PC[8]); put(x + L, y, 4, -45, PC[4]); void r; } } else if (u === '3,3,6,6') for (let j = -4; j < 5; j++) for (let i = -4; i < 5; i++) { const x = CX + i * L * 2 + j * L, y = CY + j * h * 2; put(x, y, 6, 0, PC[6]); put(x, y, 3, -60, PC[3]); put(x + L, y, 3, 60 - 60 + 0, '#f5b27a') || 0; } }
        let a = S.done && [...S.p].sort().join() === '4,8,8' ? 0 : 0; const full = S.done && ['4,4,4,4', '3,3,3,3,3,3', '6,6,6', '4,8,8', '3,3,6,6'].includes([...S.p].sort().join()) && S.k > .3; if (!full) S.p.forEach((n, i) => { const l = L * (i === S.p.length - 1 ? 1 + S.pop * .35 : 1), over = a + ang(n) > 360.01; tile(P, pts(CX, CY, n, a, l), over ? '#e98a78' : PC[n]); a += ang(n); });
        if (S.over && s < 360) { P.poly([[CX, CY], [CX + Math.cos(rad(s)) * 30, CY - Math.sin(rad(s)) * 30], [CX + 30, CY]], 'rgba(217,72,56,.5)'); T(CX + Math.cos(rad((s + 360) / 2)) * 46, CY - Math.sin(rad((s + 360) / 2)) * 46, `${fx(360 - s, 0)}° 빈틈`, 'red'); } else if (S.over) T(CX, CY + 60, `${fx(s - 360, 0)}° 겹쳐요`, 'red'); if (!full) ballAt(P, CX, CY, 3, RED);
        P.r(204, 0, 84, H, '#8a4a64').r(203, 0, 2, H, INK); for (let i = 0; i < 6; i++) P.r(206 + i * 14, 0, 7, H, 'rgba(255,220,230,.06)'); T(246, 14, '한 점에 모인 각', 'tag'); const cx = 246, cy = 50; P.ell(cx, cy, 25, 25, INK).ell(cx, cy, 24, 24, '#fff6dc'); let q = 0; for (const n of S.p) { const e = Math.min(360, q + ang(n)); for (let d = q; d < e; d += 1.5) P.line(cx, cy, cx + Math.cos(rad(d)) * 22, cy - Math.sin(rad(d)) * 22, PC[n]); P.line(cx, cy, cx + Math.cos(rad(e)) * 23, cy - Math.sin(rad(e)) * 23, INK); q += ang(n); } P.ell(cx, cy, 9, 7, INK).ell(cx, cy, 8, 6, '#fff6dc'); T(cx, cy, fx(s, 0) + '°', 'num'); T(246, 84, s === 360 ? '딱 360°!' : s > 360 ? '360° 를 넘었어요' : `앞으로 ${fx(360 - s, 0)}°`, s === 360 ? 'gold' : 'lab');
        who(P, S, me(), 228, 156, { joy: S.step === 2 || S.done, air: true }); who(P, S, 'parrot', 264, 156, { flip: true, joy: S.done, air: true }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('붙인 타일', S.p.length ? S.p.map(n => ang(n) + '°').join(' + ') : '–'), row('합', fx(S.sum(), 0) + '°'), row('정n각형의 한 내각', '180° − 360° ÷ n', 'dim'), row('한 가지로 덮은 모양', [...S.ok].sort().map(n => NM[n]).join(', ') || '–')),
      end: () => ({ ok: 1, fact: '정삼각형 6개, 정사각형 4개, 정육각형 3개만 360° 를 딱 채워요', why: '바닥을 덮으려면 한 점에 모인 각의 합이 360° 여야 해요. 정오각형은 한 내각이 108° 라 셋이면 324°(36° 빈틈), 넷이면 432°(겹침)이지요. 그래서 한 가지 정다각형으로 덮는 방법은 딱 세 가지뿐이에요. 두 가지를 섞으면 정팔각형 둘과 정사각형 하나처럼 새로운 무늬도 만들 수 있어요.', key: '한 꼭짓점에 모인 각의 합 = 360° — 욕실 바닥, 조각보, 이슬람 무늬, 에셔의 그림' })
    });
  }

  /* ═══ 축제 투표소: 투표와 수학 [12수문02-04] ═══ */
  {
    const C = ['연날리기', '보물찾기', '가면춤'], CO = [BLUE, GOLD, '#ef8f9f'], GR = [[0, 2, 1], [1, 2, 0], [2, 1, 0]], M = ['다수결', '결선 투표', '점수 투표', '둘씩 겨루기'];
    const tally = (n, m) => { const f = [0, 1, 2].map(c => GR.reduce((s, g, i) => s + (g[0] === c ? n[i] : 0), 0)); if (m === 0) return { v: f, u: '표' }; if (m === 1) { const lo = f.indexOf(Math.min(...f)), v = [0, 1, 2].map(c => c === lo ? 0 : GR.reduce((s, g, i) => s + (g.find(x => x !== lo) === c ? n[i] : 0), 0)); return { v, u: '표', lo }; } if (m === 2) return { v: [0, 1, 2].map(c => GR.reduce((s, g, i) => s + n[i] * (2 - g.indexOf(c)), 0)), u: '점' }; const w = [0, 0, 0], d = []; for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) { const x = GR.reduce((s, g, i) => s + (g.indexOf(a) < g.indexOf(b) ? n[i] : 0), 0), y = n[0] + n[1] + n[2] - x; d.push([a, b, x, y]); if (x > y) w[a]++; else if (y > x) w[b]++; } return { v: w, u: '승', d }; };
    const win = t => { const m = Math.max(...t.v), i = t.v.indexOf(m); return t.v.filter(v => v === m).length > 1 ? -1 : i; };
    const icon = (P, c, x, y) => { if (c === 0) P.poly([[x, y - 9], [x + 7, y - 1], [x, y + 7], [x - 7, y - 1]], INK).poly([[x, y - 7], [x + 5, y - 1], [x, y + 5], [x - 5, y - 1]], BLUE).r(x, y - 7, 1, 12, '#fff').line(x, y + 7, x + 5, y + 12, INK); else if (c === 1) P.r(x - 8, y - 5, 17, 12, INK).r(x - 7, y - 4, 15, 4, '#d18f50').r(x - 7, y + 1, 15, 5, '#a8693c').r(x - 1, y - 1, 3, 4, GOLD); else P.ell(x, y, 8, 7, INK).ell(x, y, 7, 6, '#ef8f9f').r(x - 4, y - 2, 3, 2, INK).r(x + 2, y - 2, 3, 2, INK).r(x - 3, y + 2, 1, 1, INK).r(x - 2, y + 3, 5, 1, INK).r(x + 3, y + 2, 1, 1, INK).r(x - 6, y, 2, 2, '#ffd0d8').r(x + 5, y, 2, 2, '#ffd0d8'); };
    LAB.def('vote', {
      btn: '표 세어 보기', host: 'parrot', ground: { none: true },
      ask: { q: '축제에서 할 놀이를 투표로 정해요. 친구들의 마음(좋아하는 차례)은 그대로인데, 표를 세는 방법만 바꾸면 뽑히는 놀이도 바뀔 수 있을까요?', c: ['아니요, 마음이 같으면 결과도 같다', '네, 세는 방법에 따라 바뀔 수 있다', '표가 똑같이 나왔을 때만 바뀐다'] },
      todo: '네 가지 방법으로 세어 보고, 누가 뽑히는지 견주어 보세요. 모둠의 수도 바꿔 볼 수 있어요.',
      init(S) { S.n = [7, 6, 4]; S.m = -1; S.k = 0; S.r = {}; S.same = 0; S.count = m => { S.m = m; S.k = .001; SFX.play('open'); }; S.set = (i, v) => { if (S.n[i] === v) return; S.n = S.n.slice(); S.n[i] = v; S.r = {}; S.m = -1; SFX.play('click'); }; S.all = 0; S.orig = () => S.n.join() === '7,6,4'; },
      goals: S => [['네 방법으로 모두 세어 보기', S.all, 4], ['네 방법에서 모두 같은 놀이가 뽑히게 만들기', S.same, 1]],
      ctl: S => [...M.map((t, m) => ({ btn: t, on: () => S.m === m, run: () => S.count(m), off: () => S.k > 0 })), ...GR.map((g, i) => ({ range: `${C[g[0]]} > ${C[g[1]]} > ${C[g[2]]}`, min: 1, max: 9, step: 1, get: () => S.n[i], set: v => S.set(i, v), fmt: v => v + '명', off: () => S.k > 0 || S.all < 4 }))],
      tick(S, dt) { S.dt = dt; if (!S.k) return; S.k += dt / 1.4; if (S.k >= 1) { S.k = 0; const w = win(tally(S.n, S.m)); S.r[S.m] = w; if (S.orig()) S.all = Math.max(S.all, Object.keys(S.r).length); SFX.play('acorn'); if (w >= 0) burst(S, 62 + w * 82, 62, 18, PARTY); if (Object.keys(S.r).length === 4 && w >= 0 && Object.values(S.r).every(v => v === w)) { S.same = 1; SFX.play('right'); } } },
      back(P) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) P.r(x, y, 2, 1, y < 118 ? ((x + y) % 26 < 2 ? '#fbe3c4' : '#fff0d6') : y < 121 ? '#c98f5c' : y % 10 === 0 ? '#a8744c' : '#bd8655'); tent(P); for (let c = 0; c < 3; c++) { const x = 62 + c * 82; P.r(x - 30, 76, 61, 44, INK).r(x - 29, 77, 59, 42, lt(CO[c], .5)).r(x - 29, 77, 59, 4, '#fff').r(x - 12, 74, 25, 5, INK); P.r(x - 34, 118, 69, 3, WD); } },
      draw(P, S, T) {
        const t = S.m >= 0 ? tally(S.n, S.m) : null, mx = t ? Math.max(1, ...t.v) : 1, k = S.k ? S.k : 1, w = t && !S.k ? win(t) : -2; for (let c = 0; c < 3; c++) { const x = 62 + c * 82; icon(P, c, x, 92 - (w === c ? Math.abs(Math.sin(S.t * 6)) * 5 : 0)); T(x, 110, C[c], w === c ? 'gold' : ''); if (t) { const h = R(t.v[c] / mx * 26 * k); P.r(x - 11, 72 - h, 23, h + 1, INK).r(x - 10, 73 - h, 21, Math.max(0, h - 1), CO[c]).r(x - 10, 73 - h, 5, Math.max(0, h - 1), lt(CO[c], .4)); T(x, 65 - h, t.lo === c ? '탈락' : `${R(t.v[c] * k)}${t.u}`, t.lo === c ? 'red' : 'lab'); if (w === c) { P.poly([[x - 9, 52 - h], [x - 9, 44 - h], [x - 4, 48 - h], [x, 42 - h], [x + 5, 48 - h], [x + 10, 44 - h], [x + 10, 52 - h]], INK).poly([[x - 7, 51 - h], [x - 7, 47 - h], [x - 3, 50 - h], [x, 45 - h], [x + 4, 50 - h], [x + 8, 47 - h], [x + 8, 51 - h]], GOLD); } } }
        const g = ['rabbit', 'cat', 'bear']; GR.forEach((r, i) => { const x = 22 + i * 82; who(P, S, g[i], x, 158, { joy: w >= 0 && r[0] === w }); T(x + 36, 132, S.n[i] + '명', 'tag'); r.forEach((c, j) => { icon(P, c, x + 20 + j * 17, 149); if (j < 2) T(x + 29 + j * 17, 149, '>', ''); }); });
        if (S.m >= 0) T(144, 13, w === -1 ? `${M[S.m]}: 비겼어요` : S.k ? M[S.m] + ' 세는 중…' : `${M[S.m]}: ${C[w]}!`, 'tag'); else T(144, 13, '방법을 골라 세어 보세요', 'lab'); who(P, S, me(), 274, 120, { flip: true, air: true, joy: S.step === 2 }); bits(P, S, S.dt || 0);
      },
      read: S => { const t = S.m === 3 ? tally(S.n, 3) : null; return list(...M.map((m, i) => row(m, S.r[i] == null ? '–' : S.r[i] < 0 ? '비김' : C[S.r[i]])), ...(t && t.d ? t.d.map(([a, b, x, y]) => row(`${C[a]} : ${C[b]}`, `${x} : ${y}`, 'dim')) : [])); },
      end: () => ({ ok: 1, fact: '다수결은 연날리기, 결선 투표는 보물찾기, 점수 투표와 둘씩 겨루기는 가면춤!', why: '다수결은 1등만 세고 나머지 마음은 보지 않아요. 결선 투표는 꼴찌를 빼고 다시 세고, 점수 투표는 2등에게도 점수를 주지요. 가면춤은 1등으로 꼽은 친구는 적지만 모두가 2등 안에 두었어요. 「가장 좋은 방법」은 무엇을 중요하게 여기는지에 따라 달라서, 방법을 먼저 정하고 투표해야 해요.', key: '다수결 · 결선 투표 · 점수 투표(보르다) · 둘씩 겨루기(콩도르세) — 방법이 다르면 결과도 다를 수 있다' })
    });
  }

  /* ═══ 점자 벽: 점자표의 수학 [12수문03-02] ═══ */
  {
    const J = { 'ㄱ': '4', 'ㄴ': '14', 'ㄷ': '24', 'ㄹ': '5', 'ㅁ': '15', 'ㅂ': '45', 'ㅅ': '6', 'ㅈ': '46', 'ㅊ': '56', 'ㅋ': '124', 'ㅌ': '125', 'ㅍ': '145', 'ㅎ': '245', 'ㅏ': '126', 'ㅑ': '345', 'ㅓ': '234', 'ㅕ': '156', 'ㅗ': '136', 'ㅛ': '346', 'ㅜ': '134', 'ㅠ': '146', 'ㅡ': '246', 'ㅣ': '135', '수표': '3456' }, bit = s => [...s].reduce((b, d) => b | 1 << (+d - 1), 0), BACK = {}; for (const k in J) BACK[bit(J[k])] = k;
    const DP = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]], WORD = ['ㅅ', 'ㅗ', 'ㄹ', 'ㅣ'], GX = 26, GY = 46, C = 26, WX = 122, WY = 32;
    LAB.def('braille', {
      btn: '점자 찍기', host: 'parrot', ground: { none: true },
      ask: { q: '점자는 가로 2칸, 세로 3칸인 여섯 자리에 볼록한 점을 찍어 만들어요. 점을 하나라도 찍은 모양은 모두 몇 가지일까요?', c: ['12가지 (6 × 2)', '36가지 (6 × 6)', '63가지 (2⁶ − 1)'] },
      todo: '여섯 자리를 눌러 점을 찍고 벽에 새겨 보세요. 한글 점자와 같으면 글자도 알려 줘요.',
      init(S) { S.v = 0; S.set = new Set(); S.w = 0; S.q = 0; S.tm = 0; S.mine = 0; S.tog = i => { S.v ^= 1 << i; SFX.play('click'); }; S.stamp = v => { if (!v) return; const n = !S.set.has(v); S.set.add(v); S.last = v; S.lt = S.t; return n; }; },
      goals: S => [['서로 다른 점자 새기기', S.mine, 8], ['「소리」를 ㅅ, ㅗ, ㄹ, ㅣ 차례로 찍기', S.w, 4], ['벽을 모두 채우기', S.set.size, 63]],
      ctl: S => [{ btn: '벽에 새기기', main: true, run: () => { const v = S.v; if (S.stamp(v)) S.mine++; if (S.w < 4 && BACK[v] === WORD[S.w]) { S.w++; SFX.play(S.w === 4 ? 'right' : 'acorn'); if (S.w === 4) burst(S, 60, 40, 24, PARTY); } else SFX.play('stamp'); S.v = 0; }, off: () => !S.v || S.q > 0 }, { btn: '점 지우기', run: () => { S.v = 0; }, off: () => !S.v }, ...DP.map((d, i) => ({ btn: i + 1 + '점', on: () => !!(S.v >> i & 1), run: () => S.tog(i), off: () => S.q > 0 })), { btn: '나머지 모두 새기기', run: () => { S.q = 1; }, off: () => S.mine < 8 || S.q > 0 || S.set.size === 63 }],
      hot: (S, x, y) => DP.some(([a, b]) => near(x, y, GX + a * C + 13, GY + b * C + 13, 12)), drag(S, x, y, first) { if (first && !S.q) DP.forEach(([a, b], i) => { if (near(x, y, GX + a * C + 13, GY + b * C + 13, 14)) S.tog(i); }); return false; },
      tick(S, dt) { S.dt = dt; if (S.q) { S.tm -= dt; if (S.tm <= 0) { S.tm = .05; while (S.set.has(S.q)) S.q++; if (S.q > 63) { S.q = 0; SFX.play('right'); burst(S, 200, 60, 26, PARTY); } else { S.stamp(S.q); SFX.play('click'); } } } },
      back(P) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) { const b = (Math.floor(y / 14) % 2) * 14; P.r(x, y, 2, 1, y > 138 ? (y < 141 ? INK : '#b99a78') : y % 14 === 0 || (x + b) % 28 < 2 ? '#c99a86' : noise(x / 12, y / 6, 3) > .6 ? '#e2b8a2' : '#dcae98'); } wood(P, 12, 28, 80, 106); P.r(GX - 5, GY - 5, C * 2 + 10, C * 3 + 10, INK).r(GX - 4, GY - 4, C * 2 + 8, C * 3 + 8, '#f7e9cc'); box(P, WX - 8, WY - 9, 166, 112, '#f3e3c8', { t: 3 }); for (let v = 1; v < 64; v++) { const x = WX + ((v - 1) % 11) * 14, y = WY + Math.floor((v - 1) / 11) * 17; P.r(x, y, 11, 14, '#e4d0ae'); }
      },
      draw(P, S, T) {
        DP.forEach(([a, b], i) => { const x = GX + a * C + 13, y = GY + b * C + 13, on = S.v >> i & 1; if (on) P.ell(x, y + 1, 10, 9, INK).ell(x, y, 9, 8, ORG).ell(x - 2, y - 2, 4, 3, '#ffd0a0'); else P.ring(x, y, 8, 7, '#c9b48e'); T(x + (a ? 0 : 0), y, i + 1, on ? '' : 'lab'); });
        for (const v of S.set) { const x = WX + ((v - 1) % 11) * 14, y = WY + Math.floor((v - 1) / 11) * 17, n = v === S.last && S.t - S.lt < 1; P.r(x, y, 11, 14, n ? '#ffe27a' : BACK[v] ? '#fff6dc' : '#fbeed3'); DP.forEach(([a, b], i) => v >> i & 1 ? P.r(x + 2 + a * 4, y + 1 + b * 4, 3, 3, BACK[v] ? RED : '#7a5a48') : P.p(x + 3 + a * 4, y + 2 + b * 4, '#d9c39c')); }
        T(196, 14, `벽에 새긴 점자 ${S.set.size} / 63`, 'tag'); const nm = BACK[S.v]; T(52, 15, S.v ? nm ? (nm === '수표' ? '수를 나타내는 표시' : `「${nm}」 이에요`) : '한글 첫소리·모음은 아니에요' : '점을 눌러 찍어요', nm ? 'gold' : 'lab'); WORD.forEach((c, i) => T(127 + i * 18, 148, c, i < S.w ? 'gold' : i === S.w ? 'red' : 'lab')); T(228, 148, S.w > 3 ? '「소리」 완성!' : `다음 ${WORD[S.w]} (${[...J[WORD[S.w]]].join('·')}점)`, 'lab');
        who(P, S, me(), 106, 160, { joy: S.step === 2 }); who(P, S, 'parrot', 270, 160, { flip: true, joy: S.w > 3 }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('찍은 자리', DP.map((d, i) => S.v >> i & 1 ? i + 1 : '').filter(Boolean).join(', ') || '없음'), row('자리마다', '찍는다 / 안 찍는다 — 2가지'), row('여섯 자리', '2 × 2 × 2 × 2 × 2 × 2 = 64', 'dim'), row('하나도 안 찍은 것 빼기', '64 − 1 = 63', 'dim')),
      end: () => ({ ok: 2, fact: '점을 하나라도 찍은 모양은 2⁶ − 1 = 63가지', why: '자리마다 「찍는다」와 「안 찍는다」 두 가지가 있고 자리는 여섯이니 2 를 여섯 번 곱해 64가지예요. 하나도 안 찍은 것은 빈칸이라 빼면 63가지. 여섯 점은 손가락 끝에 한 번에 닿는 크기이면서 글자와 숫자를 나타내기에 넉넉하지요. 모자라면 앞에 표시 점자를 붙여 뜻을 바꿔 써요.', key: '곱의 법칙 2⁶ = 64 — 컴퓨터가 0과 1로 글자를 나타내는 방법과 같은 원리' })
    });
  }

  /* ═══ 사막을 막는 숲: 사막화와 수열 [12수문04-03] ═══ */
  {
    const GX = 190, GY = 114, X = n => GX + n * 2.1, Y = a => GY - a * .44, CW = 8;
    LAB.def('desert', {
      btn: '나무 심으러 가기', host: 'parrot', ground: { none: true },
      ask: { q: '숲 100칸이 해마다 10% 씩 모래밭으로 변해요. 그래서 해마다 나무를 5칸씩 새로 심기로 했어요. 아주 오랜 뒤 숲은 어떻게 될까요?', c: ['결국 모두 사라진다', '50칸에 가까워진다', '다시 늘어 100칸을 넘는다'] },
      todo: '해마다 심는 칸 수를 정하고 시간을 보내 보세요. 숲 100칸을 그대로 지키려면 얼마나 심어야 할까요?',
      init(S) { S.p = 5; S.g = {}; S.reset = () => { S.a = 100; S.y = 0; S.h = [100]; S.q = 0; S.w = 0; }; S.reset(); S.year = () => { S.a = S.a * .9 + S.p; S.y++; S.h.push(S.a); if (S.y >= 30) { if (S.p === 5) S.g.a = 1; if (S.p === 0) S.g.b = 1; if (S.p === 10) S.g.c = 1; if (S.y === 30) SFX.play(S.p === 10 ? 'right' : 'acorn'); } }; },
      goals: S => [['해마다 5칸씩 심고 30년 지켜보기', S.g.a || 0, 1], ['하나도 안 심고 30년 지켜보기', S.g.b || 0, 1], ['100칸을 그대로 지키는 수 찾아 30년 보내기', S.g.c || 0, 1]],
      ctl: S => [{ range: '해마다 심는 칸', min: 0, max: 16, step: 1, get: () => S.p, set: v => { S.p = v; S.reset(); }, fmt: v => v + '칸', off: () => S.q > 0 }, { btn: '1년 보내기', run: () => { S.q = 1; }, off: () => S.q > 0 || S.y >= 40 }, { btn: '10년 보내기', main: true, run: () => { S.q = 10; }, off: () => S.q > 0 || S.y >= 40 }, { btn: '처음으로', run: () => S.reset(), off: () => S.q > 0 || !S.y }],
      tick(S, dt) { S.dt = dt; if (S.q > 0) { S.w -= dt; if (S.w <= 0) { S.w = .2; S.q--; S.year(); SFX.play('step'); } } },
      back(P) { land(P, 'sand', { near: true }); for (const [x, w, h] of [[30, 60, 22], [110, 70, 30], [170, 50, 18]]) for (let j = 0; j < h; j++) P.r(x - w * j / h, 24 - h + 24 + j * .6, w * 2 * j / h, 1, '#ecca90'); P.r(8, 38, 164, 104, INK).r(9, 39, 162, 102, '#eecb8e'); for (let i = 0; i < 90; i++) P.r(10 + hash(i, 1, 8) * 158, 40 + hash(i, 2, 8) * 98, 3, 1, '#d9ae6c'); panel(P, 184, 26, 94, 100, '#34473f'); axes(P, GX, GY, 86, 84); P.r(GX - 1, Y(100), 3, 1, '#dfe8d8'); },
      draw(P, S, T) {
        const n = R(S.a); for (let i = 0; i < 200; i++) { const c = i % 20, r = Math.floor(i / 20), x = 14 + c * CW, y = 50 + r * 10; if (i < n) { const nw = i >= n - S.p && S.y; P.ell(x + 1, y + 1, 4, 1.4, 'rgba(120,80,40,.3)').r(x, y - 2, 2, 3, WD); if (nw) P.ell(x + 1, y - 4, 2.4, 2.4, INK).ell(x + 1, y - 4, 1.6, 1.8, '#c8ea7a'); else P.ell(x + 1, y - 5, 4, 4.2, INK).ell(x + 1, y - 5, 3.2, 3.4, hash(i, 4, 2) > .5 ? '#6fb45e' : '#83c46c').p(x, y - 7, '#b9e59a'); } else if (hash(i, 7, 2) > .82) P.r(x, y - 3, 1, 4, '#8a6a4a').r(x - 1, y - 2, 3, 1, '#8a6a4a'); }
        for (let i = 0; i < 9; i++) { const x = (S.t * 40 + i * 37) % 176 + 4, y = 48 + (i * 23) % 90; if (x < 168) P.r(x, y, 5, 1, 'rgba(255,240,200,.8)'); }
        const L = S.p * 10; if (S.y > 9) { dash(P, GX, Y(L), GX + 86, Y(L), '#ffe27a', 1, 3, 3); T(GX + 62, Y(L) - (L > 150 ? -9 : 9), `${L}칸`, 'gold'); } S.h.forEach((a, i) => { if (i) P.line(X(i - 1), Y(S.h[i - 1]), X(i), Y(a), '#8fcf6a', 1); }); S.h.forEach((a, i) => { if (i % 5 === 0 || i === S.y) ballAt(P, X(i), Y(a), 2, i === S.y ? RED : '#b9e59a'); }); for (const y of [10, 20, 30, 40]) T(X(y) - (y === 40 ? 3 : 0), GY + 6, y, 'lite'); T(GX + 13, 32, '숲', 'lite'); T(266, GY - 8, '년', 'lite');
        T(90, 27, `${S.y}년째 · 숲 ${fx(S.a, 1)}칸`, 'tag'); who(P, S, me(), 196, 159, { joy: S.step === 2 || S.q > 0 }); who(P, S, 'parrot', 262, 159, { flip: true, joy: S.p >= 10 && S.y > 0 }); bits(P, S, S.dt || 0);
      },
      read: S => list(row('올해 사라지는 숲', fx(S.a * .1, 1) + '칸'), row('올해 심는 숲', S.p + '칸'), row('다음 해', `0.9 × ${fx(S.a, 1)} + ${S.p} = ${fx(S.a * .9 + S.p, 1)}`), row('변하지 않는 값', `x = 0.9x + ${S.p} → ${S.p * 10}`, 'dim')),
      end: () => ({ ok: 1, fact: '해마다 5칸씩 심으면 50칸에 가까워져요. 100칸을 지키려면 10칸씩', why: '숲이 넓을 때는 사라지는 10% 가 심는 5칸보다 많아 줄어들어요. 그런데 숲이 줄면 사라지는 양도 함께 줄지요. 사라지는 양과 심는 양이 같아지는 곳, 곧 숲이 50칸일 때 멈춰 서요. 그래서 이미 넓은 숲을 지키려면 그만큼 더 많이 심어야 해요.', key: 'aₙ₊₁ = 0.9aₙ + p 는 10p 에 가까워진다 (x = 0.9x + p)' })
    });
  }

  /* ═══ 도토리 님 게임: 게임과 수학 [12수문02-02] ═══ */
  {
    LAB.def('nim', {
      btn: '앵무새와 겨루기', host: 'parrot',
      ask: { q: '도토리 13개를 둘이 번갈아 1개, 2개 또는 3개씩 가져가요. 마지막 도토리를 가져가면 이겨요. 먼저 시작하는 내가 꼭 이기는 방법이 있을까요?', c: ['운이 좋아야 이긴다', '늘 3개씩 많이 가져간다', '상대 차례에 4의 배수만큼 남겨 둔다'] },
      todo: '앵무새와 겨뤄 보세요. 앵무새 차례에 몇 개가 남았을 때 이겼는지 잘 살펴보면 비법이 보여요.',
      init(S) { S.n0 = 13; S.first = true; S.won = 0; S.lost = 0; S.leave = 0; S.log = []; S.start = () => { S.n = S.n0; S.turn = S.first ? 'me' : 'pa'; S.end = null; S.log = []; S.fly = []; S.w = .8; }; S.start(); S.take = (k, by) => { if (k > S.n) return; for (let i = 0; i < k; i++) S.fly.push({ i: S.n - 1 - i, by, t: 0 }); S.n -= k; S.log.push([by, k, S.n]); SFX.play('acorn'); if (!S.n) { S.end = by; if (by === 'me') { S.won++; SFX.play('right'); burst(S, 144, 60, 30, PARTY); } else { S.lost++; SFX.play('wrong'); } return; } if (by === 'me' && S.n % 4 === 0) S.leave++; S.turn = by === 'me' ? 'pa' : 'me'; S.w = 1; }; },
      goals: S => [['앵무새 이기기', S.won, 2], ['상대 차례에 4의 배수 남기기', S.leave, 4]],
      ctl: S => [...[1, 2, 3].map(k => ({ btn: k + '개 가져가기', main: k === 1, run: () => S.take(k, 'me'), off: () => S.turn !== 'me' || !!S.end || S.n < k })), { btn: '새 판', run: () => { S.start(); SFX.play('open'); }, off: () => !S.end && !S.log.length }, { btn: () => S.first ? '내가 먼저' : '앵무새가 먼저', run: () => { S.first = !S.first; S.start(); }, off: () => !!S.log.length && !S.end }, { range: '도토리의 수', min: 8, max: 21, step: 1, get: () => S.n0, set: v => { S.n0 = v; S.start(); }, fmt: v => v + '개', off: () => !!S.log.length && !S.end }],
      tick(S, dt) { S.dt = dt; for (const f of S.fly) f.t += dt * 2.2; S.fly = S.fly.filter(f => f.t < 1); if (S.turn === 'pa' && !S.end) { S.w -= dt; if (S.w <= 0) { const b = S.n % 4; S.take(b || Math.min(S.n, rnd(1, 3)), 'pa'); } } },
      back(P) { tent(P, '#6a9fd8', CR); P.ell(144, 126, 126, 26, 'rgba(58,60,40,.2)').ell(144, 118, 120, 30, INK).ell(144, 116, 119, 29, '#a8693c').ell(144, 113, 118, 28, '#c98f5c').ell(144, 111, 108, 23, '#5fa86a').ell(144, 110, 106, 21, '#79bd7c'); },
      draw(P, S, T) {
        const at = i => { const g = Math.floor(i / 4), k = i % 4; return [66 + (g % 3) * 62 + (k % 2) * 13 + (g > 2 ? 14 : 0), (g > 2 ? 118 : 103) + (k >> 1) * 9 - (g > 2 ? 0 : 3)]; }; for (let g = 0; g * 4 < S.n; g++) { const [x, y] = at(g * 4); if (S.leave > 1 || S.step === 2) P.ring(x + 6, y + 4, 15, 11, S.n >= g * 4 + 4 ? '#ffe27a' : '#ff9f8a'); }
        for (let i = 0; i < S.n; i++) { const [x, y] = at(i); P.ell(x, y + 5, 4, 1.6, 'rgba(30,60,40,.35)'); acorn(P, x, y, 1.15); } for (const f of S.fly) { const [x, y] = at(f.i), tx = f.by === 'me' ? 30 : 258; acorn(P, lerp(x, tx, f.t), lerp(y, 84, f.t) - Math.sin(f.t * Math.PI) * 26, 1.15); }
        who(P, S, me(), 24, 116, { joy: S.end === 'me' || S.step === 2 || (S.turn === 'me' && !S.end) }); who(P, S, 'parrot', 264, 116, { flip: true, joy: S.end === 'pa' }); const l = S.log[S.log.length - 1]; if (l) T(l[0] === 'me' ? 40 : 246, 54, `${l[1]}개!`, 'lab'); T(144, 40, S.end ? (S.end === 'me' ? '이겼어요!' : '앵무새가 이겼어요') : `남은 도토리 ${S.n}개 · ${S.turn === 'me' ? '내 차례' : '앵무새가 생각 중…'}`, S.end ? (S.end === 'me' ? 'gold' : 'red') : 'tag');
        S.log.slice(-7).forEach(([b, k, n], i) => T(16 + i * 22, 154, n, b === 'me' ? (n % 4 ? 'blue' : 'gold') : 'lab')); if (S.log.length) T(230, 154, '남긴 수의 기록 (파랑·노랑이 나)', 'lab'); bits(P, S, S.dt || 0);
      },
      read: S => list(row('이긴 판 · 진 판', `${S.won} · ${S.lost}`), row('남은 도토리', `${S.n} = 4 × ${Math.floor(S.n / 4)}${S.n % 4 ? ' + ' + S.n % 4 : ''}`), row('4로 나눈 나머지', S.n % 4 + '개', 'dim')),
      end: () => ({ ok: 2, fact: '상대 차례에 12, 8, 4개를 남기면 꼭 이겨요. 13개면 먼저 1개!', why: '4개가 남았을 때 상대가 몇 개를 가져가든 나머지는 1~3개라 내가 마지막을 가져가요. 상대가 k개를 가져가면 나는 4 − k개를 가져가 늘 4씩 줄이면 되지요. 처음부터 4의 배수라면 먼저 하는 쪽이 불리해요. 그때는 상대에게 먼저 하라고 양보하세요!', key: '지는 자리에서 거꾸로 생각하기 — 남은 수를 4로 나눈 나머지가 0 이면 지는 자리' })
    });
  }

  /* ═══ 숲 조사단: 표본추출의 방법 [12실통01-03] ═══ */
  {
    const HB = [60, 36, 24], YES = [48, 9, 3], HN = ['물가', '숲속', '언덕'], hab = i => i < 60 ? 0 : i < 96 ? 1 : 2, M = ['가까운 12마리', '단순임의추출', '층화임의추출', '계통추출'], MC = ['#e98a78', BLUE, LEAF, GOLD];
    const COLS = [10, 6, 4], CX0 = [12, 104, 162], at = i => { const h = hab(i), k = i - [0, 60, 96][h]; return [CX0[h] + (k % COLS[h]) * 8.4 + 4, 52 + Math.floor(k / COLS[h]) * 10.5]; };
    LAB.def('survey', {
      btn: '숲 친구에게 묻기', host: 'mole', ground: { none: true },
      ask: { q: '숲 친구 120마리의 생각을 알고 싶은데 12마리에게만 물어볼 수 있어요. 물가, 숲속, 언덕에 사는 친구들은 생각이 서로 달라요. 어떻게 뽑는 것이 가장 믿을 만할까요?', c: ['가까이 사는 12마리에게 묻는다', '사는 곳마다 마릿수에 맞춰 나누어 뽑는다', '대답하고 싶은 친구가 먼저 말하게 한다'] },
      todo: '네 가지 방법으로 여러 번 뽑아 보세요. 표본의 비율이 진짜 비율(가운데 줄) 가까이에 모이는 방법이 좋은 방법이에요.',
      init(S) { const v = []; HB.forEach((n, h) => { const a = Array.from({ length: n }, (_, i) => i < YES[h] ? 1 : 0); K.shuffle(a); v.push(...a); }); S.v = v; S.m = 2; S.s = []; S.res = [[], [], [], []]; S.q = 0; S.w = 0; S.pick = () => { let s = []; const all = [...Array(120).keys()], some = (a, n) => K.shuffle(a.slice()).slice(0, n); if (S.m === 0) s = some(all.slice(0, 30), 12); else if (S.m === 1) s = some(all, 12); else if (S.m === 2) s = [...some(all.slice(0, 60), 6), ...some(all.slice(60, 96), 4), ...some(all.slice(96), 2)]; else { const r = rnd(0, 9); s = Array.from({ length: 12 }, (_, i) => r + i * 10); } S.s = s; const p = s.filter(i => S.v[i]).length / 12; S.res[S.m].push(p); S.p = p; }; },
      goals: S => M.map((t, m) => [t + '로 10번 뽑기', S.res[m].length, 10]),
      ctl: S => [...M.map((t, m) => ({ btn: t, on: () => S.m === m, run: () => { S.m = m; S.s = []; SFX.play('click'); }, off: () => S.q > 0 })), { btn: '한 번 뽑기', run: () => { S.pick(); SFX.play('acorn'); }, off: () => S.q > 0 }, { btn: '열 번 뽑기', main: true, run: () => { S.q = 10; }, off: () => S.q > 0 || S.res[S.m].length > 39 }],
      tick(S, dt) { S.dt = dt; if (S.q > 0) { S.w -= dt; if (S.w <= 0) { S.w = .13; S.q--; S.pick(); SFX.play('click'); if (!S.q && S.res.every(r => r.length >= 10)) SFX.play('right'); } } },
      back(P) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) { const n = noise(x / 12, y / 8, 4), c = x < 99 ? (n > .55 ? '#c3e08c' : '#b2d57a') : x < 157 ? (n > .55 ? '#8fc06a' : '#7fb25e') : x < 200 ? (n > .55 ? '#e0cf96' : '#d6c184') : '#fdf4de'; P.r(x, y, 2, 1, c); } for (let y = 40; y < 118; y++) P.r(0, y, 8 + noise(y / 7, 1, 3) * 5, 1, '#6fc0d6'); for (const [x, y] of [[104, 44], [122, 41], [140, 45], [152, 42]]) tree(P, x, y, LAB.leaf, 6); P.r(199, 0, 2, H, INK); for (let y = 118; y < H; y++) P.r(0, y, 199, 1, y < 121 ? '#8a6a4a' : '#a3cf78');
        for (let m = 0; m < 4; m++) { P.r(208, 50 + m * 28, 72, 1, '#c9b48e'); for (let k = 0; k <= 4; k++) P.r(208 + k * 18, 48 + m * 28, 1, 5, '#c9b48e'); }
      },
      draw(P, S, T) {
        const has = new Set(S.s); for (let i = 0; i < 120; i++) { const [x, y] = at(i), on = has.has(i), c = on ? (S.v[i] ? '#ffd24a' : '#6f86c8') : '#e9dcc2'; if (on) P.ell(x, y, 5, 5.4, INK).ell(x, y, 4, 4.4, c).r(x - 3, y - 7, 2, 3, INK).r(x + 2, y - 7, 2, 3, INK); else P.ell(x, y, 3.4, 3.6, '#a08a72').ell(x, y, 2.6, 2.8, c).r(x - 2, y - 5, 1, 2, '#a08a72').r(x + 2, y - 5, 1, 2, '#a08a72'); P.p(x - 1, y - 1, INK).p(x + 1, y - 1, INK); }
        HN.forEach((h, i) => T([50, 123, 178][i], 30, `${h} ${HB[i]}`, 'lab')); T(100, 12, S.s.length ? `12마리 가운데 ${R(S.p * 12)}마리가 「밤 축제」` : '「밤 축제가 좋아?」', 'tag'); T(244, 12, '표본의 비율', 'tag');
        for (let m = 0; m < 4; m++) P.r(244, 38 + m * 28, 1, 15, RED); T(244, 30, '진짜 50%', 'red'); M.forEach((t, m) => { const y = 50 + m * 28, c = {}; T(244, y + 9, t, m === S.m ? '' : 'num'); for (const p of S.res[m]) { const k = R(p * 12); c[k] = (c[k] || 0) + 1; if (c[k] < 8) P.r(208 + p * 72 - 2, y - 1 - c[k] * 2, 5, 2, MC[m]).r(208 + p * 72 - 2, y - 1 - c[k] * 2, 5, 1, lt(MC[m], .3)); } });
        who(P, S, me(), 34, 158, { joy: S.step === 2 }); who(P, S, 'mole', 74, 158, { flip: true, joy: S.s.length > 0 }); P.ell(104, 146, 4, 4, INK).ell(104, 146, 3, 3, '#ffd24a'); T(124, 146, '밤 축제', 'lab'); P.ell(152, 146, 4, 4, INK).ell(152, 146, 3, 3, '#6f86c8'); T(172, 146, '낮 축제', 'lab'); bits(P, S, S.dt || 0);
      },
      read: S => list(...M.map((t, m) => { const r = S.res[m], a = r.reduce((s, v) => s + v, 0) / r.length, sd = Math.sqrt(r.reduce((s, v) => s + (v - a) ** 2, 0) / r.length); return row(t, r.length ? `평균 ${fx(a * 100, 0)}% · 흩어짐 ${fx(sd * 100, 0)}` : '–', m === S.m ? '' : 'dim'); })),
      end: () => ({ ok: 1, fact: '가까운 친구에게만 물으면 80% 쪽으로 치우치고, 나누어 뽑으면 50% 가까이에 모여요', why: '물가 친구들은 거의 밤 축제를 좋아해서, 가까운 물가에서만 뽑으면 아무리 여러 번 해도 치우쳐요. 단순임의추출은 치우치지 않지만 우연히 한 곳에 몰리기도 해요. 사는 곳(층)마다 마릿수에 맞춰 뽑으면 그런 우연이 줄어 덜 흩어지지요. 대답하고 싶은 사람만 말하는 조사도 치우치기 쉬워요.', key: '단순임의추출 · 층화임의추출(층마다 나누어) · 계통추출(일정한 간격으로) · 집락추출(묶음을 통째로)' })
    });
  }

  /* ═══ 평균 시소: 대푯값 [12실통02-04] ═══ */
  {
    const X = v => 26 + v * 14.8, BY = 96, mean = a => a.reduce((s, v) => s + v, 0) / a.length, med = a => a.slice().sort((x, y) => x - y)[a.length >> 1], SETS = [[2, 3, 3, 4, 3], [1, 2, 6, 7, 9], [0, 0, 5, 10, 10], [4, 5, 5, 6, 15]];
    LAB.def('seesaw', {
      btn: '시소 맞추기', host: 'mole',
      ask: { q: '다섯 친구가 도토리를 2, 3, 3, 3, 4개 주웠어요. 그런데 4개를 주운 친구가 알고 보니 14개였다면, 평균과 중앙값 가운데 어느 쪽이 크게 바뀔까요?', c: ['평균', '중앙값', '둘 다 똑같이 바뀐다'] },
      todo: '받침(세모)을 옮겨 시소를 똑바로 만들어 보세요. 도토리 추도 끌어서 옮길 수 있어요.',
      init(S) { S.k = 0; S.a = SETS[0].slice(); S.v = S.a.slice(); S.f = 5; S.ok = new Set(); S.far = 0; S.tilt = 0; S.base = null; S.hold = 0; S.next = () => { S.k = (S.k + 1) % 4; S.a = SETS[S.k].slice(); S.f = 8; S.base = null; SFX.play('open'); }; },
      goals: S => [['받침을 옮겨 시소를 똑바로 하기', S.ok.size, 3], ['추 하나를 멀리 옮겨도 중앙값이 그대로인지 보기', S.far, 1]],
      ctl: S => [{ range: '받침의 자리', min: 0, max: 16, step: .2, get: () => S.f, set: v => { S.f = R(v * 5) / 5; }, fmt: v => num(R(v * 10) / 10) }, { btn: '다른 도토리로', run: S.next }, { btn: '맨 오른쪽 추를 멀리', main: true, run: () => { const i = S.a.indexOf(Math.max(...S.a)), m = med(S.a), av = mean(S.a); S.a[i] = Math.min(16, S.a[i] + 5); if (med(S.a) === m && mean(S.a) > av) S.far = 1; SFX.play('slide'); }, off: () => Math.max(...S.a) > 15 }],
      hot: (S, x, y) => near(x, y, X(S.f), BY + 20, 14) || S.a.some(v => Math.abs(x - X(v)) < 7 && y < BY && y > BY - 60), drag(S, x, y, first) { if (first) { if (near(x, y, X(S.f), BY + 20, 18)) S.h = 'f'; else { let b = -1; S.a.forEach((v, i) => { if (Math.abs(x - X(v)) < 9 && y < BY + 4 && y > BY - 64) b = i; }); if (b < 0) return false; S.h = b; S.m0 = med(S.a); S.v0 = mean(S.a); } } const v = clamp((x - 26) / 14.8, 0, 16); if (S.h === 'f') S.f = R(v * 5) / 5; else { S.a[S.h] = R(v); if (Math.abs(mean(S.a) - S.v0) >= 1 && med(S.a) === S.m0) S.far = 1; } },
      tick(S, dt) { S.dt = dt; S.v = S.v.map((v, i) => lerp(v, S.a[i], Math.min(1, dt * 12))); const d = mean(S.a) - S.f, to = clamp(d * .07, -.2, .2); S.tilt = lerp(S.tilt, to, Math.min(1, dt * 5)); if (Math.abs(d) < .05) { S.hold += dt; if (S.hold > .5) { const k = S.a.slice().sort().join(); if (!S.ok.has(k)) { S.ok.add(k); SFX.play('right'); burst(S, X(S.f), BY - 20, 22, PARTY); } } } else S.hold = 0; },
      back(P) { tree(P, 12, G - 3, LAB.leaf, 9); tree(P, 278, G - 3, LAB.leaf, 8); P.r(20, 136, 250, 3, WD); for (let i = 0; i <= 16; i++) P.r(X(i), 137, 1, i % 4 ? 3 : 6, INK); },
      draw(P, S, T) {
        const fxp = X(S.f), a = S.tilt, at = (v, up) => { const d = X(v) - fxp; return [fxp + d * Math.cos(a) + up * Math.sin(a), BY + d * Math.sin(a) - up * Math.cos(a)]; }; const e0 = at(-.7, 0), e1 = at(16.7, 0);
        P.poly([[fxp - 13, 136], [fxp + 13, 136], [fxp, BY + 3]], INK).poly([[fxp - 10, 135], [fxp + 10, 135], [fxp, BY + 8]], Math.abs(a) < .004 ? LEAF : RED).r(fxp - 4, 126, 9, 2, '#ffffff'); P.line(e0[0], e0[1] + 2, e1[0], e1[1] + 2, INK, 7).line(e0[0], e0[1] + 2, e1[0], e1[1] + 2, '#d99a5e', 5).line(e0[0], e0[1], e1[0], e1[1], '#f5cf92', 1); for (let i = 0; i <= 16; i++) { const p = at(i, -3); P.r(p[0], p[1], 1, 2, '#8a5a34'); }
        const st = {}; S.v.map((v, i) => [v, S.a[i], i]).sort((x, y) => x[2] - y[2]).forEach(([v, t]) => { const k = st[t] = (st[t] || 0) + 1, p = at(v, 7 + (k - 1) * 12); acorn(P, p[0], p[1], 1.5); });
        const m = med(S.a), q = at(m, 0); dash(P, q[0], 50, q[0], q[1] - 4, BLUE, 1, 2, 2); T(q[0], 46, '중앙값 ' + m, 'blue'); T(clamp(fxp, 52, 236), 156, `받침 ${num(R(S.f * 10) / 10)}`, 'lab'); T(144, 14, S.a.slice().sort((x, y) => x - y).join(', '), 'tag'); T(144, 30, S.hold > .5 ? `똑바로! 평균은 ${num(R(mean(S.a) * 10) / 10)}` : S.tilt > .01 ? '오른쪽이 무거워요 →' : S.tilt < -.01 ? '← 왼쪽이 무거워요' : '', S.hold > .5 ? 'gold' : 'lab'); for (const i of [0, 4, 8, 12, 16]) if (Math.abs(X(i) - clamp(fxp, 52, 236)) > 26) T(X(i), 147, i, 'num');
        who(P, S, me(), 14, 160, { joy: S.step === 2 || S.hold > .5 }); who(P, S, 'mole', 274, 160, { flip: true, joy: S.hold > .5 }); bits(P, S, S.dt || 0);
      },
      read: S => { const d = S.a.map(v => v - S.f), l = -d.filter(v => v < 0).reduce((s, v) => s + v, 0), r = d.filter(v => v > 0).reduce((s, v) => s + v, 0); return list(row('왼쪽 거리의 합', num(R(l * 10) / 10)), row('오른쪽 거리의 합', num(R(r * 10) / 10)), row('평균', S.hold > .5 || S.far ? num(R(mean(S.a) * 10) / 10) : '시소를 맞추면 알 수 있어요'), row('중앙값 (가운데 있는 값)', med(S.a))); },
      end: () => ({ ok: 0, fact: '4가 14로 바뀌면 평균은 3 → 5, 중앙값은 그대로 3', why: '평균은 시소가 균형을 이루는 자리예요. 추 하나만 멀리 가도 받침이 끌려가지요. 중앙값은 차례대로 세웠을 때 한가운데 있는 값이라, 끝에 있는 값이 아무리 커져도 그대로예요. 그래서 월급이나 집값처럼 아주 큰 값이 섞인 자료는 중앙값이 더 잘 나타낼 때가 많아요.', key: '평균: 편차(값 − 평균)의 합이 0 이 되는 자리 · 중앙값: 극단적인 값에 잘 흔들리지 않는다' })
    });
  }

  /* ═══ 수상한 동전: 가설검정 [12실통03-04] ═══ */
  {
    const CS = [['가', 12], ['나', 16], ['다', 14]], GX = 46, GY = 112, X = k => GX + k * 7.1, bin = (() => { const c = [1]; for (let i = 1; i <= 20; i++) c[i] = c[i - 1] * (21 - i) / i; return c.map(v => v / 2 ** 20); })(), tail = k => bin.slice(k).reduce((s, v) => s + v, 0);
    LAB.def('verdict', {
      btn: '동전 재판 열기', host: 'mole', ground: { none: true },
      ask: { q: '어떤 동전을 20번 던졌더니 앞면이 16번이나 나왔어요. 앞면이 잘 나오게 만든 수상한 동전일까요? 어떻게 판단하는 것이 좋을까요?', c: ['10번이 아니니 틀림없이 수상하다', '공평한 동전에서 그런 일이 얼마나 드문지 셈해 본다', '우연일 수도 있으니 판단할 수 없다'] },
      todo: '공평한 동전을 20번씩 던져 기록을 쌓은 다음, 세 동전을 하나씩 판결해 보세요. 5% 보다 드물면 「수상하다」고 해요.',
      init(S) { S.h = new Array(21).fill(0); S.n = 0; S.q = 0; S.i = 0; S.j = {}; S.msg = ''; S.sim = k => { while (k--) { let c = 0; for (let i = 0; i < 20; i++) if (Math.random() < .5) c++; S.h[c]++; S.n++; S.lastc = c; } }; S.say = g => { const [, k] = CS[S.i], real = tail(k) < .05; if (g === real) { S.j[S.i] = g ? 2 : 1; S.msg = g ? '수상한 동전으로 판결!' : '수상하다고 할 근거가 부족해요'; S.good = true; SFX.play('stamp'); burst(S, 236, 80, 20, PARTY); } else { S.msg = g ? '이 정도는 공평한 동전에서도 자주 나와요' : '공평한 동전이라면 아주 드문 일이에요'; S.good = false; SFX.play('wrong'); } }; },
      goals: S => [['공평한 동전 기록 쌓기 (20번씩)', S.n, 1000], ['세 동전 판결하기', Object.keys(S.j).length, 3]],
      ctl: S => [{ btn: '20번 던지기 1회', run: () => { S.sim(1); SFX.play('dice'); }, off: () => S.q > 0 }, { btn: '500회 쌓기', main: true, run: () => { S.q = 500; }, off: () => S.q > 0 || S.n > 4000 }, ...CS.map(([n, k], i) => ({ btn: `동전 ${n} (앞면 ${k}번)`, on: () => S.i === i, run: () => { S.i = i; S.msg = ''; SFX.play('click'); } })), { btn: '수상하다!', run: () => S.say(true), off: () => S.n < 1000 || !!S.j[S.i] }, { btn: '수상하다고 할 수 없다', run: () => S.say(false), off: () => S.n < 1000 || !!S.j[S.i] }],
      tick(S, dt) { S.dt = dt; if (S.q > 0) { S.sim(Math.min(10, S.q)); S.q -= 10; if (S.q % 60 === 0) SFX.play('click'); if (S.q <= 0) { S.q = 0; SFX.play('acorn'); } } },
      back(P) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) P.r(x, y, 2, 1, y < 124 ? (x % 36 < 2 ? '#6d5548' : '#836858') : y < 127 ? INK : x % 30 < 2 ? '#a8744c' : '#c08a5a'); panel(P, 34, 14, 162, 110, '#34473f'); P.r(GX - 4, GY, 152, 1, '#dfe8d8'); for (const x of [208, 264]) { P.r(x - 5, 6, 11, 118, INK).r(x - 4, 7, 9, 116, '#efe3cc').r(x - 4, 7, 3, 116, '#ffffff').r(x - 8, 4, 17, 5, INK).r(x - 7, 5, 15, 3, '#f7eedb'); } box(P, 200, 98, 72, 28, '#a8693c', { t: 3 });
      },
      draw(P, S, T) {
        const [nm, k] = CS[S.i], mx = Math.max(8, ...S.h), sc = Math.min(3, 78 / mx); for (let c = 0; c <= 20; c++) { const h = S.h[c] * sc, hot = c >= k; if (h > 0) P.r(X(c) - 3, GY - h, 7, h, hot ? '#ff8f7a' : '#8fc4ea').r(X(c) - 3, GY - h, 2, h, hot ? '#ffc0b0' : '#c4e2f6'); if (c % 4 === 0) T(X(c), GY + 7, c, 'lite'); } if (S.n >= 1000) P.r(X(k) - 5, 24, 1, GY - 24, '#ffe27a');
        const up = S.h.slice(k).reduce((s, v) => s + v, 0); T(115, 20, `공평한 동전의 앞면 수 (${S.n}회)`, 'lite'); if (S.n >= 1000) T(X(k) + (k > 14 ? 4 : 22), 44, `${k}번 이상: ${fx(up / S.n * 100, 1)}%`, up / S.n < .05 ? 'red' : 'gold');
        const s = Math.abs(Math.cos(S.t * 3)), cx = 236, cy = 74 - Math.abs(Math.sin(S.t * 1.5)) * 8; P.ell(cx, cy, 15 * s + 2, 16, INK).ell(cx, cy, 15 * s + .6, 14.6, S.j[S.i] === 2 ? '#e98a78' : GOLD).ell(cx - 2 * s, cy - 2, 11 * s + .4, 10, S.j[S.i] === 2 ? '#f5b3a6' : '#ffe59a'); if (s > .5) T(cx, cy, nm, ''); T(236, 111, `앞면 ${k} / 20`, 'lab'); if (S.j[S.i]) T(236, 40, S.j[S.i] === 2 ? '수상함' : '증거 부족', S.j[S.i] === 2 ? 'red' : 'gold');
        if (S.msg) T(144, 138, S.msg, S.good ? 'gold' : 'red'); who(P, S, 'mole', 278, 159, { flip: true, joy: S.good && S.msg, air: true }); who(P, S, me(), 14, 160, { joy: S.step === 2 || S.q > 0, air: true }); bits(P, S, S.dt || 0);
      },
      read: S => { const k = CS[S.i][1], up = S.h.slice(k).reduce((s, v) => s + v, 0); return list(row('가설', '이 동전은 공평하다'), row(`공평한 동전에서 ${k}번 이상`, S.n >= 1000 ? fx(up / S.n * 100, 1) + '%' : '기록이 더 필요해요'), row('셈으로 구한 확률(p값)', S.n >= 1000 ? fx(tail(k) * 100, 1) + '%' : '–', 'dim'), row('기준(유의수준)', '5%')); },
      end: () => ({ ok: 1, fact: '공평한 동전에서 앞면이 16번 이상 나올 확률은 0.6% — 아주 드물어요', why: '먼저 「공평하다」고 해 두고, 그때 이런 결과가 나올 확률을 셈해요. 미리 정한 기준 5% 보다 작으면 공평하다는 가설을 버리지요. 12번(25.2%)이나 14번(5.8%)은 우연으로도 나올 만해서 수상하다고 할 수 없어요. 「공평하다고 밝혀졌다」가 아니라 「수상하다고 할 근거가 부족하다」는 뜻이에요.', key: '가설검정 — 귀무가설 → p값 → 유의수준보다 작으면 기각' })
    });
  }

  /* ═══ 거짓말쟁이 그래프: 그래프를 비판적으로 읽기 [12실통02-03] [12실통04-02] ═══ */
  {
    const A = 96, B = 104, D = [52, 55, 51, 56, 54, 50, 47, 45, 46, 49, 53, 57], GX = 34, GY = 118, HT = 84;
    LAB.def('tricky', {
      btn: '그래프 뜯어보기', host: 'mole',
      ask: { q: '달빛 가게 손님은 96명, 햇살 가게 손님은 104명이에요. 그런데 막대그래프에서는 햇살 가게가 다섯 배나 커 보여요. 어떻게 된 일일까요?', c: ['손님 수를 잘못 세었다', '세로축이 0 이 아닌 곳에서 시작한다', '막대그래프는 원래 부풀려 보인다'] },
      todo: '세로축이 시작하는 곳을 바꾸어 보세요. 다른 속임수 두 가지도 찾아보세요.',
      init(S) { S.m = 0; S.s = 94; S.v = 94; S.g = {}; S.w = 1; S.r = [5, 8]; },
      goals: S => [['막대가 정직하게 보이는 축 찾기', S.g.a || 0, 1], ['그림그래프의 속임수 풀기', S.g.b || 0, 1], ['꺾은선그래프의 속임수 풀기', S.g.c || 0, 1]],
      ctl: S => [...['막대그래프', '그림그래프', '꺾은선그래프'].map((t, i) => ({ btn: t, on: () => S.m === i, run: () => { S.m = i; SFX.play('click'); } })), { range: '세로축이 시작하는 수', min: 0, max: 94, step: 2, get: () => S.s, set: v => { S.s = v; if (!v && !S.g.a) { S.g.a = 1; SFX.play('right'); burst(S, 90, 60, 20, PARTY); } }, fmt: v => v, off: () => S.m !== 0 }, { btn: '두 배를 그리는 다른 방법', main: true, run: () => { S.w = 1 - S.w; if (!S.w) S.g.b = 1; SFX.play('acorn'); }, off: () => S.m !== 1 }, { btn: '열두 달 모두 보기', run: () => { S.r = S.r[0] ? [0, 11] : [5, 8]; if (!S.r[0]) S.g.c = 1; SFX.play('acorn'); }, off: () => S.m !== 2 }],
      tick(S, dt) { S.dt = dt; S.v = lerp(S.v, S.s, Math.min(1, dt * 8)); S.z = lerp(S.z == null ? 1 : S.z, S.r[0] ? 1 : 0, Math.min(1, dt * 6)); },
      back(P) { tree(P, 270, G - 3, LAB.leaf, 9); wood(P, 8, 8, 196, 128); P.r(14, 14, 184, 116, INK).r(15, 15, 182, 114, '#fdf6e0'); P.r(GX, 30, 1, GY - 30, INK).r(GX, GY, 156, 1, INK); },
      draw(P, S, T) {
        if (S.m === 0) {
          const y = v => GY - (v - S.v) / (106 - S.v) * HT; [[A, 78, '#8fa6e0', '달빛'], [B, 144, '#f7b84e', '햇살']].forEach(([v, x, c, n]) => { const t = R(y(v)); P.r(x - 17, t, 35, GY - t, INK).r(x - 16, t + 1, 33, Math.max(0, GY - t - 1), c).r(x - 16, t + 1, 8, Math.max(0, GY - t - 1), lt(c, .35)); T(x, Math.max(36, t - 7), v + '명', 'lab'); T(x, GY + 6, n + ' 가게', 'num'); }); T(24, GY, R(S.v), 'num'); T(24, GY - HT, 106, 'num'); const k = (B - S.s) / (A - S.s); T(112, 21, S.s ? `햇살 막대가 ${num(R(k * 10) / 10)}배 길어요` : '정직한 그래프! 겨우 1.1배', S.s ? 'red' : 'gold'); if (S.s) { P.r(GX - 3, GY - 9, 7, 2, '#fdf6e0').r(GX - 3, GY - 6, 7, 2, '#fdf6e0').line(GX - 4, GY - 6, GX + 4, GY - 10, INK).line(GX - 4, GY - 3, GX + 4, GY - 7, INK); }
        } else if (S.m === 1) {
          const cake = (x, s) => { P.r(x - 14 * s, GY - 14 * s, 28 * s, 14 * s, INK).r(x - 14 * s + 1, GY - 14 * s + 1, 28 * s - 2, 14 * s - 2, '#f7c0cc').r(x - 14 * s + 1, GY - 9 * s, 28 * s - 2, 3 * s, '#fff6dc').r(x - 9 * s, GY - 21 * s, 18 * s, 7 * s, INK).r(x - 9 * s + 1, GY - 21 * s + 1, 18 * s - 2, 7 * s - 1, '#ef8f9f').ell(x, GY - 23 * s, 3 * s, 3 * s, INK).ell(x, GY - 23 * s, 2.2 * s, 2.2 * s, RED); }; cake(66, 1); if (S.w) { cake(140, 2); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { P.r(112 + i * 28, GY - 52 + j * 26, 28, 26, 'rgba(217,72,56,.0)'); dash(P, 112 + i * 28, GY - 52 + j * 26, 140 + i * 28, GY - 52 + j * 26, RED, 1, 2, 2); dash(P, 112 + i * 28, GY - 52 + j * 26, 112 + i * 28, GY - 26 + j * 26, RED, 1, 2, 2); } } else { cake(124, 1); cake(158, 1); } T(66, GY + 6, '작년 10개', 'num'); T(140, GY + 6, '올해 20개', 'num'); T(112, 23, S.w ? '가로세로 모두 2배 → 넓이는 4배!' : '같은 크기 그림이 2개 — 정직해요', S.w ? 'red' : 'gold');
        } else {
          const z = S.z, lo = lerp(0, 5, z), hi = lerp(11, 8, z), x = i => GX + 8 + (i - lo) / (hi - lo) * 138, y0 = lerp(0, 44, z), y1 = lerp(62, 51, z), y = v => GY - (v - y0) / (y1 - y0) * HT, q = i => { const a = Math.floor(i), f = i - a; return D[a] + ((D[a + 1] ?? D[a]) - D[a]) * f; }; for (let u = 0; u < 138; u++) { const i = lo + u / 138 * (hi - lo), v = R(y(q(i))), w = R(y(q(Math.min(11, i + (hi - lo) / 138)))); P.r(GX + 8 + u, Math.min(v, w), 1, Math.abs(v - w) + 2, z > .5 ? RED : LEAF); } D.forEach((v, i) => { if (i >= lo - .05 && i <= hi + .05) { ballAt(P, x(i), y(v), 2, z > .5 ? RED : LEAF); if (z > .5 || i % 2 === 0) T(x(i), GY + 6, i + 1 + '월', 'num'); } }); T(112, 23, z > .5 ? '손님이 뚝뚝 떨어지고 있다?!' : '일 년을 보면 50명 안팎으로 비슷해요', z > .5 ? 'red' : 'gold');
        }
        who(P, S, 'mole', 246, 158, { flip: true, joy: S.g.a && S.g.b && S.g.c }); who(P, S, me(), 216, 158, { joy: S.step === 2 }); bits(P, S, S.dt || 0);
      },
      read: S => S.m === 0 ? list(row('실제 손님', '96명 · 104명 (약 1.1배)'), row('막대의 길이', `${A - S.s} : ${B - S.s} (${num(R((B - S.s) / (A - S.s) * 10) / 10)}배)`)) : S.m === 1 ? list(row('실제', '10개 → 20개 (2배)'), row('그림의 넓이', S.w ? '2 × 2 = 4배' : '2배')) : list(row('보여 준 기간', S.r[0] ? '6월 ~ 9월만' : '1월 ~ 12월'), row('세로축', S.r[0] ? '44명부터' : '0명부터')),
      end: () => ({ ok: 1, fact: '세로축이 94 에서 시작하면 막대의 길이가 2 : 10 — 다섯 배로 보여요', why: '막대그래프는 길이로 크기를 견주기 때문에 축이 0 에서 시작해야 해요. 그림을 가로세로 모두 2배로 키우면 넓이가 4배가 되고, 꺾은선그래프에서 일부만 잘라 보여 주면 전혀 다른 이야기가 되지요. 그래프를 볼 때는 축의 시작, 그림의 넓이, 보여 준 기간을 꼭 확인하세요.', key: '그래프를 읽을 때 — 축은 어디서 시작하나? 넓이로 속이지 않나? 일부만 보여 주지 않나?' })
    });
  }

  /* ═══ 암호 우체국: 암호와 나머지 [12수문02-03] ═══ */
  {
    const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', sh = (s, k) => [...s].map(c => c === ' ' ? ' ' : A[(A.indexOf(c) + k + 260) % 26]).join(''), MS = [['HELLO', 3], ['ACORN', 7], ['SEE THE TREE', 11]], KO = ['안녕', '도토리', '저 나무를 봐'], CX = 74, CY = 76;
    LAB.def('cipher', {
      btn: '암호 편지 풀기', host: 'parrot', ground: { none: true },
      ask: { q: '알파벳을 몇 칸씩 밀어 쓴 암호 편지가 왔어요. 몇 칸 밀었는지(열쇠) 모를 때, 하나씩 모두 해 보면 많아야 몇 번 만에 풀릴까요?', c: ['25번', '26 × 26번', '끝없이 많아서 풀 수 없다'] },
      todo: '안쪽 원판을 돌려 보세요. 편지가 뜻이 통하는 말로 바뀌면 열쇠를 찾은 거예요.',
      init(S) { S.i = 0; S.k = 0; S.v = 0; S.n = 0; S.sent = 0; S.mode = 0; S.tr = new Set(); S.dec = () => sh(sh(MS[S.i][0], MS[S.i][1]), -S.k); S.chk = () => { if (S.mode || S.n > S.i) return; S.tr.add(S.k); if (S.k === MS[S.i][1]) { S.n++; SFX.play('right'); burst(S, 210, 74, 22, PARTY); } }; },
      goals: S => [['암호 편지 풀기', S.n, 3], ['내 편지를 암호로 바꿔 보내기', S.sent, 1]],
      ctl: S => [{ range: '열쇠 (미는 칸 수)', min: 0, max: 25, step: 1, get: () => S.k, set: v => { S.k = v; SFX.play('click'); S.chk(); }, fmt: v => v + '칸' }, { btn: '다음 편지', main: true, run: () => { S.i++; S.k = 0; S.tr = new Set(); SFX.play('open'); }, off: () => !!S.mode || S.n <= S.i || S.i > 1 }, { btn: () => S.mode ? '편지 풀기로' : '내 편지 쓰기', run: () => { S.mode = 1 - S.mode; S.k = S.mode ? 0 : S.n > S.i ? MS[S.i][1] : 0; S.out = 0; SFX.play('click'); }, off: () => !S.n }, { btn: '암호로 바꿔 보내기', run: () => { S.sent = 1; S.out = 1; SFX.play('stamp'); }, off: () => !S.mode || !S.k }],
      hot: (S, x, y) => near(x, y, CX, CY, 46), drag(S, x, y, first) { const a = Math.atan2(y - CY, x - CX); if (first) { if (!near(x, y, CX, CY, 62)) return false; S.a0 = a; S.k0 = S.k; return; } const k = ((S.k0 + R((a - S.a0) / TAU * 26)) % 26 + 26) % 26; if (k !== S.k) { S.k = k; SFX.play('click'); S.chk(); } },
      tick(S, dt) { S.dt = dt; let d = S.k - S.v; if (d > 13) d -= 26; if (d < -13) d += 26; S.v += d * Math.min(1, dt * 12); if (S.v < 0) S.v += 26; if (S.v >= 26) S.v -= 26; if (S.out) S.out += dt; },
      back(P) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) P.r(x, y, 2, 1, y < 132 ? (Math.floor(x / 18) % 2 ? '#e8dcc0' : '#efe5cc') : y < 135 ? INK : y % 9 === 0 ? '#a8744c' : '#bd8655'); P.r(0, 0, W, 8, RED).r(0, 8, W, 2, INK); for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) P.r(148 + i * 15, 14 + j * 11, 13, 9, '#c79a66').r(149 + i * 15, 15 + j * 11, 11, 7, '#8a5f3c').r(150 + i * 15, 19 + j * 11, 9, 2, (i + j) % 3 ? '#fff6dc' : '#f4b8c8'); P.ell(CX, CY, 60, 60, INK).ell(CX, CY, 59, 59, '#d9a860').ell(CX, CY, 56, 56, '#f7e4b8').ell(CX, CY, 43, 43, INK).ell(CX, CY, 42, 42, '#a9d3e6').ell(CX, CY, 29, 29, INK).ell(CX, CY, 28, 28, '#efe5cc'); },
      draw(P, S, T) {
        for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + i / 26 * TAU, b = -Math.PI / 2 + (i + S.v) / 26 * TAU; P.line(CX + Math.cos(a + TAU / 52) * 44, CY + Math.sin(a + TAU / 52) * 44, CX + Math.cos(a + TAU / 52) * 55, CY + Math.sin(a + TAU / 52) * 55, '#d9bd86'); P.line(CX + Math.cos(b + TAU / 52) * 30, CY + Math.sin(b + TAU / 52) * 30, CX + Math.cos(b + TAU / 52) * 41, CY + Math.sin(b + TAU / 52) * 41, '#7fb4cc'); T(CX + Math.cos(a) * 50, CY + Math.sin(a) * 50, A[i], 'num'); if (!i) S.at0 = b; else T(CX + Math.cos(b) * 36, CY + Math.sin(b) * 36, A[i], 'num'); } { const x = CX + Math.cos(S.at0) * 36, y = CY + Math.sin(S.at0) * 36; P.ell(x, y, 6, 6, INK).ell(x, y, 5, 5, RED); T(x, y, 'A', 'num lite'); } T(CX, CY - 11, `${S.k}칸`, 'gold'); T(CX, CY + 4, '밖 암호', 'num'); T(CX, CY + 15, '안 원래', 'num');
        const enc = S.mode ? sh('HELLO', S.k) : sh(MS[S.i][0], MS[S.i][1]), dec = S.mode ? 'HELLO' : S.dec(), ok = !S.mode && S.k === MS[S.i][1]; box(P, 146, 40, 132, 54, '#fff9e8', { t: 2 }); P.poly([[147, 41], [277, 41], [212, 58]], '#f1e3c2').line(147, 41, 212, 58, '#d9c39c').line(212, 58, 277, 41, '#d9c39c').ell(212, 56, 6, 6, INK).ell(212, 56, 5, 5, RED); T(212, 69, S.mode ? 'HELLO' : enc, 'lab'); T(212, 84, S.mode ? enc : dec, ok || S.mode ? 'gold' : 'blue'); if (!S.mode) { const c = {}; for (const x of enc) if (x !== ' ') c[x] = (c[x] || 0) + 1; const m = Math.max(...Object.values(c)); [...A].forEach((x, i) => { const h = c[x] || 0; P.r(148 + i * 5, 121 - h * 3, 4, h * 3, h === m ? ORG : '#b9a58c').r(148 + i * 5, 121, 4, 1, INK); }); T(212, 101, `가장 자주 나온 글자 ${Object.keys(c).find(x => c[x] === m)} ${m}번`, 'num'); } else T(212, 112, S.out ? '앵무새: 「HELLO!」 잘 풀었어요' : `모든 글자를 ${S.k}칸씩 밀어요`, S.out ? 'gold' : 'lab');
        T(CX, 146, ok ? `「${KO[S.i]}」 라는 뜻이에요!` : S.mode ? '열쇠를 정하고 보내세요' : `해 본 열쇠 ${S.tr.size}가지`, ok ? 'gold' : 'tag'); who(P, S, me(), 134, 161, { joy: S.step === 2 || ok }); who(P, S, 'parrot', 270, 162, { flip: true, joy: ok || S.out }); bits(P, S, S.dt || 0);
      },
      read: S => { const i = A.indexOf(sh('H', S.k)); return list(row('글자를 수로', 'A = 0, B = 1, …, Z = 25'), row('암호로 바꾸기', '(원래 수 + 열쇠) 를 26 으로 나눈 나머지'), row('H 를 밀면', `7 + ${S.k} = ${7 + S.k} → ${i} (${A[i]})`), row('풀 때는', '열쇠만큼 뺀다', 'dim')); },
      end: () => ({ ok: 0, fact: '26칸을 밀면 제자리 — 의미 있는 열쇠는 25가지뿐이에요', why: '글자를 수로 바꾸고 열쇠를 더한 다음 26 으로 나눈 나머지를 쓰는 암호예요. 열쇠가 25가지뿐이라 모두 해 보면 금방 풀리고, 자주 나오는 글자(영어에서는 E)를 보면 더 빨리 풀려요. 그래서 요즘 암호는 「아주 큰 두 소수를 곱하기는 쉬워도, 곱한 수를 다시 두 소수로 나누기는 몹시 어렵다」는 사실을 써요.', key: '암호 = (글자 + 열쇠) 를 26 으로 나눈 나머지 · 인터넷의 열쇠는 큰 소수의 곱' })
    });
  }
})();
