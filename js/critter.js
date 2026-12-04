/* 수학 섬 여행 — 여행 친구들 (처음에 고르는 캐릭터)
   몸·머리·꼬리를 한 덩어리씩 빚고 털빛을 꼭짓점에 칠합니다. 이름은 ui.js 의 CHARS 에 있습니다. */
import { THREE, TAU, lerp, clamp, mesh, RB, S, V, Mat, mergeVertices } from './kit.js';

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
  thin:  { pts: [[0, 0], [.06, -.4], [.5, -.72], [1.1, -.66], [1.5, -.8], [1.72, -1.08]], r0: .1, r1: .1, grow: .2, taper: .9, wide: 0, flat: 1, tip: .8, stripe: 0, fringe: 0 }
};
export const CRITTERS = {
  squirrel: { fur: '#d9803a', dark: '#a9592a', cream: '#fff0d8', tip: '#f8d39c', back: '#b05f27', inner: '#f3a694', nose: '#4a2a1c', scarf: '#2f6fe0', ear: 'tuft', tail: 'bushy', face: [.38, .7], ring: .92 },
  rabbit:   { fur: '#f1e8dc', dark: '#cdbdae', cream: '#ffffff', tip: '#ffffff', back: '#dccdbd', inner: '#f6b3b0', nose: '#e58a8a', scarf: '#e8593c', ear: 'long', tail: 'pom', face: [.5, .8], ring: 0 },
  cat:      { fur: '#666a80', dark: '#44475a', cream: '#f2f1ee', tip: '#f2f1ee', back: '#4b4e60', inner: '#f0a9a8', nose: '#e58a8a', scarf: '#f2b632', ear: 'tri', tail: 'thin', face: [.5, .75], ring: 0 },
  fox:      { fur: '#e06a2c', dark: '#3b2a26', cream: '#fff4e6', tip: '#ffffff', back: '#c4531d', inner: '#3b2a26', nose: '#2a1c18', scarf: '#2b8a57', ear: 'big', tail: 'fox', face: [.3, .6], ring: 0 },
  bear:     { fur: '#93603c', dark: '#6b4329', cream: '#ecd3aa', tip: '#93603c', back: '#7d4f30', inner: '#6b4329', nose: '#3a2418', scarf: '#b8432f', ear: 'round', tail: 'stub', face: [.62, .86], ring: 0 }
};

const sm = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const P = V(0, 0, 0), D = V(0, 0, 0), C = new THREE.Color();

export function makeCritter(id) {
  const k = CRITTERS[id] || CRITTERS.squirrel;
  const kid = new THREE.Group(); kid.rotation.order = 'YXZ';
  const legs = [], arms = [], eyes = [], head = new THREE.Group(), tail = new THREE.Group(), hatG = new THREE.Group(), nut = new THREE.Group();
  const FUR = new THREE.Color(k.fur), BACK = new THREE.Color(k.back), CREAM = new THREE.Color(k.cream), TIP = new THREE.Color(k.tip), INNER = new THREE.Color(k.inner);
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
  const eyeD = [V(-.45, .13, .88).normalize(), V(.45, .13, .88).normalize()], muz = V(0, -.36, .93).normalize();
  const headFn = (p, d, c) => {
    const mz = sm(.5, 1, d.dot(muz)), ck = Math.exp(-((Math.abs(d.x) - .68) ** 2 + (d.y + .42) ** 2 + (d.z - .45) ** 2) / .1);
    p.x *= 1.06; p.y *= .94; p.addScaledVector(muz, .17 * mz);
    p.x += Math.sign(d.x) * .1 * ck; p.y -= .02 * ck;
    const face = sm(k.face[0], k.face[1], d.z * .55 - d.y * .85), ring = Math.max(sm(.915, .97, d.dot(eyeD[0])), sm(.915, .97, d.dot(eyeD[1])));
    c.lerp(CREAM, Math.max(face, ring * k.ring));
  };
  const surf = (d, s = 1) => { const p = d.clone().multiplyScalar(.6); headFn(p, d, C); return p.multiplyScalar(s); };
  head.position.set(0, 1.72, .14); kid.add(head);
  head.add(sculpt(new THREE.SphereGeometry(.6, 56, 40), headFn));
  const basic = c => new THREE.MeshBasicMaterial({ color: c });
  const nose = S(.07, k.nose, 0, 0, 0, 1.25, .85, .8); nose.position.copy(surf(V(0, -.2, .98).normalize(), .995)); head.add(nose);
  const E = EARS[k.ear];
  eyeD.forEach((d, i) => {
    const sx = i ? 1 : -1;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.118, 14, 12), basic('#1d1410')); eye.position.copy(surf(d, .93)); eye.scale.set(.95, 1.12, .8);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(.036, 8, 6), basic('#ffffff')); glint.position.set(-.035, .042, .085); glint.scale.set(1, 1 / 1.12, 1); eye.add(glint);
    head.add(eye); eyes.push(eye);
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

    kid.add(S(.3, k.fur, sx * .36, .46, -.04, .82, 1.06, 1.2));                              // 넓적다리
    const leg = new THREE.Group(); leg.position.set(sx * .31, .36, .06); leg.add(S(.17, k.dark, 0, -.25, .2, 1, .6, 1.9)); kid.add(leg); legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(sx * .37, 1.08, .18); arm.add(S(.125, k.fur, 0, -.2, .02, 1, 1.9, 1), S(.1, k.dark, 0, -.42, .04)); kid.add(arm); arms.push(arm);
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
  else tail.add(S(.16, k.fur, 0, .12, -.2));

  // 목도리와 손에 든 도토리
  const scarf = mesh(new THREE.TorusGeometry(.3, .11, 10, 24), k.scarf, 0, 1.27, .1); scarf.rotation.x = Math.PI / 2 + .12; kid.add(scarf);
  const tip = RB(.2, .44, .1, k.scarf, .17, .82, .47, .04); tip.rotation.set(-.12, 0, -.16); kid.add(tip);
  nut.add(S(.13, '#e0a04a', 0, 0, 0, 1, 1.2, 1), mesh(new THREE.SphereGeometry(.145, 12, 6, 0, TAU, 0, Math.PI * .5), '#7a4a25', 0, .04, 0));
  nut.position.set(0, .98, .6); nut.visible = false; kid.add(nut);
  kid.traverse(o => { if (o.isMesh) o.receiveShadow = false; });   // 작은 몸에 그림자 얼룩이 지지 않게
  kid.scale.setScalar(1.15);
  return { id, kid, legs, arms, eyes, head, tail, hatG, nut, lean: T && k.tail === 'bushy' ? .1 : 0 };
}
