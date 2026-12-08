/* 수학 월드 — 만들기 도구 (상자·기둥·글자판) */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE, RoundedBoxGeometry, mergeVertices };

export const TAU = Math.PI * 2;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const FONT = '"Pretendard Variable", Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
export const SERIF = '"Noto Serif KR", "Nanum Myeongjo", Batang, serif';
export const INK = '#3d2f2e';

/* 늘 같은 섬이 나오도록, 정해진 씨앗으로 뽑는 난수 */
export function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ── 재질·도형 ──
   빛을 세 단계로만 나누는 재질 (픽셀 아트처럼 면이 또렷하게 갈림) */
const GRAD = new THREE.DataTexture(new Uint8Array([105, 105, 105, 255, 180, 180, 180, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true;
export const Mat = o => new THREE.MeshToonMaterial({ gradientMap: GRAD, ...o });
const mats = new Map();
export function M(color, extra) {
  if (color && color.isMaterial) return color;
  if (extra) return Mat({ color, ...extra });
  const k = String(color);
  let m = mats.get(k);
  if (!m) { m = Mat({ color }); mats.set(k, m); }
  return m;
}
export function shade(color, dl) { const c = new THREE.Color(color); c.offsetHSL(0, 0, dl); return '#' + c.getHexString(); }
export function mesh(geo, color, x = 0, y = 0, z = 0, extra) {
  const m = new THREE.Mesh(geo, Array.isArray(color) ? color : M(color, extra));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}
/* 상자: y 는 바닥 높이 */
export const B = (w, h, d, color, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z);
/* 모서리가 둥근 상자 (장난감 느낌): y 는 바닥 높이 */
export const RB = (w, h, d, color, x = 0, y = 0, z = 0, r = .3) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), color, x, y + h / 2, z);
/* 공: 늘이거나 눌러서 씀 */
export function S(r, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { const m = mesh(new THREE.SphereGeometry(r, 18, 14), color, x, y, z); m.scale.set(sx, sy, sz); return m; }
/* 기둥: y 는 바닥 높이 */
export const Cyl = (rt, rb, h, color, x = 0, y = 0, z = 0, seg = 12) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y + h / 2, z);
/* 두 점을 잇는 막대 */
const UP = new THREE.Vector3(0, 1, 0);
export function beam(a, b, r, color) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const m = mesh(new THREE.CylinderGeometry(r, r, len, 6), color);
  m.position.copy(a).addScaledVector(d, .5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
/* 박공지붕(삼각기둥): 용마루가 앞뒤(z) 방향 */
export function gable(w, h, d, color) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  return mesh(geo, color);
}
export function oak(s = 1, crown = '#5fb84f') {
  const g = new THREE.Group();
  g.add(Cyl(.24 * s, .32 * s, 1.7 * s, '#7a5a3c', 0, 0, 0, 6));
  g.add(mesh(new THREE.IcosahedronGeometry(1.55 * s, 0), crown, 0, 2.7 * s, 0));
  return g;
}

/* ── 여러 조각을 한 덩어리로 굽기 (같은 소품을 수십 개 놓을 때) ──
   parts: [도형, 색, [x, y, z], [rx, ry, rz], 크기] … 색은 꼭짓점에 칠해짐 */
export const VC = Mat({ vertexColors: true });
export const VCF = Mat({ vertexColors: true, flatShading: true });
const bm = new THREE.Matrix4(), bq = new THREE.Quaternion(), be = new THREE.Euler(), bc = new THREE.Color();
export function paint(geo, color) {                     // 색은 '#hex' 또는 (x, y, z) => '#hex'
  const pos = geo.attributes.position, arr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { bc.set(typeof color === 'function' ? color(pos.getX(i), pos.getY(i), pos.getZ(i)) : color); arr[i * 3] = bc.r; arr[i * 3 + 1] = bc.g; arr[i * 3 + 2] = bc.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}
export function bake(parts, keepUv) {
  return mergeGeometries(parts.map(([geo, color, p = [0, 0, 0], r = [0, 0, 0], sc = 1]) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!keepUv) g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals();
    paint(g, color);
    const k = typeof sc === 'number' ? [sc, sc, sc] : sc;
    bm.compose(V(p[0], p[1], p[2]), bq.setFromEuler(be.set(r[0], r[1], r[2])), V(k[0], k[1], k[2])); g.applyMatrix4(bm);
    return g;
  }));
}
export function baked(parts, flat) { const m = new THREE.Mesh(bake(parts), flat ? VCF : VC); m.castShadow = true; m.receiveShadow = true; return m; }
/* 도형 줄임말 (굽기용) */
export const G = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  cyl: (rt, rb, h, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg),
  cone: (r, h, seg = 8) => new THREE.ConeGeometry(r, h, seg),
  ball: (r, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h),
  ico: (r, d = 0) => new THREE.IcosahedronGeometry(r, d),
  dome: (r, seg = 14) => new THREE.SphereGeometry(r, seg, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  torus: (r, t, seg = 28) => new THREE.TorusGeometry(r, t, 6, seg)
};

/* ── 글자 ── */
export function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData = { c, g };
  return t;
}
export function redraw(tex, draw) {
  const { c, g } = tex.userData;
  g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height); tex.needsUpdate = true;
}
/* 낱말 단위로 줄 바꾸기 (낱말이 너무 길면 글자 단위) */
export function wrap(g, text, maxW) {
  const lines = []; let line = '';
  for (const word of String(text).split(' ')) {
    const tryLine = line ? line + ' ' + word : word;
    if (g.measureText(tryLine).width <= maxW) { line = tryLine; continue; }
    if (line) lines.push(line);
    line = '';
    let rest = word;
    while (g.measureText(rest).width > maxW) {
      let i = rest.length - 1;
      while (i > 1 && g.measureText(rest.slice(0, i)).width > maxW) i--;
      lines.push(rest.slice(0, i)); rest = rest.slice(i);
    }
    line = rest;
  }
  if (line) lines.push(line);
  return lines;
}
/* 분수가 든 글을 캔버스에 쓰기: {분자/분모} 와 1/6 을 세로 분수로. y 는 줄의 가운데 높이 */
function layoutMath(g, text) {
  const font = g.font, fs = parseFloat((font.match(/([\d.]+)px/) || [0, 20])[1]), small = font.replace(/[\d.]+px/, (fs * .74).toFixed(1) + 'px');
  const parts = window.UI.mathParts(text).map(p => {
    if (typeof p === 'string') return { t: p, w: g.measureText(p).width, pad: 0 };
    g.font = small; const w = Math.max(g.measureText(p.n).width, g.measureText(p.d).width) + fs * .3; g.font = font;
    return { n: p.n, d: p.d, w, pad: fs * .14 };
  });
  return { parts, fs, font, small, w: parts.reduce((a, p) => a + p.w + p.pad * 2, 0) };
}
export const mathWidth = (g, text) => layoutMath(g, text).w;
export function mathText(g, text, x, y, align = 'left') {
  const L = layoutMath(g, text), a0 = g.textAlign, b0 = g.textBaseline;
  let cx = align === 'right' ? x - L.w : align === 'center' ? x - L.w / 2 : x;
  g.textBaseline = 'middle';
  for (const p of L.parts) {
    if (p.t != null) { g.textAlign = 'left'; g.fillText(p.t, cx, y); cx += p.w; continue; }
    cx += p.pad; g.font = L.small; g.textAlign = 'center';
    g.fillText(p.n, cx + p.w / 2, y - L.fs * .44); g.fillText(p.d, cx + p.w / 2, y + L.fs * .48);
    g.fillRect(cx, y - L.fs * .04, p.w, Math.max(1.5, L.fs * .07));
    g.font = L.font; cx += p.w + p.pad;
  }
  g.textAlign = a0; g.textBaseline = b0;
  return L.w;
}
/* 이름표: 저해상도 화면에서는 3D 안의 글자가 뭉개지므로, 자리만 잡아 두고 world.js 가 화면 위에 또렷한 글자로 띄움 */
function anchor(html) { const o = new THREE.Object3D(); o.userData.html = html; o.userData.base = [1, 1]; return o; }
export const label = (title, sub, color = INK) => anchor({ kind: 'plate', title, sub, color });
export const tag = (lines, color = '#6d5dfc') => anchor({ kind: 'tag', lines, color });
/* 불빛 번짐: 등불 둘레에 겹쳐 그리는 둥근 빛 (낮은 해상도에서 점묘로 번져 보임) */
let glowTex = null;
export const LIGHT = { k: 1, list: [], lite: false };      // lite: 「가볍게 보기」— 번지는 불빛을 끔            // k: 지금의 불빛 세기 (낮 1, 밤에는 더 밝게). world.js 가 바꿈
export function glow(color, size = 3, opacity = .5) {
  if (!glowTex) glowTex = canvasTex(32, 32, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.42)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); s.raycast = () => {};
  s.material.userData.base = opacity; LIGHT.list.push(s.material);
  return s;
}
/* 밤에만 보이는 빛 (등대의 빛줄기 같은 것) — 재질을 넘기면 낮에는 0, 밤에는 base 까지 밝아짐 */
export function nightOnly(mat, base) { mat.transparent = true; mat.opacity = 0; mat.userData.base = base; mat.userData.night = true; LIGHT.list.push(mat); return mat; }
/* 점을 찍어 만든 되풀이 무늬 (바닥·바다) */
export function pixelTex(size, draw) {
  const t = canvasTex(size, size, draw);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 1;
  return t;
}
/* 세워 둔 판 (빛과 상관없이 또렷하게 보임) */
export function board(w, h, tex) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  return m;
}
