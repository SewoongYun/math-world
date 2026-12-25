/* 수학 섬 여행 — 여행 친구들(처음에 고르는 캐릭터, CRITTERS)과 섬 주민(FOLK)
   몸·머리·꼬리를 한 덩어리씩 빚고 털빛을 꼭짓점에 칠합니다. 이름은 ui.js 의 CHARS 에 있습니다.
   섬 주민은 고를 수 없는 동물이고, 목도리 대신 하는 일에 맞는 소품을 지닙니다. */
import { THREE, TAU, lerp, clamp, mesh, B, RB, S, Cyl, V, Mat, mergeVertices } from './kit.js';

const EARS = {
  tuft:  { r: .2,  sy: 1.75, taper: .78, flat: .5,  dir: [.52, .82, -.02], rz: .3, tuft: true },
  long:  { r: .17, sy: 3.7,  taper: .5,  flat: .45, dir: [.3, .95, -.05],  rz: .13 },
  tri:   { r: .27, sy: 1.25, taper: .96, flat: .5,  dir: [.56, .8, 0],     rz: .3 },
  big:   { r: .28, sy: 1.75, taper: .96, flat: .5,  dir: [.5, .84, 0],     rz: .26 },
  round: { r: .24, sy: 1,    taper: .1,  flat: .6,  dir: [.7, .7, 0],      rz: .3 }
};
const TAILS = {
  bushy: { pts: [[0, 0], [.08, -.42], [.5, -.74], [1.05, -.74], [1.5, -.68], [1.9, -.76], [2.2, -1], [2.34, -1.3]], r0: .15, r1: .47, grow: .45, taper: .55, wide: .16, flat: .72, tip: .74, stripe: .75, fringe: .7 },
  fox:   { pts: [[0, 0], [-.06, -.5], [.02, -1], [.3, -1.42], [.78, -1.7], [1.2, -1.74]], r0: .16, r1: .4, grow: .4, taper: .6, wide: 0, flat: .9, tip: .68, stripe: .3, fringe: 0 },
  thin:  { pts: [[0, 0], [.06, -.4], [.5, -.72], [1.1, -.66], [1.5, -.8], [1.72, -1.08]], r0: .1, r1: .1, grow: .2, taper: .9, wide: 0, flat: 1, tip: .8, stripe: 0, fringe: 0 },
  ring:  { pts: [[0, 0], [-.04, -.48], [.06, -.94], [.34, -1.3], [.78, -1.5], [1.14, -1.52]], r0: .15, r1: .33, grow: .35, taper: .7, wide: 0, flat: .95, tip: 2, stripe: 0, fringe: 0, bands: 7 }
};
export const CRITTERS = {
  squirrel: { fur: '#d9803a', dark: '#a9592a', cream: '#fff0d8', tip: '#f8d39c', back: '#b05f27', inner: '#f3a694', nose: '#4a2a1c', scarf: '#2f6fe0', ear: 'tuft', tail: 'bushy', face: [.38, .7], ring: .92 },
  rabbit:   { fur: '#f1e8dc', dark: '#cdbdae', cream: '#ffffff', tip: '#ffffff', back: '#dccdbd', inner: '#f6b3b0', nose: '#e58a8a', scarf: '#e8593c', ear: 'long', tail: 'pom', face: [.5, .8], ring: 0 },
  cat:      { fur: '#666a80', dark: '#44475a', cream: '#f2f1ee', tip: '#f2f1ee', back: '#4b4e60', inner: '#f0a9a8', nose: '#e58a8a', scarf: '#f2b632', ear: 'tri', tail: 'thin', face: [.5, .75], ring: 0 },
  fox:      { fur: '#e06a2c', dark: '#3b2a26', cream: '#fff4e6', tip: '#ffffff', back: '#c4531d', inner: '#3b2a26', nose: '#2a1c18', scarf: '#2b8a57', ear: 'big', tail: 'fox', face: [.3, .6], ring: 0 },
  bear:     { fur: '#93603c', dark: '#6b4329', cream: '#ecd3aa', tip: '#93603c', back: '#7d4f30', inner: '#6b4329', nose: '#3a2418', scarf: '#b8432f', ear: 'round', tail: 'stub', face: [.62, .86], ring: 0 }
};

/* 섬 주민 — data/world.js 의 villagers 에서 kind 로 고름 */
export const FOLK = {
  turtle:  { fur: '#86b562', dark: '#5a8a44', cream: '#ece6b0', tip: '#86b562', back: '#5d8f45', inner: '#5a8a44', nose: '#4f7f3c', ear: null, tail: 'stub', face: [.72, .92], ring: 0, shell: '#7a5a34', size: 1.08, props: ['cane'] },
  owl:     { fur: '#8f6d4b', dark: '#d99a2b', cream: '#f3e6c8', tip: '#8f6d4b', back: '#6a4d33', inner: '#6a4d33', nose: '#d99a2b', ear: 'tuft', tail: 'stub', face: [.42, .78], ring: 1, beak: '#e9a832', paw: '#7a5a3c', eyeSize: 1.2, props: ['glasses', 'book'] },
  frog:    { fur: '#63b34e', dark: '#3f8f3c', cream: '#eef4bd', tip: '#63b34e', back: '#4a9a3e', inner: '#3f8f3c', nose: '#3f8f3c', ear: null, tail: 'none', face: [.5, .8], ring: 0, eye: [.42, .5, .74], bulge: .15, eyeSize: 1.25, props: ['bowtie', 'dice'] },
  raccoon: { fur: '#9496a0', dark: '#3a3b45', cream: '#f3f1ea', tip: '#3a3b45', back: '#3a3b45', inner: '#3a3b45', nose: '#26262c', ear: 'round', tail: 'ring', face: [.5, .8], ring: 0, mask: '#3a3b45', props: ['coin'] },
  penguin: { fur: '#2e3a52', dark: '#f08a3c', cream: '#ffffff', tip: '#2e3a52', back: '#232c40', inner: '#232c40', nose: '#f08a3c', ear: null, tail: 'stub', face: [.2, .5], ring: 0, beak: '#f08a3c', paw: '#2e3a52', scarf: '#d1493f', props: ['bobble'] },
  beaver:  { fur: '#8e5d36', dark: '#553722', cream: '#dcbb8c', tip: '#8e5d36', back: '#734a2a', inner: '#553722', nose: '#3a2418', ear: 'round', tail: 'paddle', face: [.6, .86], ring: 0, teeth: true, props: ['hardhat', 'hammer'] },
  /* 과목 섬마다 한 마리씩 */
  lamb:     { fur: '#fbf6ec', dark: '#7d6a62', cream: '#f2d2bd', tip: '#ffffff', back: '#efe6d8', inner: '#f3b3a8', nose: '#7d6a62', scarf: '#5fa9d6', ear: 'round', tail: 'pom', face: [.55, .92], ring: 0, props: ['wool'] },
  duck:     { fur: '#f8d24e', dark: '#f08a3c', cream: '#fff2b8', tip: '#f8d24e', back: '#e8b93a', inner: '#e8b93a', nose: '#f08a3c', scarf: '#3f8fd0', ear: null, tail: 'stub', face: [.2, .5], ring: 0, beak: '#f08a3c', paw: '#e8b93a', props: ['book'] },
  panda:    { fur: '#f8f5ef', dark: '#33303a', cream: '#ffffff', tip: '#33303a', back: '#33303a', inner: '#33303a', nose: '#33303a', scarf: '#57a85a', ear: 'round', tail: 'stub', face: [.5, .8], ring: 0, mask: '#33303a', paw: '#33303a', props: ['bowtie'] },
  hedgehog: { fur: '#ecd6b4', dark: '#6b4f43', cream: '#fff3dc', tip: '#8a6a58', back: '#6b4f43', inner: '#d9a08c', nose: '#3a2a26', scarf: '#d9604a', ear: 'round', tail: 'none', face: [.55, .85], ring: 0, props: ['spines'] },
  fennec:   { fur: '#f0cf92', dark: '#b98a52', cream: '#fff8e8', tip: '#8a6238', back: '#dcb272', inner: '#f3b3a0', nose: '#4a332a', scarf: '#2f9a9a', ear: 'big', tail: 'fox', face: [.45, .75], ring: 0, props: ['goggles'] },
  koala:    { fur: '#a3acbd', dark: '#6d7689', cream: '#eef0f4', tip: '#a3acbd', back: '#8891a4', inner: '#f0d6dc', nose: '#2c2d38', scarf: '#a86fd0', ear: 'round', tail: 'none', face: [.55, .85], ring: 0, props: ['bigear', 'bignose'] },
  parrot:   { fur: '#46b48c', dark: '#2a7f9e', cream: '#ffe39a', tip: '#3f7fd0', back: '#2f8fbf', inner: '#2a7f9e', nose: '#f0703c', scarf: '#e8593c', ear: null, tail: 'stub', face: [.35, .7], ring: 0, beak: '#f0703c', paw: '#2f8fbf', props: ['crest'] },
  mole:     { fur: '#7a666c', dark: '#4e4046', cream: '#d9c4bc', tip: '#7a666c', back: '#66555b', inner: '#4e4046', nose: '#f0909a', scarf: '#f2b632', ear: null, tail: 'stub', face: [.55, .85], ring: 0, paw: '#f0b0a8', props: ['hardhat', 'glasses'] }
};
FOLK.sledder = { ...FOLK.penguin, scarf: '#2f6fe0', props: ['goggles'] };      // 미끄럼 펭귄 (사이클로이드 미끄럼틀에서 같이 타는 친구)

const sm = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const P = V(0, 0, 0), D = V(0, 0, 0), C = new THREE.Color();

export function makeCritter(id) {
  const k = CRITTERS[id] || FOLK[id] || CRITTERS.squirrel;
  const kid = new THREE.Group(); kid.rotation.order = 'YXZ';
  const legs = [], arms = [], eyes = [], head = new THREE.Group(), tail = new THREE.Group(), hatG = new THREE.Group(), nut = new THREE.Group();
  const FUR = new THREE.Color(k.fur), BACK = new THREE.Color(k.back), CREAM = new THREE.Color(k.cream), TIP = new THREE.Color(k.tip), INNER = new THREE.Color(k.inner), MASK = k.mask ? new THREE.Color(k.mask) : null;
  const skin = Mat({ vertexColors: true });
  /* 꼭짓점마다 모양을 빚고 색을 칠함: fn(p 자리, d 가운데에서 본 방향, c 색) */
  function sculpt(geo, fn) {
    geo.deleteAttribute('uv'); geo.deleteAttribute('normal'); geo = mergeVertices(geo, 1e-4);   // 이음매 없이 매끈하게
    const pos = geo.attributes.position, colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      P.fromBufferAttribute(pos, i); D.copy(P).normalize(); C.copy(FUR);
      fn(P, D, C);
      pos.setXYZ(i, P.x, P.y, P.z); colors.set([C.r, C.g, C.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, skin); m.castShadow = true; return m;
  }

  // 몸: 엉덩이가 통통하고 어깨로 갈수록 가는 물방울. 배는 밝은 색
  const prof = new THREE.SplineCurve([[0, 0], [.3, .02], [.5, .2], [.56, .5], [.48, .84], [.35, 1.1], [.2, 1.3], [0, 1.36]].map(q => new THREE.Vector2(q[0], q[1]))).getPoints(24);
  prof.forEach(q => { q.x = Math.max(0, q.x); });
  const body = sculpt(new THREE.LatheGeometry(prof, 26), (p, d, c) => {
    const front = p.z / (Math.hypot(p.x, p.z) + 1e-6);
    p.z *= .93; p.z += .05 * sm(-.2, 1, front) * sm(.1, .5, p.y) * sm(1.2, .7, p.y);
    c.lerp(CREAM, sm(.3, .72, front) * sm(1.24, 1, p.y));
  });
  body.position.set(0, .06, 0); body.rotation.x = .1; kid.add(body);

  // 머리: 주둥이를 살짝 내밀고 볼을 부풀림
  const ed = k.eye || [.45, .13, .88];
  const eyeD = [V(-ed[0], ed[1], ed[2]).normalize(), V(ed[0], ed[1], ed[2]).normalize()], muz = V(0, -.36, .93).normalize();
  const headFn = (p, d, c) => {
    const mz = sm(.5, 1, d.dot(muz)), ck = Math.exp(-((Math.abs(d.x) - .68) ** 2 + (d.y + .42) ** 2 + (d.z - .45) ** 2) / .1);
    p.x *= 1.06; p.y *= .94; p.addScaledVector(muz, .17 * mz);
    p.x += Math.sign(d.x) * .1 * ck; p.y -= .02 * ck;
    if (k.bulge) for (const e of eyeD) p.addScaledVector(e, k.bulge * sm(.84, .98, d.dot(e)));      // 툭 튀어나온 눈두덩 (개구리)
    const face = sm(k.face[0], k.face[1], d.z * .55 - d.y * .85), ring = Math.max(sm(.915, .97, d.dot(eyeD[0])), sm(.915, .97, d.dot(eyeD[1])));
    c.lerp(CREAM, Math.max(face, ring * k.ring));
    if (MASK) c.lerp(MASK, sm(.3, .13, Math.abs(d.y - .1)) * sm(.1, .4, d.z));                    // 눈가의 검은 띠 (너구리)
  };
  const surf = (d, s = 1) => { const p = d.clone().multiplyScalar(.6); headFn(p, d, C); return p.multiplyScalar(s); };
  head.position.set(0, 1.72, .14); kid.add(head);
  head.add(sculpt(new THREE.SphereGeometry(.6, 56, 40), headFn));
  const basic = c => new THREE.MeshBasicMaterial({ color: c });
  if (k.beak) { const bk = mesh(new THREE.ConeGeometry(.13, .3, 6), k.beak); bk.rotation.x = Math.PI / 2; bk.position.copy(surf(V(0, -.22, .98).normalize(), 1.1)); head.add(bk); }
  else { const nose = S(.07, k.nose, 0, 0, 0, 1.25, .85, .8); nose.position.copy(surf(V(0, -.2, .98).normalize(), .995)); head.add(nose); }
  if (k.teeth) { const t = surf(V(0, -.47, .88).normalize(), 1.01); head.add(mesh(new THREE.BoxGeometry(.15, .13, .05), '#ffffff', t.x, t.y, t.z)); }
  const E = k.ear && EARS[k.ear];
  eyeD.forEach((d, i) => {
    const sx = i ? 1 : -1;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.118, 14, 12), basic('#1d1410')); eye.scale.set(.95, 1.12, .8);
    const eyeG = new THREE.Group(); eyeG.position.copy(surf(d, .93)); eyeG.scale.setScalar(k.eyeSize || 1); eyeG.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(.036, 8, 6), basic('#ffffff')); glint.position.set(-.035, .042, .085); glint.scale.set(1, 1 / 1.12, 1); eye.add(glint);
    head.add(eyeG); eyes.push(eye);
    if (E) {
    const ear = sculpt(new THREE.SphereGeometry(E.r, 16, 12), (p, e, c) => {
      const t = (e.y + 1) / 2, q = 1 - E.taper * t * t;
      p.x *= q; p.z *= q * E.flat; p.y *= E.sy;
      if (E.tuft) c.lerp(BACK, sm(.55, .95, e.y));
      c.lerp(INNER, sm(.35, .8, e.z) * sm(-.95, -.4, e.y) * sm(.85, .35, e.y));
    });
    const base = surf(V(sx * E.dir[0], E.dir[1], E.dir[2]).normalize(), .9);
    ear.position.set(base.x + sx * .05, base.y + E.r * E.sy * .62, base.z); ear.rotation.set(-.12, -sx * .2, -sx * E.rz);
    if (E.tuft) ear.add(mesh(new THREE.ConeGeometry(.045, .15, 6), k.back, 0, E.r * E.sy + .03, 0));
    head.add(ear);
    }

    kid.add(S(.3, k.fur, sx * .36, .46, -.04, .82, 1.06, 1.2));                              // 넓적다리
    const leg = new THREE.Group(); leg.position.set(sx * .31, .36, .06); leg.add(S(.17, k.dark, 0, -.25, .2, 1, .6, 1.9)); kid.add(leg); legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(sx * .37, 1.08, .18); arm.add(S(.125, k.fur, 0, -.2, .02, 1, 1.9, 1), S(.1, k.paw || k.dark, 0, -.42, .04)); kid.add(arm); arms.push(arm);
  });
  hatG.position.set(0, .44, 0); head.add(hatG);

  // 꼬리
  tail.position.set(0, .4, -.34); kid.add(tail);
  const T = TAILS[k.tail];
  if (T) {
    const curve = new THREE.CatmullRomCurve3(T.pts.map(q => V(0, q[0], q[1])));
    const NS = 40, NR = 18, tp = [], tcl = [], ti = [], Tn = V(0, 0, 0), N = V(0, 0, 0), X = V(1, 0, 0);
    for (let i = 0; i <= NS; i++) {
      const t = i / NS; curve.getPointAt(t, P); curve.getTangentAt(t, Tn); N.crossVectors(Tn, X).normalize();
      const r = lerp(T.r0, T.r1, sm(0, T.grow, t)) * (t > T.taper ? Math.max(0, Math.cos((t - T.taper) / (1 - T.taper) * Math.PI / 2)) ** .75 : 1);
      for (let j = 0; j < NR; j++) {
        const an = j / NR * TAU, cx = Math.cos(an) * r * (1 + T.wide * sm(.3, .62, t)), cn = Math.sin(an) * r * T.flat;
        tp.push(P.x + cx, P.y + N.y * cn, P.z + N.z * cn);
        C.copy(FUR).lerp(BACK, T.stripe * sm(.1, .9, Math.sin(an)) * sm(.05, .3, t) * (1 - sm(.7, .95, t)));
        if (T.bands) C.lerp(BACK, Math.floor(t * T.bands) % 2 ? .92 : 0);                      // 고리 무늬 (너구리)
        C.lerp(TIP, Math.max(T.fringe * sm(.62, 1, Math.abs(Math.cos(an))) * sm(.1, .4, t), sm(T.tip, T.tip + .12, t)));
        tcl.push(C.r, C.g, C.b);
        if (i < NS) { const q = i * NR + j, q2 = i * NR + (j + 1) % NR; ti.push(q, q2, q + NR, q2, q2 + NR, q + NR); }
      }
    }
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(tcl, 3)); tg.setIndex(ti); tg.computeVertexNormals();
    { // 면이 바깥을 보는지 확인하고, 아니면 뒤집기
      const q0 = (NS >> 1) * NR, n = tg.attributes.normal; curve.getPointAt(.5, P);
      if ((tp[q0 * 3] - P.x) * n.getX(q0) + (tp[q0 * 3 + 1] - P.y) * n.getY(q0) + (tp[q0 * 3 + 2] - P.z) * n.getZ(q0) < 0) { for (let q = 0; q < ti.length; q += 3) { const w = ti[q]; ti[q] = ti[q + 1]; ti[q + 1] = w; } tg.setIndex(ti); tg.computeVertexNormals(); }
    }
    const tm = new THREE.Mesh(tg, skin); tm.castShadow = true; tail.add(tm);
  } else if (k.tail === 'pom') tail.add(S(.24, k.cream, 0, .12, -.24));
  else if (k.tail === 'paddle') { const pt = S(.32, k.dark, 0, .02, -.5, 1, .2, 1.7); pt.rotation.x = .3; tail.add(pt); }      // 넓적한 꼬리 (비버)
  else if (k.tail !== 'none') tail.add(S(.16, k.fur, 0, .12, -.2));

  // 목도리와 손에 든 도토리
  if (k.scarf) {
    const scarf = mesh(new THREE.TorusGeometry(.3, .11, 10, 24), k.scarf, 0, 1.27, .1); scarf.rotation.x = Math.PI / 2 + .12; kid.add(scarf);
    const tip = RB(.2, .44, .1, k.scarf, .17, .82, .47, .04); tip.rotation.set(-.12, 0, -.16); kid.add(tip);
  }
  // 섬 주민의 등딱지와 소품
  if (k.shell) kid.add(S(.64, k.shell, 0, .8, -.2, 1, 1.1, .72), S(.2, '#5e4326', 0, 1.02, -.62, 1, 1, .4), S(.17, '#5e4326', -.3, .62, -.58, 1, 1, .4), S(.17, '#5e4326', .3, .62, -.58, 1, 1, .4));
  const ink = '#2b2536';
  for (const pr of k.props || []) {
    if (pr === 'glasses') {
      eyeD.forEach(d => { const r = mesh(new THREE.TorusGeometry(.2, .028, 6, 16), ink); r.position.copy(surf(d, 1)).addScaledVector(d, .1); r.quaternion.setFromUnitVectors(V(0, 0, 1), d); head.add(r); });
      const b = surf(V(0, .13, 1).normalize(), 1); head.add(mesh(new THREE.BoxGeometry(.2, .045, .045), ink, b.x, b.y, b.z + .1));
    }
    else if (pr === 'hardhat') hatG.add(S(.56, '#f2c21a', 0, 0, 0, 1.06, .66, 1.06), Cyl(.66, .66, .07, '#f2c21a', 0, -.06, .1, 16), B(.12, .1, .7, '#d9a90f', 0, .3, 0));
    else if (pr === 'goggles') {                                                                   // 이마에 올린 물안경
      const band = mesh(new THREE.TorusGeometry(.61, .05, 6, 28), '#2f6fe0', 0, .24, 0); band.rotation.x = Math.PI / 2; head.add(band);
      for (const sx of [-1, 1]) {
        const d = V(sx * .3, .4, .87).normalize(), q = surf(d, 1.03);
        const lens = mesh(new THREE.CylinderGeometry(.15, .15, .1, 14), '#8fd3f4', q.x, q.y, q.z); lens.quaternion.setFromUnitVectors(V(0, 1, 0), d); head.add(lens);
        const rim = mesh(new THREE.TorusGeometry(.15, .035, 6, 16), '#f2b632'); rim.position.copy(q).addScaledVector(d, .05); rim.quaternion.setFromUnitVectors(V(0, 0, 1), d); head.add(rim);
      }
    }
    else if (pr === 'bobble')hatG.add(Cyl(.5, .53, .2, '#f4efe2', 0, -.1, 0, 14), S(.5, '#d1493f', 0, .08, 0, 1, .8, 1), S(.15, '#f4efe2', 0, .52, 0));
    else if (pr === 'cane') arms[1].add(Cyl(.045, .045, 1.2, '#6b4a2f', 0, -1.2, .1, 6), S(.085, '#6b4a2f', 0, 0, .1));
    else if (pr === 'book') arms[0].add(B(.36, .44, .1, '#b8432f', 0, -.74, .14), B(.3, .38, .11, '#f4efe2', .02, -.71, .14));
    else if (pr === 'dice') arms[0].add(RB(.3, .3, .3, '#ffffff', 0, -.74, .16, .05), S(.04, ink, 0, -.59, .31), S(.04, ink, -.08, -.51, .31), S(.04, ink, .08, -.67, .31));
    else if (pr === 'coin') { const c = mesh(new THREE.CylinderGeometry(.2, .2, .06, 14), '#f2b632', 0, -.56, .2); c.rotation.x = Math.PI / 2; arms[0].add(c, S(.07, '#c28a1f', 0, -.56, .235, 1, 1, .3)); }
    else if (pr === 'hammer') arms[1].add(Cyl(.04, .04, .7, '#a06a3c', 0, -.64, .14, 6), B(.36, .16, .16, '#77726a', 0, .04, .14));
    else if (pr === 'spines') {                                                                    // 고슴도치 가시: 머리와 등에 뾰족뾰족
      const cone = (p, d, h, c, to) => { const s = mesh(new THREE.ConeGeometry(.1, h, 5), c); s.position.copy(p).addScaledVector(d, h * .3); s.quaternion.setFromUnitVectors(V(0, 1, 0), d); to.add(s); };
      for (let a = 0; a < 5; a++) for (let i = 0; i < 9; i++) { const el = 1.45 - a * .42, az = Math.PI + (i - 4) * .36 + (a % 2) * .18, d = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize(); if (d.z > .42) continue; cone(surf(d, .96), d, .4, (a + i) % 2 ? k.back : '#8a6a58', head); }
      for (let a = 0; a < 4; a++) for (let i = 0; i < 7; i++) { const az = Math.PI + (i - 3) * .38 + (a % 2) * .19, y = .32 + a * .27, r = [.5, .52, .46, .36][a], d = V(Math.sin(az), .25, Math.cos(az)).normalize(); cone(V(Math.sin(az) * r, y, Math.cos(az) * r), d, .38, (a + i) % 2 ? k.back : '#8a6a58', kid); }
    }
    else if (pr === 'wool') {                                                                      // 양털: 머리와 등에 몽실몽실
      for (const [x, y, z, r] of [[0, .52, .1, .3], [-.32, .46, .04, .25], [.32, .46, .04, .25], [-.5, .2, -.14, .24], [.5, .2, -.14, .24], [0, .4, -.34, .34], [-.3, .1, -.46, .28], [.3, .1, -.46, .28], [0, -.12, -.52, .26]]) head.add(S(r, '#ffffff', x, y, z));
      for (const [x, y, z, r] of [[-.42, .5, -.2, .24], [.42, .5, -.2, .24], [0, .5, -.42, .28], [-.3, .85, -.3, .24], [.3, .85, -.3, .24], [0, 1.02, -.34, .22], [-.28, .22, -.32, .22], [.28, .22, -.32, .22]]) kid.add(S(r, '#ffffff', x, y, z));
    }
    else if (pr === 'bigear') for (const sx of [-1, 1]) { head.add(S(.32, k.fur, sx * .58, .4, -.04, 1, 1, .6), S(.21, k.inner, sx * .6, .4, .1, 1, 1, .5)); }
    else if (pr === 'bignose') head.add(S(.17, k.nose, 0, -.02, .62, .8, 1.15, .6));
    else if (pr === 'crest') for (const [x, h, c] of [[-.1, .42, '#f2c21a'], [0, .56, '#ef6a4a'], [.1, .42, '#f2c21a']]) { const f = mesh(new THREE.ConeGeometry(.09, h, 6), c, x, .72, -.08); f.rotation.z = -x * 2.4; f.rotation.x = -.3; head.add(f); }
    else if (pr === 'bowtie') kid.add(S(.12, '#e8593c', -.14, 1.27, .42, 1.2, .85, .5), S(.12, '#e8593c', .14, 1.27, .42, 1.2, .85, .5), S(.06, '#a5342c', 0, 1.27, .45));
  }
  nut.add(S(.13, '#e0a04a', 0, 0, 0, 1, 1.2, 1), mesh(new THREE.SphereGeometry(.145, 12, 6, 0, TAU, 0, Math.PI * .5), '#7a4a25', 0, .04, 0));
  nut.position.set(0, .98, .6); nut.visible = false; kid.add(nut);
  kid.traverse(o => { if (o.isMesh) o.receiveShadow = false; });   // 작은 몸에 그림자 얼룩이 지지 않게
  kid.scale.setScalar(1.15 * (k.size || 1));
  return { id, kid, legs, arms, eyes, head, tail, hatG, nut, lean: T && k.tail === 'bushy' ? .1 : 0 };
}
