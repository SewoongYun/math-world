/* 도트 그림 도구: 모든 그림을 점 단위로 직접 그린다(그림 파일 없음) */
(() => {
  const PX = window.PX = {};

  PX.cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
  PX.ctx = c => { const q = c.getContext('2d', { willReadFrequently: true }); q.imageSmoothingEnabled = false; return q; };

  /* 씨앗이 같으면 늘 같은 무늬가 나오는 난수 */
  PX.rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  PX.hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  PX.noise = (x, y, s = 0) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = PX.hash(xi, yi, s), b = PX.hash(xi + 1, yi, s), c = PX.hash(xi, yi + 1, s), d = PX.hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };

  /* 색 */
  PX.rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  PX.hex = (r, g, b) => '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1);
  const MIX = new Map();                                    // 같은 섞기는 한 번만 셈함 (섬 하나에 수십만 점을 찍으므로)
  PX.mix = (a, b, t) => { const k = Math.round(t * 64); let m = MIX.get(a); if (!m) MIX.set(a, m = new Map()); let n = m.get(b); if (!n) m.set(b, n = new Map()); let r = n.get(k); if (!r) { t = k / 64; const A = PX.rgb(a), B = PX.rgb(b); r = PX.hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); n.set(k, r); } return r; };
  PX.INK = '#2a1f2d';
  PX.dark = (c, t = .25) => PX.mix(c, '#2a1f2d', t);
  PX.lite = (c, t = .25) => PX.mix(c, '#fff6dc', t);
  /* 한 색에서 밝은 색·어두운 색을 뽑아 다섯 단계로 */
  PX.ramp = c => [PX.lite(c, .42), PX.lite(c, .18), c, PX.mix(PX.dark(c, .22), '#3b3a6a', .1), PX.mix(PX.dark(c, .45), '#3b3a6a', .16)];

  /* 펜: 점·네모·선·타원·다각형을 흐림 없이 그린다 */
  PX.pen = q => {
    const P = {
      q,
      r(x, y, w, h, c) { if (w > 0 && h > 0) { q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); } return P; },
      p(x, y, c) { q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), 1, 1); return P; },
      clr(x, y, w, h) { q.clearRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); return P; },
      line(x0, y0, x1, y1, c, t = 1) {
        x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
        const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
        q.fillStyle = c;
        for (;;) { q.fillRect(x0, y0, t, t); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
        return P;
      },
      ell(cx, cy, rx, ry, c) {
        q.fillStyle = c;
        for (let y = Math.ceil(cy - ry); y <= Math.floor(cy + ry); y++) {
          const k = 1 - ((y - cy) / (ry + .5)) ** 2; if (k <= 0) continue;
          const hw = (rx + .5) * Math.sqrt(k), a = Math.round(cx - hw + .5), b = Math.round(cx + hw - .5);
          if (b >= a) q.fillRect(a, y, b - a + 1, 1);
        }
        return P;
      },
      /* 테두리만 있는 타원 */
      ring(cx, cy, rx, ry, c) {
        q.fillStyle = c; let pa = null, pb = null;
        const ys = []; for (let y = Math.ceil(cy - ry); y <= Math.floor(cy + ry); y++) ys.push(y);
        ys.forEach((y, i) => {
          const k = 1 - ((y - cy) / (ry + .5)) ** 2; if (k <= 0) return;
          const hw = (rx + .5) * Math.sqrt(k), a = Math.round(cx - hw + .5), b = Math.round(cx + hw - .5);
          if (pa === null || i === ys.length - 1) q.fillRect(a, y, b - a + 1, 1);
          else { q.fillRect(Math.min(a, pa), y, Math.abs(a - pa) + 1, 1); q.fillRect(Math.min(b, pb), y, Math.abs(b - pb) + 1, 1); }
          pa = a; pb = b;
        });
        return P;
      },
      poly(pts, c) {
        q.fillStyle = c; let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
        for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
          const yc = y + .5, xs = [];
          for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
          xs.sort((m, n) => m - n);
          for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.round(xs[i]), b = Math.round(xs[i + 1]); if (b > a) q.fillRect(a, y, b - a, 1); }
        }
        return P;
      },
      /* 바둑판 점묘: 두 색 사이를 부드럽게 */
      dith(x, y, w, h, c, k = 0) { q.fillStyle = c; x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (((x + i + y + j) & 1) === k) q.fillRect(x + i, y + j, 1, 1); return P; },
      grid(rows, pal, ox = 0, oy = 0) { rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = pal[row[i]]; if (c) { q.fillStyle = c; q.fillRect(ox + i, oy + j, 1, 1); } } }); return P; },
      img(c, x, y) { q.drawImage(c, Math.round(x), Math.round(y)); return P; }
    };
    return P;
  };

  /* 새 그림 한 장: draw(펜, w, h) */
  PX.make = (w, h, draw) => { const c = PX.cv(w, h), q = PX.ctx(c); draw(PX.pen(q), w, h, q); return c; };

  /* 윤곽선 두르기: 바깥 한 점을 짙은 색으로. sel 이 0보다 크면 닿은 색을 섞어 윤곽에 색이 돈다 */
  PX.outline = (src, sel = .28, ink = PX.INK) => {
    const w = src.width, h = src.height, out = PX.cv(w + 2, h + 2), q = PX.ctx(out);
    const d = PX.ctx(src).getImageData(0, 0, w, h).data, I = PX.rgb(ink);
    const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 40;
    q.drawImage(src, 1, 1);
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
      if (A(x, y)) continue;
      let n = 0, r = 0, g = 0, b = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (A(x + dx, y + dy)) { const i = ((y + dy) * w + x + dx) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      if (!n) continue;
      q.fillStyle = PX.hex(I[0] + (r / n - I[0]) * sel, I[1] + (g / n - I[1]) * sel, I[2] + (b / n - I[2]) * sel);
      q.fillRect(x + 1, y + 1, 1, 1);
    }
    return out;
  };

  PX.flip = src => { const c = PX.cv(src.width, src.height), q = PX.ctx(c); q.translate(src.width, 0); q.scale(-1, 1); q.drawImage(src, 0, 0); return c; };
  PX.scale = (src, k) => { const c = PX.cv(src.width * k, src.height * k), q = PX.ctx(c); q.drawImage(src, 0, 0, c.width, c.height); return c; };
  /* 한 색으로 칠한 그림자·실루엣 */
  PX.tint = (src, col, alpha = 1) => { const c = PX.cv(src.width, src.height), q = PX.ctx(c); q.drawImage(src, 0, 0); q.globalCompositeOperation = 'source-in'; q.globalAlpha = alpha; q.fillStyle = col; q.fillRect(0, 0, c.width, c.height); return c; };
  PX.url = c => c.toDataURL();
})();
