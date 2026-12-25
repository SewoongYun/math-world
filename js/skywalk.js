/* 하늘 섬 걷기 — 여행 친구가 섬의 풀밭과 다리 위를 걸어 다닙니다 (sky.js 가 씁니다)
   땅의 자리는 skyart.js 와 같은 칸(x 는 오른쪽 아래, y 는 왼쪽 아래), 화면 자리는 하늘 지도의 도트 칸.
   섬마다 지나갈 수 있는 칸(art.walk)이 있고, 섬과 섬은 다리(link)로 이어집니다. 멀리 갈 때는 열기구를 탑니다. */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
export const SPEED = 118, FAR = 1150;                       // 1초에 걷는 땅의 칸 · 이보다 멀면 열기구를 탐

export function createWalk({ nodes, links, onArrive, onStep, still }) {
  const open = links.filter(l => l.a.open && l.b.open);
  for (const l of open) {
    const dx = l.B[0] - l.A[0], dy = l.B[1] - l.A[1], gx = dy + dx / 2, gy = dy - dx / 2;
    l.len = Math.hypot(gx, gy); l.ux = gx / l.len; l.uy = gy / l.len;
  }
  const sag = (l, u) => { const parts = Math.max(1, Math.round(l.len / 230)), sg = l.len / parts, k = clamp(u, 0, l.len - .01) % sg / sg; return Math.min(20, sg * .075) * 4 * k * (1 - k); };
  const toG = (n, x, y) => { const a = x - n.x, b = 2 * (y - n.y + n.S / 2); return [(a + b) / 2, (b - a) / 2]; }, toW = (n, g) => [n.x + g[0] - g[1], n.y + (g[0] + g[1]) / 2 - n.S / 2];
  const at = (n, x, y) => { const w = n.art.walk, i = x / w.g | 0, j = y / w.g | 0; return x >= 0 && y >= 0 && i < w.n && j < w.n && w.cells[j * w.n + i] === 1; };
  const inside = (n, g) => { const w = n.art.walk, i = g[0] / w.g | 0, j = g[1] / w.g | 0; return g[0] >= 0 && g[1] >= 0 && i < w.n && j < w.n && w.land[j * w.n + i] === 1; };
  function free(n, g) {                                     // 가장 가까운 빈 칸
    if (at(n, ...g)) return g; const w = n.art.walk; let best = null, bd = 1e9;
    for (let j = 0; j < w.n; j++) for (let i = 0; i < w.n; i++) if (w.cells[j * w.n + i]) { const x = (i + .5) * w.g, y = (j + .5) * w.g, d = (x - g[0]) ** 2 + (y - g[1]) ** 2; if (d < bd) { bd = d; best = [x, y]; } }
    return best || [n.S / 2, n.S / 2];
  }
  const sight = (n, a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(d / 2); for (let k = 1; k <= m; k++) if (!at(n, lerp(a[0], b[0], k / m), lerp(a[1], b[1], k / m))) return false; return true; };
  /* 섬 안의 길 찾기: 칸을 따라 번져 가며 찾고, 곧게 갈 수 있는 곳은 곧게 폄 */
  function path(n, from, to) {
    const A = free(n, from), B = free(n, to); if (sight(n, A, B)) return [B];
    const w = n.art.walk, N = w.n, id = g => (g[1] / w.g | 0) * N + (g[0] / w.g | 0), s = id(A), e = id(B), cost = new Float32Array(N * N).fill(1e9), prev = new Int32Array(N * N).fill(-1), ex = e % N, ey = e / N | 0;
    const bins = [[s]]; cost[s] = 0; const h = i => { const x = Math.abs(i % N - ex), y = Math.abs((i / N | 0) - ey); return Math.max(x, y) + .41 * Math.min(x, y); }, base = h(s);
    for (let b = 0; b < bins.length; b++) { const q = bins[b]; if (!q) continue; for (let k = 0; k < q.length; k++) {
      const i = q[k]; if (i === e) { b = 1e9; break; } const x = i % N, y = i / N | 0; if (cost[i] + h(i) - base > b + 1.01) continue;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy, j = Y * N + X; if (X < 0 || Y < 0 || X >= N || Y >= N || !w.cells[j] || (dx && dy && (!w.cells[y * N + X] || !w.cells[Y * N + x]))) continue; const c = cost[i] + (dx && dy ? 1.41 : 1); if (c < cost[j] - 1e-4) { cost[j] = c; prev[j] = i; const f = Math.max(b, Math.floor(c + h(j) - base)); (bins[f] = bins[f] || []).push(j); } }
    } }
    if (prev[e] < 0) return [B];
    const pts = [B]; for (let i = prev[e]; i !== s && i >= 0; i = prev[i]) pts.push([(i % N + .5) * w.g, ((i / N | 0) + .5) * w.g]); pts.reverse();
    const out = []; let p = A, k = 0; while (k < pts.length) { let m = k; while (m + 1 < pts.length && sight(n, p, pts[m + 1])) m++; out.push(p = pts[m]); k = m + 1; } return out;
  }
  /* 다리를 건너는 차례 */
  const other = (l, n) => l.a === n ? l.b : l.a, endOf = (l, n) => l.a === n ? [l.ea.x, l.ea.y] : [l.eb.x, l.eb.y];
  function route(a, b) {
    const seen = new Map([[a, null]]), D = new Map([[a, 0]]), todo = new Set([a]);
    while (todo.size) { let n = null; for (const q of todo) if (!n || D.get(q) < D.get(n)) n = q; todo.delete(n); if (n === b) break; for (const l of open) if (l.a === n || l.b === n) { const m = other(l, n), d = D.get(n) + l.len + 260; if (!(D.get(m) <= d)) { D.set(m, d); seen.set(m, l); todo.add(m); } } }
    if (!seen.has(b)) return null; const out = []; let n = b; while (n !== a) { const l = seen.get(n); out.unshift(l); n = other(l, n); } return out;
  }

  const home = nodes[0], h = { x: home.x, y: home.y, n: home, at: home, l: null, u: 0, g: free(home, [home.S / 2 + 40, home.S / 2 + 40]), dir: [0, 1], phase: 0, moving: 0, run: 0, wave: 0, sit: 0, plan: null, then: null, mark: null, ride: null, gone: null, ox: 0, oy: 0 };
  const spot = () => { if (h.l) { const l = h.l; h.x = l.A[0] + (l.ux - l.uy) * h.u; h.y = l.A[1] + (l.ux + l.uy) / 2 * h.u + sag(l, h.u); } else [h.x, h.y] = toW(h.n, h.g); };
  const soft = fn => { const x = h.x + h.ox, y = h.y + h.oy; fn(); spot(); h.ox = x - h.x; h.oy = y - h.y; };     // 자리를 옮겨 놓을 때 툭 튀지 않게
  const enter = (l, n) => soft(() => { h.way = null; h.l = l; h.u = l.a === n ? 0 : l.len; });
  const leave = n => { soft(() => { const l = h.l; h.l = null; h.n = n; h.g = free(n, endOf(l, n)); }); if (h.at !== n) { h.at = n; onArrive(n); } };
  spot();

  /* 여기서 (n, g) 까지의 길: [{ n, pts } | { l, to }]와 길이 */
  function planTo(n, g) {
    const segs = []; let len = 0, cur = h.n, pos = h.g; const add = (m, to) => { const pts = path(m, pos, to); let p = pos; for (const q of pts) { len += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } segs.push({ n: m, pts }); pos = p; };
    if (h.l) { const l = h.l, viaA = (route(l.a, n) || [0, 0, 0, 0, 0]).length, viaB = (route(l.b, n) || [0, 0, 0, 0, 0]).length, toA = viaA < viaB || (viaA === viaB && h.u < l.len / 2); len += toA ? h.u : l.len - h.u; segs.push({ l, to: toA ? 0 : l.len }); cur = toA ? l.a : l.b; pos = free(cur, endOf(l, cur)); }
    const r = route(cur, n); if (!r) return null;
    for (const l of r) { add(cur, endOf(l, cur)); const m = other(l, cur); segs.push({ l, to: l.a === cur ? l.len : 0 }); len += l.len; cur = m; pos = free(m, endOf(l, m)); }
    add(n, g); return { segs, len };
  }
  function stop() { h.plan = h.then = h.mark = null; }
  function settle(n, g) { h.l = h.way = null; h.n = n; h.g = free(n, g); h.ox = h.oy = 0; spot(); if (h.at !== n) { h.at = n; onArrive(n); } }
  /* 그 자리로: 가까우면 걸어서, 멀면 열기구로 */
  function goTo(n, g, then, o = {}) {
    if (h.ride) { if (then) h.then = then; return 'ride'; }
    stop(); h.sit = 0; g = free(n, g);
    if (still) { settle(n, g); if (then) then(); return 'here'; }
    if (h.n === n && !h.l && Math.hypot(g[0] - h.g[0], g[1] - h.g[1]) < 12) { if (then) then(); return 'here'; }
    const p = planTo(n, g); h.then = then || null;
    if (!p || p.len > (o.far || FAR)) { const [x1, y1] = toW(n, g); h.ride = { x0: h.x, y0: h.y, x1, y1, n, g, t: 0, dur: clamp(1.5 + Math.hypot(x1 - h.x, (y1 - h.y) * 1.3) / 900, 1.8, 3.8) }; h.l = null; h.moving = 0; return 'ride'; }
    h.plan = p.segs; h.fast = p.len > 330 ? 1.45 : 1.15; if (o.mark) h.mark = toW(n, g); return 'walk';
  }
  const ang = [0, .45, -.45, .9, -.9, 1.3, -1.3];
  function shift(gx, gy, d) {                               // 섬에서 한 걸음. 막히면 비스듬히 미끄러짐
    for (const a of ang) { const c = Math.cos(a), s = Math.sin(a), x = h.g[0] + (gx * c - gy * s) * d, y = h.g[1] + (gx * s + gy * c) * d; if (at(h.n, x, y)) { h.g = [x, y]; return true; } }
    return false;
  }
  const face = (gx, gy) => { h.dir = [gx - gy, (gx + gy) / 2]; };
  /* 방향키·조이스틱: (ix, iy) 는 화면의 오른쪽·아래쪽. run 은 방향키면 참·거짓, 조이스틱이면 걷는 빠르기(수) */
  function steer(ix, iy, run, dt) {
    if (h.ride) return; stop(); h.sit = 0; let gx = iy + ix, gy = iy - ix; const l = Math.hypot(gx, gy); if (l < .01) return; gx /= l; gy /= l; face(gx, gy);
    const thumb = typeof run === 'number'; h.held = thumb ? 0 : Math.min(3, (h.held || 0) + dt); h.pace = thumb ? clamp(.5 + run * .55, .6, 1.1) : 1; const v = SPEED * (thumb ? run : run ? 1.75 : lerp(1, 1.35, clamp((h.held - .8) / 1, 0, 1))) * dt; h.now = true;
    if (h.l) { const k = gx * h.l.ux + gy * h.l.uy; if (Math.abs(k) > .2) { h.u += Math.sign(k) * v * Math.max(.75, Math.abs(k)); if (h.u <= 0) leave(h.l.a); else if (h.u >= h.l.len) leave(h.l.b); } return; }
    for (const q of links) { if (q.a !== h.n && q.b !== h.n) continue; const e = endOf(q, h.n), s = q.a === h.n ? 1 : -1, d = Math.hypot(e[0] - h.g[0], e[1] - h.g[1]); if (d > (thumb && q.len ? 26 : 15)) continue; if (!q.len) { if (h.shutT > 0) continue; const A = q.a === h.n ? q.A : q.B, B = q.a === h.n ? q.B : q.A, dx = B[0] - A[0], dy = B[1] - A[1]; if (h.dir[0] * dx + h.dir[1] * dy > 0) { h.shutT = 4; onArrive(null, other(q, h.n)); } continue; } if ((gx * q.ux + gy * q.uy) * s > .4) { enter(q, h.n); return; } }
    const q = thumb ? ahead(gx, gy) : null; if (h.way && h.way.q !== q) h.way = null;
    if (h.way) { along(h.way.pts, v); return; }
    if (q) { const e = endOf(q, h.n), dx = e[0] - h.g[0], dy = e[1] - h.g[1], d = Math.hypot(dx, dy) || 1, k = .8 * (1 - d / 110); gx = lerp(gx, dx / d, k); gy = lerp(gy, dy / d, k); const m = Math.hypot(gx, gy) || 1; gx /= m; gy /= m; face(gx, gy); }
    if (!shift(gx, gy, v)) { h.now = false; if (q) { const pts = path(h.n, h.g, endOf(q, h.n)); let len = 0, p = h.g; for (const c of pts) { len += Math.hypot(c[0] - p[0], c[1] - p[1]); p = c; } if (len < 190) { h.way = { q, pts }; along(pts, v); h.now = true; } } }
  }
  /* 조이스틱으로 다리 쪽을 밀고 있으면 그 다리: 가까울수록 입구로 부드럽게 끌리고, 나무나 모서리에 걸리면 입구까지 돌아감 */
  function ahead(gx, gy) {
    let best = null, bd = 95;
    for (const q of open) { if (q.a !== h.n && q.b !== h.n) continue; const e = endOf(q, h.n), s = q.a === h.n ? 1 : -1, d = Math.hypot(e[0] - h.g[0], e[1] - h.g[1]); if (d < bd && (gx * q.ux + gy * q.uy) * s > .6) { bd = d; best = q; } }
    return best;
  }
  function along(pts, v) {
    while (v > 0 && pts.length) { const dx = pts[0][0] - h.g[0], dy = pts[0][1] - h.g[1], d = Math.hypot(dx, dy); if (d > .5) face(dx / d, dy / d); if (d > v) { h.g = [h.g[0] + dx / d * v, h.g[1] + dy / d * v]; return; } h.g = pts.shift(); v -= d; }
  }
  function follow(dt) {
    let v = SPEED * (h.fast || 1) * dt; h.now = true;
    while (v > 0 && h.plan && h.plan.length) {
      const s = h.plan[0];
      if (s.l) { if (h.l !== s.l) enter(s.l, h.n); const d = s.to - h.u, k = Math.sign(d) || 1; face(s.l.ux * k, s.l.uy * k); if (Math.abs(d) > v) { h.u += k * v; v = 0; } else { v -= Math.abs(d); leave(s.to ? s.l.b : s.l.a); h.plan.shift(); } }
      else { const q = s.pts[0]; if (!q) { h.plan.shift(); continue; } const dx = q[0] - h.g[0], dy = q[1] - h.g[1], d = Math.hypot(dx, dy); if (d > .5) face(dx / d, dy / d); if (d > v) { h.g = [h.g[0] + dx / d * v, h.g[1] + dy / d * v]; v = 0; } else { h.g = q; v -= d; s.pts.shift(); } }
    }
    if (h.plan && !h.plan.length) { const f = h.then; stop(); if (f) f(); }
  }
  function step(dt) {
    h.shutT = Math.max(0, (h.shutT || 0) - dt); if (h.wave > 0) h.wave -= dt;
    if (h.ride) {
      const r = h.ride; r.t += dt; const u = Math.min(1, r.t / r.dur), e = ease(u); h.x = lerp(r.x0, r.x1, e); h.y = lerp(r.y0, r.y1, e); r.up = Math.sin(Math.PI * Math.min(1, u)) * 46 + Math.min(1, u * 8, (1 - u) * 8) * 14; h.ox = h.oy = 0;
      if (u >= 1) { h.ride = null; h.gone = { x: r.x1, y: r.y1, t: 0 }; settle(r.n, r.g); h.dir = [0, 1]; const f = h.then; h.then = null; if (f) f(); }
    } else {
      if (h.plan) follow(dt); if (!h.now) { h.held = 0; h.way = null; }
      const o = h.phase; if (h.now) { h.phase += dt * 9.5 * (h.plan ? h.fast > 1.3 ? 1.2 : 1 : h.held > 1.6 ? 1.2 : h.pace || 1); if (Math.floor(o / Math.PI) !== Math.floor(h.phase / Math.PI)) onStep(); } h.moving = clamp(h.moving + (h.now ? dt * 9 : -dt * 9), 0, 1); if (h.moving === 0) h.phase = 0; h.now = false; spot();
      const k = Math.exp(-dt * 11); h.ox *= k; h.oy *= k;
    }
    if (h.gone && (h.gone.t += dt) > 3.4) h.gone = null;
  }
  return { h, step, steer, goTo, stop, settle, toG, toW, inside, free, planTo, route, sag };
}
