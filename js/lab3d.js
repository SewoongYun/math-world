/* 체험을 화면 가득 3D 로 보기 — 미끄럼틀 · 복리 기둥 · 골짜기.
   실험의 상태(S)와 식은 labs.js 의 것을 그대로 쓰고, 여기에서는 입체로 그리기만 합니다.
   도트 느낌: 화면의 1/3 크기로 그려서 흐림 없이 키우고, 모서리에는 한 점짜리 윤곽선, 캐릭터는 도트 그림을 세워 놓음.
   좌표: 1 = 그림 한 칸. x 오른쪽, y 위, z 앞 */
import * as THREE from 'three';
const LAB = window.LAB, PX = window.PX, INK = '#4a3630', TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, V = (x, y, z) => new THREE.Vector3(x, y, z);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── 재료 ── */
const texOf = (c, rep) => { const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
let ramp = null;
const toon = (color, o = {}) => { if (!ramp) { ramp = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat); ramp.magFilter = ramp.minFilter = THREE.NearestFilter; ramp.needsUpdate = true; } return new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...o }); };
const lineMat = new THREE.LineBasicMaterial({ color: INK });
const mesh = (geo, mat, x = 0, y = 0, z = 0, edge = 28) => { const m = new THREE.Mesh(geo, typeof mat === 'string' ? toon(mat) : mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (edge) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, edge), lineMat)); return m; };
const box = (w, h, d, c, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z);
const post = (a, b, t, c) => { const d = b.clone().sub(a), m = box(t, d.length(), t, c); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
const ball = (r, c) => { const g = new THREE.Group(), geo = new THREE.SphereGeometry(r, 18, 12); g.add(mesh(geo, c, 0, 0, 0, 0)); const o = new THREE.Mesh(new THREE.SphereGeometry(r + .9, 18, 12), new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })); g.add(o); return g; };
/* 도트 그림을 세워 놓은 캐릭터: 발끝이 자리 */
const kid = kind => { const c = LAB.body(kind); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: c ? texOf(c) : null, alphaTest: .5 })); s.center.set(.5, .04); if (c) s.scale.set(c.width, c.height, 1); return s; };
const noiseTex = (w, h, f) => { const c = PX.cv(w, h), P = PX.pen(PX.ctx(c)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) P.p(x, y, f(x, y)); return c; };

/* 떠 있는 섬: 풀밭 원판과 아래로 뾰족한 바위 */
function island(rx, rz) {
  const g = new THREE.Group(), sn = window.GATE && window.GATE.season || 'summer', C = { spring: ['#a9cf74', '#bcdc88', '#f4b6cc'], summer: ['#8fc25e', '#a6d272', '#fff1b0'], autumn: ['#d3a955', '#e2bd6c', '#d9683f'], winter: ['#a9c98a', '#f1f7f6', '#ffffff'] }[sn];
  const top = noiseTex(160, 110, (x, y) => PX.hash(x, y, 5) > .985 ? C[2] : PX.noise(x / 11, y / 9, 4) > .55 ? C[1] : C[0]);
  const a = new THREE.Mesh(new THREE.CylinderGeometry(1, .98, 7, 44), [toon(PX.dark(C[0], .2)), toon('#ffffff', { map: texOf(top) }), toon('#a0785e')]); a.scale.set(rx, 1, rz); a.position.y = -3.6; a.receiveShadow = true; g.add(a);
  const rock = new THREE.CylinderGeometry(.98, .16, 74, 16, 5), p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = (y + 37) / 74, j = PX.hash(Math.round(Math.atan2(p.getZ(i), p.getX(i)) * 10), Math.round(y), 8); if (k < .98) { const q = .78 + j * .34; p.setXYZ(i, p.getX(i) * q, y - (1 - k) * j * 22, p.getZ(i) * q); } }
  const r = new THREE.Mesh(rock.toNonIndexed(), toon('#a99fb0', { flatShading: true })); r.geometry.computeVertexNormals(); r.scale.set(rx, 1, rz); r.position.y = -44; g.add(r);
  return g;
}
const tree = (x, z, s = 1) => { const g = new THREE.Group(), c = LAB.leaf || '#84b95c'; g.add(box(4, 16, 4, '#7a5238', 0, 8, 0)); for (const [u, v, w, r] of [[0, 26, 0, 12], [-7, 20, 3, 8], [7, 21, -3, 9], [0, 20, 7, 8]]) { const b = ball(r, c); b.position.set(u, v, w); g.add(b); } g.position.set(x, 0, z); g.scale.setScalar(s); return g; };
const flag = (c, h = 24) => { const g = new THREE.Group(); g.add(box(1.6, h, 1.6, '#fff8e2', 0, h / 2, 0)); const f = box(13, 8, .8, c, 7, h - 4, 0); g.add(f); g.wave = t => { f.rotation.y = Math.sin(t * 4) * .25; }; return g; };

/* 길을 따라 단면을 밀어서 만든 미끄럼틀. path: [[x, y]…], z: 가운데 자리 */
function slide(path, z, color) {
  const cs = [[-3, -11], [7, -11], [7, -8.6], [0, -8.6], [0, 8.6], [7, 8.6], [7, 11], [-3, 11]], at = [];
  path.forEach(([x, y], i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; at.push(cs.map(([n, w]) => V(x + nx * n, y + ny * n, z + w))); });
  const P = [], col = [], base = new THREE.Color(color), lite = base.clone().lerp(new THREE.Color('#ffffff'), .35), quad = (a, b, c, d, k) => { for (const v of [a, b, c, a, c, d]) { P.push(v.x, v.y, v.z); col.push(k.r, k.g, k.b); } };
  for (let i = 0; i + 1 < at.length; i++) for (let j = 0; j < 8; j++) { const n = (j + 1) % 8; quad(at[i][j], at[i + 1][j], at[i + 1][n], at[i][n], j === 3 ? lite : base); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true;
  for (let j = 0; j < 8; j++) m.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(at.map(q => q[j])), lineMat)); for (const e of [at[0], at[at.length - 1]]) m.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(e), lineMat));
  return m;
}

/* ── 체험마다의 입체 ── 돌려주는 것: { group, span [가로, 세로], look 바라볼 곳, az·el 처음 각도, tick(S, dt, say) } */
const SCENES = {
  /* 미끄럼틀 두 개가 나란히: 앞이 굽은 길, 뒤가 곧은 길. 같은 시간마다 별을 떨어뜨려 빠르기를 보여 줌 */
  cycloid() {
    const Q = LAB.geo.cycloid, X = x => x - 147, Y = y => 138 - y, g = new THREE.Group(), at = ([x, y]) => [X(x), Y(y)], ZC = 17, ZL = -17, N = 48, me = window.UI.char();
    g.add(island(150, 74));
    const cp = [], lp = []; for (let i = 0; i <= N; i++) { cp.push(at(Q.cyc(i / N * Math.PI))); lp.push(at(Q.line(i / N))); }
    const x0 = X(Q.SX), y0 = Y(Q.SY), x1 = X(Q.EX), y1 = Y(Q.EY);
    g.add(slide(cp, ZC, '#f0b93c'), slide(lp, ZL, '#4f94d6'));
    /* 출발 탑 */
    for (const x of [x0 - 36, x0 - 5]) for (const z of [-28, 28]) g.add(box(5, y0 + 34, 5, '#8a5b3f', x, (y0 + 34) / 2, z));
    g.add(box(40, 5, 62, '#c08a5c', x0 - 20, y0 - 3, 0)); for (let z = -24; z <= 24; z += 8) g.add(box(40, .8, .8, '#8a5b3f', x0 - 20, y0 - .2, z));
    const roof = mesh(new THREE.ConeGeometry(42, 22, 4), '#e2604a', x0 - 20, y0 + 44, 0); roof.rotation.y = Math.PI / 4; roof.scale.set(.86, 1, 1.18); g.add(roof);
    for (let y = 9; y < y0 - 6; y += 10) g.add(box(3, 2.6, 30, '#d9a878', x0 - 39, y, 0)); for (const z of [-15, 15]) g.add(box(3.4, y0 + 10, 3.4, '#8a5b3f', x0 - 39, (y0 + 10) / 2, z));
    for (const [p, z] of [[cp, ZC], [lp, ZL]]) for (const k of [.38, .7]) { const [x, y] = p[Math.round(k * N)]; if (y > 14) for (const d of [-7, 7]) g.add(box(3, y - 3, 3, '#8d97a8', x, (y - 3) / 2, z + d)); }
    const sand = mesh(new THREE.CylinderGeometry(1, 1, 2.4, 28), '#f0dcae', x1 + 20, .6, 0); sand.scale.set(30, 1, 44); g.add(sand); const fl = flag('#e2604a', 46); fl.position.set(x1 + 40, 0, 0); g.add(fl);
    g.add(tree(-128, -40, 1.1), tree(118, -46, .9), tree(-118, 44, .7));
    const kids = { me: kid(me), pen: kid('sledder') }; g.add(kids.me, kids.pen);
    const balls = Q.CC.map(c => { const b = ball(6, c); g.add(b); return b; });
    const star = (c, z) => Array.from({ length: 9 }, (_, i) => { const m = mesh(new THREE.OctahedronGeometry(3.2), c, 0, 0, z, 10); m.visible = false; g.add(m); return m; }), sc = star('#fff3b8', ZC), sl = star('#d9efff', ZL);
    const path = (kind, t) => kind === 'c' ? at(Q.cyc(Math.min(Math.PI, Q.w * t))) : at(Q.line(Math.min(1, (t / Q.TL) ** 2)));
    return { group: g, span: [300, 170], look: V(0, 46, 0), az: .5, el: .4, tick(S, dt, say, t) {
      fl.wave(t); const ride = S.mode === 'ride', bs = S.mode === 'balls', mine = S.mine === 'c' ? 'c' : 'l', T = S.run;
      for (const [who, k] of [['me', mine], ['pen', mine === 'c' ? 'l' : 'c']]) {
        const s = kids[who], end = k === 'c' ? Q.TC : Q.TL, z = k === 'c' ? ZC : ZL, done = ride && T >= end;
        if (bs) s.position.set(x1 + 26 + (who === 'me' ? 0 : 8), 2, who === 'me' ? 26 : -26); else if (!ride) s.position.set(x0 - 16, y0, who === 'me' ? ZC : ZL); else if (done) s.position.set(x1 + 20, 2 + (k === 'c' || T < end + .8 ? Math.abs(Math.sin(t * 8)) * 6 : 0), z * .8); else { const [x, y] = path(k, T); s.position.set(x, y, z); }
        if (done) say(s.position.clone().add(V(0, 46, 0)), (end * Q.REAL).toFixed(2) + '초', k === 'c' ? 'gold' : 'blue');
      }
      for (const [arr, k] of [[sc, 'c'], [sl, 'l']]) arr.forEach((m, i) => { const ti = (i + 1) * .24, on = ride && T >= ti && ti < (k === 'c' ? Q.TC : Q.TL); m.visible = on; if (on) { const [x, y] = path(k, ti); m.position.set(x, y + 3, k === 'c' ? ZC : ZL); m.rotation.y = t * 2; } });
      balls.forEach((b, i) => { b.visible = bs; if (!bs) return; const c = Math.cos(Q.STR[i] / 2) * Math.cos(Q.w * Math.min(T, Q.TC) / 2), [x, y] = at(Q.cyc(2 * Math.acos(clamp(c, 0, 1)))); b.position.set(x + (T >= Q.TC ? i * 12 : 0), y + 6, ZC); });
      if (bs && T >= Q.TC) say(V(x1, 40, ZC), '셋이 동시에!', 'tag');
      say(V(X(130), Y(112) - 14, ZC + 12), '굽은 길', 'gold'); say(V(X(165), Y(100) + 26, ZL), '곧은 길', 'blue');
    } };
  },

  /* 돈기둥 길: 해마다 동전 기둥 두 개. 앞줄이 단리, 뒷줄이 복리 */
  interest() {
    const Q = LAB.geo.interest, g = new THREE.Group(), GAP = 13, HC = 3.2, MAXC = 46, N = 21, X = i => (i - 10) * GAP, ZS = 15, ZC = -15;
    g.add(island(182, 66));
    for (let i = -1; i < N; i++) { const s = box(GAP - 1.4, 1.6, 15, i % 5 === 0 ? '#f6dfa8' : '#e6d3ac', X(i) , .5, 0); g.add(s); }
    const side = noiseTex(12, 5, (x, y) => y === 4 ? '#6b4d2c' : y === 0 ? '#ffffff' : x % 3 === 0 ? '#dcdcdc' : '#f4f4f4'), cap = noiseTex(9, 9, (x, y) => { const d = Math.hypot(x - 4, y - 4); return d > 3.6 ? '#9a9a9a' : d > 2.6 ? '#ffffff' : x === 4 && Math.abs(y - 4) < 2 ? '#b8b8b8' : '#e6e6e6'; });
    const pile = c => { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(5.6, 5.6, HC, 14), [toon(c, { map: texOf(side, [2, 1]) }), toon(c, { map: texOf(cap) }), toon(c)], N * MAXC); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; }, A = pile('#6fb4e2'), B = pile('#f6c545'), M = new THREE.Matrix4();
    const rac = kid('raccoon'), me = kid(window.UI.char()), fl = flag('#e2604a', 26); g.add(rac, me, fl, tree(-150, -34, .9), tree(148, 34, .8));
    const rail = new THREE.Mesh(new THREE.BoxGeometry(GAP * N, .9, .9), new THREE.MeshBasicMaterial({ color: '#ffffff' })); g.add(rail);
    let key = '';
    return { group: g, span: [372, 200], look: V(0, 50, 0), az: -.3, el: .42, tick(S, dt, say, t) {
      const top = Math.max(300, Q.com(S.r, 20)), u = (MAXC - 1) * HC / top, h = v => Math.max(1, Math.round(v * u / HC)), k = S.r + '|' + S.v.toFixed(2);
      if (k !== key) { key = k; let a = 0, b = 0; for (let i = 0; i < N; i++) { const q = clamp(S.v - i + 1, 0, 1); if (q <= 0) break; const put = (m, n, z, c) => { for (let j = 0; j < n; j++) { const w = (PX.hash(i, j, z) - .5) * 1.1; M.makeTranslation(X(i) + w, HC * (j + .5) + 1, z); m.setMatrixAt(c++, M); } return c; }; a = put(A, Math.round(h(Q.sim(S.r, i)) * q), ZS, a); b = put(B, Math.round(h(Q.com(S.r, i)) * q), ZC, b); } A.count = a; B.count = b; A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true; }
      const go = S.go > 0 || Math.abs(S.v - S.y) > .02, hop = go ? Math.abs(Math.sin(t * 9)) * 4 : 0; me.position.set(X(S.v) + 2, 1.5 + hop, 3); rac.position.set(X(S.v) - 13, 1.5 + (go ? Math.abs(Math.cos(t * 9)) * 4 : 0), -2);
      let two = 0; while (Q.com(S.r, two) < 200 && two < 21) two++; fl.wave(t); fl.visible = S.y >= two && two < 21; if (fl.visible) { fl.position.set(X(two), h(Q.com(S.r, two)) * HC + 1, ZC); say(V(X(two), h(Q.com(S.r, two)) * HC + 40, ZC), two + '년째, 복리는 2배!', 'red'); }
      rail.position.set(0, 200 * u + 1, ZC - 9);
      for (let i = 0; i <= 20; i += 5) say(V(X(i), -3, ZS + 16), i + '년', 'lab');
      const i = Math.round(S.v); if (i > 1) { say(V(X(i) + 4, h(Q.sim(S.r, i)) * HC + 14, ZS), '단리 ' + Math.round(Q.sim(S.r, i)), 'blue'); if (!fl.visible || i - two > 2) say(V(X(i) + 4, h(Q.com(S.r, i)) * HC + 14, ZC), '복리 ' + Math.round(Q.com(S.r, i)), 'gold'); }
    } };
  },

  /* 그릇 모양 골짜기: 높이가 오차. 같은 높이의 띠를 두른 듯 칠해서 깊이가 보임 */
  descent() {
    const g = new THREE.Group(), RR = 3.35, U = 38, HY = 7, Y = (w, v = 0) => ((w - 3) ** 2 + v * v) * HY, X = w => (w - 3) * U, me = window.UI.char();
    const P = [], C = [], push = (a, b, c, d, k) => { for (const v of [a, b, c, a, c, d]) { P.push(...v); C.push(k.r, k.g, k.b); } }, at = (r, a) => [r * Math.cos(a) * U, r * r * HY, r * Math.sin(a) * U], NR = 14, NA = 56, bands = ['#4d6fa8', '#5c86b8', '#6fa3c4', '#86bfc4', '#9fd3b4', '#b9de98', '#d3e686', '#f0e08a'].map(c => new THREE.Color(c));
    for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const r0 = i / NR * RR, r1 = (i + 1) / NR * RR, a0 = j / NA * TAU, a1 = (j + 1) / NA * TAU; push(at(r0, a0), at(r0, a1), at(r1, a1), at(r1, a0), bands[Math.min(7, Math.floor(i / NR * 8))]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
    const bowl = new THREE.Mesh(geo, toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide })); bowl.receiveShadow = true; g.add(bowl);
    for (let i = 2; i <= NR; i += 2) { const r = i / NR * RR; g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: NA }, (_, j) => V(...at(r, j / NA * TAU)).add(V(0, .4, 0)))), i === NR ? lineMat : new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5 }))); }
    const lip = RR * RR * HY, rim = mesh(new THREE.CylinderGeometry(RR * U + 16, RR * U + 14, 7, 56, 1, true), toon('#8fb667', { side: THREE.DoubleSide }), 0, lip - 4, 0, 0), ring = new THREE.Mesh(new THREE.RingGeometry(RR * U - .5, RR * U + 16, 56), toon('#a9cf74')); ring.rotation.x = -Math.PI / 2; ring.position.y = lip; ring.receiveShadow = true;
    const rock = new THREE.Mesh(new THREE.CylinderGeometry(RR * U + 14, 26, lip + 26, 22, 4, true).toNonIndexed(), toon('#a99fb0', { flatShading: true, side: THREE.DoubleSide })); rock.position.y = lip / 2 - 21; rock.geometry.computeVertexNormals(); g.add(rim, ring, rock);
    const road = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 60 }, (_, i) => { const w = 3 + (i / 59 * 2 - 1) * RR; return V(X(w), Y(w) + 1, 0); })), new THREE.LineBasicMaterial({ color: '#fff8e2' })); g.add(road);
    const b = ball(8, '#f6c545'), fl = flag('#8fcf6a', 30), kidMe = kid(me), arrow = new THREE.Group(), shaft = box(1, 3, 3, '#e2604a', 0, 0, 0), head = mesh(new THREE.ConeGeometry(4.5, 9, 8), '#e2604a'); fl.position.set(0, 0, -5); kidMe.position.set(26, lip, -RR * U - 6); arrow.add(shaft, head); g.add(b, fl, kidMe, arrow);
    const dots = Array.from({ length: 7 }, () => { const m = ball(3, '#fff3c4'); g.add(m); return m; }); for (const [a, s] of [[2.6, 1], [3.7, .8], [5.9, .9]]) { const t = tree(Math.cos(a) * (RR * U + 7), Math.sin(a) * (RR * U + 7), s * .8); t.position.y = lip; g.add(t); }
    return { group: g, span: [345, 225], look: V(0, 34, 0), az: .35, el: .72,
      grab(S, p, first) { if (first && (S.out || Math.hypot(p.x - X(S.w), p.y - Y(S.w) - 8) > 24)) return false; S.w0 = clamp(Math.round((p.x / U + 3) * 10) / 10, 0, 6); S.reset(); }, tick(S, dt, say, t) {
      fl.wave(t); const to = clamp(S.w, -.7, 6.7), fr = clamp(S.from, -.7, 6.7), k = S.k, w = lerp(fr, to, k), y = lerp(Y(fr), Y(to), k) + Math.sin(k * Math.PI) * (10 + Math.abs(to - fr) * 9), gone = S.out && k >= 1;
      b.visible = !gone; b.position.set(X(w), y + 8, 0); b.rotation.z = -w * 4; dots.forEach((m, i) => { const h = S.hist[S.hist.length - 1 - i]; m.visible = h != null; if (h != null) { const q = clamp(h, -.7, 6.7); m.position.set(X(q), Y(q) + 3, 0); } });
      const gr = 2 * (S.w - 3), s = -Math.sign(gr), L = clamp(Math.abs(gr) * S.e * U, 8, 170); arrow.visible = k >= 1 && !gone && Math.abs(gr) > .08; if (arrow.visible) { arrow.position.set(X(S.w), Y(S.w) + 24, 0); shaft.scale.x = L - 6; shaft.position.x = s * (L - 6) / 2; head.position.x = s * (L - 3); head.rotation.z = -s * Math.PI / 2; say(V(X(S.w) + s * L / 2, Y(S.w) + 40, 0), '다음 걸음', 'red'); }
      if (gone) say(V(0, lip + 30, 0), '골짜기 밖으로 튕겨 나갔어요!', 'red'); say(V(0, -4, 22), '바닥 w = 3', 'tag'); say(V(30, lip + 48, -RR * U), S.n + '걸음', 'lab');
    } };
  }
};

/* ── 무대 ── */
let R = null, bad = false, scene, cam, cur = null, cv = null, w = 1, h = 1, dot = 3, wide = true, az = 0, el = 0, zoom = 1, touched = false, time = 0, dist = 400;
const P3 = V(0, 0, 0), ray = new THREE.Raycaster(), wall = new THREE.Plane(V(0, 0, 1), 0); let st = null, live = false, held = false, again = () => {};
const hit = e => { const r = cv.getBoundingClientRect(), p = V(0, 0, 0); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); return ray.ray.intersectPlane(wall, p) ? p : V(1e4, 1e4, 0); };      // 끌 때: 가운데 세로 면(z = 0)에서의 자리
function setup(canvas) {
  if (R || bad) return !bad;
  try { R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' }); } catch (e) { bad = true; return false; }
  R.setPixelRatio(1); R.shadowMap.enabled = true; R.shadowMap.type = THREE.BasicShadowMap; cv = canvas; cam = new THREE.PerspectiveCamera(28, 1, 10, 4000);
  const pts = new Map(); let gap = 0;
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} pts.set(e.pointerId, [e.clientX, e.clientY]); touched = true; gap = 0;
    if (cur && cur.grab && live && pts.size === 1 && cur.grab(st, hit(e), true) !== false) { held = true; again(true); } });
  cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; if (held) { cur.grab(st, hit(e), false); again(true); } else if (pts.size === 1) { const g = e.pointerType === 'mouse' ? 1 : .62; az -= (e.clientX - p[0]) * .007 * g; el = clamp(el + (e.clientY - p[1]) * .005 * g, .06, 1.35); } p[0] = e.clientX; p[1] = e.clientY; if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom = clamp(zoom * gap / d, .45, 1.8); gap = d; } });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { pts.delete(e.pointerId); gap = 0; held = false; });
  cv.addEventListener('wheel', e => { e.preventDefault(); touched = true; zoom = clamp(zoom * Math.exp(e.deltaY * .001), .45, 1.8); }, { passive: false });
  return true;
}
const wipe = o => o.traverse(m => { if (m.geometry) m.geometry.dispose(); for (const t of [].concat(m.material || [])) if (t !== lineMat) { if (t.map) t.map.dispose(); t.dispose(); } });
LAB.three = {
  has: k => !!SCENES[k] && !bad,
  open(kind, S, canvas) {
    if (!setup(canvas)) return false; LAB.three.close();
    scene = new THREE.Scene(); { const c = PX.cv(LAB.W, LAB.H); LAB.scene(PX.pen(PX.ctx(c)), { none: true }); scene.background = texOf(c); }
    scene.add(new THREE.HemisphereLight('#ffffff', '#cdbfd0', 1.9)); const sun = new THREE.DirectionalLight('#fff4da', 2.1); sun.position.set(-120, 260, 170); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, near: 10, far: 700 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .8; scene.add(sun);
    cur = SCENES[kind](); scene.add(cur.group); az = cur.az; el = cur.el; zoom = 1; touched = false; time = 0; return true;
  },
  close() { if (scene) { wipe(scene); if (scene.background) scene.background.dispose(); } scene = cur = null; held = false; },
  size(isWide) {
    if (!cur) return; wide = isWide; const W = innerWidth, H = innerHeight; dot = W < 700 ? 2 : Math.max(2, Math.round(Math.min(W / 430, H / 265))); w = Math.ceil(W / dot); h = Math.ceil(H / dot); R.setSize(w, h, false); cam.aspect = w / h;
    { const t = scene.background, a = cam.aspect / (LAB.W / LAB.H), x = Math.min(1, a), y = Math.min(1, 1 / a); t.repeat.set(x, y); t.offset.set((1 - x) / 2, (1 - y) / 2); }      // 하늘 그림이 늘어나지 않게 가운데를 잘라 씀
    /* 옆이나 아래의 글 상자를 비켜서 가운데를 잡음 */
    const sx = wide ? 400 / dot : 0, sy = wide ? 0 : h * .4, room = [w - sx, h - sy], tan = 2 * Math.tan(cam.fov * Math.PI / 360);
    dist = Math.max(cur.span[0] * h / (room[0] * .96 * tan), cur.span[1] * h / (room[1] * .84 * tan)); cam.setViewOffset(w, h, sx / 2, sy / 2 - (wide ? 0 : h * .03), w, h);
  },
  frame(S, dt, word, on, refresh) {
    st = S; live = on; again = refresh;
    if (!cur) return; time += dt; const a = az + (touched || still ? 0 : Math.sin(time * .4) * .16), d = dist * zoom, L = cur.look;
    cam.position.set(L.x + Math.sin(a) * Math.cos(el) * d, L.y + Math.sin(el) * d, L.z + Math.cos(a) * Math.cos(el) * d); cam.lookAt(L); cam.updateMatrixWorld();
    cur.tick(S, dt, (p, text, cls) => { P3.copy(p).project(cam); if (P3.z < 1) word((P3.x + 1) / 2 * innerWidth, (1 - P3.y) / 2 * innerHeight, text, cls); }, time);
    R.render(scene, cam);
  }
};
