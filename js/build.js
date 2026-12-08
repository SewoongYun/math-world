/* 수학 월드 — 집 짓기 도구
   불 켜진 창 · 문 · 줄무늬 차양 · 도트 간판 · 등불 · 줄 전구 · 굴뚝 연기 · 테두리 두른 지붕 · 옥상 살림살이.
   벽에 붙는 것은 모두 '벽면 묶음' 안에서 만듭니다: face(g, x, z, ry) 가 벽 앞에 묶음을 놓으면,
   그 안에서는 x 가 벽을 따라, y 가 위로, z 가 벽 바깥으로 나갑니다.
   위에서 내려다보는 그림이라 처마·차양 밑은 가려집니다 (깊이 1 에 벽 1.3 쯤). 창과 문은 낮게, 차양과 간판은 높게. */
import { THREE, lerp, M, shade, mesh, B, Cyl, V, gable, canvasTex, Mat, bake, baked, G, glow, board } from './kit.js';
import { TEX } from './tex.js';

export const WINTER = !!(window.GATE && window.GATE.season === 'winter');
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const DARK = '#3a3340', SNOW = '#ffffff';

/* 점을 찍어 그린 한 장짜리 그림 (되풀이하지 않음) */
export function ptex(w, h, draw) {
  const t = canvasTex(w, h, draw);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.anisotropy = 1;
  return t;
}
/* 스스로 빛나는 조각 (그늘에서도 밝음): 전구 · 등불 속 · 창 */
const LIT = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
export function lit(parts) { return new THREE.Mesh(bake(parts), LIT); }
/* 두 점을 잇는 막대 (굽기용 조각) */
const UP = V(0, 1, 0), rq = new THREE.Quaternion(), re = new THREE.Euler(), rd = V(0, 0, 0);
export function rod(a, b, r, color, seg = 5) {
  rd.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = rd.length();
  re.setFromQuaternion(rq.setFromUnitVectors(UP, rd.normalize()));
  return [G.cyl(r, r, len, seg), color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [re.x, re.y, re.z]];
}
export function face(g, x, z, ry = 0, y = 0) { const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = ry; g.add(f); return f; }

/* ── 불 켜진 창 ── 색: [밝음, 가운데, 아래, 창살] */
const PANES = {
  warm: ['#fff6cf', '#ffdc86', '#f6ae52', '#5a3a26'],
  toxic: ['#eaffb0', '#a6f06a', '#48c26a', '#2c3440'],
  cool: ['#effcff', '#b4e6f4', '#74c4de', '#34406b']
};
const paneCache = new Map();
function paneTex(w, h, kind, style) {
  const W8 = Math.max(4, Math.round(w * 8)), H8 = Math.max(4, Math.round(h * 8)), key = [W8, H8, kind, style].join();
  if (paneCache.has(key)) return paneCache.get(key);
  const [hi, mid, lo, bar] = PANES[kind];
  const t = ptex(W8, H8, g => {
    const a = Math.round(H8 * .42), b = H8 - Math.max(2, Math.round(H8 * .24));
    g.fillStyle = mid; g.fillRect(0, 0, W8, H8);
    g.fillStyle = hi; g.fillRect(0, 0, W8, a);
    g.fillStyle = lo; g.fillRect(0, b, W8, H8 - b);
    for (let x = 0; x < W8; x += 2) { g.fillStyle = hi; g.fillRect(x, a, 1, 1); g.fillStyle = lo; g.fillRect(x + 1, b - 1, 1, 1); }
    g.fillStyle = bar;
    if (style === 'shop') {                                                  // 진열창: 선반과 물건
      g.fillRect(0, H8 - 4, W8, 1);
      for (let x = 2, k = 0; x < W8 - 2; x += 4, k++) { const hh = 2 + k % 3; g.fillStyle = ['#e8855a', '#fffaf0', '#c98a3c', '#7fb8e6'][k % 4]; g.fillRect(x, H8 - 4 - hh, 2, hh); }
      g.fillStyle = bar; for (let k = 1; k < 3; k++) g.fillRect(Math.round(W8 * k / 3), 0, 1, H8);
    } else if (style === 'round' || style === 'arch') {                      // 둥근 창 · 위가 둥근 창
      const cx = (W8 - 1) / 2, cy = style === 'round' ? (H8 - 1) / 2 : cx, rr = W8 / 2;
      for (let y = 0; y < (style === 'round' ? H8 : Math.ceil(cy)); y++) for (let x = 0; x < W8; x++) if (Math.hypot(x - cx, (y - cy) * (style === 'round' ? W8 / H8 : 1)) > rr - .2) g.fillRect(x, y, 1, 1);
      g.fillRect(W8 >> 1, 0, 1, H8); if (H8 >= 8) g.fillRect(0, style === 'round' ? H8 >> 1 : Math.round(H8 * .5), W8, 1);
    } else if (style === 'grid') {                                           // 천창: 촘촘한 창살
      for (let x = 7; x < W8; x += 8) g.fillRect(x, 0, 1, H8);
      for (let y = 7; y < H8; y += 8) g.fillRect(0, y, W8, 1);
    } else {
      g.fillRect(W8 >> 1, 0, 1, H8); if (H8 >= 8) g.fillRect(0, a, W8, 1);
      if (style === 'curtain') { g.fillStyle = kind === 'warm' ? '#e8855a' : '#ffffff'; for (let i = 0; i < Math.min(4, H8 >> 1); i++) { g.fillRect(0, i, 3 - i + (W8 > 12 ? 1 : 0), 1); g.fillRect(W8 - (3 - i + (W8 > 12 ? 1 : 0)), i, 4, 1); } }
    }
  });
  paneCache.set(key, t);
  return t;
}
/* o: kind(warm/toxic/cool) · style(curtain/shop/round/arch/grid) · frame/sill 색 · shut(덧문 색) · box(꽃 상자) · z(벽에서 띄우기) · glow(빛 번짐 크기, 0 이면 없음) */
export function litWin(f, x, y, w = 1.4, h = 1.3, o = {}) {
  const kind = o.kind || 'warm', fc = o.frame || '#5e4230', parts = [], k = new THREE.Group();
  k.position.set(x, y, o.z || 0); f.add(k);
  parts.push([G.box(w + .3, h + .3, .14), fc, [0, 0, .04]], [G.box(w + .56, .14, .34), o.sill || shade(fc, .1), [0, -h / 2 - .2, .15]]);
  if (o.shut) for (const s of [-1, 1]) {
    const sx = s * (w / 2 + .37), dk = shade(o.shut, -.14);
    parts.push([G.box(.42, h + .16, .1), o.shut, [sx, 0, .08]], [G.box(.42, .08, .13), dk, [sx, h * .2, .08]], [G.box(.42, .08, .13), dk, [sx, -h * .22, .08]]);
  }
  if (o.box) {
    const bw = w + .4, by = -h / 2 - .44, fl = WINTER ? ['#ffffff', '#d8372f', '#ffffff', '#d8372f'] : ['#ff7a9c', '#ffd84a', '#ffffff', '#ff7a9c'];
    parts.push([G.box(bw, .26, .36), '#8a5a34', [0, by, .27]], [G.box(bw - .1, .12, .3), WINTER ? '#2f6b4a' : '#4f9a45', [0, by + .17, .27]]);
    fl.forEach((c, i) => parts.push([G.ico(.15), c, [-bw / 2 + .22 + i * (bw - .44) / 3, by + .32, .29]]));
  }
  k.add(baked(parts));
  const p = board(w, h, paneTex(w, h, kind, o.style)); p.position.z = .125; k.add(p);
  if (o.glow !== 0) { const s = glow(PANES[kind][1], Math.max(w, h) * (o.glow || 2), o.op || .3); s.position.z = .6; k.add(s); }
  return k;
}

/* ── 문 ── 널문(작은 불빛 창) / steel(연구실 철문) */
const doorCache = new Map();
function doorTex(w, h, color, style) {
  const W8 = Math.round(w * 8), H8 = Math.round(h * 8), key = [W8, H8, color, style].join();
  if (!doorCache.has(key)) doorCache.set(key, ptex(W8, H8, g => {
    g.fillStyle = color; g.fillRect(0, 0, W8, H8);
    if (style === 'steel') {
      g.fillStyle = shade(color, .08); g.fillRect(1, 1, W8 - 2, H8 - 2);
      g.fillStyle = shade(color, -.08); g.fillRect(W8 >> 1, 0, 1, H8); g.fillRect(1, H8 >> 1, W8 - 2, 1);
      for (const cx of [W8 >> 2, W8 - (W8 >> 2) - 1]) { g.fillStyle = '#20242a'; g.fillRect(cx - 2, 4, 5, 5); g.fillStyle = '#a6f06a'; g.fillRect(cx - 1, 5, 3, 3); g.fillStyle = '#eaffb0'; g.fillRect(cx - 1, 5, 1, 1); }
      for (let x = -6; x < W8; x += 4) { g.fillStyle = '#f2c21a'; for (let i = 0; i < 3; i++) g.fillRect(x + i, H8 - 1 - i, 2, 1); }      // 밑동의 노란 빗금
      g.fillStyle = '#c5cbd3'; g.fillRect((W8 >> 1) - 3, (H8 >> 1) + 2, 2, 1); g.fillRect((W8 >> 1) + 2, (H8 >> 1) + 2, 2, 1);
    } else {
      g.fillStyle = shade(color, -.1); for (let x = 3; x < W8 - 1; x += 4) g.fillRect(x, 0, 1, H8);
      g.fillStyle = shade(color, .1); g.fillRect(0, 0, W8, 2); g.fillRect(0, H8 - 2, W8, 2); g.fillRect(0, 0, 1, H8); g.fillRect(W8 - 1, 0, 1, H8);
      if (style !== 'plain') { const x0 = (W8 >> 1) - 3; g.fillStyle = shade(color, -.2); g.fillRect(x0, 3, 6, 6); g.fillStyle = '#ffdc86'; g.fillRect(x0 + 1, 4, 4, 4); g.fillStyle = '#fff6cf'; g.fillRect(x0 + 1, 4, 2, 2); g.fillStyle = shade(color, -.2); g.fillRect(x0 + 3, 4, 1, 4); }
      g.fillStyle = '#ffd84a'; g.fillRect(W8 - 4, Math.round(H8 * .56), 2, 2);
    }
  }));
  return doorCache.get(key);
}
/* o: style · frame(문틀 색) · step(디딤돌 색) · mat(발판 색) */
export function doorway(f, x, w = 1.7, h = 2.7, color = '#5b4636', o = {}) {
  const side = M(shade(color, -.08)), parts = [[G.box(w + .4, h + .2, .16), o.frame || shade(color, -.16), [x, (h + .2) / 2, .02]], [G.box(w + 1, .12, .8), o.step || '#b9b2a4', [x, .06, .44]]];
  if (o.mat) parts.push([G.box(w * .8, .05, .46), o.mat, [x, .14, .5]]);
  f.add(baked(parts));
  f.add(mesh(new THREE.BoxGeometry(w, h, .2), [side, side, side, side, Mat({ map: doorTex(w, h, color, o.style) }), side], x, h / 2, .08));
}

/* ── 줄무늬 차양 ── y 는 벽에 붙는 높이, dep 는 내민 깊이. 앞자락은 들쭉날쭉한 천 */
export function awning(f, x, y, w, dep, c1, c2 = '#fff6e6', o = {}) {
  const a = new THREE.Group(), n = Math.max(2, Math.round(w / .62)), sw = w / n, parts = [];
  a.position.set(x, y, .05); a.rotation.x = o.tilt != null ? o.tilt : .42; f.add(a);
  for (let i = 0; i < n; i++) {
    const cx = -w / 2 + sw * (i + .5), c = i % 2 ? c2 : c1, hh = i % 2 ? .2 : .3;
    parts.push([G.box(sw + .01, .1, dep), c, [cx, 0, dep / 2]], [G.box(sw + .01, hh, .08), shade(c, -.07), [cx, -hh / 2 - .03, dep - .03]]);
  }
  for (const s of [-1, 1]) parts.push([G.box(.07, .07, dep * .96), DARK, [s * (w / 2 - .06), -.09, dep / 2]]);
  if (WINTER && o.snow !== false) parts.push([G.box(w * .8, .07, dep * .5), SNOW, [0, .08, dep * .3]]);
  a.add(baked(parts));
  return a;
}

/* ── 도트 간판 ── */
const PAL = { o: '#b8791a', Y: '#ffd84a', d: '#8a5a1a', c: '#7a4e2b', n: '#e0a04a', N: '#f8cf85', s: '#4f3420', w: '#f4f7f8', g: '#7be06a', G: '#dcffb4', y: '#ffe07a', b: '#9fd0ff', p: '#fffaf0', r: '#ff8f6b', l: '#c8f54a' };
const ICON = {
  coin:  ['..ooooo..', '.oYYYYYo.', 'oYdYdYdYo', 'oYdYdYdYo', 'oYdddddYo', 'oYdYdYdYo', 'oYYdYdYYo', '.oYYYYYo.', '..ooooo..'],
  acorn: ['....s....', '...ccc...', '.ccccccc.', 'ccccccccc', '.nnnnnnn.', '.nNNnnnn.', '.nNnnnnn.', '..nnnnn..', '...nnn...'],
  flask: ['...www...', '...w.w...', '...w.w...', '..w...w..', '..wgggw..', '.wgGgggw.', '.wgggggw.', 'wgggGgggw', 'wwwwwwwww'],
  star:  ['....y....', '....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '..yy.yy..', '.yy...yy.', '.y.....y.'],
  book:  ['.........', 'bbbb.bbbb', 'bpppbpppb', 'bpppbpppb', 'bpppbpppb', 'bpppbpppb', 'bbbbbbbbb', '....b....', '.........'],
  truss: ['....r....', '...r.r...', '..r...r..', '.rrrrrrr.', '.r.r.r.r.', 'r..r.r..r', 'r.r...r.r', 'rr.....rr', 'rrrrrrrrr'],
  home:  ['....r....', '...rrr...', '..rrrrr..', '.rrrrrrr.', 'rrrrrrrrr', '.ppppppp.', '.ppcppyp.', '.ppcpppp.', '.ppcpppp.']
};
const signCache = new Map();
function signTex(icon, bg = '#2b2536') {
  const key = icon + bg;
  if (!signCache.has(key)) signCache.set(key, ptex(15, 13, g => {
    g.fillStyle = '#f2d9a0'; g.fillRect(0, 0, 15, 13); g.fillStyle = bg; g.fillRect(1, 1, 13, 11);
    (ICON[icon] || ICON.home).forEach((row, y) => [...row].forEach((ch, x) => { if (PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(3 + x, 2 + y, 1, 1); } }));
  }));
  return signCache.get(key);
}
/* o: w(너비) · tilt(뒤로 젖힘, 기본 -.3) · ry(돌림) · legs(다리 길이) · bg · color(빛 색) · glow */
export function sign(f, x, y, z, icon, o = {}) {
  const w = o.w || 1.9, h = w * 13 / 15, s = new THREE.Group(), rim = o.rim || '#3a2a20', parts = [[G.box(w + .22, h + .22, .12), rim, [0, 0, -.07]]];
  s.position.set(x, y, z); s.rotation.order = 'YXZ'; s.rotation.y = o.ry || 0; s.rotation.x = o.tilt != null ? o.tilt : -.3; f.add(s);
  if (o.legs) for (const sx of [-1, 1]) parts.push([G.box(.12, o.legs + .1, .12), rim, [sx * (w / 2 - .2), -h / 2 - o.legs / 2, -.07]]);
  s.add(baked(parts));
  s.add(board(w, h, signTex(icon, o.bg)));
  if (o.glow !== 0) { const gl = glow(o.color || '#ffd27a', w * (o.glow || 1.8), .28); gl.position.z = .45; s.add(gl); }
  return s;
}

/* ── 등불 ── hang: 위로 늘어뜨린 줄의 길이 */
export function lantern(g, x, y, z, color = '#ffd27a', s = 1, hang = 0) {
  const L = new THREE.Group(), parts = [[G.box(.36 * s, .1 * s, .36 * s), DARK, [0, .2 * s, 0]], [G.box(.3 * s, .08 * s, .3 * s), DARK, [0, -.2 * s, 0]], [G.box(.14 * s, .1 * s, .14 * s), DARK, [0, .29 * s, 0]]];
  if (hang) parts.push([G.box(.05, hang, .05), DARK, [0, .32 * s + hang / 2, 0]]);
  L.position.set(x, y, z); g.add(L);
  L.add(baked(parts), lit([[G.box(.26 * s, .32 * s, .26 * s), color, [0, 0, 0]]]));
  const gl = glow(color, 2.6 * s, .42); L.add(gl); L.userData.glow = gl;
  return L;
}
/* ── 줄 전구 ── a 에서 b 까지 늘어진 줄에 알록달록한 전구 n 개 */
export function bulbs(g, a, b, n = 7, sag = .5, colors = ['#ffd27a', '#ff8f6b', '#8fe0ff', '#c8f54a']) {
  const pts = [], wire = [], on = [];
  for (let i = 0; i <= n + 1; i++) { const u = i / (n + 1); pts.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * sag, lerp(a[2], b[2], u)]); }
  for (let i = 0; i <= n; i++) wire.push(rod(pts[i], pts[i + 1], .035, DARK, 4));
  for (let i = 1; i <= n; i++) {
    const p = pts[i], c = colors[i % colors.length];
    on.push([G.box(.18, .2, .18), c, [p[0], p[1] - .12, p[2]]]);
    if (i % 2) { const gl = glow(c, 1.25, .34); gl.position.set(p[0], p[1] - .12, p[2]); g.add(gl); }
  }
  g.add(baked(wire), lit(on));
}

/* ── 깃발 장대 ── 장대에 건 세로 깃발 (c1 바탕, c2 무늬). o: y(밑 높이) · h · len · side(깃발이 걸리는 쪽) · ry · lamp(등불 색, false 면 없음) */
export function banner(g, x, z, c1, c2, o = {}) {
  const h = o.h || 3.6, len = o.len || 1.8, sd = o.side || 1, k = new THREE.Group(), cy = h - .32 - len / 2, cx = sd * .58;
  k.position.set(x, o.y || 0, z); k.rotation.y = o.ry || 0; g.add(k);
  const parts = [[G.cyl(.07, .1, h, 6), DARK, [0, h / 2, 0]], [G.cyl(.2, .25, .22, 8), '#8f8a7e', [0, .11, 0]], [G.box(1.15, .08, .08), DARK, [sd * .5, h - .26, 0]], [G.ball(.1, 6, 5), c2, [0, h + .06, 0]],
    [G.box(.84, len, .05), c1, [cx, cy, 0]], [G.box(.84, .15, .07), c2, [cx, cy + len / 2 - .24, 0]], [G.box(.84, .15, .07), c2, [cx, cy - len / 2 + .2, 0]], [G.box(.32, .32, .07), c2, [cx, cy, 0], [0, 0, Math.PI / 4]]];
  if (WINTER) parts.push([G.box(1.15, .08, .14), SNOW, [sd * .5, h - .19, 0]]);
  k.add(baked(parts));
  if (o.lamp !== false) lantern(k, 0, h + .38, 0, o.lamp || '#ffd27a', .95);
  return k;
}
/* ── 아치 문 ── 길 위에 세우는 문: 기둥 둘 + 들보 + 꼭대기 간판 + 줄 전구 + 기둥 등불 */
export function arch(g, x, z, w, h, color, icon, o = {}) {
  const k = new THREE.Group(), parts = [], dk = shade(color, -.18);
  k.position.set(x, 0, z); k.rotation.y = o.ry || 0; g.add(k);
  for (const s of [-1, 1]) {
    parts.push([G.box(.34, h, .34), color, [s * w / 2, h / 2, 0]], [G.box(.58, .3, .58), dk, [s * w / 2, .15, 0]], [G.box(.5, .14, .5), dk, [s * w / 2, h + .07, 0]]);
    parts.push(rod([s * w / 2, h - 1.95, 0], [s * (w / 2 - 1.05), h - .95, 0], .07, dk));
  }
  parts.push([G.box(w + 1.3, .3, .4), color, [0, h - .35, 0]], [G.box(w + .5, .2, .3), dk, [0, h - .95, 0]]);
  if (WINTER) parts.push([G.box(w + 1.3, .12, .46), SNOW, [0, h - .14, 0]]);
  k.add(baked(parts));
  if (icon) sign(k, 0, h + .58, 0, icon, { w: o.sw || 1.4, tilt: 0 });
  bulbs(k, [-w / 2, h - 1.05, .22], [w / 2, h - 1.05, .22], o.n || 7, .5, o.colors);
  for (const s of [-1, 1]) lantern(k, s * w / 2, h + .4, 0, o.lamp || '#ffd27a', 1.1);
  return k;
}

/* ── 굴뚝과 연기 ── 돌려주는 함수에 흐른 시간을 넣으면 연기가 피어오름 */
const BRICK = ptex(8, 8, g => { g.fillStyle = '#d9c4a5'; g.fillRect(0, 0, 8, 8); [['#b5654a', 0, 0, 3, 3], ['#a85840', 4, 0, 4, 3], ['#c0705a', 0, 4, 1, 3], ['#b5654a', 2, 4, 5, 3]].forEach(([c, x, y, w, h]) => { g.fillStyle = c; g.fillRect(x, y, w, h); }); });
const STONE = ptex(8, 8, g => { g.fillStyle = '#6e695f'; g.fillRect(0, 0, 8, 8); [['#a39d90', 0, 0, 4, 3], ['#8f8a7e', 5, 0, 3, 3], ['#b3ad9f', 0, 4, 2, 3], ['#9a9488', 3, 4, 5, 3]].forEach(([c, x, y, w, h]) => { g.fillStyle = c; g.fillRect(x, y, w, h); }); });
const PUFF = new THREE.IcosahedronGeometry(.34, 0), SMOKE = Mat({ color: '#ece8f2' });
export function smoker(c, x, y, z, color) {
  const puffs = [], m0 = color ? Mat({ color }) : SMOKE;
  for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(PUFF, m0); m.scale.setScalar(.01); c.add(m); puffs.push(m); }
  return t => {
    for (let k = 0; k < 4; k++) {
      const m = puffs[k], u = (t * .17 + k / 4) % 1, s = Math.pow(Math.sin(Math.min(1, u * 1.1) * Math.PI), .6) * (.5 + u * 1.15);
      m.position.set(x + Math.sin(u * 5 + k * 1.7) * .16 + u * u * 1.2, y + u * 3.6, z + u * .4); m.scale.setScalar(Math.max(.01, s)); m.rotation.set(u * 2 + k, k, 0);
    }
  };
}
/* o: w, d(굵기) · stone(돌 굴뚝) · smoke(false 면 연기 없음) */
export function chimney(g, x, y, z, h, o = {}) {
  const w = o.w || .9, dp = o.d || w, c = new THREE.Group(), src = o.stone ? STONE : BRICK;
  const mk = rx => { const t = src.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, h); t.needsUpdate = true; return Mat({ map: t }); };
  const a = mk(dp), b = mk(w), cap = M(o.stone ? '#8f8a7e' : '#a85840');
  c.position.set(x, y, z); g.add(c);
  c.add(mesh(new THREE.BoxGeometry(w, h, dp), [a, a, cap, cap, b, b], 0, h / 2, 0));
  c.add(B(w + .26, .18, dp + .26, o.stone ? '#6e695f' : '#7a6a5c', 0, h, 0), Cyl(.2, .26, .34, '#5a4034', 0, h + .18, 0, 6));
  if (WINTER) c.add(B(w + .3, .09, dp + .3, SNOW, 0, h + .18, 0));
  return o.smoke === false ? () => {} : smoker(c, 0, h + .6, 0);
}

/* ── 지붕 ── 기와 + 밝은 테두리(박공널·처마널) + 용마루. 겨울에는 눈이 얹힘 */
const roofR = TEX.roof.clone(); roofR.rotation = Math.PI / 2; roofR.needsUpdate = true;
export const tiles = (color, mk = Mat) => [mk({ color: shade(color, -.12) }), mk({ color, map: roofR })];
export function roofParts(w, h, d, color, o = {}) {
  const trim = o.trim || '#fff1d6', L = Math.hypot(w / 2, h), a = Math.atan2(h, w / 2), T = o.t || .2, parts = [];
  for (const s of [-1, 1]) {
    for (const z of [d / 2 + .03, -d / 2 - .03]) parts.push([G.box(L + .12, T, .2), trim, [s * w / 4, h / 2 + .03, z], [0, 0, -s * a]]);
    parts.push([G.box(.22, T * .8, d + .2), trim, [s * (w / 2 - .03), .03, 0]]);
  }
  parts.push([G.box(T * 1.7, T, d + .34), shade(color, -.2), [0, h, 0]]);
  if (WINTER && o.snow !== false) {
    const r = rng(Math.round(w * 31 + d * 17 + h * 7) + 3), ca = Math.cos(a), sa = Math.sin(a), k1 = Math.min(1, d / 8);
    parts.push([G.box(T * 2.6, .16, d * .98), SNOW, [0, h + .08, 0]]);
    for (const s of [-1, 1]) for (let z = -d / 2 + .15; z < d / 2 - .3;) {
      const cw = Math.min((.7 + r() * 1.3) * k1, d / 2 - .1 - z), len = L * (.14 + r() * .27), t = len / 2;
      parts.push([G.box(len, .1, cw), r() < .2 ? '#e4ecf7' : SNOW, [s * (t * ca + sa * .07), h - t * sa + ca * .07, z + cw / 2], [0, 0, -s * a]]);
      if (r() < .35) { const e = L * (.06 + r() * .08), q = L - e / 2; parts.push([G.box(e, .1, cw * .8), SNOW, [s * (q * ca + sa * .07), h - q * sa + ca * .07, z + cw / 2], [0, 0, -s * a]]); }
      z += cw;
    }
  }
  return parts;
}
/* o: trim(테두리 색) · turn(용마루를 옆으로) · snow(false 면 눈 없음) */
export function roof(w, h, d, color, o = {}) {
  const r = new THREE.Group();
  r.add(gable(w, h, d, tiles(color)), baked(roofParts(w, h, d, color, o)));
  if (o.turn) r.rotation.y = Math.PI / 2;
  return r;
}
/* 지붕 비탈에 낸 창 (ry 로 바라보는 쪽을 정함) */
export function dormer(g, x, y, z, ry, color, o = {}) {
  const D = new THREE.Group(), w = o.w || 1.5;
  D.position.set(x, y, z); D.rotation.y = ry; g.add(D);
  D.add(B(w, 1.1, 1.5, o.wall || '#fff1d6', 0, -.3, -.35));
  const r = roof(w + .5, .75, 1.9, color); r.position.set(0, .8, -.3); D.add(r);
  litWin(D, 0, .28, w - .6, .7, { z: .42, glow: 2.2, frame: o.frame });
  return D;
}

/* 천창: 지붕에 누운 불빛 창 */
export function skylight(g, x, y, z, w, d, kind = 'warm') {
  g.add(B(w + .4, .34, d + .4, '#5a5f66', x, y, z));
  const p = board(w, d, paneTex(w, d, kind, 'grid')); p.rotation.x = -Math.PI / 2; p.position.set(x, y + .36, z); g.add(p);
  const s = glow(PANES[kind][1], Math.max(w, d) * 1.7, .3); s.position.set(x, y + .9, z); g.add(s);
}

/* ── 벽 ── tex(너비, 높이) 로 벽 크기에 맞는 그림을 그려 입힌 상자 */
export function wallBox(w, h, d, tex, cap) {
  const f = Mat({ map: tex(w, h) }), s = Mat({ map: tex(d, h) }), p = M(cap);
  return mesh(new THREE.BoxGeometry(w, h, d), [s, s, p, p, f, f], 0, h / 2, 0);
}
/* 통나무 벽: 한 줄 4px, 밑동은 돌 */
export function logTex(w, h) {
  const W8 = Math.round(w * 8), H8 = Math.round(h * 8), r = rng(W8 * 3 + H8);
  return ptex(W8, H8, g => {
    for (let y = H8 - 8, i = 0; y > -4; y -= 4, i++) {
      g.fillStyle = ['#c98a52', '#c08048', '#d1935a'][i % 3]; g.fillRect(0, y, W8, 4);
      g.fillStyle = '#e3aa70'; g.fillRect(0, y, W8, 1); g.fillStyle = '#8f5a30'; g.fillRect(0, y + 3, W8, 1);
      g.fillStyle = '#9a6238'; for (let k = 0; k < W8 / 13; k++) g.fillRect(r() * W8 | 0, y + 1 + (r() * 2 | 0), 2, 1);
    }
    for (let x = -3; x < W8; x += 6) { g.fillStyle = ['#a39d90', '#8f8a7e', '#b3ad9f'][r() * 3 | 0]; g.fillRect(x + ((x / 6) & 1 ? 2 : 0), H8 - 4, 5, 4); }
    g.fillStyle = '#6e695f'; g.fillRect(0, H8 - 5, W8, 1); g.fillRect(0, H8 - 1, W8, 1);
  });
}
/* 연구실 철판 벽: 이음매·못·색 띠·물때 */
export const panelTex = color => (w, h) => {
  const W8 = Math.round(w * 8), H8 = Math.round(h * 8), r = rng(W8 * 5 + H8), b0 = Math.round((h - 4.25) * 8), b1 = Math.round((h - 3.7) * 8);
  return ptex(W8, H8, g => {
    g.fillStyle = '#d9dde3'; g.fillRect(0, 0, W8, H8);
    for (let i = 0; i < W8 * H8 / 30; i++) { g.fillStyle = r() < .5 ? '#cfd4db' : '#e6e9ed'; g.fillRect(r() * W8 | 0, r() * H8 | 0, 1, 1); }
    for (let x = 0; x < W8; x += 12) { g.fillStyle = '#aab0b9'; g.fillRect(x, 0, 1, H8); g.fillStyle = '#eef1f4'; g.fillRect(x + 1, 0, 1, H8); g.fillStyle = '#8b9097'; g.fillRect(x + 3, b1 + 3, 1, 1); g.fillRect(x + 3, H8 - 7, 1, 1); }
    g.fillStyle = '#aab0b9'; g.fillRect(0, Math.round(H8 * .62), W8, 1);
    g.fillStyle = color; g.fillRect(0, b0, W8, b1 - b0); g.fillStyle = shade(color, -.16); g.fillRect(0, b1 - 1, W8, 1); g.fillStyle = shade(color, .14); g.fillRect(0, b0, W8, 1);
    for (let k = 0; k < W8 / 5; k++) { g.fillStyle = 'rgba(96,106,118,.3)'; g.fillRect(r() * W8 | 0, b1, 1, 2 + (r() * 6 | 0)); }
    g.fillStyle = '#8b9097'; g.fillRect(0, H8 - 4, W8, 4); g.fillStyle = '#70767e'; g.fillRect(0, H8 - 5, W8, 1);
    for (let x = 1; x < W8; x += 9) { g.fillStyle = '#a2a8b0'; g.fillRect(x, H8 - 3, 4, 1); }
  });
};
/* 연구실 옥상 바닥: 이음매·얼룩, 천창 둘레의 노란 점선, 뚜껑문 (겨울에는 구석에 눈). 위쪽이 건물 뒤 */
export function labRoofTex(w, d, sky, hatch) {
  const W8 = Math.round(w * 8), H8 = Math.round(d * 8), r = rng(W8 * 11 + H8), X = x => Math.round((x + w / 2) * 8), Z = z => Math.round((z + d / 2) * 8);
  return ptex(W8, H8, g => {
    g.fillStyle = '#70767e'; g.fillRect(0, 0, W8, H8);
    for (let i = 0; i < W8 * H8 / 14; i++) { g.fillStyle = r() < .5 ? '#69707a' : '#7a8089'; g.fillRect(r() * W8 | 0, r() * H8 | 0, 1, 1); }
    g.fillStyle = '#62686f'; for (let x = 15; x < W8; x += 16) g.fillRect(x, 0, 1, H8); for (let y = 15; y < H8; y += 16) g.fillRect(0, y, W8, 1);
    for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(40,46,54,.22)'; g.fillRect(r() * W8 | 0, r() * H8 | 0, 3 + (r() * 6 | 0), 2 + (r() * 3 | 0)); }
    const [x0, z0, x1, z1] = [X(sky[0]) - 3, Z(sky[1]) - 3, X(sky[2]) + 2, Z(sky[3]) + 2];
    for (let x = x0; x <= x1; x++) { g.fillStyle = ((x - x0) >> 1) & 1 ? '#26242e' : '#f2c21a'; g.fillRect(x, z0, 1, 1); g.fillRect(x, z1, 1, 1); }
    for (let y = z0; y <= z1; y++) { g.fillStyle = ((y - z0) >> 1) & 1 ? '#26242e' : '#f2c21a'; g.fillRect(x0, y, 1, 1); g.fillRect(x1, y, 1, 1); }
    const hx = X(hatch[0]) - 5, hz = Z(hatch[1]) - 5;
    g.fillStyle = '#4a525c'; g.fillRect(hx, hz, 11, 11); g.fillStyle = '#8b9097'; g.fillRect(hx + 1, hz + 1, 9, 9); g.fillStyle = '#aab0b9'; g.fillRect(hx + 1, hz + 1, 9, 1); g.fillStyle = '#f2c21a'; g.fillRect(hx + 4, hz + 7, 3, 1);
    if (WINTER) for (let k = 0; k < 34; k++) { const e = r() < .7, x = e ? (r() < .5 ? r() * 5 : W8 - 1 - r() * 5) : r() * W8, y = e ? r() * H8 : r() * 6; g.fillStyle = r() < .3 ? '#e4ecf7' : '#ffffff'; g.fillRect(x | 0, y | 0, 2 + (r() * 4 | 0), 1 + (r() * 3 | 0)); }
  });
}
/* 둥근 탑의 회벽: 돌 밑동, 벽돌이 드러난 자리, 위에는 색 띠 (세 번 되풀이해 한 바퀴) */
export function roundTex(color) {
  const r = rng(41), t = ptex(72, 34, g => {
    g.fillStyle = '#f1ece0'; g.fillRect(0, 0, 72, 34);
    for (let i = 0; i < 90; i++) { g.fillStyle = r() < .5 ? '#e4dcc8' : '#fbf7ee'; g.fillRect(r() * 72 | 0, r() * 34 | 0, 1, 1); }
    for (let k = 0; k < 3; k++) { const x0 = 6 + k * 24 + (r() * 8 | 0), y0 = 9 + (r() * 9 | 0); for (let j = 0; j < 2; j++) for (let i = 0; i < 2 + j; i++) { g.fillStyle = ['#c98a6a', '#b8775a', '#d49a7a'][(i + j + k) % 3]; g.fillRect(x0 + i * 4 - j * 2, y0 + j * 3, 3, 2); } }
    for (let row = 0; row < 2; row++) for (let x = row ? -3 : 0; x < 72; x += 6) { g.fillStyle = ['#a39d90', '#8f8a7e', '#b3ad9f'][r() * 3 | 0]; g.fillRect(x, 26 + row * 4, 5, 3); }
    g.fillStyle = '#6e695f'; g.fillRect(0, 25, 72, 1); g.fillRect(0, 29, 72, 1); g.fillRect(0, 33, 72, 1);
    g.fillStyle = shade(color, -.04); g.fillRect(0, 0, 72, 3); g.fillStyle = shade(color, -.2); g.fillRect(0, 3, 72, 1);
    g.fillStyle = '#d8cfbc'; for (let x = 0; x < 72; x += 4) g.fillRect(x, 4, 2, 1);
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1);
  return t;
}

/* ── 살림살이 (굽기용 조각을 parts 에 더함) ── */
/* 장작더미: axis 쪽으로 나이테가 보임 */
export function woodpile(parts, x, y, z, n = 4, rows = 3, axis = 'z') {
  for (let row = 0; row < rows; row++) for (let i = 0; i < n - (row % 2); i++) {
    const o = (i - (n - 1 - (row % 2)) / 2) * .36, yy = y + .18 + row * .3, c = ['#9a6238', '#8a5a34', '#a8703f'][(i + row) % 3];
    if (axis === 'z') parts.push([G.cyl(.17, .17, .9, 6), c, [x + o, yy, z], [Math.PI / 2, 0, 0]], [G.cyl(.11, .11, .03, 6), '#e8c690', [x + o, yy, z + .46], [Math.PI / 2, 0, 0]]);
    else parts.push([G.cyl(.17, .17, .9, 6), c, [x, yy, z + o], [0, 0, Math.PI / 2]], [G.cyl(.11, .11, .03, 6), '#e8c690', [x + .46, yy, z + o], [0, 0, Math.PI / 2]]);
  }
  if (WINTER) parts.push(axis === 'z' ? [G.box(n * .36, .08, .7), SNOW, [x, y + rows * .3 + .1, z]] : [G.box(.7, .08, n * .36), SNOW, [x, y + rows * .3 + .1, z]]);
}
/* 화분에 심은 떨기나무 */
export function planter(parts, x, y, z, s = 1, bush = '#3f8a55') {
  parts.push([G.box(.62 * s, .46 * s, .62 * s), '#b5654a', [x, y + .23 * s, z]], [G.box(.72 * s, .1 * s, .72 * s), '#c97a5c', [x, y + .46 * s, z]],
    [G.ico(.42 * s), bush, [x, y + .84 * s, z]], [G.ico(.27 * s), shade(bush, .1), [x + .16 * s, y + 1.12 * s, z - .08 * s]]);
  if (WINTER) parts.push([G.box(.4 * s, .08 * s, .4 * s), SNOW, [x, y + 1.22 * s, z]]);
}
const RUSTS = ['#7d4f33', '#a8703f', '#c08a52'];
/* 실외기: 낡은 만큼(rusty 0~1) 녹물이 흐름 */
export function acUnit(g, x, y, z, ry = 0, rusty = .5) {
  const u = new THREE.Group(), r = rng(Math.abs(Math.round(x * 97 + z * 31)) + 11), parts = [];
  u.position.set(x, y, z); u.rotation.y = ry; g.add(u);
  parts.push([G.box(1.3, .86, .62), '#d3dae0', [0, .53, 0]], [G.box(1.36, .08, .68), '#aab3bc', [0, .98, 0]], [G.box(.14, .1, .6), '#5a5f66', [-.45, .05, 0]], [G.box(.14, .1, .6), '#5a5f66', [.45, .05, 0]]);
  parts.push([G.cyl(.34, .34, .05, 10), '#4a525c', [-.22, .53, .31], [Math.PI / 2, 0, 0]], [G.cyl(.1, .1, .07, 6), '#aab3bc', [-.22, .53, .32], [Math.PI / 2, 0, 0]]);
  for (let i = 0; i < 3; i++) parts.push([G.box(.36, .05, .04), '#8b9097', [.4, .36 + i * .16, .32]]);
  for (let i = 0; i < Math.round(rusty * 7); i++) { const l = .15 + r() * .45; parts.push([G.box(.09 + r() * .14, l, .03), RUSTS[i % 3], [(r() - .5) * 1.15, .94 - l / 2 - r() * .2, .322]]); }
  if (rusty > .5) parts.push([G.box(1.32, .1, .64), RUSTS[0], [0, .15, 0]]);
  if (WINTER) parts.push([G.box(1.1, .08, .5), SNOW, [0, 1.06, 0]]);
  u.add(baked(parts));
  return u;
}
/* 다리 달린 물탱크. o: color · band · lid · r · h · legs · rust */
export function tank(g, x, y, z, o = {}) {
  const t = new THREE.Group(), c = o.color || '#a8703f', R = o.r || .95, H = o.h || 1.5, L = o.legs || 1, q = R * .62, parts = [], r = rng(57);
  t.position.set(x, y, z); g.add(t);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) parts.push([G.box(.12, L, .12), '#5a5f66', [sx * q, L / 2, sz * q]]);
  parts.push(rod([-q, L * .15, q], [q, L * .9, q], .04, '#5a5f66'), rod([q, L * .15, q], [-q, L * .9, q], .04, '#5a5f66'));
  parts.push([G.cyl(R, R, H, 12), c, [0, L + H / 2, 0]], [G.cyl(R + .04, R + .04, .1, 12), shade(c, -.2), [0, L + H * .26, 0]], [G.cyl(R + .04, R + .04, .14, 12), o.band || shade(c, -.2), [0, L + H * .76, 0]], [G.cone(R + .16, .6, 12), o.lid || '#5a5f66', [0, L + H + .3, 0]]);
  if (o.rust) for (let i = 0; i < 7; i++) { const a = -1 + r() * 2.6, l = .25 + r() * .7; parts.push([G.box(.13 + r() * .1, l, .05), RUSTS[i % 3], [Math.sin(a) * (R + .01), L + H * .74 - l / 2, Math.cos(a) * (R + .01)], [0, a, 0]]); }
  if (WINTER) parts.push([G.cone(R * .72, .3, 12), SNOW, [0, L + H + .5, 0]]);
  t.add(baked(parts));
  return t;
}
