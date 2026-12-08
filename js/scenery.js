/* 수학 섬 여행 — 섬마다 하나씩 서는 큰 상징물
   돌려주는 값: group(모양) · r(부딪히는 반지름) · keep(둘레에 비워 둘 넓이) · update(시간) */
import { THREE, TAU, Mat, mesh, B, S, Cyl, beam, V, G, glow as halo, nightOnly } from './kit.js';
import { TEX } from './tex.js';
import { lit, lantern } from './build.js';

const step = (t, fps) => Math.floor(t * fps) / fps;      // 뚝뚝 끊어 움직이기 (픽셀 그림답게)
const glow = c => new THREE.MeshBasicMaterial({ color: c });
const warm = (g, x, y, z, s = 2.2, o = .38, c = '#ffd27a') => { const h = halo(c, s, o); h.position.set(x, y, z); g.add(h); return h; };      // 번지는 불빛

/* 등대 (출발 섬) */
function lighthouse() {
  const g = new THREE.Group(), red = '#d1493f', white = '#f4efe2';
  g.add(Cyl(2.4, 2.7, .8, '#8f8a7e', 0, 0, 0, 10), Cyl(1.3, 1.9, 7, white, 0, .8, 0, 12));
  g.add(Cyl(1.7, 1.8, 1.2, red, 0, 2.2, 0, 12), Cyl(1.46, 1.56, 1.2, red, 0, 5, 0, 12));
  g.add(Cyl(1.95, 1.95, .25, '#3a3d4a', 0, 7.8, 0, 12));
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.3, 10), glow('#ffe9a8')); lamp.position.y = 8.7; g.add(lamp);
  const hl = warm(g, 0, 8.7, 0, 7, .5, '#ffe9a8'), ray = new THREE.Group(); ray.position.y = 8.7; g.add(ray);
  const rayGeo = new THREE.ConeGeometry(1.5, 15, 4, 1, true); rayGeo.translate(0, -7.5, 0); rayGeo.rotateZ(Math.PI / 2); rayGeo.scale(1, .3, 1);
  const rayMat = nightOnly(new THREE.MeshBasicMaterial({ color: '#fff3c4', blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), .15);
  for (const a of [0, Math.PI]) { const m = new THREE.Mesh(rayGeo, rayMat); m.rotation.y = a; m.raycast = () => {}; ray.add(m); }      // 밤에 도는 빛줄기
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .4; g.add(B(.12, 1.3, .12, '#3a3d4a', Math.cos(a) * 1.02, 8.05, Math.sin(a) * 1.02)); }
  g.add(mesh(new THREE.ConeGeometry(1.45, 1.3, 10), red, 0, 10, 0), S(.22, '#3a3d4a', 0, 10.75, 0));
  g.add(B(.95, 1.7, .2, '#5b4636', 0, .8, 1.82), B(.72, .82, .12, '#3a3d4a', 0, 3.99, 1.56), lit([[G.box(.5, .6, .14), '#ffd98a', [0, 4.4, 1.6]]]));
  warm(g, 0, 4.4, 1.8, 2); lantern(g, .9, 2.3, 1.9, '#ffd27a', 1);
  return { group: g, r: 2.9, keep: 2.6, update(t) { const on = Math.floor(t * 1.2) % 2; lamp.material.color.set(on ? '#fff7d6' : '#ffd36a'); hl.scale.setScalar(on ? 8 : 6.4); ray.rotation.y = step(t, 12) * .55; } };
}

/* 큰 단풍나무와 긴 의자 (도서관 섬) */
function bigtree(i) {
  const g = new THREE.Group(), cols = (i && i.T && i.T.trees) || ['#c9482c', '#e9a832', '#d9742c'];
  g.add(Cyl(1, 1.6, 5.2, '#5e4230', 0, 0, 0, 8));
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; g.add(beam(V(Math.cos(a) * .9, .9, Math.sin(a) * .9), V(Math.cos(a) * 2.4, 0, Math.sin(a) * 2.4), .34, '#5e4230')); }
  const blobs = [[3.6, 0, 7.6, 0], [2.6, 2.7, 6.3, .8], [2.5, -2.6, 6.5, -.6], [2.4, .4, 6.2, 2.6], [2.3, -.6, 6.4, -2.6], [2.2, .3, 10, -.3], [1.9, 2, 8.8, -1.6], [1.9, -2, 8.9, 1.5]];
  blobs.forEach(([r, x, y, z], k) => g.add(mesh(new THREE.IcosahedronGeometry(r, 1), Mat({ color: cols[k % cols.length], map: TEX.leaf }), x, y, z)));
  g.add(B(3, .18, .8, '#a06a3c', 0, .75, 3.4), B(3, .7, .14, '#a06a3c', 0, .95, 3), B(.2, .75, .7, '#6b4a2f', -1.3, 0, 3.4), B(.2, .75, .7, '#6b4a2f', 1.3, 0, 3.4));
  [[2.3, 3.5, 1.7, '#ffd27a'], [-2.4, 3.7, 1.3, '#ff9f6b'], [.5, 3.4, 3.1, '#ffd27a'], [-.7, 3.9, -2.5, '#ff9f6b'], [2.7, 4.1, -1.5, '#ffd27a'], [-3, 4.2, -.6, '#ffe9a8']]
    .forEach(([x, y, z, c]) => lantern(g, x, y, z, c, 1.1, .9));                                    // 가지에 매단 등불
  return { group: g, r: 2.2, keep: 2.3, boxes: [[-1.6, 2.9, 1.6, 3.9]], seats: [[0, 3.4, 0, .93]] };      // seats: 앉을 수 있는 자리 [x, z, 보는 방향, 높이]
}

/* 관람차 (확률과 통계 섬) */
function ferris() {
  const g = new THREE.Group(), R = 5.6, H = 7.4, frame = '#e9e2d0';
  g.add(B(9, .4, 3.6, '#8f8a7e'));
  for (const z of [-1, 1]) g.add(beam(V(-3.2, .4, z), V(0, H, z), .2, frame), beam(V(3.2, .4, z), V(0, H, z), .2, frame));
  g.add(beam(V(0, H, -1.15), V(0, H, 1.15), .28, '#3a3d4a'));
  const wheel = new THREE.Group(); wheel.position.y = H; g.add(wheel);
  wheel.add(mesh(new THREE.TorusGeometry(R, .17, 6, 32), '#d1493f'), mesh(new THREE.TorusGeometry(R * .55, .1, 6, 24), frame));
  const rim = [], rc = ['#ffd27a', '#ff8f6b', '#8fe0ff', '#c8f54a'];                               // 바퀴 테두리의 전구
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * TAU, x = Math.cos(a) * R, y = Math.sin(a) * R;
    for (const z of [-.24, .24]) rim.push([G.box(.26, .26, .14), rc[k % 4], [x, y, z]]);
    if (k % 3 === 0) warm(wheel, x, y, 0, 1.5, .34, rc[k % 4]);
  }
  for (const z of [-1.3, 1.3]) rim.push([G.box(.62, .62, .2), '#ffe9a8', [0, 0, z]]);
  wheel.add(lit(rim)); warm(wheel, 0, 0, 0, 3.2, .34);
  const cars = [], cols = ['#d1493f', '#e9b23c', '#3f7fc4', '#5fae5a', '#b26bff', '#ff7a9c', '#f4efe2', '#f08a3c'];
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * TAU, x = Math.cos(a) * R, y = Math.sin(a) * R;
    wheel.add(beam(V(0, 0, 0), V(x, y, 0), .09, frame));
    const car = new THREE.Group(); car.position.set(x, y, 0);
    car.add(B(1.15, .85, 1.1, cols[k], 0, -1.25, 0), B(1.3, .16, 1.25, '#3a3d4a', 0, -.42, 0), B(.08, .5, .08, '#3a3d4a', 0, -.4, 0), B(.7, .34, 1.14, '#cfe8f2', 0, -.82, 0));
    wheel.add(car); cars.push(car);
  }
  return { group: g, r: 0, keep: 6, boxes: [[-4.5, -1.8, 4.5, 1.8]], update(t) { const a = step(t, 10) * .3; wheel.rotation.z = a; for (const c of cars) c.rotation.z = -a; } };
}

/* 풍차 (경제 수학 섬) */
function windmill() {
  const g = new THREE.Group(), wall = '#efe5cc';
  g.add(Cyl(2.9, 3.1, .7, '#8f8a7e', 0, 0, 0, 8), Cyl(1.8, 2.7, 6.4, wall, 0, .7, 0, 8), Cyl(1.86, 1.94, .3, '#5e4230', 0, 5.2, 0, 8), Cyl(2.52, 2.6, .3, '#5e4230', 0, 1.6, 0, 8));
  g.add(mesh(new THREE.ConeGeometry(2.4, 2.1, 8), '#a5342c', 0, 8.15, 0));
  g.add(B(1, 1.9, .25, '#5b4636', 0, .7, 2.62), B(.92, 1.02, .16, '#5e4230', 0, 3.49, 2.24));
  g.add(lit([[G.box(.7, .8, .2), '#ffd98a', [0, 4, 2.28]], [G.box(.2, .8, .66), '#ffd98a', [2.14, 4.3, 0]], [G.box(.2, .8, .66), '#ffd98a', [-2.14, 4.3, 0]]]));
  warm(g, 0, 4, 2.5, 2.2); warm(g, 2.4, 4.3, 0, 1.8, .3); warm(g, -2.4, 4.3, 0, 1.8, .3); lantern(g, .98, 2.4, 2.78, '#ffd27a', 1.05);
  const hub = new THREE.Group(); hub.position.set(0, 6.2, 2.25); g.add(hub);
  hub.add(Cyl(.3, .3, .7, '#3a3d4a', 0, -.35, 0, 8)); hub.children[0].rotation.x = Math.PI / 2;
  for (let k = 0; k < 4; k++) {
    const arm = new THREE.Group(); arm.rotation.z = k / 4 * TAU; hub.add(arm);
    arm.add(B(.16, 5.2, .12, '#5e4230', 0, 0, .3), B(1.25, 3.9, .06, '#f4efe2', .7, 1.1, .3));
    for (let j = 0; j < 4; j++) arm.add(B(1.3, .08, .1, '#5e4230', .7, 1.3 + j * 1.15, .32));
  }
  return { group: g, r: 3.2, keep: 5.5, update(t) { hub.rotation.z = -step(t, 10) * .7; } };
}

/* 큰 눈사람 (수학Ⅰ 섬) */
function snowman() {
  const g = new THREE.Group(), snow = '#ffffff', coal = '#2b2536';
  g.add(S(1.7, snow, 0, 1.45, 0), S(1.25, snow, 0, 3.7, 0), S(.9, snow, 0, 5.35, 0));
  const nose = mesh(new THREE.ConeGeometry(.16, .8, 6), '#f08a3c', 0, 5.35, 1.15); nose.rotation.x = Math.PI / 2; g.add(nose);
  g.add(S(.11, coal, -.3, 5.6, .8), S(.11, coal, .3, 5.6, .8));
  for (const y of [3.3, 3.8, 4.3]) g.add(S(.12, coal, 0, y, 1.22 - Math.abs(y - 3.7) * .25));
  const scarf = mesh(new THREE.TorusGeometry(.82, .22, 6, 16), '#d1493f', 0, 4.72, 0); scarf.rotation.x = Math.PI / 2; g.add(scarf, B(.36, 1, .16, '#d1493f', .5, 3.75, .78));
  g.add(Cyl(.95, .95, .12, coal, 0, 6.05, 0, 12), Cyl(.6, .6, .9, coal, 0, 6.15, 0, 12), Cyl(.62, .62, .2, '#d1493f', 0, 6.2, 0, 12));
  g.add(beam(V(-1.1, 3.9, 0), V(-2.6, 4.9, .2), .08, '#6b4a2f'), beam(V(1.1, 3.9, 0), V(2.6, 4.7, .2), .08, '#6b4a2f'), beam(V(-2.2, 4.63, .15), V(-2.5, 5.3, .1), .06, '#6b4a2f'));
  lantern(g, 2.6, 3.9, .2, '#ffd27a', 1.25, .45);                                              // 나뭇가지 팔에 든 등불
  return { group: g, r: 2, keep: 3.4 };
}

/* 시계탑 (대수 섬 — 눈이 없는 계절). 바늘은 지금 시각을 가리킴 */
function clocktower() {
  const g = new THREE.Group(), stone = '#d8cfbd', ink = '#3a3d4a', hands = [];
  g.add(B(3.8, .7, 3.8, '#8f8a7e'), B(2.6, 7.4, 2.6, stone, 0, .7, 0), B(3, .3, 3, '#5e4230', 0, 5.3, 0), B(3, .3, 3, '#5e4230', 0, 8, 0));
  const roof = mesh(new THREE.ConeGeometry(2.4, 2.8, 4), '#3f6fa8', 0, 9.7, 0); roof.rotation.y = Math.PI / 4; g.add(roof, S(.2, '#f2b632', 0, 11.2, 0));
  g.add(B(.95, 1.7, .2, '#5b4636', 0, .7, 1.32), B(.82, .92, .1, '#5e4230', 0, 3.29, 1.28), lit([[G.box(.6, .7, .14), '#ffd98a', [0, 3.75, 1.3]], [G.box(.34, .34, .34), '#ffe9a8', [0, 11.2, 0]]]));
  warm(g, 0, 3.75, 1.5, 2); warm(g, 0, 11.2, 0, 2.4, .42, '#ffe9a8'); lantern(g, -.9, 2.25, 1.45, '#ffd27a', 1); lantern(g, .9, 2.25, 1.45, '#ffd27a', 1);
  for (let k = 0; k < 4; k++) warm(g, Math.sin(k * Math.PI / 2) * 1.75, 6.65, Math.cos(k * Math.PI / 2) * 1.75, 3.4, .2, '#fff3c4');      // 밤에 환한 시계 판
  for (let k = 0; k < 4; k++) {
    const f = new THREE.Group(); f.rotation.y = k * Math.PI / 2; f.position.y = 6.65; g.add(f);
    const face = mesh(new THREE.CylinderGeometry(1.05, 1.05, .1, 20), '#fffaf0', 0, 0, 1.33); face.rotation.x = Math.PI / 2;
    const rim = mesh(new THREE.TorusGeometry(1.05, .09, 6, 20), '#5e4230', 0, 0, 1.36);
    const h = new THREE.Group(), m = new THREE.Group(); h.position.z = m.position.z = 1.42; h.add(B(.13, .55, .05, ink)); m.add(B(.09, .85, .05, ink));
    f.add(face, rim, h, m, S(.09, ink, 0, 0, 1.44)); hands.push([h, m]);
  }
  return { group: g, r: 2.8, keep: 3.2, update() { const d = new Date(), mi = d.getMinutes() / 60, ho = (d.getHours() % 12 + mi) / 12; for (const [h, m] of hands) { h.rotation.z = -ho * TAU; m.rotation.z = -mi * TAU; } } };
}

/* 탑 크레인 (수학 발명가의 섬) */
function crane() {
  const g = new THREE.Group(), y = '#f2c21a', H = 11, s = .6;
  g.add(B(2.4, .5, 2.4, '#8f8a7e'));
  for (const [x, z] of [[-s, -s], [s, -s], [s, s], [-s, s]]) g.add(beam(V(x, .5, z), V(x, H, z), .09, y));
  for (let k = 0; k < 7; k++) { const a = .5 + k * 1.5, b = a + 1.5, f = k % 2 ? 1 : -1; g.add(beam(V(-s * f, a, s), V(s * f, b, s), .06, y), beam(V(s, a, -s * f), V(s, b, s * f), .06, y), beam(V(-s, a, s * f), V(-s, b, -s * f), .06, y), beam(V(s * f, a, -s), V(-s * f, b, -s), .06, y)); }
  const top = new THREE.Group(); top.position.y = H; g.add(top);
  top.add(B(1.5, 1.2, 1.5, y, 0, 0, 0), lit([[G.box(1, .6, .1), '#ffd98a', [.3, .7, .76]]]), beam(V(0, 1.2, 0), V(0, 3, 0), .1, y));
  const red = lit([[G.box(.3, .3, .3), '#ff5a4a', [0, 3.15, 0]], [G.box(.26, .26, .26), '#ff5a4a', [8.6, 1.52, 0]], [G.box(.26, .26, .26), '#ff5a4a', [-3.4, 1.52, 0]]]); top.add(red);
  const r1 = warm(top, 0, 3.15, 0, 2, .5, '#ff5a4a'), r2 = warm(top, 8.6, 1.52, 0, 1.8, .5, '#ff5a4a');      // 깜박이는 경고등
  top.add(beam(V(-3.4, 1.3, 0), V(8.6, 1.3, 0), .12, y), beam(V(0, 3, 0), V(8.6, 1.3, 0), .05, '#3a3d4a'), beam(V(0, 3, 0), V(-3.4, 1.3, 0), .05, '#3a3d4a'), B(1.6, 1, 1.2, '#6e695f', -3, .2, 0));
  for (let k = 0; k < 6; k++) top.add(beam(V(1 + k * 1.3, 1.3, 0), V(1.65 + k * 1.3, 1.85, 0), .05, y), beam(V(1.65 + k * 1.3, 1.85, 0), V(2.3 + k * 1.3, 1.3, 0), .05, y));
  top.add(beam(V(1.65, 1.85, 0), V(8.15, 1.85, 0), .05, y));
  const load = new THREE.Group(); load.position.set(6.4, 1.3, 0); top.add(load);
  load.add(beam(V(0, 0, 0), V(0, -5, 0), .03, '#2b2536'), B(.3, .3, .3, '#3a3d4a', 0, -5.3, 0));
  for (const [a, b] of [[[-.8, -6.6], [.8, -6.6]], [[-.8, -6.6], [0, -5.4]], [[.8, -6.6], [0, -5.4]]]) load.add(beam(V(a[0], a[1], 0), V(b[0], b[1], 0), .09, '#1f7ae0'));
  return { group: g, r: 1.6, keep: .9, update(t) { red.visible = r1.visible = r2.visible = t % 1.6 < .8; top.rotation.y = Math.sin(step(t, 8) * .25) * 1.1 + .6; load.rotation.z = Math.sin(t * 1.3) * .05; } };
}

export const landmarks = { lighthouse, bigtree, ferris, windmill, snowman, crane, clocktower };
/* 섬 풍경(theme)마다 어울리는 상징물 */
export const LANDMARK_OF = { plaza: 'lighthouse', autumn: 'bigtree', carnival: 'ferris', harvest: 'windmill', snow: 'snowman', steel: 'crane' };
