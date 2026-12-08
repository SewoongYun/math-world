/* 수학 월드 — 건물과 체험물
   모든 건물은 문이 남쪽(+z)을 보도록 만들고, world.js 가 자리(at)·방향(rot)에 맞춰 놓습니다.
   돌려주는 값: group(모양) · size/circle/boxes/circles(부딪히는 곳) · entry(문 앞) · items(가까이 가면 뜨는 것)
               · actions(카드 단추) · update(매 순간) */
import { THREE, RoundedBoxGeometry, TAU, lerp, FONT, SERIF, INK, M, shade, mesh, B, RB, Cyl, beam, V, gable, oak, canvasTex, redraw, wrap, label, tag, board, mathText, mathWidth, Mat, baked, bake, G, glow, LIGHT } from './kit.js';
import { TEX } from './tex.js';
import { WINTER, lit, rod, face, litWin, doorway, awning, sign, lantern, bulbs, banner, arch, chimney, smoker, tiles, roofParts, roof, dormer, skylight, wallBox, logTex, panelTex, roundTex, labRoofTex, woodpile, planter, acUnit, tank } from './build.js';
import { makeCritter } from './critter.js';

const UI = window.UI, W = window.WORLD;
const WOOD = '#9a6238', CREAM = '#fff1d6', PAPER = '#fffaf0', LIME = '#c8f54a';

/* 나무 뼈대가 보이는 회벽 (1칸 8px). 벽 크기에 맞춰 그림 */
function timberTex(w, h, wall) {
  const W8 = Math.round(w * 8), H8 = Math.round(h * 8);
  const t = canvasTex(W8, H8, g => {
    const wood = '#5e4230', dark = '#48311f'; let s = W8 * 7 + H8;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = wall; g.fillRect(0, 0, W8, H8);
    for (let i = 0; i < W8 * H8 / 22; i++) { g.fillStyle = r() < .5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.22)'; g.fillRect(r() * W8 | 0, r() * H8 | 0, 1, 1); }
    const n = Math.max(2, Math.round(w / 2.6)), step = (W8 - 3) / n;
    g.strokeStyle = wood; g.lineWidth = 2;
    for (const k of [0, n - 1]) { const x0 = Math.round(k * step) + 2, x1 = Math.round((k + 1) * step) + 1; g.beginPath(); k ? (g.moveTo(x0, 4), g.lineTo(x1, H8 - 7)) : (g.moveTo(x1, 4), g.lineTo(x0, H8 - 7)); g.stroke(); }
    g.fillStyle = wood; g.fillRect(0, 0, W8, 4); g.fillRect(0, H8 - 10, W8, 3);
    for (let k = 0; k <= n; k++) g.fillRect(Math.round(k * step), 0, 3, H8);
    g.fillStyle = dark; g.fillRect(0, 3, W8, 1); g.fillRect(0, H8 - 8, W8, 1);
    for (let x = -3; x < W8; x += 7) { g.fillStyle = ['#a39d90', '#8f8a7e', '#b3ad9f'][r() * 3 | 0]; g.fillRect(x + ((x / 7) & 1 ? 3 : 0), H8 - 7, 6, 3); g.fillStyle = ['#a39d90', '#8f8a7e', '#b3ad9f'][r() * 3 | 0]; g.fillRect(x, H8 - 3, 6, 3); }
    g.fillStyle = '#6e695f'; g.fillRect(0, H8 - 4, W8, 1);
  });
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.anisotropy = 1;
  return t;
}
function timberBox(w, h, d, wall = CREAM) {
  const f = Mat({ map: timberTex(w, h, wall) }), s = Mat({ map: timberTex(d, h, wall) }), p = M(wall);
  return mesh(new THREE.BoxGeometry(w, h, d), [s, s, p, p, f, f], 0, h / 2, 0);
}
/* 기둥 두 개에 세운 안내판 */
/* 체험물 뒤의 칠판: 글씨가 도트로 뭉개지지 않게 s 배로 키우고, 앞의 물건에 덜 가리게 조금 올려 세움.
   위에서 비스듬히 내려다보는 화면이라 곧게 세우면 납작해 보이므로, 이젤처럼 뒤로 눕혀(LEAN) 화면 쪽을 보게 함.
   밝은 크림 줄 + 나무 틀로 둘러서 눈밭·풀밭·밤 어디서든 칠판이 또렷하게 떠 보이게 함 */
const LEAN = .5;
function signBoard(w, h, tex, x, y, z, ry = 0, s = 1.5) {
  const bottom = y - h / 2 + (s > 1 ? .35 : 0), y0 = bottom - .35; w *= s; h *= s;
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  const tilt = new THREE.Group(); tilt.position.set(0, y0, 0); tilt.rotation.x = -LEAN; g.add(tilt);
  tilt.add(B(w + .7, h + .7, .16, WOOD, 0, 0, -.13));
  tilt.add(B(w + .26, h + .26, .18, CREAM, 0, .22, -.1));
  const p = board(w, h, tex); p.position.set(0, .35 + h / 2, 0); tilt.add(p);
  for (const sx of [-1, 1]) g.add(Cyl(.12, .12, y0 + .1, WOOD, sx * (w / 2 - .4), 0, -.13, 6));
  const bz = -.25 - Math.sin(LEAN) * h * .55;
  g.add(beam(V(0, 0, bz - 1.1), V(0, y0 + Math.cos(LEAN) * h * .55, bz), .1, WOOD));   // 이젤처럼 뒤에서 받치는 다리
  return g;
}

/* ───────── 건물 ───────── */
/* ── 세월의 흔적: 벽을 타고 오르는 담쟁이, 흘러내린 녹물, 물가의 이끼 ──
   담쟁이는 밑동(a 쪽)이 빽빽하고 위로 갈수록 성기며, 색은 그늘·기본·밝음 세 단계 + 새잎.
   벽이 z 를 보면 axis 'z'(a→b 가 x), x 를 보면 'x'(a→b 가 z). at 은 벽 면의 자리, sign 은 벽이 보는 쪽 */
const wr = (() => { let s = 7919; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const LEAF = ['#2f6b4a', '#3f8a55', '#5aa867', '#86c47a'], RUST = ['#7d4f33', '#a8703f', '#c08a52'];
function ivy(g, a, b, y0, h, at, axis = 'z', sign = 1, amount = 1) {
  const parts = [], n = Math.round(Math.abs(b - a) * h * 10 * amount);
  for (let k = 0; k < n; k++) {
    const v = Math.pow(wr(), 1.7), u = wr() * (1 - v * .75), q = a + (b - a) * u, y = y0 + .1 + v * h, s = .2 + wr() * .17, o = at + sign * (.03 + wr() * .06);
    parts.push([axis === 'z' ? G.box(s, s, .08) : G.box(.08, s, s), LEAF[Math.min(3, Math.floor(wr() * 2.4 + v * 1.5))], axis === 'z' ? [q, y, o] : [o, y, q]]);
  }
  g.add(baked(parts));
}
function ivyRound(g, r0, r1, a0, a1, h, amount = 1) {                 // 둥근 벽 (천문대)
  const parts = [], n = Math.round(Math.abs(a1 - a0) * r0 * h * 10 * amount);
  for (let k = 0; k < n; k++) {
    const v = Math.pow(wr(), 1.7), a = a0 + (a1 - a0) * wr() * (1 - v * .7), y = .1 + v * h, r = lerp(r0, r1, v) + .04 + wr() * .06, s = .2 + wr() * .17;
    parts.push([G.box(s, s, .08), LEAF[Math.min(3, Math.floor(wr() * 2.4 + v * 1.5))], [Math.sin(a) * r, y, Math.cos(a) * r], [0, a, 0]]);
  }
  g.add(baked(parts));
}
function rust(g, a, b, top, len, at, skip) {                          // 위에서 흘러내린 녹물 자국 (z 를 보는 벽)
  const parts = [], n = Math.round((b - a) * 2.3);
  for (let k = 0; k < n; k++) {
    const x = a + wr() * (b - a), l = len * (.25 + wr() * .75), w = .1 + wr() * .16;
    if (skip && x > skip[0] && x < skip[1]) continue;
    parts.push([G.box(w, l, .05), RUST[k % 3], [x, top - l / 2, at]]);
    if (wr() < .55) parts.push([G.box(w * 2.4, .2, .05), RUST[(k + 1) % 3], [x, top - .1, at + .005]]);
  }
  g.add(baked(parts));
}

/* 건물은 위에서 내려다보이므로 지붕·옥상·앞마당에 볼거리를 두고, 벽에는 불 켜진 창과 등불을 답니다 (도구는 build.js) */
function house(p) {
  const g = new THREE.Group(), w = 8, d = 7, h = 4.2, f = face(g, 0, d / 2 + .02);
  g.add(timberBox(w, h, d));
  const r = roof(w + 1.2, 3, d + 1, p.color); r.position.y = h; g.add(r);
  const smoke = chimney(g, -2.4, h + .4, -1.2, 2.9);
  doorway(f, 0, 1.7, 2.7, '#7a4a35', { mat: p.color });
  for (const s of [-1, 1]) { litWin(f, s * 2.7, 1.65, 1.2, 1.3, { shut: p.color, box: true, style: 'curtain' }); lantern(f, s * 1.25, 2.25, .32, '#ffd27a', .8); }
  sign(f, 0, h + 1.05, .57, 'home', { w: 1.5, tilt: 0 });
  litWin(face(g, w / 2 + .02, 0, Math.PI / 2), 1.2, 1.65, 1.3, 1.2, { shut: p.color });
  litWin(face(g, -w / 2 - .02, 0, -Math.PI / 2), -1.2, 1.65, 1.3, 1.2, { shut: p.color });
  ivy(g, w / 2, w / 2 - 1, 0, 3.4, d / 2 + .04); ivy(g, d / 2, 1.2, 0, 3, w / 2 + .04, 'x', 1, .8);
  let t = 0;
  return { group: g, size: [w, d], labelY: 8.8, update(dt) { t += dt; smoke(t); } };
}

/* 잎이 무성한 나무 (섬의 나무와 같은 모양) */
const leafM = new Map();
function tree(s, color) {
  const g = new THREE.Group();
  if (!leafM.has(color)) leafM.set(color, Mat({ color, map: TEX.leaf }));
  g.add(Cyl(.3, .44, 2, '#6b4a2f', 0, 0, 0, 6));
  for (const [r, x, y, z] of [[1.55, 0, 2.9, 0], [1.1, 1, 2.3, .3], [1, -.9, 2.4, -.4], [.95, .1, 3.85, -.2], [.9, .1, 2.2, 1]]) g.add(mesh(new THREE.IcosahedronGeometry(r, 1), leafM.get(color), x, y, z));
  g.scale.setScalar(s);
  return g;
}
function acorn(g, x, y, z, s) {
  g.add(mesh(new THREE.SphereGeometry(s * .5, 10, 8), '#c98a3c', x, y, z));
  g.add(mesh(new THREE.SphereGeometry(s * .54, 10, 6, 0, TAU, 0, Math.PI * .45), '#6b4423', x, y + s * .08, z));
  g.add(Cyl(s * .06, s * .06, s * .3, '#6b4423', x, y + s * .5, z, 5));
}
/* 숲속 통나무 오두막: 돌 굴뚝, 장작더미, 박공의 도토리 간판, 마당을 가로지르는 줄 전구 */
function cabin(p, c) {
  const g = new THREE.Group(), w = 8.5, d = 6.5, h = 3.8, f = face(g, 0, d / 2 + .02), parts = [], GR = '#3f9d57', GD = '#2f7a45';
  g.add(wallBox(w, h, d, logTex, '#c98a52'));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 6; i++) {        // 모서리에서 엇갈려 튀어나온 통나무 끝
    const y = .75 + i * .5;
    parts.push(i % 2 ? [G.box(.56, .38, .38), '#b87a45', [sx * (w / 2 + .1), y, sz * (d / 2 - .2)]] : [G.box(.38, .38, .56), '#d9a468', [sx * (w / 2 - .2), y, sz * (d / 2 + .1)]]);
  }
  const r = roof(w + 1.6, 3.1, d + 1, GR, { trim: '#f0d6a4' }); r.position.y = h; g.add(r);
  const smoke = chimney(g, w / 2 + .52, 0, -.9, h + 2.3, { stone: true, w: 1.05, d: 1.2 });
  doorway(f, 0, 1.7, 2.7, '#6b4423', { mat: '#a8402f', step: '#b58449' });
  for (const s of [-1, 1]) { litWin(f, s * 2.75, 1.6, 1.3, 1.25, { shut: GD, box: true, style: 'curtain' }); lantern(f, s * 1.25, 2.2, .32, '#ffd27a', .8); }
  sign(f, 0, h + 1.05, .57, 'acorn', { w: 1.5, tilt: 0 });
  parts.push([G.box(4.6, .1, 1.6), '#b58449', [0, .05, d / 2 + .8]], [G.box(4.6, .08, .12), '#8a6238', [0, .05, d / 2 + 1.6]]);      // 문 앞 마루
  for (let i = 1; i < 6; i++) parts.push([G.box(.05, .11, 1.6), '#8a6238', [-2.3 + i * .767, .05, d / 2 + .8]]);
  woodpile(parts, w / 2 + .5, 0, 1, 4, 3, 'x');
  parts.push([G.box(1.25, .1, 1.9), GD, [w / 2 + .55, 1.5, 1], [0, 0, -.32]]);                                                      // 장작 지붕
  g.add(Cyl(.12, .12, 2.6, '#7a5a3c', -5.6, 0, 4.2, 6)); acorn(g, -5.6, 3.3, 4.2, .8);
  g.add(Cyl(.1, .1, 2.6, '#7a5a3c', 5.3, 0, 4.5, 6)); lantern(g, 5.3, 2.85, 4.5);
  bulbs(g, [-.3, h + 2.6, d / 2 + .55], [-5.6, 2.55, 4.2], 8, .7); bulbs(g, [.3, h + 2.6, d / 2 + .55], [5.3, 2.6, 4.5], 8, .7);
  g.add(baked(parts));
  ivy(g, -w / 2, -w / 2 + 1, 0, 3.3, d / 2 + .04); ivy(g, d / 2, -.8, 0, 3.1, -w / 2 - .04, 'x', -1);       // 왼쪽 모서리를 타고 오른 담쟁이
  ivy(g, w / 2, w / 2 - .7, 0, 1.6, d / 2 + .04, 'z', 1, .7);
  const circles = [[-5.6, 4.2, .4], [5.3, 4.5, .35]];
  for (let i = 0; i < 16; i++) {                       // 둘레의 참나무와 떨어진 도토리
    const a = (i / 16) * TAU + c.rnd() * .25, rad = 8.5 + c.rnd() * 7, x = Math.sin(a) * rad, z = Math.cos(a) * rad;
    const [wx, wz] = c.world(x, z);
    if ((Math.abs(x) < 3.6 && z > 0) || !c.free(wx, wz)) continue;
    const s = .95 + c.rnd() * .55, t = tree(s, i % 3 ? '#4f8a3a' : '#6f9a3c');
    if (Math.abs(x) < 8 && z > 1 && z < 10.5) continue;                 // 앞마당(등불 기둥과 창 앞)은 비워 둠
    t.position.set(x, 0, z); g.add(t); circles.push([x, z, .5]);
    if (i % 2 === 0) acorn(g, x + 1.2 * s, .16, z + 1.3 * s, .3);
  }
  // 더 화려하게: 길 위의 아치 문, 박공을 따라 두른 줄 전구, 지붕 위에서 도는 바람개비
  arch(g, 0, d / 2 + 4.7, 4.6, 3.7, '#8a5a34', 'acorn'); circles.push([-2.3, d / 2 + 4.7, .35], [2.3, d / 2 + 4.7, .35]);
  for (const sx of [-1, 1]) bulbs(g, [sx * (w / 2 + .8), h + .05, d / 2 + .62], [0, h + 3.05, d / 2 + .62], 6, .2);
  const vane = new THREE.Group(); vane.position.set(0, h + 3.1, -1.2); g.add(vane);
  vane.add(baked([[G.cyl(.05, .05, 1.5, 5), '#3a3340', [0, .75, 0]], [G.box(1.5, .08, .08), '#3a3340', [0, 1.35, 0]], [G.cone(.2, .42, 4), '#d39a1a', [.85, 1.35, 0], [0, 0, -Math.PI / 2]], [G.box(.42, .36, .06), '#d39a1a', [-.7, 1.35, 0]], [G.ball(.14, 6, 5), '#d39a1a', [0, 1.56, 0]]]));
  let t = 0;
  return { group: g, size: [w, d], circles, boxes: [[w / 2, -1.6, w / 2 + 1.15, 2]], labelY: 9, update(dt) { t += dt; smoke(t); vane.rotation.y = Math.sin(t * .5) * 1.2 + Math.sin(t * 1.7) * .25; } };
}

/* 톱니바퀴 (작업장 탑에서 맞물려 돎) */
function gear(r, color, teeth = 8) {
  const k = new THREE.Group(), parts = [[G.torus(r, r * .16, 20), color, [0, 0, 0]], [G.cyl(r * .28, r * .28, .16, 8), color, [0, 0, 0], [Math.PI / 2, 0, 0]]];
  for (let i = 0; i < teeth; i++) { const a = i / teeth * TAU; parts.push([G.box(r * .34, r * .32, .14), color, [Math.cos(a) * r * 1.16, Math.sin(a) * r * 1.16, 0], [0, 0, a + Math.PI / 2]]); }
  for (let i = 0; i < 2; i++) parts.push([G.box(r * 1.9, r * .16, .1), color, [0, 0, 0], [0, 0, i * Math.PI / 2 + .4]]);
  k.add(baked(parts)); return k;
}

/* 투자 교실: 줄무늬 차양을 두른 가게, 옥상 마당에는 오르는 막대그래프와 파라솔, 다락채 */
function school(p) {
  const g = new THREE.Group(), w = 10, d = 8, h = 4.6, y0 = h + .55, col = p.color, rim = shade(col, -.06), parts = [];
  const f = face(g, 0, d / 2 + .02), L = face(g, -w / 2 - .02, 0, -Math.PI / 2), R = face(g, w / 2 + .02, 0, Math.PI / 2);
  g.add(timberBox(w, h, d)); g.add(RB(w + .8, .6, d + .8, col, 0, h - .1, 0, .25));
  { const t = TEX.plank.clone(); t.repeat.set(w / 4, d / 4); t.needsUpdate = true; g.add(B(w - .2, .08, d - .2, Mat({ map: t, color: '#f4e6cf' }), 0, y0 - .08, 0)); }     // 옥상 마루
  for (const s of [-1, 1]) parts.push([G.box(w + .8, .42, .24), rim, [0, y0 + .16, s * (d / 2 + .28)]], [G.box(.24, .42, d + .34), rim, [s * (w / 2 + .28), y0 + .16, 0]],
    [G.box(w + .9, .08, .32), CREAM, [0, y0 + .4, s * (d / 2 + .28)]], [G.box(.32, .08, d + .9), CREAM, [s * (w / 2 + .28), y0 + .4, 0]]);
  // 가게 앞
  doorway(f, 0, 2, 2.8, '#34406b', { mat: '#f2b632' });
  for (const s of [-1, 1]) { litWin(f, s * 3.2, 1.55, 2.3, 1.5, { style: 'shop', frame: '#34406b', sill: CREAM, box: true, glow: 1.5 }); lantern(f, s * 1.55, 2.3, .32, '#ffd27a', .8); }
  awning(f, 0, 3.95, w - .6, 1.05, col);
  for (const x of [-2.4, .7]) litWin(L, x, 1.6, 1.7, 1.4, { shut: col, box: true, style: 'curtain' });
  awning(L, -.85, 3.95, 5.6, 1, col);
  sign(g, -w / 2 - .3, y0 + 1.75, -.6, 'coin', { w: 2, ry: -Math.PI / 2, legs: .4 });
  litWin(R, 0, 1.6, 1.6, 1.3, { shut: col });
  // 다락채
  const ux = 2.4, uz = -1.4, uw = 4.4, ud = 4.2, uh = 2.5;
  const ub = timberBox(uw, uh, ud); ub.position.set(ux, y0 + uh / 2, uz); g.add(ub);
  const ur = roof(uw + 1, 1.9, ud + .9, col); ur.position.set(ux, y0 + uh, uz); g.add(ur);
  litWin(face(g, ux, uz + ud / 2 + .02, 0, y0), 0, 1.3, 1.7, 1.2, { style: 'curtain', shut: col });
  { const ul = face(g, ux - uw / 2 - .02, uz, -Math.PI / 2, y0); doorway(ul, .95, 1.2, 2.05, '#34406b', { step: CREAM }); litWin(ul, -.95, 1.3, 1.1, 1); }
  dormer(g, ux - 1.9, y0 + uh + .2, uz, -Math.PI / 2, col, { w: 1.4 });
  const smoke = chimney(g, ux + 1.4, y0 + uh + .5, uz - 1, 1.9, { w: .7 });
  // 옥상 마당: 오르는 막대그래프와 화살표
  const bars = [.8, 1.3, 1.9, 2.7, 3.6], bx = i => -3.8 + i, bz = i => -3.1 + i * 1.55, top = bars.map((v, i) => [bx(i), y0 + v + .55, bz(i)]), lime = [];      // 비스듬히 세워 옆에서도 앞에서도 오르는 모양
  bars.forEach((v, i) => g.add(RB(.95, v, .95, '#f2b632', bx(i), y0, bz(i), .15)));
  top.push([.75, y0 + 4.85, 3.95]);
  for (let i = 0; i < 5; i++) lime.push(rod(top[i], top[i + 1], .08, LIME));
  lime.push([G.cone(.3, .6, 6), LIME, top[5], rod(top[4], top[5], .08, LIME)[3]]);
  g.add(lit(lime)); { const gl = glow(LIME, 2.4, .35); gl.position.set(top[5][0], top[5][1], top[5][2]); g.add(gl); }
  const px = -3.3, pz = 2.5;                                                    // 파라솔과 탁자
  parts.push([G.cyl(.06, .06, 2.3, 5), '#5e4230', [px, y0 + 1.15, pz]], [G.cone(1.45, .55, 8), '#e8593c', [px, y0 + 2.5, pz]], [G.cyl(1.47, 1.47, .08, 8), CREAM, [px, y0 + 2.22, pz]], [G.ball(.12, 6, 5), CREAM, [px, y0 + 2.82, pz]],
    [G.cyl(.62, .62, .08, 10), CREAM, [px, y0 + .8, pz]], [G.cyl(.2, .2, .45, 8), col, [px - .9, y0 + .22, pz - .2]], [G.cyl(.2, .2, .45, 8), col, [px + .3, y0 + .22, pz + .95]]);
  if (WINTER) parts.push([G.cone(.95, .3, 8), '#ffffff', [px, y0 + 2.7, pz]]);
  planter(parts, -4.35, y0, -.4); planter(parts, 4.3, y0, 3.2); planter(parts, -1.2, y0, -3.45, .9);
  for (const z of [3.75, -3.75]) parts.push([G.box(.1, 2.3, .1), '#5e4230', [-4.65, y0 + 1.15, z]]);
  bulbs(g, [ux, y0 + uh + 1.9, uz + ud / 2 + .5], [-4.65, y0 + 2.3, 3.75], 8, .6); bulbs(g, [ux, y0 + uh + 1.9, uz - ud / 2 - .5], [-4.65, y0 + 2.3, -3.75], 8, .6);
  g.add(baked(parts));
  ivy(g, -w / 2, -w / 2 + .9, 0, 3.6, d / 2 + .05, 'z', 1, .8); ivy(g, d / 2, 2.5, 0, 3.2, -w / 2 - .05, 'x', -1, .7);
  for (let i = 0; i < 5; i++) g.add(Cyl(.55, .55, .2, '#e2b23a', 3.9, i * .22, d / 2 + 1.3, 14));       // 동전 탑
  for (let i = 0; i < 3; i++) g.add(Cyl(.55, .55, .2, '#e2b23a', 2.7, i * .22, d / 2 + 1.8, 14));
  // 더 화려하게: 옥상 네 귀의 깃발, 다락채 위에서 도는 큰 동전, 문 옆 입간판
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) banner(g, sx * (w / 2 + .28), sz * (d / 2 + .28), col, '#f2b632', { y: y0 + .3, h: 2.7, len: 1.3, side: -sx, lamp: false });
  const coin = new THREE.Group(); coin.position.set(ux, y0 + uh + 3.95, uz); g.add(coin, Cyl(.07, .07, 1.4, '#3a3340', ux, y0 + uh + 1.8, uz, 6));
  coin.add(baked([[G.cyl(.85, .85, .16, 18), '#f2b632', [0, 0, 0], [Math.PI / 2, 0, 0]], [G.torus(.85, .08, 18), '#b07d0c', [0, 0, 0]], [G.cyl(.5, .5, .22, 14), '#ffd65a', [0, 0, 0], [Math.PI / 2, 0, 0]], [G.box(.14, .62, .28), '#b07d0c', [0, 0, 0]]]));
  coin.add(glow('#ffd27a', 2.8, .3));
  sign(g, -3.5, 1.05, d / 2 + 1.6, 'coin', { w: 1.1, legs: .5, tilt: -.2 });
  let t = 0;
  return { group: g, size: [w, d], circles: [[3.9, d / 2 + 1.3, .6], [2.7, d / 2 + 1.8, .6], [-3.5, d / 2 + 1.6, .45]], labelY: 13.7, update(dt) { t += dt; smoke(t); coin.rotation.y = t * 1.5; } };
}

/* 오래된 연구실: 철판 벽에 초록빛 둥근 창, 옥상에는 물탱크·녹슨 실외기·빛나는 천창·김 나는 배기통 */
function lab(p) {
  const g = new THREE.Group(), w = 11, d = 8, h = 5, ry = h + .35, locked = !p.url, col = p.color, f = face(g, 0, d / 2 + .02), parts = [], ST = '#7d8690';
  g.add(wallBox(w, h, d, panelTex(col), '#8b9097')); g.add(B(w + .5, .35, d + .5, '#8b9097', 0, h, 0));
  { const sd = M('#70767e'), top = Mat({ map: labRoofTex(w - .3, d - .3, [.6, -.2, 4, 2.2], [-2.3, 2.3]) }); g.add(mesh(new THREE.BoxGeometry(w - .3, .06, d - .3), [sd, sd, top, sd, sd, sd], 0, ry + .01, 0)); }
  tank(g, -3.5, ry, -1.7, { color: '#b4bcc5', band: col, lid: '#70767e', r: 1.05, h: 1.6, legs: .9, rust: true });
  acUnit(g, .7, ry, -2.7, 0, .85); acUnit(g, 2.3, ry, -2.7, 0, .3);
  skylight(g, 2.3, ry, 1, 3, 2, 'toxic');
  g.add(Cyl(.34, .34, 1.5, ST, -1.1, ry, -2.6, 8), Cyl(.44, .44, .16, '#5a5f66', -1.1, ry + 1.4, -2.6, 8));       // 배기통
  const fume = smoker(g, -1.1, ry + 1.9, -2.6, '#b6f07a');
  g.add(Cyl(.08, .08, 3.2, '#5a5f66', 4.4, ry, -3, 6));
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.24, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff3b30' })), lampG = glow('#ff5a4a', 2.4, .5);
  lamp.position.set(4.4, ry + 3.35, -3); lampG.position.copy(lamp.position); g.add(lamp, lampG);
  { const x = -3.35, z0 = d / 2 + .42, z1 = d / 2 + .14;                         // 옥상에서 벽을 타고 내려오는 배관
    parts.push(rod([x, ry + .14, -.7], [x, ry + .14, z0], .1, ST), rod([x, ry + .14, z0], [x, h - .12, z0], .1, ST), rod([x, h - .12, z0], [x, h - .3, z1], .1, ST), rod([x, h - .3, z1], [x, .15, z1], .1, ST),
      [G.box(.3, .12, .3), '#5a5f66', [x, 2.6, z1]], [G.cyl(.22, .22, .07, 8), '#d8372f', [x, 1.3, z1 + .16], [Math.PI / 2, 0, 0]]); }
  doorway(f, 0, 2.6, 3, '#3a3d42', { style: 'steel', frame: '#f2c21a', step: '#8b9097' });
  sign(f, 0, 4, .12, 'flask', { w: 1.5, tilt: 0, bg: '#1d2a22', color: '#a6f06a', rim: '#3a3d42' });
  for (const x of [-4.1, -2.6, 2.6, 4.1]) litWin(f, x, 1.9, 1, 1, { kind: 'toxic', style: 'round', frame: '#5a5f66', sill: '#8b9097', glow: 2.3 });
  for (const s of [-1, 1]) lantern(f, s * 1.8, 3.3, .32, '#d6ffb0', .8);
  rust(g, -w / 2 + .2, w / 2 - .2, 3.7, 1.3, d / 2 + .03, [-1.9, 1.9]); rust(g, -w / 2 + .2, w / 2 - .2, h, .65, d / 2 + .11);      // 띠와 처마 밑으로 흘러내린 녹물
  ivy(g, -w / 2, -w / 2 + 1.2, 0, 3.4, d / 2 + .04); ivy(g, d / 2, .5, 0, 2.8, -w / 2 - .04, 'x', -1, .8);
  if (locked) { const z = d / 2 + .3; g.add(beam(V(-1.5, .3, z), V(1.5, 2.8, z), .09, '#f2c21a'), beam(V(1.5, .3, z), V(-1.5, 2.8, z), .09, '#f2c21a')); }
  const cans = [[-4.2, d / 2 + 1.2], [-3.1, d / 2 + 1.7]];
  for (const [x, z] of cans) { g.add(Cyl(.5, .5, 1.3, col, x, 0, z, 12)); g.add(Cyl(.52, .52, .12, '#f2c21a', x, .85, z, 12)); }
  g.add(lit([[G.cyl(.62, .62, .03, 10), '#7be06a', [-4.7, .03, d / 2 + 2.4]], [G.cyl(.3, .3, .04, 8), '#c8ffa0', [-4.6, .03, d / 2 + 2.3]]]));      // 통에서 샌 초록 웅덩이
  { const gl = glow('#a6f06a', 2.6, .26); gl.position.set(-4.7, .4, d / 2 + 2.4); g.add(gl); }
  g.add(baked(parts));
  // 더 화려하게: 옥상에서 도는 접시 안테나, 처마를 두른 초록 네온, 길가의 경고 깃발
  const dish = new THREE.Group(); dish.position.set(-.7, ry, 1); g.add(dish, Cyl(.3, .4, .5, '#5a5f66', -.7, ry, 1, 8));
  dish.add(baked([[G.cyl(.08, .08, .9, 6), ST, [0, .9, 0]], [G.cone(.95, .45, 12), '#cfd6dc', [0, 1.5, .25], [-2.2, 0, 0]], rod([0, 1.5, .25], [0, 1.91, .82], .03, '#5a5f66')]), lit([[G.ball(.1, 6, 5), '#a6f06a', [0, 1.93, .85]]]));
  g.add(lit([[G.box(w - .8, .1, .1), '#a6f06a', [0, h + .42, d / 2 + .3]], [G.box(.1, .1, d - .8), '#a6f06a', [-w / 2 - .3, h + .42, 0]], [G.box(.1, .1, d - .8), '#a6f06a', [w / 2 + .3, h + .42, 0]]]));
  for (const x of [-3.6, 0, 3.6]) { const gl = glow('#a6f06a', 2.2, .2); gl.position.set(x, h + .42, d / 2 + .4); g.add(gl); }
  for (const sx of [-1, 1]) banner(g, sx * 2.7, d / 2 + 3, '#f2c21a', '#2b2536', { side: sx, lamp: '#c8ffa0' });
  let t = 0;
  return { group: g, size: [w, d], circles: cans.map(([x, z]) => [x, z, .6]).concat([[-2.7, d / 2 + 3, .3], [2.7, d / 2 + 3, .3]]), labelY: 10.4, update(dt) { t += dt; lamp.visible = lampG.visible = (t % 1.4) < .7; fume(t); dish.rotation.y = t * .7; } };
}

/* 관측소: 갈빗대 두른 둥근 지붕이 열려 망원경이 나오고, 난간 두른 전망대와 곁탑, 둥근 창이 빙 둘러 있음 */
function observatory(p) {
  const g = new THREE.Group(), col = p.color, H = 4.2, R = 4.05, D0 = H + .2, rib = shade(col, .16), ST = '#d8cfbc', RAIL = '#5e4230', parts = [], on = [];
  const arch = { style: 'arch', frame: '#8a7f6c', sill: '#a39d90', glow: 1.7 };
  g.add(Cyl(4.62, 4.72, .35, '#a39d90', 0, 0, 0, 24));
  g.add(mesh(new THREE.CylinderGeometry(4.2, 4.5, H, 24), [Mat({ map: roundTex(col) }), M(ST), M(ST)], 0, H / 2, 0));
  g.add(Cyl(4.8, 4.5, .3, ST, 0, H - .05, 0, 24));                                    // 전망대 바닥과 난간
  parts.push([G.torus(4.68, .06, 32), RAIL, [0, H + 1.05, 0], [Math.PI / 2, 0, 0]], [G.torus(4.68, .045, 32), RAIL, [0, H + .65, 0], [Math.PI / 2, 0, 0]]);
  for (let k = 0; k < 20; k++) { const a = k * TAU / 20; parts.push([G.box(.1, .85, .1), RAIL, [Math.sin(a) * 4.68, H + .65, Math.cos(a) * 4.68]]); }
  g.add(mesh(G.dome(R, 20), col, 0, D0, 0));
  for (let k = 0; k < 8; k++) {                                                      // 둥근 지붕의 갈빗대
    const a = (k + .5) * TAU / 8, q = j => { const ph = j * Math.PI / 12; return [Math.sin(ph) * Math.sin(a) * (R + .03), D0 + Math.cos(ph) * (R + .03), Math.sin(ph) * Math.cos(a) * (R + .03)]; };
    for (let j = 0; j < 6; j++) parts.push(rod(q(j), q(j + 1), .07, rib));
  }
  parts.push([G.torus(R + .02, .1, 32), rib, [0, D0 + .1, 0], [Math.PI / 2, 0, 0]]);
  for (let ph = .2; ph < 1.35; ph += .22) parts.push([G.box(1.25, .95, .1), '#12313a', [0, D0 + Math.cos(ph) * (R + .02), Math.sin(ph) * (R + .02)], [ph - Math.PI / 2, 0, 0]]);      // 열린 틈
  const A = [0, D0 + 1.4, 1.3], E = [0, D0 + 5, 4.4], mid = k => [0, lerp(A[1], E[1], k), lerp(A[2], E[2], k)], side = k => [.5, lerp(A[1], E[1], k) + .1, lerp(A[2], E[2], k)];
  parts.push(rod(A, E, .34, '#e6dcc6', 8), rod(mid(.9), mid(1.01), .42, '#d39a1a', 8), rod(mid(.42), mid(.5), .4, '#d39a1a', 8), rod(side(.35), side(.72), .11, '#d39a1a', 6));      // 망원경
  on.push(rod(mid(1.01), mid(1.03), .3, '#bfe9ff', 8), [new THREE.OctahedronGeometry(.38), '#ffe07a', [0, D0 + R + .8, 0]]);
  parts.push([G.box(.08, .6, .08), RAIL, [0, D0 + R + .2, 0]]);
  for (const [c, s, o, x, y, z] of [['#bfe9ff', 1.6, .4, E[0], E[1], E[2]], ['#ffd27a', 3.2, .3, 0, D0 + 1.6, 1.9], ['#ffe07a', 2, .4, 0, D0 + R + .8, 0]]) { const gl = glow(c, s, o); gl.position.set(x, y, z); g.add(gl); }
  // 현관채
  g.add(B(2.7, 3.2, 1, '#f1ece0', 0, 0, 4.4));
  { const r = roof(3.3, 1.1, 1.5, col); r.position.set(0, 3.2, 4.45); g.add(r); }
  const f = face(g, 0, 4.92);
  doorway(f, 0, 1.7, 2.7, '#12313a', { mat: col });
  for (const s of [-1, 1]) lantern(f, s * 1.2, 2.2, .28, '#ffd27a', .75);
  for (const a of [.95, 1.9, 2.52, Math.PI, 3.76, 4.38]) litWin(face(g, Math.sin(a) * 4.37, Math.cos(a) * 4.37, a), 0, 2.3, .9, 1.4, arch);
  // 곁탑
  const aT = -1.15, tx = Math.sin(aT) * 5.3, tz = Math.cos(aT) * 5.3;
  g.add(Cyl(1.72, 1.8, .35, '#a39d90', tx, 0, tz, 14), Cyl(1.5, 1.62, 3.5, '#f1ece0', tx, 0, tz, 14), Cyl(1.7, 1.55, .22, ST, tx, 3.4, tz, 14), mesh(G.cone(1.95, 2.3, 12), col, tx, 4.75, tz));
  for (const a of [aT, aT + 1.5]) litWin(face(g, tx + Math.sin(a) * 1.56, tz + Math.cos(a) * 1.56, a), 0, 2.1, .7, 1, { ...arch, glow: 1.9 });
  on.push([new THREE.OctahedronGeometry(.26), '#ffe07a', [tx, 6.3, tz]]); parts.push([G.box(.07, .4, .07), RAIL, [tx, 6, tz]]);
  if (WINTER) parts.push([G.cone(.95, 1.05, 12), '#ffffff', [tx, 5.42, tz]]);
  for (let k = 0; k < 20; k++) {                                                     // 난간 위의 별빛 전구
    const a = k * TAU / 20, c = ['#ffe07a', '#bfe9ff'][k % 2], q = [Math.sin(a) * 4.68, H + 1.2, Math.cos(a) * 4.68]; on.push([G.box(.16, .16, .16), c, q]);
    if (k % 4 === 2) { const gl = glow(c, 1.3, .32); gl.position.set(q[0], q[1], q[2]); g.add(gl); }
  }
  for (const sa of [-.62, .62]) banner(g, Math.sin(sa) * 4.72, Math.cos(sa) * 4.72, '#1d3557', '#ffe07a', { y: H + .2, h: 2.9, len: 1.5, side: sa < 0 ? -1 : 1, lamp: false });
  const orbs = [];                                                                   // 꼭대기 별 둘레를 도는 행성 고리
  for (const [r, ax, az, c, sp] of [[1.15, 1.1, .3, '#8fe0ff', 1.6], [1.75, 1.75, -.35, '#ff8f6b', -1]]) {
    const ring = new THREE.Group(), spin = new THREE.Group(); ring.position.set(0, D0 + R + .8, 0); ring.rotation.set(ax, 0, az); g.add(ring); ring.add(spin, baked([[G.torus(r, .035, 28), '#d39a1a', [0, 0, 0]]]));
    spin.add(lit([[G.ball(.17, 8, 6), c, [r, 0, 0]]])); { const gl = glow(c, 1.3, .4); gl.position.set(r, 0, 0); spin.add(gl); }
    orbs.push([spin, sp]);
  }
  ivyRound(g, 4.5, 4.26, -.45, -1.9, 3.3); ivyRound(g, 4.5, 4.4, .5, 1.1, 1.4, .7);
  for (const s of [-1, 1]) { parts.push([G.cyl(.09, .11, 2.4, 6), RAIL, [s * 2.05, 1.2, 6.4]], [G.box(.5, .08, .08), RAIL, [s * 1.85, 2.42, 6.4]]); lantern(g, s * 1.7, 2.05, 6.4, '#ffd27a', .9, .1); }      // 길가 등불
  g.add(baked(parts), lit(on));
  // 움직이는 점이 있는 그래프 조형물
  const fx = x => 2.4 + 1.3 * Math.sin(x * 1.3) + .25 * x, pts = [];
  for (let i = 0; i <= 24; i++) { const x = -3 + i * .25; pts.push(V(x, fx(x), 0)); }
  const tube = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .11, 6), '#d39a1a'); tube.position.set(8, 0, 2.5); g.add(tube);
  g.add(B(6.8, .1, .1, INK, 8, .9, 2.5), B(.1, 4.6, .1, INK, 4.9, .3, 2.5), Cyl(.08, .08, .9, INK, 5.6, 0, 2.5, 6), Cyl(.08, .08, .9, INK, 10.4, 0, 2.5, 6));
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.27, 12, 10), new THREE.MeshBasicMaterial({ color: '#e8593c' })); dot.add(glow('#ff8f6b', 1.7, .4)); g.add(dot);
  let t = 0;
  return {
    group: g, circle: 4.9, boxes: [[4.6, 2.2, 11.4, 2.8]], circles: [[tx, tz, 1.9], [-2.05, 6.4, .3], [2.05, 6.4, .3]], entry: [0, 7.2], labelY: 11.6,
    update(dt) { t += dt * .6; const x = 3 * Math.sin(t); dot.position.set(8 + x, fx(x), 2.5); for (const [m, v] of orbs) m.rotation.z = t * v; }
  };
}

/* 작업장: 삼각형으로 짠 탑, 연장을 걸어 둔 작업대, 탑에서 늘어뜨린 줄 전구 */
function workshop(p) {
  const g = new THREE.Group(), s = 1.6, L = 3, n = 4, col = p.color, corner = [[-s, -s], [s, -s], [s, s], [-s, s]], parts = [];
  g.add(B(4.8, .12, 4.8, '#b3ad9f', 0, 0, 0));
  for (let i = 0; i < 4; i++) {
    const [x, z] = corner[i], [x2, z2] = corner[(i + 1) % 4];
    g.add(beam(V(x, 0, z), V(x, n * L, z), .11, col));
    for (let k = 1; k <= n; k++) g.add(beam(V(x, k * L, z), V(x2, k * L, z2), .08, col));
    for (let k = 0; k < n; k++) g.add((k + i) % 2 ? beam(V(x, k * L, z), V(x2, (k + 1) * L, z2), .07, '#e8593c') : beam(V(x2, k * L, z2), V(x, (k + 1) * L, z), .07, '#e8593c'));
  }
  g.add(beam(V(0, n * L, 0), V(0, n * L - 4.5, 0), .04, INK)); g.add(B(1.1, 1.1, 1.1, '#d39a1a', 0, n * L - 5.6, 0));   // 매단 추
  for (const [x, z] of corner) {                                                // 기둥 밑동과 이음매의 녹
    for (let y = .12; y < 1.5; y += .3) if (wr() < .75 - y * .3) parts.push([G.box(.27, .24, .27), RUST[Math.floor(wr() * 3)], [x, y, z]]);
    for (let k = 1; k < n; k++) if (wr() < .6) parts.push([G.box(.3, .2, .3), RUST[k % 3], [x, k * L - .16, z]]);
  }
  parts.push([G.box(.08, 1.6, .08), INK, [s, n * L + .8, -s]], [G.box(1, .6, .05), col, [s + .55, n * L + 1.25, -s]]);          // 꼭대기 깃발과 경고등
  g.add(lit([[G.ball(.2, 8, 6), '#ff5a4a', [-s, n * L + .35, -s]]])); { const gl = glow('#ff5a4a', 2, .45); gl.position.set(-s, n * L + .35, -s); g.add(gl); }
  g.add(B(3, .15, 1.6, WOOD, -4.6, 1, 1.5));                                    // 작업대
  for (const [x, z] of [[-5.9, .9], [-3.3, .9], [-5.9, 2.1], [-3.3, 2.1]]) g.add(B(.15, 1, .15, WOOD, x, 0, z));
  g.add(mesh(new THREE.TetrahedronGeometry(.6), col, -5.2, 1.55, 1.5), mesh(new THREE.OctahedronGeometry(.5), '#e8593c', -4, 1.65, 1.5));
  parts.push([G.box(3.3, 1.7, .12), '#8a5a34', [-4.6, 2.05, .52]], [G.box(.14, 3, .14), WOOD, [-6.2, 1.5, .52]], [G.box(.14, 3, .14), WOOD, [-3, 1.5, .52]], [G.box(3.8, .1, .55), col, [-4.6, 3.05, .72], [.3, 0, 0]],      // 연장 걸이
    [G.box(.08, .62, .06), '#e0b07a', [-5.7, 1.95, .6]], [G.box(.32, .16, .1), '#5a5f66', [-5.7, 2.3, .6]],
    [G.box(.72, .22, .04), '#cfd6dc', [-4.75, 2.1, .6]], [G.box(.22, .3, .07), '#e8593c', [-4.3, 2.1, .6]],
    rod([-3.9, 1.7, .6], [-3.3, 1.7, .6], .04, '#f2c21a'), rod([-3.3, 1.7, .6], [-3.3, 2.5, .6], .04, '#f2c21a'), rod([-3.3, 2.5, .6], [-3.9, 1.7, .6], .04, '#f2c21a'));
  sign(g, -4.6, 3.95, .55, 'truss', { w: 1.5, bg: '#1c2b3a' });
  for (let i = 0; i < 4; i++) parts.push([G.box(.8, .13, 2.3), ['#e0b07a', '#c9995c', '#d3a468', '#bd8c52'][i], [-2.75 + (i % 2) * .08, .07 + i * .14, 1.5], [0, i % 2 ? .05 : -.03, 0]]);      // 쌓아 둔 널빤지
  lantern(g, -6.2, 2.6, 1, '#ffd27a', .9, .25);
  parts.push([G.box(.12, 2.7, .12), WOOD, [4.6, 1.35, 1.6]]);
  bulbs(g, [-s, 2 * L, s], [-6.2, 3.05, .52], 6, .5); bulbs(g, [s, 2 * L, s], [4.6, 2.7, 1.6], 6, .5);
  g.add(baked(parts));
  // 더 화려하게: 탑에서 맞물려 도는 톱니바퀴, 가로대마다 단 전구
  const gears = [];
  for (const sz of [-1, 1]) {
    const a = gear(1, '#f2c21a'), b = gear(.75, '#e8593c', 6); a.position.set(.55, 10.2, sz * (s + .16)); b.position.set(-1.25, 10.65, sz * (s + .16)); g.add(a, b);
    gears.push([a, .6 * sz], [b, -.8 * sz]);
  }
  { const on = [];
    for (let i = 0; i < 4; i++) {
      const [x, z] = corner[i], [x2, z2] = corner[(i + 1) % 4];
      for (let j = 1; j <= 3; j++) for (const lv of [1, 2, 3]) on.push([G.box(.18, .2, .18), ['#ffd27a', '#8fe0ff', '#ff8f6b', '#c8f54a'][(j + lv) % 4], [lerp(x, x2, j / 4), lv * L - .2, lerp(z, z2, j / 4)]]);
      const gl = glow('#ffd27a', 1.6, .3); gl.position.set((x + x2) / 2, L - .2, (z + z2) / 2); g.add(gl);
    }
    g.add(lit(on)); }
  let t = 0;
  return { group: g, circle: 2.6, boxes: [[-6.3, .3, -2.3, 2.4]], circles: [[4.6, 1.6, .3]], entry: [2.6, -4], labelY: 13.9, update(dt) { t += dt; for (const [m, v] of gears) m.rotation.z = t * v; } };
}

/* ───────── 도서관 ───────── */
function coverTex(b, s) {
  return canvasTex(256, 350, (g, w, h) => {
    g.fillStyle = s.color; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,0,0,.3)'); gr.addColorStop(.1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,240,200,.55)'; g.lineWidth = 3; g.strokeRect(14, 14, w - 28, h - 28);
    g.textBaseline = 'top';
    g.fillStyle = 'rgba(255,248,234,.85)'; g.font = `700 19px ${FONT}`; g.fillText(s.title, 30, 32);
    g.fillStyle = '#fff8ea'; g.font = `900 35px ${SERIF}`;
    wrap(g, b.title, 196).slice(0, 4).forEach((l, i) => g.fillText(l, 30, 72 + i * 45));
    g.fillStyle = 'rgba(255,248,234,.16)'; g.fillRect(24, h - 92, w - 48, 58);
    let fs = 22; const f = b.formula || '';
    do { g.font = `700 ${fs}px ${SERIF}`; fs--; } while (mathWidth(g, f) > w - 68 && fs > 11);
    g.fillStyle = '#fff8ea'; mathText(g, f, 34, h - 62);
  });
}
function library(p, c) {
  const g = new THREE.Group(), cut = new THREE.Group(), items = [], cutMats = [], lifts = [];
  g.add(cut);
  const cm = color => { const m = color && color.color ? Mat({ ...color, transparent: true }) : Mat({ color, transparent: true }); cutMats.push(m); return m; };
  const wall = '#f1e9d6', dark = '#5d3b26';

  const floor = B(30, .1, 18, Mat({ map: TEX.floor })), fuv = floor.geometry.attributes.uv;   // 마룻바닥
  for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * 4.5, fuv.getY(i) * 7.5);
  g.add(floor);
  g.add(B(11, .05, 5.5, '#a8402f', 0, .1, 2.2), B(9.8, .06, 4.3, '#c25a45', 0, .1, 2.2));   // 깔개
  g.add(B(30, 6.5, .6, wall, 0, 0, -8.7), B(.6, 6.5, 18, wall, -14.7, 0, 0), B(.6, 6.5, 18, wall, 14.7, 0, 0));
  g.add(B(9, .1, 3.8, '#e6dcc6', 0, 0, 10.7));                               // 현관 바닥
  g.add(B(12.1, .85, .72, '#b3a488', -9, 0, 8.7), B(12.1, .85, .72, '#b3a488', 9, 0, 8.7));      // 앞벽 밑동: 안에서 벽이 사라져 보여도 어디가 벽이고 문인지 알 수 있게
  g.add(B(5.2, .06, 1.5, '#7a4a35', 0, .1, 8.7), B(4.6, .07, 1, '#a8402f', 0, .1, 8.7));          // 문턱 깔개

  // 안에 들어가면 사라지는 부분: 앞벽·기둥·지붕
  const wm = cm(wall);
  cut.add(B(12, 6.5, .6, wm, -9, 0, 8.7), B(12, 6.5, .6, wm, 9, 0, 8.7), B(6, 2.6, .6, wm, 0, 3.9, 8.7));
  const colM = cm(PAPER);
  for (const x of [-11, -5, 5, 11]) cut.add(Cyl(.55, .62, 6.5, colM, x, 0, 10.9, 14));
  cut.add(B(26, .5, 3.6, cm('#e6dcc6'), 0, 6.5, 10.2));
  const rf = gable(33, 5, 23.4, tiles(p.color, cm)); rf.position.set(0, 7, 1); cut.add(rf);
  const ped = gable(27, 3.9, .3, cm(wall)); ped.position.set(0, 7.25, 12.75); cut.add(ped);
  { const rt = baked(roofParts(33, 5, 23.4, p.color, { t: .3 })); rt.position.set(0, 7, 1); cut.add(rt); }      // 지붕 테두리 (겨울에는 눈)
  sign(cut, 0, 8.8, 12.94, 'book', { w: 2.8, tilt: 0, bg: '#2c3e63' });
  for (const x of [-8, 0, 8]) lantern(cut, x, 3.9, 11.7, '#ffd27a', 1.1, 2.3);                                    // 현관에 늘어뜨린 등불
  { const cy = 11.4, cz = -2;                                                                                    // 지붕 위 등불탑
    cut.add(B(2.4, 1.7, 2.4, CREAM, 0, cy, cz));
    const cap = mesh(G.cone(2.15, 1.5, 4), p.color, 0, cy + 2.45, cz); cap.rotation.y = Math.PI / 4; cut.add(cap);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; litWin(face(cut, Math.sin(a) * 1.21, cz + Math.cos(a) * 1.21, a, cy), 0, .95, 1.2, .8, { glow: 2.2 }); }
    cut.add(lit([[G.ball(.2, 8, 6), '#ffe07a', [0, cy + 3.45, cz]]])); const gl = glow('#ffe07a', 2.2, .45); gl.position.set(0, cy + 3.45, cz); cut.add(gl); }
  g.add(B(9.6, .1, 1.3, '#d8cfbc', 0, 0, 13.25));                                                                // 계단과 돌등
  { const parts = [];
    for (const s of [-1, 1]) {
      const x = s * 5.6, z = 13.4;
      parts.push([G.box(.8, .5, .8), '#a39d90', [x, .25, z]], [G.box(.4, .9, .4), '#b3ad9f', [x, .95, z]], [G.box(.95, .14, .95), '#8f8a7e', [x, 1.47, z]], [G.box(1, .14, 1), '#8f8a7e', [x, 2.2, z]], [G.cone(.62, .45, 4), '#6e695f', [x, 2.5, z], [0, Math.PI / 4, 0]]);
      g.add(lit([[G.box(.56, .58, .56), '#ffd27a', [x, 1.84, z]]])); const gl = glow('#ffd27a', 3, .42); gl.position.set(x, 1.84, z); g.add(gl);
    }
    g.add(baked(parts)); }

  // 책장 세 개 — 표지가 보이게 세워 둔 개념서
  const shelves = W.library.shelves, sp = 1.35, gap = 1.2;
  const widths = shelves.map(s => s.books.length * sp + .9);
  let x0 = -(widths.reduce((a, b) => a + b, 0) + gap * (shelves.length - 1)) / 2;
  const bookTags = new THREE.Group(); g.add(bookTags);                      // 안에 들어왔을 때만 보이는 책 제목
  const spines = [], palette = ['#b8432f', '#2d5fa8', '#2b8a57', '#d39a1a', '#6d5dfc', '#7a5a3c', '#f1e9d6', '#34506b'];
  shelves.forEach((s, si) => {
    const wS = widths[si], cx = x0 + wS / 2; x0 += wS + gap;
    g.add(B(wS, 5.8, .7, WOOD, cx, 0, -8.1));
    g.add(B(wS, .14, .8, dark, cx, 1.0, -7.72));
    g.add(B(wS - .4, .5, .1, s.color, cx, 3.05, -7.72));
    const st = tag([s.title], s.color); st.position.set(cx, 6.2, -8); bookTags.add(st);
    for (const y of [3.95, 4.85]) {                                          // 위 칸의 꽂힌 책등
      g.add(B(wS - .2, .08, .55, dark, cx, y - .08, -7.95));
      let x = cx - wS / 2 + .3;
      while (x < cx + wS / 2 - .45) { const w = .12 + c.rnd() * .14, h = .5 + c.rnd() * .28; spines.push([x + w / 2, y, w, h, palette[Math.floor(c.rnd() * palette.length)]]); x += w + .02; }
    }
    s.books.forEach((b, j) => {
      const bx = cx + (j - (s.books.length - 1) / 2) * sp, side = M(shade(s.color, -.14)), page = M('#f5eedd');
      const bm = mesh(new THREE.BoxGeometry(.98, 1.34, .17), [page, side, page, page, Mat({ map: coverTex(b, s) }), side], bx, 1.84, -7.5);
      bm.rotation.x = -.15; g.add(bm);
      const bt = tag([b.title], s.color); bt.userData.cls = 'book'; bt.position.set(bx, 2.72, -7.45); bookTags.add(bt);
      const lift = { mesh: bm, on: false }; lifts.push(lift);
      items.push({
        x: bx, z: -6.2, r: 1.7, mesh: bm, auto: true, kicker: s.title + ' · 개념서', title: b.title, text: b.formula, color: s.color,
        visit: ['books', b.id], seenWord: '펼쳐 본 책',
        actions: [{ label: '책 펼치기', run: () => UI.openBook(b.id) }],
        focus(on) { lift.on = on; }
      });
    });
  });
  const sm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), Mat({ color: '#ffffff' }), spines.length);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  spines.forEach(([x, y, w, h, cl], i) => { m4.makeScale(w, h, .4); m4.setPosition(x, y + h / 2, -7.95); sm.setMatrixAt(i, m4); sm.setColorAt(i, col.set(cl)); });
  g.add(sm);

  // 독서대와 책상
  const desk = spot => W.library.desk.find(d => d.spot === spot);
  const deskItem = (d, x, z, r, m) => d && items.push({
    x, z, r, mesh: m, auto: true, kicker: d.kicker, title: d.title, text: d.summary, color: d.color,
    actions: [{ label: d.action || '펼치기', run: () => UI.openDesk(d.id) }]
  });
  const lec = new THREE.Group(); lec.position.set(0, 0, -1.6); g.add(lec);
  lec.add(B(1.3, 1.3, .9, WOOD), B(1.7, .1, 1.3, dark, 0, 0, 0));
  const open = new THREE.Group(); open.position.set(0, 1.62, .08); open.rotation.x = .5; lec.add(open);
  open.add(B(2.1, .07, 1.4, desk('lectern') ? desk('lectern').color : '#1c3d5a', 0, 0, 0));
  for (const sx of [-1, 1]) { const pg = B(.98, .1, 1.26, PAPER, sx * .5, .06, 0); pg.rotation.z = -sx * .09; open.add(pg); }
  deskItem(desk('lectern'), 0, .5, 2.4, lec);

  const tableL = new THREE.Group(); tableL.position.set(-9.5, 0, 3.2); g.add(tableL);
  const tableR = new THREE.Group(); tableR.position.set(9.5, 0, 3.2); g.add(tableR);
  for (const t of [tableL, tableR]) {
    t.add(B(4.4, .16, 2.3, WOOD, 0, 1, 0));
    for (const [x, z] of [[-2, -.95], [2, -.95], [-2, .95], [2, .95]]) t.add(B(.16, 1, .16, dark, x, 0, z));
  }
  const b1 = B(.95, .16, 1.3, '#c92a2a', -.8, 1.16, 0); b1.rotation.y = .25; const b2 = B(.95, .16, 1.3, '#26242e', .7, 1.16, .1); b2.rotation.y = -.2;
  tableL.add(b1, b2);
  ['#d39a1a', '#2b8a57', '#b8432f', '#2d5fa8', '#7a5a3c'].forEach((cl, i) => { const bk = B(.95, .17, 1.3, cl, 0, 1.16 + i * .18, 0); bk.rotation.y = (i % 2 ? -1 : 1) * .12 * i; tableR.add(bk); });
  deskItem(desk('left'), -9.5, 5.7, 2.6, tableL);
  deskItem(desk('right'), 9.5, 5.7, 2.6, tableR);

  const cutGlows = [];                                                      // 사라지는 부분에 새로 단 것들도 함께 흐려지게
  cut.traverse(o => {
    if (o.isSprite) { o.material = o.material.clone(); cutGlows.push([o.material, o.material.opacity]); return; }
    if (!o.isMesh) return;
    const fix = m => cutMats.includes(m) ? m : (m = m.clone(), m.transparent = true, cutMats.push(m), m);
    o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material);
  });
  for (const z of [17, 20.6]) for (const sx of [-1, 1]) banner(g, sx * 3.1, z, '#27406b', '#f2c868', { side: sx, h: 3.9, len: 2 });      // 길을 따라 선 깃발
  let cutT = 1;
  return {
    group: g, items, entry: [0, 14.5], labelY: 13, keep: 24,
    boxes: [[-15, -9.3, 15, -7.05], [-15.2, -9, -14.3, 9], [14.3, -9, 15.2, 9], [-15, 8.3, -3, 9.1], [3, 8.3, 15, 9.1], [-11.8, 2, -7.2, 4.4], [7.2, 2, 11.8, 4.4]],
    circles: [[0, -1.6, 1.05], [-11, 10.9, .7], [-5, 10.9, .7], [5, 10.9, .7], [11, 10.9, .7], [-5.6, 13.4, .6], [5.6, 13.4, .6], [-3.1, 17, .3], [3.1, 17, .3], [-3.1, 20.6, .3], [3.1, 20.6, .3]],
    update(dt, s) {
      const inside = Math.abs(s.px) < 15.5 && s.pz > -9.5 && s.pz < 13.2;
      cutT += ((inside ? 0 : 1) - cutT) * Math.min(1, dt * 7);
      cut.visible = cutT > .03; bookTags.visible = cutT < .4;
      for (const m of cutMats) { m.opacity = cutT; m.transparent = cutT < .98; }
      for (const q of cutGlows) { q[0].opacity = Math.min(1, q[1] * LIGHT.k) * cutT; q[0].visible = !LIGHT.lite; }
      for (const l of lifts) {
        const t = Math.min(1, dt * 10), m = l.mesh;
        m.position.y = lerp(m.position.y, l.on ? 2.12 : 1.84, t); m.position.z = lerp(m.position.z, l.on ? -7.1 : -7.5, t);
        m.rotation.x = lerp(m.rotation.x, l.on ? -.02 : -.15, t);
      }
    }
  };
}

/* ───────── 체험물: 갈톤 보드 ───────── */
function galton(p) {
  const g = new THREE.Group(), sp = .78, rows = 10, top = 8.4, rowH = .5, y0 = 1.25;
  g.add(B(9.8, 8.9, .3, INK, 0, .9, -.4));
  g.add(B(.3, 9.9, .7, WOOD, -5, 0, -.2), B(.3, 9.9, .7, WOOD, 5, 0, -.2), B(10.3, .3, .7, WOOD, 0, 9.8, -.2), B(10.3, .22, .9, WOOD, 0, 1.03, -.1));
  const pegGeo = new THREE.CylinderGeometry(.07, .07, .4, 8); pegGeo.rotateX(Math.PI / 2);
  const pegs = new THREE.InstancedMesh(pegGeo, M('#d39a1a'), 55), m4 = new THREE.Matrix4();
  let n = 0;
  for (let i = 0; i < rows; i++) for (let j = 0; j <= i; j++) { m4.makeTranslation((j - i / 2) * sp, top - i * rowH, -.05); pegs.setMatrixAt(n++, m4); }
  g.add(pegs);
  for (let k = 0; k <= 11; k++) g.add(B(.05, 2.45, .3, '#f1e9d6', (k - 5.5) * sp, y0, -.1));
  const barGeo = new THREE.BoxGeometry(.62, 1, .24); barGeo.translate(0, .5, 0);
  const bars = [], marks = [];
  for (let k = 0; k <= 10; k++) {
    const b = mesh(barGeo, '#e8593c', (k - 5) * sp, y0, -.1); b.scale.y = .001; bars.push(b); g.add(b);
    const mk = new THREE.Mesh(new THREE.BoxGeometry(.74, .07, .36), new THREE.MeshBasicMaterial({ color: LIME }));
    mk.position.set((k - 5) * sp, y0, -.1); mk.visible = false; marks.push(mk); g.add(mk);
  }
  g.add(Cyl(1.15, .22, .9, '#d39a1a', 0, 8.85, 0, 4));
  {                                                         // 놀이공원 간판처럼: 테두리 전구 · 꼭대기 별 · 기둥 등불
    const mq = [], mc = ['#ffd27a', '#ff8f6b', '#8fe0ff', '#c8f54a'];
    for (let k = 0; k <= 16; k++) {
      const x = -5 + k * .625; mq.push([G.box(.2, .2, .14), mc[k % 4], [x, 9.95, .2]]);
      if (k % 4 === 0) { const s = glow(mc[k % 4], 1.3, .34); s.position.set(x, 9.95, .3); g.add(s); }
    }
    for (let k = 1; k <= 12; k++) for (const sx of [-1, 1]) mq.push([G.box(.2, .2, .14), mc[(k + (sx > 0 ? 2 : 0)) % 4], [sx * 5, 9.95 - k * .7, .2]]);
    g.add(lit(mq), B(3.4, .5, .5, WOOD, 0, 10.1, -.2), B(2.2, .45, .5, WOOD, 0, 10.6, -.2));
    sign(g, 0, 11.72, -.1, 'star', { w: 1.3, tilt: 0 });
    lantern(g, -5, 10.45, -.2, '#ffd27a', 1.4); lantern(g, 5, 10.45, -.2, '#ffd27a', 1.4);
  }
  const MAX = 64, balls = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 10, 8), M('#fff3c4'), MAX);
  balls.frustumCulled = false; g.add(balls);
  const zero = new THREE.Matrix4().makeScale(0, 0, 0), BIN = [1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1];
  let counts = new Array(11).fill(0), total = 0, queue = 0, acc = 0, active = [], dirty = false, signT = 0, unit = .09;

  const drawSign = (q, w, h) => {
    q.fillStyle = INK; q.fillRect(0, 0, w, h); q.textBaseline = 'top';
    q.fillStyle = LIME; q.font = `700 24px ${FONT}`; q.fillText('갈톤 보드 · 못 10단', 28, 24);
    q.fillStyle = PAPER; q.font = `800 62px ${FONT}`; q.fillText('구슬 ' + total + '개', 28, 60);
    const mid = counts[4] + counts[5] + counts[6];
    q.font = `600 27px ${FONT}`; q.fillText('가운데 세 칸에 ' + (total ? (mid / total * 100).toFixed(1) : '–') + '%', 28, 152);
    q.fillStyle = LIME; q.fillText('계산한 예측은 65.6%', 28, 194);
    q.fillStyle = 'rgba(251,247,238,.62)'; q.font = `500 21px ${FONT}`; mathText(q, '연두색 선 = 이항분포 B(10, 1/2)', 28, 262);
  };
  const tex = canvasTex(512, 300, drawSign);
  g.add(signBoard(4.3, 2.52, tex, 8, 3.2, .8, -.3));

  function spawn() {
    if (active.length >= MAX) return false;
    let k = 0; const pts = [0, 9.2];
    for (let i = 0; i < rows; i++) { pts.push((k - i / 2) * sp, top - i * rowH + .2); if (Math.random() < .5) k++; }
    pts.push((k - 5) * sp, y0 + counts[k] * unit + .13);
    active.push({ t: 0, pts, k }); return true;
  }
  function layout() {
    unit = Math.min(.09, 2.3 / Math.max(1, ...counts));
    for (let k = 0; k <= 10; k++) {
      bars[k].scale.y = Math.max(.001, counts[k] * unit);
      marks[k].visible = total > 0; marks[k].position.y = y0 + Math.min(2.42, total * BIN[k] / 1024 * unit);
    }
  }
  return {
    group: g, screen: tex, boxes: [[-5.3, -.9, 5.3, .5]], circles: [[8, .8, 1.2]], entry: [0, 5.2], radius: 6.5, labelY: 13, keep: 12,
    actions: [
      { label: '구슬 200개 쏟기', run: () => { queue += 200; } },
      { label: '비우기', run: () => { counts = new Array(11).fill(0); total = 0; queue = 0; active = []; layout(); dirty = true; } }
    ],
    update(dt, s) {
      acc += dt;
      const rate = queue > 0 ? 30 : 2.2;
      while (acc > 1 / rate) { acc -= 1 / rate; if (queue > 0) { if (spawn()) queue--; } else if (s.dist < 60) spawn(); }
      const speed = queue > 0 || active.length > 20 ? 14 : 7;
      for (let i = active.length - 1; i >= 0; i--) {
        const b = active[i]; b.t += dt * speed;
        if (b.t >= rows + 1) { counts[b.k]++; total++; dirty = true; active.splice(i, 1); }
      }
      if (dirty) layout();
      for (let i = 0; i < MAX; i++) {
        const b = active[i];
        if (!b) { balls.setMatrixAt(i, zero); continue; }
        const seg = Math.floor(b.t), u = b.t - seg, q = b.pts;
        const x = lerp(q[seg * 2], q[seg * 2 + 2], u), y = lerp(q[seg * 2 + 1], q[seg * 2 + 3], u) + (seg < rows ? .2 * Math.sin(Math.PI * u) : 0);
        m4.makeTranslation(x, y, .12); balls.setMatrixAt(i, m4);
      }
      balls.instanceMatrix.needsUpdate = true;
      signT -= dt;
      if (dirty && signT <= 0) { redraw(tex, drawSign); dirty = false; signT = .3; }
    }
  };
}

/* ───────── 체험물: 주사위 ───────── */
function pipTex(v) {
  const P = { 1: [[.5, .5]], 2: [[.28, .28], [.72, .72]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]],
    5: [[.28, .28], [.72, .28], [.28, .72], [.72, .72], [.5, .5]], 6: [[.28, .24], [.72, .24], [.28, .5], [.72, .5], [.28, .76], [.72, .76]] };
  return canvasTex(128, 128, (g, w) => {
    g.fillStyle = PAPER; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(38,36,46,.22)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, w - 6);
    g.fillStyle = v === 6 ? '#b8432f' : INK;
    for (const [x, y] of P[v]) { g.beginPath(); g.arc(x * w, y * w, w * .09, 0, TAU); g.fill(); }
  });
}
function dice(p) {
  const g = new THREE.Group();
  g.add(Cyl(1.7, 2, .7, '#e6dcc6', 0, 0, 0, 16));
  const die = mesh(new RoundedBoxGeometry(1.5, 1.5, 1.5, 3, .2), [2, 5, 1, 6, 3, 4].map(v => Mat({ map: pipTex(v) })), 0, 1.45, 0);
  g.add(die);
  const X = V(1, 0, 0), Z = V(0, 0, 1), Q = (ax, a) => new THREE.Quaternion().setFromAxisAngle(ax, a);
  const UPQ = { 1: Q(X, 0), 6: Q(X, Math.PI), 2: Q(Z, Math.PI / 2), 5: Q(Z, -Math.PI / 2), 3: Q(X, -Math.PI / 2), 4: Q(X, Math.PI / 2) };
  let nRoll = 0, six = 0, hist = [], step = 1, rolling = false, rt = 0, wait = .4, face = 1;
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), spin = new THREE.Quaternion(), axis = V(1, 0, 0);

  const drawSign = (q, w, h) => {
    q.fillStyle = INK; q.fillRect(0, 0, w, h); q.textBaseline = 'top'; q.textAlign = 'left';
    q.fillStyle = LIME; q.font = `700 24px ${FONT}`; q.fillText('6의 눈이 나온 비율 (상대도수)', 28, 22);
    q.fillStyle = PAPER; q.font = `800 70px ${FONT}`; q.fillText(nRoll ? (six / nRoll).toFixed(3) : '–', 28, 54);
    q.font = `600 25px ${FONT}`; q.textAlign = 'right';
    q.fillText('던진 횟수 ' + nRoll + '번', w - 28, 66); q.fillText('6의 눈 ' + six + '번', w - 28, 102);
    const x0 = 28, x1 = w - 28, yb = h - 26, H = 170, Y = r => yb - Math.min(r, .5) / .5 * H;
    q.strokeStyle = 'rgba(251,247,238,.3)'; q.lineWidth = 2; q.beginPath(); q.moveTo(x0, yb); q.lineTo(x1, yb); q.moveTo(x0, yb); q.lineTo(x0, yb - H); q.stroke();
    q.setLineDash([9, 7]); q.strokeStyle = LIME; q.beginPath(); q.moveTo(x0, Y(1 / 6)); q.lineTo(x1, Y(1 / 6)); q.stroke(); q.setLineDash([]);
    q.fillStyle = LIME; q.font = `600 20px ${FONT}`; mathText(q, '1/6 ≈ 0.167', x1, Y(1 / 6) - 26, 'right');
    if (hist.length > 1) {
      q.strokeStyle = '#ff8a6b'; q.lineWidth = 3.5; q.lineJoin = 'round'; q.beginPath();
      hist.forEach((r, i) => { const x = x0 + (x1 - x0) * i / (hist.length - 1), y = Y(r); i ? q.lineTo(x, y) : q.moveTo(x, y); });
      q.stroke();
    }
  };
  const tex = canvasTex(640, 370, drawSign);
  g.add(signBoard(5.4, 3.12, tex, 0, 3.3, -3.4));
  for (const sx of [-1, 1]) {                               // 점수판 양옆의 장대와 줄 전구
    g.add(Cyl(.1, .14, 5.6, '#5e4230', sx * 3.9, 0, -3.45, 6), Cyl(.09, .12, 2.2, '#5e4230', sx * 4.9, 0, 3, 6));
    lantern(g, sx * 3.9, 5.95, -3.45, '#ffd27a', 1.25); lantern(g, sx * 4.9, 2.45, 3, '#ffd27a', 1.1);
    bulbs(g, [sx * 3.9, 5.5, -3.45], [sx * 4.9, 2.15, 3], 7, .7);
  }
  bulbs(g, [-3.9, 5.55, -3.45], [3.9, 5.55, -3.45], 9, .5);

  function record(v) {
    nRoll++; if (v === 6) six++;
    if (nRoll % step === 0) hist.push(six / nRoll);
    if (hist.length > 800) { hist = hist.filter((_, i) => i % 2 === 1); step *= 2; }
  }
  return {
    group: g, screen: tex, circles: [[0, 0, 2.1], [-3.9, -3.45, .3], [3.9, -3.45, .3], [-4.9, 3, .3], [4.9, 3, .3]], boxes: [[-3, -3.75, 3, -3.15]], entry: [0, 4.4], radius: 5.5, labelAt: [0, 6.4, -3.4], keep: 9,
    actions: [{ label: '100번 한꺼번에 던지기', run: () => { for (let i = 0; i < 100; i++) record(1 + Math.floor(Math.random() * 6)); redraw(tex, drawSign); } }],
    update(dt, s) {
      if (!rolling) {
        if (!s.focused) return;
        wait -= dt;
        if (wait <= 0) { rolling = true; rt = 0; face = 1 + Math.floor(Math.random() * 6); q0.copy(die.quaternion); q1.copy(UPQ[face]); axis.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(); }
        return;
      }
      rt += dt / .5;
      const e = rt >= 1 ? 1 : 1 - Math.pow(1 - rt, 3);
      die.quaternion.copy(q0).slerp(q1, e).multiply(spin.setFromAxisAngle(axis, (1 - e) * TAU * 1.5));
      die.position.y = 1.45 + Math.sin(Math.PI * Math.min(1, rt)) * 1.5;
      if (rt >= 1) { rolling = false; wait = .28; die.position.y = 1.45; record(face); redraw(tex, drawSign); }
    }
  };
}

/* ───────── 체험물: 복리 기둥 길 ───────── */
function interest(p) {
  const g = new THREE.Group(), N = 16, unit = 1.2, rates = [.05, .1, .2];
  let ri = 1;
  const geo = new RoundedBoxGeometry(1.3, 1, 1.3, 2, .12); geo.translate(0, .5, 0);
  const comp = [], simp = [], boxes = [];
  for (let n = 0; n < N; n++) {
    const x = 15 - 2 * n, a = mesh(geo, '#f2b632', x, 0, -3.7), b = mesh(geo, '#3f7fe0', x, 0, 3.7);
    comp.push(a); simp.push(b); g.add(a, b);
    boxes.push([x - .65, -4.35, x + .65, -3.05], [x - .65, 3.05, x + .65, 4.35]);
    if (n % 5 === 0) { const yr = tag([n + '년'], INK, .62); yr.position.set(x, .15, 5.5); g.add(yr); }   // 남쪽 줄 바깥의 햇수
  }
  const line = new THREE.Mesh(new THREE.BoxGeometry(32.6, .07, 1.9), new THREE.MeshBasicMaterial({ color: '#b8432f', transparent: true, opacity: .42, depthWrite: false }));
  line.position.set(0, 2 * unit, -3.7); g.add(line);
  const two = tag(['여기서 2배!'], '#b8432f', .85); g.add(two);
  const la = label('복리', '해마다 같은 비율로', '#b07d0c', .95); la.position.set(17.4, .3, -3.9); g.add(la);
  const lb = label('단리', '해마다 같은 만큼', '#2d5fa8', .95); lb.position.set(17.4, .3, 3.9); g.add(lb);

  const drawSign = (q, w, h) => {
    const r = rates[ri], pc = Math.round(r * 100), nd = Math.ceil(Math.log(2) / Math.log(1 + r) - 1e-9);
    q.fillStyle = INK; q.fillRect(0, 0, w, h); q.textBaseline = 'top'; q.textAlign = 'left';
    q.fillStyle = '#f0c040'; q.font = `700 24px ${FONT}`; q.fillText('원금 100 · 단리와 복리', 28, 22);
    q.fillStyle = PAPER; q.font = `800 62px ${FONT}`; q.fillText('이자율 ' + pc + '%', 28, 54);
    q.font = `600 25px ${FONT}`;
    q.fillStyle = 'rgba(251,247,238,.62)'; q.fillText('단리', 250, 142); q.fillText('복리', 410, 142);
    [5, 10, 15].forEach((n, i) => {
      const y = 180 + i * 40;
      q.fillStyle = 'rgba(251,247,238,.62)'; q.fillText(n + '년 뒤', 28, y);
      q.fillStyle = '#8fb6ee'; q.fillText(String(Math.round(100 * (1 + r * n))), 250, y);
      q.fillStyle = '#f0c040'; q.fillText(String(Math.round(100 * Math.pow(1 + r, n))), 410, y);
    });
    q.fillStyle = LIME; q.font = `600 24px ${FONT}`;
    q.fillText('72 ÷ ' + pc + ' = ' + (72 / pc).toFixed(1) + ' → 복리는 ' + nd + '년째에 2배', 28, h - 58);
  };
  const tex = canvasTex(640, 372, drawSign);
  g.add(signBoard(5.2, 3.02, tex, 19.5, 3.1, -7.6, .22));
  for (const x of [12, 4, -4, -12]) for (const z of [-2.5, 2.5]) {      // 기둥 길을 따라 놓은 돌등
    g.add(B(.5, .34, .5, '#8f8a7e', x, 0, z), B(.34, .3, .34, '#a9a498', x, .34, z));
    lantern(g, x, .88, z, z < 0 ? '#ffd27a' : '#9fd0ff', 1.1);
    boxes.push([x - .3, z - .3, x + .3, z + .3]);
  }

  function apply() {
    const r = rates[ri], nd = Math.min(N - 1, Math.ceil(Math.log(2) / Math.log(1 + r) - 1e-9));
    for (let n = 0; n < N; n++) { comp[n].userData.h = unit * Math.pow(1 + r, n); simp[n].userData.h = unit * (1 + r * n); }
    two.userData.to = [15 - 2 * nd, comp[nd].userData.h + .35];
    redraw(tex, drawSign);
  }
  apply();
  for (const m of [...comp, ...simp]) m.scale.y = m.userData.h;
  two.position.set(two.userData.to[0], two.userData.to[1], -3.7);
  return {
    group: g, screen: tex, boxes, circles: [[19.5, -7.7, 1.2]], entry: [19, 0], spots: [[18.5, 0, 5], [4, 0, 6.5], [-11, 0, 6.5]], labelAt: [19.5, 5, -7.6], keep: 0, pick: false,
    actions: [{ label: () => '이자율 바꾸기 (지금 ' + Math.round(rates[ri] * 100) + '%)', run: () => { ri = (ri + 1) % rates.length; apply(); } }],
    update(dt) {
      const t = Math.min(1, dt * 5);
      for (const m of comp) m.scale.y = lerp(m.scale.y, m.userData.h, t);
      for (const m of simp) m.scale.y = lerp(m.scale.y, m.userData.h, t);
      two.position.x = lerp(two.position.x, two.userData.to[0], t); two.position.y = lerp(two.position.y, two.userData.to[1], t);
    }
  };
}

/* ───────── 체험물: 사이클로이드 미끄럼틀 (가장 빨리 내려오는 길) ─────────
   굴러가는 바퀴의 한 점이 그리는 곡선을 뒤집어 놓은 미끄럼틀과, 같은 두 점을 잇는 곧은 미끄럼틀.
   마찰이 없다고 보고 실제 중력(9.8)으로 셈합니다. 1칸 = 1m, 높이 6m.
   돌려주는 값의 view 가 있는 동안 world.js 는 대화창을 접고 그 자리를 비춥니다.
   캐릭터를 태울 때는 c.ride({ dur, at(t) → [x, y, z, 보는 방향, 기울기, 앉은 정도], end(끊김) }) 을 부릅니다.
   옆에 선 주민(p.rival)이 다른 길로 함께 출발해서, 두 길을 동시에 견줘 볼 수 있습니다. */
function cycloid(p, c) {
  const g = new THREE.Group();
  const R = 3, GR = 9.8, H0 = .35, TOP = H0 + 2 * R, X0 = -4.7, LX = Math.PI * R, X1 = X0 + LX, ZC = 1.15, ZS = -1.15, WD = 1.3;
  const OM = Math.sqrt(GR / R), TC = Math.PI / OM, LEN = Math.hypot(LX, 2 * R), SIN = 2 * R / LEN, TS = LEN / Math.sqrt(GR * R), AL = Math.asin(SIN);
  const YEL = '#f2b632', BLU = '#3f7fe0', steel = p.color || '#1971c2', hot = '#e8593c';
  const cyc = th => [X0 + R * (th - Math.sin(th)), TOP - R * (1 - Math.cos(th))];
  /* t초 뒤의 자리 [x, y, 내리막 각]. 사이클로이드 위에서는 각 θ 가 시간에 비례해서 늘어남(꼭대기 출발). 중간(θ₀)에서 놓아도 도착 시간은 같음 */
  const onCyc = (t, th0 = 0) => { const th = 2 * Math.acos(Math.cos(th0 / 2) * Math.cos(OM * Math.min(Math.max(t, 0), TC) / 2)), q = cyc(th); return [q[0], q[1], (Math.PI - th) / 2]; };
  const onLine = t => { const s = Math.min(1, .5 * GR * SIN * t * t / LEN); return [X0 + LX * s, TOP - 2 * R * s, AL]; };

  /* 미끄럼틀 두 줄 (바닥 + 양옆 턱) */
  const parts = [];
  const chute = (pts, z, col, rail) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], len = Math.hypot(bx - ax, by - ay), a = Math.atan2(by - ay, bx - ax), nx = -Math.sin(a), ny = Math.cos(a), mx = (ax + bx) / 2, my = (ay + by) / 2;
      parts.push([G.box(len + .06, .14, WD), col, [mx - nx * .07, my - ny * .07, z], [0, 0, a]]);
      for (const s of [-1, 1]) parts.push([G.box(len + .06, .42, .1), rail, [mx + nx * .12, my + ny * .12, z + s * WD / 2], [0, 0, a]]);
    }
  };
  const cp = []; for (let i = 0; i <= 26; i++) cp.push(cyc(Math.PI * i / 26));
  chute([...cp, [X1 + 1.3, H0]], ZC, YEL, '#d9861a');
  chute([[X0, TOP], [X1, H0], [X1 + 1.3, H0]], ZS, BLU, '#2d5fa8');
  g.add(baked(parts));
  for (const s of [.32, .62]) g.add(Cyl(.08, .08, TOP - 2 * R * s - .12, steel, X0 + LX * s, 0, ZS, 6));
  for (const th of [1.25, 1.95]) { const q = cyc(th); g.add(Cyl(.08, .08, q[1] - .2, steel, q[0] - .2, 0, ZC, 6)); }
  g.add(B(1.3, H0 - .14, .2, steel, X1 + .65, 0, ZC), B(1.3, H0 - .14, .2, steel, X1 + .65, 0, ZS));
  g.add(B(2.8, .1, 4.2, '#ecdcae', X1 + 2.5, 0, 0));                                    // 내려서는 모래 자리

  /* 출발 탑: 트러스로 짠 뼈대, 발판, 사다리, 깃발 */
  const TX = X0 - 2.1;
  g.add(B(2.1, .2, 4, WOOD, X0 - 1.05, TOP - .2, 0));
  for (const [x, z] of [[TX, -2], [TX, 2], [X0, -2], [X0, 2]]) g.add(beam(V(x, 0, z), V(x, TOP + 1.15, z), .1, steel));
  g.add(beam(V(X0, 0, 0), V(X0, TOP + 1.15, 0), .08, steel));
  for (const z of [-2, 2]) {
    g.add(beam(V(TX, TOP + 1.1, z), V(X0, TOP + 1.1, z), .06, steel));
    for (let k = 0; k < 2; k++) {
      const y0 = k * (TOP - .2) / 2, y1 = (k + 1) * (TOP - .2) / 2;
      g.add(k ? beam(V(TX, y0, z), V(X0, y1, z), .06, hot) : beam(V(X0, y0, z), V(TX, y1, z), .06, hot), beam(V(TX, y1, z), V(X0, y1, z), .06, steel));
    }
  }
  g.add(beam(V(TX, TOP + 1.1, -2), V(TX, TOP + 1.1, -.6), .06, steel), beam(V(TX, TOP + 1.1, .6), V(TX, TOP + 1.1, 2), .06, steel));
  for (const z of [-.45, .45]) g.add(beam(V(TX - 1.3, 0, z), V(TX, TOP + .9, z), .06, WOOD));
  for (let k = 1; k <= 9; k++) { const u = k / 10.4; g.add(B(.08, .08, .9, WOOD, TX - 1.3 * (1 - u), (TOP + .9) * u, 0)); }
  g.add(beam(V(TX, TOP + 1.15, -2), V(TX, TOP + 2.7, -2), .05, INK));
  const flag = B(1, .55, .06, hot, TX + .55, TOP + 2.05, -2); g.add(flag);
  for (const [x, z] of [[TX, 2], [X0, 2], [X0, -2]]) lantern(g, x, TOP + 1.42, z, '#ffd27a', 1.15);
  g.add(Cyl(.09, .12, 2.7, steel, X1 + 1.9, 0, 2.9, 6)); lantern(g, X1 + 1.9, 2.95, 2.9, '#ffd27a', 1.15);
  bulbs(g, [X0, TOP + 1.15, 2], [X1 + 1.9, 2.65, 2.9], 12, 1.1);

  /* 굴리는 공 */
  const BR = .34, ballG = new THREE.SphereGeometry(BR, 12, 9);
  const balls = ['#d1493f', '#fffaf0', '#7bd389', '#9b6bd6'].map(col => { const m = mesh(ballG, col, 0, 0, 0); g.add(m); return m; });
  const put = (m, q, z) => { m.visible = true; m.position.set(q[0] + Math.sin(q[2]) * BR, q[1] + Math.cos(q[2]) * BR, z); };
  const roll = (m, x, z) => { m.visible = true; m.position.set(x, H0 + BR, z); };
  const rest = () => { put(balls[0], onCyc(0), ZC); put(balls[1], onLine(0), ZS); balls[2].visible = balls[3].visible = false; };
  rest();
  const out = (t, T, far) => { const u = Math.min(1, Math.max(0, (t - T) / .45)); return X1 + far * (1 - (1 - u) * (1 - u)); };   // 바닥에 닿은 뒤 평평한 곳에서 멈춤

  const la = tag(['사이클로이드'], '#b07d0c', .7); la.position.set(X0 + 4.3, .2, ZC + 1.7); g.add(la);
  const lb = tag(['곧은 길'], '#2d5fa8', .7); lb.position.set(X0 + 6.2, 4, ZS - .3); g.add(lb);

  /* 같이 타는 주민: 평소엔 모래 자리 옆에 서 있다가, 내가 타면 다른 길로 함께 출발 */
  const RV = Object.assign({ name: '미끄럼 펭귄', kind: 'sledder' }, p.rival), RX = X1 + 4.5, RZ = 0, RH = Math.atan2(-RX, 4.6 - RZ);
  const jo = (n, x, y) => n + ((n.charCodeAt(n.length - 1) - 0xAC00) % 28 ? x : y), ga = n => jo(n, '이', '가');      // 받침에 따라 '이/가', '은/는'
  const rc = makeCritter(RV.kind), rg = new THREE.Group(); rc.kid.rotation.y = RH; rg.position.set(RX, 0, RZ); rg.add(rc.kid); g.add(rg);
  const rName = tag([RV.name], '#3a2a22'); rName.position.y = 3.9; rg.add(rName);
  const said = [tag(['내가 먼저 도착!'], '#e8593c'), tag(['곡선이 더 빠르구나!'], '#2d5fa8')];
  said.forEach(t => { t.position.y = 4.8; t.visible = false; rg.add(t); });
  const poseRival = (x, y, z, h, lean, legs, arms) => {
    rg.position.set(x, y, z); rc.kid.rotation.y = h; rc.kid.rotation.x = lean;
    rc.legs.forEach((l, k) => { l.rotation.x = typeof legs === 'number' ? legs : legs[k]; }); rc.arms.forEach(a => { a.rotation.x = arms; });
  };

  /* 안내판: 두 길의 기록 */
  let mode = null, bt = 0, wait = 0, lt = 0, shown = 0, exp = 0, note = '', duel = null, rv = null, pair = null, sayT = 0, time = 0;
  const rec = [null, null], HINT = '직접 타면 ' + RV.name + '도 다른 길로 같이 내려와요';
  const drawSign = (q, w, h) => {
    q.fillStyle = INK; q.fillRect(0, 0, w, h); q.textBaseline = 'top'; q.textAlign = 'left';
    q.fillStyle = LIME; q.font = `700 24px ${FONT}`; q.fillText('가장 빨리 내려오는 길은?', 28, 22);
    const gx = 404, gy = 70, gw = 204, gh = gw * 2 / Math.PI;                         // 두 길의 옆모습 (가로 πr : 세로 2r)
    q.strokeStyle = 'rgba(251,247,238,.3)'; q.lineWidth = 2; q.beginPath(); q.moveTo(gx, gy); q.lineTo(gx, gy + gh); q.lineTo(gx + gw, gy + gh); q.stroke();
    q.lineWidth = 4; q.lineCap = q.lineJoin = 'round';
    q.strokeStyle = '#8fb6ee'; q.beginPath(); q.moveTo(gx, gy); q.lineTo(gx + gw, gy + gh); q.stroke();
    q.strokeStyle = '#f0c040'; q.beginPath();
    for (let i = 0; i <= 40; i++) { const th = Math.PI * i / 40, x = gx + gw * (th - Math.sin(th)) / Math.PI, y = gy + gh * (1 - Math.cos(th)) / 2; i ? q.lineTo(x, y) : q.moveTo(x, y); }
    q.stroke();
    q.fillStyle = 'rgba(251,247,238,.62)'; q.font = `600 18px ${FONT}`; q.textAlign = 'center'; q.fillText('높이 6m · 마찰 없음', gx + gw / 2, gy + gh + 12); q.textAlign = 'left';
    [['사이클로이드', '#f0c040', TC], ['곧은 길', '#8fb6ee', TS]].forEach(([name, col, T], i) => {
      const y = 62 + i * 88, live = mode === 'race' || mode === 'duel', v = live ? Math.min(lt, T) : rec[i];
      q.fillStyle = col; q.font = `600 22px ${FONT}`; q.fillText(name + (pair ? ' · ' + pair[i] : ''), 28, y);
      q.fillStyle = PAPER; q.font = `800 44px ${FONT}`; q.fillText(v == null ? '–' : v.toFixed(2) + '초', 28, y + 24);
      q.fillStyle = 'rgba(251,247,238,.16)'; q.fillRect(200, y + 44, 170, 12);
      if (v != null) { q.fillStyle = col; q.fillRect(200, y + 44, 170 * Math.min(1, v / 2.2), 12); }
    });
    q.fillStyle = LIME; q.font = `600 22px ${FONT}`; q.fillText(note || HINT, 28, 250);
    q.fillStyle = PAPER; q.font = `600 22px ${FONT}`; q.fillText('x = r(θ − sin θ),  y = r(1 − cos θ)', 28, 292);
    q.fillStyle = 'rgba(251,247,238,.62)'; q.font = `600 18px ${FONT}`; q.fillText('굴러가는 바퀴 위의 한 점이 그리는 곡선', 28, 326);
  };
  const tex = canvasTex(640, 370, drawSign);
  g.add(signBoard(5.4, 3.12, tex, 2.4, 4.1, -4.2));
  const gap = () => (rec[0] != null && rec[1] != null ? '곡선이 ' + (TS - TC).toFixed(2) + '초(' + Math.round((1 - TC / TS) * 100) + '%) 더 빨라요' : '');
  const finish = (i, who) => {
    rec[i] = i ? TS : TC;
    note = gap() || (i ? '이번엔 사이클로이드로 내려와 보세요' : '이번엔 곧은 길로 내려와 보세요');
    if (who) UI.toast((i ? '곧은 길 ' : '사이클로이드 ') + rec[i].toFixed(2) + '초!' + (gap() ? ' ' + gap() : ''));
  };

  /* 타기: 훌쩍 뛰어올라 → 앉아서 → 미끄러져 내려와 → 모래 자리에서 멈춤.
     (sx, sz) 에서 뛰어올라 i 번 길(0 사이클로이드, 1 곧은 길)을 타는 길잡이. 나와 주민이 함께 씀 */
  let px = 0, pz = 5;
  const TA = .75, TB = .5, TD = .7, FAR = 2.75, WB = 1.1, LANE = ['사이클로이드', '곧은 길'];
  function track(i, sx, sz) {
    const z = i ? ZS : ZC, T = i ? TS : TC, tx = X0 - .7, h0 = Math.atan2(tx - sx, z - sz), path = i ? onLine : t => onCyc(t), sE = Math.sin(path(T)[2]);
    const dh = Math.atan2(Math.sin(Math.PI / 2 - h0), Math.cos(Math.PI / 2 - h0));
    return {
      T, z, dur: TA + TB + T + TD,
      at(t) {
        if (t < TA) { const u = t / TA, e = u * u * (3 - 2 * u); return [lerp(sx, tx, e), TOP * e + 2.4 * Math.sin(Math.PI * u), lerp(sz, z, e), h0, 0, 0]; }
        t -= TA;
        if (t < TB) { const u = t / TB, e = u * u * (3 - 2 * u); return [lerp(tx, X0 + .5, e), TOP, z, h0 + dh * Math.min(1, u * 2.5), .2 * e, e]; }
        t -= TB;
        if (t < T) { const q = path(t), s = Math.sin(q[2]); return [q[0] + s * .5, q[1], z, Math.PI / 2, -.35 + .55 * s, 1]; }
        const u = Math.min(1, (t - T) / TD), e = 1 - (1 - u) * (1 - u);
        return [X1 + sE * .5 * (1 - e) + FAR * e, H0 * (1 - Math.min(1, Math.max(0, (u - .45) / .3))), z, Math.PI / 2, (-.35 + .55 * sE) * (1 - u), 1 - u];
      }
    };
  }
  /* 내가 i 번 길을 타면 주민은 다른 길로 같은 순간에 출발. 시계는 둘이 함께 씀 */
  function ride(i) {
    if (mode || rv) return;
    const me = track(i, px, pz);
    const ok = c.ride && c.ride({
      dur: me.dur, at: me.at,
      end(cut) {
        if (!duel) return;
        duel.on = false;
        if (cut) { duel = null; rv = null; mode = null; lt = 0; note = ''; pair = null; said.forEach(t => { t.visible = false; }); poseRival(RX, 0, RZ, RH, 0, 0, -.4); redraw(tex, drawSign); }
      }
    });
    if (!ok) return;
    duel = { me: i, ct: 0, on: true, got: [0, 0], slid: 0 };
    rv = { tr: track(1 - i, RX, RZ), t: 0 };
    pair = i ? [RV.name, '나'] : ['나', RV.name];
    mode = 'duel'; lt = 0; shown = 0; sayT = 0; said.forEach(t => { t.visible = false; });
    note = '나는 ' + LANE[i] + ', ' + jo(RV.name, '은', '는') + ' ' + LANE[1 - i] + '!';
    redraw(tex, drawSign);
  }
  /* k 번 길에 누가 닿았을 때 */
  function arrive(k) {
    rec[k] = k ? TS : TC;
    const d = (TS - TC).toFixed(2), mine = k === duel.me, first = !duel.got[1 - k];
    if (mine) UI.toast(LANE[k] + ' ' + rec[k].toFixed(2) + '초! ' + (first ? RV.name + '보다 ' + d + '초 먼저 도착했어요' : ga(RV.name) + ' ' + d + '초 먼저 도착했어요'));
    else { said.forEach(t => { t.visible = false; }); said[first ? 0 : 1].visible = true; sayT = 2.8; }
    note = first ? (mine ? '내가 먼저 도착!' : ga(RV.name) + ' 먼저 도착!') + ' 다른 길은 아직…' : gap();
  }
  function rollBalls() {
    if (mode || rv) return;
    bt = 0; lt = 0; shown = 0; wait = 0; pair = null;
    if (exp === 0) { mode = 'race'; note = '공 경주! 곡선 대 직선'; rest(); }
    else { mode = 'same'; note = '출발 높이가 서로 다른 공 세 개'; }
    redraw(tex, drawSign);
  }
  const VIEW = [.3, 2.7, 0, 17.5], TH = [0, 1.15, 2.05];                                                          // 등시성 실험: 공 세 개의 출발 각
  return {
    get view() { return mode ? VIEW : null; },                                        // 타거나 공을 굴리는 동안에는 미끄럼틀 전체를 비춤: [x, y, z, 보여 줄 너비]
    group: g, screen: tex, boxes: [[TX - .3, -2.1, X1 + 1.2, 2.1], [TX - 1.5, -.6, TX, .6], [-.5, -4.6, 5.3, -4]], circles: [[RX, RZ, .7], [X1 + 1.9, 2.9, .3]], entry: [0, 4.6], spots: [[0, 4.2, 6.4], [7.7, 1.4, 5.5], [-6.2, 3.3, 5.8]], labelAt: [X0 - 1, TOP + 3.6, 0], keep: 11,
    actions: [
      { label: '사이클로이드 타기', run: () => ride(0) },
      { label: '곧은 길 타기', run: () => ride(1) },
      { label: () => (exp ? '공 실험: 높이가 달라도?' : '공 경주: 곡선 대 직선'), run: rollBalls }
    ],
    update(dt, s) {
      px = s.px; pz = s.pz; time += dt;
      flag.rotation.y = Math.sin(performance.now() / 260) * .22;

      /* 같이 타는 주민: 타는 중 → 제자리로 걸어 돌아옴 → 서서 나를 바라봄 */
      if (rv) {
        rv.t += dt;
        if (rv.t < rv.tr.dur) { const q = rv.tr.at(rv.t), up = q[1] > .001; poseRival(q[0], q[1], q[2], q[3], q[4], up ? lerp(-.7, -1.45, q[5]) : 0, up ? -2.4 : -.4); }
        else {
          const u = Math.min(1, (rv.t - rv.tr.dur) / WB), x0 = X1 + FAR, z0 = rv.tr.z, sw = Math.sin(u * Math.PI * 6) * .65 * (1 - u);
          poseRival(lerp(x0, RX, u), Math.abs(Math.sin(u * Math.PI * 3)) * .3 * (1 - u), lerp(z0, RZ, u), Math.atan2(RX - x0, RZ - z0), .15 * (1 - u), [sw, -sw], -.4);
          if (u >= 1) rv = null;
        }
      } else {
        const near = Math.hypot(px - RX, pz - RZ) < 10;
        let dh = (near ? Math.atan2(px - RX, pz - RZ) : RH) - rc.kid.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
        rc.kid.rotation.y += dh * Math.min(1, dt * 5); rg.position.y = Math.abs(Math.sin(time * 1.6)) * .07;
      }
      rc.tail.rotation.z = Math.sin(time * 2) * .06; rc.head.rotation.z = Math.sin(time * .8) * .05;
      for (const eye of rc.eyes) eye.scale.y = (time + 40) % 4.3 > 4.15 ? .12 : 1.12;
      if (sayT > 0 && (sayT -= dt) <= 0) said.forEach(t => { t.visible = false; });

      if (duel) {                                                                      // 함께 타는 시계: 둘 다 같은 순간에 미끄러지기 시작
        duel.ct += dt; const t = duel.ct - TA - TB;
        if (t >= 0 && !duel.slid) { duel.slid = 1; if (window.SFX) window.SFX.play('slide'); }
        lt = Math.max(0, t);
        [TC, TS].forEach((T, k) => { if (t >= T && !duel.got[k]) { arrive(k); duel.got[k] = 1; redraw(tex, drawSign); } });
        if (!duel.on && t >= TS + TD) { duel = null; mode = null; note = gap(); redraw(tex, drawSign); }
        else if (duel.ct - shown > .05) { shown = duel.ct; redraw(tex, drawSign); }
        return;
      }
      if (wait > 0 && !mode) { wait -= dt; if (wait <= 0) rest(); }
      if (mode !== 'race' && mode !== 'same') return;
      bt += dt;
      if (mode === 'race') {
        lt = bt;
        bt < TC ? put(balls[0], onCyc(bt), ZC) : roll(balls[0], out(bt, TC, 1.05), ZC);
        bt < TS ? put(balls[1], onLine(bt), ZS) : roll(balls[1], out(bt, TS, 1.05), ZS);
        if (bt >= TC && rec[0] == null) rec[0] = TC;
        if (bt >= TS + .5) { mode = null; exp = 1; wait = 1.6; finish(0); finish(1); note = gap(); redraw(tex, drawSign); return; }
        if (bt - shown > .05) { shown = bt; redraw(tex, drawSign); }
      } else {
        const t = bt - .8;                                                            // 잠깐 세워 두었다가 한꺼번에 놓음
        balls[1].visible = false;
        TH.forEach((th, k) => { const m = balls[k ? k + 1 : 0]; t < TC ? put(m, onCyc(t, th), ZC) : roll(m, out(t, TC, 1.1 - k * .5), ZC); });
        if (t >= TC && shown < 1) { shown = 1; note = '출발 높이가 달라도 ' + TC.toFixed(2) + '초에 함께 도착!'; redraw(tex, drawSign); }
        if (t >= TC + 1.2) { mode = null; exp = 0; wait = 1.6; redraw(tex, drawSign); }
      }
    }
  };
}

/* ───────── 바다 구역: 부두 끝 계단으로 내려가는 바닷속 수족관 ─────────
   부두(섬 쪽이 +z)와, 멀리 떨어진 곳에 따로 지어 둔 바닷속 공간(유리 기둥 속 나선 계단 → 유리 터널 → 큰 홀)으로 이루어집니다.
   오르내릴 때는 돌 우물 속 계단을 걸어 내려가다 화면이 닫히고, 바닷속 유리 기둥의 나선 계단을 두 바퀴 돌아 내려옵니다 (c.ride 의 walk).
   체험 1 「수심과 빛」: 터널을 걸어 내려가면 10m 마다 빛이 절반 (지수함수) — mood.light 로 world.js 가 실제로 어둡게 함
   체험 2 「물고기는 몇 마리?」: 표시해서 풀어 주고 다시 건져, 표시된 비율로 전체 수를 어림 (표본과 추정) */
function aquarium(p, c) {
  const g = new THREE.Group(), OZ = -260, TZ0 = OZ + 34, TZ1 = OZ + 10, HW = 15, HD = 10;
  const DECK = '#b58449', DARK = '#6b4a2f', FRAME = '#3f7f99', GLASS = '#9fdcff';
  const glass = o => new THREE.MeshBasicMaterial({ color: GLASS, transparent: true, opacity: .2, depthWrite: false, ...o });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const rnd = (() => { let s = 20261204; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const WZ = -3.2, WR = 1, WSTEP = .24, WA = .7;                                           // 부두의 돌 우물: 가운데 z · 걷는 반지름 · 한 단 높이 · 한 단 각도
  const SX = -5.4, CZ = TZ0 + .75, SR = 1.25, RISE = .3, NST = 16, NTOP = NST * 2, SH = RISE * NTOP, STOP = SH + 2.7;   // 바닷속 유리 기둥(터널 왼쪽 옆): 한 바퀴 16단씩 두 바퀴, 맨 위는 부두 우물로 이어지는 뚜껑

  /* ── 부두 ── */
  const pier = [[G.box(2.9, .3, 19), DECK, [0, -.11, 11]], [G.box(2.85, .3, 8.7), DECK, [-3.175, -.11, -1.75]], [G.box(2.85, .3, 8.7), DECK, [3.175, -.11, -1.75]], [G.box(3.5, .3, 1.15), DECK, [0, -.11, -5.525]], [G.box(3.5, .3, 4.05), DECK, [0, -.11, .575]]];   // 가운데는 우물 구멍
  for (let z = 2.2; z < 20.4; z += 1.3) pier.push([G.box(2.9, .31, .07), DARK, [0, -.11, z]]);
  for (let x = -3.9; x < 4.5; x += 1.3) { if (Math.abs(x) > 1.75) pier.push([G.box(.07, .31, 8.7), DARK, [x, -.11, -1.75]]); else pier.push([G.box(.07, .31, 1.15), DARK, [x, -.11, -5.525]], [G.box(.07, .31, 4.05), DARK, [x, -.11, .575]]); }
  for (let z = 3; z < 15; z += 3) for (const x of [-1.5, 1.5]) pier.push([G.cyl(.17, .17, 2.6, 6), DARK, [x, -.9, z]]);
  for (const [x, z] of [[-4.5, -6], [4.5, -6], [-4.5, 2.5], [4.5, 2.5], [-4.5, -1.75], [4.5, -1.75], [0, -6]]) pier.push([G.cyl(.2, .2, 2.9, 6), DARK, [x, -.75, z]]);
  for (const x of [-4.5, 4.5]) pier.push([G.box(.1, .1, 8.5), DARK, [x, .62, -1.75]]);
  pier.push([G.box(3.4, .1, .1), DARK, [-2.8, .62, -6]], [G.box(3.4, .1, .1), DARK, [2.8, .62, -6]]);
  /* 내려가는 입구: 돌 우물(섬 쪽이 트여 있음) 안으로 나선 계단이 돌아 내려감 */
  for (let k = 1; k < 15; k++) { const f = (k + .5) * TAU / 16; pier.push([G.box(.95, .5, .8), k % 2 ? '#8f8a7e' : '#a39d8f', [Math.sin(f) * 2.15, .25, WZ + Math.cos(f) * 2.15], [0, f, 0]]); }
  pier.push([new THREE.RingGeometry(1.75, 2.5, 20), '#7d786d', [0, .05, WZ], [-Math.PI / 2, 0, 0]]);
  for (const f of [-.46, .46]) pier.push([G.box(.26, 1.2, .26), '#3a3d4a', [Math.sin(f) * 2.15, .6, WZ + Math.cos(f) * 2.15]], [G.box(.36, .3, .36), '#ffe9a8', [Math.sin(f) * 2.15, 1.35, WZ + Math.cos(f) * 2.15]]);
  for (let k = 0; k < 4; k++) { const f = k * WA; pier.push([G.box(1.4, .1, .72), k % 2 ? '#5fa8c2' : '#7cc0d8', [Math.sin(f) * WR, -WSTEP * k - .03, WZ + Math.cos(f) * WR], [0, f - Math.PI / 2, 0]]); }
  pier.push([G.cyl(.2, .2, 2.7, 8), FRAME, [0, .45, WZ]]);
  for (const x of [-4.5, 4.5]) pier.push([G.cyl(.09, .09, 2.6, 6), '#3a3d4a', [x, 1.9, 2.5]]);
  for (const [x, z, r] of [...[3, 6, 9, 12].flatMap(z => [[-1.5, z, .19], [1.5, z, .19]]), ...[[-4.5, -6], [4.5, -6], [-4.5, 2.5], [4.5, 2.5], [-4.5, -1.75], [4.5, -1.75], [0, -6]].map(q => [...q, .22])])
    pier.push([G.cyl(r, r, .5, 6), LEAF[1], [x, -.74, z]], [G.cyl(r + .01, r + .01, .12, 6), LEAF[3], [x, -.46, z]]);                       // 물에 닿는 기둥의 이끼
  for (let k = 1; k < 15; k++) if (k % 3 !== 1) { const f = (k + .5 + (wr() - .5) * .6) * TAU / 16, r = 2.0 + wr() * .35; pier.push([G.box(.3 + wr() * .3, .07, .28 + wr() * .2), LEAF[1 + k % 3], [Math.sin(f) * r, .53, WZ + Math.cos(f) * r], [0, f, 0]]); }   // 우물 돌 위의 이끼
  g.add(baked(pier));
  for (const sx of [-1, 1]) {
    g.add(Cyl(.08, .1, 3.2, DARK, sx * 4.5, .6, -6, 6)); lantern(g, sx * 4.5, 4.05, -6, '#9fdcff', 1.15);
    bulbs(g, [sx * 4.5, 3.75, -6], [sx * 4.5, .85, 2.5], 8, .55, ['#9fdcff', '#ffd27a', '#c8f54a']);
  }
  bulbs(g, [-4.5, 3.75, -6], [4.5, 3.75, -6], 9, .7, ['#9fdcff', '#ffd27a', '#c8f54a']);
  for (const x of [-4.5, 4.5]) { add(new THREE.SphereGeometry(.3, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), x, 3.4, 2.5); const gl = glow('#ffd98a', 2.8, .4); gl.position.set(x, 3.4, 2.5); g.add(gl); }
  { const gl = glow('#ffd98a', 2.4, .4); gl.position.set(0, 1.95, WZ); g.add(gl); }
  add(new THREE.SphereGeometry(.24, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), 0, 1.95, WZ);
  add(new THREE.CylinderGeometry(1.75, 1.75, 1, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#1d2b38', side: THREE.BackSide }), 0, -.45, WZ);      // 우물 안쪽 벽
  const wellTex = canvasTex(48, 48, (q, w) => {                                                // 우물 바닥: 어둠 속으로 이어지는 계단 (도트)
    q.fillStyle = '#0b131a'; q.fillRect(0, 0, w, w);
    for (let k = 4; k < 9; k++) { const u = (k - 4) / 5; q.fillStyle = 'rgb(' + [58, 110, 132].map((v, j) => Math.round(v + ([11, 19, 26][j] - v) * (.25 + u * .75))).join(',') + ')'; q.beginPath(); q.moveTo(w / 2, w / 2); q.arc(w / 2, w / 2, w / 2, Math.PI / 2 - (k + .42) * WA, Math.PI / 2 - (k - .42) * WA); q.closePath(); q.fill(); }
    q.fillStyle = '#0b131a'; q.beginPath(); q.arc(w / 2, w / 2, 6, 0, TAU); q.fill();
  });
  wellTex.magFilter = THREE.NearestFilter;
  const wellFloor = add(new THREE.CircleGeometry(1.75, 20), new THREE.MeshBasicMaterial({ map: wellTex }), 0, -.9, WZ); wellFloor.rotation.x = -Math.PI / 2;
  add(new THREE.SphereGeometry(2.45, 16, 8, 0, TAU, 0, Math.PI / 2), glass({ opacity: .14, side: THREE.DoubleSide }), 0, .5, -3.2);
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .8, m = mesh(new THREE.TorusGeometry(2.45, .07, 5, 14, Math.PI), FRAME, 0, .5, -3.2); m.rotation.y = a; g.add(m); }
  const buoys = [[-7.5, 4.5], [7, -3], [-6.5, -9]].map(([x, z]) => { const b = baked([[G.cyl(.5, .6, .7, 10), '#d1493f', [0, 0, 0]], [G.cyl(.42, .5, .35, 10), '#f4efe2', [0, .5, 0]], [G.cyl(.05, .05, .9, 5), '#3a3d4a', [0, 1, 0]]]); b.position.set(x, -.6, z); g.add(b); return b; });

  /* ── 바닷속: 모래 바닥, 유리 터널, 큰 홀 ── */
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), Mat({ color: '#2c7c8c' })); bed.rotation.x = -Math.PI / 2; bed.position.set(0, -3, OZ + 12); bed.receiveShadow = true; g.add(bed);
  const room = [];
  const TL = TZ0 + 4 - (TZ1 - 1), TC = (TZ0 + 4 + TZ1 - 1) / 2;                          // 터널 길이와 가운데
  for (const x of [-2.3, 2.3]) room.push([G.box(.22, .3, TL), FRAME, [x, -.1, TC]]);
  for (let z = TZ1; z <= TZ0 + 4; z += 3) room.push([G.box(4.6, .3, .2), FRAME, [0, -.1, z]]);
  for (const [x0, x1, z] of [[-HW, HW, OZ - HD], [-HW, -2.3, OZ + HD], [2.3, HW, OZ + HD]]) room.push([G.box(x1 - x0, .3, .26), FRAME, [(x0 + x1) / 2, -.1, z]]);
  for (const x of [-HW, HW]) room.push([G.box(.26, .3, HD * 2), FRAME, [x, -.1, OZ]]);
  for (let x = -HW + 5; x < HW; x += 5) room.push([G.box(.16, .26, HD * 2), FRAME, [x, -.1, OZ]]);
  for (let z = OZ - HD + 5; z < OZ + HD; z += 5) room.push([G.box(HW * 2, .26, .16), FRAME, [0, -.1, z]]);
  for (const [x, z] of [[-HW, OZ - HD], [HW, OZ - HD], [-HW, OZ + HD], [HW, OZ + HD], [0, OZ - HD]]) room.push([G.cyl(.2, .24, 6.5, 8), FRAME, [x, .2, z]]);
  for (const x of [-2.3, 2.3]) for (let z = TZ1; z <= TZ0 + 4; z += 6) room.push([G.cyl(.12, .12, 6, 6), FRAME, [x, -3, z]]);
  for (const [x, z] of [[-HW, OZ - HD], [HW, OZ - HD], [-HW, OZ + HD], [HW, OZ + HD], [0, OZ - HD], [-HW, OZ], [HW, OZ]]) room.push([G.cyl(.3, .4, 3, 8), '#31566a', [x, -1.5, z]]);
  /* 물 위에서 내려오는 나선 계단: 터널 옆 유리 기둥 안을 두 바퀴 (아래에서 n 째 단은 앞쪽에서 시작해 한 단에 22.5° 씩 돎). 터널을 가리지 않게 옆에 세움 */
  room.push([G.cyl(2.1, 2.2, .1, 16), '#8f8a7e', [SX, 0, CZ]], [G.cyl(.28, .28, STOP, 10), FRAME, [SX, STOP / 2, CZ]]);
  for (let n = 0; n < NTOP; n++) {
    const f = -(n + .5) * TAU / NST, sx = Math.sin(f), cz = Math.cos(f), y = RISE * (n + .3);
    room.push([G.box(1.5, .1, .56), n % 2 ? '#e9dcb6' : '#f6edd0', [SX + sx * 1.05, y - .05, CZ + cz * 1.05], [0, f - Math.PI / 2, 0]]);
    room.push([G.box(.09, .8, .09), FRAME, [SX + sx * 1.76, y + .4, CZ + cz * 1.76]], [G.box(.1, .09, .72), '#5fa8c2', [SX + sx * 1.76, y + .82, CZ + cz * 1.76], [0, f - Math.PI / 2, 0]]);
  }
  for (let y = 2.4; y < STOP - 1; y += 2.4) room.push([G.torus(2, .08, 24), FRAME, [SX, y, CZ], [Math.PI / 2, 0, 0]]);
  room.push([G.torus(2, .14, 24), FRAME, [SX, STOP, CZ], [Math.PI / 2, 0, 0]]);
  for (let k = 0; k < 4; k++) { const f = Math.PI / 4 + k * Math.PI / 2; room.push([G.cyl(.07, .07, STOP, 5), FRAME, [SX + Math.sin(f) * 2, STOP / 2, CZ + Math.cos(f) * 2]]); }
  for (const dz of [-.85, .85]) room.push([G.box(1.5, .3, .16), FRAME, [-2.95, -.1, CZ + SR + dz]]);                                            // 기둥과 터널을 잇는 짧은 유리 다리
  for (let d = 10; d <= 40; d += 10) room.push([G.box(4.4, .05, .22), LIME, [0, .03, TZ0 - d * .6]]);                                           // 수심 눈금 (0.6칸 = 1m)
  /* 산호 · 다시마 · 바위 */
  const CORAL = ['#ff7a9c', '#ff9a4d', '#c77dff', '#ffd84a', '#5fd3c4'];
  for (let k = 0; k < 150; k++) {
    const x = (rnd() - .5) * 96, z = OZ + 12 + (rnd() - .5) * 84, inHall = Math.abs(x) < HW + .6 && Math.abs(z - OZ) < HD + .6, inTun = (Math.abs(x) < 2.9 && z > TZ1 - 1 && z < TZ0 + 7) || Math.hypot(x - SX, z - CZ) < 3.6;
    if (inTun) continue;
    const t = rnd(), s = .6 + rnd() * .9;
    if (t < .4) { const h = (inHall ? 1.2 : 2.5) + rnd() * (inHall ? 1.2 : 4); room.push([G.cone(.28, h, 5), rnd() < .5 ? '#2f9e6b' : '#3fbf7f', [x, -3 + h / 2, z], [rnd() * .16, rnd() * 3, rnd() * .16]]); }
    else if (t < .78) { for (let j = 0; j < 3; j++) room.push([G.ico(.3 * s, 0), CORAL[(k + j) % 5], [x + (j - 1) * .42 * s, -3 + .25 * s + (j === 1 ? .22 : 0), z + (j % 2) * .3], [rnd(), rnd(), 0], [1, 1 + rnd() * .9, 1]]); }
    else room.push([G.ico(.9 * s, 0), k % 2 ? '#51707c' : '#64828c', [x, -3 + .3, z], [rnd(), rnd(), rnd()], [1.3, .7, 1]]);
  }
  g.add(baked(room));
  /* 유리: 바닥(아래가 비쳐 보임) · 터널 벽과 둥근 지붕 · 홀 난간 */
  const fl = glass({ color: '#bfe9ff', opacity: .16 });
  const t1 = add(new THREE.PlaneGeometry(4.4, TL), fl, 0, 0, TC); t1.rotation.x = -Math.PI / 2;
  const t2 = add(new THREE.PlaneGeometry(HW * 2, HD * 2), glass({ color: '#d9f3ff', opacity: .24 }), 0, 0, OZ); t2.rotation.x = -Math.PI / 2;
  const arch = add(new THREE.CylinderGeometry(2.3, 2.3, TL, 12, 1, true, -Math.PI / 2, Math.PI), glass({ opacity: .1, side: THREE.DoubleSide }), 0, 0, TC); arch.rotation.x = Math.PI / 2;
  for (let z = TZ1; z <= TZ0 + 4; z += 6) { const m = mesh(new THREE.TorusGeometry(2.3, .09, 5, 14, Math.PI), FRAME, 0, 0, z); g.add(m); }
  add(new THREE.CylinderGeometry(2, 2, STOP, 16, 1, true), glass({ opacity: .1, side: THREE.DoubleSide }), SX, STOP / 2, CZ);      // 계단을 감싼 유리 기둥
  const hatch = add(new THREE.CircleGeometry(2, 20), new THREE.MeshBasicMaterial({ color: '#9fd4ea' }), SX, STOP, CZ); hatch.rotation.x = -Math.PI / 2;       // 부두 우물로 이어지는 뚜껑
  const hole = add(new THREE.CircleGeometry(1.2, 16), new THREE.MeshBasicMaterial({ color: '#e9faff' }), SX, STOP + .02, CZ); hole.rotation.x = -Math.PI / 2;      // 물 위에서 비쳐 드는 빛
  const t3 = add(new THREE.PlaneGeometry(1.5, 1.7), fl, -2.95, 0, CZ + SR); t3.rotation.x = -Math.PI / 2;
  const rail = glass({ opacity: .14 });
  for (const [w, d, x, z] of [[HW * 2, .08, 0, OZ - HD], [.08, HD * 2, -HW, OZ], [.08, HD * 2, HW, OZ], [HW - 2.3, .08, -(HW + 2.3) / 2, OZ + HD], [HW - 2.3, .08, (HW + 2.3) / 2, OZ + HD]]) add(new THREE.BoxGeometry(w, 1.1, d), rail, x, .55, z);
  for (const [x, z] of [[-HW, OZ - HD], [HW, OZ - HD], [-HW, OZ + HD], [HW, OZ + HD], [0, OZ - HD]]) { add(new THREE.SphereGeometry(.42, 10, 8), new THREE.MeshBasicMaterial({ color: '#cff4ff' }), x, 6.9, z); const gl = glow('#9fe6ff', 5, .5); gl.position.set(x, 6.9, z); g.add(gl); }
  { const gl = glow('#dff8ff', 6.5, .45); gl.position.set(SX, STOP + .4, CZ); g.add(gl); }
  const shafts = [[-10, OZ + 9, 2.4], [8, OZ - 2, 3.2], [-2, OZ + 21, 2], [12, OZ + 19, 2.8], [-14, OZ - 5, 3.4], [5, OZ + 31, 2.2], [-9, OZ + 30, 2.6]].map(([x, z, w], k) => {     // 물 위에서 비스듬히 비쳐 드는 빛줄기
    const m = add(new THREE.PlaneGeometry(w, 27), new THREE.MeshBasicMaterial({ color: '#bfeaff', transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), x, 9.4, z);
    m.rotation.z = .3; m.userData.k = k; return m;
  });
  [10, 20, 30, 40].forEach(d => { const t = tag([d + 'm'], '#1c5a70', .7); t.position.set(3.3, .6, TZ0 - d * .6); g.add(t); });

  /* ── 바다 생물 ── */
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), UPY = V(0, 1, 0), p3 = V(0, 0, 0), s3 = V(1, 1, 1), col = new THREE.Color();
  const put = (im, k, x, y, z, yaw, sc) => { q4.setFromAxisAngle(UPY, yaw); m4.compose(p3.set(x, y, z), q4, s3.set(sc, sc, sc)); im.setMatrixAt(k, m4); };
  const fishGeo = bake([[G.ball(.3, 8, 6), '#ffffff', [0, 0, 0], [0, 0, 0], [1.5, .8, .45]], [G.cone(.26, .42, 4), '#ffffff', [-.56, 0, 0], [0, 0, -Math.PI / 2], [1, 1, .3]]]);
  const fishMat = Mat({ vertexColors: true });
  /* 물고기 떼: 떼마다 큰 원을 그리며 돎 */
  const SCH = [['#ff9a3d', 0, OZ, 21, 1.6, .11], ['#ffe36a', 6, OZ + 20, 9, 2.6, -.2], ['#6fe0ff', -8, OZ + 24, 7, .8, .26], ['#ff8fb3', 0, OZ, 13.5, 5.2, -.15], ['#dfe9f2', -4, OZ + 4, 26, -1.4, .09], ['#9be37a', 10, OZ - 2, 17, 3.6, .14], ['#ffd27a', SX, CZ, 5, 4.6, .3], ['#8fe3ff', SX, CZ, 6.6, 8.6, -.22]];
  const NS = 128, school = new THREE.InstancedMesh(fishGeo, fishMat, NS), FS = [];
  for (let k = 0; k < NS; k++) { const s = k % SCH.length; FS.push([s, rnd() * .5, (rnd() - .5) * 2.6, (rnd() - .5) * 1.6, rnd() * TAU, .7 + rnd() * .5]); school.setColorAt(k, col.set(SCH[s][0])); }
  school.frustumCulled = false; school.castShadow = true; g.add(school);
  /* 고래와 상어: 몸 + 흔들리는 꼬리 */
  const beast = (body, tail, tx) => { const o = new THREE.Group(), t = new THREE.Group(); o.add(baked(body)); t.position.x = tx; t.add(baked(tail)); o.add(t); g.add(o); return { o, t }; };
  const whale = beast([
    [G.ball(1, 18, 12), (x, y) => (y < -.3 ? '#d7e7ef' : '#3f6f93'), [0, 0, 0], [0, 0, 0], [5, 1.5, 1.55]],
    [G.box(1.7, .14, .8), '#345d7d', [1.5, -.8, 1.5], [.5, -.5, 0]], [G.box(1.7, .14, .8), '#345d7d', [1.5, -.8, -1.5], [-.5, .5, 0]],
    [G.cone(.4, .6, 4), '#345d7d', [-1.4, 1.5, 0], [0, 0, 0], [1.6, 1, .3]], [G.ball(.11, 6, 5), '#16222e', [3.7, .05, 1.02]], [G.ball(.11, 6, 5), '#16222e', [3.7, .05, -1.02]]
  ], [[G.ball(1, 10, 8), '#3f6f93', [-.7, 0, 0], [0, 0, 0], [1.5, .55, .5]], [G.box(1.2, .14, 1.6), '#345d7d', [-2, 0, .85], [0, -.5, 0]], [G.box(1.2, .14, 1.6), '#345d7d', [-2, 0, -.85], [0, .5, 0]]], -4.2);
  const sharkParts = () => beast([
    [G.ball(1, 14, 10), (x, y) => (y < -.2 ? '#eef2f4' : '#6f7f8c'), [0, 0, 0], [0, 0, 0], [2.3, .56, .52]],
    [G.cone(.42, .95, 4), '#5c6b77', [.2, .78, 0], [0, 0, -.4], [1, 1, .22]], [G.box(.9, .08, .5), '#5c6b77', [.5, -.3, .6], [.5, -.4, 0]], [G.box(.9, .08, .5), '#5c6b77', [.5, -.3, -.6], [-.5, .4, 0]],
    [G.ball(.07, 6, 5), '#16222e', [1.75, .08, .3]], [G.ball(.07, 6, 5), '#16222e', [1.75, .08, -.3]]
  ], [[G.ball(1, 8, 6), '#6f7f8c', [-.4, 0, 0], [0, 0, 0], [.7, .22, .16]], [G.box(.9, .5, .07), '#5c6b77', [-.95, .42, 0], [0, 0, -.7]], [G.box(.6, .34, .07), '#5c6b77', [-.85, -.3, 0], [0, 0, .7]]], -1.9);
  const sharks = [sharkParts(), sharkParts()];
  /* 해파리 · 물방울 */
  const jelGeo = bake([[G.dome(.6, 10), '#ffffff', [0, 0, 0]], ...[0, 1, 2, 3, 4].map(k => [G.cyl(.04, .02, 1.1, 4), '#ffffff', [Math.cos(k * 1.26) * .32, -.55, Math.sin(k * 1.26) * .32]])]);
  const jels = [[-10.5, OZ + 27, '#ff9ad1'], [5.8, OZ + 22, '#c9a2ff'], [-6.5, OZ + 16, '#9be8ff'], [6.5, OZ + 31, '#ffd0a8'], [-19, OZ + 3, '#ff9ad1'], [19.5, OZ - 4, '#c9a2ff']].map(([x, z, cl], k) => {
    const m = add(jelGeo, new THREE.MeshBasicMaterial({ color: cl, transparent: true, opacity: .72, depthWrite: false }), x, 2, z); m.userData.k = k; m.add(glow(cl, 3.2, .3)); return m;
  });
  const NB = 34, bub = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.13, 0), new THREE.MeshBasicMaterial({ color: '#d8f6ff', transparent: true, opacity: .7, depthWrite: false }), NB), BB = [];
  for (let k = 0; k < NB; k++) { const f = rnd() * TAU, r = 2.5 + rnd() * 3.5; BB.push(k < 12 ? [SX + Math.sin(f) * r, CZ + Math.cos(f) * r, rnd() * 14, .8 + rnd() * 1.2, 14] : [(rnd() - .5) * 50, OZ + 12 + (rnd() - .5) * 60, rnd() * 11, .6 + rnd() * .9, 9]); }
  bub.frustumCulled = false; g.add(bub);

  /* ── 체험 1: 수심과 빛 ── */
  let depth = 0, shownD = -1;
  const lightAt = d => Math.pow(.5, d / 10);
  const drawLight = (q, w, h) => {
    q.fillStyle = INK; q.fillRect(0, 0, w, h); q.textBaseline = 'top'; q.textAlign = 'left';
    q.fillStyle = LIME; q.font = `700 24px ${FONT}`; q.fillText('수심과 빛 · 10m 마다 절반', 28, 22);
    q.fillStyle = PAPER; q.font = `800 50px ${FONT}`; q.fillText('수심 ' + Math.round(depth) + 'm', 28, 58);
    q.fillStyle = '#ffe36a'; q.fillText('빛 ' + (lightAt(depth) * 100).toFixed(lightAt(depth) < .1 ? 1 : 0) + '%', 28, 118);
    const x0 = 320, x1 = w - 34, y0 = 70, y1 = h - 64, X = d => x0 + (x1 - x0) * d / 40, Y = v => y1 - (y1 - y0) * v;
    q.strokeStyle = 'rgba(251,247,238,.3)'; q.lineWidth = 2; q.beginPath(); q.moveTo(x0, y0); q.lineTo(x0, y1); q.lineTo(x1, y1); q.stroke();
    q.strokeStyle = '#6fd6ff'; q.lineWidth = 4; q.beginPath(); for (let d = 0; d <= 40; d++) d ? q.lineTo(X(d), Y(lightAt(d))) : q.moveTo(X(d), Y(1)); q.stroke();
    q.font = `600 18px ${FONT}`; q.textAlign = 'center';
    [10, 20, 30, 40].forEach((d, k) => { q.fillStyle = 'rgba(251,247,238,.62)'; q.fillText(d + 'm', X(d), y1 + 8); q.fillStyle = '#6fd6ff'; q.font = `600 19px ${FONT}`; mathText(q, '1/' + (2 << k), X(d), Y(lightAt(d)) - 26, 'center'); q.font = `600 18px ${FONT}`; });
    q.fillStyle = '#ffe36a'; q.beginPath(); q.arc(X(depth), Y(lightAt(depth)), 8, 0, TAU); q.fill();
    q.textAlign = 'left'; q.fillStyle = 'rgba(251,247,238,.62)'; q.fillText('한 번에 조금씩이 아니라', 28, 200); q.fillText('같은 비율로 줄어들어요', 28, 226);
  };
  const texL = canvasTex(640, 370, drawLight);

  /* ── 체험 2: 큰 수조의 물고기 수 어림 (표시 → 다시 건지기) ── */
  const TR = 4.2, TH = 4.2, MAXN = 200, MK = 30, SN = 40;
  add(new THREE.CylinderGeometry(TR, TR, TH, 28, 1, true), glass({ opacity: .16, side: THREE.DoubleSide }), 0, .2 + TH / 2, OZ);
  g.add(baked([[G.cyl(TR + .2, TR + .35, .3, 28), FRAME, [0, .15, OZ]], [G.torus(TR, .1, 28), FRAME, [0, .2 + TH, OZ], [Math.PI / 2, 0, 0]]]));
  const tank = new THREE.InstancedMesh(fishGeo, fishMat, MAXN), TF = [];
  tank.frustumCulled = false; g.add(tank);
  let N = 0, marked = false, mark = new Uint8Array(MAXN), samp = new Uint8Array(MAXN), sampT = 0, lastM = -1, est = [], shownN = false;
  const pickSome = n => { const idx = [...Array(N).keys()]; for (let k = 0; k < n; k++) { const j = k + Math.floor(Math.random() * (N - k)); [idx[k], idx[j]] = [idx[j], idx[k]]; } return idx.slice(0, n); };
  const paint = () => { for (let k = 0; k < MAXN; k++) tank.setColorAt(k, col.set(mark[k] ? '#ff3b2f' : k % 3 ? '#c4ecfa' : '#e6f7ff')); tank.instanceColor.needsUpdate = true; };
  function newTank() {
    N = 130 + Math.floor(Math.random() * 61); marked = false; mark.fill(0); samp.fill(0); sampT = 0; lastM = -1; est = []; shownN = false; TF.length = 0;
    for (let k = 0; k < N; k++) TF.push([.7 + Math.random() * (TR - 1.2), .7 + Math.random() * (TH - 1), Math.random() * TAU, (.25 + Math.random() * .4) * (Math.random() < .5 ? -1 : 1)]);
    tank.count = N; paint();
  }
  const mean = () => Math.round(est.reduce((a, b) => a + b, 0) / est.length);
  const drawTank = (q, w, h) => {
    q.fillStyle = INK; q.fillRect(0, 0, w, h); q.textBaseline = 'top'; q.textAlign = 'left';
    q.fillStyle = LIME; q.font = `700 24px ${FONT}`; q.fillText('물고기는 모두 몇 마리일까?', 28, 22);
    q.font = `600 23px ${FONT}`;
    q.fillStyle = marked ? '#ff8a7a' : 'rgba(251,247,238,.62)'; q.fillText(marked ? '① 표시해서 풀어 준 물고기  ' + MK + '마리' : '① 먼저 ' + MK + '마리에 표시해서 풀어 주세요', 28, 66);
    q.fillStyle = lastM >= 0 ? PAPER : 'rgba(251,247,238,.62)'; q.fillText(lastM >= 0 ? '② 다시 건진 ' + SN + '마리 가운데 표시된 것  ' + lastM + '마리' : '② 그다음 ' + SN + '마리를 다시 건져요', 28, 102);
    if (lastM > 0) {
      q.fillStyle = '#ffe36a'; q.font = `800 40px ${FONT}`;
      mathText(q, '전체 ≈ {' + MK + ' × ' + SN + '/' + lastM + '} = ' + Math.round(MK * SN / lastM) + '마리', 28, 190);
    } else if (lastM === 0) { q.fillStyle = '#ffe36a'; q.font = `600 24px ${FONT}`; q.fillText('표시된 물고기가 하나도 없네요. 다시 건져 보세요.', 28, 172); }
    q.font = `600 21px ${FONT}`; q.textBaseline = 'top';
    if (est.length) { q.fillStyle = PAPER; q.fillText('어림한 값: ' + est.slice(-5).join(', ') + (est.length > 1 ? '  (평균 ' + mean() + ')' : ''), 28, 252); }
    q.fillStyle = shownN ? LIME : 'rgba(251,247,238,.62)';
    q.fillText(shownN ? '실제로는 ' + N + '마리! 평균과 얼마나 가까운가요?' : '건질 때마다 값이 달라져요. 여러 번 건져 평균을 내 보세요.', 28, h - 50);
  };
  newTank();
  const texT = canvasTex(640, 370, drawTank);
  g.add(signBoard(5.4, 3.12, texT, 9.2, 3.3, OZ - HD + 1.2, 0, 1.2));
  g.add(signBoard(4.6, 2.66, texL, 5.6, 3.1, TZ0 - 10, -.5, 1.2));
  const quizAct = { label: () => (UI.stamped(p.id) ? '문제 다시 풀기' : '도장 문제 풀기'), key: 'Q', cls: 'stamp', run: () => UI.quiz(p.id) };
  const tunnelCard = { place: p, quiz: UI.hasQuiz(p), screen: texL, kicker: '지수함수', title: '수심과 빛', color: '#1c7ed6', text: '10m 내려갈 때마다 빛이 절반으로 줄어요. 터널을 따라 걸으며 주위가 어두워지는 것을 느껴 보세요.', chips: ['10m 마다 1/2', '지수함수'], actions: UI.hasQuiz(p) ? [quizAct] : [] };
  const MOOD = { name: p.name, sub: '유리 터널을 따라 내려가 보세요', music: 'aqua', light: 1 };

  /* ── 계단 오르내리기: 정해 둔 길(조각들)을 따라 캐릭터가 걸어감. 우물 ↔ 유리 기둥 사이는 화면이 동그랗게 닫힌 틈에 건너뜀 ── */
  const me = [0, .7];                                                                         // 캐릭터가 지금 있는 곳 (이 장소 기준)
  let stairK = 0;                                                                             // 유리 기둥 계단의 어느 높이인지 (1 = 맨 위) — 위쪽이 더 밝음
  const part = (dur, pos, start) => ({ dur, pos, start });
  const lineTo = (a, b) => part(Math.max(.1, Math.hypot(b[0] - a[0], b[1] - a[1]) / 5.5), k => [lerp(a[0], b[0], k), 0, lerp(a[1], b[1], k)]);
  const wellAt = n => { const f = n * WA; return [Math.sin(f) * WR, n <= 4 ? -WSTEP * n : -WSTEP * 4 - (n - 4) * .6, WZ + Math.cos(f) * WR]; };      // 우물 계단 n 째 단 (4단부터는 어둠 속)
  const shaftAt = n => { const f = -n * TAU / NST; return [SX + Math.sin(f) * SR, RISE * n, CZ + Math.cos(f) * SR]; };                         // 유리 기둥 계단, 아래에서 n 째 단
  const stairs = parts => {
    const end = parts[parts.length - 1].pos(1); parts.push(part(.3, () => end));              // 끝에서 잠깐 서 있음 (아래의 기다림만큼 늦어져도 끝까지 걷도록)
    let T = 0, i = 0, hd = null, lag = 0; for (const s of parts) { s.t0 = T; T += s.dur; }
    const fire = s => { if (s.start) { s.start(); s.start = null; } };
    return c.ride({ walk: true, pace: 2.4, dur: T,
      at(t0) {
        let t = t0 - lag; const e0 = parts[i].t0 + parts[i].dur;
        if (shutting && lag < .25 && t >= e0 && parts[i + 1] && parts[i + 1].cut) { lag += t - e0 + .001; t = e0 - .001; }      // 화면이 다 닫힐 때까지는 건너뛰지 않고 기다림
        while (i < parts.length - 1 && t >= parts[i].t0 + parts[i].dur) { fire(parts[i]); i++; if (parts[i].cut) hd = null; }
        const s = parts[i]; fire(s);
        const k = Math.min(1, Math.max(0, (t - s.t0) / s.dur)), e = k < .95 ? .04 : -.04, a = s.pos(k), b = s.pos(k + e), still = Math.hypot(b[0] - a[0], b[2] - a[2]) < 1e-4, h = still ? hd || 0 : Math.atan2((b[0] - a[0]) * e, (b[2] - a[2]) * e);
        if (hd == null) hd = h; else { const d = h - hd; hd += Math.atan2(Math.sin(d), Math.cos(d)) * .3; }
        stairK = a[2] < OZ + 70 ? Math.min(1, Math.max(0, a[1] / SH)) : 0;
        return [a[0], a[1], a[2], hd, .06, 0];
      },
      end() { stairK = 0; shutting = false; } });
  };
  let shutting = false;                                                                       // 화면이 동그랗게 닫히는 중
  const shut = snd => () => { shutting = true; UI.fade(() => { shutting = false; }, snd); };
  const goDown = () => {
    const pts = [[me[0], me[1]]];
    if (me[1] < -.5) { const sx = me[0] < 0 ? -1 : 1; if (Math.abs(me[0]) < 3.2) pts.push([sx * 3.3, me[1]]); pts.push([sx * 3.3, -.2]); }     // 우물 뒤에 서 있었으면 옆으로 돌아 나옴
    pts.push([0, -.2], [0, WZ + WR]);
    const parts = pts.slice(1).map((q, k) => lineTo(pts[k], q));
    parts.push(part(.8, k => wellAt(k * 4)), part(.62, k => wellAt(4 + k * 5), shut('door')),
      { ...part(4.6, k => shaftAt(NTOP * (1 - k))), cut: true }, lineTo([SX, CZ + SR], [0, CZ + SR]), lineTo([0, CZ + SR], [0, CZ + SR - 1.2]));
    stairs(parts);
  };
  const goUp = () => stairs([lineTo([me[0], me[1]], [0, CZ + SR]), lineTo([0, CZ + SR], [SX, CZ + SR]),
    part(3.5, k => shaftAt(NTOP * .86 * k)), part(.62, k => shaftAt(NTOP * (.86 + .14 * k)), shut('exit')),
    { ...part(.5, k => wellAt(9 - 5 * k)), cut: true }, part(.8, k => wellAt(4 - 4 * k)), lineTo([0, WZ + WR], [0, -.2]), lineTo([0, -.2], [0, 1.2])]);
  const api = {
    group: g, pick: false, keep: 6, entry: [0, .7], radius: 4.4, labelAt: [0, 5.2, -3.2], mood: null,
    circles: [[0, WZ, 2.6], [0, OZ, TR + .45], [SX, CZ, 2.1], [9.2, OZ - HD + 1.1, 1.3], [5.6, TZ0 - 10, .5]],
    walks: [[0, .4, 0, 21.2, 1.3], [-4.2, -1.75, 4.2, -1.75, 3.95], [0, TZ0 + 3.6, 0, TZ1 - .5, 1.95], [-HW + .5, OZ, HW - .5, OZ, HD - .5]],
    keepouts: [[0, 19, 4], [0, 23, 4]],
    actions: [{ label: '계단으로 내려가기', run: goDown }],
    items: [
      { x: -1.3, z: CZ + SR, r: 2.3, kicker: '바닷속 수족관', title: '올라가는 계단', color: '#1c7ed6', text: '나선 계단을 두 바퀴 오르면 부두로 돌아가요.', actions: [{ label: '계단으로 올라가기', run: goUp }] },
      ...[TZ0 - 3, TZ0 - 10.5, TZ0 - 18].map(z => ({ ...tunnelCard, x: 0, z, r: 4.4 })),
      { x: 0, z: OZ, r: 9.8, screen: texT, kicker: '표본과 추정', title: '큰 수조', color: '#1c7ed6', text: '다 세지 않고도 전체 수를 알 수 있을까요? 표시한 물고기가 다시 건진 것 가운데 몇 마리인지 보고 어림해 보세요.', chips: ['표본', '비례식'],
        actions: [
          { label: () => (marked ? SN + '마리 다시 건지기' : MK + '마리에 표시하기'), run: () => {
            if (!marked) { for (const k of pickSome(MK)) mark[k] = 1; marked = true; paint(); }
            else { samp.fill(0); const s = pickSome(SN); lastM = 0; for (const k of s) { samp[k] = 1; lastM += mark[k]; } sampT = 2.6; if (lastM) est.push(Math.round(MK * SN / lastM)); }
            redraw(texT, drawTank);
          } },
          { label: () => (shownN ? '새 수조로 다시 하기' : '실제 수 확인하기'), run: () => {
            if (shownN) newTank(); else if (est.length < 3) { UI.toast('세 번 이상 건져 어림해 본 뒤에 확인해요'); return; } else shownN = true;
            redraw(texT, drawTank);
          } },
          ...(UI.hasQuiz(p) ? [quizAct] : [])
        ] }
    ],
    update(dt, s) {
      const t = performance.now() / 1000; me[0] = s.px; me[1] = s.pz;
      if (s.pz > OZ + 70) { api.mood = null; if (s.dist < 60) buoys.forEach((b, k) => { b.position.y = -.62 + Math.sin(t * 1.3 + k * 2) * .09; b.rotation.z = Math.sin(t * .9 + k) * .08; }); return; }
      depth = Math.min(40, Math.max(0, (TZ0 - s.pz) / .6));
      MOOD.light = (.4 + .6 * Math.sqrt(lightAt(depth))) * (1 + .3 * stairK); MOOD.sub = depth >= 40 ? '수심 40m · 큰 홀' : '유리 터널을 따라 내려가 보세요'; api.mood = MOOD;
      if (Math.round(depth) !== shownD) { shownD = Math.round(depth); redraw(texL, drawLight); }
      FS.forEach(([si, lag, ox, oy, ph, sc], k) => {
        const S = SCH[si], a = t * S[5] + lag * Math.sign(S[5]) + si, r = S[3] + ox + Math.sin(t * .7 + ph) * .4, dir = Math.sign(S[5]);
        put(school, k, S[1] + Math.cos(a) * r, S[4] + oy + Math.sin(t * 1.1 + ph) * .25, S[2] + Math.sin(a) * r * .8, Math.atan2(-Math.cos(a) * .8 * dir, -Math.sin(a) * dir) + Math.sin(t * 6 + ph) * .12, sc);
      });
      school.instanceMatrix.needsUpdate = true;
      const wa = t * .09, wx = Math.cos(wa) * 27, wz = Math.sin(wa) * 16.5;
      whale.o.position.set(wx, 4.6 + Math.sin(t * .31) * .9, OZ + wz); whale.o.rotation.y = Math.atan2(-Math.cos(wa) * 16.5, -Math.sin(wa) * 27); whale.o.rotation.z = Math.sin(t * .31 + 1.2) * .06; whale.t.rotation.z = Math.sin(t * 1.5) * .28;
      sharks.forEach((sh, k) => {
        const dir = k ? -1 : 1, a = t * .21 * dir + k * 2.4, r = k ? 23 : 18.5;
        sh.o.position.set(Math.cos(a) * r, k ? -1.1 : 1.9, OZ + 2 + Math.sin(a) * r * .72); sh.o.rotation.y = Math.atan2(-Math.cos(a) * .72 * dir, -Math.sin(a) * dir) + Math.sin(t * 3.4 + k) * .1; sh.t.rotation.y = Math.sin(t * 3.4 + k + 1) * .42;
      });
      for (const j of jels) { const k = j.userData.k, u = (t * .22 + k * .37) % 1; j.position.y = .6 + k % 3 + Math.sin(t * .6 + k) * .9; j.scale.set(1 + Math.sin(u * TAU) * .12, 1 - Math.sin(u * TAU) * .14, 1 + Math.sin(u * TAU) * .12); }
      BB.forEach((b, k) => { b[2] += dt * b[3]; if (b[2] > b[4]) b[2] = -3; m4.makeTranslation(b[0] + Math.sin(t * 1.4 + k) * .2, b[2], b[1]); bub.setMatrixAt(k, m4); });
      bub.instanceMatrix.needsUpdate = true;
      for (const m of shafts) m.material.opacity = .055 + .035 * Math.sin(t * .45 + m.userData.k * 1.9);
      if (sampT > 0) { sampT -= dt; if (sampT <= 0) samp.fill(0); }
      for (let k = 0; k < N; k++) {
        const f = TF[k], a = f[2] + t * f[3], up = samp[k] && sampT > 0 ? Math.min(1, (2.6 - sampT) * 3, sampT * 3) : 0;
        put(tank, k, Math.cos(a) * f[0], .2 + f[1] + up * (TH + .9 - f[1] + (k % 5) * .16), OZ + Math.sin(a) * f[0], Math.atan2(-Math.cos(a) * Math.sign(f[3]), -Math.sin(a) * Math.sign(f[3])), .6 + up * .25);
      }
      tank.instanceMatrix.needsUpdate = true;
    }
  };
  api.update(0, { px: 0, pz: OZ, dist: 999 }); api.mood = null; depth = 0;      // 바다 생물을 처음부터 제자리(바닷속)에 둠
  return api;
}

/* ───────── 과목 섬의 첫 체험물 넷: 포물선 분수대 · 함수 기계 · 접선 언덕 · 경사하강법 골짜기 ─────────
   곡선은 얇은 기둥을 붙여 세운 언덕(ridge)과 그 위를 따라가는 밝은 줄(curveTube)로 그리고, 안내판은 다른 체험물처럼 짙은 판에 씀 */
function ridge(u0, u1, n, X, Y, depth, c0, c1) {
  const parts = [], du = (u1 - u0) / n, w = Math.abs(X(u0 + du) - X(u0));
  for (let k = 0; k < n; k++) { const u = u0 + (k + .5) * du, h = Math.max(.1, Y(u)); parts.push([G.box(w + .02, h, depth), k % 2 ? c0 : c1, [X(u), h / 2, 0]]); }
  return baked(parts);
}
function curveTube(X, Y, u0, u1, z, color, r = .07) {
  const pts = []; for (let k = 0; k <= 48; k++) { const u = u0 + (u1 - u0) * k / 48; pts.push(V(X(u), Y(u), z)); }
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, r, 6), new THREE.MeshBasicMaterial({ color }));
}
const ball = (r, color, x = 0, y = 0, z = 0) => mesh(new THREE.SphereGeometry(r, 14, 10), color, x, y, z);
const signHead = (q, w, h, title) => { q.fillStyle = INK; q.fillRect(0, 0, w, h); q.textBaseline = 'top'; q.textAlign = 'left'; q.fillStyle = LIME; q.font = `700 24px ${FONT}`; q.fillText(title, 28, 22); };
const DIM = 'rgba(251,247,238,.75)';

/* 포물선 분수대 (공통수학1): 물줄기 y = −x² + 4 와 가로줄 y = m 이 만나는 점의 개수 = 이차방정식의 판별식 */
function fountain(p) {
  const g = new THREE.Group(), SX = 1.5, SY = .85, Y0 = .75, ms = [0, 3, 4, 5], N = 30;
  const X = u => u * SX, Y = u => Y0 + SY * (4 - u * u), yOf = m => Y0 + SY * m;
  let mi = 1, t = 0;
  g.add(Cyl(4.2, 4.4, .7, '#b9b2a4', 0, 0, 0, 24), Cyl(3.8, 3.8, .1, '#6fc3df', 0, .66, 0, 24), curveTube(X, Y, -2, 2, 0, '#bfe6f7', .06));
  for (const sx of [-1, 1]) {
    g.add(Cyl(.2, .28, .45, '#7d776b', sx * 2 * SX, .7, 0, 8), Cyl(.12, .16, 6.2, WOOD, sx * 5, 0, 0, 6));
    lantern(g, sx * 5, 6.5, 0, '#ffd27a', 1.1);
  }
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(.2, 8, 6), M('#f4fcff'), N), m4 = new THREE.Matrix4();
  drops.frustumCulled = false; g.add(drops);
  const rope = mesh(new THREE.BoxGeometry(10, .12, .12), '#d2553f', 0, yOf(ms[mi]), 0); g.add(rope);
  const marks = [0, 1].map(() => { const b = ball(.28, '#ffd23e'); const s = glow('#ffd27a', 1.6, .5); b.add(s); g.add(b); return b; });
  const top = tag(['y = −x² + 4'], '#2f6f9f'); top.position.set(-2.9, 3.3, 0); g.add(top);

  const drawSign = (q, w, h) => {
    const m = ms[mi], D = 16 - 4 * m, n = D > 0 ? 2 : D === 0 ? 1 : 0;
    signHead(q, w, h, '포물선 y = −x² + 4 와 직선 y = ' + m);
    q.fillStyle = PAPER; q.font = `800 56px ${FONT}`; q.fillText(n ? '만나는 점 ' + n + '개' : '만나지 않음', 28, 56);
    q.font = `600 25px ${FONT}`; q.fillStyle = DIM;
    q.fillText('−x² + 4 = ' + m + '  →  ' + (m < 4 ? 'x² − ' + (4 - m) : m === 4 ? 'x²' : 'x² + ' + (m - 4)) + ' = 0', 28, 146);
    q.fillText('판별식 D = ' + D + (D > 0 ? ' > 0' : D === 0 ? '' : ' < 0') + '   ' + (m < 4 ? 'x = ±' + Math.sqrt(4 - m) : m === 4 ? 'x = 0' : ''), 28, 186);
    q.fillStyle = LIME; q.font = `600 24px ${FONT}`;
    q.fillText(D > 0 ? '서로 다른 두 실근 → 두 점에서 만남' : D === 0 ? '중근 → 한 점에서 접함' : '실근이 없음 → 만나지 않음', 28, h - 54);
  };
  const tex = canvasTex(640, 372, drawSign);
  g.add(signBoard(4.9, 2.85, tex, -6.9, 3.1, -1.6, .4));
  return {
    group: g, screen: tex, circles: [[0, 0, 4.4], [-5, 0, .3], [5, 0, .3], [-6.9, -1.6, 1.2]], entry: [0, 5.6], radius: 6, labelAt: [0, 7.6, 0], keep: 9,
    actions: [{ label: () => '줄 높이 바꾸기 (지금 y = ' + ms[mi] + ')', run: () => { mi = (mi + 1) % ms.length; redraw(tex, drawSign); } }],
    update(dt) {
      t += dt;
      for (let i = 0; i < N; i++) { const u = -2 + 4 * ((t * .3 + i / N) % 1); m4.makeTranslation(X(u), Y(u), ((i * 7) % 5 - 2) * .03); drops.setMatrixAt(i, m4); }
      drops.instanceMatrix.needsUpdate = true;
      const k = Math.min(1, dt * 6), m = ms[mi], r = m < 4 ? Math.sqrt(4 - m) : 0;
      rope.position.y = lerp(rope.position.y, yOf(m), k);
      marks.forEach((b, i) => { b.visible = m <= 4 && !(m === 4 && i); b.position.set(lerp(b.position.x, (i ? 1 : -1) * X(r), k), rope.position.y, 0); });
    }
  };
}

/* 함수 기계 (공통수학2): 두 기계 f, g 를 지나는 순서를 바꾸면 결과가 달라짐 — 합성함수 */
function machine(p) {
  const g = new THREE.Group(), SLOT = [-2.7, 2.7], T = 5.2;
  const F = { key: 'f', title: 'f(x) = 2x', sub: '두 배로', fn: x => 2 * x, color: '#e8843c', lite: '#ffc08a' };
  const H = { key: 'g', title: 'g(x) = x + 3', sub: '3 을 더해', fn: x => x + 3, color: '#3f8fc0', lite: '#9fd0ff' };
  let order = [F, H], x = 1, t = 0, rows = [], shown = null;
  g.add(B(13.8, .55, 1.9, '#55504a', 0, 0, 0), B(13.4, .16, 1.5, '#2f2b28', 0, .55, 0), Cyl(1, .45, 1, '#a39d90', -6.3, 2.3, 0, 10), B(.9, 1.6, 1.7, '#8f8a7e', 6.45, .7, 0));
  [F, H].forEach((m, i) => {
    const o = new THREE.Group();
    o.add(RB(2.7, 2.9, 2.3, m.color, 0, .7, 0, .25), B(2.9, .25, 2.5, shade(m.color, -.16), 0, .7, 0), B(1.5, 1, .08, '#2c2622', 0, 1.7, 1.17), Cyl(.28, .34, .9, shade(m.color, -.12), .7, 3.6, -.4, 8));
    const lb = tag([m.title], m.color); lb.position.set(0, 3.95, 0); o.add(lb);
    o.position.x = SLOT[i]; m.o = o; g.add(o);
  });
  const drawNum = (q, w, h) => { q.fillStyle = PAPER; q.fillRect(0, 0, w, h); q.strokeStyle = INK; q.lineWidth = 8; q.strokeRect(4, 4, w - 8, h - 8); q.fillStyle = INK; q.font = `800 64px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(String(shown == null ? '' : shown), w / 2, h / 2 + 4); };
  const numTex = canvasTex(128, 96, drawNum);
  const bl = ball(.42, '#fff3c4', -6.3, 1.13, 0), nb = board(1.25, .94, numTex); nb.position.set(0, 1.2, 0); bl.add(nb); g.add(bl);

  const drawSign = (q, w, h) => {
    const fg = order[0] === F, c = [28, 200, 410];
    signHead(q, w, h, '합성함수 · 기계를 지나는 순서');
    q.fillStyle = PAPER; q.font = `800 46px ${FONT}`; q.fillText(fg ? '(g ∘ f)(x) = 2x + 3' : '(f ∘ g)(x) = 2(x + 3)', 28, 58);
    q.font = `600 22px ${FONT}`; q.fillStyle = 'rgba(251,247,238,.6)';
    q.fillText('넣은 수 x', c[0], 132); q.fillText(order[0].key + ' 를 지나면', c[1], 132); q.fillText(order[1].key + ' 까지 지나면', c[2], 132);
    q.font = `700 26px ${FONT}`;
    rows.forEach((r, i) => { const y = 166 + i * 33; q.fillStyle = PAPER; q.fillText(String(r[0]), c[0], y); q.fillStyle = order[0].lite; q.fillText(String(r[1]), c[1], y); q.fillStyle = order[1].lite; q.fillText(String(r[2]), c[2], y); });
    q.fillStyle = LIME; q.font = `600 23px ${FONT}`; q.fillText(order[0].key + ' 먼저, 그다음 ' + order[1].key + ' · 순서를 바꾸면 결과가 달라져요', 28, h - 50);
  };
  const tex = canvasTex(640, 372, drawSign);
  g.add(signBoard(5.4, 3.14, tex, 0, 4.2, -3.6));
  return {
    group: g, screen: tex, boxes: [[-6.95, -1.05, 6.95, 1.05], [-3, -3.95, 3, -3.35]], entry: [0, 2.7], radius: 5.5, labelAt: [0, 7.4, -3.6], keep: 9,
    actions: [{ label: () => '기계 순서 바꾸기 (지금 ' + order[0].key + ' 먼저)', run: () => { order.reverse(); rows = []; x = 1; t = 0; redraw(tex, drawSign); } }],
    update(dt, s) {
      const k = Math.min(1, dt * 5);
      order.forEach((m, i) => { m.o.position.x = lerp(m.o.position.x, SLOT[i], k); });
      if (s.dist > 60) return;
      t += dt;
      if (t >= T + .6) { const a = order[0].fn(x); rows.push([x, a, order[1].fn(a)]); if (rows.length > 4) rows.shift(); x = x % 4 + 1; t = 0; redraw(tex, drawSign); }
      const bx = -6.3 + 12.2 * Math.min(1, t / T), a = order[0].fn(x), v = bx < SLOT[0] ? x : bx < SLOT[1] ? a : order[1].fn(a);
      bl.position.x = bx; bl.visible = t < T && Math.abs(bx - SLOT[0]) > 1.4 && Math.abs(bx - SLOT[1]) > 1.4;
      if (v !== shown) { shown = v; redraw(numTex, drawNum); }
    }
  };
}

/* 접선 언덕 (미적분Ⅰ): 곡선 위 두 점 A, B 를 지나는 직선 — B 가 A 로 다가가면 접선이 됨 (평균변화율 → 미분계수) */
function tangent(p) {
  const g = new THREE.Group(), SX = 2, SY = .7, Y0 = .5, A = 2, hs = [2, 1, .5, .1];
  const X = x => (x - 2.5) * SX, Y = x => Y0 + x * x / 4 * SY;
  let hi = 0, h = hs[0];
  g.add(B(10.6, .3, 1.7, '#8f8a7e', 0, 0, 0), ridge(0, 5, 40, X, Y, 1.3, '#7fb069', '#74a55f'), curveTube(X, Y, 0, 5, .68, '#fff3c4'));
  const pa = ball(.32, '#d2553f', X(A), Y(A), .75), pb = ball(.32, '#3f8fc0', X(A + h), Y(A + h), .75);
  const ta = tag(['A (2, 1)'], '#b8432f'); ta.position.set(0, .6, 0); pa.add(ta);
  const lg = new THREE.BoxGeometry(8.7, .16, .12); lg.translate(2.15, 0, 0);
  const line = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: '#d2553f' })); line.position.set(X(A), Y(A), .72);
  g.add(pa, pb, line);

  const drawSign = (q, w, hh) => {
    signHead(q, w, hh, '접선 언덕 · 두 점 A, B 를 지나는 직선');
    q.fillStyle = PAPER; q.font = `800 54px ${FONT}`; q.fillText('기울기 ' + (1 + hs[hi] / 4), 28, 56);
    q.font = `600 24px ${FONT}`; q.fillStyle = DIM; mathText(q, 'f(x) = {x²/4} 위의 A(2, 1) 과 x = 2 + h 인 점 B', 28, 160);
    hs.forEach((v, i) => { const xx = 28 + i * 150; q.fillStyle = i === hi ? LIME : 'rgba(251,247,238,.5)'; q.font = `600 21px ${FONT}`; q.fillText('h = ' + v, xx, 200); q.font = `700 28px ${FONT}`; q.fillText(String(1 + v / 4), xx, 228); });
    q.fillStyle = LIME; q.font = `600 23px ${FONT}`; q.fillText('h → 0 이면 기울기 → 1 = f′(2) : 접선의 기울기', 28, hh - 50);
  };
  const tex = canvasTex(640, 372, drawSign);
  g.add(signBoard(4.9, 2.85, tex, 8.4, 3.1, .4, -.3));
  return {
    group: g, screen: tex, boxes: [[-5.4, -.9, 5.4, .9]], circles: [[8.4, .4, 1.2]], entry: [0, 2.6], radius: 5.5, labelAt: [0, 6.7, 0], keep: 9,
    actions: [{ label: () => '점 B 를 A 쪽으로 (지금 h = ' + hs[hi] + ')', run: () => { hi = (hi + 1) % hs.length; redraw(tex, drawSign); } }],
    update(dt) {
      h = lerp(h, hs[hi], Math.min(1, dt * 4));
      pb.position.set(X(A + h), Y(A + h), .75);
      line.rotation.z = Math.atan2(Y(A + h) - Y(A), X(A + h) - X(A));
    }
  };
}

/* 경사하강법 골짜기 (인공지능 수학): 공이 기울기의 반대쪽으로 (학습률 × 기울기)만큼씩 옮겨 가며 손실의 바닥을 찾음 */
function descent(p) {
  const g = new THREE.Group(), SX = 1.7, SY = .5, Y0 = .6, etas = [.1, .5, .9, 1.1], W0 = 5.6;
  const X = w => (w - 3) * SX, Y = w => Y0 + (w - 3) * (w - 3) * SY, clampW = w => Math.max(-.25, Math.min(6.25, w));
  const fx = v => { const t = v.toFixed(2); return t === '-0.00' ? '0.00' : t; };
  let ei = 0, w = W0, wd = W0, n = 0, wait = 1, done = false;
  const hist = [];
  g.add(B(10.6, .3, 1.7, '#3f4658', 0, 0, 0), ridge(0, 6, 48, X, Y, 1.3, '#5d6f93', '#536586'), curveTube(X, Y, 0, 6, .68, LIME));
  const bl = ball(.36, '#ffd23e'); bl.add(glow('#ffd27a', 2, .5)); g.add(bl);
  const dots = []; for (let i = 0; i < 6; i++) { const d = ball(.14, '#fff3c4'); d.visible = false; dots.push(d); g.add(d); }
  const tm = tag(['바닥 w = 3'], '#5f8a2e'); tm.position.set(0, 0, 1.9); g.add(tm);

  const drawSign = (q, W_, H_) => {
    const far = Math.abs(w - 3), out = far > 3.25;
    signHead(q, W_, H_, '경사하강법 · 손실 L(w) = (w − 3)²');
    q.fillStyle = PAPER; q.font = `800 54px ${FONT}`; q.fillText('학습률 ' + etas[ei], 28, 56);
    q.font = `600 25px ${FONT}`; q.textAlign = 'right'; q.fillText(n + '걸음', W_ - 28, 72); q.textAlign = 'left';
    q.fillStyle = DIM; q.fillText('w = ' + fx(w), 28, 140); q.fillText('기울기 2(w − 3) = ' + fx(2 * (w - 3)), 28, 176); q.fillText('손실 L = ' + fx(far * far), 28, 212);
    q.fillStyle = 'rgba(251,247,238,.55)'; q.font = `500 21px ${FONT}`; q.fillText('새 w = w − (학습률) × (기울기)', 28, 256);
    q.fillStyle = out ? '#ff8a6b' : LIME; q.font = `600 23px ${FONT}`;
    q.fillText(out ? '골짜기 밖으로 튕겨 나갔어요 (발산)' : ['조금씩 천천히 바닥으로 내려가요', '이 골짜기에서는 한 걸음에 바닥!', '바닥을 넘나들며 조금씩 가까워져요', '걸음이 너무 커서 점점 멀어져요'][ei], 28, H_ - 50);
  };
  const tex = canvasTex(640, 372, drawSign);
  g.add(signBoard(4.9, 2.85, tex, 8.4, 3.1, .4, -.3));
  const reset = () => { w = W0; n = 0; done = false; wait = 1; hist.length = 0; redraw(tex, drawSign); };
  return {
    group: g, screen: tex, boxes: [[-5.4, -.9, 5.4, .9]], circles: [[8.4, .4, 1.2]], entry: [0, 2.6], radius: 5.5, labelAt: [0, 6.9, 0], keep: 9,
    actions: [
      { label: () => '학습률 바꾸기 (지금 ' + etas[ei] + ')', run: () => { ei = (ei + 1) % etas.length; reset(); } },
      { label: '공 다시 놓기', run: reset }
    ],
    update(dt, s) {
      wd = lerp(wd, clampW(w), Math.min(1, dt * 7));
      bl.position.set(X(wd), Y(wd) + .36, .72);
      dots.forEach((d, i) => { const v = hist[hist.length - 1 - i]; d.visible = v != null; if (v != null) d.position.set(X(v), Y(v) + .14, .72); });
      if (!s.focused) return;
      wait -= dt; if (wait > 0) return;
      if (done) { reset(); return; }
      hist.push(clampW(w)); w -= etas[ei] * 2 * (w - 3); n++;
      const far = Math.abs(w - 3);
      if (far < .02 || far > 3.25 || n >= 16) { done = true; wait = 2.4; } else wait = .6;
      redraw(tex, drawSign);
    }
  };
}

export const builders = { house, cabin, school, lab, observatory, workshop, library, galton, dice, interest, cycloid, aquarium, fountain, machine, tangent, descent };
