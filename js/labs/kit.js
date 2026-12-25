/* 새 체험(js/labs/*.js)들이 같이 쓰는 그림 도구. labs.js 의 LAB.kit 에 보탭니다. */
(() => {
  const LAB = window.LAB, K = LAB.kit, { hash, noise, mix, dk, lt, W, H, R, TAU, INK, WOOD, clamp, box, wood } = K;

  /* 섬마다 다른 땅 — LAB.def 에 ground: { none: true } 를 적고 back 에서 K.land(P, 'snow') */
  const LAND = {
    snow: ['#dfeaf0', '#fbfdfd', '#b9cddb', '#8593a6'], sand: ['#e9c486', '#f6dda8', '#c99a5e', '#b07f56'], violet: ['#b8a4d6', '#d3c3e8', '#8f7ab3', '#7c6ea2'], gold: ['#d8b85c', '#ecd58a', '#a98a3e', '#9a7a52'],
    teal: ['#84c2ac', '#a9dac6', '#5b9a86', '#5f7088'], mint: ['#a5d3ae', '#c8e8cb', '#76ab84', '#6f7f7c'], rose: ['#b7d584', '#d2e6a4', '#8aae5c', '#9b7f8c'], lilac: ['#bb9ad6', '#a7cf7a', '#7d9f58', '#8c7a8f']
  };
  const FAR = {
    snow(P) { for (const [x, w, h] of [[40, 60, 46], [120, 80, 34], [226, 74, 52]]) for (let j = 0; j < h; j++) { const q = w * j / h; P.r(x - q, G0 - h + j, q * 2, 1, j < h * .34 + noise(j, x, 3) * 5 ? '#ffffff' : '#c3d6e2'); } },
    sand(P) { for (const [y, c, a, f] of [[104, '#f0d6a2', 12, 46], [116, '#ecca90', 9, 33]]) for (let x = 0; x < W; x++) { const h = Math.sin(x / f + y) * a; P.r(x, y + h, 1, G0 - y - h + 6, c); } },
    violet(P) { for (let k = 0; k < 9; k++) { const x = 16 + k * 34, h = 22 + hash(k, 1, 7) * 34, c = k % 2 ? '#c5b2e0' : '#d8cbec'; P.poly([[x - 9, G0], [x - 9, G0 - h + 10], [x, G0 - h], [x, G0]], c).poly([[x, G0], [x, G0 - h], [x + 9, G0 - h + 10], [x + 9, G0]], dk(c, .12)); } },
    gold(P) { for (let x = 0; x < W; x++) { const h = 16 + Math.sin(x / 40) * 9; P.r(x, G0 - h, 1, h, '#e6cf8c'); if (x % 5 === 0) P.r(x, G0 - h - 4, 1, 5, '#c9a24a'); } },
    teal(P) { for (let k = 0; k < 11; k++) { const x = k * 28 - 6, h = 20 + hash(k, 2, 7) * 40, c = k % 2 ? '#a9d2cc' : '#bfe0d6'; P.r(x, G0 - h, 21, h, c); for (let j = 4; j < h - 5; j += 7) for (let i = 4; i < 18; i += 6) if (hash(k * 9 + i, j, 4) > .4) P.r(x + i, G0 - h + j, 3, 3, '#e9f5e6'); } },
    mint(P) { for (const [x, r] of [[30, 34], [104, 46], [190, 38], [262, 44]]) P.ell(x, G0 + 8, r, r * .7, '#bfe0c4'); }, rose(P) { for (const [x, r] of [[20, 40], [98, 34], [170, 46], [258, 40]]) P.ell(x, G0 + 8, r, r * .62, '#d5e6b4'); },
    lilac(P) { for (let y = 0; y < 5; y++) for (let x = 0; x < W; x++) { const h = 24 - y * 5 + Math.sin(x / 34 + y) * 5; P.r(x, G0 - h, 1, 5, ['#d9c8ec', '#c9b1e2', '#d9c8ec', '#b8d596', '#cbb4e4'][y]); } }
  };
  const G0 = 134;
  K.land = (P, type, o = {}) => {
    const C = LAND[type]; if (!o.near && FAR[type]) FAR[type](P);
    for (let x = 0; x < W; x++) {
      const e = 151 + R(noise(x / 9, 1, 4) * 4), d = 157 + R(noise(x / 6, 2, 5) * 5);
      for (let y = G0 - 2; y < e; y++) { const n = noise(x / 13, y / 4, 6); P.p(x, y, n > .56 ? C[1] : C[0]); }
      P.r(x, e, 1, 2, C[2]).r(x, e + 2, 1, d - e, dk(C[3], .06)).r(x, d, 1, H - d, noise(x / 5, 3, 2) > .5 ? C[3] : lt(C[3], .16));
    }
    P.r(0, G0 - 2, W, 1, lt(C[0], .4)); for (let k = 0; k < 24; k++) { const x = R(hash(k, 3, 19) * W), y = G0 + 5 + R(hash(k, 4, 19) * 12); P.r(x, y, 2, 1, C[2]).p(x + 1, y - 1, C[1]); }
  };
  /* 칠판: 어두운 판에 나무 테두리. 안쪽이 (x, y, w, h) */
  K.panel = (P, x, y, w, h, c = '#34473f') => { wood(P, x - 6, y - 6, w + 12, h + 12); box(P, x - 2, y - 2, w + 4, h + 4, c, { t: 1 }); };
  K.paper = (P, x, y, w, h, c = '#fdf6e0') => { P.r(x + 2, y + 2, w, h, 'rgba(58,44,42,.25)').r(x, y, w, h, INK).r(x + 1, y + 1, w - 2, h - 2, c).r(x + 1, y + h - 3, w - 2, 2, dk(c, .1)); };
  /* 화살표(벡터) · 점선 */
  K.arrow = (P, x0, y0, x1, y1, c, t = 2) => {
    const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0); if (l < 2) return; const s = Math.min(7, 3 + l * .2), q = (d, w) => [x1 - Math.cos(a) * d - Math.sin(a) * w, y1 - Math.sin(a) * d + Math.cos(a) * w], e = q(s * .7, 0);
    P.line(x0 - 1, y0 - 1, e[0] - 1, e[1] - 1, INK, t + 2); P.poly([[x1 + Math.cos(a) * 2, y1 + Math.sin(a) * 2], q(s + 1.5, s * .78 + 1.5), q(s + 1.5, -s * .78 - 1.5)], INK); P.line(x0, y0, e[0], e[1], c, t); P.poly([[x1, y1], q(s, s * .72), q(s, -s * .72)], c);
  };
  K.dash = (P, x0, y0, x1, y1, c, t = 1, on = 3, off = 3, go = 0) => { const l = Math.hypot(x1 - x0, y1 - y0), n = on + off; for (let i = -n + (go % n + n) % n; i < l; i++) { if (i < 0) continue; if (((i - go) % n + n) % n < on) P.r(x0 + (x1 - x0) * i / l, y0 + (y1 - y0) * i / l, t, t, c); } };
  /* 곡선: f(화면 x) → 화면 y (null 이면 건너뜀) */
  K.curve = (P, x0, x1, f, c, t = 2) => { let p = null; for (let x = R(x0); x <= x1; x++) { let y = f(x); if (y == null || !isFinite(y)) { p = null; continue; } y = R(y); const q = p == null ? y : p; P.r(x, Math.min(y, q), 1, Math.abs(y - q) + t, c); p = y; } };
  K.axes = (P, x, y, w, h, c = '#dfe8d8') => { P.r(x, y - h, 1, h, c).r(x, y, w, 1, c).r(x - 1, y - h, 3, 1, c).r(x + w, y - 1, 1, 3, c); };
  /* 둥근 표지·작은 물건들 */
  K.acorn = (P, x, y, s = 1) => { P.ell(x, y, 3.6 * s, 4.4 * s, INK).ell(x, y, 2.7 * s, 3.5 * s, '#d99a4e').ell(x - .8 * s, y - .6 * s, 1.2 * s, 1.8 * s, '#f0c486').ell(x, y - 3.2 * s, 4.2 * s, 2.2 * s, INK).ell(x, y - 3.2 * s, 3.3 * s, 1.4 * s, '#8a5a34').r(x - .5 * s, y - 6.4 * s, s, 2 * s, INK); };
  K.star = (P, x, y, r, c) => { const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - TAU / 4, q = i % 2 ? r * .45 : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } P.poly(p.map(([a, b]) => [x + (a - x) * 1.35, y + (b - y) * 1.35]), INK).poly(p, c); };
  K.neg = v => String(v).replace('-', '−'); K.sg = v => v < 0 ? '− ' + -v : '+ ' + v;       // 부호를 붙인 수
  K.rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); K.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  K.near = (x, y, a, b, r) => Math.hypot(x - a, y - b) < r; K.inBox = (x, y, a, b, w, h) => x >= a && x < a + w && y >= b && y < b + h;
})();
