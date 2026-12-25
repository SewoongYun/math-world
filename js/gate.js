/* 수학 섬 여행 — 어느 섬을 열어 둘지 정하는 곳 (data/world.js 다음, ui.js 앞에 읽힘)

   열린 섬을 정하는 차례
     1. 주소에 ?open=... 이 붙어 있으면 그대로 (교사용 창의 「학생용 주소」)
     2. 이 기기에서 교사용 창으로 정해 둔 것
     3. data/world.js 의 open 목록
   계절(season)도 같은 차례로 정해지고, 따로 정하지 않으면("auto") 들어온 날짜를 따릅니다.

   닫힌 섬은 모양만 남고(흐릿한 색 · 다리 울타리 · '준비 중'), 그 섬의 장소·주민·길은 만들어지지 않습니다.
   서버가 없는 사이트라 이 잠금은 '장난으로 못 열게' 막는 정도입니다. */
(function () {
  const W = window.WORLD, KEY = 'math-world-open', KEY2 = 'math-world-season';
  const SEAS = ['spring', 'summer', 'autumn', 'winter'];
  const byDate = () => { const m = new Date().getMonth() + 1; return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter'; };
  const okS = s => (SEAS.includes(s) ? s : 'auto');

  /* SHA-256 (비밀번호를 글자 그대로 적어 두지 않으려고) */
  function sha(str) {
    const K = [], H = [], isP = n => { for (let f = 2; f * f <= n; f++) if (n % f === 0) return false; return true; }, frac = x => ((x - Math.floor(x)) * 4294967296) | 0;
    for (let n = 2; K.length < 64; n++) if (isP(n)) { if (H.length < 8) H.push(frac(Math.sqrt(n))); K.push(frac(Math.cbrt(n))); }
    const bytes = Array.from(new TextEncoder().encode(str)), bits = bytes.length * 8;
    bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i > 3 ? 0 : (bits >>> (i * 8)) & 255);
    const rot = (x, n) => (x >>> n) | (x << (32 - n)), w = new Array(64);
    for (let o = 0; o < bytes.length; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = (bytes[o + i * 4] << 24) | (bytes[o + i * 4 + 1] << 16) | (bytes[o + i * 4 + 2] << 8) | bytes[o + i * 4 + 3];
      for (let i = 16; i < 64; i++) { const a = w[i - 15], b = w[i - 2]; w[i] = (w[i - 16] + (rot(a, 7) ^ rot(a, 18) ^ (a >>> 3)) + w[i - 7] + (rot(b, 17) ^ rot(b, 19) ^ (b >>> 10))) | 0; }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
    }
    return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }

  const all = W.islands.map(i => i.id), home = all[0];
  const pass = (W.teacher && W.teacher.pass) || '';
  const tidy = list => all.filter(id => id === home || list.includes(id));            // 출발 섬은 늘 열림
  const def = tidy(Array.isArray(W.open) ? W.open : W.islands.filter(i => i.open !== false).map(i => i.id));
  const sign = (list, s) => sha(list.join('.') + (s && s !== 'auto' ? '~' + s : '') + '|' + pass).slice(0, 10);

  let open = null, from = 'default', pick = okS(W.season), locked = false;
  try {
    const q = new URLSearchParams(location.search), o = q.get('open');
    if (o != null) { const list = tidy(o.split('.')), s = okS(q.get('s')); if (q.get('k') === sign(list, s)) { open = list; from = 'link'; pick = s; } }
    if (!open) {
      const s = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(s)) { open = tidy(s); from = 'device'; }
    }
    locked = from === 'link' && pick !== 'auto';                 // 주소에 계절이 적혀 있으면 그대로
    if (!locked) { const ss = localStorage.getItem(KEY2); if (ss) pick = okS(ss); }
  } catch (e) { /* 저장소를 못 쓰는 곳에서는 기본값 */ }
  if (!open) open = def;

  for (const i of W.islands) i.open = open.includes(i.id);
  /* on: '섬 id' 로 적은 장소는 하늘 섬에만 있는 체험 — 자리는 그 섬 가운데로 치고, 목록은 섬 차례대로 */
  for (const p of W.places) if (p.on) { const i = W.islands.find(q => q.id === p.on); p.at = i ? i.at.slice() : [999, 999]; }
  const at = p => W.islands.find(i => Math.hypot(p[0] - i.at[0], p[1] - i.at[1]) < i.r);
  const shut = p => { const i = at(p); return !!i && !i.open; };
  { const ix = p => { const i = at(p.at); return i ? W.islands.indexOf(i) : -1; }; W.places = W.places.filter(p => !shut(p.at)).map((p, k) => [ix(p), k, p]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(q => q[2]); }
  W.villagers = (W.villagers || []).filter(v => !shut(v.at));
  W.roads = (W.roads || []).filter(line => !line.some(shut));
  if (W.library && !W.places.some(p => p.kind === 'library')) W.library = { ...W.library, shelves: [], desk: [] };

  /* 열어도 갈 길이 없는 섬 (사이에 있는 섬이 닫혀서) */
  function stranded(list) {
    const seen = new Set([home]);
    for (let grew = true; grew;) {
      grew = false;
      for (const [a, b] of W.bridges || []) for (const [x, y] of [[a, b], [b, a]]) if (seen.has(x) && !seen.has(y) && list.includes(y)) { seen.add(y); grew = true; }
    }
    return list.filter(id => !seen.has(id));
  }

  window.GATE = {
    all, def, open, from, sha, stranded, tidy,
    season: pick === 'auto' ? byDate() : pick, seasonPick: pick, today: byDate(), seasonLocked: locked,
    setSeason(s) { try { localStorage.setItem(KEY2, okS(s)); } catch (e) {} },
    check: pw => !!pass && sha(String(pw)) === pass,
    save(list, s) { try { localStorage.setItem(KEY, JSON.stringify(tidy(list))); localStorage.setItem(KEY2, okS(s)); } catch (e) {} },
    clear() { try { localStorage.removeItem(KEY); localStorage.removeItem(KEY2); } catch (e) {} },
    link(list, s) { const l = tidy(list), t = okS(s); return location.origin + location.pathname + '?open=' + l.join('.') + (t === 'auto' ? '' : '&s=' + t) + '&k=' + sign(l, t); },
    line: (list, s) => 'open: ' + JSON.stringify(tidy(list)).replace(/,/g, ', ') + ', season: "' + okS(s) + '",'
  };
})();
