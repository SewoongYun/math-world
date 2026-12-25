/* 수학 섬 여행 — 화면 쪽 (여행 수첩 · 도장 문제 · 도토리 · 책 펼침 · 작품 보기)
   3D 없이도 혼자 움직입니다. 3D 가 안 되는 기기에서는 이 목록만으로 모든 곳을 열 수 있어요. */
(function () {
  'use strict';
  const W = window.WORLD;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'math-world-v1';
  const SFX = window.SFX || { play() {}, start() {}, hold() {}, set() {}, on: () => false };
  const josa = (word, a, b) => (word.charCodeAt(word.length - 1) - 0xAC00) % 28 ? b : a;      // 받침 없으면 a, 있으면 b

  const UI = window.UI = { has3d: false, onPause: null, onTravel: null, onHat: null, onStamp: null, onChar: null };

  /* ── 주소 ── */
  UI.url = u => !u ? '' : /^https?:/i.test(u) ? u : W.base.replace(/\/?$/, '/') + u.replace(/^\.?\//, '');
  UI.bookUrl = b => b.url ? UI.url(b.url) : W.textbook.replace(/#.*$/, '') + '#/' + b.id;
  UI.findBook = id => { for (const s of W.library.shelves) for (const b of s.books) if (b.id === id) return { book: b, shelf: s }; return null; };
  UI.place = id => W.places.find(p => p.id === id);

  /* ── 수식: {분자/분모} 와 숫자끼리의 1/6 을 세로 분수로 ── */
  UI.mathParts = text => {
    const out = [], s = String(text == null ? '' : text);
    const auto = t => {                                   // 1/6, 11/36, 2π/3 처럼 숫자끼리인 것
      const re = /(\d+(?:\.\d+)?π?|π)\/(\d+π?)/g; let last = 0, m;
      while ((m = re.exec(t))) {
        const before = t[m.index - 1], after = t[re.lastIndex];
        if ((before && /[\w.\/]/.test(before)) || (after && /[\w\/]/.test(after))) continue;
        if (m.index > last) out.push(t.slice(last, m.index));
        out.push({ n: m[1], d: m[2] }); last = re.lastIndex;
      }
      if (last < t.length) out.push(t.slice(last));
    };
    let i = 0, buf = '';
    while (i < s.length) {
      if (s[i] === '{') {                                 // {분자/분모}: 괄호 밖의 첫 / 에서 나눔
        const j = s.indexOf('}', i); let k = -1, depth = 0;
        if (j > 0) for (let q = i + 1; q < j; q++) { const c = s[q]; if (c === '(') depth++; else if (c === ')') depth--; else if (c === '/' && !depth) { k = q; break; } }
        if (k > 0) { if (buf) auto(buf); buf = ''; out.push({ n: s.slice(i + 1, k).trim(), d: s.slice(k + 1, j).trim() }); i = j + 1; continue; }
      }
      buf += s[i++];
    }
    if (buf) auto(buf);
    return out;
  };
  UI.math = text => UI.mathParts(text).map(p => typeof p === 'string' ? esc(p)
    : `<span class="frac" role="img" aria-label="${esc(p.d)}분의 ${esc(p.n)}"><span class="fn" aria-hidden="true">${esc(p.n)}</span><span class="fd" aria-hidden="true">${esc(p.d)}</span></span>`).join('');

  /* ── 화면 재료: 테두리 없는 도트 덩어리 ── 모서리를 계단으로 둥글린 바탕(--sb), 이름표·단추를 오려 내는 모양(--k2 …), 무늬(--pat).
        말풍선은 크기에 맞춰 그때그때 그림(UI.blob) ── */
  const DOT = 3, cut = r => Array.from({ length: r }, (_, i) => Math.round(r - Math.sqrt(r * r - (r - i - .5) ** 2)));      // 모서리 반지름 r 칸: 위에서 i 째 줄이 안으로 들어간 칸 수
  const soft = (color, r) => { const n = r * 2 + 1, c = document.createElement('canvas'), q = c.getContext('2d'), k = cut(r); c.width = c.height = n * DOT; q.fillStyle = color; for (let y = 0; y < n; y++) { const d = k[Math.min(y, n - 1 - y)] || 0; q.fillRect(d * DOT, y * DOT, (n - 2 * d) * DOT, DOT); } return 'url(' + c.toDataURL() + ')'; };
  const steps = r => {                                      // 같은 모서리를 clip-path 로
    const k = cut(r), P = [], far = v => v ? 'calc(100% - ' + v * DOT + 'px)' : '100%', px = v => v * DOT + 'px';
    for (let i = r - 1; i >= 0; i--) P.push([k[i], i + 1, 0, 0], [k[i], i, 0, 0]);
    const A = P.map(([x, y]) => [px(x), px(y)]), B = P.slice().reverse().map(([x, y]) => [far(x), px(y)]), C = P.map(([x, y]) => [far(x), far(y)]), D = P.slice().reverse().map(([x, y]) => [px(x), far(y)]);
    return 'polygon(' + [...A, ...B, ...C, ...D].map(p => p.join(' ')).join(', ') + ')';
  };
  {
    const rs = document.documentElement.style;
    rs.setProperty('--sb', soft('#fff8e2', 8)); for (const r of [2, 4, 7, 19]) rs.setProperty('--k' + r, steps(r));
    const G = { p: ['#####', '.#.#.', '.#.#.', '.#.#.', '.#..#'], r: ['...####', '...#...', '...#...', '#..#...', '.#.#...', '..#....'], x: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'], t: ['...#...', '..#.#..', '..#.#..', '.#...#.', '.#...#.', '#######'], s: ['#####', '#....', '.#...', '..#..', '.#...', '#....', '#####'] };
    const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 64 * DOT; q.fillStyle = 'rgba(255,255,255,.17)';
    for (const [g, x, y] of [['p', 6, 6], ['t', 37, 9], ['x', 22, 24], ['s', 52, 30], ['r', 6, 39], ['x', 38, 47], ['p', 52, 56], ['t', 20, 54]]) G[g].forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') q.fillRect(((x + i) % 64) * DOT, ((y + j) % 64) * DOT, DOT, DOT); }));
    rs.setProperty('--pat', 'url(' + c.toDataURL() + ')');
  }
  /* 말풍선: 네 변이 살짝 부푼 덩어리를 그 크기에 맞게 그려 바탕으로 깖 */
  const blobOf = el => {
    const w = Math.round(el.offsetWidth / DOT), h = Math.round(el.offsetHeight / DOT); if (w < 9 || h < 9 || el.dataset.bw === w + 'x' + h) return; el.dataset.bw = w + 'x' + h;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.fillStyle = '#fff8e2';
    const r = Math.min(17, h * .42), puff = Math.min(3, h * .05), side = Math.min(4, w * .02);
    for (let y = 0; y < h; y++) {
      const v = (y + .5) / h * 2 - 1, half = w / 2 - side * v * v; let d = 0;                      // 옆으로 부푼 만큼, 그리고 둥근 모서리
      const e = Math.min(y, h - 1 - y) + .5 - puff * .35; if (e < r) d = r - Math.sqrt(Math.max(0, r * r - (r - Math.max(0, e)) ** 2));
      if (e < puff) d += (1 - Math.max(0, e) / puff) * w * .16;                                     // 위아래 가운데가 도톰하게
      const a = Math.round(w / 2 - half + d); if (w - 2 * a > 0) q.fillRect(a, y, w - 2 * a, 1);
    }
    el.style.backgroundImage = 'url(' + c.toDataURL() + ')';
  };
  const blobRO = window.ResizeObserver ? new ResizeObserver(l => { for (const e of l) blobOf(e.target); }) : null;
  UI.blob = el => { if (blobRO) blobRO.observe(el); blobOf(el); };
  for (const id of ['prompt', 'pActs', 'labSay']) UI.blob($(id));

  /* 말이 한 글자씩 나옴. 다시 부르거나 UI.typeEnd() 하면 한꺼번에 */
  let typing = null;
  UI.typeEnd = () => { if (!typing) return false; const t = typing; typing = null; clearInterval(t.id); t.el.innerHTML = t.html; t.done(); return true; };
  UI.type = (el, html, done) => {
    if (typing) { clearInterval(typing.id); typing = null; }
    el.innerHTML = html; if (reduce || document.hidden) { done(); return; }
    const units = []; (function walk(n) { for (const k of [...n.childNodes]) { if (k.nodeType === 3) { const f = document.createDocumentFragment(); for (const ch of k.textContent) { const e = document.createElement('span'); e.className = 'tw'; e.textContent = ch; f.append(e); units.push(e); } k.replaceWith(f); } else if (k.classList.contains('frac')) { k.classList.add('tw'); units.push(k); } else walk(k); } })(el);
    let i = 0; const t = typing = { el, html, done, id: 0 };
    t.id = setInterval(() => { for (let k = 0; k < 2 && i < units.length; k++) units[i++].classList.remove('tw'); if (i % 6 < 2) SFX.play('blip'); if (i >= units.length) UI.typeEnd(); }, 32);
  };

  /* ── 도트 그림 (이모지처럼 단추 앞에 붙이는 11×11 그림). HTML 에서는 data-ic="이름", 코드에서는 UI.setIc(단추, 이름, 글) ── */
  const ICK = { '#': '#54382f', y: '#ffd23e', Y: '#ff9a1f', w: '#ffffff', o: '#fffaf0', g: '#cfc8d6', G: '#8a8496', r: '#ef4a5c', R: '#c9382f', b: '#2f8fe8', s: '#9fd8ff', n: '#b9834d', N: '#6b4a2f', e: '#5cb85c', E: '#2f7a3a', p: '#ff9ebb', f: '#ffcf9e' };
  const ICONS = {
    bag:     ['...#####...', '..#nnnnn#..', '.#########.', '#YYYYYYYYY#', '#YyyyyyyyY#', '#YYYYYYYYY#', '##NN###NN##', '#nnN#y#Nnn#', '#nnnnnnnnn#', '#nNNNNNNNn#', '.#########.'],
    stamp:   ['....###....', '...#rrr#...', '...#rRr#...', '...#rRr#...', '....#r#....', '...##r##...', '..#rrrrr#..', '.#rrrrrrr#.', '.#########.', '.#wwwwwww#.', '.#########.'],
    acorn:   ['.....##....', '....#N#....', '..#######..', '.#NnNnNnN#.', '#nNnNnNnNn#', '###########', '.#YfYYYYY#.', '.#YfYYYYY#.', '..#YYYYY#..', '...#YYY#...', '....###....'],
    letter:  ['...........', '###########', '##ooooooo##', '#o#ooooo#o#', '#oo#ooo#oo#', '#ooorrrooo#', '#oorrrrroo#', '#ooorrrooo#', '#ooooroooo#', '###########', '...........'],
    hat:     ['...........', '...#####...', '..#eeeee#..', '..#eeEee#..', '..#eeeee#..', '..#yyyyy#..', '..#yyyyy#..', '###########', '#eeeeeeeee#', '.#########.', '...........'],
    gear:    ['....###....', '.##.#G#.##.', '.#G##G##G#.', '..#GGGGG#..', '###G###G###', '#GGG#.#GGG#', '###G###G###', '..#GGGGG#..', '.#G##G##G#.', '.##.#G#.##.', '....###....'],
    sit:     ['...........', '.#########.', '.#nnnnnnn#.', '.#########.', '.#nnnnnnn#.', '.#########.', '###########', '#nnnnnnnnn#', '###########', '.#N#...#N#.', '.###...###.'],
    wave:    ['....#.#....', '...#f#f#.#.', '...#f#f##f#', '.#.#f#f#f#.', '#f##fffff#.', '#ff#fffff#.', '.#fffffff#.', '..#ffffff#.', '..#fffff#..', '...#fff#...', '...#####...'],
    camera:  ['...........', '...###.....', '.##GGG####.', '#GGGGGGGGr#', '#GG#####GG#', '#G##sss##G#', '#G#sswss#G#', '#G##sss##G#', '#GG#####GG#', '#GGGGGGGGG#', '.#########.'],
    map:     ['...........', '.###...###.', '#eee###eee#', '#eee#o#ebe#', '#ere#o#ebe#', '#eee#o#eee#', '#ebe#o#eee#', '#ebe#o#ere#', '#eee###eee#', '.###...###.', '...........'],
    book:    ['..#######..', '.#RRRRRRR#.', '##RoooooR#.', '.#RoooooR#.', '##RoooooR#.', '.#RRRRRRR#.', '##RRRRRRR#.', '.#RRRyRRR#.', '##RRRRRRR#.', '.#RRRRRRR#.', '..#######..'],
    sun:     ['.....Y.....', '.Y...Y...Y.', '..Y.###.Y..', '...#yyy#...', '..#yyyyy#..', 'YY#yyyyy#YY', '..#yyyyy#..', '...#yyy#...', '..Y.###.Y..', '.Y...Y...Y.', '.....Y.....'],
    dusk:    ['...........', '.....Y.....', '.Y...Y...Y.', '..Y.###.Y..', '...#YYY#...', '..#YYYYY#..', 'YY#YYYYY#YY', '###########', '.bbbbbbbbb.', '...bbbbb...', '...........'],
    moon:    ['...###.....', '..#yy#...y.', '.#yy#...yyy', '#yyy#....y.', '#yyy#......', '#yyy#......', '#yyyy#...#.', '#yyyyy###y#', '.#yyyyyyy#.', '..##yyy##..', '....###....'],
    clear:   ['....Y......', '.Y.....Y...', '...###.....', '..#yyy#..Y.', '.#yyyyy#...', 'Y#yyy####..', '.#yy#wwww#.', '..##wwwwww#', '...#wwwwww#', '....######.', '...........'],
    rain:    ['.....#.....', '...#####...', '..#rrRrr#..', '.#rrrRrrr#.', '#rrrrRrrrr#', '#####N#####', '.....N.....', '.....N.....', '.....N.#...', '.....N.#...', '......#....'],
    snow:    ['.....b.....', '...b.b.b...', '....bbb....', '.b...b...b.', '..b..b..b..', 'bbbbbbbbbbb', '..b..b..b..', '.b...b...b.', '....bbb....', '...b.b.b...', '.....b.....'],
    fog:     ['...........', '..GGGG.....', '.G....GGGG.', '...........', '.GGGG...GG.', '.....GGG...', '...........', '..GGGGGG...', '.G......GG.', '...........', '...........'],
    note:    ['....######.', '....#yyyy#.', '....#y####.', '....#y#....', '....#y#....', '....#y#....', '.####y#....', '#yyyyy#....', '#yyyyy#....', '.#####.....', '...........'],
    mute:    ['....######.', '....#gggg#.', '....#g####.', 'r...#g#..r.', '.r..#g#.r..', '..r.#g#r...', '.###rgr....', '#ggggr#....', '#gggrgr....', '.##r##.r...', '..r.....r..'],
    feather: ['.......###.', '.....##ww#.', '....#wwww#.', '...#wwgw#..', '..#wwgww#..', '..#wgww#...', '.#wgww#....', '.#gww##....', '.#N##......', '#N#........', '##.........'],
    cal:     ['..#.....#..', '.#########.', '#rrrrrrrrr#', '###########', '#ooooooooo#', '#o#o#o#o#o#', '#ooooooooo#', '#o#o#o#o#o#', '#ooooooooo#', '###########', '...........'],
    flower:  ['....###....', '...#ppp#...', '.###ppp###.', '#ppp#y#ppp#', '#ppp#y#ppp#', '.###ppp###.', '...#ppp#...', '....#E#....', '..###E#....', '.#ee#E#....', '..###.#....'],
    melon:   ['...........', '...........', '###########', '#eeeeeeeee#', '#wwwwwwwww#', '.#rr#rr#r#.', '.#rrrrrrr#.', '..#r#rr##..', '...#rrr#...', '....###....', '...........'],
    leaf:    ['.....#.....', '....#Y#....', '.#.#YYY#.#.', '#Y##YYY##Y#', '#YYYYYYYYY#', '.#YYYYYYY#.', '#YYYYYYYYY#', '.##YYYYY##.', '...#YNY#...', '....#N#....', '.....#.....'],
    snowman: ['....###....', '...#www#...', '...#w#w#...', '...#www#...', '..##rrr##..', '.#wwwwwww#.', '#wwww#wwww#', '#wwwwwwwww#', '#wwww#wwww#', '.#wwwwwww#.', '..#######..']
  };
  const icUrl = {};
  UI.ic = name => {
    const rows = ICONS[name]; if (!rows) return '';
    if (!icUrl[name]) {
      const c = document.createElement('canvas'); c.width = c.height = 11; const q = c.getContext('2d');
      rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ICK[ch]) { q.fillStyle = ICK[ch]; q.fillRect(x, y, 1, 1); } }));
      icUrl[name] = c.toDataURL();
    }
    return '<i class="ic" aria-hidden="true" style="background-image:url(' + icUrl[name] + ')"></i>';
  };
  UI.icons = Object.keys(ICONS);
  UI.setIc = (el, name, text) => { if (el) el.innerHTML = UI.ic(name) + esc(text); };
  for (const el of document.querySelectorAll('[data-ic]')) el.insertAdjacentHTML('afterbegin', UI.ic(el.dataset.ic));

  UI.ic('acorn'); document.documentElement.style.setProperty('--acorn', 'url(' + icUrl.acorn + ')');

  /* ── 도장 (그 장소의 문제를 맞혀야 찍히고, 도토리 3개를 받음) ── */
  const REWARD = 3;
  UI.hasQuiz = p => !!(p && p.quiz && p.quiz.length);

  /* ── 모자 (도토리를 모으면 열림) ── */
  UI.hats = [
    { id: '', name: '맨머리', need: 0 },
    { id: 'cap', name: '도토리 모자', need: 3 },
    { id: 'grad', name: '학사모', need: 10 },
    { id: 'explorer', name: '탐험가 모자', need: 18 },
    { id: 'crown', name: '왕관', need: 28 },
    { id: 'wizard', name: '마법사 모자', feat: 'books' },      // 아래 셋은 도전 과제를 해내면 열림
    { id: 'star', name: '별 머리띠', feat: 'review' },
    { id: 'laurel', name: '황금 월계관', feat: 'all' }
  ];

  /* ── 여행 친구 (처음에 고르고, 여행 수첩에서 바꿀 수 있음) ── */
  UI.chars = [
    { id: 'squirrel', name: '다람이', kind: '다람쥐', color: '#c9813f' },
    { id: 'rabbit', name: '토리', kind: '토끼', color: '#efe7dc' },
    { id: 'cat', name: '나비', kind: '고양이', color: '#f0b45e' },
    { id: 'fox', name: '여울', kind: '여우', color: '#e2703a' },
    { id: 'bear', name: '곰이', kind: '곰', color: '#8a5a3c' }
  ];

  /* ── 기록 (이 기기에만) ── */
  const blank = () => ({ places: {}, books: {}, desk: {}, stamps: {}, acorns: {}, review: {}, did: {}, feat: {}, quest: {}, from: {}, rev: 2, hat: '', char: 'squirrel' });
  let state = blank();
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) state = Object.assign(state, s); } catch (e) {}
  if (state.rev !== 2) {                                    // 예전에는 카드만 펴도 「들렀음」으로 적었음 → 도장을 받은 곳만 남기고, 이제부터는 체험을 마쳐야 적음
    const p = {}; for (const id in state.places) if (state.stamps[id]) p[id] = 1; state.places = p; state.rev = 2;
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };
  UI.seen = (type, id) => !!state[type][id];
  UI.mark = (type, id) => { if (state[type][id]) return false; state[type][id] = 1; save(); renderPanel(); return true; };
  const GIFT = 2;                                           // 주민의 부탁을 들어주면 받는 도토리
  UI.acorns = () => Object.keys(state.acorns).length + REWARD * W.places.filter(p => state.stamps[p.id]).length + GIFT * Object.keys(state.quest).filter(k => state.quest[k] === 2).length;
  UI.counts = () => {
    const nb = W.library.shelves.reduce((n, s) => n + s.books.length, 0), withQuiz = W.places.filter(UI.hasQuiz);
    return {
      places: W.places.filter(p => state.places[p.id]).length, placesAll: W.places.length,
      stamps: withQuiz.filter(p => state.stamps[p.id]).length, stampsAll: withQuiz.length,
      books: Object.keys(state.books).filter(id => UI.findBook(id)).length, booksAll: nb,
      certAt: Math.min(W.certNeed || Infinity, withQuiz.length)      // 수료증을 받는 도장 수
    };
  };
  /* ── 도전 과제 (수료증을 받은 뒤에도 이어지는 할 거리) ── */
  const quizPlaces = () => W.places.filter(UI.hasQuiz);
  UI.feats = [
    { id: 'tour', name: '섬 한 바퀴', text: '모든 여행지에서 체험하기', of: c => [c.places, c.placesAll] },
    { id: 'books', name: '책벌레', text: '도서관 책을 모두 펼치기', of: c => [c.books, c.booksAll] },
    { id: 'acorns', name: '도토리 수집가', text: '섬에 떨어진 도토리를 모두 줍기', of: () => [Object.keys(state.acorns).length, UI.acornAll || 0] },
    { id: 'review', name: '복습왕', text: '도장 받은 곳의 문제를 한 번 더 맞히기', of: c => [quizPlaces().filter(p => state.review[p.id]).length, c.stampsAll] },
    { id: 'hello', name: '다정한 여행자', text: '동물 친구 다섯에게 인사하기', of: () => [Object.keys(state.did.hello || {}).length, 5] },
    { id: 'rest', name: '쉬어 가기', text: '열기구나 벤치에서 잠깐 쉬기', of: () => [state.did.rest ? 1 : 0, 1] },
    { id: 'night', name: '밤 산책', text: '밤에 다른 섬으로 건너가기', of: () => [state.did.night ? 1 : 0, 1] },
    { id: 'photo', name: '사진 작가', text: '섬의 큰 상징물 앞에서 기념사진 찍기', of: () => [state.did.photo ? 1 : 0, 1] },
    { id: 'helper', name: '믿음직한 이웃', text: '섬 주민의 부탁을 모두 들어주기', of: () => [UI.quests().filter(v => state.quest[v.kind] === 2).length, UI.quests().length] }
  ];
  /* ── 주민의 부탁 (data/world.js 의 villagers[].ask). 0 = 아직 못 들음 · 1 = 들음 · 2 = 들어줌 ── */
  UI.quests = () => (W.villagers || []).filter(v => v.ask && v.ask.need);
  UI.questOf = id => state.quest[id] || 0;
  UI.questProg = v => {                                     // [지금까지, 채워야 할 만큼]
    const a = v.ask.need, c = UI.counts(), s = state.quest[v.kind], b0 = s === 1 ? state.from[v.kind] || 0 : 0;
    const cap = (n, need, all) => { const left = all - b0; return b0 && left > 0 ? [Math.min(n - b0, Math.min(need, left)), Math.min(need, left)] : [Math.min(n, need), need]; };      // 부탁을 받기 전에 해 둔 것은 빼고 셈 (남은 것이 모자라면 남은 만큼만)
    if (a.places) return cap(c.places, Math.min(a.places, c.placesAll || a.places), c.placesAll);
    if (a.books) return cap(c.books, Math.min(a.books, c.booksAll || a.books), c.booksAll);
    if (a.stamps) { const ids = a.stamps.filter(id => UI.place(id)); return ids.length ? [ids.filter(id => state.stamps[id]).length, ids.length] : [1, 1]; }
    if (a.acorns) return cap(Object.keys(state.acorns).length, Math.min(a.acorns, UI.acornAll || a.acorns), UI.acornAll || 0);
    if (a.night) return [UI.isNight && UI.isNight() ? 1 : 0, 1];
    if (a.photo) return [(state.did.photos || 0) > b0 || (!b0 && state.did.photo) ? 1 : 0, 1];
    return [1, 1];
  };
  UI.questTake = id => { if (state.quest[id]) return false;
    const v = UI.quests().find(q => q.kind === id), a = v ? v.ask.need : {}, c = UI.counts();
    state.from[id] = a.places ? c.places : a.books ? c.books : a.acorns ? Object.keys(state.acorns).length : a.photo ? state.did.photos || (state.did.photo ? state.did.photos = 1 : 0) : 0;
    state.quest[id] = 1; save(); renderPanel(); return true; };
  UI.shot = () => { state.did.photos = (state.did.photos || 0) + 1; state.did.photo = 1; save(); renderPanel(); };
  /* 체험을 끝까지 마쳤을 때 (체험 창의 확인, 작품을 어느 만큼 살펴봄, 도서관 책 펼침) */
  UI.labDone = id => UI.mark('places', id);
  UI.needLab = p => !!(p && window.LAB && LAB.of(p) && !state.places[p.id] && !state.stamps[p.id]);      // 아직 체험하지 않아서 도장 문제가 잠긴 곳
  UI.questEnd = id => { if (state.quest[id] === 2) return false; const before = UI.acorns(); state.quest[id] = 2; save(); renderPanel(); pop(); newHat(before); return true; };
  let featsReady = false;                                   // 여행을 시작하기 전에는 알림 없이 조용히 맞춰 둠
  const featOf = f => { const [n, all] = f.of(UI.counts()); return { n: Math.min(n, all), all, done: all > 0 && n >= all }; };
  UI.featDone = id => id === 'all' ? UI.feats.every(f => state.feat[f.id]) : !!state.feat[id];
  UI.featCount = () => UI.feats.filter(f => state.feat[f.id]).length;
  function checkFeats() {
    let fresh = null;
    for (const f of UI.feats) if (!state.feat[f.id] && featOf(f).done) { state.feat[f.id] = 1; fresh = f; }
    if (!fresh) return;
    save();
    if (!featsReady) return;
    const hat = UI.hats.find(h => h.feat === fresh.id), all = UI.featDone('all');
    setTimeout(() => { UI.toast(all ? '도전 과제를 모두 해냈어요! 황금 월계관이 열렸어요' : '도전 과제 달성: ' + fresh.name + (hat ? ' · 새 모자 ' + hat.name : '')); SFX.play('feat'); }, 3200);
  }
  UI.did = (id, key) => {
    if (key != null) { const m = state.did[id] = state.did[id] || {}; if (m[key]) return; m[key] = 1; } else { if (state.did[id]) return; state.did[id] = 1; }
    save(); renderPanel();
  };
  UI.hat = () => state.hat;
  const me = () => UI.chars.find(c => c.id === state.char) || UI.chars[0];
  UI.char = () => me().id;
  let faces = {};
  UI.setPortraits = map => { faces = map || {}; renderChars(); };
  function renderChars() {
    const html = UI.chars.map(c => `<button type="button" data-char="${c.id}" aria-pressed="${c.id === me().id}">${faces[c.id] ? `<img src="${faces[c.id]}" alt="" width="44" height="44">` : `<span class="ph" style="background:${c.color}"></span>`}<b>${esc(c.name)}</b><small>${esc(c.kind)}</small></button>`).join('');
    $('charList').innerHTML = html; $('charList2').innerHTML = html;
    const f = $('stFace'); if (faces[me().id]) { f.src = faces[me().id]; f.hidden = false; }
    $('stName').textContent = me().name;
    $('introOwner').textContent = W.owner;
  }
  function pickChar(e) {
    const b = e.target.closest('button[data-char]'); if (!b || b.dataset.char === state.char) return;
    state.char = b.dataset.char; save(); renderChars();
    if (UI.onChar) UI.onChar(UI.char());
    (e.currentTarget.querySelector('[aria-pressed="true"]') || b).focus();
  }
  $('charList').addEventListener('click', pickChar); $('charList2').addEventListener('click', pickChar);
  $('faceBtn').addEventListener('click', () => UI.tab('look'));
  function pop() { const c = $('acornChip'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
  function newHat(before) { const h = UI.hats.find(x => x.need > before && x.need <= UI.acorns()); if (h) setTimeout(() => { UI.toast('새 모자가 열렸어요: ' + h.name + ' (여행 수첩에서 써 보기)'); SFX.play('hat'); }, 900); }
  UI.pickAcorn = id => { if (state.acorns[id]) return false; const before = UI.acorns(); state.acorns[id] = 1; save(); renderPanel(); pop(); newHat(before); return true; };
  UI.stamped = id => !!state.stamps[id];
  function stamp(id) {
    const p = UI.place(id); if (!UI.hasQuiz(p) || state.stamps[id]) return false;
    const before = UI.acorns(); state.stamps[id] = 1; save(); renderPanel(); pop(); newHat(before);
    if (UI.onStamp) UI.onStamp(id);
    return true;
  }

  /* ── 알림 ── */
  let toastT;
  UI.toast = msg => { const t = $('toast'); t.textContent = msg; t.classList.toggle('up', !!(UI.quizOpen && UI.quizOpen()) || UI.labOpen()); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2800); };
  /* 섬에 들어설 때 크게 뜨는 이름 */
  let bannerT;
  UI.banner = (title, sub) => { const b = $('banner'); $('bTitle').textContent = title; $('bSub').textContent = sub || ''; b.classList.add('on'); clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('on'), 2600); };

  /* ── 작품 보기 ── */
  const viewer = $('viewer'), frame = $('vFrame');
  let viewerOpen = false, clearT, inPlace = null, seenT = 0;
  function load(title, url) {
    clearTimeout(clearT);
    $('vTitle').textContent = title; $('vNew').href = url;
    if (frame.dataset.url !== url) { frame.src = url; frame.dataset.url = url; }
  }
  function show() {
    viewerOpen = true; seenT = performance.now(); viewer.classList.add('on'); viewer.setAttribute('aria-hidden', 'false');
    UI.panel(false); SFX.hold(true);
    if (UI.onPause) UI.onPause(true);
    try { history.pushState({ viewer: 1 }, ''); } catch (e) {}
    $('vBack').focus();
  }
  UI.closeViewer = () => {
    if (!viewerOpen) return;
    if (inPlace) { if (performance.now() - seenT > 20000 && UI.mark('places', inPlace)) { const p = UI.place(inPlace); setTimeout(() => UI.toast('「' + p.name + '」 체험 완료!'), 700); if (UI.onLab) UI.onLab(inPlace); } inPlace = null; }
    viewerOpen = false; viewer.classList.remove('on'); viewer.setAttribute('aria-hidden', 'true');
    const ir = $('iris'); if (!ir.hidden) { SFX.play('exit'); setTimeout(() => ir.classList.remove('shut'), 260); setTimeout(() => { if (!viewerOpen) ir.hidden = true; }, 900); }   // 밖으로 나오면 다시 밝아짐
    clearT = setTimeout(() => { frame.src = 'about:blank'; frame.dataset.url = ''; }, 450);   // 소리·타이머 멈추기
    if (UI.onPause) UI.onPause(false);
    SFX.hold(false);
    $('scene').focus();
  };
  UI.viewerOpen = () => viewerOpen;
  UI.openWork = (title, url) => { if (!url) return; load(title, UI.url(url)); show(); };
  $('vBack').addEventListener('click', UI.closeViewer);
  addEventListener('popstate', () => { if (viewerOpen) UI.closeViewer(); });

  /* ── 책 펼치기 ── */
  const opening = $('opening');
  let openingBusy = false;
  function playOpening(o, title, url) {
    if (openingBusy) return;
    load(title, url);                       // 책이 펼쳐지는 동안 미리 불러오기
    if (reduce) { show(); return; }
    openingBusy = true;
    opening.style.setProperty('--c', o.color);
    $('obKicker').textContent = o.kicker; $('obName').textContent = o.title; $('obGlyph').innerHTML = UI.math(o.formula || '');
    $('obUnit').textContent = o.kicker; $('obTitle').textContent = o.title; $('obFormula').innerHTML = UI.math(o.formula || o.title);
    opening.className = 'opening'; opening.hidden = false;
    void opening.offsetWidth;
    opening.classList.add('on');
    setTimeout(() => opening.classList.add('open'), 520);
    setTimeout(() => { opening.classList.add('zoom'); show(); }, 1650);
    setTimeout(() => { opening.hidden = true; opening.className = 'opening'; openingBusy = false; }, 2250);
  }
  UI.openBook = id => {
    const f = UI.findBook(id); if (!f) return;
    const fresh = UI.mark('books', id); UI.mark('places', 'library');
    playOpening({ color: f.shelf.color, kicker: f.shelf.title, title: f.book.title, formula: f.book.formula }, f.book.title + ' · 확률과 통계 3D 교과서', UI.bookUrl(f.book));
    const c = UI.counts();
    if (fresh) setTimeout(() => UI.toast('펼친 책 ' + c.books + ' / ' + c.booksAll), 2400);
  };
  UI.openDesk = id => {
    const d = W.library.desk.find(x => x.id === id); if (!d) return;
    UI.mark('desk', id); UI.mark('places', 'library');
    playOpening({ color: d.color, kicker: d.kicker, title: d.title, formula: '' }, d.title, UI.url(d.url));
  };
  UI.enterPlace = (id, byDoor) => {
    const p = UI.place(id); if (!p) return;
    if (!p.url) { UI.toast('「' + p.name + '」은 아직 준비 중이에요.'); return; }
    inPlace = id; enterWith(p.name, p.url, byDoor ? id : null);
  };
  /* 문으로 들어가기: 문 소리와 함께 화면이 동그랗게 조여들며 어두워진 뒤 작품이 열림 */
  const iris = $('iris');
  let entering = false;
  /* 화면이 동그랗게 닫혔다가 다시 열림 — 닫힌 동안 cb 를 부름 (계단을 오르내릴 때) */
  UI.fade = (cb, snd) => {
    if (entering || viewerOpen) return false;              // 이미 열리고 닫히는 중이면 하지 않았다고 알려 줌
    if (reduce) { cb(); return true; }
    entering = true; SFX.play(snd || 'door');
    iris.hidden = false; iris.classList.remove('shut'); void iris.offsetWidth; iris.classList.add('shut');
    setTimeout(() => { cb(); iris.classList.remove('shut'); setTimeout(() => { iris.hidden = true; entering = false; }, 620); }, 600); return true;
  };
  function enterWith(title, url, id) {
    if (entering || viewerOpen || openingBusy) return;
    load(title, UI.url(url));
    if (reduce) { show(); return; }
    entering = true; SFX.play('door');
    if (id && UI.onEnter) UI.onEnter(id);
    iris.hidden = false; iris.classList.remove('shut'); void iris.offsetWidth; iris.classList.add('shut');
    setTimeout(() => { entering = false; show(); }, 640);
  }

  /* ── 도장 문제 ── */
  const quizEl = $('quiz');
  let qz = null;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  UI.quizOpen = () => !!qz;
  UI.labOpen = () => !!(window.LAB && LAB.isOpen && LAB.isOpen());
  UI.quiz = id => {
    const p = UI.place(id); if (!UI.hasQuiz(p) || qz || viewerOpen || openingBusy) return;
    if (UI.needLab(p)) { LAB.open(id); UI.toast('먼저 체험을 마치면 도장 문제가 열려요'); return; }
    qz = { p, order: shuffle(p.quiz.map((_, i) => i)), n: 0 };
    UI.panel(false); $('toast').classList.remove('on');
    quizEl.style.setProperty('--c', p.color || '#b8432f');
    $('qKicker').textContent = p.subject || ''; $('qPlace').textContent = p.name;
    quizEl.hidden = false; quizEl.setAttribute('aria-hidden', 'false');
    if (UI.onPause) UI.onPause(true);
    ask();
    $('qCard').focus();
  };
  function ask() {
    const q = qz.p.quiz[qz.order[qz.n % qz.order.length]];
    qz.q = q; qz.answered = false;
    qz.choices = shuffle(q.choices.map((t, i) => ({ t, ok: i === q.answer - 1 })));
    $('qText').innerHTML = UI.math(q.q);
    $('qChoices').innerHTML = qz.choices.map((c, i) => `<li><button type="button" data-pick="${i}"><kbd>${i + 1}</kbd><span>${UI.math(c.t)}</span></button></li>`).join('');
    $('qResult').hidden = true; $('qResult').className = 'q-result';
    $('qState').textContent = UI.stamped(qz.p.id) ? (state.review[qz.p.id] ? '도장도 복습도 마쳤어요. 연습으로 풀어 보세요.' : '도장은 이미 받았어요. 한 번 더 맞히면 복습 완료!') : '맞히면 도장 쾅 + 도토리 ' + REWARD + '개';
    $('qNext').hidden = true;
  }
  function choose(i) {
    if (!qz || qz.answered || !qz.choices[i]) return;
    qz.answered = true;
    const c = qz.choices[i], btns = [...$('qChoices').querySelectorAll('button')];
    btns.forEach((b, k) => { b.disabled = true; if (k === i) b.classList.add(c.ok ? 'ok' : 'no'); });
    const res = $('qResult'), next = $('qNext');
    res.hidden = false; next.hidden = false; $('qState').textContent = '';
    if (c.ok) {
      const was = UI.stamped(qz.p.id), fresh = stamp(qz.p.id), n = UI.counts(), again = was && !state.review[qz.p.id];
      if (again) { state.review[qz.p.id] = 1; save(); renderPanel(); }
      res.classList.add('good'); res.classList.toggle('fresh', fresh);
      $('qStampName').textContent = qz.p.name;
      $('qMsg').textContent = fresh ? '정답! 도장 쾅 · 도토리 +' + REWARD + (n.stamps === n.stampsAll ? ' · 모든 섬의 도장을 모았어요!' : n.stamps === n.certAt ? ' · 수료증을 받을 만큼 모았어요!' : ' (도장 ' + n.stamps + '/' + n.stampsAll + ')') : again ? '정답! 복습 완료 (' + quizPlaces().filter(p => state.review[p.id]).length + '/' + n.stampsAll + ')' : '정답!';
      $('qWhy').innerHTML = UI.math(qz.q.why || '');
      SFX.play(fresh ? 'stamp' : 'right'); qz.mood = fresh ? 'heart' : 'smile';
      qz.finale = fresh && (n.stamps === n.stampsAll || n.stamps === n.certAt);
      next.textContent = qz.finale ? '수료증 받으러 가기' : '계속 여행하기'; next.dataset.go = 'close';
    } else {
      res.classList.add('bad'); SFX.play('wrong'); qz.mood = 'drop';
      $('qMsg').textContent = '아쉬워요, 다시 생각해 볼까요?';
      $('qWhy').innerHTML = UI.math(qz.q.hint || '체험을 한 번 더 해 보고 다시 도전해 보세요.');
      next.textContent = qz.order.length > 1 ? '다른 문제로 다시 도전' : '다시 풀기'; next.dataset.go = 'next';
    }
    next.focus();
  }
  function closeQuiz() {
    if (!qz) return;
    if (qz.finale) setTimeout(() => UI.finale(), 350);
    if (qz.mood && UI.onEmote) UI.onEmote(qz.mood);                    // 문제를 풀고 돌아오면 캐릭터가 기뻐하거나 땀을 흘림
    qz = null; quizEl.hidden = true; quizEl.setAttribute('aria-hidden', 'true');
    if (UI.onPause) UI.onPause(false);
    if (UI.onStamp) UI.onStamp();
    $('scene').focus();
  }
  UI.closeQuiz = closeQuiz;
  quizEl.addEventListener('click', e => {
    if (e.target === quizEl) return closeQuiz();
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pick != null) choose(+b.dataset.pick);
    else if (b.id === 'qX' || b.dataset.go === 'close') closeQuiz();
    else if (b.dataset.go === 'next') { qz.n++; ask(); $('qCard').focus(); }
  });

  /* ── 여행 수첩 ── */
  const panel = $('panel');
  let panelOpen = false;
  UI.panel = (on, tab) => {
    panelOpen = on == null ? !panelOpen : on; if (tab) UI.tab(tab); if (panelOpen) UI.bag(false);
    panel.classList.toggle('on', panelOpen); panel.setAttribute('aria-hidden', String(!panelOpen));
    $('noteBtn').setAttribute('aria-expanded', String(panelOpen));
    if (panelOpen && UI.settings) UI.settings(false);
    if (panelOpen) $('panelX').focus();
  };
  UI.panelOpen = () => panelOpen;
  UI.tab = t => { panel.dataset.tab = t; for (const b of $('tabs').children) b.setAttribute('aria-selected', String(b.dataset.to === t)); panel.scrollTop = 0; };
  UI.tab('stamp'); $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) UI.tab(b.dataset.to); });

  /* ── 여행 가방: 메뉴 그림 아홉 개 ── */
  const bag = $('bag'), apps = [...$('apps').children]; let bagOn = false;
  UI.bagOpen = () => bagOn;
  UI.bag = on => { on = on == null ? !bagOn : !!on; if (on === bagOn) return; bagOn = on; bag.hidden = !on; $('bagBtn').setAttribute('aria-expanded', String(on)); if (on) { panelOpen && UI.panel(false); SFX.play('open'); (apps.find(b => !b.matches('body:not(.sky) .skyonly')) || apps[1]).focus({ preventScroll: true }); } else if (bag.contains(document.activeElement)) $(document.body.classList.contains('sky') ? 'sky' : 'scene').focus(); };
  $('bagBtn').addEventListener('click', () => UI.bag());
  for (const b of apps) { b.setAttribute('aria-label', b.textContent.trim()); }
  bag.addEventListener('click', e => { if (e.target === bag || e.target.closest('.apps button')) UI.bag(false); });
  bag.addEventListener('keydown', e => { const i = apps.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key]; if (d && i >= 0) { e.preventDefault(); e.stopPropagation(); apps[(i + d + 9) % 9].focus(); } });
  $('askBtn').addEventListener('click', () => UI.panel(true, 'ask')); $('lookBtn').addEventListener('click', () => UI.panel(true, 'look')); $('bookBtn').addEventListener('click', () => UI.panel(true, 'book'));
  const isleOf = p => W.islands.find(i => i.id === p.on) || W.islands.reduce((m, i) => { const d = Math.hypot(p.at[0] - i.at[0], p.at[1] - i.at[1]) - i.r; return !m || d < m[1] ? [i, d] : m; }, null)[0];
  let isleOn = null;                                        // 수첩에서 펴 둔 섬
  $('placeList').addEventListener('toggle', e => { const id = e.target.dataset && e.target.dataset.isle; if (id && isleOn) e.target.open ? isleOn.add(id) : isleOn.delete(id); }, true);
  function renderPanel() {
    checkFeats();
    const c = UI.counts(), a = UI.acorns();
    $('acornN').textContent = a;
    $('noteCount').textContent = c.stamps + '/' + c.stampsAll;
    $('stStampN').textContent = c.stamps + '/' + c.stampsAll;
    $('bagDot').hidden = !UI.quests().some(v => state.quest[v.kind] === 1 && (p => p[0] >= p[1])(UI.questProg(v)));      // 다 해낸 부탁이 있으면 가방에 느낌표
    $('certBtn').hidden = !complete(); $('certLeft').hidden = complete() || !c.stampsAll; $('certLeft').textContent = '도장 ' + (c.certAt - c.stamps) + '개를 더 모으면 수료증을 받아요.';
    { const nx = UI.hats.find(h => h.need > a); $('panelSum').innerHTML = '도토리 ' + a + '개' + (nx ? ' · ' + (nx.need - a) + '개 더 모으면 ' + esc(nx.name) : '') + '<br>체험한 곳 ' + c.places + '곳 · 펼친 책 ' + c.books + '권'; }
    $('hatList').innerHTML = UI.hats.map(h => {
      const open = h.feat ? UI.featDone(h.feat) : a >= h.need;
      return `<button data-hat="${esc(h.id)}" aria-pressed="${state.hat === h.id}" ${open && UI.has3d ? '' : 'disabled'}>${esc(h.name)}<small>${open ? (state.hat === h.id ? '쓰고 있어요' : '써 보기') : (h.feat ? '도전 과제: ' + (h.feat === 'all' ? '모두 달성' : UI.feats.find(f => f.id === h.feat).name) : '도토리 ' + h.need + '개')}</small></button>`;
    }).join('');
    { const qs = UI.quests();                               // 주민의 부탁
      $('askHead').hidden = $('askList').hidden = !qs.length;
      $('askN').textContent = qs.filter(v => state.quest[v.kind] === 2).length + ' / ' + qs.length;
      $('askList').innerHTML = qs.map(v => {
        const s = state.quest[v.kind] || 0, p = UI.questProg(v);
        return `<li style="--c:#d1493f"><span class="slot${s === 2 ? ' got' : ''}" aria-hidden="true">${s === 2 ? '♥' : s ? '!' : ''}</span>
        <span><b>${esc(v.name)}</b><small>${s ? esc(v.ask.short || '부탁') : '주민을 눌러 부탁을 들어 보세요'}</small></span>
        <span class="go"><b class="cnt">${s === 2 ? '해결' : s ? (p[0] >= p[1] ? '알리러 가기' : p[0] + ' / ' + p[1]) : ''}</b></span></li>`;
      }).join(''); }
    $('featN').textContent = UI.featCount() + ' / ' + UI.feats.length;
    $('featList').innerHTML = UI.feats.map(f => {
      const s = featOf(f), done = !!state.feat[f.id], hat = UI.hats.find(h => h.feat === f.id);
      return `<li style="--c:#e9b23c"><span class="slot${done ? ' got' : ''}" aria-hidden="true">${done ? '★' : ''}</span>
        <span><b>${esc(f.name)}</b><small>${esc(f.text)}${hat ? ' · 상: ' + esc(hat.name) : ''}</small></span>
        <span class="go"><b class="cnt">${done ? '달성' : s.n + ' / ' + s.all}</b></span></li>`;
    }).join('');
    const row = p => {
      const q = UI.hasQuiz(p), got = !!state.stamps[p.id];
      const line = got ? '<span class="done">도장 받음' + (state.review[p.id] ? ' · 복습 완료' : '') + '</span>' : q ? (state.places[p.id] ? '체험했어요 · 문제를 풀면 도장' : UI.needLab(p) ? '체험을 마치면 문제가 열려요' : '문제를 풀면 도장') : esc(p.subject || '');
      return `
      <li class="${q ? '' : 'noquiz'}" style="--c:${esc(p.color)}"><span class="slot${got ? ' got' : ''}" aria-hidden="true">${got ? '★' : q ? '?' : ''}</span>
        <span><b>${esc(p.name)}</b><small>${line}${p.url === '' ? ' · 준비 중' : ''}</small></span>
        <span class="go">${UI.has3d ? `<button class="btn sm" data-travel="${esc(p.id)}">가기</button>` : ''}${p.url ? `<button class="btn sm" data-enter="${esc(p.id)}">열기</button>` : ''}${window.LAB && LAB.of(p) ? `<button class="btn sm ${state.places[p.id] ? '' : 'primary'}" data-lab="${esc(p.id)}">체험</button>` : ''}${q && !UI.needLab(p) ? `<button class="btn sm ${got ? '' : 'primary'}" data-quiz="${esc(p.id)}">${got ? '다시' : '문제'}</button>` : ''}</span>
      </li>`;
    };
    /* 섬마다 접었다 펴는 묶음. 처음에는 아직 도장을 다 못 모은 첫 섬만 펴 둠 */
    const sets = W.islands.map(i => ({ i, ps: W.places.filter(p => isleOf(p) === i) })).filter(s => s.ps.length), num = s => { const q = s.ps.filter(UI.hasQuiz); return [q.filter(p => state.stamps[p.id]).length, q.length]; };
    if (!isleOn) { const s = sets.find(s => { const [a, b] = num(s); return a < b; }) || sets[0]; isleOn = new Set(s ? [s.i.id] : []); }
    $('placeList').innerHTML = sets.map(s => { const [a, b] = num(s), full = b && a === b; return `<details data-isle="${esc(s.i.id)}" ${isleOn.has(s.i.id) ? 'open' : ''}><summary><b>${esc(s.i.name)}</b><span class="bar" aria-hidden="true"><i style="width:${b ? a / b * 100 : 0}%"></i></span><small${full ? ' class="done"' : ''}>${b ? a + ' / ' + b : ''}</small></summary><ul class="plist">${s.ps.map(row).join('')}</ul></details>`; }).join('');
    $('shelfList').innerHTML = W.library.shelves.map(s => `
      <p class="shelf-t" style="--c:${esc(s.color)}">${esc(s.title)}</p>
      <div class="books" style="--c:${esc(s.color)}">${s.books.map(b => `<button data-book="${esc(b.id)}" class="${state.books[b.id] ? 'read' : ''}">${esc(b.title)}</button>`).join('')}</div>`).join('');
    $('deskList').innerHTML = W.library.desk.map(d => `
      <li style="--c:${esc(d.color)}"><span class="dot"></span>
        <span><b>${esc(d.title)}</b><small>${esc(d.kicker)}</small></span>
        <span class="go"><button class="btn sm primary" data-desk="${esc(d.id)}">펼치기</button></span>
      </li>`).join('');
  }
  UI.renderPanel = renderPanel;
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.book) UI.openBook(b.dataset.book);
    else if (b.dataset.desk) UI.openDesk(b.dataset.desk);
    else if (b.dataset.quiz) UI.quiz(b.dataset.quiz);
    else if (b.dataset.enter) UI.enterPlace(b.dataset.enter);
    else if (b.dataset.lab) LAB.open(b.dataset.lab);
    else if (b.dataset.travel && UI.onTravel) { UI.panel(false); UI.onTravel(b.dataset.travel); }
    else if (b.dataset.hat != null) { state.hat = b.dataset.hat; save(); renderPanel(); if (UI.onHat) UI.onHat(state.hat); }
  });
  $('panelX').addEventListener('click', () => UI.panel(false));
  $('noteBtn').addEventListener('click', () => UI.panel(true, 'stamp'));
  $('resetBtn').addEventListener('click', () => {
    if (!confirm('도장·도토리·펼친 책 기록을 모두 지울까요?')) return;
    const ch = state.char; state = blank(); state.char = ch; save(); renderPanel(); if (UI.onHat) UI.onHat(''); if (UI.onReset) UI.onReset(); UI.toast('기록을 지웠어요.');
  });

  /* ── 수료증 (도장을 모두 모으면) ── */
  const certEl = $('cert'), certCv = $('certCanvas');
  let certOn = false;
  UI.certOpen = () => certOn;
  function complete() { const c = UI.counts(); return c.stampsAll > 0 && c.stamps >= c.certAt; }
  /* 확인 코드: 이름·받은 날·해낸 도전 과제 수를 섞어 만든 짧은 글자. 교사용 화면에서 맞춰 볼 수 있음 (장난을 막는 정도이고, 교사용 비밀번호를 바꾸면 예전 코드는 맞지 않게 됨) */
  const B36 = n => n.toString(36).toUpperCase(), salt = (W.teacher && W.teacher.pass) || 'math-world';
  const hash5 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ('0000' + B36(h >>> 0)).slice(-5); };
  const plain = s => String(s).replace(/\s+/g, '');
  const dayOf = d => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5);
  UI.certCode = (name, d, feats) => { const head = B36((d.getFullYear() - 2020) % 36) + ('0' + B36(dayOf(d))).slice(-2) + Math.min(9, feats); return head + '-' + hash5(plain(name) + '|' + head + '|' + salt); };
  UI.certRead = (name, code) => {
    const m = /^([0-9A-Z])([0-9A-Z]{2})(\d)-?([0-9A-Z]{5})$/.exec(plain(code).toUpperCase()); if (!m || !plain(name)) return null;
    const head = m[1] + m[2] + m[3]; if (hash5(plain(name) + '|' + head + '|' + salt) !== m[4]) return null;
    return { date: new Date(2020 + parseInt(m[1], 36), 0, parseInt(m[2], 36)), feats: +m[3] };
  };
  function drawCert() {
    const g = certCv.getContext('2d'), w = certCv.width, h = certCv.height, c = UI.counts(), who = me(), name = $('certName').value.trim();
    const f11 = (n, bold) => (bold ? '700 ' : '') + n + 'px MW, MWN, Galmuri11, "Pretendard Variable", "Malgun Gothic", sans-serif', f14 = '15px MW, MWN, Galmuri11, "Pretendard Variable", "Malgun Gothic", sans-serif';
    const ink = '#211d2b', tan = '#c69a5d', paper = '#f8eecb', red = '#d1493f';
    g.imageSmoothingEnabled = false; g.textBaseline = 'alphabetic';
    g.fillStyle = ink; g.fillRect(0, 0, w, h); g.fillStyle = tan; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = paper; g.fillRect(12, 12, w - 24, h - 24);
    g.fillStyle = tan; g.fillRect(24, 24, w - 48, 3); g.fillRect(24, h - 27, w - 48, 3); g.fillRect(24, 24, 3, h - 48); g.fillRect(w - 27, 24, 3, h - 48);
    for (const [x, y] of [[18, 18], [w - 33, 18], [18, h - 33], [w - 33, h - 33]]) { g.fillStyle = ink; g.fillRect(x, y, 15, 15); g.fillStyle = '#e9b23c'; g.fillRect(x + 3, y + 3, 9, 9); }
    g.textAlign = 'center'; g.fillStyle = red; g.font = f11(24, true); g.fillText(W.name, w / 2, 70);
    g.fillStyle = ink; g.font = f11(48, true); g.fillText('수 료 증', w / 2, 126);
    g.fillStyle = ink; g.fillRect(60, 160, 144, 144); g.fillStyle = '#86b6c9'; g.fillRect(66, 166, 132, 132);
    if (faces[who.id]) { const im = new Image(); im.onload = () => { g.imageSmoothingEnabled = false; g.drawImage(im, 66, 166, 132, 132); }; im.src = faces[who.id]; }
    else { g.fillStyle = who.color; g.fillRect(96, 196, 72, 72); }
    g.textAlign = 'left'; g.fillStyle = '#7a6a52'; g.font = f11(12); g.fillText('이름', 236, 176);
    g.fillStyle = name ? ink : '#c9b98f'; g.font = f11(36, true); g.fillText(name || '이름을 적어 보세요', 236, 220);
    g.fillStyle = ink; g.fillRect(236, 232, 424, 3);
    g.font = f14; g.fillStyle = ink;
    ['위 사람은 ' + who.name + josa(who.name, '와', '과') + ' 함께 수학 섬을 여행하며', '여행지 ' + c.stamps + '곳의 도장 문제를 ' + (c.stamps === c.stampsAll ? '모두 ' : '') + '풀었으므로', '이 증서를 드립니다.'].forEach((t, i) => g.fillText(t, 236, 264 + i * 24));
    { const got = W.places.filter(p => UI.hasQuiz(p) && state.stamps[p.id]), pt = [42, 30, 21, 16].find(q => Math.floor(450 / q) * Math.floor(66 / q) >= got.length) || 16, col = Math.floor(450 / pt), sz = pt > 30 ? pt - 8 : pt - 4, e = pt > 21 ? 3 : 2;      // 받은 도장: 많아질수록 작게 여러 줄로
      got.forEach((p, i) => { const x = 60 + i % col * pt, y = 322 + (got.length <= col && pt === 42 ? 12 : 0) + Math.floor(i / col) * pt; g.fillStyle = ink; g.fillRect(x, y, sz, sz); g.fillStyle = p.color; g.fillRect(x + e, y + e, sz - e * 2, sz - e * 2); if (pt > 16) { g.fillStyle = '#fff'; g.font = f11(12, true); g.textAlign = 'center'; g.fillText('★', x + sz / 2, y + sz / 2 + 5); } }); }
    { const fd = UI.featCount(), fa = UI.feats.length;                             // 도전 과제: 해낸 만큼 금빛 칸
      g.textAlign = 'right'; g.fillStyle = '#7a6a52'; g.font = f11(12); g.fillText('도전 과제 ' + fd + ' / ' + fa, 660, 346);
      UI.feats.forEach((f, i) => { const x = 663 - (fa - i) * 15, y = 356; g.fillStyle = ink; g.fillRect(x, y, 12, 12); g.fillStyle = state.feat[f.id] ? '#e9b23c' : paper; g.fillRect(x + 2, y + 2, 8, 8); }); }
    const d = new Date();
    g.textAlign = 'right'; g.fillStyle = ink; g.font = f14; g.fillText(d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일', 660, 404);
    g.font = f11(24, true); g.fillText(W.owner, 660, 440);
    g.textAlign = 'left'; g.font = f11(12); g.fillStyle = '#7a6a52'; g.fillText(name ? '확인 코드  ' + UI.certCode(name, d, UI.featCount()) : '이름을 적으면 확인 코드가 나와요', 236, 440);
    g.save(); g.translate(124, 420); g.rotate(-.14); g.fillStyle = red; g.fillRect(-64, -24, 128, 48); g.fillStyle = paper; g.fillRect(-60, -20, 120, 40); g.fillStyle = red; g.fillRect(-56, -16, 112, 2); g.fillRect(-56, 14, 112, 2);
    g.font = f11(12, true); g.textAlign = 'center'; g.fillText('★ 참 잘했어요 ★', 0, 5); g.restore();
  }
  UI.finale = () => {
    if (!complete() || certOn || viewerOpen) return;
    { const c = UI.counts(); $('certK').textContent = c.stamps === c.stampsAll ? '모든 섬의 도장을 모았어요!' : '도장을 ' + c.stamps + '개 모았어요! 남은 도장은 ' + (c.stampsAll - c.stamps) + '개, 여행은 계속돼요.'; }
    certOn = true; certEl.hidden = false; certEl.setAttribute('aria-hidden', 'false'); UI.panel(false);
    if (UI.onPause) UI.onPause(true);
    drawCert(); if (document.fonts && document.fonts.load) document.fonts.load('48px MW', '수료증').then(() => document.fonts.load('48px MWN', '12')).then(drawCert, () => {});
    SFX.play('fanfare'); $('certName').focus();
  };
  function closeCert() { if (!certOn) return; certOn = false; certEl.hidden = true; certEl.setAttribute('aria-hidden', 'true'); if (UI.onPause) UI.onPause(false); $('scene').focus(); if (!UI.featDone('all')) UI.toast('여행은 계속돼요. 여행 수첩의 도전 과제 ' + UI.featCount() + ' / ' + UI.feats.length); }
  $('certName').addEventListener('input', drawCert);
  $('certX').addEventListener('click', closeCert);
  certEl.addEventListener('click', e => { if (e.target === certEl) closeCert(); });
  $('certBtn').addEventListener('click', () => UI.finale());
  $('certSave').addEventListener('click', () => certCv.toBlob(b => {
    if (!b) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '수학-섬-여행-수료증.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }));

  /* ── 기념사진 (P 또는 「사진」 단추 — world.js 가 그 순간의 화면을 넘겨줌) ── */
  const photoEl = $('photo'), photoCv = $('photoCanvas');
  let photoOn = false;
  UI.photoOpen = () => photoOn;
  UI.photo = (src, sx, sy, sw, sh, info) => {
    const g = photoCv.getContext('2d'), w = photoCv.width, h = photoCv.height, who = me(), c = UI.counts(), d = new Date();
    const f11 = (n, bold) => (bold ? '700 ' : '') + n + 'px MW, MWN, Galmuri11, "Pretendard Variable", "Malgun Gothic", sans-serif';
    const ink = '#211d2b', tan = '#c69a5d', paper = '#f8eecb', red = '#d1493f';
    g.imageSmoothingEnabled = false; g.textBaseline = 'alphabetic';
    g.fillStyle = ink; g.fillRect(0, 0, w, h); g.fillStyle = tan; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = paper; g.fillRect(12, 12, w - 24, h - 24);
    g.fillStyle = ink; g.fillRect(24, 24, w - 48, 452);
    try { g.drawImage(src, sx, sy, sw, sh, 30, 30, w - 60, 440); } catch (e) {}
    for (const [x, y] of [[18, 18], [w - 33, 18], [18, 467], [w - 33, 467]]) { g.fillStyle = ink; g.fillRect(x, y, 15, 15); g.fillStyle = '#e9b23c'; g.fillRect(x + 3, y + 3, 9, 9); }
    g.textAlign = 'left'; g.fillStyle = red; g.font = f11(24, true); g.fillText(W.name, 30, 516);
    g.fillStyle = ink; g.font = f11(15, true); g.fillText(info.where || '', 30, 542);
    g.fillStyle = '#7a6a52'; g.font = f11(12); g.fillText(who.name + josa(who.name, '와', '과') + ' 함께 · ' + (info.when || ''), 30, 562);
    g.textAlign = 'right'; g.fillStyle = ink; g.font = f11(15); g.fillText(d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일', w - 30, 516);
    g.fillStyle = '#7a6a52'; g.font = f11(12); g.fillText('도장 ' + c.stamps + ' / ' + c.stampsAll + ' · ' + W.owner, w - 30, 542);
    $('photoNote').textContent = info.mark ? '상징물 앞에서 찍었어요!' : UI.featDone('photo') ? '' : '섬의 큰 상징물 앞에서 찍으면 도전 과제가 채워져요.';
    photoOn = true; photoEl.hidden = false; photoEl.setAttribute('aria-hidden', 'false'); UI.panel(false);
    if (UI.onPause) UI.onPause(true);
    $('photoSave').focus();
  };
  function closePhoto() { if (!photoOn) return; photoOn = false; photoEl.hidden = true; photoEl.setAttribute('aria-hidden', 'true'); if (UI.onPause) UI.onPause(false); $('scene').focus(); }
  $('photoX').addEventListener('click', closePhoto);
  photoEl.addEventListener('click', e => { if (e.target === photoEl) closePhoto(); });
  $('photoSave').addEventListener('click', () => photoCv.toBlob(b => {
    if (!b) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '수학-섬-여행-사진.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }));

  /* ── 교사용: 어느 섬을 열어 둘지 (비밀번호) ── */
  const G = window.GATE, teachEl = $('teach');
  let teachOn = false;
  UI.teachOpen = () => teachOn;
  const picked = () => G.tidy([...teachEl.querySelectorAll('#teachList input:checked')].map(i => i.value));
  function teachShow() {
    const list = picked(), lost = G.stranded(list), name = id => (W.islands.find(i => i.id === id) || {}).name || id;
    $('teachWarn').textContent = lost.length ? '! ' + lost.map(name).join(', ') + ' — 가는 길에 있는 섬이 닫혀 있어서 건너갈 수 없어요.' : '';
    const s = $('teachSeason').value; $('teachUrl').value = G.link(list, s); $('teachLine').value = G.line(list, s);
  }
  function teachOpen() {
    teachOn = true; teachEl.hidden = false; teachEl.setAttribute('aria-hidden', 'false'); UI.panel(false);
    if (UI.onPause) UI.onPause(true);
    $('teachLock').hidden = false; $('teachBody').hidden = true; $('teachMsg').textContent = ''; $('teachPw').value = ''; $('teachPw').focus();
  }
  function teachClose() { if (!teachOn) return; teachOn = false; teachEl.hidden = true; teachEl.setAttribute('aria-hidden', 'true'); if (UI.onPause) UI.onPause(false); $('scene').focus(); }
  $('teachBtn').addEventListener('click', teachOpen);
  $('teachX').addEventListener('click', teachClose);
  teachEl.addEventListener('click', e => { if (e.target === teachEl) teachClose(); });
  $('teachLock').addEventListener('submit', e => {
    e.preventDefault();
    if (!G.check($('teachPw').value)) { $('teachMsg').textContent = '비밀번호가 맞지 않아요.'; $('teachPw').select(); SFX.play('wrong'); return; }
    $('teachLock').hidden = true; $('teachBody').hidden = false;
    $('teachFrom').textContent = { link: '지금은 주소에 적힌 설정으로 열려 있어요.', device: '지금은 이 기기에 저장한 설정으로 열려 있어요.', default: '지금은 처음 설정(data/world.js) 그대로예요.' }[G.from];
    $('teachList').innerHTML = W.islands.map((i, k) => `<li><label><input type="checkbox" value="${esc(i.id)}" ${G.open.includes(i.id) ? 'checked' : ''} ${k ? '' : 'disabled'}> <b>${esc(i.name)}</b></label></li>`).join('');
    const sn = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
    $('teachSeason').innerHTML = '<option value="auto">날짜에 맞춰 (오늘은 ' + sn[G.today] + ')</option>' + Object.keys(sn).map(k => '<option value="' + k + '">늘 ' + sn[k] + '</option>').join('');
    $('teachSeason').value = G.seasonPick;
    $('teachStd').innerHTML = W.islands.map(i => { const ps = W.places.filter(p => isleOf(p) === i && p.std); return ps.length ? `<h4>${esc(i.name)}</h4><ul>${ps.map(p => `<li><b>${esc(p.name)}</b><span>[${esc(p.std)}]</span><small>${esc((p.concepts || []).join(' · '))}</small></li>`).join('')}</ul>` : ''; }).join('');
    teachShow(); $('teachList').querySelector('input:not(:disabled)').focus();
  });
  $('teachList').addEventListener('change', teachShow); $('teachSeason').addEventListener('change', teachShow);
  $('teachCForm').addEventListener('submit', e => {
    e.preventDefault();
    const r = UI.certRead($('teachCName').value, $('teachCCode').value);
    $('teachCMsg').textContent = r ? '맞아요. ' + r.date.getFullYear() + '년 ' + (r.date.getMonth() + 1) + '월 ' + r.date.getDate() + '일에 받은 수료증이고, 도전 과제는 ' + r.feats + '개 해냈어요.' : '맞지 않아요. 수료증에 적힌 이름과 코드를 다시 확인해 주세요.';
    SFX.play(r ? 'right' : 'wrong');
  });
  $('teachApply').addEventListener('click', () => { G.save(picked(), $('teachSeason').value); location.href = location.pathname; });
  $('teachDefault').addEventListener('click', () => { G.clear(); location.href = location.pathname; });
  const copy = (id, msg) => { const el = $(id); el.select(); const done = () => UI.toast(msg); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(el.value).then(done, () => { document.execCommand('copy'); done(); }); else { document.execCommand('copy'); done(); } };
  $('teachLink').addEventListener('click', () => copy('teachUrl', '학생용 주소를 복사했어요.'));
  $('teachLineBtn').addEventListener('click', () => copy('teachLine', 'open 줄을 복사했어요.'));
  $('teachNewBtn').addEventListener('click', () => { const v = $('teachNew').value; if (v.length < 4) { UI.toast('네 글자 이상으로 정해 주세요.'); return; } $('teachHash').value = 'teacher: { pass: "' + G.sha(v) + '" },'; $('teachHash').hidden = false; copy('teachHash', '암호 글자를 복사했어요. data/world.js 의 teacher 줄에 붙여 넣으세요.'); });

  /* ── 계절 고르기 (여행 수첩) — 풍경을 새로 짓느라 화면을 다시 엶. 선생님이 주소로 계절을 정해 두었으면 잠김 ── */
  const SNAME = { auto: '날짜에 맞춰', spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' }, RKEY = 'math-world-resume';
  {
    const box = $('seasonList');
    box.innerHTML = Object.keys(SNAME).map(k => `<button type="button" data-season="${k}" aria-pressed="${G.seasonPick === k}" ${G.seasonLocked ? 'disabled' : ''}>${UI.ic({ auto: 'cal', spring: 'flower', summer: 'melon', autumn: 'leaf', winter: 'snowman' }[k])}${SNAME[k]}<small>${k === 'auto' ? '오늘은 ' + SNAME[G.today] : k === G.season ? '지금 풍경' : '바꿔 보기'}</small></button>`).join('');
    $('seasonNote').textContent = G.seasonLocked ? '선생님이 계절을 정해 두었어요.' : '계절을 고르면 풍경을 새로 그리느라 화면이 잠깐 다시 열려요.';
    box.addEventListener('click', e => {
      const b = e.target.closest('button[data-season]'); if (!b || b.disabled || b.dataset.season === G.seasonPick) return;
      G.setSeason(b.dataset.season);
      try { sessionStorage.setItem(RKEY, JSON.stringify(UI.spot ? UI.spot() : [])); } catch (err) {}
      location.reload();
    });
  }

  /* ── 설정 창 (때·날씨·소리·화면·계절) — 화면 위 「설정」 단추로 여닫음. 바깥을 누르면 닫힘 ── */
  const setBox = $('setBox');
  let setOn = false;
  UI.settings = on => {
    setOn = on == null ? !setOn : !!on; setBox.hidden = !setOn; $('setBtn').setAttribute('aria-expanded', String(setOn));
    if (setOn) { UI.panel(false); $('setX').focus(); } else if (document.activeElement && setBox.contains(document.activeElement)) $('scene').focus();
  };
  $('setBtn').addEventListener('click', () => UI.settings());
  $('setX').addEventListener('click', () => UI.settings(false));
  document.addEventListener('pointerdown', e => { if (setOn && !(e.target.closest && e.target.closest('#setBox, #setBtn'))) UI.settings(false); }, true);

  /* ── 소리 단추 ── */
  const soundBtn = $('soundBtn');
  function showSound() { soundBtn.setAttribute('aria-pressed', String(SFX.on())); UI.setIc(soundBtn, SFX.on() ? 'note' : 'mute', SFX.on() ? '켬' : '끔'); soundBtn.setAttribute('aria-label', SFX.on() ? '소리 켬' : '소리 끔'); }
  soundBtn.addEventListener('click', () => { SFX.set(!SFX.on()); showSound(); if (SFX.on()) SFX.start(); });
  showSound();
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) SFX.play('click'); }, true);

  /* ── 시작 화면 ── */
  const intro = $('intro');
  UI.start = () => { featsReady = true; SFX.start(); intro.classList.add('gone'); document.body.classList.remove('intro'); intro.setAttribute('aria-hidden', 'true'); $('scene').focus(); };
  UI.ready = () => {
    UI.has3d = true; UI.no3d.off && UI.no3d.off(); renderPanel(); const b = $('startBtn'); b.disabled = false; b.textContent = '여행 떠나기'; b.focus();
    let back = null; try { back = sessionStorage.getItem(RKEY); sessionStorage.removeItem(RKEY); } catch (e) {}
    if (back) {                                             // 계절을 바꾸고 돌아온 길: 첫 화면을 건너뛰고 있던 자리에서 이어 감
      UI.start(); UI.toast(SNAME[G.season] + ' 풍경으로 바꿨어요');
      const go = () => SFX.start(); addEventListener('pointerdown', go, { once: true }); addEventListener('keydown', go, { once: true });
    }
  };
  UI.no3d = why => {
    $('startBtn').hidden = true; $('introState').textContent = why || '이 기기에서는 3D 지도를 열 수 없어요. 목록으로 모든 곳을 열 수 있습니다.';
    const gone = ['mapBtn', 'bagBtn', 'acornChip', 'mini', 'quest', 'charBox', 'charBox2', 'startBtn'].filter(id => !$(id).hidden || id === 'startBtn'); for (const id of gone) $(id).hidden = true;
    UI.no3d.off = () => { for (const id of gone) $(id).hidden = false; $('introState').textContent = ''; };
  };
  $('startBtn').addEventListener('click', UI.start);
  $('listBtn').addEventListener('click', () => { UI.start(); UI.panel(true, 'stamp'); });

  $('introTitle').innerHTML = W.name.split(' ').map((v, k) => '<span>' + [...v].map((c, i) => `<i style="--i:${k * 2 + i}">${esc(c)}</i>`).join('') + '</span>').join(' '); $('introTitle').setAttribute('aria-label', W.name); $('homeLink').href = W.home;
  renderChars();
  document.addEventListener('keydown', e => {
    if (certOn) { e.stopPropagation(); if (e.key === 'Escape') closeCert(); return; }
    if (photoOn) { e.stopPropagation(); if (e.key === 'Escape') closePhoto(); return; }
    if (teachOn) { e.stopPropagation(); if (e.key === 'Escape') teachClose(); return; }   // 이름을 적는 동안에도 캐릭터가 움직이지 않게
    if (qz) {                                   // 문제 창이 떠 있는 동안에는 캐릭터가 움직이지 않게
      e.stopPropagation();
      if (e.key === 'Escape') closeQuiz();
      else if (/^[1-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) choose(+e.key - 1);
      return;
    }
    if (e.key !== 'Escape') return;
    if (bagOn) { e.stopPropagation(); UI.bag(false); } else if (setOn) UI.settings(false); else if (viewerOpen) UI.closeViewer(); else if (panelOpen) UI.panel(false);
  });
  renderPanel();

  // 3D 가 끝내 뜨지 않으면(라이브러리를 못 받았을 때) 목록만으로 쓰게 하기
  /* 15초 동안 아무 진척이 없을 때만 못 여는 것으로 봄 (느린 컴퓨터에서는 다 여는 데 오래 걸릴 수 있음). 늦게라도 열리면 UI.ready 가 되돌림 */
  let alive = performance.now(); UI.alive = () => { alive = performance.now(); };
  { const w = setInterval(() => { if (UI.has3d || UI.failed) clearInterval(w); else if (performance.now() - alive > 15000) { clearInterval(w); UI.no3d('지도를 불러오지 못했어요. 목록으로 모든 곳을 열 수 있습니다.'); } }, 1000); }
})();
