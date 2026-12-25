/* 하늘 지도의 그림 — 떠 있는 섬, 건물과 체험물, 상징물을 도트로 그립니다 (그림 파일 없음)
   땅의 자리 (x, y) 와 높이 z 를 2:1 비스듬한 화면에 찍습니다. x 는 오른쪽 아래, y 는 왼쪽 아래로 자랍니다.
   섬 하나 = 그림 한 장(can) + 밤에 빛나는 점(glow) + 움직이는 것(lives). 화면에 놓고 움직이는 일은 sky.js 가 합니다.
   장소의 모양은 data/world.js 의 kind 로, 땅의 모양은 섬 id(없으면 theme)로 고릅니다. */
import skyplace from './skyplace.js';
const { pencil, sheet, dk, lt, hash, noise, mix, FOL } = window.ISO, { D } = window.SKYDECO, TAU = Math.PI * 2;
const INK = '#2f2b2a', CR = '#fbf3df', WOOD = '#8a5f45', DARK = '#5a3b32', RED = '#d65442', TEAL = '#4e8f98', GOLD = '#e8b84a', STONE = '#dccda9';
const R = Math.round;

/* ── 빠른 도화지: 점을 배열에 바로 찍음 (섬 한 장에 수십만 점) ── */
const CC = new Map();
const col = c => {
  let v = CC.get(c); if (v !== undefined) return v;
  if (c[0] === '#') { const n = parseInt(c.slice(1), 16); v = (0xff000000 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16 & 255) >>> 0; }
  else { const m = c.match(/[\d.]+/g).map(Number); v = ((m.length > 3 ? R(m[3] * 255) : 255) << 24 | m[2] << 16 | m[1] << 8 | m[0]) >>> 0; }
  CC.set(c, v); return v;
};
class Buf {
  constructor(w, h) { this.w = w; this.h = h; this.img = new ImageData(w, h); this.d = new Uint32Array(this.img.data.buffer); this.c = 0; this.fresh(); }
  fresh() { this.x0 = this.w; this.y0 = this.h; this.x1 = this.y1 = -1; }
  set fillStyle(c) { this.c = col(c); }
  fillRect(x, y, w, h) {
    x = R(x); y = R(y); const X = Math.min(this.w, x + w), Y = Math.min(this.h, y + h), c = this.c, d = this.d; if (x < 0) x = 0; if (y < 0) y = 0; if (X <= x || Y <= y) return;
    if (x < this.x0) this.x0 = x; if (y < this.y0) this.y0 = y; if (X - 1 > this.x1) this.x1 = X - 1; if (Y - 1 > this.y1) this.y1 = Y - 1;
    const a = c >>> 24;
    for (let j = y; j < Y; j++) for (let i = j * this.w + x, e = i + X - x; i < e; i++) d[i] = a === 255 ? c : over(d[i], c, a);
  }
  clearRect() {} drawImage() {}
  canvas() { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; c.getContext('2d').putImageData(this.img, 0, 0); return c; }
}
const over = (b, c, a) => { if (!(b >>> 24)) return c; const k = a / 255, f = s => (b >> s & 255) + ((c >> s & 255) - (b >> s & 255)) * k; return (0xff000000 | f(16) << 16 | f(8) << 8 | f(0)) >>> 0; };
/* 낱낱의 물건을 윤곽선을 둘러 섬 그림에 얹음. 뒤에 있던 불빛은 가려짐 */
function stamp(s, gs, to, gt, sel, occ, oid) {
  const w = s.w, h = s.h, a = s.d, b = to.d, ik = col(INK), ir = ik & 255, ig = ik >> 8 & 255, ib = ik >> 16 & 255;
  const X0 = Math.max(0, s.x0 - 1), X1 = Math.min(w - 1, s.x1 + 1), Y0 = Math.max(0, s.y0 - 1), Y1 = Math.min(h - 1, s.y1 + 1);
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
    const i = y * w + x, c = a[i], al = c >>> 24;
    if (al) { b[i] = al === 255 ? c : over(b[i], c, al); if (al === 255) { gt.d[i] = gs.d[i]; if (occ) occ[i] = oid; } continue; }
    if (!sel) continue;
    let n = 0, r = 0, g = 0, l = 0;
    const add = j => { const q = a[j]; if (q >>> 24 === 255) { r += q & 255; g += q >> 8 & 255; l += q >> 16 & 255; n++; } };
    if (x) add(i - 1); if (x < w - 1) add(i + 1); if (y) add(i - w); if (y < h - 1) add(i + w);
    if (n) { b[i] = (0xff000000 | (ib + (l / n - ib) * sel) << 16 | (ig + (g / n - ig) * sel) << 8 | (ir + (r / n - ir) * sel)) >>> 0; gt.d[i] = 0; if (occ) occ[i] = oid; }
  }
  for (const q of [s, gs]) { if (q.x1 >= 0) for (let y = Math.max(0, q.y0); y <= q.y1; y++) q.d.fill(0, y * w + q.x0, y * w + q.x1 + 1); q.fresh(); }
}

/* ── 땅빛 ── */
const grass = F => (x, y) => { const k = noise(x / 9, y / 9, 7) * .8 + hash(x / 2 | 0, y | 0, 3) * .34; return k > .84 ? F[0] : k > .5 ? F[1] : k > .26 ? mix(F[1], F[2], .5) : F[2]; };
const flag = c => { const a = dk(c, .14), b = lt(c, .16), e = dk(c, .06); return (x, y) => { const r = y / 12 | 0, o = r % 2 * 7; if (y % 12 < 1 || (x + o) % 14 < 1) return a; const k = hash((x + o) / 14 | 0, r, 4); return k > .7 ? b : k < .2 ? e : c; }; };
const sand = c => { const a = dk(c, .12), b = lt(c, .16); return (x, y) => hash(x | 0, y | 0, 6) > .95 ? a : noise(x / 10, y / 10, 2) > .6 ? b : c; };
const water = c => { const a = lt(c, .45), b = lt(c, .16), e = dk(c, .1); return (x, y) => { const k = noise(x / 8, y / 4, 5); return k > .72 ? a : k > .56 ? b : k < .24 ? e : c; }; };
const dune = c => (x, y) => { const k = Math.sin((y + noise(x / 26, y / 26, 3) * 34) / 4.2); return k > .82 ? lt(c, .34) : k < -.86 ? dk(c, .1) : hash(x | 0, y | 0, 6) > .97 ? dk(c, .14) : c; };
const snow = (x, y) => { const k = noise(x / 14, y / 14, 7); return hash(x | 0, y | 0, 5) > .985 ? '#ffffff' : k > .66 ? '#ffffff' : k > .36 ? '#f3f7f6' : k > .22 ? '#e2ecee' : '#d3e1e6'; };
/* 밭과 풀밭이 번갈아: 이랑이 있는 밭은 너른 빈터에만 */
const rows = (soil, a, b, base) => (x, y) => { if (noise(x / 46, y / 46, 12) < .47) return base(x, y); const r = ((y + noise(x / 30, 2, 4) * 5) % 11 + 11) % 11; return r < 2.2 ? soil : r < 3.2 ? lt(soil, .16) : hash(x / 2 | 0, y | 0, 3) > .7 ? lt(a, .3) : hash(x | 0, y / 2 | 0, 8) > .66 ? b : a; };
const petals = (base, cs) => (x, y) => { const h = hash(x / 2 | 0, y / 2 | 0, 17); return h > .985 - noise(x / 22, y / 22, 13) * .07 ? cs[h * 977 % cs.length | 0] : base(x, y); };
const amethyst = (x, y) => { const k = noise(x / 11, y / 11, 7); return k > .64 ? '#d9cfea' : k > .42 ? '#c3b6dc' : hash(x | 0, y | 0, 5) > .93 ? '#efe8fa' : '#ab9ccb'; };
/* 인공지능 섬: 청록 풀밭에 회로 무늬 */
const circuit = base => (x, y) => { const X = x | 0, Y = y | 0, gx = X % 26, gy = Y % 26, h = hash(X / 26 | 0, Y / 26 | 0, 31), k = hash(X / 26 | 0, Y / 26 | 0, 32); if (Math.hypot(gx - 13, gy - 13) < 3 && h > .45) return '#eafff2'; if ((gx === 13 && h > .3) || (gy === 13 && k > .3)) return '#c2f0dc'; return base(x, y); };
const G = { meadow: ['#d6e09a', '#b4cd7c', '#92b566', '#6f9a56'], spring: ['#e6efaa', '#c9de8c', '#a9c975', '#7da45c'], mint: ['#d4efd2', '#aedcba', '#8cc7a4', '#5f9c88'], gold: ['#efe0a0', '#d9c878', '#bfae5e', '#8f8445'], fall: ['#f1cf95', '#e4b274', '#cf955c', '#a8632f'], olive: ['#d6cf86', '#bcb765', '#9fa152', '#7d8043'], teal: ['#c6ece2', '#96d2c4', '#73b9ae', '#4b8587'], rose: ['#f8e3dc', '#efc9c4', '#e0aeb0', '#b97f8c'] };

/* 섬마다의 땅: g 바탕, p 길, rock 바위 [밝은 쪽, 그늘], hang 늘어진 것, nat 자라는 것 [나무, 잎빛, 다른 것…], pool 못, fall 폭포 */
const LOOK = {
  home:    { g: petals(grass(G.spring), ['#ffffff', '#f8c3cd', '#f6e08a']), p: flag('#eadcb8'), rock: ['#b7a08c', '#86767a'], hang: 'vine', nat: ['tree', 'pink', 'bush', 'tree:green'], a: '#e8b84a', pool: [22, 'lily'] },
  common1: { g: grass(G.meadow), p: sand('#e9d6a8'), rock: ['#a7b3a6', '#75857f'], hang: 'vine', nat: ['tree', 'green', 'bush', 'reed'], a: '#7cc4c4', fall: [-66, 26] },
  common2: { g: petals(grass(G.rose), ['#ffffff', '#fff1c4']), p: flag('#f6ead6'), rock: ['#c4a3ab', '#8d7486'], hang: 'petal', nat: ['tree', 'pink', 'bush', 'mush'], a: '#f0a9b8' },
  math1:   { g: snow, p: flag('#d8d2c6'), rock: ['#b9c4cc', '#8593a6'], hang: 'ice', lip: '#ffffff', soil: ['#a7b0bd', '#7d879a'], nat: ['pine', 'snow', 'bush', 'pine'], a: '#a9d3e6', pool: [26, 'ice'] },
  calc1:   { g: rows('#8a6a7c', '#b79ada', '#9c7cc6', grass(G.meadow)), p: sand('#e6d3b0'), rock: ['#b1a2cc', '#7c6ea2'], hang: 'vine', nat: ['tree', 'olive', 'lavender', 'bush'], a: '#c5a9e6' },
  prob:    { g: petals(grass(G.meadow), ['#ffffff', '#f6c65a', '#ef8f9f', '#8fb7ef']), p: flag('#f0dcb0'), rock: ['#a89cb8', '#756a8c'], hang: 'vine', nat: ['tree', 'green', 'bush', 'balloon'], a: '#ef8f9f', pool: [20, 'lily'] },
  library: { g: petals(grass(G.fall), ['#d65442', '#f0c27a', '#b9603c']), p: flag('#efdcb4'), rock: ['#b89a86', '#84695f'], hang: 'leaf', nat: ['tree', 'autumn', 'bush', 'stump'], a: '#dd8d4c' },
  geo:     { g: amethyst, p: sand('#cfc6dc'), rock: ['#b1a2cc', '#7c6ea2'], lip: '#9a89bd', soil: ['#7f709f', '#64577f'], nat: ['crystal', 'mint', 'rock', 'crystal'], a: '#b79cf0' },
  econ:    { g: rows('#b98a52', '#ecd07a', '#d9b04e', grass(G.olive)), p: sand('#ddb983'), rock: ['#cf9a72', '#99645a'], soil: ['#a8744a', '#7d5340'], hang: 'vine', nat: ['tree', 'olive', 'sunflower', 'wheat'], a: '#e8b84a' },
  calc2:   { g: dune('#efcf92'), p: flag('#f3e4c2'), rock: ['#d9b184', '#a87a5c'], lip: '#e0b878', soil: ['#d3a066', '#ab7650'], nat: ['palm', 'olive', 'cactus', 'ruin'], a: '#e2a24a', pool: [22, 'oasis'] },
  ai:      { g: circuit(grass(G.teal)), p: flag('#e3ece4'), rock: ['#93a6b8', '#5f7088'], hang: 'moss', nat: ['mush', 'teal', 'bush', 'tree'], a: '#5fe0c8' },
  truss:   { g: rows('#c9a97a', '#e8cf9c', '#dcbf88', grass(G.olive)), p: flag('#d9cbb0'), rock: ['#a7a59a', '#74736f'], hang: 'vine', nat: ['pine', 'green', 'stump', 'pine'], a: '#e8b84a' },
  culture: { g: petals(grass(G.spring), ['#f0a9b8', '#ffffff']), p: flag('#f0e2c8'), rock: ['#c4a3ab', '#8d7486'], hang: 'petal', nat: ['tree', 'pink', 'bush', 'bush'], a: '#f0a9b8' },
  stat:    { g: grass(G.mint), p: flag('#efe6d2'), rock: ['#93a6a0', '#62726f'], hang: 'moss', nat: ['tree', 'mint', 'reed', 'bush'], a: '#8cc3a9', pool: [20, 'lily'] },
  sea:     { g: sand('#f3e2b4'), p: flag('#f7efdb'), rock: ['#d8b98c', '#a68c68'], lip: '#e6cd94', soil: ['#d2b27e', '#a68c68'], nat: ['palm', 'olive', 'shellrock', 'shellrock'], a: '#6fc3c6', fall: [-78, 34] }
};
const BY_THEME = { plaza: 'home', autumn: 'library', carnival: 'culture', harvest: 'econ', snow: 'math1', steel: 'truss' };
/* 계절 옷: 겨울에는 풀밭에 눈이 쌓이고, 가을에는 단풍이 들고, 봄에는 꽃나무가 늘어남 (모래·수정·눈의 섬은 그대로) */
const drift = g => (x, y) => { const k = noise(x / 24, y / 24, 91) + (hash(x | 0, y | 0, 92) - .5) * .05; return k > .5 ? snow(x, y) : k > .47 ? '#dbe8ec' : g(x, y); };
const warm = g => (x, y) => { const k = noise(x / 20, y / 20, 93); return mix(g(x, y), '#dfa75a', k > .55 ? .5 : .22); };
const dress = (L, id, s) => {
  if (['math1', 'geo', 'calc2', 'sea', 'library'].includes(id)) return L;
  const swap = (from, to) => L.nat.map((n, k) => k === 1 ? (from.includes(n) ? to : n) : n);
  if (s === 'winter') return { ...L, g: drift(L.g), hang: 'ice', nat: [L.nat[0], ['green', 'olive', 'pink'].includes(L.nat[1]) ? 'snow' : L.nat[1], L.nat[2], id === 'home' || id === 'prob' ? 'snowman' : 'pine:snow'] };
  if (s === 'autumn') return { ...L, g: warm(L.g), nat: swap(['green', 'olive', 'pink'], 'autumn') };
  if (s === 'spring') return { ...L, nat: swap(['green'], 'pink') };
  return id === 'home' ? { ...L, nat: ['tree', 'green', 'bush', 'tree:pink'] } : L;
};
export const lookOf = (i, season) => dress(LOOK[i.id] || LOOK[BY_THEME[i.theme]] || LOOK.home, i.id, season);

D.lavender = (I, x, y, a, f, i) => { for (let k = 0; k < 7; k++) { const [sx, sy] = I.pr(x - 8 + k * 2.7, y + (k % 3) * 4 - 4, 0).map(R), h = 7 + hash(k, i, 5) * 5 | 0; I.P.r(sx, sy - h, 1, h, '#6f8f5c').r(sx - 1, sy - h - 5, 2, 6, k % 2 ? '#b79ada' : '#9c7cc6').p(sx, sy - h - 6, '#d9c8f2'); } };
D.balloon = (I, x, y, a, f, i) => { const [sx, sy] = I.pr(x, y, 0).map(R); [[-6, 24, '#ef7f74'], [5, 27, '#6fb6e0'], [0, 33, '#f6c65a']].forEach(([dx, h, c]) => { I.P.line(sx, sy - 2, sx + dx, sy - h + 5, '#8a7a70'); I.P.ell(sx + dx, sy - h, 5, 6, c).r(sx + dx - 3, sy - h - 3, 2, 2, lt(c, .6)); }); I.P.r(sx - 2, sy - 3, 5, 4, '#b98a5e'); };

/* ── 건물 그리는 자 ── k 배로 키우되 벽돌·널빤지 무늬는 한 점 그대로 */
const BK = 1.25, FOOT = 78;
const big = (I, k = BK) => { const f = fn => typeof fn === 'function' ? (u, v) => fn(Math.floor(u / k), Math.floor(v / k)) : fn, p3 = p => [p[0] * k, p[1] * k, p[2] * k], Q = {
  raw: I, k, P: I.P, g: I.g, leaf: I.leaf, pr: (x, y, z = 0) => I.pr(x * k, y * k, z * k),
  flat: (x, y, w, d, z, fn) => (I.flat(x * k, y * k, w * k, d * k, R(z * k), f(fn)), Q), disc: (x, y, r, z, fn) => (I.disc(x * k, y * k, r * k, R(z * k), typeof fn === 'function' ? (a, b) => fn(a / k, b / k) : fn), Q),
  faceL: (y, x, w, z, h, fn) => (I.faceL(R(y * k), R(x * k), R(w * k), R(z * k), R(h * k), f(fn)), Q), faceR: (x, y, d, z, h, fn) => (I.faceR(R(x * k), R(y * k), R(d * k), R(z * k), R(h * k), f(fn)), Q),
  box: (x, y, z, w, d, h, c, o) => { const X = R(x * k), Y = R(y * k), Z = R(z * k); I.box(X, Y, Z, R((x + w) * k) - X, R((y + d) * k) - Y, Math.max(1, R((z + h) * k) - Z), c, o && o.fit ? { ...o, t: o.t && f(o.t), l: o.l && f(o.l), r: o.r && f(o.r) } : o); return Q; },
  cyl: (x, y, z, r, h, c, o = {}) => (I.cyl(x * k, y * k, R(z * k), r * k, R(h * k), c, { ...o, side: o.side && ((a, v) => o.side(a, Math.floor(v / k))) }), Q), cone: (x, y, z, r, h, c) => (I.cone(x * k, y * k, R(z * k), r * k, R(h * k), c), Q),
  ball: (x, y, z, r, c) => (I.ball(x * k, y * k, z * k, Math.max(1, R(r * k * .8)), c), Q), poly: (ps, c) => (I.poly(ps.map(p3), c), Q), line: (a, b, c, t) => (I.line(p3(a), p3(b), c, t), Q),
  gable: (x, y, z, w, d, h, c, o) => (I.gable(R(x * k), R(y * k), R(z * k), R(w * k), R(d * k), R(h * k), c, { o: 3, ...o }), Q), spire: (x, y, z, w, d, h, c) => (I.spire(x * k, y * k, R(z * k), w * k, d * k, R(h * k), c), Q) }; return Q; };
let LIT = null;                                              // 불빛 도화지의 펜: 창을 그릴 때 같은 자리에 불빛도 찍어 둠
const sc = (I, a) => a.map(v => R(v * I.k));
const wl = (I, y1, x, z, w, h, f = CR) => { [y1, x, z, w, h] = sc(I, [y1, x, z, w, h]); I.raw.box(x - 2, y1, z - 2, w + 4, 2, 1, dk(f, .06)); I.raw.faceL(y1, x - 1, w + 2, z - 1, h + 2, (u, v) => u < 1 || v < 1 || u > w || v > h ? f : u === (w + 1 >> 1) || v === (h * .62 | 0) ? dk(f, .1) : v > h - 3 ? '#a9d3d6' : (u + v) % 9 < 2 ? '#9cc6cc' : '#6f9ca6'); LIT.faceL(y1, x, w, z, h, (u, v) => u + 1 === (w + 1 >> 1) || v + 1 === (h * .62 | 0) ? null : v > h - 4 ? '#fff2c0' : '#ffd36a'); };
const wr = (I, x1, y, z, d, h, f = CR) => { [x1, y, z, d, h] = sc(I, [x1, y, z, d, h]); I.raw.faceR(x1, y - 1, d + 2, z - 1, h + 2, (u, v) => u < 1 || v < 1 || u > d || v > h ? dk(f, .14) : u === (d + 1 >> 1) || v === (h * .62 | 0) ? dk(f, .24) : v > h - 3 ? '#7fb0b6' : '#547d88'); LIT.faceR(x1, y, d, z, h, (u, v) => u + 1 === (d + 1 >> 1) || v + 1 === (h * .62 | 0) ? null : '#f9c65e'); };
const door = (I0, y1, x, w, h, c, z = 0) => { [y1, x, w, h, z] = sc(I0, [y1, x, w, h, z]); const I = I0.raw; I.faceL(y1, x - 1, w + 2, z, h + 1, (u, v) => u < 1 || u > w || v > h - 1 ? CR : u === w - 1 && v === (h >> 1) - 1 ? GOLD : v > h - 7 && v < h - 2 && u > 2 && u < w - 1 ? '#bfe0dc' : u % 5 === 0 ? dk(c, .2) : c); I.box(x - 2, y1, z, w + 4, 4, 1, '#e4d3b2'); LIT.faceL(y1, x + 2, w - 4, z + h - 7, 5, '#ffd36a'); };
const chim = (I, x, y, z, h, c) => { I.box(x, y, z, 5, 5, h, c); I.box(x - 1, y - 1, z + h, 7, 7, 2, dk(c, .12)); };
const pole = (I, x, y, z, h, c, dir = 1) => { const [sx, sy] = I.pr(x, y, z).map(R); h = h * 1.5 | 0; I.P.r(sx, sy - h, 1, h, INK); I.P.poly([[sx + dir, sy - h], [sx + 13 * dir, sy - h + 4], [sx + dir, sy - h + 9]], c); I.P.p(sx, sy - h - 1, GOLD); };
const both = f => c => ({ l: f(c), r: f(dk(c, .22)) });
const PK = both(c => (u, v) => v % 5 < 1 ? dk(c, .16) : c), BT = both(c => (u, v) => u % 6 < 1 ? dk(c, .16) : c);
const BR = both(c => (u, v) => { const r = v / 4 | 0; return v % 4 < 1 || (u + r % 2 * 4) % 8 < 1 ? dk(c, .16) : hash((u + r % 2 * 4) / 8 | 0, r, 5) > .8 ? lt(c, .14) : c; });
const awning = (I, x, y, w, z, a) => { for (let i = 0; i < w; i += 4) { const c = i / 4 % 2 ? CR : a; I.poly([[x + i, y, z], [x + i + 4, y, z], [x + i + 4, y + 7, z - 5], [x + i, y + 7, z - 5]], c); I.poly([[x + i, y + 7, z - 5], [x + i + 4, y + 7, z - 5], [x + i + 4, y + 7, z - 8], [x + i, y + 7, z - 8]], dk(c, .14)); } };
/* 줄에 매단 꼬마 깃발 */
const bunting = (I, a, b, sag = 6) => { const A = I.pr(...a), B = I.pr(...b), n = Math.max(3, Math.hypot(A[0] - B[0], A[1] - B[1]) / 9 | 0), at = t => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + sag * 4 * t * (1 - t)]; for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n), m = at((i + .5) / n); I.P.line(p[0], p[1], q[0], q[1], '#8a7a70'); I.P.poly([[m[0] - 3, m[1]], [m[0] + 3, m[1]], [m[0], m[1] + 6]], [RED, GOLD, '#6fb6e0', '#8cc3a9'][i % 4]); } };
const acornAt = (I, x, y, z, s = 1) => { const [a, b] = I.pr(x, y, z).map(R); I.P.ell(a, b - 5 * s, 5 * s, 6 * s, '#d99a4e').ell(a - s, b - 6 * s, 3 * s, 4 * s, '#efbe78').ell(a, b - 10 * s, 6 * s, 3 * s, '#8a5a34').ell(a, b - 11 * s, 5 * s, 2 * s, '#a87344').r(a - .5 * s, b - 15 * s, s, 3 * s, '#6b4329'); };
const pxl = (P, x, y, w, h, c) => P.r(x, y, w, h, c);

/* ── 장소의 모양 (data/world.js 의 kind) ── 밑면은 [0..78]². draw 는 한 번만, live 는 매 순간. top 은 이름표가 뜨는 높이 ── */
const cyc = u => { const t = Math.PI * u; return [(t - Math.sin(t)) / Math.PI, (1 + Math.cos(t)) / 2]; };       // 사이클로이드: 가로 0~1, 높이 1~0
const hillZ = x => 4 + 40 * Math.exp(-(((x - 46) / 17) ** 2)) + 14 * Math.exp(-(((x - 14) / 10) ** 2));
const bowlZ = (x, y) => { const u = (x - 39) / 34, v = (y - 39) / 34; return 1 + 25 * Math.min(1.15, u * u * .8 + v * v) + 4 * Math.sin(u * 5) * (1 - Math.min(1, u * u + v * v)); };
const FAN = [RED, '#f2934e', GOLD, '#8cc3a9', '#6fb6e0', '#8f86d0', '#ef8f9f', '#7fbf6a'];
export const PLACE = {
  library: { top: 100, draw(I) {
    const c = '#ead7b0', rf = '#c2694a'; I.box(4, 8, 0, 70, 62, 3, '#cdbb95'); I.box(9, 13, 3, 60, 50, 30, c, BR(c)); I.box(7, 11, 33, 64, 54, 4, '#f3e8cc');
    door(I, 63, 32, 14, 20, '#7a4a3a', 3); for (const x of [13, 22, 50, 59]) wl(I, 63, x, 9, 6, 16); for (const y of [17, 28, 39, 50]) wr(I, 69, y, 9, 6, 16);
    for (const x of [27, 47]) I.box(x, 63, 3, 3, 3, 30, '#fbf3df'); I.cyl(38, 36, 37, 17, 8, '#e4d3b2');
    const [a, b] = I.pr(38, 36, 45).map(R); for (let j = -29; j < 13; j++) for (let i = -33; i <= 33; i++) { if (j < 0 ? Math.hypot(i / 33, j / 29) > 1 : Math.hypot(i / 33, j / 13) > 1) continue; const s = i / 33 + j / 70; I.P.p(a + i, b + j, Math.abs(Math.asin(Math.max(-1, Math.min(1, i / (33 * Math.sqrt(Math.max(.05, 1 - (Math.min(0, j) / 29) ** 2)))))) * 2.6 % 1) < .1 ? dk(rf, .16) : s > .45 ? dk(rf, .22) : s < -.5 ? lt(rf, .22) : rf); }
    I.P.r(a - 4, b - 38, 9, 10, '#f3e8cc').r(a - 2, b - 36, 5, 6, '#7fb0b6').r(a - 5, b - 41, 11, 3, rf).r(a, b - 46, 1, 5, GOLD);
    I.gable(25, 53, 33, 27, 14, 13, rf, { wall: '#f3e8cc', dir: 'y' }); const [e, f] = I.pr(38.5, 67, 37).map(R); I.P.poly([[e - 9, f - 2], [e, f + 1], [e, f - 7], [e - 9, f - 10]], '#ffffff').poly([[e, f + 1], [e + 9, f - 2], [e + 9, f - 10], [e, f - 7]], '#e6dcc4').line(e - 7, f - 7, e - 2, f - 5, '#8fb0c8').line(e + 2, f - 5, e + 7, f - 7, '#8fb0c8');
    [[RED, 0], ['#6fb6e0', 1], [GOLD, 2], ['#8cc3a9', 3]].forEach(([k, i]) => I.box(3 + i % 2, 68 - i % 2, i * 3, 15, 9, 3, k, { r: CR })); I.box(64, 66, 0, 9, 12, 3, '#8f86d0', { r: CR }); I.box(65, 67, 3, 9, 11, 3, '#ef8f9f', { r: CR });
  } },
  observatory: { top: 92, draw(I) {
    const c = '#e9e2d2'; I.cyl(39, 39, 0, 32, 4, '#cfc6ac'); I.cyl(39, 39, 4, 27, 26, c, { side: (k, v) => v % 13 < 1 ? '#d2c8b2' : k > .5 ? '#c3bba8' : k < -.6 ? '#d9d1bf' : c }); I.cyl(39, 39, 30, 29, 4, '#5b82b5');
    const [a, b] = I.pr(39, 39, 34).map(R), W = 48, H = 44, rf = '#5b82b5'; for (let j = -H; j < 20; j++) for (let i = -W; i <= W; i++) { if (j < 0 ? Math.hypot(i / W, j / H) > 1 : Math.hypot(i / W, j / 20) > 1) continue; const s = i / W + j / 90, st = hash(i >> 1, j >> 1, 8) > .988; I.P.p(a + i, b + j, st ? '#fff2b8' : s > .42 ? dk(rf, .26) : s > .2 ? dk(rf, .1) : s < -.55 ? lt(rf, .3) : rf); }
    I.P.poly([[a - 26, b + 4], [a - 14, b + 8], [a + 3, b - 38], [a - 7, b - 40]], '#2e3a52'); I.P.poly([[a - 27, b + 4], [a - 25, b + 5], [a - 6, b - 40], [a - 8, b - 40]], lt(rf, .5));
    for (let q = 0; q < 34; q++) I.P.ell(a - 11 - q * .8, b - 14 - q * .62, 5, 5, q > 30 ? '#bfe0ec' : q % 13 < 3 ? GOLD : '#e6dccb'); I.P.ell(a - 38, b - 35, 3, 3, '#6fb6e0');
    door(I, 62, 34, 12, 17, '#5b82b5', 2); LIT.P.poly([[R(a - 21), b + 2], [a - 14, b + 5], [a - 4, b - 22], [a - 10, b - 24]], '#ffe9a0');
    for (const [x, y, h] of [[8, 66, 9], [70, 60, 7]]) { const [p, q] = I.pr(x, y, 0).map(R); I.P.r(p, q - h * 2, 2, h * 2, DARK).ell(p + 1, q - h * 2 - 4, 5, 5, GOLD).ell(p + 3, q - h * 2 - 5, 4, 4, '#fff6dc'); }
  } },
  lab: { top: 96, draw(I) {
    const c = '#f3efe2', g = '#6fae72'; I.box(8, 14, 0, 40, 48, 24, c, PK(c)); I.box(6, 12, 24, 44, 52, 3, g); I.box(48, 22, 0, 24, 36, 34, '#dfeadb', PK('#dfeadb')); I.box(46, 20, 34, 28, 40, 3, dk(g, .12));
    door(I, 62, 22, 13, 17, dk(g, .2)); wl(I, 62, 11, 9, 7, 9); wl(I, 62, 38, 9, 7, 9); wl(I, 58, 55, 18, 11, 9); for (const y of [27, 43]) { wr(I, 72, y, 6, 9, 9); wr(I, 72, y, 20, 9, 9); }
    const [a, b] = I.pr(26, 36, 27).map(R); I.P.ell(a, b + 3, 26, 11, '#cfe0cc'); for (let j = 0; j < 58; j++) { const w = j < 16 ? 8 : j < 20 ? 8 : 8 + Math.sqrt(Math.max(0, 1 - ((j - 38) / 20) ** 2)) * 15; for (let i = -w; i <= w; i++) { const e = Math.abs(i) > w - 1.4, liq = j > 30 + Math.sin(i / 5) * 1.5; I.P.p(a + i, b - 55 + j, e ? '#a9c8c4' : liq ? (i < -w * .5 ? '#d6f5a0' : i > w * .5 ? '#7cc25a' : hash(i | 0, j, 3) > .96 ? '#f2ffd2' : '#a4e06e') : i < -w * .45 ? '#f4fffb' : '#d6ece8'); } } I.P.r(a - 11, b - 58, 23, 4, '#f3efe2').r(a - 6, b - 63, 13, 5, '#c98a5e'); LIT.P.ell(a, b - 14, 17, 12, '#c8ff8a');
    I.cyl(62, 32, 37, 4, 14, '#b9c4cc', { in: INK }); pole(I, 68, 26, 37, 10, g);
  }, live(P, t, pr) { const [a, b] = pr(26, 36, 27); for (let i = 0; i < 5; i++) { const k = (t * .35 + i * .2) % 1, r = i % 2 ? 2 : 3; P.ring(a + Math.sin(t * 2 + i * 2) * 5 + i - 2, b - 62 - k * 34, r, r, k > .8 ? '#d6f5a0' : '#a4e06e'); } } },
  cabin: { top: 78, draw(I) {
    const c = '#c98f5c', log = k => (u, v) => { const r = v % 6; return r < 1 ? dk(k, .3) : r < 3 ? k : lt(k, .12); }; I.box(10, 14, 0, 52, 46, 26, c, { l: log(c), r: log(dk(c, .2)) }); I.gable(10, 14, 26, 52, 46, 24, '#a85a3c', { wall: lt(c, .2) });
    door(I, 60, 31, 13, 18, '#7a4a30'); wl(I, 60, 15, 9, 9, 9); wl(I, 60, 50, 9, 8, 9); wr(I, 62, 22, 9, 9, 9); wr(I, 62, 41, 9, 9, 9); wr(I, 62, 32, 31, 9, 7); chim(I, 18, 20, 38, 16, '#b0a08c'); acornAt(I, 37, 63, 22, 1.2);
    I.box(66, 40, 0, 11, 11, 9, '#b98a5e', BT('#b98a5e')); for (const [x, y, z] of [[69, 43, 9], [74, 44, 9], [71, 48, 9], [72, 45, 13]]) acornAt(I, x, y, z, .8); I.box(6, 63, 0, 20, 4, 4, '#a87650'); I.box(8, 64, 4, 16, 4, 4, '#c9a27a');
    bunting(I, [10, 62, 26], [62, 62, 26], 5);
  }, live(P, t, pr) { smoke(P, t, pr(20, 22, 58)); } },
  house: { top: 74, draw(I) { cottage(I, '#c2694a', CR); }, live(P, t, pr) { smoke(P, t, pr(20, 22, 50)); } },
  school: { top: 96, draw(I) {
    const c = '#fbf0d8', rf = '#5b82c5'; I.box(6, 18, 0, 64, 40, 28, c, PK(c)); I.gable(6, 18, 28, 64, 40, 18, rf, { wall: c }); I.box(26, 40, 0, 24, 22, 36, '#fff8e6', PK('#fff8e6')); I.box(24, 38, 36, 28, 26, 3, '#e4d3b2');
    I.box(29, 43, 39, 18, 16, 16, '#fff8e6', PK('#fff8e6')); I.spire(26, 40, 55, 24, 22, 22, rf); pole(I, 38, 51, 76, 9, RED); door(I, 62, 31, 14, 18, '#c9515f');
    const [a, b] = I.pr(38, 59, 47).map(R); I.P.ell(a, b, 7, 7, DARK).ell(a, b, 6, 6, '#ffffff').r(a, b - 4, 1, 5, INK).r(a, b, 4, 1, INK); for (const x of [10, 57]) { wl(I, 58, x, 8, 9, 11); } for (const y of [22, 40]) wr(I, 70, y, 8, 11, 11); wr(I, 70, 34, 32, 8, 6);
    I.box(70, 62, 0, 6, 6, 8, '#ef8f9f'); const [e, f] = I.pr(73, 65, 8).map(R); I.P.ell(e, f - 6, 6, 5, '#f4b3bd').ell(e + 5, f - 6, 2, 2, '#e88a9a').r(e - 2, f - 12, 5, 2, DARK).r(e - 3, f - 7, 1, 1, INK);      // 돼지 저금통
    bunting(I, [6, 60, 27], [26, 64, 34], 4); bunting(I, [50, 64, 34], [70, 60, 27], 4);
  } },
  workshop: { top: 74, draw(I) {
    const c = '#d8a870'; I.box(8, 14, 0, 46, 46, 27, c, PK(c)); I.gable(8, 14, 27, 46, 46, 21, '#5f8f9c', { wall: lt(c, .2) }); door(I, 60, 24, 15, 19, DARK); wl(I, 60, 12, 9, 8, 9); wl(I, 60, 43, 9, 8, 9); wr(I, 54, 22, 9, 10, 9); wr(I, 54, 42, 9, 10, 9);
    chim(I, 14, 20, 38, 15, '#a86a50'); const A = (a, b) => { I.line([68, a[0], a[1]], [68, b[0], b[1]], '#8a5f45', 3); I.line([68, a[0], a[1] + 1], [68, b[0], b[1] + 1], '#f0cf9a', 1); }; const N = [[12, 1], [30, 1], [48, 1], [66, 1], [21, 17], [39, 17], [57, 17]]; for (const [p, q] of [[0, 3], [4, 6], [0, 4], [4, 1], [1, 5], [5, 2], [2, 6], [6, 3]]) A(N[p], N[q]); N.forEach((n, i) => I.ball(68, n[0], n[1] - 1, 3, FAN[i % 5])); I.box(10, 64, 0, 22, 3, 3, '#e2bf8a'); I.box(10, 67, 0, 22, 3, 3, '#c9a27a'); I.box(12, 65, 3, 18, 3, 3, '#d9b98c');
  }, live(P, t, pr) { smoke(P, t, pr(16, 22, 58)); } },
  cycloid: { top: 86, draw(I) {
    for (const [x, y] of [[6, 26], [20, 26], [6, 58], [20, 58]]) I.box(x, y, 0, 3, 3, 40, '#c98a5e'); for (const z of [12, 26]) { I.line([7, 60, z], [22, 60, z + 12], '#a87650', 2); I.line([22, 28, z], [22, 60, z + 12], '#8a5f45', 2); } I.box(4, 24, 40, 20, 38, 3, '#e2bf8a');
    I.box(4, 24, 43, 2, 38, 10, '#fbf3df', { r: '#e6dcc4' }); I.poly([[2, 22, 66], [26, 22, 66], [26, 64, 66], [2, 64, 66]], RED); I.spire(2, 22, 66, 24, 42, 16, RED); for (const [x, y] of [[4, 24], [22, 24], [4, 60], [22, 60]]) I.box(x, y, 43, 2, 2, 23, '#fbf3df');
    const run = (y, f, c) => { let p = f(0); for (let i = 1; i <= 26; i++) { const q = f(i / 26); I.poly([[p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + 11, q[1]], [p[0], y + 11, p[1]]], i % 2 ? c : lt(c, .12)); I.poly([[p[0], y + 11, p[1] + 3], [q[0], y + 11, q[1] + 3], [q[0], y + 11, q[1] - 2], [p[0], y + 11, p[1] - 2]], dk(c, .16)); I.line([p[0], y, p[1] + 3], [q[0], y, q[1] + 3], lt(c, .4), 2); p = q; } };
    I.box(47, 34, 0, 2, 2, 20, '#a87650'); run(28, u => [24 + u * 50, 42 - u * 39], '#5b9fe0'); run(46, u => { const [a, z] = cyc(u); return [24 + a * 50, 3 + z * 39]; }, '#f2bd45'); I.disc(76, 43, 11, 0, '#f3e4c2');
  }, live(P, t, pr) { const k = t % 5.2 / 2.6, bl = (x, y, z, c) => { const [a, b] = pr(x, y, z).map(R); P.ell(a, b - 5, 5, 5, INK).ell(a, b - 5, 4, 4, c).r(a - 2, b - 8, 2, 2, '#ffffff'); }; const s = Math.min(1, k * .84) ** 2, [cx, cz] = cyc(Math.min(1, k)); bl(24 + s * 50, 34, 42 - s * 39, '#8cc3e8'); bl(24 + cx * 50, 52, 3 + cz * 39, '#ef7f74'); } },
  aquarium: { top: 112, draw(I) {
    I.cyl(39, 39, 0, 41, 6, '#e4d3b2'); I.cyl(39, 39, 6, 38, 3, '#5fa3a8'); const [a, b] = I.pr(39, 39, 9).map(R), W = 65, H = 78;
    for (let j = -H; j < 28; j++) for (let i = -W; i <= W; i++) { const r = j < 0 ? Math.hypot(i / W, j / H) : Math.hypot(i / W, j / 28); if (r > 1) continue; const y = (j + H) / (H + 28), wv = Math.sin(i / 7) * 1.5, air = j < -H + 15 + wv; let c = air ? '#e4f6f4' : mix('#8fdcdc', '#3f8fae', Math.min(1, Math.round((y * 1.15 + noise(i / 16, j / 7, 4) * .16) * 9) / 9)); if (!air && j < -H + 17 + wv) c = '#f2fffd'; if (j > 12 + noise(i / 9, 3, 6) * 9) c = hash(i, j, 3) > .92 ? '#d9bb84' : '#f0dcae'; if (r > .965) c = j < 0 ? '#cfeeee' : '#3f7f92'; I.P.p(a + i, b + j, c); }
    for (const [x, y, h, c] of [[-44, 14, 15, '#ef7f74'], [-36, 18, 10, '#f6b0a0'], [38, 16, 17, '#c08adf'], [46, 12, 10, '#ef8fc0'], [12, 23, 8, '#f6c65a']]) for (let k = -2; k <= 2; k++) { const q = h - Math.abs(k) * 3; I.P.r(a + x + k * 3, b + y - q, 2, q, k % 2 ? dk(c, .16) : c).r(a + x + k * 3 - 1, b + y - q, 4, 2, lt(c, .3)); }
    for (const [x, n] of [[-20, 26], [-14, 18], [27, 30], [21, 20]]) for (let j = 0; j < n; j++) I.P.r(a + x + R(Math.sin(j / 4 + x) * 2), b + 20 - j, 2, 1, j % 3 ? '#4f9a72' : '#8cd0a0'); for (let k = 0; k < 24; k++) I.P.r(a - 47 + k * .7, b - 48 + k * k * -.035, 3, 3, '#f8ffff'); for (let k = 0; k < 14; k++) I.P.r(a - 53 + k * .2, b - 38 + k, 3, 1, '#e6fbfa');
    LIT.P.ell(a, b - 26, 52, 44, 'rgba(120,230,240,.55)'); I.box(31, 71, 0, 16, 9, 16, '#5fa3a8'); I.gable(29, 70, 16, 20, 11, 9, RED, { wall: CR, dir: 'y' }); door(I, 80, 33, 12, 13, '#3f7f92');
  }, live(P, t, pr) { const [a, b] = pr(39, 39, 9).map(R); const fish = (x, y, d, c, s) => { P.ell(a + x, b + y, 4 * s, 2.4 * s, c).poly([[a + x - 3 * s * d, b + y], [a + x - 8 * s * d, b + y - 3 * s], [a + x - 8 * s * d, b + y + 3 * s]], c).r(a + x + 2 * s * d, b + y - 1, 1, 1, INK).r(a + x - s, b + y + s, 2 * s, 1, lt(c, .5)); };
    const w = Math.sin(t * .22), wd = Math.cos(t * .22) > 0 ? 1 : -1, wx = a + R(w * 26), wy = b - 34 + R(Math.sin(t * .7) * 3); P.ell(wx, wy, 19, 10, '#4f7fae').ell(wx + wd * 2, wy + 4, 15, 5, '#e6f2f6').poly([[wx - 16 * wd, wy], [wx - 30 * wd, wy - 9], [wx - 26 * wd, wy], [wx - 30 * wd, wy + 5]], '#4f7fae').r(wx + 11 * wd, wy - 2, 2, 2, INK).ell(wx + 2 * wd, wy + 7, 4, 2, '#3f6a96'); if (t % 5 < 1.4) for (const [i, j] of [[0, 0], [-3, 2], [3, 2], [0, 3]]) P.r(wx + 3 * wd + i, wy - 15 + j - (t % 5) * 3, 2, 2, '#eafcff');
    [[.6, 6, '#f6a04e', 1, 0], [.5, -6, '#f6d65a', .8, 2], [.75, 0, '#ef7f74', .8, 4], [.42, -58, '#f8c3cd', .7, 1]].forEach(([v, y, c, s, o]) => { const k = t * v + o; fish(R(Math.sin(k) * (y < -50 ? 22 : 42)), y + R(Math.sin(k * 2.3) * 2), Math.cos(k) > 0 ? 1 : -1, c, s); }); for (let i = 0; i < 6; i++) { const k = (t * .22 + i / 6) % 1; P.r(a - 30 + i * 13 + Math.sin(t * 2 + i) * 2, b + 8 - k * 66, 2, 2, '#e4fbfb'); } } },
  galton: { top: 90, draw(I) {
    I.box(4, 34, 0, 70, 16, 5, '#cdbb95'); I.box(6, 38, 5, 66, 8, 66, '#a86f45', { fit: 1, l: (u, v) => u < 4 || u > 61 || v < 3 || v > 62 ? '#c98a5e' : v < 22 ? (u % 6 < 1 ? '#f0dcae' : '#3a3550') : '#463f5e' }); I.box(3, 36, 71, 72, 12, 4, '#8a5a3c'); I.gable(26, 36, 75, 26, 12, 9, '#6d5dfc', { wall: '#c98a5e', dir: 'y' });
    for (let r = 0; r < 9; r++) for (let i = 0; i <= r; i++) { const [a, b] = I.pr(39 + (i - r / 2) * 5.6, 46, 58 - r * 3.6).map(R); I.P.r(a - 1, b - 1, 2, 2, '#ffd98a'); }
    for (let i = -4; i <= 4; i++) { const h = 17 * Math.exp(-i * i / 6), c = FAN[(i + 8) % 8]; for (let z = 0; z < h; z += 2.6) for (const d of [-1.2, 1.2]) { const [a, b] = I.pr(39 + i * 6 + d, 46, 9 + z).map(R); I.P.r(a - 1, b - 1, 3, 3, c).p(a - 1, b - 1, '#ffffff'); } } const [a, b] = I.pr(39, 46, 66).map(R); I.P.poly([[a - 13, b - 8], [a + 13, b + 5], [a + 2, b + 11], [a - 3, b + 8]], '#f0b45e'); for (const x of [2, 72]) { I.box(x, 40, 0, 5, 5, 74, '#8a5a3c'); I.ball(x + 2, 42, 74, 3, GOLD); } for (let i = 0; i < 9; i++) { const [p, q] = I.pr(9 + i * 7.5, 46, 68).map(R); LIT.P.r(p - 1, q - 1, 3, 3, '#ffe9a0'); I.P.r(p - 1, q - 1, 3, 3, '#ffe9a0'); }
  }, live(P, t, pr) { for (let n = 0; n < 5; n++) { const T = t * .42 + n * .2, k = T % 1, g = Math.floor(T) * 7 + n, s = k * 10, r = Math.min(8, s | 0); let u = 0; for (let i = 0; i < r; i++) u += hash(g, i, 9) > .5 ? .5 : -.5; const f = Math.min(1, s - r), x = 39 + (u + (r < 8 ? (hash(g, r, 9) > .5 ? .5 : -.5) * f : 0)) * 5.6, z = r < 8 ? 60 - s * 3.6 : 31 - (s - 8) * 8; const [a, b] = pr(x, 46, z).map(R); P.ell(a, b - 1, 2, 2, FAN[g & 7]).p(a - 1, b - 2, '#ffffff'); } } },
  dice: { top: 62, draw(I) {
    I.box(4, 4, 0, 70, 70, 4, '#cf6a55', { fit: 1, t: (x, y) => (x < 3 || y < 3 || x > 66 || y > 66) ? '#f7ead0' : ((x / 11 | 0) + (y / 11 | 0)) % 2 ? '#e58a74' : '#dc7862', l: '#b9523f', r: '#97402f' }); die(I, 14, 12, 4, 24, '#ffffff', [2, 3]); die(I, 46, 26, 4, 18, '#fff3c4', [5, 1]); for (const [x, y] of [[4, 4], [70, 4], [4, 70], [70, 70]]) { I.box(x, y, 4, 4, 4, 12, '#f7ead0'); I.ball(x + 2, y + 2, 16, 3, GOLD); }
  }, live(P, t, pr, spr) { const k = t % 2.4 / 2.4, h = k < .55 ? Math.abs(Math.sin(k / .55 * Math.PI * 2)) * (k < .275 ? 26 : 10) : 0, n = (Math.floor(t / 2.4) * 5 + (k < .275 ? Math.floor(k * 20) : 9)) % 6, s = spr.die[n], [a, b] = pr(20, 46, 4); P.ell(a, b + 14, 15 - h * .2, 7 - h * .1, 'rgba(90,40,30,.28)'); P.img(s.c, a - s.ax, b - s.ay - h); } },
  interest: { top: 82, draw(I) {
    I.box(2, 20, 0, 74, 46, 3, '#e4d3b2', { t: flag('#efe0c0') }); for (let i = 0; i < 8; i++) { const h = 6 * 1.36 ** i, x = 6 + i * 8.6; I.box(x, 26, 3, 6, 6, h * .92, i === 7 ? '#f6c84e' : '#e8b84a'); I.box(x - 1, 25, 3 + h * .92, 8, 8, 2, '#fff0b8'); } for (let i = 0; i < 8; i++) { const h = 6 + i * 2.6, x = 6 + i * 8.6; I.box(x, 50, 3, 6, 6, h, '#6fa8dc'); I.box(x - 1, 49, 3 + h, 8, 8, 2, '#d8ecfb'); }
    for (const [x, y, n] of [[8, 40, 3], [70, 40, 6], [60, 41, 4]]) for (let i = 0; i < n; i++) I.cyl(x, y, 3 + i * 2, 3, 1, '#d9a23a', { t: '#ffe28a' });
  }, live(P, t, pr) { const i = Math.floor(t * 2.2) % 12; if (i < 8) { const [a, b] = pr(9 + i * 8.6, 29, 5 + 6 * 1.36 ** i * .92).map(R), h = Math.sin(t * 2.2 % 1 * Math.PI) * 8; P.ell(a, b - 5 - h, 4, 4, '#b9812a').ell(a, b - 6 - h, 3, 3, '#ffe28a'); } } },
  fountain: { top: 72, draw(I) {
    I.cyl(39, 39, 0, 36, 7, '#e9dcc0', { t: '#f6ecd4' }); I.disc(39, 39, 32, 8, (x, y) => water('#7fcbd8')(x + 40, y + 40)); I.cyl(39, 39, 6, 8, 7, '#e9dcc0', { t: '#fbf3df' }); for (const [x, y] of [[10, 10], [68, 10], [10, 68], [68, 68]]) { I.box(x - 4, y - 4, 0, 8, 8, 5, '#c9a27a'); const [a, b] = I.pr(x, y, 5).map(R); I.leaf(a, b - 5, 8, FOL.green, x + y, .8); I.P.r(a - 3, b - 7, 2, 2, '#ffffff').r(a + 2, b - 5, 2, 2, '#f8c3cd'); }
    for (const x of [6, 72]) I.box(x - 1, 38, 0, 3, 3, 52, '#c98a5e');
  }, live(P, t, pr) { for (let a = 0; a < 3; a++) for (let i = 0; i < 42; i++) { const u = i / 42 * 2 - 1, W = [28, 19, 10][a], z = 9 + [46, 34, 22][a] * (1 - u * u), [x, y] = pr(39 + u * W, 39 + (a - 1) * 3, z), h = (i + Math.floor(t * 16)) % 5; P.r(x - 1, y - 1, h < 3 ? 4 : 3, h < 3 ? 4 : 3, h < 2 ? '#ffffff' : h < 4 ? '#b4e8f4' : '#6fc6de'); } const m = 32 + Math.sin(t * .7) * 21, A = pr(6, 39, m), B = pr(72, 39, m); P.line(A[0], A[1], B[0], B[1], RED, 2); for (const s of [-1, 1]) { const u = 1 - (m - 9) / 46; if (u < 0) continue; const [x, y] = pr(39 + s * Math.sqrt(u) * 28, 38, m); P.ell(x, y, 3, 3, '#ffffff').ell(x, y, 2, 2, GOLD); } } },
  machine: { top: 70, draw(I) {
    const m = (x, c, ch) => { I.box(x, 24, 0, 24, 28, 36, c, { l: (u, v) => v === 3 || v === 32 ? dk(c, .2) : c }); I.box(x - 1, 23, 36, 26, 30, 3, lt(c, .3)); I.poly([[x + 5, 30, 50], [x + 19, 30, 50], [x + 16, 36, 39], [x + 8, 36, 39]], dk(c, .3)); I.box(x + 6, 32, 39, 12, 12, 5, dk(c, .1)); I.box(x + 3, 29, 44, 18, 18, 5, lt(c, .2), { t: INK }); I.faceL(52, x + 6, 12, 3, 10, INK); I.faceL(52, x + 4, 16, 17, 12, (u, v) => u < 1 || v < 1 || u > 14 || v > 10 ? CR : '#3a3550'); const [a, b] = I.pr(x + 12, 52, 23).map(R); ch(a, b); for (let i = 0; i < 3; i++) { const [p, q] = I.pr(x + 24, 30 + i * 7, 27).map(R); I.P.r(p - 1, q - 1, 3, 3, [RED, GOLD, '#8cd0a0'][i]); LIT.P.r(p - 1, q - 1, 3, 3, [RED, GOLD, '#8cd0a0'][i]); } };
    I.box(2, 53, 0, 74, 13, 6, '#6b5f66', { t: (x, y) => (x | 0) % 8 < 1 ? '#8a7d84' : '#574c54', l: '#4a4048' }); m(8, '#f2934e', (a, b) => I.P.grid(['..##', '.#..', '###.', '.#..', '.#..', '.#..', '#...'], { '#': '#ffe0b8' }, a - 2, b - 4)); m(44, '#5b9fe0', (a, b) => I.P.grid(['.##.', '#..#', '#..#', '.###', '...#', '...#', '.##.'], { '#': '#cfe8ff' }, a - 2, b - 4)); I.cyl(38, 34, 30, 2, 3, '#b9c4cc'); I.box(32, 34, 28, 12, 6, 5, '#b9c4cc');
  }, live(P, t, pr) { const k = t % 4 / 4, x = 4 + k * 70, [a, b] = pr(x, 59, 6).map(R), c = x < 20 ? '#ffffff' : x < 56 ? '#f6b06a' : '#7cb8f0'; const j = Math.abs(Math.sin(k * Math.PI * 6)) * 5; P.ell(a, b - 5 - j, 6, 6, INK).ell(a, b - 5 - j, 5, 5, c).r(a - 3, b - 9 - j, 2, 2, '#ffffff').r(a - 2, b - 5 - j, 1, 1, INK).r(a + 2, b - 5 - j, 1, 1, INK); for (let i = 0; i < 2; i++) puff(P, pr(20 + i * 36, 38, 50), t + i * .7, i ? '#e0f0ff' : '#ffe8d0'); } },
  tangent: { top: 74, draw(I) {
    const f = ['#c9e29a', '#a9cf7a', '#8aba66', '#6f9f58']; for (let y = 14; y <= 60; y += .5) for (let x = 2; x <= 76; x += .5) { const e = Math.min(1, (y - 14) / 10) * Math.min(1, (x - 2) / 6) * Math.min(1, (76 - x) / 6), z = hillZ(x) * e, s = hillZ(x + 1) - hillZ(x - 1), [a, b] = I.pr(x, y, z); I.g.fillStyle = Math.abs(z % 9 - 4) < .28 ? '#7daa5c' : f[s > 1.6 ? 0 : s > -.6 ? 1 : s > -2.6 ? 2 : 3]; I.g.fillRect(a, b, 2, 3); }
    I.faceL(60, 2, 74, 0, 50, (u, v) => { const x = u + 2, z = hillZ(x) * Math.min(1, (x - 2) / 6) * Math.min(1, (76 - x) / 6); return v > z ? null : v > z - 3 ? '#8aba66' : v % 9 === 4 && hash(u >> 1, v, 3) > .4 ? '#a8744a' : hash(u >> 2, v >> 1, 7) > .9 ? '#d9a874' : '#c08a5c'; }); I.line([4, 61, hillZ(9) * .8], [4, 61, 0], '#8a5f45'); for (const [x, y] of [[14, 24], [22, 20]]) { const [a, b] = I.pr(x, y, hillZ(x)).map(R); I.P.r(a, b - 6, 1, 6, '#6b4a3a'); I.leaf(a, b - 10, 6, FOL.green, x, .95); }
  }, live(P, t, pr) { const xa = 34, k = (1 + Math.cos(t * .8)) / 2, xb = xa + 3 + k * 30, za = hillZ(xa), zb = hillZ(xb), m = (zb - za) / (xb - xa), q = x => pr(x, 60, za + m * (x - xa)), A = q(8), B = q(72); P.line(A[0], A[1], B[0], B[1], '#fffaf0', 3).line(A[0], A[1] + 1, B[0], B[1] + 1, '#e8794e', 1); for (const [x, z, c] of [[xa, za, RED], [xb, zb, '#4a8fd8']]) { const [a, b] = pr(x, 60, z); P.ell(a, b, 4, 4, INK).ell(a, b, 3, 3, c).p(a - 1, b - 1, '#ffffff'); } } },
  descent: { top: 58, draw(I) {
    const cs = ['#3f7fae', '#4fa0b8', '#66bdb0', '#8fd09a', '#c3de86', '#f2d873', '#f0a860', '#e67f5c']; for (let y = 3; y <= 75; y += .5) for (let x = 3; x <= 75; x += .5) { if (Math.hypot(x - 39, y - 39) > 35.5) continue; const z = bowlZ(x, y), i = Math.min(7, z / 3.7 | 0), [a, b] = I.pr(x, y, z); I.g.fillStyle = z / 3.7 % 1 < .1 ? '#fff6dc' : cs[i]; I.g.fillRect(a, b, 2, 3); }
    for (let i = 0; i < 260; i++) { const an = i / 260 * TAU, x = 39 + Math.cos(an) * 35.5, y = 39 + Math.sin(an) * 35.5; if (x + y < 78) continue; const [a, b] = I.pr(x, y, bowlZ(x, y)).map(R), [, q] = I.pr(x, y, 0).map(R); I.P.r(a, b, 2, q - b, i % 9 < 1 ? '#5f7088' : x > y ? '#6f8298' : '#8d9fb2').r(a, b, 2, 2, '#dfe8ee'); } const [a, b] = I.pr(39, 39, bowlZ(39, 39)).map(R); I.P.r(a, b - 15, 1, 15, INK).poly([[a + 1, b - 15], [a + 10, b - 11], [a + 1, b - 7]], RED);
  }, live(P, t, pr) { const k = t % 6, n = Math.floor(k * 1.8), f = Math.min(1, k * 1.8 % 1 * 1.6), p = i => { const r = .84 ** i * (i % 2 ? -.82 : 1) * 27; return [39 + r * .74, 39 + r * .7]; }, A = p(n), B = p(n + 1), x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f; for (let i = Math.max(0, n - 4); i <= n; i++) { const q = p(i), [a, b] = pr(q[0], q[1], bowlZ(q[0], q[1])); P.r(a - 1, b - 1, 3, 3, '#ffffff'); } const [a, b] = pr(x, y, bowlZ(x, y)); P.ell(a, b - 5, 5, 5, INK).ell(a, b - 5, 4, 4, '#f6d65a').r(a - 2, b - 8, 2, 2, '#ffffff'); } }
};
function die(I, x, y, z, s, c, [l, r]) { const at = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] }, pip = n => (u, v) => at[n].some(([i, j]) => Math.hypot(u - s * (.24 + i * .26), v - s * (.24 + j * .26)) < s * .095) ? (n === 1 ? RED : INK) : null, p = [pip(l), pip(r), pip(7 - l === r ? 4 : 7 - l)]; I.box(x, y, z, s, s, s, c, { fit: 1, t: (u, v) => p[2](u, v) || lt(c, .3), l: (u, v) => p[0](u, v) || c, r: (u, v) => p[1](u, v) || dk(c, .16) }); }
function cottage(I, rf, w) { I.box(14, 16, 0, 40, 38, 21, w, PK(w)); I.gable(14, 16, 21, 40, 38, 19, rf, { wall: w }); door(I, 54, 28, 12, 16, '#8a5f45'); wl(I, 54, 17, 8, 7, 8); wl(I, 54, 44, 8, 7, 8); wr(I, 54, 23, 8, 8, 8); wr(I, 54, 39, 8, 8, 8); chim(I, 18, 20, 30, 15, '#b98a6e'); for (const x of [16, 43]) { I.box(x, 55, 4, 9, 3, 3, '#a87650'); for (let i = 0; i < 4; i++) { const [a, b] = I.pr(x + 1 + i * 2.2, 57, 7).map(R); I.P.r(a, b - 2, 2, 3, ['#ef7f74', '#ffffff', GOLD, '#f8c3cd'][i]); } } }
const smoke = (P, t, [a, b]) => { for (let i = 0; i < 4; i++) { const k = (t * .16 + i / 4) % 1, r = 2 + k * 5; P.ell(a + Math.sin(t * .8 + i * 2) * 2 + k * 9, b - k * 30, r, r * .8, k > .7 ? 'rgba(255,252,244,.4)' : 'rgba(255,252,244,.82)'); } };
const puff = (P, [a, b], t, c) => { const k = t * .5 % 1; if (k < .6) P.ell(a, b - 2 - k * 18, 2 + k * 5, 2 + k * 4, c); };

/* ── 섬의 큰 상징물 ── */
export const MARK = {
  lighthouse: { top: 128, draw(I) {
    I.cyl(39, 39, 0, 26, 6, '#cfc6ac'); I.cyl(39, 39, 6, 16, 66, CR, { side: (k, v) => { const r = (v / 16 | 0) % 2 === 0, c = r ? RED : CR; return Math.abs(k + .15) < .15 && v % 16 > 5 && v % 16 < 12 && !r ? '#6f9ca6' : k > .45 ? dk(c, .2) : k < -.6 ? dk(c, .06) : c; } });
    I.cyl(39, 39, 72, 20, 3, INK); I.cyl(39, 39, 75, 12, 16, '#bfe0dc', { side: (k) => Math.abs(k * 3 % 1) < .14 ? '#4e5d59' : '#ffeeb0' }); I.cone(39, 39, 91, 15, 15, RED); I.ball(39, 39, 106, 3, GOLD); const [a, b] = I.pr(39, 39, 83).map(R); LIT.P.ell(a, b, 14, 12, '#fff2b0'); door(I, 58, 33, 11, 15, '#8a5f45', 0); for (const [x, y, r] of [[14, 58, 6], [64, 60, 5], [60, 16, 7]]) I.ball(x, y, 0, r, '#b8b09c');
  }, live(P, t, pr, spr, night) { if (night < .3) return; const [a, b] = pr(39, 39, 84), an = t * .5, c = Math.cos(an), L = 210; P.poly([[a, b - 2], [a + c * L, b - 22 + Math.sin(an) * 50], [a + c * L, b + 22 + Math.sin(an) * 50], [a, b + 3]], 'rgba(255,240,176,.22)'); } },
  bigtree: { top: 150, draw(I) {
    const [a, b] = I.pr(39, 44, 0).map(R), F = FOL.autumn; for (let j = 0; j < 84; j++) { const w = 10 + (j < 12 ? (12 - j) * 1.3 : 0) - j * .03; for (let i = -w; i <= w; i++) I.P.p(a + i + Math.sin(j / 18) * 3, b - j, hash(i / 2 | 0, j / 5 | 0, 5) > .8 ? '#6b4a3a' : i < -w * .3 ? '#a87a58' : i > w * .45 ? '#6b4a3a' : '#8a6248'); }
    for (const [x, y, r] of [[-40, -76, 28], [42, -78, 28], [-22, -104, 34], [24, -108, 34], [0, -76, 32], [0, -128, 28], [-52, -94, 18], [54, -98, 18]]) I.leaf(a + x, b + y, r, F, x + 99, .85); I.P.r(a - 7, b - 26, 13, 20, '#5a3b32').ell(a - 1, b - 26, 6, 5, '#5a3b32').r(a + 2, b - 16, 2, 2, GOLD); LIT.P.ell(a, b - 44, 4, 4, '#ffd36a'); I.P.ell(a, b - 44, 5, 5, DARK).ell(a, b - 44, 4, 4, '#ffe9a8');
    I.P.line(a + 34, b - 62, a + 34, b - 14, '#c9a27a').line(a + 46, b - 62, a + 46, b - 12, '#c9a27a').r(a + 32, b - 14, 17, 3, '#a87650'); for (const [x, y] of [[-46, -52], [-14, -56], [18, -54]]) { I.P.line(a + x, b + y, a + x, b + y + 12, '#8a7a70').ell(a + x, b + y + 16, 4, 5, '#f6c65a'); LIT.P.ell(a + x, b + y + 16, 4, 5, '#ffe08a'); }
  } },
  ferris: { top: 142, draw(I) { const [a, b] = I.pr(39, 39, 66).map(R); I.box(10, 26, 0, 58, 28, 5, '#e58a74', { t: flag('#f7dfb8') }); for (const [x, y] of [[-34, 88], [34, 88]]) I.P.line(a, b, a + x, b + y - 4, '#8a5a6c', 5).line(a + 1, b, a + x + 1, b + y - 4, '#f8c3cd', 2); }, live(P, t, pr) { const [a, b] = pr(39, 39, 66).map(R), r = 58; P.ring(a, b, r, r, '#c9515f').ring(a, b, r - 1, r - 1, '#ef7f74').ring(a, b, r - 9, r - 9, '#f8d0d4'); for (let i = 0; i < 8; i++) { const n = i / 8 * TAU + t * .22, x = a + Math.cos(n) * r, y = b + Math.sin(n) * r; P.line(a, b, x, y, '#f3b3ba', 1); } for (let i = 0; i < 8; i++) { const n = i / 8 * TAU + t * .22, x = R(a + Math.cos(n) * r), y = R(b + Math.sin(n) * r), c = FAN[i]; P.r(x - 7, y + 2, 15, 13, INK).r(x - 6, y + 3, 13, 11, c).r(x - 6, y + 5, 13, 4, '#fff6dc').r(x - 6, y + 12, 13, 2, dk(c, .2)).poly([[x - 8, y + 3], [x, y - 4], [x + 9, y + 3]], dk(c, .1)); } P.ell(a, b, 8, 8, '#c9515f').ell(a, b, 5, 5, GOLD); } },
  windmill: { top: 118, draw(I) { I.cyl(39, 39, 0, 27, 5, '#cfc6ac'); for (let z = 5; z < 66; z++) { const r = 21 - (z - 5) * .13; I.cyl(39, 39, z, r, 1, '#fbf0d8', { side: (k) => { const c = z % 9 < 1 ? '#dfcfae' : '#fbf0d8'; return k > .45 ? dk(c, .2) : k < -.6 ? dk(c, .06) : c; } }); } I.cone(39, 39, 66, 17, 20, '#c2694a'); I.ball(39, 39, 85, 2, GOLD); door(I, 59, 33, 12, 17, '#8a5f45'); const [a, b] = I.pr(30, 56, 36).map(R); I.P.r(a - 4, b - 6, 9, 10, CR).r(a - 3, b - 5, 7, 8, '#6f9ca6'); LIT.P.r(a - 3, b - 5, 7, 8, '#ffd36a'); }, live(P, t, pr) { const [a, b] = pr(39, 52, 66).map(R); for (let i = 0; i < 4; i++) { const n = i * Math.PI / 2 + t * .7, c = Math.cos(n), s = Math.sin(n), at = (u, v) => [a + c * u - s * v, b + s * u + c * v]; P.poly([at(9, 0), at(52, 0), at(52, 13), at(9, 9)], '#fff6e0'); for (const u of [18, 29, 40, 51]) { const A = at(u, 0), B = at(u, 12); P.line(A[0], A[1], B[0], B[1], '#d8b98c'); } const A = at(0, 0), B = at(54, 0); P.line(A[0], A[1], B[0], B[1], '#8a5f45', 2); } P.ell(a, b, 4, 4, '#8a5f45').ell(a, b, 2, 2, GOLD); } },
  snowman: { top: 98, draw(I) { const [a, b] = I.pr(39, 42, 0).map(R), bl = (y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const k = Math.hypot(i, j) / r; if (k > 1) continue; const s = (i + j) / r; I.P.p(a + i, b + y + j, s > .75 ? '#c3d3e0' : s > .3 ? '#e2ecf2' : '#ffffff'); } }; bl(-28, 32); bl(-74, 22); I.P.poly([[a - 21, b - 60], [a + 21, b - 60], [a + 23, b - 52], [a - 23, b - 52]], RED).poly([[a + 8, b - 54], [a + 18, b - 54], [a + 20, b - 30], [a + 11, b - 32]], '#b9473a'); I.P.ell(a - 9, b - 78, 2, 3, INK).ell(a + 7, b - 78, 2, 3, INK).poly([[a - 2, b - 74], [a - 2, b - 70], [a + 14, b - 70]], '#f2934e').ell(a - 14, b - 70, 3, 2, '#f8c3cd').ell(a + 14, b - 66, 3, 2, '#f8c3cd'); for (const y of [-40, -28, -16]) I.P.ell(a - 2, b + y, 2, 2, DARK); I.P.line(a - 28, b - 36, a - 48, b - 54, '#6b4a3a', 3).line(a + 28, b - 36, a + 48, b - 52, '#6b4a3a', 3); I.P.r(a - 14, b - 114, 29, 20, '#4e6fa0').r(a - 14, b - 100, 29, 4, GOLD).r(a - 21, b - 95, 43, 4, '#3a5680'); } },
  clocktower: { top: 118, draw(I) { const c = '#f0e2c4'; I.box(18, 18, 0, 42, 42, 5, '#cdbb95'); I.box(23, 23, 5, 32, 32, 56, c, BR(c)); I.box(20, 20, 61, 38, 38, 4, '#fbf3df'); I.box(26, 26, 65, 26, 26, 12, c); I.spire(22, 22, 77, 34, 34, 28, '#5b82b5'); door(I, 55, 33, 12, 17, DARK, 5); const [a, b] = I.pr(39, 55, 44).map(R); I.P.ell(a, b, 13, 13, DARK).ell(a, b, 11, 11, '#ffffff').r(a, b - 8, 2, 9, INK).r(a, b, 7, 2, INK); LIT.P.ell(a, b, 11, 11, '#ffefb0'); pole(I, 39, 39, 104, 9, GOLD); } },
  crane: { top: 132, draw(I) { const c = '#f2bd45', L = (a, b, t = 2) => I.line(a, b, dk(c, .22), t); I.box(26, 26, 0, 26, 26, 6, '#a7a59a'); for (let z = 6; z < 84; z += 13) { for (const [x, y] of [[32, 46], [46, 46], [46, 32]]) I.line([x, y, z], [x, y, z + 13], c, 3); L([32, 46, z], [46, 46, z + 13]); L([46, 46, z], [46, 32, z + 13]); I.line([32, 46, z + 13], [46, 46, z + 13], c, 2); I.line([46, 46, z + 13], [46, 32, z + 13], dk(c, .16), 2); } I.box(30, 30, 84, 18, 18, 13, '#fbf3df'); wl(I, 48, 34, 87, 10, 7); I.box(29, 29, 97, 20, 20, 3, RED); for (let x = -20; x < 96; x += 9) { I.line([x, 40, 100], [x + 9, 40, 100], c, 3); I.line([x, 40, 109], [x + 9, 40, 109], c, 2); I.line([x, 40, 100], [x + 9, 40, 109], dk(c, .2), 1); I.line([x, 40, 109], [x, 40, 100], c, 1); } I.box(-22, 35, 92, 14, 10, 9, '#8d8a86'); }, live(P, t, pr, spr, night) { const s = 70 + Math.sin(t * .3) * 18, [a, b] = pr(s, 40, 99).map(R), h = 42 + R(Math.sin(t * .5) * 9); P.r(a, b, 1, h, '#6b5f66').r(a - 9, b + h, 19, 4, '#a87650').poly([[a - 9, b + h], [a, b + h - 8], [a + 10, b + h]], '#d9b98c').r(a - 9, b + h + 4, 19, 1, DARK); if (night > .3 && t % 1.6 < .8) { const [p, q] = pr(96, 40, 111); P.ell(p, q, 3, 3, '#ff5a4a'); } } }
};
/* 출발 섬 한가운데의 분수와 집 두 채 */
const COTTAGE = { top: 60, draw(I, i) { cottage(I, ['#5f9c98', '#d98a5e', '#8f86c0'][i], ['#fbf3df', '#fff6dc', '#f6ead6'][i]); }, live(P, t, pr) { smoke(P, t, pr(20, 22, 48)); } };
const SPRING = { top: 56, draw(I) { I.cyl(39, 39, 0, 20, 5, '#e9dcc0', { t: '#f6ecd4' }); I.disc(39, 39, 17, 6, (x, y) => water('#7fcbd8')(x + 40, y + 40)); I.cyl(39, 39, 5, 4, 18, '#fbf3df'); I.cyl(39, 39, 22, 9, 3, '#e9dcc0', { t: '#a9e2ea' }); const [a, b] = I.pr(39, 39, 28).map(R); I.P.grid(['#######', '##....#', '.##....', '..##...', '...##..', '..##...', '.##....', '##....#', '#######'].flatMap(r => [r, r]).map(r => [...r].map(c => c + c).join('')), { '#': GOLD }, a - 7, b - 18); }, live(P, t, pr) { for (let i = 0; i < 26; i++) { const k = (i / 26 + t * .5) % 1, d = i % 2 ? 1 : -1, [a, b] = pr(39 + d * (7 + k * 8), 39 - d * (7 + k * 8) * .2 + (i % 3) * 3 - 3, 25 - k * k * 19 + k * 3); P.r(a, b, 2, 2, i % 3 ? '#c8f0f6' : '#ffffff'); } } };

/* ── 섬 한 장 ── */
/* 물건 수에 따라 앉히는 자리 [오른쪽, 아래] — 뒤에서 앞으로. 가운데 마당은 늘 비워 둠 */
const SLOT = {
  1: [[0, -.14]], 2: [[-.34, -.08], [.34, -.08]], 3: [[0, -.42], [-.46, .04], [.46, .04]],
  4: [[-.29, -.31], [.29, -.31], [-.29, .31], [.29, .31]],
  5: [[0, -.46], [-.36, -.2], [.36, -.2], [-.25, .33], [.25, .33]],
  6: [[0, -.48], [-.3, -.3], [.3, -.3], [-.5, .01], [-.29, .31], [.29, .31]],
  7: [[0, -.48], [-.3, -.3], [.3, -.3], [-.49, .01], [.49, .01], [-.29, .31], [.29, .31]]
};
/* 작은 체험 집 마흔여덟 채 (skyplace.js) */
Object.assign(PLACE, skyplace({ door, wl, wr, chim, pole, PK, BT, BR, awning, bunting, acornAt, smoke, puff, flag, sand, water, lit: () => LIT }));
const LOW = new Set(['dice', 'interest', 'descent', 'tangent', 'machine', 'fountain', ...Object.keys(PLACE).filter(k => PLACE[k].low)]);
export const sizeOf = (r, n) => R(Math.max(130 + r * 8.2, [300, 300, 340, 400, 452, 500, 540, 572][Math.min(7, n)]) / 2) * 2;
/* i: { id, theme, S, open, places: [장소…], mark: 상징물 이름, ends: [[dx, dy]… 다리가 뻗는 쪽(화면)], acorns: [id…], folk: 수 } */
export function island(i) {
  const L = lookOf(i, i.season), S = i.S, c = S / 2, seed = [...i.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 7) & 1023, HEAD = 176, DEP = R(84 + S * .3), W = S * 2 + 60, H = HEAD + S + DEP + 40, ox = S + 30, oy = HEAD + c, CX = ox, CY = oy - c;
  const wash = i.open ? q => q : q => mix(q, '#e9e6e0', .56);
  const mask = new Uint8Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = (x + .5 - c) / c, v = (y + .5 - c) / c; if (u * u + v * v < .62) { mask[y * S + x] = 1; continue; } if (Math.abs(u) > .971 || Math.abs(v) > .971) continue; const a = Math.atan2(v, u), r = (Math.abs(u) ** 2.6 + Math.abs(v) ** 2.6) ** (1 / 2.6), lim = .97 - noise(Math.cos(a) * 2.3 + 9 + seed, Math.sin(a) * 2.3 + 9, 3) * .15 - noise(Math.cos(a) * 13 + 40, Math.sin(a) * 13 + 40 + seed, 4) * .03; mask[y * S + x] = r < lim ? 1 : 0; }
  const ins = (x, y) => x >= 0 && y >= 0 && x < S && y < S && mask[(y | 0) * S + (x | 0)] === 1, deep = (x, y, m) => ins(x - m, y) && ins(x + m, y) && ins(x, y - m) && ins(x, y + m);
  const gd = (a, b) => [c + b * c + a * c, c + b * c - a * c], px = (x, y, z = 0) => [CX + x - y - ox, CY + (x + y) / 2 - z - oy];                 // px: 섬 가운데에서 잰 화면 자리
  /* 다리가 닿는 자리 */
  const ends = i.ends.map(([dx, dy]) => { let gx = dy + dx / 2, gy = dy - dx / 2; const l = Math.hypot(gx, gy) || 1; gx /= l; gy /= l; let t = 0; while (ins(c + gx * t, c + gy * t)) t += 1; t -= 5; return { x: c + gx * t, y: c + gy * t, at: px(c + gx * t, c + gy * t) }; });
  /* 자리 나누기: 큰 것(상징물)은 뒤로, 낮은 것은 앞으로 */
  const things = i.places.map(p => ({ id: p.id, kind: PLACE[p.kind] ? p.kind : 'house', A: PLACE[p.kind] || PLACE.house, x0: p.at[0], tall: LOW.has(p.kind) ? 0 : 1 }));
  if (i.mark && MARK[i.mark]) things.push({ mark: i.mark, A: MARK[i.mark], x0: -1e3, tall: 3 });
  if (i.id === 'home') things.push({ deco: 0, A: COTTAGE, tall: 2, x0: 0 }, { deco: 1, A: COTTAGE, tall: 2, x0: 1 });
  things.length = Math.min(things.length, 7); const slots = SLOT[things.length] || []; things.sort((a, b) => b.tall - a.tall || a.x0 - b.x0);
  const K = things.length === 1 ? 1.65 : BK;                 // 하나뿐인 섬에서는 그것을 크게
  things.forEach((t, n) => { [t.x, t.y] = gd(...slots[n]); t.k = K; t.bx = t.x - FOOT * K / 2; t.by = t.y - FOOT * K / 2; });
  if (i.id === 'home') things.push({ A: SPRING, x: c, y: c + 6, bx: c - FOOT * .5, by: c + 6 - FOOT * .5, k: 1, small: 34, still: true });
  /* 길: 가운데 마당에서 다리와 장소 앞으로 */
  const hub = [c + (things.length === 1 ? 46 : 8), c + (things.length === 1 ? 46 : 8)], HR = i.id === 'home' ? 50 : things.length > 4 ? 34 : 26, seg = [...ends.map(e => [hub, [e.x, e.y]]), ...things.filter(t => !t.still).map(t => [hub, [t.x, t.y + 46]])];
  const line = seg.map(([a, b]) => { const ux = b[0] - a[0], uy = b[1] - a[1]; return [a[0], a[1], ux, uy, ux * ux + uy * uy || 1]; });
  const segD = (x, y) => { let m = 1e18; for (const q of line) { const X = x - q[0], Y = y - q[1]; let k = (X * q[2] + Y * q[3]) / q[4]; k = k < 0 ? 0 : k > 1 ? 1 : k; const p = X - q[2] * k, r = Y - q[3] * k, d = p * p + r * r; if (d < m) m = d; } return Math.sqrt(m); };
  const road = new Uint8Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (mask[y * S + x]) { const q = segD(x, y); road[y * S + x] = q < 5 || (q < 10 && q + noise(x / 14, y / 14, 8) * 5 - 2.5 < 7.5) || (x - hub[0]) ** 2 + (y - hub[1]) ** 2 < HR * HR ? 1 : 0; }
  const isR = (x, y) => x >= 0 && y >= 0 && x < S && y < S && road[(y | 0) * S + (x | 0)] === 1;
  const main = new Buf(W, H), lit = new Buf(W, H), sB = new Buf(W, H), sL = new Buf(W, H);
  const T = pencil(main, CX, CY), Q = pencil(sB, CX, CY); LIT = pencil(sL, CX, CY);
  under(main, i, L, { S, W, H, CX, CY, ox, oy, mask, seed, wash, DEP });
  T.flat(0, 0, S, S, 0, (x, y) => { if (!ins(x, y)) return null; let q; if (isR(x, y)) { q = L.p(x, y); if (!isR(x - 1.6, y) || !isR(x, y - 1.6)) q = dk(q, .16); } else { q = L.g(x, y); if (isR(x + 1.5, y) || isR(x, y + 1.5) || isR(x - 1.5, y) || isR(x, y - 1.5)) q = dk(q, .1); } if (!ins(x + 2, y) || !ins(x, y + 2)) q = lt(q, .4); else if (!ins(x - 2, y) || !ins(x, y - 2)) q = dk(q, .08); return wash(q); });
  /* 그림자 */
  for (const t of things) if (!t.still) T.flat(t.x - 30, t.y - 34, 98, 84, 0, (u, v) => { const x = t.x - 30 + u, y = t.y - 34 + v; return ins(x, y) && (u + v | 0) % 2 && Math.hypot((u - 49) / 50, (v - 42) / 42) < 1 ? 'rgba(70,56,80,.2)' : null; });
  const objs = [], spots = [], solid = [], put = (k, fn, sel = .3, box) => objs.push([k, fn, sel, box]);
  for (const t of things) put(t.x + t.y + (t.small ? 0 : 20), () => { const bx = t.bx, by = t.by, sh = b => pencil(b, CX + R(bx - by), CY + R((bx + by) / 2)); LIT = sh(sL); t.A.draw(big(sh(sB), t.k || BK), t.deco || 0); LIT = pencil(sL, CX, CY); }, .3, t.small ? null : [t.bx + FOOT * t.k - 6, t.by + FOOT * t.k - 6]);
  /* 나무와 꽃 */
  const free = (x, y, r) => { if (!deep(x, y, r * .7 + 3)) return false; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (isR(x + a, y + b)) return false; for (const t of things) { const m = t.small || 40 * t.k; if (Math.abs(x - t.x) < m + r && Math.abs(y - t.y) < m + r) return false; if (!t.small && x < t.x + 40 && y < t.y + 40 && x + y > t.x + t.y - 190 && Math.abs((x - y) - (t.x - t.y)) < 74 && x + y < t.x + t.y) return false; } return spots.every(p => Math.hypot(p[0] - x, p[1] - y) > r + p[2]); };
  const find = (r, s, n = 260, ok) => { for (let k = 0; k < n; k++) { const x = hash(k, seed, s) * S, y = hash(k, seed, s + 1) * S; if ((!ok || ok(x, y)) && free(x, y, r)) { spots.push([x, y, r]); return [x, y]; } } return null; };
  if (L.pool) for (let r = L.pool[0]; r > 10; r -= 3) { const p = find(r + 4, 51); if (p) { D.pool(T, p[0], p[1], r, L.pool[1], seed); solid.push([p[0], p[1], r]); break; } }
  /* 주민이 설 자리 · 도토리 자리: 길가의 빈 땅 */
  const near = (x, y) => segD(x, y) < 26 && x + y > S * .72, folk = [], acorns = [];
  for (let k = 0; k < (i.folk || 0) + 1; k++) { const p = find(11, 61 + k * 2, 500, near) || find(8, 71 + k * 2, 500); if (p) { folk.push(px(...p)); if (k < (i.folk || 0)) solid.push([p[0], p[1], 7]); } }
  for (const id of i.acorns || []) { let p = find(6, 200 + acorns.length * 2, 200); for (let k = 0; !p && k < 999; k++) { const x = hash(k, seed, 301) * S, y = hash(k, seed, 302) * S; if (deep(x, y, 9) && x + y > S * .9 && things.every(t => Math.abs(x - t.x) > 30 * (t.k || 1) + 6 || Math.abs(y - t.y) > 30 * (t.k || 1) + 6)) spots.push(p = [x, y, 5]); } if (p) acorns.push({ id, at: px(...p) }); }
  if (!i.open) { const [x, y] = [hub[0], hub[1] - 4]; put(x + y + 30, () => { const [a, b] = Q.pr(x, y).map(R); Q.P.r(a - 12, b - 24, 3, 25, WOOD).r(a + 10, b - 24, 3, 25, WOOD).r(a - 20, b - 36, 41, 18, '#d9b98c').r(a - 20, b - 19, 41, 2, WOOD).r(a - 17, b - 33, 35, 12, '#fbf3df').r(a - 4, b - 29, 9, 6, GOLD).r(a - 2, b - 32, 5, 4, DARK).r(a - 1, b - 31, 3, 3, '#fbf3df'); }); spots.push([x, y, 16]); }
  /* 등불 · 벤치 */
  const lamps = []; for (let k = 0; k < 5; k++) { const p = find(5, 81 + k * 2, 400, (x, y) => { const q = segD(x, y); return q > 9 && q < 18 && lamps.every(l => Math.hypot(l[0] - x, l[1] - y) > 62); }); if (p) { lamps.push(p); solid.push([p[0], p[1], 3]); } if (p) put(p[0] + p[1], () => { D.lamp(Q, p[0], p[1]); const [a, b] = Q.pr(p[0], p[1]).map(R); LIT.P.r(a - 2, b - 28, 5, 6, '#ffe28a'); }); }
  for (let k = 0; k < 2; k++) { const p = find(13, 101 + k * 2, 300, (x, y) => segD(x, y) < 30 && x + y > S * .8); if (p) solid.push([p[0], p[1], 11]); if (p) put(p[0] + p[1], () => { const [x, y] = p; Q.box(x - 10, y - 2, 0, 2, 5, 4, DARK); Q.box(x + 8, y - 2, 0, 2, 5, 4, DARK); Q.box(x - 11, y - 3, 4, 22, 6, 1, '#c9a27a', { t: (u, v) => (v | 0) % 3 === 2 ? '#a87650' : '#d9b98c' }); Q.box(x - 11, y - 3, 6, 22, 1, 5, '#b98a5e'); }); }
  const N = L.nat, tries = R(S * S / 420);
  for (let k = 0; k < tries; k++) {
    const x = hash(k, seed, 11) * S, y = hash(k, seed, 12) * S, w = hash(k, seed, 13), edge = Math.max(Math.abs(x - c), Math.abs(y - c)) > c * .66; let [kind, fol] = (k < tries * .36 ? (edge || w < .3 ? N[0] : w < .55 ? N[2] : w < .75 ? N[3] : 'flowers') : w < .55 ? 'flowers' : 'tuft').split(':'); fol = fol || N[1];
    const r = kind === 'flowers' ? 9 : kind === 'tuft' ? 4 : kind === 'bush' || kind === 'stump' ? 8 : 11; if (!D[kind] || !free(x, y, r)) continue; spots.push([x, y, r]); if (kind !== 'flowers' && kind !== 'tuft') solid.push([x, y, r > 9 ? 5 : 6]);
    const size = R(kind === 'pine' ? 24 + hash(k, seed, 14) * 14 : kind === 'bush' ? 5 + hash(k, seed, 14) * 3 : 9 + hash(k, seed, 14) * 6), fl = kind === 'flowers' || kind === 'tuft';
    put(fl ? -1e4 + x + y : x + y, () => D[kind](Q, x, y, size, fol, k + 2), fl ? 0 : .3);
  }
  objs.sort((a, b) => a[0] - b[0]); const occ = new Uint16Array(W * H), depth = [null]; let oid = 0;
  for (const [k, fn, sel, box] of objs) { depth[++oid] = box ? { box } : { k }; fn(); if (!i.open) for (let y = Math.max(0, sB.y0); y <= sB.y1; y++) for (let x = Math.max(0, sB.x0); x <= sB.x1; x++) { const n = y * W + x, q = sB.d[n]; if (q >>> 24) { const f = s => (q >> s & 255) + ((s === 0 ? 233 : s === 8 ? 230 : 224) - (q >> s & 255)) * .56; sB.d[n] = (q & 0xff000000 | f(16) << 16 | f(8) << 8 | f(0)) >>> 0; } } stamp(sB, sL, main, lit, sel, occ, k < 0 ? 0 : oid); }
  const lives = [], hits = {}, tops = {};
  for (const t of things) {
    const k = t.k || BK, sx = R(t.bx - t.by) - S * 0, bpx = (x, y, z = 0) => [CX - ox + R(t.bx - t.by) + (x - y) * k, CY - oy + R((t.bx + t.by) / 2) + (x + y) / 2 * k - z * k];
    if (t.A.live && i.open) lives.push({ fn: t.A.live, pr: bpx, k: sx, box: [t.bx + FOOT * t.k - 6, t.by + FOOT * t.k - 6] });
    const m = bpx(39, 39); if (t.id) { const q = k / BK; hits[t.id] = [m[0] - 84 * q, m[1] - t.A.top * q, m[0] + 84 * q, m[1] + 44 * q]; tops[t.id] = [m[0], m[1] - t.A.top * 1.02 * q]; } else if (t.mark) hits['*mark'] = [m[0] - 50, m[1] - t.A.top, m[0] + 50, m[1] + 30];
  }
  if (L.fall && i.open) { const F = L.fall, ed = main.edge; lives.push({ fn(P, t) { for (let n = 0; n < 26; n++) { const x = F[0] + 2 + hash(n, 1, 2) * (F[1] - 4) | 0, y = ed[ox + x]; if (!y) continue; const k = (t * .9 + hash(n, 2, 2)) % 1; P.r(x, y - oy + k * 74, 1, 5, '#ffffff'); } for (let n = 0; n < 5; n++) { const k = (t * .4 + n / 5) % 1; P.ell(F[0] + F[1] * hash(n, 4, 2), (ed[ox + F[0] + 6] || oy) - oy + 74 + k * 10, 4 + k * 6, 3 + k * 3, 'rgba(240,252,252,.5)'); } }, pr: null }); }
  /* (건물 뒤쪽은 어차피 가려지므로 조금 더 바짝 다가갈 수 있게) */
  /* 걸을 수 있는 칸: 가장자리·건물·나무·주민·연못을 뺀 땅 가운데 서로 이어진 가장 큰 덩어리 */
  const GG = 4, NN = Math.ceil(S / GG), cells = new Uint8Array(NN * NN), land = new Uint8Array(NN * NN), fronts = {};
  for (let q = 0; q < NN; q++) for (let p = 0; p < NN; p++) {
    const x = (p + .5) * GG, y = (q + .5) * GG; if (!ins(x, y)) continue; land[q * NN + p] = 1; if (!deep(x, y, 5)) continue;
    if (things.some(t => t.small ? Math.hypot(x - t.x, y - t.y) < 27 : x > t.bx + 24 * t.k && y > t.by + 24 * t.k && x < t.bx + (FOOT - 2) * t.k && y < t.by + (FOOT - 2) * t.k) || solid.some(o => Math.hypot(x - o[0], y - o[1]) < o[2] + 4)) continue; cells[q * NN + p] = 1;
  }
  { let best = 0, bn = 0, tag = 1; const of = new Int32Array(NN * NN); for (let a = 0; a < NN * NN; a++) if (cells[a] && !of[a]) { let n = 0; const st = [a]; of[a] = ++tag; while (st.length) { const b = st.pop(), x = b % NN; n++; for (const j of [b - NN, b + NN, x ? b - 1 : -1, x < NN - 1 ? b + 1 : -1]) if (j >= 0 && j < NN * NN && cells[j] && !of[j]) { of[j] = tag; st.push(j); } } if (n > bn) { bn = n; best = tag; } } for (let a = 0; a < NN * NN; a++) if (cells[a] && of[a] !== best) cells[a] = 0; }
  for (const t of things) if (t.id || t.mark) fronts[t.id || '*mark'] = [t.x, t.by + FOOT * t.k + 10];
  return { walk: { g: GG, n: NN, cells, land }, occ, depth, fronts, id: i.id, W, H, ox, oy, S, can: main.canvas(), glow: lit.canvas(), lives, hits, tops, folk, acorns, ends, hub: px(...hub) };
}

/* 섬 밑: 풀 끝자락 → 흙 → 거꾸로 선 바위, 그리고 덩굴·고드름·수정·폭포 */
function under(b, i, L, { S, W, CX, CY, ox, mask, seed, wash, DEP }) {
  const edge = b.edge = new Int32Array(W), put = (x, y, q) => { b.fillStyle = wash(q); b.fillRect(x, y, 1, 1); }, c = S / 2;
  let x0 = W, x1 = 0;
  for (let X = 0; X < W; X++) { const a = X + .5 - CX; for (let Y = CY + S; Y > CY; Y--) { const q = (Y + .5 - CY) * 2, x = (a + q) / 2 | 0, y = (q - a) / 2 | 0; if (x >= 0 && y >= 0 && x < S && y < S && mask[y * S + x]) { edge[X] = Y; break; } } if (edge[X]) { if (X < x0) x0 = X; if (X > x1) x1 = X; } }
  const lean = (hash(seed, 1, 9) - .5) * c * .4, HG = L.hang, lip = L.lip || dk(L.g(20, 20), .14), soil = L.soil || ['#a37860', '#7f5a4a'], [RK, RD] = L.rock, side = (x1 - x0) / 2, mid = (x0 + x1) / 2, big = DEP * .82;
  for (let X = x0; X <= x1; X++) {
    const e = edge[X]; if (!e) continue; const s = X - mid, u = Math.min(1, Math.abs(s - lean) / (s < lean ? side + lean : side - lean)), q = X / 3 | 0;
    let dep = big * (1 - u ** 1.7) + (noise(X / 17, seed, 5) - .4) * 58 * (1 - u * .7) + (hash(q, seed, 7) - .5) * 7; dep = Math.min(DEP, Math.max(11 + hash(q, seed, 3) * 5, dep));
    for (let j = 1; j < dep; j++) {
      const right = s > lean * .4 + (noise(j / 9, seed, 6) - .5) * 56, drip = 4 + hash(X >> 1, seed, 2) * 5; let k;
      if (j < drip) k = right ? dk(lip, .18) : lip; else if (j < 13 + noise(X / 9, seed, 4) * 6) k = hash(q, j >> 1, 5) > .8 ? lt(soil[0], .16) : right ? soil[1] : soil[0];
      else { const n = noise((X + j * .5) / 14, (j + seed * 9) / 22, 6), v = noise((X - j * .4) / 7, j / 13 + seed, 2); k = right ? RD : RK; k = n > .62 ? lt(k, .18) : n < .36 ? dk(k, .13) : k; if (v > .74) k = lt(k, .1); if (Math.abs(n - .62) < .016 || Math.abs(n - .36) < .016) k = dk(k, .2); k = mix(k, '#8d93b4', Math.min(.55, j / dep * .5)); }
      if (j > dep - 1.6) k = '#5d5566'; put(X, e + j, k);
    }
  }
  const HC = { vine: ['#6f9a56', '#c9de8c', '#a9c975'], moss: ['#5f9c88', '#b9e6d0', '#8cc3a9'], leaf: ['#a85a3c', '#f0c27a', '#dd8d4c'], petal: ['#8aa865', '#ffd9df', '#f0a9b8'] }[HG];
  if (HC) for (let n = 0; n < W / 24; n++) { const X = x0 + 8 + hash(n, seed, 21) * (x1 - x0 - 16) | 0, l = 10 + hash(n, seed, 22) * 34; if (!edge[X]) continue; for (let j = 0; j < l; j++) { const w = R(Math.sin(j / 4 + n) * 1.3); put(X + w, edge[X] + j, HC[0]); if (j % 3 === 1) { put(X + w + (j % 2 ? 1 : -1), edge[X] + j, HC[j % 2 ? 1 : 2]); put(X + w + (j % 2 ? 2 : -2), edge[X] + j, HC[2]); } } }
  if (HG === 'ice') for (let n = 0; n < W / 9; n++) { const X = x0 + 6 + hash(n, seed, 21) * (x1 - x0 - 12) | 0, l = 6 + hash(n, seed, 22) * 21; if (!edge[X]) continue; for (let j = 0; j < l; j++) { const w = j < l * .35 ? 2 : j < l * .7 ? 1 : 0; for (let k = 0; k <= w; k++) put(X + k - (w >> 1), edge[X] + 2 + j, k ? '#a9cfe0' : '#eefafd'); } }
  for (let n = 0; n < S / 38; n++) { const X = R(mid + (hash(n, seed, 31) - .5) * (x1 - x0) * .62), Y = edge[X] + 24 + hash(n, seed, 32) * DEP * .32 | 0, h = 6 + hash(n, seed, 33) * 6 | 0, a = L.a; for (let j = -h; j <= h; j++) { const w = R((1 - Math.abs(j) / h) * 4); for (let k = -w - 1; k <= w + 1; k++) put(X + k, Y + j, Math.abs(k) > w ? dk(a, .5) : k < 0 ? lt(a, .5) : k === 0 ? lt(a, .1) : dk(a, .14)); } }
  if (L.fall) for (let x = L.fall[0]; x < L.fall[0] + L.fall[1]; x++) { const X = ox + x, e = Math.min(x - L.fall[0], L.fall[0] + L.fall[1] - 1 - x), l = 74 + e * 2 + hash(x, 1, 41) * 22; for (let j = -3; j < l; j++) { const k = hash(x >> 1, (j + hash(x >> 1, 3, 4) * 40) / 9 | 0, 42), a = 1 - Math.max(0, j - l * .5) / (l * .5); if (a < 1 && hash(x, j, 43) > a) continue; put(X, edge[X] + j, e < 1 ? '#f2fbfa' : k > .7 ? '#ffffff' : k > .4 ? '#d2f1ee' : '#9adadd'); } }
}

/* ── 출렁다리: 화면의 두 점 사이. 널빤지는 땅에서 잰 방향으로 놓임. 긴 다리는 가운데 작은 돌섬에서 쉼 ── */
export function bridge(A, B, o = {}) {
  const dx = B[0] - A[0], dy = B[1] - A[1], gx = dy + dx / 2, gy = dy - dx / 2, len = Math.hypot(gx, gy), ux = gx / len, uy = gy / len, vx = -uy, vy = ux, pad = 70;
  const x0 = Math.min(A[0], B[0]) - pad, y0 = Math.min(A[1], B[1]) - pad, w = R(Math.abs(dx) + pad * 2), h = R(Math.abs(dy) + pad * 2 + 70), main = new Buf(w, h), nil = new Buf(w, h), sB = new Buf(w, h), I = pencil(sB, R(A[0] - x0), R(A[1] - y0)), pt = (u, v, z) => I.pr(ux * u + vx * v, uy * u + vy * v, z);
  const parts = Math.max(1, R(len / 230)), sg = len / parts, zz = u => { const k = u % sg / sg; return u >= len - .01 ? 0 : -Math.min(20, sg * .075) * 4 * k * (1 - k); }, HW = 8;
  for (let p = 1; p < parts; p++) { const [cx, cy] = pt(p * sg, 0, 0).map(R), r = 32; for (let x = -r; x <= r; x++) { const u = Math.abs(x) / r, e = Math.sqrt(1 - u * u) * r / 2, dp = (1 - u ** 1.5) * 40 + hash(x >> 1, p, 3) * 7 + 5; for (let j = 0; j < dp; j++) { const n = noise((x + j * .5) / 8, j / 11, 6), q = x > 0 ? '#86767a' : '#b7a08c'; I.g.fillStyle = j < 3 ? '#92b566' : j < 9 ? '#a37860' : mix(n > .6 ? lt(q, .14) : n < .36 ? dk(q, .12) : q, '#8d93b4', j / dp * .5); I.g.fillRect(cx + x, R(cy + e) + j, 1, 1); } } const g = grass(G.meadow); for (let y = -r / 2; y <= r / 2; y++) for (let x = -r; x <= r; x++) if (Math.hypot(x, y * 2) < r) { I.g.fillStyle = g(x + 60, y * 2 + 60); I.g.fillRect(cx + x, cy + y, 1, 1); } I.leaf(cx - 17, cy - 3, 6, FOL.green, p, .8); stamp(sB, nil, main, nil, .3); }
  const rail = v => { for (let p = 0; p < parts; p++) for (const u of [p * sg + 2, (p + 1) * sg - 2]) { const [a, b] = pt(u, v, zz(u)).map(R); I.P.r(a - 1, b - 15, 4, 17, WOOD).r(a - 1, b - 15, 1, 17, '#b98a5e').r(a - 2, b - 17, 6, 2, '#d9b98c'); } for (let u = 0; u < len; u++) { const z = zz(u), [a, b] = pt(u, v, z + 12); I.P.r(a, b, 2, 1, '#e4c896').r(a, b + 1, 2, 1, '#8a5f45'); if ((u | 0) % 9 === 4) I.P.r(a, b + 2, 1, 10, '#b98a5e'); } };
  rail(-HW);
  for (let u = 0; u < len; u += 6) { const n = u / 6 | 0, q = ['#c9a27a', '#dcbd90', '#b98f66'][hash(n, 2, 8) * 3 | 0], z = zz(u), e = Math.min(len, u + 4.6), t = zz(e); I.P.poly([pt(u, -HW, z - 2), pt(e, -HW, t - 2), pt(e, HW, t - 2), pt(u, HW, z - 2)], '#7a5542'); I.P.poly([pt(u, -HW, z), pt(e, -HW, t), pt(e, HW, t), pt(u, HW, z)], q); const a = pt(u, -HW, z), b = pt(u, HW, z); I.P.line(a[0], a[1], b[0], b[1], lt(q, .24)); }
  stamp(sB, nil, main, nil, .3); rail(HW); stamp(sB, nil, main, nil, .3); const fr = new Buf(w, h); rail(HW); stamp(sB, nil, fr, nil, .3);
  if (o.shut) for (let n = 0; n < main.d.length; n++) { const q = main.d[n]; if (q >>> 24) { const f = s => (q >> s & 255) + ((s === 0 ? 233 : s === 8 ? 230 : 224) - (q >> s & 255)) * .5; main.d[n] = (0xff000000 | f(16) << 16 | f(8) << 8 | f(0)) >>> 0; } }
  return { can: main.canvas(), front: o.shut ? null : fr.canvas(), x: R(A[0]) - R(A[0] - x0), y: R(A[1]) - R(A[1] - y0) };
}

/* ── 떠다니는 것들 ── */
const spr = (w, h, cx, cy, fn, line = .3) => { const s = sheet(w, h, cx, cy, fn, line); return s; };
export const sprites = () => ({
  die: [[1, 2], [2, 3], [3, 5], [4, 1], [5, 4], [6, 2]].map(f => spr(70, 80, 35, 44, I => die(big(I), 0, 0, 0, 17, '#dff0fa', f))),
  acorn: spr(24, 26, 12, 22, I => acornAt(I, 0, 0, 0, 1)).c,
  basket: spr(110, 150, 55, 132, I => { const P = I.P; for (let j = -46; j <= 46; j++) for (let i = -40; i <= 40; i++) { const y = j / 46, w = j < 6 ? 40 * Math.sqrt(Math.max(0, 1 - ((j - 4) / 50) ** 2)) : 40 * Math.sqrt(Math.max(0, 1 - ((j - 6) / 46) ** 2)) * (1 - y * .12); if (Math.abs(i) > w) continue; const s = Math.asin(Math.max(-1, Math.min(1, i / (w || 1)))) / Math.PI * 7 + 3.5 | 0, q = [RED, CR, '#6fb6e0', CR, GOLD, CR, '#8cc3a9'][s] || CR, l = i / 40 + j / 60; P.p(55 + i, 50 + j, l > .5 ? dk(q, .2) : l < -.6 ? lt(q, .35) : q); } for (const x of [-15, 14]) P.line(55 + x * 1.25, 94, 55 + x, 114, '#8a7a70'); P.r(39, 93, 32, 3, '#b9473a'); }),
  wicker: spr(50, 34, 25, 30, I => { for (let j = 0; j < 20; j++) for (let i = -17; i <= 17; i++) if (Math.abs(i) < 17 - j * .22) I.P.p(25 + i, 8 + j, j < 3 ? '#e2bf8a' : ((i >> 2) + (j >> 1)) % 2 ? '#c08a56' : '#a87344'); }),
  islets: Array.from({ length: 7 }, (_, k) => { const r = 13 + k % 3 * 5, L = LOOK[['home', 'common2', 'library', 'ai', 'math1', 'econ', 'geo'][k]]; return spr(120, 140, 60, 56, I => { const W = R(r * 1.41); for (let x = -W; x <= W; x++) { const u = Math.abs(x) / W, e = Math.sqrt(1 - u * u) * W / 2, dp = (1 - u ** 1.5) * (22 + k % 3 * 9) + hash(x >> 1, k, 3) * 5 + 3; for (let j = 0; j < dp; j++) { const n = noise((x + j * .5) / 6, j / 9 + k, 6), q = x > 0 ? L.rock[1] : L.rock[0]; I.g.fillStyle = j < 2 + hash(x, k, 2) * 2 ? L.lip || dk(L.g(20, 20), .1) : j < 6 ? (L.soil || ['#a37860'])[0] : mix(n > .6 ? lt(q, .14) : n < .36 ? dk(q, .12) : q, '#a9b0cc', j / dp * .5); I.g.fillRect(60 + x, R(56 + e) + j, 1, 1); } } I.disc(0, 0, r, 0, (x, y) => L.g(x + 60, y + 60)); const N = L.nat; D[N[0]](I, -3, -3, N[0] === 'pine' ? 22 : 9, N[1], k + 3); if (k % 3) D[N[2].split(':')[0]](I, 7, 5, 5, N[1], k + 5); }, .24).c; }),
  clouds: Array.from({ length: 6 }, (_, k) => { const n = 5 + k, w = 90 + k * 26, h = 50 + k * 5, c = PXcv(w, h), P = PX.pen(PX.ctx(c)), b = Array.from({ length: n }, (_, i) => [20 + (w - 40) * (i / (n - 1)), h - 14 - hash(i, k, 3) * (h * .32) * Math.sin(Math.PI * (i + .5) / n), 11 + hash(i, k, 4) * 9 * Math.sin(Math.PI * (i + .5) / n) + 3]); for (const [x, y, r] of b) P.ell(x, y + 2, r, r * .72, '#dfe9ee'); for (const [x, y, r] of b) P.ell(x, y, r, r * .7, '#f6faf8'); for (const [x, y, r] of b) P.ell(x - 1, y - 3, r - 3, r * .5, '#ffffff'); return c; })
});
const PX = window.PX, PXcv = PX.cv;
