/* 하늘 지도 — 떠 있는 섬들을 아주 넓은 하늘에 펼쳐 놓는 첫 화면
   걷지 않습니다. 하늘을 끌고 확대해서 둘러보고, 섬·장소·주민·도토리를 바로 누르면 여행 친구가 열기구를 타고 그곳으로 날아갑니다.
   그림은 skyart.js, 이 파일은 놓기·움직이기·누르기만 합니다. 규칙(도장·카드·부탁)은 world.js 가 가지고 있습니다.
   좌표: 섬 자리는 data/world.js 의 sky: [오른쪽, 아래] (도트 칸). 없으면 at 에서 어림합니다. */
import { island, bridge, sprites, sizeOf, lookOf, PLACE } from './skyart.js';
const PX = window.PX, { hash } = window.ISO, TAU = Math.PI * 2, R = Math.round;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, R(w)); c.height = Math.max(1, R(h)); return c; };
const half = c => { const h = mk(c.width / 2, c.height / 2), g = h.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, h.width, h.height); return h; };

/* 때마다의 하늘빛: 위 → 아래. mul 은 온 화면에 곱하는 빛, lit 은 불빛의 세기 */
const SKY = {
  day:   { band: ['#a5dcd8', '#b9e4dc', '#cdebe0', '#e0f0e2', '#f1f2e0', '#fbf0d9'], mul: null, lit: 0, cloud: 1 },
  dusk:  { band: ['#9fa3cf', '#c0a9cf', '#e0b3c4', '#f3c3b4', '#fbd6ae', '#fde6bd'], mul: '#ffd9c4', lit: .75, cloud: .95 },
  night: { band: ['#2c3570', '#374484', '#48589a', '#5f6fae', '#7d88be', '#a09fca'], mul: '#959ce0', lit: 1, cloud: .5 }
};

export async function createSky(o) {
  const { canvas, layer, islands, bridges, coarse, season, still } = o, cx2 = canvas.getContext('2d');
  /* ── 섬 놓기 ── */
  const nodes = islands.map(i => ({ ...i, x: i.sky ? i.sky[0] : i.at[0] * 15, y: i.sky ? i.sky[1] : i.at[1] * 10 })), byId = Object.fromEntries(nodes.map(n => [n.id, n]));
  const links = bridges.map(([a, b]) => ({ a: byId[a], b: byId[b] })).filter(l => l.a && l.b);
  for (const [k, n] of nodes.entries()) {
    o.progress(k, nodes.length); await new Promise(r => setTimeout(r));
    const mine = links.filter(l => l.a === n || l.b === n);
    n.S = sizeOf(n.r, n.places.length + (n.mark ? 1 : 0));
    n.art = island({ ...n, season, ends: mine.map(l => { const q = l.a === n ? l.b : l.a; return [q.x - n.x, q.y - n.y]; }), acorns: n.acorns, folk: n.folk.length });
    mine.forEach((l, j) => { l[l.a === n ? 'ea' : 'eb'] = n.art.ends[j]; });
    n.mips = [n.art.can]; n.glows = [n.art.glow]; for (let j = 0; j < 2; j++) { n.mips.push(half(n.mips[j])); n.glows.push(half(n.glows[j])); }
    n.folk.forEach((f, j) => { const p = n.art.folk[j] || [j * 20, 20]; f.x = n.x + p[0]; f.y = n.y + p[1]; f.at = n; });
    n.drops = n.art.acorns.map(a => ({ id: a.id, x: n.x + a.at[0], y: n.y + a.at[1] }));
    const w = n.S * .7; n.w = w; n.up = n.S * .35 + 120; n.down = n.S * .35 + 70 + n.S * .25;
  }
  await new Promise(r => setTimeout(r));
  for (const l of links) {
    const A = [l.a.x + l.ea.at[0], l.a.y + l.ea.at[1]], B = [l.b.x + l.eb.at[0], l.b.y + l.eb.at[1]], b = bridge(A, B, { shut: !l.a.open || !l.b.open });
    l.x = b.x; l.y = b.y; l.mips = [b.can, half(b.can)]; l.mips.push(half(l.mips[1])); l.w = b.can.width; l.h = b.can.height; l.z = Math.max(l.a.y, l.b.y) - 1;
  }
  const order = [...nodes.map(n => ({ z: n.y, n })), ...links.map(l => ({ z: l.z, l }))].sort((a, b) => a.z - b.z);
  const box = nodes.reduce((b, n) => [Math.min(b[0], n.x - n.w), Math.min(b[1], n.y - n.up), Math.max(b[2], n.x + n.w), Math.max(b[3], n.y + n.down)], [1e9, 1e9, -1e9, -1e9]);
  box[0] -= 110; box[1] -= 120; box[2] += 110; box[3] += 90;
  const BW = box[2] - box[0], BH = box[3] - box[1], MID = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
  const spr = sprites(), cloudM = spr.clouds.map(c => [c, half(c)]);
  /* 섬 사이를 채우는 작은 돌섬 · 구름 · 새 · 열기구 · 하늘고래 */
  const clear = (x, y, m) => nodes.every(n => Math.abs(x - n.x) > n.w + m || y < n.y - n.up - m || y > n.y + n.down + m) && links.every(l => { const A = [l.a.x + l.ea.at[0], l.a.y + l.ea.at[1]], B = [l.b.x + l.eb.at[0], l.b.y + l.eb.at[1]], dx = B[0] - A[0], dy = B[1] - A[1], t = clamp(((x - A[0]) * dx + (y - A[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - A[0] - dx * t, y - A[1] - dy * t) > 90; });
  const islets = []; for (let k = 0; k < 420 && islets.length < 34; k++) { const x = lerp(box[0] - 200, box[2] + 200, hash(k, 1, 77)), y = lerp(box[1] - 60, box[3] + 60, hash(k, 2, 77)); if (clear(x, y, 34) && islets.every(q => Math.hypot(q.x - x, q.y - y) > 210)) islets.push({ x, y, k: k % spr.islets.length, p: k }); }
  const clouds = Array.from({ length: 46 }, (_, k) => ({ x: lerp(box[0] - 500, box[2] + 500, hash(k, 3, 78)), y: lerp(box[1] - 100, box[3] + 160, (k + hash(k, 4, 78)) / 46), v: 3 + hash(k, 5, 78) * 6, k: k % 6, d: .55 + .4 * hash(k, 6, 78) }));
  const shut = nodes.filter(n => !n.open).flatMap((n, j) => [[-.62, .34, 3], [.5, .5, 4], [-.05, .72, 5], [.7, .02, 2]].map(([u, v, k], q) => ({ x: n.x + u * n.w, y: n.y + v * n.S * .62, k, p: j * 2 + q })));
  const birds = Array.from({ length: 6 }, (_, k) => ({ x: lerp(box[0], box[2], hash(k, 7, 79)), y: lerp(box[1], box[3] - 300, hash(k, 8, 79)), v: 26 + k * 5, n: 3 + k % 3 }));
  const floats = [[-.3, .52, 1], [.36, .2, .8], [-.02, .8, .7]].map(([u, v, s], k) => ({ x: MID[0] + u * BW, y: box[1] + v * BH, s, k }));

  /* ── 화면과 카메라 ── z = 도트 한 칸이 화면 몇 칸인지 */
  let W = 1, H = 1, dpr = 1, minZ = .2, skyImg = {}, buf = mk(1, 1), bg = buf.getContext('2d');
  const FOOT = 84;                                          // 전체 보기에서 아래쪽 안내 띠가 덮는 높이
  const cam = { x: 0, y: 0, z: 1 }, lim = { MAX: 4 };
  let fly = null, vx = 0, vy = 0, time = 0, sel = null, over = false, links2 = false, padY = 0, padT = 0, back = null;
  const tall = () => H > W * 1.1;
  const nearZ = () => (W < 700 ? 1 : H > 1000 ? 2 : W > 1100 ? 2 : 1), roamZ = () => 1;
  function skyBand(name) {
    const h = Math.ceil(H / 3), w = Math.ceil(W / 3), c = mk(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), cs = SKY[name].band.map(PX.rgb), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = y / h * (cs.length - 1) * 3, q = Math.min((cs.length - 1) * 3, Math.floor(t + (B[(y & 3) * 4 + (x & 3)] + .5) / 16)) / 3, i = Math.min(cs.length - 2, q | 0), f = q - i, p = (y * w + x) * 4; for (let k = 0; k < 3; k++) im.data[p + k] = lerp(cs[i][k], cs[i + 1][k], f); im.data[p + 3] = 255; }
    g.putImageData(im, 0, 0); return c;
  }
  function resize() { W = innerWidth; H = innerHeight; dpr = clamp(devicePixelRatio || 1, 1, 2); canvas.width = R(W * dpr); canvas.height = R(H * dpr); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; const HH = H - FOOT * 1.2; minZ = Math.min(.9, tall() ? HH / BH * .86 : Math.max(Math.min(W / BW, HH / BH), HH / BH * .85)); skyImg = {}; cam.z = Math.max(cam.z, minZ); if (over && !fly) look(...overview()); }
  const overview = () => [tall() ? clamp(cam.x, box[0] + W / minZ / 2, box[2] - W / minZ / 2) : MID[0], MID[1], minZ];
  function look(x, y, z) { cam.x = x; cam.y = y; cam.z = z; hold(); }
  function hold() { const hw = W / cam.z / 2, hh = H / cam.z / 2, ax = Math.max(0, BW / 2 - hw * .55), ay = Math.max(0, BH / 2 - hh * .55); cam.x = clamp(cam.x, MID[0] - ax, MID[0] + ax); cam.y = clamp(cam.y, MID[1] - ay, MID[1] + ay); }
  function go(x, y, z, quick) {
    const d = Math.hypot(x - cam.x, y - cam.y), away = d * Math.min(cam.z, z) / Math.min(W, H);
    if (still || quick === 0) { fly = null; look(x, y, z); return; }
    vx = vy = 0; fly = { x0: cam.x, y0: cam.y, z0: Math.log(cam.z), x1: x, y1: y, z1: Math.log(z), t: 0, dur: clamp(.55 + away * .28 + Math.abs(Math.log(z / cam.z)) * .25, .5, 1.7) * (quick || 1), dip: Math.min(.8, Math.max(0, away - .7) * .4) };
  }
  const toScreen = (x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + H / 2 - padY], toWorld = (sx, sy) => [(sx - W / 2) / cam.z + cam.x, (sy + padY - H / 2) / cam.z + cam.y];
  function zoomAt(z, sx = W / 2, sy = H / 2 - padY) { fly = null; z = clamp(z, minZ, lim.MAX); const p = toWorld(sx, sy); cam.z = z; cam.x = p[0] - (sx - W / 2) / z; cam.y = p[1] - (sy + padY - H / 2) / z; hold(); setOver(cam.z <= minZ * 1.04); }
  function setOver(on) { if (over === on) return; over = on; o.onOver(on); }

  /* ── 여행 친구의 열기구 ── */
  const friend = { x: 0, y: 0, tx: 0, ty: 0, wave: 0, rest: false, lean: 0, at: nodes[0] };
  function send(x, y, n) { friend.tx = x; friend.ty = y; friend.rest = false; if (n && n !== friend.at) { friend.at = n; o.onArrive(n); } }
  const home = nodes[0]; { friend.x = friend.tx = home.x + 96; friend.y = friend.ty = home.y + 52; }

  /* ── 이름표 (화면 위 글자) ── */
  const plates = [];
  for (const n of nodes) {
    const el = document.createElement('div'); el.className = 'wl tag isl sky-isl' + (n.open ? '' : ' shut'); el.style.setProperty('--c', n.open ? n.color : '#8c7b72'); el.innerHTML = '<small></small><b></b>'; el.lastChild.textContent = n.name; layer.append(el);
    plates.push({ el, n, x: n.x, y: n.y + n.S * .35 + 22, isl: true });
    for (const p of n.places) { const t = n.art.tops[p.id]; if (!t) continue; const e = document.createElement('div'); e.className = 'wl plate'; e.style.setProperty('--c', p.color); e.innerHTML = '<i></i><span><small></small><b></b></span>'; e.querySelector('small').textContent = p.subject || ''; e.querySelector('b').textContent = p.name; e.title = p.name; layer.append(e); p.sx = n.x + t[0]; p.sy = n.y + t[1]; plates.push({ el: e, n, p, x: p.sx, y: p.sy }); }
    for (const f of n.folk) { const e = document.createElement('div'); e.className = 'wl tag folk'; e.style.setProperty('--c', '#54382f'); e.textContent = f.name; layer.append(e); plates.push({ el: e, n, f, x: f.x, y: f.y + 15 }); const b = document.createElement('div'); b.className = 'wl tag ask'; b.style.setProperty('--c', '#d1493f'); b.textContent = '!'; layer.append(b); plates.push({ el: b, n, f, ask: true, x: f.x, y: f.y - 42 }); }
  }
  const arcEls = o.arcs.map(a => { const e = document.createElement('div'); e.className = 'wl tag arc'; e.style.setProperty('--c', '#6d5dfc'); e.innerHTML = ''; a.lines.slice(0, 2).forEach((l, i) => { if (i) e.append(document.createElement('br')); e.append(l); }); layer.append(e); return { ...a, el: e }; });
  function refresh() {
    for (const q of plates) {
      if (q.p) { const has = o.hasQuiz(q.p), got = o.stamped(q.p.id); q.el.classList.toggle('todo', has && !got); q.el.classList.toggle('got', got); }
      if (q.isl) { const s = q.n.places.filter(o.hasQuiz); q.el.firstChild.textContent = !q.n.open ? '준비 중' : s.length ? (q.n.group ? q.n.group.split(' · ')[0] + ' · ' : '') + '★ ' + s.filter(p => o.stamped(p.id)).length + '/' + s.length : q.n.sub || ''; q.el.classList.toggle('done', q.n.open && s.length > 0 && s.every(p => o.stamped(p.id))); }
    }
  }
  refresh(); let arcsOn = true;
  function drawLabels() {
    const far = cam.z < .62, mid = cam.z >= .9;
    for (const q of plates) {
      const [x, y] = toScreen(q.x, q.y); let on = x > -110 && x < W + 110 && y > -20 && y < H + 60;
      if (q.p) on = on && !far && !(sel && sel.p === q.p); else if (q.ask) on = on && !far && o.asks(q.f); else if (q.f) on = on && mid; else if (q.isl) on = on && !(cam.z > 1.6);
      if (on !== q.on) { q.on = on; q.el.style.display = on ? '' : 'none'; }
      if (!on) continue;
      if (q.isl) q.el.classList.toggle('tiny', far);
      const dy = q.isl || (q.f && !q.ask) ? 0 : -100, bob = q.ask ? R(Math.abs(Math.sin(time * 3)) * -4) : 0;
      q.el.style.transform = `translate(${R(x)}px,${R(y + bob)}px) translate(-50%,${dy}%)`;
    }
    /* 이어진 개념 이름표: 서로, 그리고 섬 이름표와 겹치지 않게 위아래로 비켜 앉음 */
    if (links2 !== arcsOn) { arcsOn = links2; for (const a of arcEls) { a.el.style.display = arcsOn ? '' : 'none'; if (arcsOn) { a.w = a.el.offsetWidth / 2 + 3; a.h = a.el.offsetHeight / 2 + 2; } } }
    if (!arcsOn) return;
    const seat = plates.filter(q => q.isl && q.on).map(q => { const [x, y] = toScreen(q.x, q.y); return [x, y + 14, 52, 20]; });
    for (const a of arcEls) {
      const A = a.a, B = a.b, [x, y] = toScreen((A.sx + B.sx) / 2, (A.sy + B.sy) / 2 - bow(A, B) / 2); let Y = y;
      const bad = v => seat.some(q => Math.abs(q[0] - x) < q[2] + a.w && Math.abs(q[1] - v) < q[3] + a.h);
      for (let k = 0; k < 36; k++) { Y = y + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 9; if (!bad(Y)) break; }
      a.off = a.off == null ? Y - y : lerp(a.off, Y - y, .25); seat.push([x, Y, a.w, a.h]);
      a.el.style.transform = `translate(${R(x)}px,${R(y + a.off)}px) translate(-50%,-50%)`;
    }
  }
  const bow = (A, B) => 80 + Math.hypot(A.sx - B.sx, A.sy - B.sy) * .3;

  /* ── 그리기 ── g 는 도트 칸 기준으로 맞춘 붓. crisp 면 도트 한 칸이 딱 떨어지는 도화지 */
  const parts = []; let tod = 'day', wasTod = 'day', todK = 1, rain = 0, fog = 0;
  const spark = (x, y, n, cs) => { for (let k = 0; k < n; k++) parts.push({ x, y, vx: (Math.random() - .5) * 90, vy: -30 - Math.random() * 70, t: 0, life: .5 + Math.random() * .5, c: cs[k % cs.length] }); };
  const MM = [[0, 0], [1, .52], [2, .27]];
  function world(g, P, s, vx0, vy0, vw, vh, night) {
    const lv = s >= .75 ? 0 : s >= .36 ? 1 : 2, see = (x, y, w, h) => x < vx0 + vw && x + w > vx0 && y < vy0 + vh && y + h > vy0;
    /* 무지개와 먼 구름 */
    if (tod !== 'night' && rain < .1) { const X = MID[0] + BW * .22, Y = box[1] + BH * .62, RR = BW * .34; g.globalAlpha = .34; ['#ef8f9f', '#f6b06a', '#f6de7a', '#9fd88a', '#7cc4e8', '#a99be0'].forEach((c, i) => { g.fillStyle = c; const r = RR - i * 15, st = 5; for (let a = 0; a < Math.PI; a += st / r) { const x = X + Math.cos(a) * r, y = Y - Math.sin(a) * r * .86; if (see(x - 8, y - 8, 22, 22)) g.fillRect(R(x / 5) * 5, R(y / 5) * 5, 14, 14); } }); g.globalAlpha = 1; }
    for (const c of clouds) { const im = cloudM[c.k][lv ? 1 : 0], w = spr.clouds[c.k].width * 1.6, h = spr.clouds[c.k].height * 1.6, span = BW + 1400, x = box[0] - 700 + ((c.x + time * c.v * 1.4 - box[0] + 700) % span + span) % span + (cam.x - MID[0]) * (1 - c.d) * .5, y = c.y + (cam.y - MID[1]) * (1 - c.d) * .4; if (see(x, y, w, h)) { g.globalAlpha = c.d * SKY[tod].cloud; g.drawImage(im, R(x), R(y), R(w), R(h)); } } g.globalAlpha = 1;
    whale(g, P, see);
    for (const q of islets) { const im = spr.islets[q.k], y = q.y + R(Math.sin(time * .5 + q.p) * 4); if (see(q.x - 60, y - 60, 120, 140)) g.drawImage(im, R(q.x - 60), R(y - 56)); }
    for (const f of floats) { const x = f.x + Math.sin(time * .07 + f.k * 2) * 120, y = f.y + Math.sin(time * .3 + f.k) * 12; if (see(x - 55, y - 130, 110, 170)) balloon(g, P, x, y, null, f.k + 1); }
    for (const b of birds) { const span = BW + 800, x0 = box[0] - 400 + ((b.x + time * b.v - box[0]) % span + span) % span; for (let k = 0; k < b.n; k++) { const x = R(x0 - k * 17), y = R(b.y + Math.abs(k - 1) * 9 + Math.sin(time * .8 + b.v) * 8), w = Math.sin(time * 9 + k) > 0 ? -3 : 2; if (see(x, y, 12, 8)) { P.line(x, y + w, x + 4, y, '#fffdf6', 2).line(x + 4, y, x + 8, y + w, '#fffdf6', 2).p(x + 5, y + 1, '#e8a04a'); } } }
    for (const q of order) {
      if (q.l) { const l = q.l; if (see(l.x, l.y, l.w, l.h)) g.drawImage(l.mips[lv], R(l.x), R(l.y), l.w, l.h); continue; }
      const n = q.n, a = n.art, X = R(n.x), Y = R(n.y); if (!see(X - a.ox, Y - a.oy, a.W, a.H)) continue;
      g.drawImage(n.mips[lv], X - a.ox, Y - a.oy, a.W, a.H);
      if (s > .18) { g.save(); g.translate(X, Y); for (const v of a.lives) v.fn(P, time, v.pr, spr, night); g.restore(); }
    }
    for (const c of shut) { const im = spr.clouds[c.k], x = c.x + Math.sin(time * .16 + c.p) * 14 - im.width / 2; if (see(x, c.y - 30, im.width, im.height)) { g.globalAlpha = .93; g.drawImage(lv ? cloudM[c.k][1] : im, R(x), R(c.y - 24), im.width, im.height); g.globalAlpha = 1; } }
    if (links2) for (const a of arcEls) { const A = a.a, B = a.b, m = Math.max(24, Math.hypot(A.sx - B.sx, A.sy - B.sy) / 16), h = bow(A, B), z = Math.max(3, 3 / s); for (let i = 0; i <= m; i++) { const t = (i + time * 1.2 % 1) / m; if (t > 1) break; P.r(lerp(A.sx, B.sx, t), lerp(A.sy, B.sy, t) - 4 * h * t * (1 - t) * .5, z * 1.6, z, i % 2 ? '#b79cff' : '#7a68f0'); } }
    for (const n of nodes) {
      for (const d of n.drops) if (!o.taken(d.id) && see(d.x - 14, d.y - 30, 28, 40)) { const b = Math.abs(Math.sin(time * 2.4 + d.x)) * 5; P.ell(d.x, d.y, 6 - b * .3, 2.4, 'rgba(70,56,80,.28)'); g.drawImage(spr.acorn, R(d.x - 12), R(d.y - 22 - b)); if ((time * .7 + d.y) % 2 < .3) P.r(d.x + 6, d.y - 22 - b, 1, 5, '#fffbe0').r(d.x + 4, d.y - 20 - b, 5, 1, '#fffbe0'); }
      if (n.open) for (const f of n.folk) if (see(f.x - 24, f.y - 48, 48, 56)) { const hop = R(f.wave > 0 ? Math.abs(Math.sin(time * 9)) * 7 : Math.max(0, Math.sin(time * 1.8 + f.x)) * 1.6), im = f.sprite; P.ell(f.x, f.y, 11, 4, 'rgba(70,56,80,.28)'); g.drawImage(im, R(f.x - im.width / 2), R(f.y - im.height + 3 - hop)); }
    }
    if (sel && sel.p) { const b = R(Math.sin(time * 5) * 3), x = R(sel.p.sx), y = R(sel.p.sy - 16 + b); P.poly([[x - 9, y - 12], [x + 10, y - 12], [x, y]], '#2f2b2a').poly([[x - 6, y - 10], [x + 7, y - 10], [x, y - 3]], '#ffd84a'); }
    balloon(g, P, friend.x, friend.y, o.friend(), 0);
    for (const p of parts) P.r(p.x, p.y, 3, 3, p.c);
  }
  /* 열기구: 풍선 → 친구 → 바구니 차례로 겹침. (x, y) 는 바구니 바닥 */
  function balloon(g, P, x, y, who, k) {
    const b = spr.basket, w = spr.wicker, X = R(x + friendTilt(k)), Y = R(y + Math.sin(time * 1.3 + k * 2) * 4); g.drawImage(b.c, X - b.ax, Y - b.ay + 2);
    if (who) { const hop = friend.wave > 0 ? Math.abs(Math.sin(time * 10)) * 4 : 0; g.drawImage(who, 0, 0, who.width, who.height - 7, R(X - who.width / 2), R(Y - who.height - 9 - hop), who.width, who.height - 7); }
    g.drawImage(w.c, X - w.ax, Y - w.ay + 2);
  }
  const friendTilt = k => k ? 0 : clamp((friend.tx - friend.x) * .02, -4, 4);
  /* 하늘고래: 아주 커다랗고 느리게 헤엄침 */
  function whale(g, P, see) {
    const span = BW + 1600, x = R(box[2] + 500 - (time * 14 + BW * .35) % span), y = R(box[1] + BH * .5 + Math.sin(time * .22) * 60); if (!see(x - 170, y - 110, 380, 220)) return;
    const f = Math.sin(time * 1.1), c = '#8fb4d8', d = '#7399c4', l = '#eef4f2', K = '#4d6c96';
    P.poly([[x + 118, y - 6], [x + 176, y - 48 + f * 14], [x + 190, y - 24 + f * 12], [x + 160, y + 2 + f * 4], [x + 186, y + 22 + f * 12], [x + 166, y + 32 + f * 12], [x + 112, y + 22]], K).poly([[x + 116, y - 2], [x + 174, y - 43 + f * 14], [x + 184, y - 25 + f * 12], [x + 154, y + 2 + f * 4], [x + 178, y + 21 + f * 12], [x + 166, y + 27 + f * 12], [x + 112, y + 18]], c);
    P.ell(x, y, 132, 60, K).ell(x, y, 129, 57, c).ell(x - 12, y - 16, 108, 36, '#a4c5e2').ell(x - 16, y + 26, 104, 28, l); for (let i = 0; i < 9; i++) P.r(x - 100 + i * 20, y + 24 + Math.abs(i - 4) * -1, 2, 22 - Math.abs(i - 4) * 3, '#cfdcdc');
    P.poly([[x + 6, y + 26], [x + 52, y + 34], [x + 44 + f * 6, y + 74 + f * 14], [x + 18 + f * 6, y + 64 + f * 14]], K).poly([[x + 10, y + 28], [x + 48, y + 35], [x + 40 + f * 6, y + 69 + f * 14], [x + 20 + f * 6, y + 61 + f * 14]], d);
    P.ell(x - 86, y + 2, 5, 6, '#2f2b2a').r(x - 88, y - 2, 3, 3, '#ffffff').ell(x - 74, y + 14, 9, 5, '#f4b3bd').line(x - 118, y + 14, x - 96, y + 22, K, 2);
    P.ell(x + 4, y - 58, 26, 7, '#7daa5c').ell(x + 4, y - 61, 24, 6, '#a9cf7a').r(x - 6, y - 78, 3, 16, '#8a6248').ell(x - 5, y - 84, 12, 10, '#f4b3c4').ell(x - 8, y - 87, 6, 5, '#ffdbe4').r(x + 12, y - 72, 11, 10, '#fbf3df').poly([[x + 9, y - 71], [x + 18, y - 80], [x + 27, y - 71]], '#d65442').r(x + 16, y - 67, 4, 5, '#8a5f45');
    const k = time % 6; if (k < 2.4) for (let i = 0; i < 14; i++) { const u = (i / 14 + k) % 1, s = i % 2 ? 1 : -1; P.r(x - 52 + s * u * 26, y - 58 - Math.sin(u * 2.6) * 34, 4, 4, i % 3 ? '#e4f8fb' : '#ffffff'); }
  }
  let falls = null;
  function weather(g, w, h, s) {                             // 화면에 바로 내리는 것 (꽃잎·낙엽·눈·비)
    const list = o.fall; if (list && !still) { falls = falls || Array.from({ length: coarse ? 34 : 60 }, (_, k) => [Math.random(), Math.random(), .4 + Math.random() * .8, Math.random() * TAU, list[k % list.length]]); for (const f of falls) { const y = (f[1] + time * f[2] * .045) % 1 * (h + 20) - 10, x = ((f[0] * w + Math.sin(time * .8 + f[3]) * 16 + time * f[2] * 9 - cam.x * .3) % w + w) % w, q = season === 'winter' ? f[2] > .8 ? 3 : 2 : 3; g.fillStyle = f[4]; g.fillRect(R(x), R(y), q, season === 'winter' ? q : Math.sin(time * 3 + f[3]) > 0 ? 2 : 1); } }
    if (rain > .03 && !still) { const sn = season === 'winter', n = R((sn ? 150 : 190) * rain * Math.min(1.4, w * h / 500000 + .4)); g.fillStyle = sn ? '#ffffff' : 'rgba(226,242,255,.75)'; for (let k = 0; k < n; k++) { const v = sn ? 46 : 560, y = (hash(k, 1, 5) * h + time * v * (.8 + hash(k, 2, 5) * .5)) % (h + 20) - 20, x = ((hash(k, 3, 5) * w + (sn ? Math.sin(time + k) * 14 : y * .16)) % w + w) % w; g.fillRect(R(x), R(y), sn ? 3 : 1, sn ? 3 : 12); } }
  }
  function tone(g, w, h, name, k) { const S = SKY[name]; if (S.mul) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = k; g.fillStyle = S.mul; g.fillRect(0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }
  function draw() {
    const S = SKY[tod], night = SKY[tod].lit * todK + SKY[wasTod].lit * (1 - todK), back = n => skyImg[n] || (skyImg[n] = skyBand(n));
    const crisp = cam.z >= 1, px = crisp ? cam.z * dpr : 1, w = crisp ? Math.ceil(canvas.width / px) + 2 : canvas.width, h = crisp ? Math.ceil(canvas.height / px) + 2 : canvas.height, s = crisp ? 1 : cam.z * dpr;
    if (crisp && (buf.width !== w || buf.height !== h)) { buf = mk(w, h); bg = buf.getContext('2d'); }
    const g = crisp ? bg : cx2, vw = w / s, vh = h / s, L = cam.x - W / cam.z / 2, T = cam.y - (H / 2 - padY) / cam.z, l = crisp ? Math.floor(L) : L, t = crisp ? Math.floor(T) : T;
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(back(wasTod), 0, 0, w, h); if (todK > 0 || wasTod === tod) { g.globalAlpha = wasTod === tod ? 1 : todK; g.drawImage(back(tod), 0, 0, w, h); g.globalAlpha = 1; }
    if (night > .8) for (let k = 0; k < 130; k++) { const q = Math.sin(time * 1.3 + k * 3) > -.3 ? 1 : .4, z = (hash(k, 3, 9) > .8 ? 3 : 2) * (crisp ? 1 : dpr); g.globalAlpha = q * (night - .75) * 4; g.fillStyle = k % 5 ? '#fff6d8' : '#cfe0ff'; g.fillRect(R(hash(k, 1, 9) * w), R(hash(k, 2, 9) * h * .8), z, z); } g.globalAlpha = 1;
    g.imageSmoothingEnabled = !crisp; g.imageSmoothingQuality = 'low'; g.setTransform(s, 0, 0, s, -l * s, -t * s); world(g, PX.pen(g), cam.z, l, t, vw, vh, night);
    g.setTransform(1, 0, 0, 1, 0, 0); if (wasTod !== tod) tone(g, w, h, wasTod, 1 - todK); tone(g, w, h, tod, wasTod === tod ? 1 : todK);
    const lit = Math.max(night, (rain + fog) * .4); if (lit > .05) { g.setTransform(s, 0, 0, s, -l * s, -t * s); g.globalAlpha = Math.min(1, lit); const lv = cam.z >= .75 ? 0 : cam.z >= .36 ? 1 : 2; for (const n of nodes) if (n.open) { const a = n.art, X = R(n.x) - a.ox, Y = R(n.y) - a.oy; if (X < l + vw && X + a.W > l && Y < t + vh && Y + a.H > t) g.drawImage(n.glows[lv], X, Y, a.W, a.H); } if (night > .8) flies(g, l, t, vw, vh); g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0); }
    if (rain > .02 || fog > .02) { g.globalAlpha = rain * .16 + fog * .4; g.fillStyle = night > .8 ? '#5a6794' : '#e4ecec'; g.fillRect(0, 0, w, h); g.globalAlpha = fog * .75; for (let k = 0; k < 7 && fog > .02; k++) { const im = spr.clouds[k % 6], q = (crisp ? 3 : 3 * dpr), X = ((k * .29 * w + time * (9 + k * 2)) % (w + im.width * q)) - im.width * q; g.imageSmoothingEnabled = false; g.drawImage(im, R(X), R(h * (.06 + k * .14)), im.width * q, im.height * q); } g.globalAlpha = 1; }
    weather(g, w, h, s);
    if (crisp) { cx2.setTransform(1, 0, 0, 1, 0, 0); cx2.imageSmoothingEnabled = false; cx2.drawImage(buf, 0, 0, w, h, -R((L - l) * px), -R((T - t) * px), w * px, h * px); }
  }
  function flies(g, l, t, vw, vh) { if (cam.z < .6) return; for (const n of nodes) if (n.open) for (let k = 0; k < 12; k++) { const a = hash(k, n.S, 3) * TAU + time * .15 * (k % 2 ? 1 : -1), r = n.S * (.1 + hash(k, n.S, 4) * .5); if (Math.sin(time * 1.9 + k * 2) > 0) { g.fillStyle = '#eaff9a'; g.fillRect(R(n.x + Math.cos(a) * r), R(n.y + Math.sin(a) * r * .5 - 14 - Math.sin(time + k) * 6), 2, 2); } } }

  /* ── 매 순간 ── */
  function step(dt) {
    time += dt;
    if (fly) { fly.t += dt; const u = Math.min(1, fly.t / fly.dur), e = ease(u); cam.x = lerp(fly.x0, fly.x1, e); cam.y = lerp(fly.y0, fly.y1, e); cam.z = Math.max(minZ, Math.exp(lerp(fly.z0, fly.z1, e) - fly.dip * Math.sin(Math.PI * u))); if (u >= 1) { cam.z = Math.exp(fly.z1); if (Math.abs(cam.z - R(cam.z)) < 1e-6) cam.z = R(cam.z); fly = null; hold(); } }
    else if (vx || vy) { cam.x += vx * dt; cam.y += vy * dt; const f = Math.exp(-dt * 4.5); vx *= f; vy *= f; if (Math.hypot(vx, vy) < 6) vx = vy = 0; hold(); }
    padY = lerp(padY, over ? FOOT / 2 : padT, still ? 1 : 1 - Math.exp(-dt * 7));
    const dx = friend.tx - friend.x, dy = friend.ty - friend.y, d = Math.hypot(dx, dy); if (d > .5) { const v = Math.min(d, Math.max(26, d * 2.6) * dt); friend.x += dx / d * v; friend.y += dy / d * v; }
    if (friend.wave > 0) friend.wave -= dt; for (const n of nodes) for (const f of n.folk) if (f.wave > 0) f.wave -= dt;
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; if (p.t > p.life) parts.splice(i, 1); }
    if (tod !== wasTod) { todK = Math.min(1, todK + dt / 1.1); if (todK >= 1) wasTod = tod; }
    const w = o.weather(); rain += ((w === 'rain' ? 1 : 0) - rain) * Math.min(1, dt * 1.6); fog += ((w === 'fog' ? 1 : 0) - fog) * Math.min(1, dt * 1.6);
  }
  function frame(dt) { const n = o.tod(); if (n !== tod) { wasTod = tod; tod = n; todK = still ? 1 : 0; if (still) wasTod = n; } step(dt); draw(); drawLabels(); }

  /* ── 누르기 ── */
  const labelAt = (sx, sy) => { for (let i = plates.length - 1; i >= 0; i--) { const q = plates[i]; if (!q.on) continue; const r = q.el.getBoundingClientRect(); if (sx >= r.left - 3 && sx <= r.right + 3 && sy >= r.top - 3 && sy <= r.bottom + 3) return q; } return null; };
  function hit(sx, sy) {
    const [x, y] = toWorld(sx, sy), z = cam.z, far = z < .62, l = labelAt(sx, sy);
    if (!far) { let best = null, bd = Math.max(15, 19 / z); for (const n of nodes) for (const d of n.drops) if (!o.taken(d.id)) { const q = Math.hypot(d.x - x, d.y - 11 - y); if (q < bd) { bd = q; best = d; } } if (best) return { acorn: best }; }
    if (l) return l.p ? { place: l.p, n: l.n } : l.f ? { folk: l.f, n: l.n } : { isl: l.n };
    if (!far) { const m = 4 / z; for (const n of nodes) if (n.open) for (const f of n.folk) if (Math.abs(x - f.x) < 14 + m && y < f.y + 5 && y > f.y - 40 - m) return { folk: f, n }; if (Math.abs(x - friend.x) < 24 && y < friend.y + 6 && y > friend.y - 120) return { friend: true }; }
    let best = null, bd = 1e9, bn = null; for (const n of nodes) if (n.open && !far) for (const p of n.places) { const b = n.art.hits[p.id]; if (!b) continue; const X = x - n.x, Y = y - n.y; if (X < b[0] || X > b[2] || Y < b[1] || Y > b[3]) continue; const d = Math.hypot(X - (b[0] + b[2]) / 2, (Y - (b[1] + b[3]) / 2)); if (d < bd) { bd = d; best = p; bn = n; } } if (best) return { place: best, n: bn };
    for (const n of nodes) { const b = n.art.hits['*mark'], X = x - n.x, Y = y - n.y; if (b && !far && X > b[0] && X < b[2] && Y > b[1] && Y < b[3]) return { mark: n }; }
    for (const n of nodes) if (Math.abs(x - n.x) < n.w * (1.02 - Math.max(0, (y - n.y) / n.down) * .5) && y > n.y - n.S * .36 && y < n.y + n.down) return { isl: n };
    return null;
  }
  const nearest = (x, y) => nodes.reduce((a, n) => Math.hypot(n.x - x, (n.y - y) * 1.2) < Math.hypot(a.x - x, (a.y - y) * 1.2) ? n : a);
  const placeOf = id => { for (const n of nodes) { const p = n.places.find(q => q.id === id); if (p) return [p, n]; } return null; };
  function toPlace(id, z) { const r = placeOf(id); if (!r) return false; const [p, n] = r, b = n.art.hits[id], cx = n.x + (b[0] + b[2]) / 2, cy = n.y + (b[1] + b[3]) / 2; sel = { p, n }; go(cx, cy - 6, z || Math.max(nearZ(), Math.min(2, Math.floor(cam.z) || 1))); send(n.x + b[2] + (n.x + b[2] > n.x + n.w * .9 ? -(b[2] - b[0]) - 26 : 26), n.y + b[3] - 8, n); setOver(false); return true; }
  function toIsland(n, z) { sel = null; const q = z || Math.max(roamZ(), W > 700 && n.S * 1.4 * 2 < W * .8 && H > 900 ? 2 : 1); go(n.x, n.y + 26, q); send(n.x + n.w * .72, n.y + n.S * .12, n); setOver(false); }
  function toFolk(f, n) { sel = null; go(f.x, f.y - 14, nearZ()); send(f.x + 62, f.y + 14, n); f.wave = 1.5; setOver(false); }
  const api = {
    nodes, cam, friend, resize, frame, refresh, hit, spark, toPlace, toIsland, toFolk, zoomAt, toScreen, toWorld, nearest, labelAt, box,
    get sel() { return sel; }, clear() { sel = null; }, get over() { return over; }, get flying() { return !!fly; }, get links() { return links2; }, minZ: () => minZ,
    pad(v) { padT = v; }, setLinks(v) { links2 = v; }, whole() { if (!over) back = [cam.x, cam.y, Math.max(cam.z, 1)]; sel = null; go(...overview()); setOver(true); }, close() { const b = back || [friend.at.x, friend.at.y, roamZ()]; go(...b); setOver(false); },
    drag(dx, dy) { fly = null; cam.x -= dx / cam.z; cam.y -= dy / cam.z; hold(); }, fling(a, b) { vx = -a / cam.z; vy = -b / cam.z; if (Math.hypot(a, b) < 60) vx = vy = 0; }, stop() { vx = vy = 0; }, push(ax, ay, dt) { fly = null; vx = lerp(vx, ax * 620 / cam.z, Math.min(1, dt * 8)); vy = lerp(vy, ay * 620 / cam.z, Math.min(1, dt * 8)); },
    dive(id) { const r = placeOf(id); if (r) { const b = r[1].art.hits[id]; go(r[1].x + (b[0] + b[2]) / 2, r[1].y + (b[1] + b[3]) / 2, Math.min(4, Math.max(cam.z * 1.8, 2)), .8); } },
    jump(x, y, z) { fly = null; look(x, y, z); }, placeOf, canvas,
    mark: () => { const n = nearest(cam.x, cam.y); return n.art.hits['*mark'] && cam.z > .7 ? n : null; },
    /* 작은 지도 */
    mini(c, dot) {
      const w = c.width = 128, h = c.height = R(128 * BH / BW), g = c.getContext('2d'), k = w / BW, X = x => (x - box[0]) * k, Y = y => (y - box[1]) * k;
      if (!api.base) { const b = api.base = mk(w, h), q = b.getContext('2d'); q.drawImage(skyBand('day'), 0, 0, w, h); q.fillStyle = '#a8763f'; for (const l of links) { const n = 30; for (let i = 0; i <= n; i++) q.fillRect(R(X(lerp(l.a.x, l.b.x, i / n))), R(Y(lerp(l.a.y, l.b.y, i / n))), 1, 1); } for (const n of nodes) { const P = PX.pen(q), L = lookOf(n, season), r = n.w * k * .95, c1 = n.open ? L.rock[1] : '#c9c4c4', c2 = n.open ? L.lip || L.g(30, 40) : '#e6e2de'; P.poly([[X(n.x) - r, Y(n.y)], [X(n.x) + r, Y(n.y)], [X(n.x), Y(n.y) + r * 1.1]], c1).ell(X(n.x), Y(n.y), r, r * .55, c2); } }
      g.drawImage(api.base, 0, 0); for (const n of nodes) for (const p of n.places) dot(g, R(X(p.sx)), R(Y(p.sy + 40)), p); g.fillStyle = '#54382f'; g.fillRect(R(X(friend.x)) - 2, R(Y(friend.y)) - 3, 5, 5); g.fillStyle = '#ffffff'; g.fillRect(R(X(friend.x)) - 1, R(Y(friend.y)) - 2, 3, 3); g.fillStyle = '#d1493f'; g.fillRect(R(X(friend.x)), R(Y(friend.y)) - 1, 1, 1);
      const vw = W / cam.z * k, vh = H / cam.z * k; g.strokeStyle = '#54382f'; g.lineWidth = 1; g.strokeRect(R(X(cam.x) - vw / 2) + .5, R(Y(cam.y) - vh / 2) + .5, R(vw), R(vh));
    },
    flyTo(x, y, z) { sel = null; go(x, y, z || Math.max(1, cam.z)); setOver(false); }, zoomBy(f) { const z = clamp(cam.z * f, minZ, lim.MAX); go(cam.x, cam.y, z >= 1 ? Math.max(1, R(z)) : z, .6); setOver(z <= minZ * 1.04); },
    fromMini(u, v) { return [box[0] + u * BW, box[1] + v * BH]; }
  };
  resize(); look(home.x, home.y, 1); return api;
}
