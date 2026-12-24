/* 아이소메트릭 도트 도구: 바닥 (x, y)와 높이 z 를 2:1 비스듬한 화면에 점 단위로 찍는다.
   화면 = (CX + x − y, CY + (x + y)/2 − z).  x 는 오른쪽 아래로, y 는 왼쪽 아래로 자란다. */
(() => {
  const { cv, ctx, pen, hash, noise, mix, rgb } = PX;
  const val = (c, u, v) => typeof c === 'function' ? c(u, v) : c;
  const INK = '#2f2b2a', CREAM = '#fbf3df';
  const dk = (c, t = .2) => mix(c, INK, t), lt = (c, t = .2) => mix(c, CREAM, t);

  function pencil(g, CX, CY) {
    const P = pen(g), dot = (x, y, c) => { if (c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); } };
    const pr = (x, y, z = 0) => [CX + x - y, CY + (x + y) / 2 - z];
    const I = {
      g, P, CX, CY, pr,
      /* 눕힌 면: fn(u, v) 는 x0, y0 에서 잰 자리 */
      flat(x0, y0, w, d, z, fn) {
        const sx0 = Math.floor(CX + x0 - y0 - d), sx1 = Math.ceil(CX + x0 + w - y0), sy0 = Math.floor(CY + (x0 + y0) / 2 - z), sy1 = Math.ceil(CY + (x0 + w + y0 + d) / 2 - z);
        for (let sy = sy0; sy <= sy1; sy++) for (let sx = sx0; sx <= sx1; sx++) { const a = sx + .5 - CX, b = (sy + .5 - CY + z) * 2, x = (a + b) / 2 - x0, y = (b - a) / 2 - y0; if (x >= 0 && y >= 0 && x < w && y < d) dot(sx, sy, val(fn, x, y)); }
        return I;
      },
      /* 눕힌 동그라미 */
      disc(cx, cy, r, z, fn) { return I.flat(cx - r, cy - r, r * 2, r * 2, z, (u, v) => { const a = u - r, b = v - r, k = Math.hypot(a, b); return k < r ? val(fn, a, b) : null; }); },
      /* 앞을 보는 두 면: L 은 y = y1 (왼쪽 앞), R 은 x = x1 (오른쪽 앞) */
      faceL(y1, x0, w, z, h, fn) { for (let u = 0; u < w; u++) { const sx = Math.round(CX + x0 + u - y1), b = Math.floor(CY + (x0 + u + y1) / 2 - z + .5); for (let v = 0; v < h; v++) dot(sx, b - 1 - v, val(fn, u, v)); } return I; },
      faceR(x1, y0, d, z, h, fn) { for (let u = 0; u < d; u++) { const sx = Math.round(CX + x1 - y0 - u - 1), b = Math.floor(CY + (x1 + y0 + u) / 2 - z + .5); for (let v = 0; v < h; v++) dot(sx, b - 1 - v, val(fn, u, v)); } return I; },
      box(x, y, z, w, d, h, c, o = {}) {
        const T = o.t ?? lt(c, .22), L = o.l ?? c, R = o.r ?? dk(c, .24), e = o.edge ?? true;
        I.flat(x, y, w, d, z + h, T);
        I.faceL(y + d, x, w, z, h, (u, v) => e && v === h - 1 && typeof L === 'string' ? lt(L, .16) : val(L, u, v));
        I.faceR(x + w, y, d, z, h, (u, v) => e && v === h - 1 && typeof R === 'string' ? lt(R, .12) : val(R, u, v));
        return I;
      },
      cyl(x, y, z, r, h, c, o = {}) {
        const [cx, cy] = pr(x, y, z), rx = Math.max(1, Math.round(r * 1.4)), ry = Math.max(1, Math.round(r * .7)), C = [lt(c, .16), c, dk(c, .2), dk(c, .36)];
        for (let v = 0; v <= h; v++) for (let i = -rx; i <= rx; i++) { const e = ry * Math.sqrt(Math.max(0, 1 - (i / (rx + .5)) ** 2)), k = i / rx; const base = o.side ? val(o.side, k, v) : null; dot(Math.round(cx) + i, Math.round(cy + e - v) - 1, base || C[k < -.55 ? 1 : k < .05 ? 0 : k < .6 ? 1 : 2]); }
        P.ell(Math.round(cx), Math.round(cy - h) - 1, rx, ry, o.t ?? lt(c, .26)); if (o.in) P.ell(Math.round(cx), Math.round(cy - h) - 1, rx - 2, Math.max(1, ry - 1), o.in);
        return I;
      },
      ball(x, y, z, r, c) { const [cx, cy] = pr(x, y, z + r).map(Math.round); P.ell(cx, cy, r, r, dk(c, .22)).ell(cx - 1, cy - 1, r - 1, r - 1, c); if (r > 2) P.ell(cx - Math.round(r * .35), cy - Math.round(r * .4), Math.max(1, r * .35 | 0), Math.max(1, r * .3 | 0), lt(c, .4)); return I; },
      poly(pts, c) { P.poly(pts.map(p => pr(...p)), c); return I; },
      line(a, b, c, t = 1) { const p = pr(...a), q = pr(...b); P.line(p[0], p[1], q[0], q[1], c, t); return I; },
      /* 박공지붕: dir 'x' 면 용마루가 x 쪽으로 뻗는다 */
      gable(x, y, z, w, d, h, c, o = {}) {
        const s = o.o ?? 2, wall = o.wall || '#e9dcc0', L = o.l || c, D = dk(c, .22);
        if ((o.dir || 'x') === 'x') {
          I.poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d / 2, z + h]], dk(wall, .16));
          I.poly([[x - s, y + d / 2, z + h], [x + w + s, y + d / 2, z + h], [x + w + s, y - s, z - 1], [x - s, y - s, z - 1]], D);
          I.poly([[x - s, y + d / 2, z + h], [x + w + s, y + d / 2, z + h], [x + w + s, y + d + s, z - 1], [x - s, y + d + s, z - 1]], L);
          for (let i = 1; i < 4; i++) { const k = i / 4; I.line([x - s, y + d / 2 + (d / 2 + s) * k, z + h - (h + 1) * k], [x + w + s, y + d / 2 + (d / 2 + s) * k, z + h - (h + 1) * k], dk(c, .1)); }
          I.line([x - s, y + d / 2, z + h], [x + w + s, y + d / 2, z + h], lt(c, .35)); I.line([x + w + s, y + d / 2, z + h], [x + w + s, y + d + s, z - 1], lt(c, .2));
        } else {
          I.poly([[x, y + d, z], [x + w, y + d, z], [x + w / 2, y + d, z + h]], wall);
          I.poly([[x + w / 2, y - s, z + h], [x + w / 2, y + d + s, z + h], [x - s, y + d + s, z - 1], [x - s, y - s, z - 1]], lt(c, .08));
          I.poly([[x + w / 2, y - s, z + h], [x + w / 2, y + d + s, z + h], [x + w + s, y + d + s, z - 1], [x + w + s, y - s, z - 1]], D);
          for (let i = 1; i < 4; i++) { const k = i / 4; I.line([x + w / 2 + (w / 2 + s) * k, y - s, z + h - (h + 1) * k], [x + w / 2 + (w / 2 + s) * k, y + d + s, z + h - (h + 1) * k], dk(c, .32)); }
          I.line([x + w / 2, y - s, z + h], [x + w / 2, y + d + s, z + h], lt(c, .35)); I.line([x + w / 2, y + d + s, z + h], [x - s, y + d + s, z - 1], lt(c, .25));
        }
        return I;
      },
      /* 네모뿔 지붕 */
      spire(x, y, z, w, d, h, c) { const t = [x + w / 2, y + d / 2, z + h]; I.poly([[x, y + d, z], [x + w, y + d, z], t], c); I.poly([[x + w, y, z], [x + w, y + d, z], t], dk(c, .25)); I.line([x + w, y + d, z], t, lt(c, .3)); return I; },
      cone(x, y, z, r, h, c) { const [cx, cy] = pr(x, y, z).map(Math.round), rx = Math.round(r * 1.4), ry = Math.round(r * .7); P.ell(cx, cy, rx, ry, dk(c, .2)); P.poly([[cx - rx, cy], [cx + 1, cy - h], [cx + rx + 1, cy]], c); P.poly([[cx + 1, cy], [cx + 1, cy - h], [cx + rx + 1, cy]], dk(c, .2)); P.poly([[cx - rx + 1, cy], [cx, cy - h], [cx - rx / 3, cy]], lt(c, .16)); return I; },
      /* 잎 뭉치 */
      leaf(cx, cy, r, cs, seed = 1, sq = .8) { for (let j = -Math.ceil(r * sq); j <= r * sq; j++) for (let i = -r; i <= r; i++) { const k = Math.hypot(i, j / sq) / r + (hash(i, j, seed) - .5) * .45; if (k > 1) continue; const b = (i + j * 1.6) / r + (hash(i >> 1, j >> 1, seed + 3) - .5) * 1.5; dot(Math.round(cx + i), Math.round(cy + j), cs[b < -.7 ? 0 : b < .35 ? 1 : b < 1.1 ? 2 : 3] || cs[cs.length - 1]); } return I; },
      tree(x, y, z, r, cs, seed = 1, h = 6) { const [sx, sy] = pr(x, y, z).map(Math.round); P.r(sx - 1, sy - h - 2, 2, h + 2, '#6b4a3a').r(sx, sy - h - 2, 1, h + 2, '#523830'); I.leaf(sx, sy - h - r * .8, r, cs, seed, .95); return I; },
      pine(x, y, z, h, cs, seed = 1) { const [sx, sy] = pr(x, y, z).map(Math.round); P.r(sx, sy - 3, 2, 3, '#5a3b32'); for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((j / h) * h * .36 * (.72 + .4 * ((j % 5) / 4)))); for (let i = -w; i <= w; i++) dot(sx + i + (i > 0 ? 0 : 0), sy - 3 - h + j, cs[hash(i, j, seed) > .8 ? 0 : i < -w * .2 ? 1 : i < w * .5 ? 2 : 3]); } return I; }
    };
    return I;
  }

  /* 낱장 그림: 원점(CX, CY)을 함께 기억한다 */
  function sheet(w, h, CX, CY, draw, line) { let c = cv(w, h); draw(pencil(ctx(c), CX, CY)); let ax = CX, ay = CY; if (line) { c = PX.outline(c, line === true ? .3 : line, INK); ax++; ay++; } return { c, ax, ay }; }

  const FOL = { olive: ['#d3c878', '#a7a04f', '#7d8043', '#565f3a'], green: ['#b7c37a', '#86a05a', '#5f7d4c', '#3f5a42'], mint: ['#c5ece4', '#8cc3a9', '#5f9c88', '#3f7268'], autumn: ['#f0c27a', '#dd8d4c', '#b9603c', '#8a4434'], pink: ['#ffeef0', '#f8c3cd', '#e898ab', '#bb6a84'], snow: ['#ffffff', '#eaf2f3', '#9fb9ae', '#4f7468'], ash: ['#a99a8f', '#7a6d70', '#574f5a', '#3d3844'], teal: ['#d2f0e6', '#8fd0c4', '#4f9f9b', '#33706f'] };
  window.ISO = { pencil, sheet, dk, lt, hash, noise, mix, rgb, INK, CREAM, FOL };
})();
