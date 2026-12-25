/* 수학 섬 여행 — 섬·다리·걷기·카메라·지도·도토리
   화면은 작게 그린 뒤 크게 키워서 픽셀 아트처럼 보이게 합니다 (점이 또렷한 저해상도 + 외곽선 + 색 단계).
   섬과 장소와 책은 data/world.js, 건물은 places.js, 캐릭터는 critter.js, 바닥 무늬는 tex.js 에서 옵니다. */
import { THREE, TAU, lerp, clamp, Mat, mesh, B, RB, S, Cyl, beam, V, label, tag, mulberry32, bake, G, LIGHT, glow } from './kit.js';
import { lantern, bulbs } from './build.js';
import { builders } from './places.js';
import { makeCritter, CRITTERS } from './critter.js';
import { TEX } from './tex.js';
import { landmarks, LANDMARK_OF } from './scenery.js';
import { createSky } from './sky.js';
import './lab3d.js';

const W = window.WORLD, UI = window.UI, SFX = window.SFX || { play() {} }, $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
main().catch(err => { console.error(err); UI.failed = true; UI.no3d(); });

/* 섬마다 다른 개성 (data/world.js 의 섬에 theme 으로 고름): 꽃 색 · 바늘잎나무 비율 · 꽃이 피는 정도 · 색을 살짝 비트는 정도 [색상, 채도, 밝기] */
const THEMES = {
  plaza:    { pines: .2,  flowers: ['#ff7a9c', '#ffd84a', '#ffffff'], shift: [0, 0, 0] },
  autumn:   { pines: .1,  flowers: ['#f2b632', '#e8593c'], shift: [-.025, .02, .01] },
  carnival: { pines: .15, flowers: ['#ff5c8a', '#4aa8ff', '#ffd84a', '#b26bff'], shift: [.03, .06, 0], bloom: 1.5 },
  harvest:  { pines: .2,  flowers: ['#ffd84a', '#ff9d3c'], shift: [-.04, 0, .02] },
  snow:     { pines: .6,  flowers: ['#bfe3ff', '#ffffff'], shift: [.05, -.08, .03] },
  steel:    { pines: .3,  flowers: ['#ffd84a'], shift: [.02, -.12, -.02] }
};
/* 계절 옷: 풀빛 · 나무 색 · 꽃이 피는 정도 · 햇빛 · 흩날리는 것 (모든 섬이 같은 계절을 입음) */
const SEASONS = {
  spring: { name: '봄',   grass: '#93c965', trees: ['#62ae58', '#f6aac6', '#fbd0de', '#74bd60'], pine: '#3b8a52', bush: '#6fb85c', tuft: '#69a84f', bloom: 1.8, pines: 0,  sun: '#ffe9cc', sky: '#eaf2ff', ground: '#86a070', fall: ['#ffc2d6', '#ffe1ea', '#ffffff'] },
  summer: { name: '여름', grass: '#72b050', trees: ['#2f8a45', '#3c9a4c', '#27793f'],            pine: '#236b40', bush: '#3f9a4a', tuft: '#4c8f41', bloom: 1,   pines: 0,  sun: '#ffeec2', sky: '#e6f0ff', ground: '#7f946a', fall: null },
  autumn: { name: '가을', grass: '#b7b45c', trees: ['#d9742c', '#c9482c', '#e9a832', '#b85a2a'], pine: '#5f7a3a', bush: '#c9853a', tuft: '#9c9a46', bloom: .5,  pines: 0,  sun: '#ffd9a0', sky: '#f2ecdf', ground: '#94896a', fall: ['#e9a832', '#d9742c', '#c9482c'] },
  winter: { name: '겨울', grass: '#e6eef4', trees: ['#f4f8fb', '#dfe9f1', '#cbdbe6'],            pine: '#2f7a5c', bush: '#d7e3ed', tuft: '#bccddb', bloom: .25, pines: .3, sun: '#f3f5ff', sky: '#eef3ff', ground: '#a9b6c4', fall: ['#ffffff', '#e4f0ff'], flowers: ['#bfe3ff', '#ffffff'] }
};
function themeFor(name, S) {
  const I = THEMES[name] || THEMES.plaza;
  const tw = c => { const k = new THREE.Color(c), hsl = k.getHSL({}); return '#' + (hsl.l > .8 ? k : k.offsetHSL(I.shift[0], I.shift[1], I.shift[2])).getHexString(); };   // 눈처럼 흰 색은 그대로
  return { grass: tw(S.grass), trees: S.trees.map(tw), pine: tw(S.pine), pines: Math.min(1, I.pines + S.pines), bush: tw(S.bush), tuft: tw(S.tuft), flowers: S.flowers || I.flowers, bloom: S.bloom * (I.bloom || 1) };
}

async function main() {
  const sample = '수학 섬 여행 0123456789 도장 문제 다람이';
  await Promise.race([
    Promise.all([document.fonts.load('12px MW', sample), document.fonts.load('12px MWN', '0123456789'), document.fonts.load('800 40px "Pretendard Variable"', JSON.stringify(W)), document.fonts.load('900 40px "Noto Serif KR"', sample)]),
    new Promise(r => setTimeout(r, 3000))
  ]).catch(() => {});

  /* ── 그리기: 작게 그려서 크게 키움 ── */
  const canvas = $('scene');
  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#2d6f8e');
  const NEAR = 1, FAR = 900;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, NEAR, FAR);
  const rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(4, 4) });
  const post = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture }, texel: { value: new THREE.Vector2(1, 1) }, off: { value: new THREE.Vector2(0, 0) }, edge: { value: .8 / (FAR - NEAR) }, fog: { value: 0 }, ft: { value: 0 }, fogC: { value: new THREE.Color('#e6edf0') } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform sampler2D tColor, tDepth; uniform vec2 texel, off; uniform float edge, fog, ft; uniform vec3 fogC; varying vec2 vUv;
      float b2(vec2 p) { return mod(2. * p.x + 3. * p.y, 4.); }
      float bayer(vec2 p) { vec2 q = floor(mod(p, 4.)); return (4. * b2(mod(q, 2.)) + b2(floor(q / 2.))) / 16.; }
      void main() {
        vec3 c = pow(max(texture2D(tColor, vUv).rgb, 0.), vec3(1. / 2.2));
        float d = texture2D(tDepth, vUv).x;
        float f = max(max(texture2D(tDepth, vUv + vec2(texel.x, 0.)).x, texture2D(tDepth, vUv - vec2(texel.x, 0.)).x),
                      max(texture2D(tDepth, vUv + vec2(0., texel.y)).x, texture2D(tDepth, vUv - vec2(0., texel.y)).x));
        float l = dot(c, vec3(.299, .587, .114));
        c = mix(c, c * vec3(.52, .6, .95), (1. - smoothstep(.1, .6, l)) * .55);   // 그늘은 푸른 보랏빛으로
        c = mix(vec3(l), c, 1.1) * vec3(1.05, 1., .93);                           // 살짝 진하게, 따뜻한 햇빛
        if (f - d > edge) c = mix(mix(vec3(dot(c, vec3(.299, .587, .114))), c, 1.35) * vec3(.5, .43, .54), vec3(.13, .1, .17), .22);   // 앞쪽 물체의 가장자리에 외곽선: 검정 대신 그 물체 색을 어둡고 진하게
        if (fog > 0.) c = mix(c, fogC, fog * (.3 + .3 * (.5 + .5 * sin(vUv.x * 5. + ft * .13 + sin(vUv.y * 7. - ft * .09) * 1.6))));   // 안개: 천천히 흘러가는 옅고 짙은 띠
        c = floor(c * 22. + .5 + (bayer(gl_FragCoord.xy + off) - .5) * .9) / 22.;       // 색 단계를 줄이고 점묘로 메움
        gl_FragColor = vec4(c, 1.);
      }`
  });
  const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
  let PX = 3, RW = 4, RH = 4, tx = 0, ty = 0;
  function resize() {
    const w = innerWidth, h = innerHeight;
    PX = clamp(Math.round(Math.min(h, w * 1.5) / 215), 2, 6); RW = Math.ceil(w / PX) + 2; RH = Math.ceil(h / PX) + 2;
    renderer.setSize(RW, RH, false); rt.setSize(RW, RH); post.uniforms.texel.value.set(1 / RW, 1 / RH);
    canvas.style.width = RW * PX + 'px'; canvas.style.height = RH * PX + 'px'; canvas.style.left = canvas.style.top = -PX + 'px';
  }
  function draw() { renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(postScene, postCam); if (snapNow) { snapNow = false; shoot(); } }

  /* 계절: 날짜에 따라 (교사용 창에서 바꿀 수 있음, gate.js) */
  const SN = SEASONS[window.GATE && window.GATE.season] ? window.GATE.season : 'summer', SE = SEASONS[SN];
  const hemi = new THREE.HemisphereLight(SE.sky, SE.ground, 1.5); scene.add(hemi);
  const sun = new THREE.DirectionalLight(SE.sun, 2.7);
  sun.castShadow = true; sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 260; sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
  scene.add(sun, sun.target);
  let shadowS = 40;
  function shadowBox(s) { shadowS = s; const c = sun.shadow.camera; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.updateProjectionMatrix(); }
  /* 그림자도 격자에 맞춰 움직여야 걸을 때 건물 그늘이 자글거리지 않음 */
  const SUN = V(40, 54, 32), sunD = SUN.clone().normalize(), sunR = V(0, 1, 0).cross(sunD).normalize(), sunU = sunD.clone().cross(sunR);
  function aimSun(x, z) {
    const q = 2 * shadowS / sun.shadow.mapSize.x * 4, a = Math.round((x * sunR.x + z * sunR.z) / q) * q, b = Math.round((x * sunU.x + z * sunU.z) / q) * q, c = x * sunD.x + z * sunD.z;
    sun.target.position.set(sunR.x * a + sunU.x * b + sunD.x * c, sunR.y * a + sunU.y * b + sunD.y * c, sunR.z * a + sunU.z * b + sunD.z * c);
    sun.position.copy(sun.target.position).add(SUN); sun.target.updateMatrixWorld();
  }
  shadowBox(40);

  const rnd = mulberry32(20261203);
  const circles = [], boxes = [], keepouts = [], SEGS = [], WALKS = [];
  const m4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), UPV = V(0, 1, 0), col = new THREE.Color(), tmp = V(0, 0, 0);
  const uvScale = (geo, sx, sy) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); return geo; };
  function segDist(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }
  /* 같은 모양을 여러 개: list 는 [x, z, 크기, 색, 높이, 방향] */
  function inst(geo, list, o = {}) {
    const im = new THREE.InstancedMesh(geo, o.mat || Mat({ color: '#ffffff', vertexColors: !!geo.attributes.color }), Math.max(1, list.length));
    im.count = list.length;
    list.forEach(([x, z, s, c, y, ry], k) => {
      quat.setFromAxisAngle(UPV, ry == null ? rnd() * TAU : ry); m4.compose(V(x, y || 0, z), quat, V(s, s, s)); im.setMatrixAt(k, m4);
      im.setColorAt(k, col.set(c || '#ffffff').offsetHSL((rnd() - .5) * .02, 0, (rnd() - .5) * (o.vary == null ? .05 : o.vary)));
    });
    im.castShadow = o.shadow !== false; im.receiveShadow = true; scene.add(im); return im;
  }

  /* ── 섬: 구불구불한 물가, 풀밭 → 흙턱 → 모래밭 → 얕은 바다 ── */
  const hazy = c => '#' + new THREE.Color(c).lerp(new THREE.Color('#93a0ab'), .62).getHexString();      // 닫힌 섬은 안개 낀 듯 흐릿하게
  const dimT = T => ({ ...T, grass: hazy(T.grass), trees: T.trees.map(hazy), pine: hazy(T.pine), bush: hazy(T.bush), tuft: hazy(T.tuft), flowers: T.flowers.map(hazy) });
  const ISL = W.islands.map(i => { const T = themeFor(i.theme, SE), open = i.open !== false; return { ...i, open, x: i.at[0], z: i.at[1], T: open ? T : dimT(T) }; });
  const HOME = ISL[0], isl = id => ISL.find(i => i.id === id);
  const islandAt = (x, z, margin = 0) => ISL.find(i => Math.hypot(x - i.x, z - i.z) < i.r - margin);
  const BR = (W.bridges || []).map(([a, b, style]) => {
    const A = isl(a), C = isl(b); if (!A || !C) return null;
    const dx = C.x - A.x, dz = C.z - A.z, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d;
    const p0 = [A.x + ux * (A.r - 2.5), A.z + uz * (A.r - 2.5)], p1 = [C.x - ux * (C.r - 2.5), C.z - uz * (C.r - 2.5)];
    return { a: A, b: C, ux, uz, p0, p1, len: d - A.r - C.r + 5, style };
  }).filter(Boolean);
  for (const b of BR) {                                    // 닫힌 섬으로 가는 다리는 울타리(gate)까지만 걸을 수 있음
    if (b.a.open && b.b.open) { WALKS.push({ p0: b.p0, ux: b.ux, uz: b.uz, len: b.len, half: 1.5 }); continue; }
    if (!b.a.open && !b.b.open) continue;
    b.gate = Math.min(6, b.len * .4); b.shut = b.a.open ? b.b : b.a;
    WALKS.push(b.a.open ? { p0: b.p0, ux: b.ux, uz: b.uz, len: b.gate - .9, half: 1.5 } : { p0: b.p1, ux: -b.ux, uz: -b.uz, len: b.gate - .9, half: 1.5 });
  }
  const gates = [];

  function rings(i, list, N = 84) {                    // list: [반지름(각도), 높이, 색]
    const pos = [], cl = [], uv = [], idx = [];
    list.forEach(([rf, y, c], k) => {
      col.set(c || '#ffffff');
      for (let j = 0; j < N; j++) {
        const a = j / N * TAU, r = rf(a), x = i.x + Math.cos(a) * r, z = i.z + Math.sin(a) * r;
        pos.push(x, y, z); cl.push(col.r, col.g, col.b); uv.push(x / 8, z / 8);
        if (k) { const p0 = (k - 1) * N + j, p1 = (k - 1) * N + (j + 1) % N, q0 = k * N + j, q1 = k * N + (j + 1) % N; idx.push(p0, p1, q0, p1, q1, q0); }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const SEA_Y = -1;
  const skirtM = Mat({ vertexColors: true, map: TEX.sand }), foamM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, depthWrite: false });
  const foams = [[], []];
  for (const i of ISL) {
    const ph = [rnd() * TAU, rnd() * TAU, rnd() * TAU], n = a => Math.sin(a * 2 + ph[0]) * .5 + Math.sin(a * 3 + ph[1]) * .3 + Math.sin(a * 5 + ph[2]) * .2;
    i.gR = a => i.r + .3 + .9 * n(a); i.sR = a => i.r + 3.2 + 1.7 * n(a);
    const top = new THREE.Mesh(rings(i, [[() => 0, 0], [a => i.gR(a) - 1, 0], [i.gR, 0]]), Mat({ map: TEX.grass, color: i.T.grass })); top.receiveShadow = true; scene.add(top);
    const soil = '#7d6243', sand = '#e6d6a4';
    const skirt = new THREE.Mesh(rings(i, [[i.gR, 0, soil], [a => i.gR(a) + .3, -.5, soil], [a => i.gR(a) + .35, -.5, sand], [i.sR, -.64, sand], [a => i.sR(a) + 2.4, -1.7, '#b9b07e'], [a => i.sR(a) + 9, -4.6, '#b4dbe4']]), skirtM);
    skirt.receiveShadow = true; scene.add(skirt);
    [[.75, 1.25], [1.2, 1.85]].forEach(([r0, r1], k) => { const f = new THREE.Mesh(rings(i, [[a => i.sR(a) + r0, SEA_Y + .03], [a => i.sR(a) + r1, SEA_Y + .03]]), foamM); f.renderOrder = 2; scene.add(f); foams[k].push(f); });
  }
  const seabed = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshBasicMaterial({ color: '#1d5670' })); seabed.rotation.x = -Math.PI / 2; seabed.position.y = -4.7; scene.add(seabed);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshBasicMaterial({ color: '#d3ecee', map: TEX.sea, transparent: true, opacity: .8 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = SEA_Y; sea.renderOrder = 1; scene.add(sea);

  /* ── 하루의 때: 낮 → 저녁 → 밤 ──
     「설정」에서 바꾸고(이 기기에 기억), 고른 적이 없으면 실제 시각을 따름. 햇빛·하늘빛·바다 색이 천천히 바뀌고, 어두울수록 창과 등불이 밝아짐 */
  const TOD = {
    day:   { name: '낮',   mark: '☀', sky: SE.sky,    ground: SE.ground, sun: SE.sun,    hemi: 1.5,  sunI: 2.7, bg: '#a9d8de', sea: '#d3ecee', bed: '#b4dbe4', glow: 1,   fly: 0,  fogc: '#e6edf0' },
    dusk:  { name: '저녁', mark: '◐', sky: '#cdc4ee', ground: '#6a6aa2', sun: '#ffc6a2', hemi: 1.3, sunI: 1.4, bg: '#a79bc8', sea: '#e3bfd0', bed: '#b9a0c8', glow: 1.9, fly: .5, fogc: '#cfc6de' },
    night: { name: '밤',   mark: '☾', sky: '#7a8ce6', ground: '#262d58', sun: '#aab9ff', hemi: 1,    sunI: .9,  bg: '#26305f', sea: '#46558f', bed: '#2c3869', glow: 2.6, fly: 1,  fogc: '#55608c' }
  };
  const TKEY = 'math-world-time', TCOL = ['sky', 'ground', 'sun', 'bg', 'sea', 'bed', 'fogc'], TNUM = ['hemi', 'sunI', 'glow', 'fly'], todC = new THREE.Color();
  let todName = 'day';
  try { const s = localStorage.getItem(TKEY), h = new Date().getHours(); todName = TOD[s] ? s : h >= 20 || h < 6 ? 'night' : h >= 17 ? 'dusk' : 'day'; } catch (e) {}
  const todNow = {}; for (const k of TCOL) todNow[k] = new THREE.Color(TOD[todName][k]); for (const k of TNUM) todNow[k] = TOD[todName][k];
  const todShow = () => { for (const b of document.querySelectorAll('#todSeg button')) b.setAttribute('aria-pressed', String(b.dataset.tod === todName)); };
  const setTod = (name, keep) => { if (!TOD[name]) return; todName = name; todShow(); SFX.time(name); if (keep) try { localStorage.setItem(TKEY, name); } catch (e) {} };
  if ($('todSeg')) $('todSeg').addEventListener('click', e => { const b = e.target.closest('button[data-tod]'); if (!b || b.dataset.tod === todName) return; setTod(b.dataset.tod, true); SFX.play(todName); UI.toast(todName === 'day' ? '해가 높이 떴어요' : todName === 'dusk' ? '노을이 지고 불이 하나둘 켜져요' : '밤이 되었어요. 창마다 불빛이 환해요'); });
  todShow(); SFX.time(todName);
  UI.isNight = () => todName === 'night';
  /* ── 날씨: 맑음 · 비(겨울에는 함박눈) · 안개. 「설정」에서 바꾸고 이 기기에 기억 ── */
  const WX = { clear: { name: '맑음', mark: '☼' }, rain: SN === 'winter' ? { name: '함박눈', mark: '❄' } : { name: '비', mark: '☂' }, fog: { name: '안개', mark: '▒' } };
  const WKEY = 'math-world-weather', wxNow = { rain: 0, fog: 0 };
  let wxName = 'clear';
  try { const s = localStorage.getItem(WKEY); if (WX[s]) wxName = s; } catch (e) {}
  const wxShow = () => { for (const b of document.querySelectorAll('#wxSeg button')) { UI.setIc(b, b.dataset.wx === 'rain' && SN === 'winter' ? 'snow' : b.dataset.wx, WX[b.dataset.wx].name); b.setAttribute('aria-pressed', String(b.dataset.wx === wxName)); } };
  const setWx = (name, keep) => { if (!WX[name]) return; wxName = name; wxShow(); SFX.weather(name); if (keep) try { localStorage.setItem(WKEY, name); } catch (e) {} };
  if ($('wxSeg')) $('wxSeg').addEventListener('click', e => { const b = e.target.closest('button[data-wx]'); if (!b || b.dataset.wx === wxName) return; setWx(b.dataset.wx, true); UI.toast(wxName === 'clear' ? '날이 갰어요' : wxName === 'fog' ? '안개가 자욱해요. 등불이 하나둘 켜져요' : SN === 'winter' ? '함박눈이 펑펑 내려요' : '비가 내려요. 우산을 펴요'); });
  wxShow(); SFX.weather(wxName);
  function todStep(dt, under) {
    const map = mapOn || mapT > .02, T = TOD[mapOn ? 'day' : todName], k = 1 - Math.exp(-dt * (map ? 7 : 1.3));      // 지도를 펼 때는 밤에도 낮처럼 밝게
    for (const key of TCOL) todNow[key].lerp(todC.set(T[key]), k);
    for (const key of TNUM) todNow[key] += (T[key] - todNow[key]) * k;
    const wk = 1 - Math.exp(-dt * 1.6); wxNow.rain += ((wxName === 'rain' ? 1 : 0) - wxNow.rain) * wk; wxNow.fog += ((wxName === 'fog' ? 1 : 0) - wxNow.fog) * wk;
    const g = under ? 1 : todNow.glow + (map ? 0 : (wxNow.rain + wxNow.fog) * .45);      // 바닷속에서는 불빛을 그대로. 궂은 날에는 낮에도 등불이 살짝 켜짐
    if (Math.abs(g - LIGHT.k) > .01) { LIGHT.k = g; for (const m of LIGHT.list) m.opacity = m.userData.night ? m.userData.base * clamp((g - 1) / 1.6, 0, 1) : Math.min(1, m.userData.base * g); }
  }
  /* 밤에 떠다니는 반딧불이 (겨울에는 쉼) */
  const flies = SN !== 'winter' && !matchMedia('(prefers-reduced-motion: reduce)').matches ? (() => {
    const N = coarse ? 16 : 28, im = new THREE.InstancedMesh(new THREE.BoxGeometry(.14, .14, .14), new THREE.MeshBasicMaterial({ color: '#eaff8a', toneMapped: false }), N), fm = new THREE.Matrix4(), ph = [];
    im.frustumCulled = false; im.visible = false; scene.add(im);
    for (let k = 0; k < N; k++) ph.push([Math.random() * TAU, Math.random() * TAU, 5 + Math.random() * 12, .6 + Math.random() * 2.2, .2 + Math.random() * .3]);
    return (t, cx, cz, amount) => {
      im.visible = amount > .05; if (!im.visible) return;
      for (let k = 0; k < N; k++) {
        const f = ph[k], a = f[0] + t * f[4] * (k % 2 ? 1 : -1), on = Math.sin(t * 1.7 + f[1]) > .25 - amount * .5 ? 1 : 0, s = on * (k / N < amount ? 1 : 0);
        fm.makeScale(s, s, s); fm.setPosition(cx + Math.cos(a) * f[2], f[3] + Math.sin(t * .9 + f[1]) * .5, cz + Math.sin(a) * f[2] * .8); im.setMatrixAt(k, fm);
      }
      im.instanceMatrix.needsUpdate = true;
    };
  })() : null;

  /* ── 다리 ── */
  for (const b of BR) {
    const g = new THREE.Group(); g.position.set(b.p0[0], 0, b.p0[1]); g.rotation.y = -Math.atan2(b.uz, b.ux); scene.add(g);
    const L = b.len;
    g.add(mesh(uvScale(new THREE.BoxGeometry(L, .3, 3.8), L / 4, 1), Mat({ map: TEX.plank }), L / 2, -.07, 0));
    for (let x = 3; x < L - 2; x += 5) for (const z of [-1.6, 1.6]) g.add(Cyl(.2, .2, 3, '#6b4a2f', x, -3.1, z, 6));     // 물에 박은 다리 기둥
    if (b.style === 'truss') {
      const c = '#1f7ae0', n = Math.max(3, Math.round(L / 3.1)), seg = L / n;
      for (const z of [-1.8, 1.8]) {
        g.add(beam(V(0, .15, z), V(L, .15, z), .1, c), beam(V(seg / 2, 3, z), V(L - seg / 2, 3, z), .1, c));
        for (let k = 0; k < n; k++) g.add(beam(V(k * seg, .15, z), V((k + .5) * seg, 3, z), .08, c), beam(V((k + .5) * seg, 3, z), V((k + 1) * seg, .15, z), .08, c));
      }
      for (let k = 0; k < n; k++) g.add(beam(V((k + .5) * seg, 3, -1.8), V((k + .5) * seg, 3, 1.8), .07, c));
      for (let k = 0; k < n; k += 2) lantern(g, (k + .5) * seg, 2.42, 0, '#8fe0ff', 1.1, .22);          // 가로대에 매단 등불
    } else {
      const n = Math.max(2, Math.round(L / 3.4)), seg = L / n;
      for (const z of [-1.8, 1.8]) {
        for (let k = 0; k <= n; k++) {
          const lampHere = k % 4 === (z > 0 ? 0 : 2);       // 난간 등불은 양쪽에 엇갈려서
          g.add(Cyl(.16, .18, lampHere ? 2.05 : 1.35, '#7a4f2c', k * seg, 0, z, 6));
          if (lampHere) lantern(g, k * seg, 2.3, z, '#ffd27a', 1.15); else g.add(S(.2, '#f2b632', k * seg, 1.42, z));
        }
        g.add(beam(V(0, 1.05, z), V(L, 1.05, z), .06, '#f3e3c0'));
      }
    }
    if (b.gate) {                                           // 울타리와 '준비 중' 팻말
      const gx = b.a.open ? b.gate : L - b.gate, wx = b.p0[0] + b.ux * gx, wz = b.p0[1] + b.uz * gx;
      for (const z of [-1.75, 1.75]) g.add(Cyl(.2, .22, 1.7, '#5e4230', gx, 0, z, 6));
      g.add(B(.22, .3, 3.6, '#d1493f', gx, 1.15, 0), B(.22, .3, 3.6, '#f4efe2', gx, .6, 0), B(.14, .8, 1.9, '#b58449', gx, 1.55, 0));
      const t = tag([b.shut.name, '준비 중'], '#8c7b72'); t.position.set(wx, 3.4, wz); scene.add(t);
      const sx = b.a.open ? b.gate - 1.6 : L - b.gate + 1.6;
      gates.push({ x: b.p0[0] + b.ux * sx, z: b.p0[1] + b.uz * sx, r: 3, kicker: '준비 중', title: b.shut.name, text: '아직 문을 열지 않은 섬이에요. 곧 새로운 체험이 생겨요!', color: '#8c7b72', actions: [] });
    }
    if (b.a === HOME) {
      SEGS.push([[HOME.x + b.ux * 10.5, HOME.z + b.uz * 10.5], b.p0]);                    // 광장에서 다리까지
      const post = [HOME.x + b.ux * 15 - b.uz * 3.2, HOME.z + b.uz * 15 + b.ux * 3.2];   // 다리 앞 길잡이 팻말
      scene.add(Cyl(.1, .12, 2.3, '#7a4f2c', post[0], 0, post[1], 6), B(1.7, .5, .12, '#b58449', post[0], 1.7, post[1]));
      const t = tag(['→ ' + b.b.name + (b.b.open ? '' : ' (준비 중)')], b.b.open ? '#3a2a22' : '#8c7b72'); t.position.set(post[0], 2.5, post[1]); scene.add(t); circles.push([post[0], post[1], .3]);
    }
  }
  for (const line of W.roads || []) for (let k = 0; k + 1 < line.length; k++) SEGS.push([line[k], line[k + 1]]);

  /* ── 출발 섬 광장 ── */
  const cobM = Mat({ map: TEX.cobble });
  const plaza = mesh(uvScale(new THREE.CylinderGeometry(11, 11, .09, 48), 2.75, 2.75), cobM, HOME.x, .045, HOME.z); plaza.castShadow = false; scene.add(plaza);
  const ring = mesh(new THREE.RingGeometry(9.5, 10.3, 48), '#9c8a6c', HOME.x, .1, HOME.z); ring.rotation.x = -Math.PI / 2; ring.castShadow = false; scene.add(ring);
  scene.add(Cyl(2.3, 2.6, 1, '#6f6a62', HOME.x, 0, HOME.z, 12), Cyl(2.7, 2.7, .3, '#8a857b', HOME.x, 0, HOME.z, 12));
  const sg = new THREE.Shape();
  [[0, 0], [3, 0], [3, .9], [2.55, .9], [2.55, .55], [1, .55], [2, 2], [1, 3.45], [2.55, 3.45], [2.55, 3.1], [3, 3.1], [3, 4], [0, 4], [0, 3.6], [1.15, 2], [0, .4]]
    .forEach(([x, y], k) => k ? sg.lineTo(x, y) : sg.moveTo(x, y));
  const sgGeo = new THREE.ExtrudeGeometry(sg, { depth: .7, bevelEnabled: false }); sgGeo.translate(-1.5, 0, -.35);
  const sigma = mesh(sgGeo, '#c8f54a', HOME.x, 1.05, HOME.z); scene.add(sigma);
  circles.push([HOME.x, HOME.z, 2.9]);
  const PL = [[7.6, 7.6], [-7.6, 7.6], [-7.6, -7.6], [7.6, -7.6]];
  PL.forEach(([x, z], k) => {                               // 가로등 넷과 그 사이에 늘어뜨린 줄 전구
    const X = HOME.x + x, Z = HOME.z + z, nx = PL[(k + 1) % 4];
    scene.add(Cyl(.12, .16, 3.5, '#3a3d4a', X, 0, Z, 6), Cyl(.3, .36, .32, '#3a3d4a', X, 0, Z, 8), B(.9, .1, .1, '#3a3d4a', X, 3.1, Z), B(.1, .1, .9, '#3a3d4a', X, 3.1, Z));
    lantern(scene, X, 3.9, Z, '#ffe9a8', 2);
    if (k) bulbs(scene, [X, 3.45, Z], [HOME.x + nx[0], 3.45, HOME.z + nx[1]], 11, 1.15);      // 앞쪽(남쪽) 줄은 걷는 모습을 가려서 뺌
    circles.push([X, Z, .3]);
  });
  { const s = glow('#c8f54a', 8, .13); s.position.set(HOME.x, 3.2, HOME.z + .5); scene.add(s); }      // Σ 조형물의 은은한 빛

  /* 빈 땅인지 (나무·도토리를 놓을 때) */
  function free(x, z, m) {
    const i = islandAt(x, z, m + 2); if (!i) return false;
    if (i === HOME && Math.hypot(x - HOME.x, z - HOME.z) < 12.5 + m) return false;
    for (const r of SEGS) if (segDist(x, z, r[0], r[1]) < 3 + m) return false;
    for (const b of BR) if (segDist(x, z, b.p0, b.p1) < 3.5 + m) return false;
    for (const k of keepouts) if (Math.hypot(x - k[0], z - k[1]) < k[2]) return false;
    for (const b of boxes) if (x > b[0] - 2 - m && x < b[2] + 2 + m && z > b[1] - 2 - m && z < b[3] + 2 + m) return false;
    return true;
  }

  /* ── 장소 ── */
  const items = [...gates], updaters = [], pickRoots = [], built = {}, barrels = [], crates = [], pots = [];
  let watching = false;                                     // 체험물이 "지금은 여기를 봐 주세요" 하는 동안 (공 경주 등): 대화창을 잠깐 접음
  let moodNow = null;                                       // 체험물이 정해 주는 분위기 (바닷속 수족관): { name, sub, music, light }
  const warpTo = (w, h, yaw, snd) => { if (riding) return; UI.fade(() => { seat = null; target = null; marker.visible = false; pl.x = w[0]; pl.z = w[1]; pl.y = 0; pl.vy = 0; pl.heading = h; cam.yaw = yaw; look.set(pl.x, 1.2, pl.z); }, snd); };
  let seat = null, wave = 0;                                // 앉아 있는 동안: { x, z, y(앉은 높이), h(보는 방향), ox, oz(일어설 자리), it } · 손 흔드는 시간
  const lmSeats = [];
  const sitDown = s => { if (riding || mapOn || seat || pl.y > 0) return; seat = { ...s, sx: pl.x, sz: pl.z, t: 0, k: 0, out: null }; idle = 0; target = null; marker.visible = false; if (s.y) { SFX.play('jump'); UI.did('rest'); } };
  const standUp = () => { if (seat && seat.out == null) seat.out = 0; };
  const sitHere = () => { if (seat) standUp(); else sitDown({ x: pl.x, z: pl.z, y: 0, h: pl.heading, ox: pl.x, oz: pl.z, it: null }); };
  const doWave = () => { if (skyOn) return skyWave(); if (riding || mapOn || !started()) return; wave = 1.5; SFX.play('talk'); emote(null, 'note'); for (const n of npcs) if (Math.hypot(n.x - pl.x, n.z - pl.z) < 7) { n.wave = 1.5; emote(n, 'heart', 1.7); UI.did('hello', Math.round(n.x) + ',' + Math.round(n.z)); } };
  let riding = null;                                        // 체험물이 캐릭터를 태우고 있는 동안 (미끄럼틀): { dur, at(t), end(), t, world, rot }
  const startRide = (spec, world, rot) => { if (riding || mapOn) return false; seat = null; riding = { ...spec, t: 0, world, rot }; if (!spec.walk) emote(null, 'bang', 1.1); target = null; marker.visible = false; renderPrompt(); return true; };
  const stopRide = cut => { const r = riding; if (!r) return; riding = null; pl.y = 0; pl.vy = 0; if (r.end) r.end(!!cut); renderPrompt(); };
  for (const p of W.places) {
    if (p.on) continue;                                     // 하늘 섬에만 있는 체험 (체험 창으로 엶)
    const a = (p.rot || 0) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
    const world = (lx, lz) => [p.at[0] + lx * cs + lz * sn, p.at[1] - lx * sn + lz * cs];
    const local = (x, z) => { const dx = x - p.at[0], dz = z - p.at[1]; return [dx * cs - dz * sn, dx * sn + dz * cs]; };
    const b = (builders[p.kind] || builders.house)(p, { rnd, world, free: (x, z) => free(x, z, 1), ride: spec => startRide(spec, world, a), warp: (lx, lz, h, snd) => warpTo(world(lx, lz), h + a, a, snd) });
    b.group.position.set(p.at[0], 0, p.at[1]); b.group.rotation.y = a; scene.add(b.group);

    const addBox = (x1, z1, x2, z2) => { const A = world(x1, z1), C = world(x2, z2); boxes.push([Math.min(A[0], C[0]), Math.min(A[1], C[1]), Math.max(A[0], C[0]), Math.max(A[1], C[1])]); };
    if (b.size) addBox(-b.size[0] / 2, -b.size[1] / 2, b.size[0] / 2, b.size[1] / 2);
    if (b.circle) circles.push([p.at[0], p.at[1], b.circle]);
    (b.boxes || []).forEach(q => addBox(q[0], q[1], q[2], q[3]));
    (b.circles || []).forEach(q => { const w = world(q[0], q[1]); circles.push([w[0], w[1], q[2]]); });
    keepouts.push([p.at[0], p.at[1], b.keep != null ? b.keep : 13]);
    (b.keepouts || []).forEach(q => { const w = world(q[0], q[1]); keepouts.push([w[0], w[1], q[2]]); });
    (b.walks || []).forEach(q => { const A = world(q[0], q[1]), E = world(q[2], q[3]), len = Math.hypot(E[0] - A[0], E[1] - A[1]) || 1; WALKS.push({ p0: A, ux: (E[0] - A[0]) / len, uz: (E[1] - A[1]) / len, len, half: q[4] }); });      // 걸을 수 있는 곳 더하기 (부두·바닷속)
    if (b.size) {                                           // 집 둘레의 살림살이: 통·상자·꽃화분
      const hw = b.size[0] / 2, hd = b.size[1] / 2;
      [[barrels, -hw - .8, hd - .2, .5], [barrels, -hw - .9, hd - 1.4, .5], [crates, hw + .8, hd - .4, .55], [pots, -1.9, hd + .5, .35], [pots, 1.9, hd + .5, .35]]
        .forEach(([list, lx, lz, r]) => { const w = world(lx, lz); list.push([w[0], w[1], 1, null, 0, a + (list === crates ? .3 : 0)]); circles.push([w[0], w[1], r]); });
    }

    const entry = world(...(b.entry || [0, (b.size ? b.size[1] / 2 : (b.circle || 3)) + 2.4]));
    const locked = p.url === '', quiz = UI.hasQuiz(p);
    const acts = [];
    if (p.url) acts.push({ label: p.go || '들어가기', run: () => UI.enterPlace(p.id, true) });
    acts.push(...(b.actions || []));
    const bk = p.book && UI.findBook(p.book);
    if (bk) acts.push({ label: '책 펼치기: ' + bk.book.title, run: () => UI.openBook(p.book) });
    if (quiz) acts.push({ label: () => UI.stamped(p.id) ? '문제 다시 풀기' : '도장 문제 풀기', key: 'Q', cls: 'stamp', run: () => UI.quiz(p.id) });
    const card = { place: p, quiz, screen: b.screen, kicker: p.subject, title: p.name, text: p.summary, color: p.color, chips: p.concepts, locked: locked ? '문이 잠겨 있어요 · 준비 중' : '', actions: acts };
    const spots = b.spots ? b.spots.map(s => [...world(s[0], s[1]), s[2]]) : [[entry[0], entry[1], b.radius || 4.6]];
    const placeItems = spots.map(s => ({ ...card, x: s[0], z: s[1], r: s[2] }));
    items.push(...placeItems);
    (b.items || []).forEach(it => {
      const w = world(it.x, it.z), wi = { ...it, x: w[0], z: w[1] };
      items.push(wi);
      if (wi.mesh) { wi.mesh.userData.item = wi; pickRoots.push(wi.mesh); }
    });
    if (!b.items && b.pick !== false) { b.group.userData.item = placeItems[0]; pickRoots.push(b.group); }

    const lb = label(p.name, (p.subject || '') + (locked ? ' · 준비 중' : ''), p.color);
    if (b.labelAt) { const w = world(b.labelAt[0], b.labelAt[2]); lb.position.set(w[0], b.labelAt[1], w[1]); } else lb.position.set(p.at[0], b.labelY || 8, p.at[1]);
    lb.userData.pri = true; lb.userData.place = quiz ? p.id : null; lb.userData.go = p.id;
    scene.add(lb);
    built[p.id] = { p, b, entry, local, world, card: placeItems[0], lb };
    if (b.update) updaters.push(built[p.id]);
  }
  /* 열렸지만 아직 장소가 없는 섬에는 알림판 하나 */
  for (const i of ISL) {
    if (i === HOME || !i.open || W.places.some(p => islandAt(p.at[0], p.at[1]) === i)) continue;
    scene.add(Cyl(.14, .16, 2.6, '#7a4f2c', i.x - 1.1, 0, i.z, 6), Cyl(.14, .16, 2.6, '#7a4f2c', i.x + 1.1, 0, i.z, 6), B(3.2, 1.5, .16, '#b58449', i.x, 1.3, i.z), B(2.8, 1.1, .2, '#f4efe2', i.x, 1.5, i.z));
    const t = tag([i.name, '곧 새 체험이 생겨요'], '#3a2a22'); t.position.set(i.x, 3.6, i.z); scene.add(t);
    boxes.push([i.x - 1.5, i.z - .3, i.x + 1.5, i.z + .3]); keepouts.push([i.x, i.z, 5]);
    for (const b of BR) {                                   // 이 섬에 닿는 다리마다 알림판 앞까지 길 (북쪽에서 오는 길은 알림판을 돌아서)
      if (b.a !== i && b.b !== i) continue;
      const e = b.b === i ? b.p1 : b.p0, front = [i.x, i.z + 2.6];
      if (e[1] > i.z + 1) SEGS.push([e, front]);
      else { const side = [i.x + (e[0] < i.x ? -3.6 : 3.6), i.z + .4]; SEGS.push([e, side], [side, front]); }
    }
  }
  /* 길이 닿지 않은 장소에는 다리 끝에서 문 앞까지 곧은 길을 놓음 */
  for (const id in built) {
    const e = built[id].entry;
    if (SEGS.some(s => segDist(e[0], e[1], s[0], s[1]) < 3)) continue;
    const i = islandAt(e[0], e[1]) || islandAt(built[id].p.at[0], built[id].p.at[1]); if (!i) continue;
    const br = BR.find(b => b.b === i) || BR.find(b => b.a === i);
    SEGS.push([br ? (br.b === i ? br.p1 : br.p0) : [i.x, i.z], e]);
  }
  for (const [a, b] of SEGS) {                              // 돌길
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    const m = new THREE.Mesh(uvScale(new THREE.BoxGeometry(len, .06, 4), len / 8, .5), cobM);
    m.position.set((a[0] + b[0]) / 2, .03, (a[1] + b[1]) / 2); m.rotation.y = -Math.atan2(dz, dx); m.receiveShadow = true; scene.add(m);
    for (const q of [a, b]) { const c = new THREE.Mesh(uvScale(new THREE.CylinderGeometry(2, 2, .06, 16), .5, .5), cobM); c.position.set(q[0], .032, q[1]); c.receiveShadow = true; scene.add(c); }
  }

  /* ── 개념 다리 (지도에서만 보임) ── */
  const arcs = new THREE.Group(), arcList = []; arcs.visible = false; scene.add(arcs);
  {
    const where = c => W.places.filter(p => (p.concepts || []).includes(c));
    const pairs = new Map();
    for (const [a, b] of W.links || []) for (const pa of where(a)) for (const pb of where(b)) {
      if (pa === pb) continue;
      const key = [pa.id, pb.id].sort().join('|');
      if (!pairs.has(key)) pairs.set(key, { a: pa, b: pb, lines: [] });
      const line = pairs.get(key).a === pa ? a + ' ↔ ' + b : b + ' ↔ ' + a;
      if (!pairs.get(key).lines.includes(line)) pairs.get(key).lines.push(line);
    }
    const am = new THREE.MeshBasicMaterial({ color: '#b79cff' });
    for (const { a, b, lines } of pairs.values()) {
      arcList.push({ a: a.id, b: b.id, lines });
      const A = V(a.at[0], 4, a.at[1]), C = V(b.at[0], 4, b.at[1]), mid = A.clone().add(C).multiplyScalar(.5);
      mid.y = 10 + A.distanceTo(C) * .18;
      const curve = new THREE.QuadraticBezierCurve3(A, mid, C);
      arcs.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, .9, 5), am));
      const t = tag(lines.length > 2 ? [...lines.slice(0, 2), '외 ' + (lines.length - 2) + '개'] : lines, '#6d5dfc'); t.position.copy(curve.getPoint(.5)); t.userData.mapOnly = true; t.userData.wide = true; arcs.add(t);
    }
  }
  /* 지도에서 보이는 섬 이름표: 과목 묶음(공통 · 일반 선택 · 진로 선택 · 융합 선택)을 이름 위에 적고 묶음마다 색을 달리함 */
  const GCOL = { '공통': '#3d7a4a', '일반': '#2f6f9f', '진로': '#7a55a8', '융합': '#b8642f' };
  for (const i of ISL) {
    const gp = i.group || '';
    const t = i.open ? tag(gp ? [gp, i.name] : [i.name], GCOL[gp.slice(0, 2)] || '#54382f') : tag([i.name, (gp ? gp.split(' · ')[0] + ' · ' : '') + '준비 중'], '#8c7b72');
    t.position.set(i.x, 1, i.z + i.r - 1); t.userData.mapOnly = true; t.userData.isl = i.open ? 1 : 2; t.userData.islId = i.id; scene.add(t);
  }

  /* ── 섬마다 큰 상징물: 장소·길과 겹치지 않는 가장 한적한 자리에 세움 ── */
  const anims = [], marks = [];
  for (const i of ISL) {
    const make = i.landmark === false ? null : landmarks[i.landmark || (i.theme === 'snow' && SN !== 'winter' ? 'clocktower' : LANDMARK_OF[i.theme])]; if (!make) continue;      // 눈사람은 겨울에만
    const lm = make(i); let best = null, bs = -1;
    for (const f of [.5, .62, .74, .82, .88]) for (let k = 0; k < 28; k++) {
      const a = k / 28 * TAU + .1, x = i.x + Math.cos(a) * i.r * f, z = i.z + Math.sin(a) * i.r * f;
      if (!free(x, z, lm.keep - 1)) continue;
      let s = 30; for (const p of W.places) s = Math.min(s, Math.hypot(p.at[0] - x, p.at[1] - z));
      for (const r of SEGS) s = Math.min(s, segDist(x, z, r[0], r[1]) * 1.5);
      if (s > bs) { bs = s; best = [x, z]; }
    }
    if (!best) continue;
    lm.group.position.set(best[0], 0, best[1]); scene.add(lm.group);
    if (lm.r) circles.push([best[0], best[1], lm.r]);
    (lm.boxes || []).forEach(q => boxes.push([best[0] + q[0], best[1] + q[1], best[0] + q[2], best[1] + q[3]]));
    (lm.seats || []).forEach(q => lmSeats.push([best[0] + q[0], best[1] + q[1], q[2], q[3]]));
    keepouts.push([best[0], best[1], lm.keep + 2]);
    if (lm.update) anims.push(lm.update);
    marks.push({ island: i.id, x: best[0], z: best[1] });
  }

  /* ── 섬 주민: 가까이 가면 한마디씩 들려줌 (data/world.js 의 villagers) ── */
  const npcs = [];
  let justAsked = null;                                      // 방금 부탁을 들은 주민: 같은 자리에서 바로 「해결」이 되지 않게
  for (const v of W.villagers || []) {
    const clear = (x, z) => !!islandAt(x, z, 3) && !SEGS.some(r => segDist(x, z, r[0], r[1]) < 3) && !BR.some(b => segDist(x, z, b.p0, b.p1) < 3)
      && !boxes.some(b => x > b[0] - 1.6 && x < b[2] + 1.6 && z > b[1] - 1.6 && z < b[3] + 1.6) && !circles.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + 1.5);
    let [x, z] = v.at, ok = clear(x, z);
    for (let r = 1.5; !ok && r < 9; r += 1.5) for (let k = 0; k < 10 && !ok; k++) { const a = k / 10 * TAU, nx = v.at[0] + Math.cos(a) * r, nz = v.at[1] + Math.sin(a) * r; if (clear(nx, nz)) { x = nx; z = nz; ok = true; } }
    if (!ok) continue;
    const c = makeCritter(v.kind); c.kid.position.set(x, 0, z); c.nut.visible = false; scene.add(c.kid);
    for (const arm of c.arms) arm.rotation.x = -.4;
    const t = tag([v.name], '#3a2a22'); t.position.set(x, 4.3, z); scene.add(t);
    circles.push([x, z, .75]); keepouts.push([x, z, 2.6]);
    let n = 0, ctxKey = '';
    const base = v.says && v.says.length ? v.says : ['안녕!'], ask = v.ask && v.ask.need ? v.ask : null, qid = v.kind;
    const ctx = () => todName + wxName + (v.allDone ? UI.counts().stamps : '');
    const lines = () => {                                    // 날씨·때에 맞는 말을 먼저 건넴
      const pre = [];
      if (wxName !== 'clear' && v[wxName]) pre.push(v[wxName]);
      if (todName !== 'day' && v[todName]) pre.push(v[todName]);
      if (v.allDone) { const c = UI.counts(); if (c.stampsAll && c.stamps === c.stampsAll) pre.push(v.allDone); }
      return pre.concat(base);
    };
    let says = lines();
    const page = () => { it.text = says[n]; it.more = n < says.length - 1; it.kicker = '섬 주민' + (says.length > 1 ? ' · ' + (n + 1) + '/' + says.length : ''); };
    const tell = (text, kicker) => { it.text = text; it.more = false; it.kicker = kicker; };
    const acts = [];
    if (base.length > 1) acts.push({ label: () => it.more ? '이야기 더 듣기' : '처음부터 다시 듣기', run: () => { n = (n + 1) % says.length; page(); SFX.play('talk'); emote(it.who, n % 2 ? 'note' : 'dots', 1.4); } });
    if (ask) acts.push({ key: 'R',                            // 부탁: 듣기 → 해내고 돌아와 알리기 → 도토리
      label: () => { const s = UI.questOf(qid), p = justAsked === it ? [0, 1] : UI.questProg(v); return s === 2 ? '♥ 부탁 해결' : s === 1 ? (p[0] >= p[1] ? '부탁 들어줬어요!' : '부탁 다시 듣기') : '부탁 들어 보기'; },
      run: () => {
        const s = UI.questOf(qid), p = justAsked === it ? [0, UI.questProg(v)[1]] : UI.questProg(v);
        if (s === 2) { tell(ask.done, '부탁 해결'); emote(it.who, 'heart', 1.6); SFX.play('talk'); }
        else if (s === 1 && p[0] >= p[1]) { UI.questEnd(qid); tell(ask.done, '부탁 해결 · 도토리 +2'); emote(it.who, 'heart', 2.2); emote(null, 'spark', 2.2); it.who.wave = 1.5; SFX.play('hat'); UI.toast(v.name + '의 부탁을 들어줬어요! 도토리 +2'); }
        else { const fresh = UI.questTake(qid); if (fresh) justAsked = it; const g = fresh ? UI.questProg(v) : p; tell(ask.text + (g[1] > 1 ? ' (지금 ' + (fresh && g[0] >= g[1] ? 0 : g[0]) + ' / ' + g[1] + ')' : ''), '부탁'); emote(it.who, 'ask', 1.6); SFX.play('talk'); if (fresh) UI.toast('부탁을 받았어요. 여행 수첩에 적어 둘게요'); }
        if (it.quest) it.quest();
      } });
    const it = { x, z, r: 3.6, npc: true, kind: v.kind, title: v.name, color: v.color || '#6b4a2f', actions: acts,
      focus: on => { if (!on) return; const k = ctx(); if (k !== ctxKey) { ctxKey = k; says = lines(); n = 0; } page(); } };
    page(); ctxKey = ctx();
    if (ask) {                                               // 들어줄 부탁이 있으면 머리 위에 느낌표
      const b = tag(['!'], '#d1493f'); b.position.set(x, 5.5, z); scene.add(b);
      let ready = null;                                      // 부탁받은 일을 막 해낸 순간: 효과음과 알림 (처음 열 때 이미 해 둔 것은 조용히)
      it.quest = () => {
        const s = UI.questOf(qid), p = UI.questProg(v), now = s === 1 && p[0] >= p[1] && justAsked !== it;
        b.visible = s === 0 || now;
        if (now && ready === false) { SFX.play('mission'); emote(null, 'spark', 1.8); UI.toast(v.name + '의 부탁을 해냈어요! 돌아가서 알려 주세요'); }
        ready = now;
      };
      it.quest();
    }
    items.push(it); c.kid.userData.item = it; pickRoots.push(c.kid);
    it.who = { c, x, z, ph: x * .7 + z, wave: 0 }; npcs.push(it.who);
  }

  /* ── 벤치: 길가 한적한 자리에 섬마다 한두 개. 가까이 가서 앉을 수 있음 ── */
  {
    const wood = '#a06a3c', dark = '#6b4a2f', r2 = mulberry32(4177);
    const geo = bake([[G.box(2.5, .16, .8), wood, [0, .7, 0]], [G.box(2.5, .62, .14), wood, [0, 1.2, -.36]], [G.box(.18, .62, .7), dark, [-1.05, .31, 0]], [G.box(.18, .62, .7), dark, [1.05, .31, 0]], [G.box(.14, .5, .14), dark, [-1.05, .9, -.36]], [G.box(.14, .5, .14), dark, [1.05, .9, -.36]]]);
    const mat = Mat({ vertexColors: true });
    const ok = (x, z, i) => islandAt(x, z, 2.6) === i && !SEGS.some(r => segDist(x, z, r[0], r[1]) < 2) && !BR.some(b => segDist(x, z, b.p0, b.p1) < 4)
      && !boxes.some(b => x > b[0] - 1.7 && x < b[2] + 1.7 && z > b[1] - 1.7 && z < b[3] + 1.7) && !circles.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + 1.7)
      && !items.some(it => Math.hypot(x - it.x, z - it.z) < 3.2) && Math.hypot(x - HOME.x, z - HOME.z - 7) > 4;
    const addSeat = (x, z, h, y, mk) => {
      const sh = Math.sin(h), ch = Math.cos(h), sp = { x: x + sh * .06, z: z + ch * .06, y, h, ox: x + sh * 1.3, oz: z + ch * 1.3 };
      const it = { x: sp.ox, z: sp.oz, r: 2.1, kicker: '쉼터', title: '벤치', text: '앉아서 쉬어 가요. 가만히 있으면 수학 생각에 잠기고, 오래 앉아 있으면 꾸벅꾸벅 졸아요.', color: '#8a5a34',
        actions: [{ label: () => (seat && seat.it === it ? '일어나기' : '앉기'), run: () => (seat && seat.it === it ? standUp() : sitDown({ ...sp, it })) }] };
      items.push(it);
      if (!mk) return;
      const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.position.set(x, 0, z); m.rotation.y = h; scene.add(m);
      m.userData.item = it; pickRoots.push(m);
      for (const s of [-.8, 0, .8]) circles.push([x + ch * s, z - sh * s, .48]);
      keepouts.push([x, z, 2.6]);
    };
    for (const q of lmSeats) addSeat(q[0], q[1], q[2], q[3], false);
    for (const i of ISL) {
      if (!i.open) continue;
      const cands = [];
      for (const [a, b] of SEGS) {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
        for (let d = 2; d < len - 1; d += 2) for (const sd of [1, -1]) {
          const x = a[0] + ux * d - uz * sd * 2.8, z = a[1] + uz * d + ux * sd * 2.8;
          if (ok(x, z, i)) cands.push([x, z, Math.atan2(uz * sd, -ux * sd)]);
        }
      }
      if (!cands.length) continue;
      const first = cands[Math.floor(r2() * cands.length)]; let far = null, fd = 10;
      for (const c of cands) { const d = Math.hypot(c[0] - first[0], c[1] - first[1]); if (d > fd) { fd = d; far = c; } }
      addSeat(first[0], first[1], first[2], .78, true);
      if (far && ok(far[0], far[1], i)) addSeat(far[0], far[1], far[2], .78, true);
    }
  }

  /* ── 나무·덤불·풀포기·꽃·바위·도토리 ── */
  const acorns = [];
  {
    const trunks = [], oaks = [], pines = [], bushes = [], tufts = [], stems = [], heads = [], rocks = [];
    for (const i of ISL) {
      const T = i.T, spot = (pad = 2) => { const a = rnd() * TAU, rad = Math.sqrt(rnd()) * (i.r - pad); return [i.x + Math.cos(a) * rad, i.z + Math.sin(a) * rad]; };
      const mine = [];
      for (let n = 0, tries = 0; n < i.r * i.r / 52 && tries < 900; tries++) {
        const [x, z] = spot();
        if (!free(x, z, 1.5) || (i === HOME && z > HOME.z + 3) || mine.some(t => Math.hypot(t[0] - x, t[1] - z) < 4.5)) continue;
        const s = .9 + rnd() * .7, pine = rnd() < T.pines; mine.push([x, z]);
        trunks.push([x, z, s, '#6b4a2f']); (pine ? pines : oaks).push([x, z, s, pine ? T.pine : T.trees[Math.floor(rnd() * T.trees.length)]]); circles.push([x, z, .5]); n++;
      }
      for (let n = 0, tries = 0; n < i.r * i.r / 70 && tries < 600; tries++) { const [x, z] = spot(); if (free(x, z, .2)) { bushes.push([x, z, .5 + rnd() * .6, T.bush]); n++; } }
      for (let n = 0, tries = 0; n < i.r * i.r / 7 && tries < 3000; tries++) { const [x, z] = spot(.4); if (free(x, z, -1.4)) { tufts.push([x, z, .7 + rnd() * .8, T.tuft]); n++; } }
      for (let n = 0, tries = 0; n < i.r * i.r / 30 * T.bloom && tries < 900; tries++) {
        const [x, z] = spot(1); if (!free(x, z, -1)) continue;
        const c = T.flowers[Math.floor(rnd() * T.flowers.length)], s = .8 + rnd() * .5, ry = rnd() * TAU; stems.push([x, z, s, '#4f8f3f', 0, ry]); heads.push([x, z, s, c, 0, ry]); n++;
      }
      for (let n = 0, tries = 0; n < i.r / 3 && tries < 300; tries++) { const [x, z] = spot(1); if (free(x, z, 0)) { rocks.push([x, z, .5 + rnd() * .7, rnd() < .5 ? '#9a968c' : '#aaa59a']); n++; } }
      for (let k = 0; k < i.r / 1.6; k++) {                 // 모래밭과 얕은 물의 바위
        const a = rnd() * TAU, far = rnd() < .3, rad = far ? i.sR(a) + 2 + rnd() * 6 : lerp(i.gR(a) + .8, i.sR(a) - .2, rnd()), x = i.x + Math.cos(a) * rad, z = i.z + Math.sin(a) * rad;
        if (BR.some(b => segDist(x, z, b.p0, b.p1) < 4) || ISL.some(o => o !== i && Math.hypot(x - o.x, z - o.z) < o.r + 5)) continue;
        rocks.push([x, z, far ? .9 + rnd() * 1.2 : .4 + rnd() * .6, '#8f8b82', far ? -1.3 : -.62]);
      }
      for (let n = 0, tries = 0; i.open && n < Math.round(i.r / 3.6) && tries < 600; tries++) {
        const [x, z] = spot();
        if (!free(x, z, .4) || mine.some(t => Math.hypot(t[0] - x, t[1] - z) < 1.6) || acorns.some(t => Math.hypot(t.x - x, t.z - z) < 5)) continue;
        acorns.push({ id: i.id + '-' + n, x, z, taken: UI.seen('acorns', i.id + '-' + n) }); n++;
      }
    }
    const trunk = G.cyl(.3, .44, 2, 6); trunk.translate(0, 1, 0);
    const crown = bake([[G.ico(1.55, 1), '#ffffff', [0, 2.9, 0]], [G.ico(1.1, 1), '#f0f0f0', [1, 2.3, .3]], [G.ico(1, 1), '#e4e4e4', [-.9, 2.4, -.4]], [G.ico(.95, 1), '#ffffff', [.1, 3.85, -.2]], [G.ico(.9, 1), '#dcdcdc', [.1, 2.2, 1]]], true);
    const pine = bake([[G.cone(1.6, 2.4, 7), '#e6e6e6', [0, 2.4, 0]], [G.cone(1.25, 2.1, 7), '#f4f4f4', [0, 3.6, 0]], [G.cone(.85, 1.8, 7), '#ffffff', [0, 4.7, 0]]], true);
    const bush = bake([[G.ico(1, 1), '#ffffff', [0, .55, 0], [0, 0, 0], [1, .75, 1]], [G.ico(.7, 1), '#e8e8e8', [.75, .4, .2], [0, 0, 0], [1, .75, 1]]], true);
    const tuft = bake([[G.cone(.1, .55, 4), '#ffffff', [0, .27, 0]], [G.cone(.09, .42, 4), '#e2e2e2', [.16, .2, .05], [0, 0, -.35]], [G.cone(.09, .4, 4), '#eeeeee', [-.15, .2, -.04], [0, 0, .35]]]);
    const stem = bake([[G.cyl(.03, .03, .5, 4), '#ffffff', [0, .25, 0]], [G.cyl(.03, .03, .4, 4), '#ffffff', [.3, .2, .15]], [G.cyl(.03, .03, .44, 4), '#ffffff', [-.22, .22, .25]]]);
    const head = bake([[G.ico(.15, 0), '#ffffff', [0, .55, 0]], [G.ico(.13, 0), '#ffffff', [.3, .44, .15]], [G.ico(.13, 0), '#ffffff', [-.22, .48, .25]]]);
    const rock = bake([[new THREE.DodecahedronGeometry(.7, 0), '#ffffff', [0, .3, 0], [.3, .2, 0], [1, .7, 1]], [new THREE.DodecahedronGeometry(.4, 0), '#e6e6e6', [.6, .15, .3], [0, .5, .2], [1, .7, 1]]]);
    const leafy = () => Mat({ color: '#ffffff', map: TEX.leaf, vertexColors: true });
    inst(trunk, trunks, { vary: .03 }); inst(crown, oaks, { mat: leafy(), vary: .06 }); inst(pine, pines, { mat: leafy(), vary: .04 }); inst(bush, bushes, { mat: leafy() });
    inst(tuft, tufts, { shadow: false, vary: .08 }); inst(stem, stems, { shadow: false, vary: 0 }); inst(head, heads, { shadow: false, vary: .03 });
    inst(rock, rocks, { mat: Mat({ color: '#ffffff', vertexColors: true, flatShading: true }), vary: .04 });
    const hoop = '#4a3a2e';
    inst(bake([[G.cyl(.42, .42, .95, 9), '#a06a3c', [0, .475, 0]], [G.cyl(.45, .45, .09, 9), hoop, [0, .22, 0]], [G.cyl(.45, .45, .09, 9), hoop, [0, .72, 0]], [G.cyl(.36, .36, .04, 9), '#7a4f2c', [0, .96, 0]]]), barrels, { vary: .03 });
    inst(bake([[G.box(.85, .85, .85), '#c08d52', [0, .425, 0]], [G.box(.9, .1, .9), '#8a6238', [0, .06, 0]], [G.box(.9, .1, .9), '#8a6238', [0, .8, 0]], [G.box(.1, .86, .9), '#8a6238', [-.4, .425, 0]], [G.box(.1, .86, .9), '#8a6238', [.4, .425, 0]]]), crates, { vary: .03 });
    inst(bake([[G.cyl(.3, .22, .36, 8), '#b8643c', [0, .18, 0]], [G.ico(.3, 1), '#4f9a45', [0, .5, 0]], [G.ico(.1, 0), '#ff7a9c', [.14, .7, .1]], [G.ico(.1, 0), '#ffd84a', [-.15, .68, 0]], [G.ico(.1, 0), '#ffffff', [.02, .74, -.14]]]), pots, { vary: 0 });
  }
  UI.acornAll = acorns.length;                             // 도전 과제 '도토리 수집가'가 세는 수
  const acB = new THREE.InstancedMesh(new THREE.SphereGeometry(.34, 10, 8).scale(1, 1.2, 1), Mat({ color: '#e0a04a' }), acorns.length);
  const acC = new THREE.InstancedMesh(new THREE.SphereGeometry(.38, 10, 6, 0, TAU, 0, Math.PI * .5).translate(0, .1, 0), Mat({ color: '#7a4a25' }), acorns.length);
  for (const im of [acB, acC]) { im.castShadow = true; im.frustumCulled = false; scene.add(im); }
  UI.onReset = () => { for (const a of acorns) a.taken = false; refreshPlates(); if (sky) sky.refresh(); };

  /* ── 걸을 수 있는 곳: 섬 위와 다리 위 ── */
  function clampWalk(x, z) {
    let best = null, bd = 1e9;
    const keep = (nx, nz) => { const e = (nx - x) ** 2 + (nz - z) ** 2; if (e < bd) { bd = e; best = [nx, nz]; } };
    for (const i of ISL) { if (!i.open) continue; const dx = x - i.x, dz = z - i.z, d = Math.hypot(dx, dz), r = i.r - 1.6; d > r ? keep(i.x + dx / d * r, i.z + dz / d * r) : keep(x, z); }
    for (const b of WALKS) {
      const t = clamp((x - b.p0[0]) * b.ux + (z - b.p0[1]) * b.uz, 0, b.len), s = clamp(-(x - b.p0[0]) * b.uz + (z - b.p0[1]) * b.ux, -b.half, b.half);
      keep(b.p0[0] + b.ux * t - b.uz * s, b.p0[1] + b.uz * t + b.ux * s);
    }
    return best;
  }
  function collide(x, z) {
    const r = .55;
    for (let k = 0; k < 2; k++) {
      for (const c of circles) {
        const dx = x - c[0], dz = z - c[1], rr = c[2] + r, d2 = dx * dx + dz * dz;
        if (d2 < rr * rr) { const d = Math.sqrt(d2) || .001; x = c[0] + dx / d * rr; z = c[1] + dz / d * rr; }
      }
      for (const b of boxes) {
        const cx = clamp(x, b[0], b[2]), cz = clamp(z, b[1], b[3]), dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-6) { const d = Math.sqrt(d2); x = cx + dx / d * r; z = cz + dz / d * r; }
        else { const l = x - b[0], r2 = b[2] - x, t = z - b[1], bt = b[3] - z, m = Math.min(l, r2, t, bt); if (m === l) x = b[0] - r; else if (m === r2) x = b[2] + r; else if (m === t) z = b[1] - r; else z = b[3] + r; }
      }
    }
    return [x, z];
  }

  /* ── 여행 친구 (고른 캐릭터) ── */
  let C = null;
  function setHat(id, on = C) {
    const hatG = on.hatG; hatG.clear();
    if (id === 'cap') { hatG.add(S(.56, '#7a4a25', 0, 0, 0, 1.08, .62, 1.08), Cyl(.05, .05, .25, '#7a4a25', 0, .3, 0, 6)); }
    else if (id === 'grad') { hatG.add(Cyl(.4, .46, .28, '#22232b', 0, .02, 0, 14)); const top = RB(1.15, .08, 1.15, '#22232b', 0, .3, 0, .03); top.rotation.y = .5; hatG.add(top, S(.07, '#f2b632', 0, .42, 0), B(.05, .42, .05, '#f2b632', .5, -.05, .3)); }
    else if (id === 'explorer') { hatG.add(Cyl(.86, .86, .07, '#e0bf85', 0, .02, 0, 20), S(.5, '#e0bf85', 0, .08, 0, 1, .75, 1), Cyl(.51, .51, .12, '#9a6238', 0, .1, 0, 20)); }
    else if (id === 'crown') { hatG.add(Cyl(.42, .38, .3, '#f2b632', 0, .08, 0, 16)); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; hatG.add(mesh(new THREE.ConeGeometry(.12, .3, 6), '#f2b632', Math.cos(a) * .36, .52, Math.sin(a) * .36), S(.06, '#e8593c', Math.cos(a) * .4, .24, Math.sin(a) * .4)); } }
    else if (id === 'wizard') { hatG.add(Cyl(.8, .8, .06, '#4a3fa8', 0, .02, 0, 18), mesh(new THREE.ConeGeometry(.46, 1.05, 12), '#4a3fa8', 0, .58, 0), Cyl(.47, .47, .12, '#f2b632', 0, .08, 0, 16), S(.09, '#ffe07a', 0, 1.12, 0)); }
    else if (id === 'star') { hatG.add(Cyl(.47, .47, .1, '#e8593c', 0, .02, 0, 16), B(.05, .22, .05, '#f2b632', 0, .1, .3), mesh(new THREE.OctahedronGeometry(.26), '#ffe07a', 0, .5, .3)); }
    else if (id === 'laurel') {
      const ring = mesh(new THREE.TorusGeometry(.46, .05, 5, 18), '#d39a1a', 0, .06, 0); ring.rotation.x = Math.PI / 2; hatG.add(ring);
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, lf = mesh(new THREE.ConeGeometry(.1, .36, 5), k % 2 ? '#f2b632' : '#ffd65a', Math.cos(a) * .47, .2, Math.sin(a) * .47); lf.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); hatG.add(lf); }
    }
    hatG.traverse(o => { if (o.isMesh) o.receiveShadow = false; });
    ghostify(C.kid);
  }
  /* 나무나 건물 뒤로 가면 캐릭터가 어두운 그림자 모양으로 비쳐 보임: 풍경 → 그림자 모양(가려진 곳만) → 캐릭터 차례로 그림 */
  const ghostMat = new THREE.MeshBasicMaterial({ color: '#2a2440', depthFunc: THREE.GreaterDepth, depthWrite: false });
  ghostMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex> gl_Position.z -= ' +(2 * .7 / (FAR - NEAR)).toFixed(6) + ';'); };
  function ghostify(root) {
    const list = []; root.traverse(o => { if (o.isMesh && !o.userData.ghost) list.push(o); });
    for (const o of list) {
      o.renderOrder = 2; if (o.children.some(k => k.userData.ghost)) continue;
      const gh = new THREE.Mesh(o.geometry, ghostMat); gh.userData.ghost = true; gh.renderOrder = 1; gh.raycast = () => {}; o.add(gh);
    }
  }
  function setChar(id) { if (C) scene.remove(C.kid); C = makeCritter(CRITTERS[id] ? id : 'squirrel'); scene.add(C.kid); setHat(UI.hat()); }
  setChar(UI.char());
  /* 캐릭터를 작게 그려서 그림으로: 얼굴(여행 수첩·상태 창)과 하늘 지도에 서 있는 모습 */
  let bodyOf, walkOf;
  {
    const N = 44, sc = new THREE.Scene(), cm = new THREE.OrthographicCamera(-1.3, 1.3, 1.3, -1.3, .1, 30), t = new THREE.WebGLRenderTarget(N, N), buf = new Uint8Array(N * N * 4), out = {};
    sc.add(new THREE.HemisphereLight('#ffffff', '#b9c4d6', 2)); const dl = new THREE.DirectionalLight('#ffffff', 2); dl.position.set(2, 4, 5); sc.add(dl);
    cm.position.set(2.2, 3.2, 6); cm.lookAt(0, 2.15, 0);
    renderer.setClearColor(0x000000, 0);
    for (const id in CRITTERS) {
      const c = makeCritter(id); sc.add(c.kid);
      renderer.setRenderTarget(t); renderer.clear(); renderer.render(sc, cm); renderer.readRenderTargetPixels(t, 0, 0, N, N, buf); sc.remove(c.kid);
      const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), im = g.createImageData(N, N);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const s = ((N - 1 - y) * N + x) * 4, d = (y * N + x) * 4;
        for (let k = 0; k < 3; k++) im.data[d + k] = Math.round(Math.pow(buf[s + k] / 255, 1 / 2.2) * 255 / 16) * 16;
        im.data[d + 3] = buf[s + 3] > 100 ? 255 : 0;
      }
      g.putImageData(im, 0, 0); out[id] = cv.toDataURL();
    }
    UI.setPortraits(out);
    const BW = 36, BH = 46, bt = new THREE.WebGLRenderTarget(BW, BH), bb = new Uint8Array(BW * BH * 4), bc = new THREE.OrthographicCamera(-1.55, 1.55, 3.96, 0, .1, 30);
    bc.position.set(1.6, 2.6, 6); bc.lookAt(0, 0, 0);
    bodyOf = (kind, hat) => {                              // 온몸 그림 (모자까지). 가장자리에 외곽선을 둘러 도트 그림과 어울리게
      const c = makeCritter(kind); c.nut.visible = false; if (hat) setHat(hat, c); for (const arm of c.arms) arm.rotation.x = -.4;
      sc.add(c.kid); renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(bt); renderer.clear(); renderer.render(sc, bc); renderer.readRenderTargetPixels(bt, 0, 0, BW, BH, bb); renderer.setRenderTarget(null); sc.remove(c.kid);
      const cv = document.createElement('canvas'); cv.width = BW + 2; cv.height = BH + 2; const g = cv.getContext('2d'), im = g.createImageData(BW + 2, BH + 2), D = im.data, on = (x, y) => x >= 0 && y >= 0 && x < BW && y < BH && bb[((BH - 1 - y) * BW + x) * 4 + 3] > 100;
      for (let y = -1; y <= BH; y++) for (let x = -1; x <= BW; x++) {
        const d = ((y + 1) * (BW + 2) + x + 1) * 4;
        if (on(x, y)) { const s = ((BH - 1 - y) * BW + x) * 4; for (let k = 0; k < 3; k++) D[d + k] = Math.min(255, Math.round(Math.pow(bb[s + k] / 255, 1 / 2.2) * 255 / 12) * 12); D[d + 3] = 255; }
        else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) { D[d] = 58; D[d + 1] = 44; D[d + 2] = 42; D[d + 3] = 255; }
      }
      let low = BH + 1; while (low > 8 && !on(Math.floor(BW / 2), low - 1) && ![...Array(BW).keys()].some(x => on(x, low - 1))) low--;
      g.putImageData(im, 0, 0); const cut = document.createElement('canvas'); cut.width = BW + 2; cut.height = low + 2; cut.getContext('2d').drawImage(cv, 0, 0); return cut;      // 발끝이 그림의 맨 아래에 오게
    };
    walkOf = (kind, hat) => {                              // 걷는 그림: 여덟 방향 × (서 있기 + 걷기 여섯 장)을 한 번에 그려서 나눔
      const DN8 = 8, FN = 7, TW = BW * FN, TH = BH * DN8, wt = new THREE.WebGLRenderTarget(TW, TH), wb = new Uint8Array(TW * TH * 4), c = makeCritter(kind); c.nut.visible = false; if (hat) setHat(hat, c);
      sc.add(c.kid); renderer.setClearColor(0x000000, 0); wt.scissorTest = true; const frames = [], cans = []; let foot = 0;
      for (let d = 0; d < DN8; d++) for (let k = 0; k < FN; k++) {
        const ph = (k - 1) / 6 * TAU, m = k ? 1 : 0; c.kid.rotation.y = d * Math.PI / 4 + (d % 4 === 0 ? 0 : .06);
        for (let i = 0; i < 2; i++) { const w = Math.sin(ph + i * Math.PI) * m; c.legs[i].rotation.x = w * .95; c.arms[i].rotation.x = -.4 - w * .8; }
        wt.viewport.set(k * BW, d * BH, BW, BH); wt.scissor.set(k * BW, d * BH, BW, BH); renderer.setRenderTarget(wt); renderer.clear(); renderer.render(sc, bc);
      }
      renderer.readRenderTargetPixels(wt, 0, 0, TW, TH, wb); renderer.setRenderTarget(null); sc.remove(c.kid); wt.dispose();
      for (let d = 0; d < DN8; d++) { frames.push([]); cans.push([]); for (let k = 0; k < FN; k++) {
        const cv = document.createElement('canvas'); cv.width = BW + 2; cv.height = BH + 2; const g = cv.getContext('2d'), im = g.createImageData(BW + 2, BH + 2), D = im.data, at = (x, y) => ((d * BH + BH - 1 - y) * TW + k * BW + x) * 4, on = (x, y) => x >= 0 && y >= 0 && x < BW && y < BH && wb[at(x, y) + 3] > 100;
        for (let y = -1; y <= BH; y++) for (let x = -1; x <= BW; x++) { const p = ((y + 1) * (BW + 2) + x + 1) * 4; if (on(x, y)) { const s = at(x, y); for (let q = 0; q < 3; q++) D[p + q] = Math.min(255, Math.round(Math.pow(wb[s + q] / 255, 1 / 2.2) * 255 / 12) * 12); D[p + 3] = 255; if (!k && !d && y > foot) foot = y; } else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) { D[p] = 58; D[p + 1] = 44; D[p + 2] = 42; D[p + 3] = 255; } }
        g.putImageData(im, 0, 0); frames[d].push(im); cans[d].push(cv);
      } }
      return { frames, cans, foot: foot - 1 };
    };
    renderer.setRenderTarget(null); t.dispose();
  }

  const pl = { x: HOME.x, z: HOME.z + 7, y: 0, vy: 0, heading: Math.PI, phase: 0, moving: 0 };
  try { const s = JSON.parse(sessionStorage.getItem('math-world-resume') || 'null'); if (s && isFinite(s[0]) && isFinite(s[1]) && islandAt(s[0], s[1])) { pl.x = s[0]; pl.z = s[1]; pl.heading = +s[2] || 0; } } catch (e) {}      // 계절을 바꾸고 돌아온 길
  UI.spot = () => [Math.round(pl.x * 10) / 10, Math.round(pl.z * 10) / 10, Math.round(pl.heading * 100) / 100];
  const marker = new THREE.Mesh(new THREE.RingGeometry(.45, .75, 4), new THREE.MeshBasicMaterial({ color: '#ffe36a', transparent: true, opacity: .9, depthWrite: false }));
  marker.rotation.x = -Math.PI / 2; marker.visible = false; scene.add(marker);
  const me = tag(['▼ 나'], '#d1493f'); me.userData.mapOnly = true; scene.add(me);
  /* 먼지와 반짝이 */
  const DN = 20, dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.22, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), DN), parts = [];
  dust.frustumCulled = false; scene.add(dust);
  function puff(x, y, z, n, c, up = 1) { for (let k = 0; k < n && parts.length < DN; k++) parts.push({ x, y, z, vx: (Math.random() - .5) * 3, vy: (.8 + Math.random() * 1.6) * up, vz: (Math.random() - .5) * 3, t: 0, life: .3 + Math.random() * .25, c }); }

  /* ── 가까이 간 곳의 대화창 ── */
  let cur = null, mapOn = false, mapT = 0, target = null, pendingAuto = null, stuck = 0, screenT = 0;
  const started = () => $('intro').classList.contains('gone');
  const promptEl = $('prompt'), pScreen = $('pScreen'), psg = pScreen.getContext('2d');
  /* 칠판 크게 보기: 카드 속 칠판을 누르면 화면 가운데에 크게 (계속 같이 바뀜). 아무 곳이나 누르거나 Esc 로 닫음 */
  const bigEl = $('boardBig'), bigC = $('bigScreen'), bsg = bigC.getContext('2d');
  const bigOn = () => !bigEl.hidden;
  function drawBig() { if (pScreen.width && (bigC.width !== pScreen.width || bigC.height !== pScreen.height)) { bigC.width = pScreen.width; bigC.height = pScreen.height; } bsg.drawImage(pScreen, 0, 0); }
  function openBig() {
    if (!cur || !cur.screen) return;
    drawBig(); bigC.style.width = `min(94vw, 900px, calc((100vh - 70px) * ${(pScreen.width / pScreen.height || 1.73).toFixed(3)}))`;
    bigEl.hidden = false;
  }
  const closeBig = () => { bigEl.hidden = true; };
  $('pScrBtn').addEventListener('click', openBig);
  bigEl.addEventListener('click', () => { closeBig(); canvas.focus(); });
  let said = '', opts = [], optI = 0, optOf = null;
  const optShow = () => { [...$('pActs').children].forEach((b, i) => b.classList.toggle('sel', i === optI)); };
  const optRun = () => { if (UI.typeEnd()) return; const o = opts[optI]; if (o) o.run(); };
  $('prompt').addEventListener('click', e => { if (!e.target.closest('button')) UI.typeEnd(); });
  function renderPrompt() {
    const it = cur;
    if (!it || mapOn || riding || watching) { promptEl.classList.remove('on'); document.body.classList.remove('carded', 'boarded'); said = ''; optOf = null; opts = []; UI.typeEnd(); document.body.style.setProperty('--ph', '0px'); closeBig(); return; }
    promptEl.style.setProperty('--pc', it.color || '#b8432f');
    if ($('pTitle').textContent !== it.title) { $('pTitle').textContent = it.title; said = ''; }
    const html = UI.math(it.text || ''); promptEl.classList.toggle('more', !!it.more);
    $('pGot').hidden = !(it.quiz && it.place && UI.stamped(it.place.id));
    $('pLocked').hidden = !it.locked; $('pLocked').textContent = it.locked || '';
    $('pScrBtn').hidden = !it.screen; screenT = 0; if (!it.screen) closeBig();
    /* 고를 말: 한 줄씩. 하늘 섬에서는 끝에 「그만두기」를 붙이고, 위아래 키로 고름 */
    const acts = $('pActs'), list = (it.actions || []).map((a, i) => a.hide && a.hide() ? null : { t: typeof a.label === 'function' ? a.label() : a.label, run: () => act(i) }).filter(Boolean);
    if (skyOn) list.push({ t: it.npc ? '안녕!' : '그만두기', bye: true, run: () => { SFX.play('exit'); sky.clear(); setCur(null); } });
    opts = list; if (optOf !== it) { optOf = it; optI = 0; } optI = Math.min(optI, Math.max(0, list.length - 1));
    acts.replaceChildren(...list.map((o, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'opt' + (o.bye ? ' bye' : ''); b.innerHTML = UI.math(o.t);
      b.addEventListener('click', () => { optI = i; o.run(); if (!UI.viewerOpen()) (skyOn ? SKYC : canvas).focus(); });
      b.addEventListener('pointerenter', () => { optI = i; optShow(); });
      return b;
    }));
    acts.hidden = !list.length; optShow();
    if (said !== html) { said = html; $('pLive').textContent = it.title + '. ' + (it.text || ''); promptEl.classList.add('typing'); UI.type($('pText'), html, () => promptEl.classList.remove('typing')); }
    document.body.classList.add('carded'); document.body.classList.toggle('boarded', !!it.screen);
    promptEl.classList.add('on'); document.body.style.setProperty('--ph', promptEl.offsetHeight + 'px');
  }
  function act(i) { if (!cur || mapOn || riding) return; const a = cur.actions && cur.actions[i]; if (!a) return; a.run(); renderPrompt(); }
  const plateOf = it => it && it.place && it.place.kind !== 'library' && built[it.place.id] ? built[it.place.id].lb : null;
  function setCur(it) {
    if (cur && cur.focus) cur.focus(false);
    const was = plateOf(cur), now = plateOf(it);
    if (was && was !== now) was.visible = true;
    if (now) now.visible = false;                            // 그 장소 앞에 서 있는 동안은 3D 이름표를 걷음 (카드에 이름이 있고, 뒤의 칠판을 가리지 않게)
    cur = it;
    if (it && it.focus) it.focus(true);
    if (it && started()) SFX.play(it.npc ? 'talk' : 'open');
    if (it && it.npc && started() && !seat) { wave = 1.2; if (it.who) { it.who.wave = 1.5; emote(it.who, 'smile', 1.5); } }      // 주민을 만나면 서로 손을 흔듦
    renderPrompt();
    if (!it || !it.npc || it !== justAsked) justAsked = null;
  }

  /* ── 화면 위 이름표 (3D 속 자리에 또렷한 글자를 띄움) ── */
  /* 앉아서 가만히 있으면 머리 위로 떠오르는 생각 풍선 (수학 기호를 하나씩 떠올림) */
  const MUSE = ['π', '∑', '√2', 'x²', '∞', '∫', 'sin θ', 'a² + b² = c²', 'y = ax + b', '1/2 + 1/3', 'n!', 'log₂ 8', '△ABC', 'f(x)', '3.14…', 'ₙCᵣ', '2ⁿ', '?', '!'];
  const think = tag(['π'], '#fffaf0'); think.userData.cls = 'think'; think.visible = false; scene.add(think);
  const layer = $('labels'), tags = [];
  scene.traverse(o => {
    const h = o.userData.html; if (!h) return;
    const el = document.createElement('div');
    if (h.kind === 'plate') { el.className = 'wl plate'; el.style.setProperty('--c', h.color); el.innerHTML = '<i></i><span>' + (h.sub ? '<small>' + esc(h.sub) + '</small>' : '') + '<b>' + esc(h.title) + '</b></span>'; }
    else if (o.userData.cls) { el.className = 'wl tag ' + o.userData.cls; el.style.setProperty('--c', h.color); el.innerHTML = h.lines.map(esc).join('<br>'); }
    else if (o.userData.isl) {                              // 섬 이름표: 좁은 화면의 지도에서는 작은 줄(과목 묶음 · 준비 중)을 감춤
      el.className = 'wl tag isl'; el.style.setProperty('--c', h.color);
      el.innerHTML = h.lines.map((l, k) => h.lines.length > 1 && (k === 0) === (o.userData.isl === 1) ? '<small>' + esc(l) + '</small>' : '<b>' + esc(l) + '</b>').join('');
    }
    else { el.className = 'wl tag'; el.style.setProperty('--c', h.color); el.innerHTML = h.lines.map(esc).join('<br>'); }
    if (o.userData.go) { el.dataset.go = o.userData.go; el.title = h.title; }        // 지도에서 누르면 그 장소로 감
    if (o.userData.islId) el.dataset.isl = o.userData.islId;                         // 지도에서 누르면 그 섬을 크게
    el.style.display = 'none'; layer.appendChild(el);
    tags.push({ o, el, on: false, off: 0, offx: 0, x: 0, y: 0, pri: !!o.userData.pri, mapOnly: !!o.userData.mapOnly, wide: !!o.userData.wide, place: o.userData.place });
  });
  function refreshPlates() { for (const t of tags) if (t.place) { t.el.classList.toggle('todo', !UI.stamped(t.place)); t.el.classList.toggle('got', UI.stamped(t.place)); } }
  refreshPlates();
  const thinkT = tags.find(t => t.o === think);
  {                                                         // 생각 풍선 그림: 몽글몽글한 구름과 동그라미를 도트로 찍어서 만듦 (가장자리 무늬는 너비에 맞춰 되풀이됨)
    const px = (n, inside) => { const c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d');
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const f = inside(x + .5, y + .5), e = f || [[-1, 0], [1, 0], [0, -1], [0, 1]].some(d => inside(x + .5 + d[0], y + .5 + d[1])); if (e) { q.fillStyle = f ? '#fffaf0' : '#211d2b'; q.fillRect(x, y, 1, 1); } }
      return 'url(' + c.toDataURL() + ')'; };
    const puffs = [[5.5, 5.5, 4.4], [18.5, 5.5, 4.4], [5.5, 18.5, 4.4], [18.5, 18.5, 4.4], [12, 4.6, 3.9], [12, 19.4, 3.9], [4.6, 12, 3.9], [19.4, 12, 3.9]];
    thinkT.el.style.setProperty('--cloud', px(24, (x, y) => (x > 4 && x < 20 && y > 4 && y < 20) || puffs.some(p => Math.hypot(x - p[0], y - p[1]) < p[2])));
    thinkT.el.style.setProperty('--dot', px(5, (x, y) => Math.hypot(x - 2.5, y - 2.5) < 1.9));
  }
  /* ── 감정 말풍선: 머리 옆에 잠깐 뜨는 도트 그림 (하트·땀·?·…·방긋·zZ·!·♪·반짝). emote(누구, 무엇, 몇 초) — 누구가 null 이면 주인공 ── */
  const EMO = (() => {
    const KEY = { '#': '#211d2b', o: '#fffaf0', g: '#cfc8d6', r: '#ef4a5c', w: '#ffffff', b: '#2f8fe8', p: '#ffb3c4', y: '#ffd23e', Y: '#ff9a1f' };
    const BUB = ['....#######....', '..##ooooooo##..', '.#ooooooooooo#.', '#ooooooooooooo#', '#ooooooooooooo#', '#ooooooooooooo#', '#ooooooooooooo#', '#ooooooooooooo#', '#oooooooooooog#', '.#oooooooooog#.', '..##oooooog##..', '....##ooo##....', '......#og#.....', '......#o#......', '.......#.......'];
    const ICON = {
      heart: ['.rr.rr.', 'rrrrrwr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'],
      drop: ['..b..', '..b..', '.bbb.', '.bbb.', 'bbbbb', 'bwbbb', '.bbb.'],
      ask: ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
      dots: ['##.##.##', '##.##.##'],
      smile: ['.#...#.', '.#...#.', 'p.....p', '#.....#', '.#####.'],
      zz: ['####...', '..#....', '.#.....', '####...', '...###.', '....#..', '...###.'],
      bang: ['##', '##', '##', '##', '..', '##', '##'],
      note: ['...###', '...#.#', '...#..', '...#..', '.###..', '####..', '.##...'],
      spark: ['...y...', '...y...', '..yYy..', 'yyYwYyy', '..yYy..', '...y...', '...y...']
    };
    const out = {};
    for (const k in ICON) {
      const c = document.createElement('canvas'); c.width = c.height = 15; const q = c.getContext('2d'), ic = ICON[k];
      const put = (rows, x0, y0) => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (KEY[ch]) { q.fillStyle = KEY[ch]; q.fillRect(x0 + x, y0 + y, 1, 1); } }));
      put(BUB, 0, 0); put(ic, 7 - Math.floor(ic[0].length / 2), Math.floor(6 - ic.length / 2));
      out[k] = 'url(' + c.toDataURL() + ')';
    }
    return out;
  })();
  const emos = [], HAPPY = new Set(['heart', 'smile', 'note', 'spark']), WIDE = new Set(['bang', 'ask']);
  function emote(who, kind, dur = 1.5) {
    if (!EMO[kind]) return;
    let m = emos.find(e => e.who === who);
    if (!m) { const el = document.createElement('div'); el.className = 'wl emo'; el.style.display = 'none'; el.innerHTML = '<i></i>'; layer.appendChild(el); m = { who, el, t: 0, kind: '', on: false }; emos.push(m); }
    m.kind = kind; m.t = dur;
    const i = m.el.firstChild; i.style.backgroundImage = EMO[kind]; i.style.width = i.style.height = 15 * Math.min(PX, 4) + 'px';
    i.style.animation = 'none'; void i.offsetWidth; i.style.animation = '';
  }
  const face = who => { const m = emos.find(e => e.who === who && e.t > 0); return !m ? 0 : HAPPY.has(m.kind) ? 1 : WIDE.has(m.kind) ? 2 : 0; };   // 1 = 웃는 눈, 2 = 놀란 눈
  UI.onEmote = k => emote(null, k, 2.2);
  let laid = false;
  function drawTags(e) {
    const L = -PX + tx, Tp = -PX + ty, Wd = RW * PX, Hd = RH * PX, big = e > .5;
    for (const t of tags) {
      let vis = big ? (t.pri || t.mapOnly) && !(t.wide && innerWidth < innerHeight * .8) : !t.mapOnly;
      for (let o = t.o; vis && o; o = o.parent) if (!o.visible) vis = false;
      if (vis) {
        t.o.getWorldPosition(tmp).project(camera);
        t.x = L + (tmp.x * .5 + .5) * Wd; t.y = Tp + (.5 - tmp.y * .5) * Hd;
        vis = t.x > -90 && t.x < innerWidth + 90 && t.y > -10 && t.y < innerHeight + 70;
      }
      if (vis !== t.on) { t.on = vis; t.el.style.display = vis ? '' : 'none'; }
    }
    if (e > .97 && !laid) {                               // 지도에서는 이름표가 겹치지 않게 위아래로 밀어 놓음
      laid = true;
      const R = tags.filter(t => t.on).map(t => { const w = t.el.offsetWidth / 2 + 3; return { t, x: Math.max(w + 2, Math.min(innerWidth - w - 2, t.x)), y: t.y, w, h: t.el.offsetHeight + 3 }; });   // 화면 밖으로 나가는 이름표는 안으로
      for (let n = 0; n < 60; n++) {
        let any = false;
        for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
          const a = R[i], b = R[j], ox = a.w + b.w - Math.abs(a.x - b.x), oy = Math.min(a.y, b.y) - Math.max(a.y - a.h, b.y - b.h);
          if (ox <= 0 || oy <= 0) continue;
          any = true;
          const dir = a.y < b.y ? -1 : 1, wa = a.t.pri === b.t.pri ? .5 : a.t.pri ? .15 : .85;
          a.y += dir * (oy + 1) * wa; b.y -= dir * (oy + 1) * (1 - wa);
        }
        if (!any) break;
      }
      for (const r of R) { r.t.off = r.y - r.t.y; r.t.offx = r.x - r.t.x; }
    }
    if (e < .5 && laid) { laid = false; for (const t of tags) t.off = t.offx = 0; }
    for (const m of emos) {
      const on = m.t > 0 && !big;
      if (on) { const w = m.who; tmp.set(w ? w.x : pl.x, w ? 3.2 : pl.y + 3.3, w ? w.z : pl.z).project(camera); m.el.style.transform = `translate(${Math.round(L + (tmp.x * .5 + .5) * Wd + 9 * PX)}px,${Math.round(Tp + (.5 - tmp.y * .5) * Hd)}px) translate(-50%,-100%)`; }
      if (on !== m.on) { m.on = on; m.el.style.display = on ? '' : 'none'; }
    }
    for (const t of tags) if (t.on) t.el.style.transform = `translate(${Math.round(t.x + (laid ? t.offx : 0))}px,${Math.round(t.y + (laid ? t.off : 0))}px) translate(-50%,-100%)`;
  }

  /* ── 지도 ── */
  const bb = [...ISL.map(i => [i.x, i.z, i.r]), ...W.places.map(p => [p.at[0], p.at[1], 8])]          // 섬과, 바다 위 장소(수족관 부두)까지 들어오게
    .reduce((b, [x, z, r]) => [Math.min(b[0], x - r), Math.max(b[1], x + r), Math.min(b[2], z - r), Math.max(b[3], z + r)], [1e9, -1e9, 1e9, -1e9]);
  bb[2] -= 10;                                             // 지도 위쪽(북쪽)에는 단추와 이름표가 놓일 자리를 더 둠
  bb[3] += 16;                                            // 아래쪽에는 안내 띠가 덮는 만큼
  const MC = [(bb[0] + bb[1]) / 2, (bb[2] + bb[3]) / 2], HX = (bb[1] - bb[0]) / 2 + 9, HZ = (bb[3] - bb[2]) / 2 + 9, MAP_PITCH = 1.12;
  let linksOn = false;
  function setLinks(on) { linksOn = on; $('linkBtn').setAttribute('aria-pressed', String(on)); laid = false; for (const t of tags) t.off = t.offx = 0; }
  /* 지도 확대·옮기기: mapZ 배(1 = 섬 전체), pan = 가운데에서 옮긴 만큼(땅 칸). 끝 T 는 가려는 값, 화면은 부드럽게 따라감 */
  let mapZ = 1, mapZT = 1, far = true;
  const pan = [0, 0], panT = [0, 0], ZMAX = 4, FAR_Z = 1.45;
  const mapBase = () => Math.max(2 * HZ * Math.sin(MAP_PITCH) + 26, 2 * HX / (innerWidth / innerHeight));     // 섬 전체가 들어오는 화면 높이
  function clampPan() {
    const vh = mapBase() / mapZT, hx = Math.max(0, HX - vh * innerWidth / innerHeight / 2), hz = Math.max(0, HZ - vh / 2 / Math.sin(MAP_PITCH));
    panT[0] = clamp(panT[0], -hx, hx); panT[1] = clamp(panT[1], -hz, hz);
  }
  function zoomMap(z, at) {                               // at: 그 자리가 화면에서 움직이지 않게 확대 (없으면 가운데)
    const z1 = clamp(z, 1, ZMAX), f = z1 / mapZT;
    if (at) { const cx = MC[0] + panT[0], cz = MC[1] + panT[1]; panT[0] = at[0] - (at[0] - cx) / f - MC[0]; panT[1] = at[1] - (at[1] - cz) / f - MC[1]; }
    mapZT = z1; clampPan();
  }
  function focusIsland(id) { const i = isl(id); if (!i) return; mapZT = Math.max(mapZT, 2.6); panT[0] = i.x - MC[0]; panT[1] = i.z - MC[1]; clampPan(); SFX.play('click'); }
  const tagAt = (cx, cy) => {                             // 지도에서 누른 자리에 있는 이름표 (장소 먼저)
    let hit = null;
    for (const t of tags) {
      if (!t.on || !(t.el.dataset.go || t.el.dataset.isl)) continue;
      const r = t.el.getBoundingClientRect();
      if (cx >= r.left - 3 && cx <= r.right + 3 && cy >= r.top - 3 && cy <= r.bottom + 3 && (!hit || (t.el.dataset.go && !hit.dataset.go))) hit = t.el;
    }
    return hit;
  };
  function setMap(on) {
    if (on !== mapOn) SFX.play('map');
    if (on && !mapOn) { mapZ = mapZT = 1; pan[0] = pan[1] = panT[0] = panT[1] = 0; laid = false; }
    mapOn = on; $('mapBtn').setAttribute('aria-pressed', String(on)); $('mapNote').hidden = !on; document.body.classList.toggle('mapping', on);
    target = null; marker.visible = false; shadowBox(on ? Math.max(130, HX + 20, HZ + 20) : 40);
    renderPrompt();
  }
  function travel(id) {
    const q = built[id]; if (!q) return;
    stopRide(true); seat = null; pl.y = 0; setMap(false); bridged = false;
    const dx = q.entry[0] - q.p.at[0], dz = q.entry[1] - q.p.at[1];
    pl.x = q.entry[0]; pl.z = q.entry[1]; pl.heading = Math.atan2(-dx, -dz); cam.yaw = Math.atan2(dx, dz); look.set(pl.x, 1.2, pl.z);
    canvas.focus();
  }
  $('sitBtn').addEventListener('click', () => { if (started() && !mapOn) { if (skyOn) skyRest(); else sitHere(); } canvas.focus(); });
  $('waveBtn').addEventListener('click', () => { doWave(); canvas.focus(); });
  $('snapBtn').addEventListener('click', () => { snap(); canvas.focus(); });

  /* 작은 지도 */
  const mini = $('mini'), mg = mini.getContext('2d'), MW = 128, MH = Math.round(MW * HZ / HX);
  mini.width = MW; mini.height = MH;
  const mx = x => (x - (MC[0] - HX)) / (2 * HX) * MW, mz = z => (z - (MC[1] - HZ)) / (2 * HZ) * MH;
  const miniBase = document.createElement('canvas'); miniBase.width = MW; miniBase.height = MH;
  {
    const g = miniBase.getContext('2d'); g.fillStyle = '#4a9bb5'; g.fillRect(0, 0, MW, MH);
    const poly = (i, rf, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k <= 48; k++) { const a = k / 48 * TAU, r = rf(a); g.lineTo(mx(i.x + Math.cos(a) * r), mz(i.z + Math.sin(a) * r)); } g.fill(); };
    for (const i of ISL) poly(i, a => i.sR(a) + 1.5, '#8fd0d8');
    for (const i of ISL) poly(i, i.sR, '#e6d6a4');
    g.strokeStyle = '#a8763f'; g.lineWidth = 2; for (const b of BR) { g.beginPath(); g.moveTo(mx(b.p0[0]), mz(b.p0[1])); g.lineTo(mx(b.p1[0]), mz(b.p1[1])); g.stroke(); }
    for (const i of ISL) poly(i, i.gR, i.T.grass);
    g.strokeStyle = '#d3c3a2'; g.lineWidth = 1.6; for (const [a, b] of SEGS) { g.beginPath(); g.moveTo(mx(a[0]), mz(a[1])); g.lineTo(mx(b[0]), mz(b[1])); g.stroke(); }
    g.fillStyle = '#d3c3a2'; g.beginPath(); g.arc(mx(HOME.x), mz(HOME.z), 11 / (2 * HX) * MW, 0, TAU); g.fill();
  }
  let quest = null, time = 0;
  function drawMini() {
    mg.drawImage(miniBase, 0, 0);
    for (const id in built) {
      const q = built[id], x = Math.round(mx(q.p.at[0])), y = Math.round(mz(q.p.at[1])), got = UI.stamped(id);
      mg.fillStyle = '#54382f'; mg.fillRect(x - 3, y - 3, 6, 6); mg.fillStyle = got ? '#ffd84a' : q.p.color; mg.fillRect(x - 2, y - 2, 4, 4);
      if (quest === q && time % .8 < .4) { mg.strokeStyle = '#ffffff'; mg.lineWidth = 1; mg.strokeRect(x - 4.5, y - 4.5, 9, 9); }
    }
    const x = Math.round(mx(pl.x)), y = Math.round(mz(pl.z));
    mg.fillStyle = '#54382f'; mg.fillRect(x - 2, y - 2, 5, 5); mg.fillStyle = '#ffffff'; mg.fillRect(x - 1, y - 1, 3, 3);
    mg.fillStyle = '#d1493f'; mg.fillRect(x, y, 1, 1); mg.fillRect(x + Math.round(Math.sin(pl.heading) * 3), y + Math.round(Math.cos(pl.heading) * 3), 1, 1);
  }
  /* 지금 있는 섬과 다음 목표 (아직 도장을 받지 않은 가장 가까운 장소) */
  let lastIsl = null, insideNow = false, bridged = false;      // bridged: 다리를 걸어서 지나는 중
  function hud() {
    const i = islandAt(pl.x, pl.z);
    $('zone').textContent = moodNow ? moodNow.name : i ? i.name : '다리 위';
    if (moodNow) { SFX.theme(moodNow.music); if (lastIsl !== moodNow.name && started()) { UI.banner(moodNow.name, moodNow.sub); lastIsl = moodNow.name; } }
    else if (insideNow || i) SFX.theme(insideNow ? 'library' : i.music || i.theme);      // 섬마다, 도서관 안에서는 또 다른 배경음 (다리 위에서는 치던 곡 그대로)
    if (!i && !moodNow) bridged = true;
    if (i && i !== lastIsl && started()) {
      if (lastIsl && bridged && todName === 'night') UI.did('night');
      bridged = false;
      const here = W.places.filter(p => UI.hasQuiz(p) && islandAt(p.at[0], p.at[1]) === i);
      UI.banner(i.name, i === HOME ? SE.name + ' · 여행이 시작되는 곳' : here.length ? '도장 ' + here.filter(p => UI.stamped(p.id)).length + ' / ' + here.length : i === HOME ? '여행이 시작되는 곳' : '곧 새 체험이 생겨요');
      lastIsl = i;
    }
    for (const it of items) if (it.quest) it.quest();
    quest = null; let bd = 1e9;
    for (const id in built) { const q = built[id]; if (!UI.hasQuiz(q.p) || UI.stamped(id)) continue; const d = Math.hypot(q.entry[0] - pl.x, q.entry[1] - pl.z); if (d < bd) { bd = d; quest = q; } }
    const el = $('quest');
    if (!quest) { el.classList.add('clear'); $('qName').textContent = '도장을 모두 모았어요!'; $('qDist').textContent = ''; return; }
    el.classList.remove('clear');
    const dx = quest.entry[0] - pl.x, dz = quest.entry[1] - pl.z, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    $('qName').textContent = quest.p.name; $('qDist').textContent = bd < 6 ? '도착' : Math.round(bd) + 'm';
    $('qArrow').style.transform = 'rotate(' + (Math.round(Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz) / (Math.PI / 4)) * 45) + 'deg)';
  }
  UI.onStamp = () => { renderPrompt(); refreshPlates(); if (sky) { sky.refresh(); const s = sky.sel; if (s) sky.spark(s.p.sx, s.p.sy, 26, ['#ffd84a', '#fff6d8', '#ef7f74', '#8cd0a0']); } };

  /* ── 조작 ── */
  let sky = null, skyOn = true, stageId = null, stageAt = null, dived = null;      // skyOn: 하늘 지도를 보는 중 (아니면 3D 체험장)
  /* 체험물 전체가 화면의 빈 자리(위쪽 단추와 아래쪽 대화창 사이)에 들어오는 자리와 크기 */
  let shotOn = false; const shotBox = new THREE.Box3(), shotC = V(0, 0, 0);
  function stageShot() {
    const q = stageId && built[stageId]; if (!q || Math.hypot(pl.x - q.entry[0], pl.z - q.entry[1]) > 1.2) return null;
    if (!q.box) { q.b.group.updateMatrixWorld(true); q.box = new THREE.Box3().setFromObject(q.b.group); q.box.expandByPoint(tmp.set(q.entry[0], 0, q.entry[1])); }
    shotBox.copy(q.box); shotBox.min.y = Math.max(0, shotBox.min.y); if (shotBox.max.x - shotBox.min.x > 60 || shotBox.max.z - shotBox.min.z > 60) return null;
    const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const x of [shotBox.min.x, shotBox.max.x]) for (const y of [shotBox.min.y, shotBox.max.y]) for (const z of [shotBox.min.z, shotBox.max.z]) { const a = x * cy - z * sy, b = -x * sy * sp + y * cp - z * cy * sp; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const top = innerWidth < 700 ? .2 : .11, bot = cur && !watching ? Math.min(.62, (promptEl.offsetHeight + 26) / innerHeight) : .06, room = Math.max(.24, 1 - top - bot);
    shotBox.getCenter(shotC); const mid = -shotC.x * sy * sp + shotC.y * cp - shotC.z * cy * sp; shotC.y += ((b0 + b1) / 2 - mid) / cp;
    return { c: shotC, vh: clamp(Math.max((b1 - b0) / room, (a1 - a0) / (innerWidth / innerHeight) * 1.06), 16, 72), rise: .5 - (top + room / 2) };
  }
  const cam = { yaw: 0, pitch: .92, dist: 14 }, look = V(pl.x, 1.2, pl.z);
  let vhNow = cam.dist * 1.25;
  const keys = new Set();
  /* 휴대폰: 엄지로 미는 조이스틱 (화면 왼쪽 아래). 땅을 눌러 걷기와 함께 쓸 수 있음 */
  const stick = { x: 0, y: 0, id: null, cx: 0, cy: 0, go: false, dx: 0, dy: 0, full: 0 }, stickEl = $('stick'), stickOn = () => Math.hypot(stick.x, stick.y) > .2;
  /* 살짝 밀면 천천히, 끝까지 밀면 제 빠르기로, 끝까지 밀고 있으면 조금 더 빨리. 방향은 손가락의 떨림을 걸러 부드럽게 */
  const PACE = { slow: .44, mid: .62, fast: .92 }, PKEY = 'math-world-pace'; let paceName = 'mid';
  function stickGo(dt) {
    const m = Math.hypot(stick.x, stick.y), t = clamp((m - .2) / .65, 0, 1), k = stick.go ? 1 - Math.exp(-dt * 13) : 1; stick.go = true;
    stick.dx = lerp(stick.dx, stick.x / m, k); stick.dy = lerp(stick.dy, stick.y / m, k); if (Math.hypot(stick.dx, stick.dy) < .05) { stick.dx = stick.x / m; stick.dy = stick.y / m; }
    stick.full = m > .92 ? stick.full + dt : 0;
    return PACE[paceName] * (innerWidth < 700 ? 1 : 1.3) * lerp(.36, 1, t * t) * lerp(1, 1.3, clamp((stick.full - 1) / 1.2, 0, 1));
  }
  if (stickEl) {
    stickEl.hidden = !coarse;
    const knob = stickEl.firstElementChild, SR = 42;
    const put = e => { let dx = e.clientX - stick.cx, dy = e.clientY - stick.cy; const d = Math.hypot(dx, dy); if (d > SR) { dx *= SR / d; dy *= SR / d; } stick.x = dx / SR; stick.y = dy / SR; knob.style.transform = `translate(${Math.round(dx)}px,${Math.round(dy)}px)`; };
    const end = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = stick.full = 0; stick.go = false; knob.style.transform = ''; };
    stickEl.addEventListener('pointerdown', e => {
      if (stick.id != null) return;
      const r = stickEl.getBoundingClientRect(); stick.id = e.pointerId; stick.cx = r.left + r.width / 2; stick.cy = r.top + r.height / 2;      // 누른 순간의 가운데를 기억 (대화창이 떠서 자리가 바뀌어도 방향이 튀지 않게)
      stick.cx += (e.clientX - stick.cx) * .5; stick.cy += (e.clientY - stick.cy) * .5;      // 가운데를 비껴 눌러도 갑자기 뛰어나가지 않게, 누른 쪽으로 반쯤 옮김
      try { stickEl.setPointerCapture(e.pointerId); } catch (err) {}
      put(e); e.preventDefault(); 
    });
    stickEl.addEventListener('pointermove', e => { if (e.pointerId === stick.id) put(e); });
    stickEl.addEventListener('pointerup', end); stickEl.addEventListener('pointercancel', end);
  }
  const typing = () => UI.viewerOpen() || UI.labOpen() || UI.quizOpen() || UI.certOpen() || UI.bagOpen() || UI.teachOpen() || UI.photoOpen() || !started();
  addEventListener('keydown', e => {
    if (typing() || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase(), onStage = document.activeElement === canvas || document.activeElement === document.body || document.activeElement === $('sky');
    if (k.startsWith('arrow') || k === ' ') { if (!onStage) return; e.preventDefault(); }
    keys.add(k); 
    if ((k === 'e' || (k === 'enter' && onStage)) && !e.repeat) { if (skyOn && !cur) { openNear(); return; } if (cur) optRun(); return; }
    if (skyOn && cur && opts.length && (k === 'arrowup' || k === 'arrowdown' || k === 'w' || k === 's')) { keys.delete(k); if (!UI.typeEnd()) { optI = (optI + (k === 'arrowup' || k === 'w' ? -1 : 1) + opts.length) % opts.length; optShow(); SFX.play('click'); } return; }
    if (k === 'b' && !e.repeat) { UI.bag(); return; }
    if (skyOn) { if (k === ' ') { if (cur) { if (!e.repeat) optRun(); } else openNear(); } skyKey(k, e.repeat); return; }
    if (k === ' ' && pl.y === 0 && !mapOn && !riding && !seat) { pl.vy = 8.5; SFX.play('jump'); }
    if (k === 'z' && !e.repeat && !mapOn) sitHere();
    if (k === 'x' && !e.repeat) doWave();
    if (k === 'p' && !e.repeat) snap();
    if (k === 'r' && !e.repeat && cur && cur.actions && !mapOn) { const i = cur.actions.findIndex(a => a.key === 'R'); if (i > 0) act(i); }
    if (k === 'q' && !e.repeat && !mapOn && !riding && cur && cur.place && cur.quiz) UI.quiz(cur.place.id);
    if (k === 'm' && !e.repeat) goSky();
    if (k === 'escape' && bigOn()) closeBig(); else if (k === 'escape' && !e.repeat) goSky();
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(V(0, 1, 0), 0), hitV = V(0, 0, 0);
  const aim = (cx, cy) => { const r = canvas.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); };
  const pickItem = () => { const hit = ray.intersectObjects(pickRoots, true)[0]; if (!hit) return null; let o = hit.object; while (o) { if (o.userData.item) return o.userData.item; o = o.parent; } return null; };
  const nearPlace = (x, z, max) => { let best = null, bd = max; for (const id in built) { const q = built[id], d = Math.hypot(q.p.at[0] - x, q.p.at[1] - z); if (d < bd) { bd = d; best = q; } } return best; };
  function click(cx, cy) {
    if (!started()) return;
    aim(cx, cy);
    if (riding && !mapOn) return;
    if (mapOn) {
      const el = tagAt(cx, cy);
      if (el) { if (el.dataset.go) travel(el.dataset.go); else focusIsland(el.dataset.isl); return; }
      if (ray.ray.intersectPlane(ground, hitV)) { const q = nearPlace(hitV.x, hitV.z, mapZ < FAR_Z ? 16 : 9); if (q) travel(q.p.id); }
      return;
    }
    
    const it = pickItem();
    if (it) { target = { x: it.x, z: it.z, it }; }
    else if (ray.ray.intersectPlane(ground, hitV)) { const w = clampWalk(hitV.x, hitV.z); target = { x: w[0], z: w[1], it: null }; }
    else return;
    stuck = 0; marker.position.set(target.x, .14, target.z); marker.visible = !target.it;
  }
  const ptr = new Map(), SLOP = e => e.pointerType === 'mouse' ? 6 : 14; let dragDist = 0, px0 = 0, py0 = 0, pinch0 = 0, dist0 = 0, z0 = 1, hoverT = 0;
  const pinch = () => { const [a, b] = [...ptr.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  const groundAt = (cx, cy) => { aim(cx, cy); return ray.ray.intersectPlane(ground, hitV) ? [hitV.x, hitV.z] : null; };
  canvas.addEventListener('pointerdown', e => {
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) { dragDist = 0; px0 = e.clientX; py0 = e.clientY; } else if (ptr.size === 2) { pinch0 = pinch(); dist0 = cam.dist; z0 = mapZT; dragDist = 99; }
    canvas.focus();
  });
  canvas.addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId);
    if (!p) {                                           // 그냥 올려 둔 마우스: 누를 수 있는 곳이면 손가락 모양
      const now = performance.now(); if (now - hoverT < 90 || !started()) return; hoverT = now;
      aim(e.clientX, e.clientY);
      canvas.classList.toggle('hot', mapOn ? !!(tagAt(e.clientX, e.clientY) || (ray.ray.intersectPlane(ground, hitV) && nearPlace(hitV.x, hitV.z, mapZ < FAR_Z ? 16 : 9))) : !!pickItem());
      return;
    }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (ptr.size === 1) {
      const was = dragDist > SLOP(e), g = e.pointerType === 'mouse' ? 1 : .62; dragDist = Math.max(dragDist, Math.hypot(e.clientX - px0, e.clientY - py0)); if (!was) return;      // 손가락이 조금 떨리는 것은 끌기로 보지 않음
      if (!mapOn) { cam.yaw -= dx * .006 * g; cam.pitch = clamp(cam.pitch + dy * .004 * g, .6, 1.3); canvas.classList.add('drag'); }
      else if (mapZT > 1.01) {                                // 지도: 끌어서 옮기기 (확대했을 때만)
        const wpp = mapBase() / mapZ / innerHeight;
        panT[0] -= dx * wpp; panT[1] -= dy * wpp / Math.sin(MAP_PITCH); clampPan(); pan[0] = panT[0]; pan[1] = panT[1]; canvas.classList.add('drag');
      }
    } else if (ptr.size === 2) {
      if (mapOn) { const [a, b] = [...ptr.values()]; zoomMap(z0 * pinch() / pinch0, groundAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)); }
      else cam.dist = clamp(dist0 * pinch0 / pinch(), 8, 40);
    }
  });
  const lift = e => {
    if (!ptr.has(e.pointerId)) return;
    const single = ptr.size === 1; ptr.delete(e.pointerId); canvas.classList.remove('drag');
    if (single && dragDist <= SLOP(e) && e.type === 'pointerup') click(px0, py0);
  };
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    if (mapOn) zoomMap(mapZT * Math.exp(-e.deltaY * .0015), groundAt(e.clientX, e.clientY));
    else cam.dist = clamp(cam.dist * Math.exp(e.deltaY * .0012), 8, 40);
  }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('resize', () => { resize(); laid = false; }); resize();

  /* ── 매 순간 ── */
  const SPEED = 9.5, tgt = V(0, 0, 0), right = V(0, 0, 0), upv = V(0, 0, 0), one = V(1, 1, 1), zeroM = new THREE.Matrix4().makeScale(0, 0, 0), mapC = V(MC[0], 0, MC[1]);
  let door = null, doorT = 0;
  /* ── 계절 따라 흩날리는 것: 봄 꽃잎 · 가을 낙엽 · 겨울 눈 ── */
  const falling = SE.fall && !matchMedia('(prefers-reduced-motion: reduce)').matches ? (() => {
    const N = coarse ? 70 : 130, BW = 56, BH = 20, BD = 42, snow = SN === 'winter';
    const im = new THREE.InstancedMesh(snow ? new THREE.BoxGeometry(.17, .17, .17) : new THREE.BoxGeometry(.26, .04, .17), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }), N);
    im.frustumCulled = false; im.renderOrder = 6; scene.add(im);
    const fs = [], eu = new THREE.Euler(), wrap = (v, c, w) => c + ((((v - c + w / 2) % w) + w) % w) - w / 2;
    for (let k = 0; k < N; k++) { fs.push({ x: Math.random() * BW, y: Math.random() * BH, z: Math.random() * BD, v: (snow ? 1.7 : 1.1) + Math.random() * 1.2, ph: Math.random() * TAU }); im.setColorAt(k, col.set(SE.fall[k % SE.fall.length])); }
    return (dt, show) => {
      im.visible = show; if (!show) return;
      fs.forEach((f, k) => {
        f.y -= f.v * dt; if (f.y < 0) f.y += BH;
        f.x += (Math.sin(time * .9 + f.ph) * .9 + .5) * dt; f.z += Math.cos(time * .7 + f.ph) * .4 * dt;
        if (snow) quat.identity(); else quat.setFromEuler(eu.set(time * 1.7 + f.ph, f.ph, time * 1.1 + f.ph * 2));
        m4.compose(tmp.set(wrap(f.x, look.x, BW), f.y, wrap(f.z, look.z, BD)), quat, one); im.setMatrixAt(k, m4);
      });
      im.instanceMatrix.needsUpdate = true;
    };
  })() : null;
  /* ── 비 (겨울에는 함박눈): 날씨 단추로 켬. 비 오는 동안에는 우산을 씀 ── */
  const wet = !matchMedia('(prefers-reduced-motion: reduce)').matches ? (() => {
    const tall = innerWidth < innerHeight, N = coarse ? 120 : 190, BW = tall ? 28 : 50, BH = 24, BD = tall ? 44 : 36, snowy = SN === 'winter';      // 세로 화면(휴대폰)에서는 좁고 깊은 상자에 모아서 내림
    const im = new THREE.InstancedMesh(snowy ? new THREE.BoxGeometry(.22, .22, .22) : new THREE.BoxGeometry(.06, 1.1, .06), new THREE.MeshBasicMaterial({ color: snowy ? '#ffffff' : '#cfe4ff', transparent: true, opacity: snowy ? .95 : .75, depthWrite: false }), N);
    im.frustumCulled = false; im.renderOrder = 6; im.visible = false; scene.add(im);
    const fs = [], wrap = (v, c, w) => c + ((((v - c + w / 2) % w) + w) % w) - w / 2, tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, snowy ? 0 : .13));
    for (let k = 0; k < N; k++) fs.push({ x: Math.random() * BW, y: Math.random() * BH, z: Math.random() * BD, v: snowy ? 3.2 + Math.random() * 2 : 24 + Math.random() * 9, ph: Math.random() * TAU });
    return (dt, amount) => {
      im.visible = amount > .03; if (!im.visible) return;
      const n = Math.ceil(N * amount);
      fs.forEach((f, k) => {
        if (k >= n) { im.setMatrixAt(k, zeroM); return; }
        f.y -= f.v * dt; if (f.y < 0) f.y += BH;
        f.x += (snowy ? Math.sin(time * 1.1 + f.ph) * 1.4 + .8 : 3.4) * dt;
        m4.compose(tmp.set(wrap(f.x, look.x, BW), f.y, wrap(f.z, look.z, BD)), tilt, one); im.setMatrixAt(k, m4);
      });
      im.instanceMatrix.needsUpdate = true;
    };
  })() : null;
  const umb = new THREE.Group(); umb.visible = false; scene.add(umb);
  { const ug = new THREE.Group(); ug.position.set(.55, 1.4, 0); ug.rotation.x = -.4; umb.add(ug);      // 어깨에 걸치듯 뒤로 기울여서, 위에서 내려다봐도 얼굴이 가리지 않게
    ug.add(Cyl(.045, .045, 3, '#6b4a2f', 0, 0, 0, 6), mesh(new THREE.ConeGeometry(1.15, .55, 8), '#d1493f', 0, 3.2, 0), Cyl(1.17, 1.17, .07, '#f4efe2', 0, 2.9, 0, 8), S(.09, '#f4efe2', 0, 3.52, 0)); }
  let muse = 0, museN = -1;
  let idle = 0, hold = 0, hudT = 0, miniT = 0, hopN = 0, seaT = 0, rise = 0;
  function update(dt) {
    time += dt;
    let vx = 0, vz = 0, lean = 0, sit = 0;
    if (riding) {                                             // 미끄럼틀을 타는 중: 자리는 체험물이 정해 줌
      const r = riding; r.t += dt;
      const q = r.at(Math.min(r.t, r.dur)), w = r.world(q[0], q[2]);
      if (!r.t0) { r.t0 = 1; if (!r.walk) SFX.play('jump'); }
      if (r.walk) {                                           // 계단처럼 걸어서 가는 길: 다리를 움직이고, 멀리 건너뛰면(화면이 닫힌 틈) 카메라도 바로 옮김
        const d = Math.hypot(w[0] - pl.x, w[1] - pl.z);
        if (d > 30) { look.set(w[0], 1.2 + q[1], w[1]); cam.yaw = r.rot; } else pl.phase += Math.hypot(d, q[1] - pl.y) * 1.7 * (r.pace || 1);
        pl.x = w[0]; pl.z = w[1]; pl.y = q[1]; pl.moving = Math.min(1, pl.moving + dt * 8);
      } else { pl.x = w[0]; pl.z = w[1]; pl.y = Math.max(.001, q[1]); pl.moving = 0; }
      pl.vy = 0; pl.heading = q[3] + r.rot; lean = q[4]; sit = q[5];
      if (sit > .9 && Math.random() < dt * 14) puff(pl.x, pl.y + .15, pl.z, 1, '#fff6d8', .5);
      if (r.t >= r.dur) { stopRide(false); if (!r.walk) { puff(pl.x, .2, pl.z, 6, '#f3e9cf'); SFX.play('land'); emote(null, 'heart', 1.6); } lean = 0; sit = 0; }
    } else if (seat) {                                        // 앉아 있는 중 (벤치·바닥): 걸으려 하면 일어남
      const s = seat, go = !mapOn && started() && (target || stickOn() || ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].some(k => keys.has(k)));
      if (go && s.t > .3) standUp();
      if (doorT > 0) { seat = null; pl.y = 0; }
      else if (s.out == null) {
        s.t += dt; const u = Math.min(1, s.t / .32), e = u * u * (3 - 2 * u);
        pl.x = lerp(s.sx, s.x, e); pl.z = lerp(s.sz, s.z, e); pl.y = s.y * e + Math.sin(Math.PI * u) * (s.y ? .5 : .12); s.k = e;
        let dh = s.h - pl.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); pl.heading += dh * Math.min(1, dt * 14);
      } else {
        s.out += dt / .24; const e = Math.min(1, s.out);
        pl.x = lerp(s.x, s.ox, e); pl.z = lerp(s.z, s.oz, e); pl.y = s.y * (1 - e) + Math.sin(Math.PI * e) * (s.y ? .3 : 0); s.k = 1 - e;
        if (e >= 1) { seat = null; pl.y = 0; pl.vy = 0; renderPrompt(); }
      }
    } else if (doorT > 0 && door) {                                  // 문 안으로 걸어 들어가는 중
      doorT -= dt; const dx = door.p.at[0] - pl.x, dz = door.p.at[1] - pl.z, d = Math.hypot(dx, dz) || 1; vx = dx / d * .42; vz = dz / d * .42;
    } else if (!mapOn && started()) {
      let ix = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
      let iy = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
      let pace = 1; if (!ix && !iy && stickOn() && !typing()) { pace = stickGo(dt); ix = stick.dx; iy = -stick.dy; }
      if (ix || iy) {
        target = null; marker.visible = false;
        const l = Math.hypot(ix, iy) / pace, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
        vx = (rx * ix + fx * iy) / l; vz = (rz * ix + fz * iy) / l;
      } else if (target) {
        const dx = target.x - pl.x, dz = target.z - pl.z, d = Math.hypot(dx, dz), stop = target.it ? (target.it.npc ? 1.8 : Math.min(1.2, target.it.r * .5)) : .35;
        if (d < stop) { pendingAuto = target.it; target = null; marker.visible = false; } else { vx = dx / d; vz = dz / d; }
      }
    }
    if (vx || vz) {
      const mv = Math.hypot(vx, vz); let n = collide(pl.x + vx * SPEED * dt, pl.z + vz * SPEED * dt); n = clampWalk(n[0], n[1]);
      if (!moodNow && (islandAt(n[0], n[1]) || null) !== stageAt) n = [pl.x, pl.z];      // 체험하는 섬 안에서만 움직임 (다른 섬은 하늘 지도에서)
      let moved = Math.hypot(n[0] - pl.x, n[1] - pl.z);
      if (moved < SPEED * dt * .25 * mv && !(target && target.it) && !(doorT > 0)) for (const c of circles) {      // 둥근 것에 정면으로 막히면 옆으로 비켜 돌아감
        const dx = pl.x - c[0], dz = pl.z - c[1], d = Math.hypot(dx, dz) || 1;
        if (d > c[2] + .67 || vx * dx + vz * dz > -.8 * d * mv || (target && Math.hypot(target.x - c[0], target.z - c[1]) < c[2] + .7)) continue;
        const s = (-vx * dz + vz * dx >= 0 ? 1 : -1) * SPEED * dt * .7 * mv / d;
        n = collide(pl.x - dz * s, pl.z + dx * s); n = clampWalk(n[0], n[1]); moved = Math.hypot(n[0] - pl.x, n[1] - pl.z); break;
      }
      pl.x = n[0]; pl.z = n[1];
      let dh = Math.atan2(vx, vz) - pl.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); pl.heading += dh * Math.min(1, dt * 12);
      pl.phase += moved * 1.7; pl.moving = Math.min(1, pl.moving + dt * 8);
      if (target) { stuck = moved < SPEED * dt * .3 ? stuck + dt : 0; if (stuck > .5) { pendingAuto = target.it; target = null; marker.visible = false; } }
    } else {
      pl.moving = Math.max(0, pl.moving - dt * 8);
      if (cur && cur.npc && !mapOn) { let dh = Math.atan2(cur.x - pl.x, cur.z - pl.z) - pl.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); pl.heading += dh * Math.min(1, dt * 6); }      // 주민 앞에 서면 마주 봄
    }
    if (!riding && !seat && (pl.vy || pl.y > 0)) { pl.vy -= 26 * dt; pl.y += pl.vy * dt; if (pl.y <= 0) { pl.y = 0; pl.vy = 0; puff(pl.x, .2, pl.z, 4, '#f3e9cf'); SFX.play('land'); } }

    // 캐릭터: 달릴 때는 깡충깡충 뛰고, 가만히 서 있으면 도토리를 꺼내 갉아 먹음
    const sk = seat ? seat.k : 0, mv = pl.moving, hp = pl.phase, air = pl.y > 0 && !seat && !(riding && riding.walk) ? 1 : 0;
    if (wave > 0) wave -= dt;
    for (const m of emos) if (m.t > 0) m.t -= dt;
    const wv = wave > 0 && !air ? 1 : 0, dangle = seat && seat.y ? 1 : 0;
    idle = mv > .05 || air || wv ? 0 : idle + dt;
    const doze = seat && idle > 9 ? 1 : 0;                   // 오래 앉아 있으면 꾸벅꾸벅
    hold += ((idle > 1.3 && !seat ? 1 : 0) - hold) * Math.min(1, dt * 6);
    const musing = seat && sk > .9 && idle > 1.2 ? 1 : 0;      // 앉아서 생각에 잠김: 턱을 괴고 위를 보며 수학 기호를 떠올림
    muse += ((musing && !doze ? 1 : 0) - muse) * Math.min(1, dt * 6);
    think.visible = !!musing && !doze;
    if (doze && !emos.some(m => !m.who && m.t > .2)) emote(null, 'zz', 2.6);                 // 졸 때는 zZ 말풍선
    if (!seat && !riding && idle > 11 && idle - dt <= 11) emote(null, 'dots', 2.2);          // 한참 가만히 서 있으면 …
    const eyeK = face(null);
    if (musing) {
      think.position.set(pl.x, pl.y + 4.1, pl.z);
      const n = doze ? -2 : Math.floor((idle - 1.2) / 1.9);
      if (n !== museN) { museN = n; thinkT.el.innerHTML = '<span class="th">' + (doze ? 'z Z z' : UI.math(MUSE[(n * 7 + Math.abs(Math.round(seat.sx * 13))) % MUSE.length])) + '</span>'; }
    } else museN = -1;
    if (doze && Math.random() < dt * .9) puff(pl.x + .45, pl.y + 1.9, pl.z, 1, '#e4eeff', .8);
    for (let i = 0; i < 2; i++) {
      const sx = i ? 1 : -1, sw = Math.sin(hp + .6 + i * .45);
      C.legs[i].rotation.x = air ? lerp(-.7, -1.45, sit) : lerp(sw * .65 * mv, -1.4 + Math.sin(time * 2.4 + i * 3.1) * .16 * dangle, sk);
      C.arms[i].rotation.x = air ? -2.4 : wv && i ? -2.6 : lerp(lerp(-.4 - sw * .7 * mv, -1.2, hold), -1.8, i ? 0 : muse); C.arms[i].rotation.z = wv && i ? Math.sin(time * 15) * .4 : -sx * .46 * hold + (i ? 0 : .55 * muse);
      C.eyes[i].scale.y = doze || time % 3.7 > 3.58 ? .12 : eyeK === 1 ? .36 : eyeK === 2 ? 1.45 : 1.12; C.eyes[i].scale.x = eyeK === 2 ? 1.2 : .95;
    }
    C.nut.visible = hold > .6;
    C.tail.rotation.x = -.3 * mv + Math.sin(hp) * .08 * mv + Math.sin(time * 1.7) * .03; C.tail.rotation.z = C.lean + Math.sin(time * 2.2) * .05;
    C.head.rotation.x = -.14 * mv + (Math.sin(time * 11) * .03 + .1) * hold + doze * (.24 + Math.sin(time * 1.5) * .07) - .2 * muse; C.head.rotation.z = Math.sin(time * .9) * .04 * (1 - mv) + Math.sin(time * .8) * .1 * muse;
    C.kid.position.set(pl.x, pl.y + (air ? 0 : Math.abs(Math.sin(hp / 2)) * .3 * mv), pl.z); C.kid.rotation.y = pl.heading; C.kid.rotation.x = riding ? lean : (.2 + Math.cos(hp) * .07) * mv - .1 * sk;
    const hn = Math.floor(hp / TAU); if (hn !== hopN) { hopN = hn; if (mv > .5 && !air) { puff(pl.x, pl.y + .15, pl.z, 2, '#f3e9cf', .6); SFX.play('step'); } }
    for (const f of anims) f(time, dt);
    for (const n of npcs) {                                  // 주민: 가까이 오면 이쪽을 바라봄
      const k = n.c.kid, near = Math.hypot(pl.x - n.x, pl.z - n.z) < 7;
      let dh = (near ? Math.atan2(pl.x - n.x, pl.z - n.z) : 0) - k.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); k.rotation.y += dh * Math.min(1, dt * 5);
      k.position.y = Math.abs(Math.sin(time * 1.6 + n.ph)) * .07;
      n.c.tail.rotation.z = n.c.lean + Math.sin(time * 2 + n.ph) * .06; n.c.head.rotation.z = Math.sin(time * .8 + n.ph) * .05;
      const nf = face(n); for (const eye of n.c.eyes) eye.scale.y = (time + n.ph * .37 + 40) % 4.3 > 4.15 ? .12 : nf === 1 ? .36 : 1.12;
      if (n.wave > 0) { n.wave -= dt; n.c.arms[1].rotation.x = n.wave > 0 ? -2.6 : -.4; n.c.arms[1].rotation.z = n.wave > 0 ? Math.sin(time * 15) * .4 : 0; }
    }
    if (marker.visible) { marker.rotation.z = time * 2; marker.scale.setScalar(1 + .15 * Math.sin(time * 6)); }
    sigma.rotation.y = Math.floor(time * 2.5) * .1;        // 조형물은 한 박자씩 돎

    // 도토리
    acorns.forEach((a, k) => {
      if (!a.taken && !mapOn && started() && Math.hypot(a.x - pl.x, a.z - pl.z) < 1.5) { a.taken = true; UI.pickAcorn(a.id); puff(a.x, 1, a.z, 7, '#ffe36a', 1.4); SFX.play('acorn'); emote(null, 'spark', 1.1); }
      if (a.taken) { acB.setMatrixAt(k, zeroM); acC.setMatrixAt(k, zeroM); return; }
      quat.setFromAxisAngle(UPV, time * 1.4 + k); m4.compose(tmp.set(a.x, .85 + Math.sin(time * 2.2 + k) * .14, a.z), quat, one);
      acB.setMatrixAt(k, m4); acC.setMatrixAt(k, m4);
    });
    acB.instanceMatrix.needsUpdate = true; acC.instanceMatrix.needsUpdate = true;
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.life) parts.splice(i, 1); else { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } }
    for (let i = 0; i < DN; i++) {
      const p = parts[i]; if (!p) { dust.setMatrixAt(i, zeroM); continue; }
      const s = 1 - p.t / p.life; m4.makeScale(s, s, s).setPosition(p.x, p.y, p.z); dust.setMatrixAt(i, m4); dust.setColorAt(i, col.set(p.c));
    }
    dust.instanceMatrix.needsUpdate = true; if (dust.instanceColor) dust.instanceColor.needsUpdate = true;

    // 바다: 물결과 거품이 한 박자씩 움직임
    seaT += dt; TEX.sea.offset.set(Math.floor(seaT * 3) / 64 / 190 * 8, Math.floor(seaT * 1.5) / 64 / 190 * 8);
    const fk = Math.floor(time * 1.4) % 2; for (const f of foams[0]) f.visible = !fk; for (const f of foams[1]) f.visible = !!fk;

    // 가장 가까운 곳
    let best = null, bd = 1e9;
    if (!mapOn) for (const it of items) { const d = Math.hypot(it.x - pl.x, it.z - pl.z); if (d < it.r && d < bd) { bd = d; best = it; } }
    if (riding) best = cur;                                  // 타는 동안에는 지나치는 다른 것에 한눈팔지 않음
    if (best !== cur && !(best && cur && best.place && best.place === cur.place)) setCur(best);
    if (pendingAuto) { if (cur === pendingAuto && cur.auto) act(0); pendingAuto = null; }
    if (cur && cur.screen && !mapOn && (screenT -= dt) <= 0) { screenT = .25; const c = cur.screen.userData.c; if (pScreen.width !== c.width) { pScreen.width = c.width; pScreen.height = c.height; } psg.drawImage(c, 0, 0); if (bigOn()) drawBig(); }

    let inside = false, watch = null, mood = null;
    for (const q of updaters) {
      const l = q.local(pl.x, pl.z), s = { px: l[0], pz: l[1], dist: Math.hypot(pl.x - q.p.at[0], pl.z - q.p.at[1]), focused: !!cur && cur.place === q.p };
      q.b.update(dt, s);
      if (q.b.mood) mood = q.b.mood;
      if (s.focused && q.b.view) { const v = q.b.view, w = q.world(v[0], v[2]); watch = [w[0], v[1], w[1], v[3]]; }
      if (q.p.kind === 'library') { const here = Math.abs(l[0]) < 15 && Math.abs(l[1]) < 9; if (here) inside = true; q.lb.visible = !here || mapOn; }
    }
    if (!!watch !== watching) { watching = !!watch; renderPrompt(); }
    insideNow = inside;
    todStep(dt, !!mood);
    if (mood) {                                               // 바닷속: 깊이에 따라 어두워지고 푸르스름해짐
      const L = mood.light;
      hemi.color.set('#8fd0ff'); hemi.groundColor.set('#0e3a57'); sun.color.set('#bfe4ff');
      hemi.intensity = 1.5 * (.3 + .7 * L); sun.intensity = 2.7 * L; scene.background.set('#0d3550');
    } else {                                                  // 땅 위: 하루의 때를 따름
      hemi.color.copy(todNow.sky); hemi.groundColor.copy(todNow.ground); sun.color.copy(todNow.sun);
      hemi.intensity = todNow.hemi; sun.intensity = todNow.sunI; scene.background.copy(todNow.bg); sea.material.color.copy(todNow.sea); seabed.material.color.copy(todNow.bed);
      const gl = mapOn ? 0 : Math.min(1, wxNow.rain + wxNow.fog * .7);      // 궂은 날: 햇빛이 약해지고 하늘과 바다가 잿빛으로
      if (gl > .01) { hemi.intensity *= 1 - .14 * gl; sun.intensity *= 1 - .5 * gl; scene.background.lerp(todNow.fogc, .4 * gl); sea.material.color.lerp(todNow.fogc, .22 * gl); }
    }
    sea.visible = !mood;
    if (flies) flies(time, pl.x, pl.z, mood || inside || LIGHT.lite ? 0 : todNow.fly);
    moodNow = mood;
    if ((hudT -= dt) <= 0) { hudT = .25; hud(); }
    if ((miniT -= dt) <= 0) { miniT = .12; drawMini(); }

    // 카메라: 비스듬히 내려다보는 평행 투영. 점이 흔들리지 않게 격자에 맞추고, 남는 만큼은 화면을 밀어 줌
    mapT = clamp(mapT + (mapOn ? dt : -dt) * 1.8, 0, 1);
    const e = mapT * mapT * (3 - 2 * mapT), asp = innerWidth / innerHeight;
    {                                                       // 지도 확대·옮기기를 부드럽게 따라감. 움직이면 이름표를 다시 펼쳐 놓음
      const k = 1 - Math.exp(-dt * 10), z = lerp(mapZ, mapZT, k), px = lerp(pan[0], panT[0], k), pz = lerp(pan[1], panT[1], k);
      if (Math.abs(z - mapZ) > 1e-3 || Math.abs(px - pan[0]) + Math.abs(pz - pan[1]) > 1e-2) laid = false;
      mapZ = Math.abs(z - mapZT) < 1e-3 ? mapZT : z; pan[0] = px; pan[1] = pz;
      mapC.set(MC[0] + pan[0], 0, MC[1] + pan[1]);
      const f = mapOn && mapZ < FAR_Z;
      if (f !== far) { far = f; document.body.classList.toggle('mapfar', f); laid = false; }
    }
    const sh = !watch && !riding && !inside && !moodNow && !mapOn ? stageShot() : null;      // 체험장에 막 들어왔을 때: 체험물이 대화창 위로 한눈에 들어오게
    if (!!sh !== shotOn) { shotOn = !!sh; document.body.classList.toggle('shot', shotOn); }
    if (sh) look.lerp(sh.c, 1 - Math.exp(-dt * 6)); else look.lerp(watch ? tmp.set(watch[0], watch[1], watch[2]) : tmp.set(pl.x, 1.2 + (riding ? pl.y * (riding.walk ? 1 : .75) : 0), pl.z), 1 - Math.exp(-dt * (watch ? 5 : 9)));
    const vhBase = cam.dist * 1.25 * (inside ? .8 : 1) * (asp < .8 ? 1.25 : 1);
    vhNow = lerp(vhNow, sh ? sh.vh * cam.dist / 14 : vhBase * (watch ? clamp(watch[3] / (vhBase * asp), 1, 1.9) : 1), 1 - Math.exp(-dt * 4));      // 좁은 화면(휴대폰)에서는 살짝 물러나 미끄럼틀이 한눈에 들어오게
    cam.yaw = Math.atan2(Math.sin(cam.yaw), Math.cos(cam.yaw));
    const yaw = cam.yaw * (1 - e), pitch = lerp(cam.pitch, MAP_PITCH, e), vh = lerp(vhNow, mapBase() / mapZ, e), cp = Math.cos(pitch);
    tgt.lerpVectors(look, mapC, e);
    rise = lerp(rise, sh ? sh.rise : cur && !mapOn && !riding && !watch ? Math.min(.24, promptEl.offsetHeight / innerHeight * .36) : 0, 1 - Math.exp(-dt * 5));     // 대화창이 뜨면 그만큼 화면을 올려서 캐릭터가 가리지 않게
    const sp = Math.sin(pitch), ls = rise * vh * (1 - e);
    tgt.x += Math.sin(yaw) * sp * ls; tgt.y -= cp * ls; tgt.z += Math.cos(yaw) * sp * ls;
    camera.position.set(tgt.x + 300 * Math.sin(yaw) * cp, tgt.y + 300 * Math.sin(pitch), tgt.z + 300 * Math.cos(yaw) * cp);
    camera.lookAt(tgt); camera.updateMatrixWorld();
    const texel = vh / (RH - 2), hw = RW * texel / 2, hh = RH * texel / 2;
    post.uniforms.edge.value = Math.max(.8, texel * 1.5) / (FAR - NEAR);          // 멀리서 볼 때는 외곽선 기준도 넉넉하게 (땅이 온통 어두워지지 않게)
    right.setFromMatrixColumn(camera.matrixWorld, 0); upv.setFromMatrixColumn(camera.matrixWorld, 1);
    const a = tgt.dot(right), b = tgt.dot(upv), da = Math.round(a / texel) * texel - a, db = Math.round(b / texel) * texel - b;
    camera.position.addScaledVector(right, da).addScaledVector(upv, db);
    camera.left = -hw; camera.right = hw; camera.top = hh; camera.bottom = -hh; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    tx = da / texel * PX; ty = -db / texel * PX;
    post.uniforms.off.value.set(((Math.round(a / texel) % 4) + 4) % 4, ((Math.round(b / texel) % 4) + 4) % 4);      // 점묘 무늬도 땅에 붙어서 같이 움직이게
    canvas.style.transform = `translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px)`;
    arcs.visible = e > .5 && linksOn;
    const out = e < .5 && !inside && !moodNow;
    if (falling) falling(dt, out);
    if (wet) wet(dt, out ? wxNow.rain : 0);
    post.uniforms.fog.value = inside || moodNow ? 0 : wxNow.fog * (1 - e); post.uniforms.ft.value = time; post.uniforms.fogC.value.copy(todNow.fogc).convertLinearToSRGB();
    umb.visible = out && wxNow.rain > .35 && !riding; if (umb.visible) { umb.position.copy(C.kid.position); umb.rotation.y = cam.yaw; }
    if (snapT > 0 && (snapT -= dt) <= 0) { snapT = 0; snapNow = true; }
    me.position.set(pl.x, 4.4, pl.z);
    drawTags(e);

    const sx = mapOn ? MC[0] : pl.x, sz = mapOn ? MC[1] : pl.z;
    aimSun(sx, sz);
  }

  /* ── 기념사진: 손을 흔들고 잠깐 뒤에 찰칵. 그 순간의 화면을 액자에 담아 보여 줌 (ui.js 의 UI.photo) ── */
  let snapT = 0, snapNow = false;
  function snap() { if (skyOn) return skySnap(); if (typing() || mapOn || riding || snapT > 0) return; snapT = .5; if (!seat) wave = 1.3; emote(null, 'smile', 1.4); }
  function shoot() {
    const sw = Math.min(RW - 2, Math.floor((RH - 2) * 1.5)), sh = Math.round(sw / 1.5), sx = Math.round((RW - sw) / 2), sy = Math.round((RH - sh) / 2);
    const isl = islandAt(pl.x, pl.z), near = nearPlace(pl.x, pl.z, 13), atMark = !moodNow && !insideNow && marks.some(m => Math.hypot(m.x - pl.x, m.z - pl.z) < 14);
    SFX.play('snap'); const f = $('flash'); if (f) { f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
    if (atMark) UI.shot();
    UI.photo(canvas, sx, sy, sw, sh, { where: moodNow ? moodNow.name : (isl ? isl.name : '다리 위') + (near ? ' · ' + near.p.name : atMark ? ' · 상징물 앞에서' : ''), when: SE.name + ' · ' + TOD[todName].name + (wxName !== 'clear' ? ' · ' + WX[wxName].name : ''), mark: atMark });
  }
  let last = performance.now();
  UI.onPause = p => {
    keys.clear();
    if (skyOn) { last = performance.now(); if (!p && dived && !UI.viewerOpen()) { sky.undive(); dived = null; } return; }
    if (p) { target = null; marker.visible = false; return; }
    last = performance.now();
    if (door && !UI.viewerOpen()) {                            // 문으로 들어갔다 나오면 문 앞에 서서 바깥을 봄
      const dx = door.entry[0] - door.p.at[0], dz = door.entry[1] - door.p.at[1];
      pl.x = door.entry[0]; pl.z = door.entry[1]; pl.heading = Math.atan2(dx, dz); look.set(pl.x, 1.2, pl.z); door = null; doorT = 0;
    }
  };
  UI.onEnter = id => { if (skyOn) { dived = id; sky.dive(id); return; } if (built[id]) { door = built[id]; doorT = .9; target = null; marker.visible = false; } };
  /* 가볍게 보기: 번지는 불빛·그림자·반딧불이를 꺼서 느린 기기에서도 부드럽게 (여행 수첩 맨 아래 단추) */
  const LKEY = 'math-world-lite';
  function setLite(on, keep) {
    LIGHT.lite = !!on; for (const m of LIGHT.list) m.visible = !on; sun.castShadow = !on;
    if (keep) try { localStorage.setItem(LKEY, on ? '1' : '0'); } catch (e) {}
    const b = $('liteBtn'); if (b) { b.setAttribute('aria-pressed', String(!!on)); UI.setIc(b, 'feather', on ? '가볍게 보기: 켬' : '가볍게 보기: 끔'); }
  }
  { let on = false; try { on = localStorage.getItem(LKEY) === '1'; } catch (e) {} setLite(on); }
  function setPace(n, keep) { paceName = PACE[n] ? n : 'mid'; for (const b of document.querySelectorAll('#paceSeg button')) b.setAttribute('aria-pressed', String(b.dataset.pace === paceName)); if (keep) try { localStorage.setItem(PKEY, paceName); } catch (e) {} }
  { let n = 'mid'; try { n = localStorage.getItem(PKEY) || n; } catch (e) {} setPace(n); $('paceRow').hidden = !coarse; }
  $('paceSeg').addEventListener('click', e => { const b = e.target.closest('button[data-pace]'); if (!b) return; setPace(b.dataset.pace, true); SFX.play('click'); UI.toast(paceName === 'slow' ? '천천히 걸을게요' : paceName === 'fast' ? '빠르게 걸을게요' : '보통 빠르기로 걸을게요'); });
  if ($('liteBtn')) $('liteBtn').addEventListener('click', () => { setLite(!LIGHT.lite, true); UI.toast(LIGHT.lite ? '가볍게 보기를 켰어요. 번지는 불빛과 그림자를 쉬어요' : '가볍게 보기를 껐어요'); });
  let slowN = 0, slowT = 0, slowDone = false;              // 처음 몇 초가 많이 느리면 한 번 알려 줌
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now;
    if (UI.viewerOpen() || UI.labOpen() || document.hidden) return;
    if (!slowDone && started() && !LIGHT.lite && raw < 1) {
      slowN++; slowT += raw;
      if (slowN >= 150) { slowDone = true; let told = false; try { told = localStorage.getItem(LKEY + '-hint') === '1'; } catch (e) {} if (slowT / slowN > 1 / 22 && !told) { UI.toast('화면이 느리면 여행 수첩 맨 아래의 「가볍게 보기」를 켜 보세요'); try { localStorage.setItem(LKEY + '-hint', '1'); } catch (e) {} } }
    }
    if (skyOn) skyFrame(dt); else { update(dt); draw(); }
  }
  update(0); draw();

  /* ═══ 하늘 지도: 처음 보이는 화면. 섬·장소·주민·도토리를 바로 눌러서 여행함 (그림과 움직임은 sky.js) ═══
     3D 체험장은 도서관「둘러보기」와 수족관「바닷속 걸어 보기」로 들어가고 「하늘 섬으로」로 나옴 */
  const skyFolk = items.filter(it => it.npc).map(it => ({ name: it.title, it, who: it.who, sprite: bodyOf(it.kind), wave: 0 }));
  const skyPlaces = {}; for (const p of W.places) if (p.on || built[p.id]) skyPlaces[p.id] = { ...p };
  const onIsland = i => Object.values(skyPlaces).filter(p => (islandAt(p.at[0], p.at[1]) || null) === i);
  const markOf = i => { if (!i.open || i.landmark === false) return null; const m = i.landmark || (i.theme === 'snow' && SN !== 'winter' ? 'clocktower' : LANDMARK_OF[i.theme]); return m; };
  const skyNodes = ISL.map(i => ({ id: i.id, name: i.name, sub: i === HOME ? '여행이 시작되는 곳' : '', group: i.group || '', color: GCOL[(i.group || '').slice(0, 2)] || '#54382f', open: i.open, r: i.r, theme: i.theme, music: i.music || i.theme, at: i.at, sky: i.sky, mark: markOf(i), places: onIsland(i), folk: skyFolk.filter(f => islandAt(f.it.x, f.it.z) === i), acorns: acorns.filter(a => a.id.replace(/-\d+$/, '') === i.id).map(a => a.id), isl: i }));
  { const lone = onIsland(null); if (lone.length) skyNodes.push({ id: 'sea', name: '수족관 섬', group: '', color: '#2f6f9f', open: true, r: 14, theme: 'plaza', music: 'plaza', at: lone[0].at, sky: (W.places.find(p => p.id === lone[0].id) || {}).sky, mark: null, places: lone, folk: skyFolk.filter(f => !islandAt(f.it.x, f.it.z)), acorns: [], isl: null }); }
  const acornById = new Map(acorns.map(a => [a.id, a]));
  let rider = bodyOf(UI.char(), UI.hat()), walker = walkOf(UI.char(), UI.hat());
  UI.onChar = id => { setChar(id); rider = bodyOf(UI.char(), UI.hat()); walker = walkOf(UI.char(), UI.hat()); }; UI.onHat = id => { setHat(id); rider = bodyOf(UI.char(), UI.hat()); walker = walkOf(UI.char(), UI.hat()); };
  let skyLast = null;
  sky = await createSky({
    canvas: $('sky'), layer: $('skyLabels'), islands: skyNodes, bridges: [...(W.bridges || []), ...(skyNodes.some(n => n.id === 'sea') ? [[HOME.id, 'sea']] : [])], coarse, season: SN, fall: SE.fall,
    still: matchMedia('(prefers-reduced-motion: reduce)').matches, arcs: arcList.map(a => ({ a: skyPlaces[a.a], b: skyPlaces[a.b], lines: a.lines })).filter(a => a.a && a.b),
    progress: (n, all) => { UI.alive(); const b = $('startBtn'); if (b.disabled) b.textContent = '섬을 띄우는 중… ' + (n + 1) + '/' + all; },
    hasQuiz: UI.hasQuiz, stamped: UI.stamped, taken: id => { const a = acornById.get(id); return !a || a.taken; }, friend: () => rider, walker: () => walker, onStep: () => SFX.play('step'), tod: () => todName, weather: () => wxName,
    asks: f => { const v = (W.villagers || []).find(q => q.kind === f.it.kind); if (!v || !v.ask || !v.ask.need) return false; const s = UI.questOf(v.kind), p = UI.questProg(v); return s === 0 || (s === 1 && p[0] >= p[1]); },
    onOver: on => { document.body.classList.toggle('mapping', on); $('mapNote').hidden = !on; $('mapBtn').setAttribute('aria-pressed', String(on)); if (on && cur) setCur(null); if (!on && sky.links) skyLinks(false); },
    onArrive: (n, shut) => {
      if (!started()) return;
      if (shut) { UI.toast('「' + shut.name + '」은 아직 구름에 싸여 있어요. 준비 중!'); return; }
      if (todName === 'night') UI.did('night');             // 밤 비행: 밤하늘을 날아 다른 섬으로
      const here = n.places.filter(UI.hasQuiz);
      UI.banner(n.name, !n.open ? '준비 중' : n.isl === HOME ? SE.name + ' · 여행이 시작되는 곳' : here.length ? '도장 ' + here.filter(p => UI.stamped(p.id)).length + ' / ' + here.length : '곧 새 체험이 생겨요');
    }
  });
  const SKYC = $('sky');
  function skyCard(q) {
    const p = q.p, acts = [], lib = p.kind === 'library', bk = p.book && UI.findBook(p.book), quiz = UI.hasQuiz(p), lab = window.LAB.of(p);
    if (p.url) acts.push({ label: p.go || '들어가기', run: () => UI.enterPlace(p.id, true) });
    else if (lib) acts.push({ label: '책장에서 책 고르기', run: () => { UI.panel(true, 'book'); } }, { label: '도서관 안 둘러보기', run: () => visit(p.id) });
    else if (lab) { acts.push({ label: lab.btn, run: () => LAB.open(p.id) }); if (p.kind === 'aquarium') acts.push({ label: '바닷속 걸어 보기', run: () => visit(p.id) }); }
    else if (!q.card.locked) acts.push({ label: p.go || '둘러보기', run: () => visit(p.id) });
    if (bk) acts.push({ label: '책 펼치기: ' + bk.book.title, run: () => UI.openBook(p.book) });
    if (quiz) acts.push({ label: () => UI.stamped(p.id) ? '문제 다시 풀기' : '도장 문제 풀기', key: 'Q', cls: 'stamp', hide: () => UI.needLab(p), run: () => UI.quiz(p.id) });
    return { place: p, quiz, kicker: p.subject, title: p.name, text: p.summary, color: p.color, chips: p.concepts, locked: q.card.locked, actions: acts };
  }
  const cards = {}; for (const id in skyPlaces) cards[id] = skyCard(built[id] || { p: UI.place(id), card: { locked: '' } });
  function select(id) {                                     // 그 장소로 날아가서 카드를 폄
    if (!cards[id]) return;
    if (!skyOn) { goSky(() => select(id)); return; }
    if (cur && cur !== cards[id]) setCur(null);
    const how = sky.toPlace(id, () => { setCur(cards[id]); sky.friend.wave = .4; });
    if (how === 'ride') SFX.play('exit');
  }
  UI.onLab = () => { if (cur) renderPrompt(); if (skyOn) sky.refresh(); };
  window.LAB.body = kind => { const k = kind + (kind === UI.char() ? '/' + UI.hat() : ''); return labBody[k] || (labBody[k] = bodyOf(kind, kind === UI.char() ? UI.hat() : '')); }; const labBody = {};
  UI.onTravel = id => { if (!started()) UI.start(); select(id); };
  function meet(f, n) { if (cur && cur !== f.it) setCur(null); sky.toFolk(f, n, () => { setCur(f.it); }); UI.did('hello', Math.round(f.who.x) + ',' + Math.round(f.who.z)); }
  function toIsle(n) {
    SFX.play('click'); if (n.open) { setCur(null); sky.toIsland(n); return; }
    sky.flyTo(n.x, n.y, 1); setCur({ kicker: '준비 중', title: n.name, text: '아직 문을 열지 않은 섬이에요. 구름 뒤에서 새로운 체험을 준비하고 있어요!', color: '#8c7b72', actions: [] });
  }
  function skyClick(x, y) {
    if (!started()) return;
    
    const h = sky.hit(x, y);
    const [wx, wy] = sky.toWorld(x, y), close = () => { if (cur) { sky.clear(); setCur(null); } };
    if (!h) { close(); return; }
    if (h.acorn) { close(); sky.toSpot(h.acorn.x, h.acorn.y); return; }
    if (h.place) { if (sky.sel && sky.sel.p === h.place && cur) { UI.needLab(h.place) ? act(0) : 0; return; } select(h.place.id); return; }
    if (h.folk) { meet(h.folk, h.n); return; }
    if (h.friend) { sky.friend.wave = 1.2; emote(null, 'smile', 1.5); SFX.play('talk'); return; }
    if (h.mark) { close(); SFX.play('click'); const q = h.mark, [a, b] = sky.walk.toW(q, q.art.fronts['*mark']); if (q.open) sky.toSpot(a, b, () => emote(null, 'spark', 1.4)); else toIsle(q); return; }
    if (h.isl) { if (sky.over || sky.cam.z < .62 || !h.isl.open) return toIsle(h.isl); close(); if (sky.toSpot(wx, wy)) SFX.play('click'); }
  }
  /* 도토리 줍기: 그 자리를 지나가면 */
  function pickUp() {
    const d = sky.drop(); if (!d) return; const a = acornById.get(d.id); a.taken = true; UI.pickAcorn(a.id); sky.spark(d.x, d.y - 12, 12, ['#ffe36a', '#fff6d8', '#e0a04a']); SFX.play('acorn'); emote(null, 'spark', 1.1);
  }
  /* 가까이 간 곳의 말풍선 단추: E 를 누르거나 톡 치면 카드가 열림 */
  const nearEl = $('near'); let nearIt = null, away = null;
  nearEl.addEventListener('click', () => openNear());
  function openNear() { const q = nearIt; if (!q || cur) return; if (q.place) select(q.place.id); else meet(q.folk, q.n); }
  function lookNear() {
    const q = cur || sky.over || !started() || typing() || sky.friend.plan ? null : sky.nearby(), id = q ? (q.place ? q.place.id : q.folk.name) : '';
    if (nearEl.dataset.id !== id) { nearEl.dataset.id = id; nearEl.hidden = !q; if (q) { nearEl.querySelector('b').textContent = q.place ? q.place.name + ' 살펴보기' : q.folk.name + '와 이야기하기'; if (!q.place) { const c = q.folk.name.charCodeAt(q.folk.name.length - 1); nearEl.querySelector('b').textContent = q.folk.name + ((c - 44032) % 28 ? '과' : '와') + ' 이야기하기'; } SFX.play('click'); } }
    nearIt = q; if (q) { const [x, y] = sky.toScreen(sky.friend.x, sky.friend.y - 50); nearEl.style.transform = `translate(${Math.round(clamp(x, 90, innerWidth - 90))}px,${Math.round(y)}px) translate(-50%,-100%)`; }
  }
  function skyWave() {
    if (!started()) return; sky.friend.wave = 1.5; SFX.play('talk'); emote(null, 'note');
    if (sky.cam.z < .6) return;
    for (const f of skyFolk) { const [x, y] = sky.toScreen(f.x, f.y); if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue; f.wave = 1.5; emote(f.who, 'heart', 1.7); UI.did('hello', Math.round(f.who.x) + ',' + Math.round(f.who.z)); }
  }
  function skyRest() { sky.walk.stop(); emote(null, 'zz', 3); UI.did('rest'); UI.toast('풀밭에 앉아 잠깐 쉬어요'); }
  function skySnap() {
    if (typing() || snapT > 0) return; snapT = .45; sky.friend.wave = 1; emote(null, 'smile', 1.4);
  }
  function skyShoot() {
    const c = SKYC, sw = Math.min(c.width, Math.floor(c.height * 1.5)), sh = Math.round(sw / 1.5), m = sky.mark(), n = sky.nearest(sky.cam.x, sky.cam.y);
    SFX.play('snap'); const f = $('flash'); if (f) { f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
    if (m) UI.shot();
    UI.photo(c, Math.round((c.width - sw) / 2), Math.round((c.height - sh) / 2), sw, sh, { where: sky.over ? '하늘에서 본 수학 섬들' : n.name + (m ? ' · 상징물 앞에서' : ''), when: SE.name + ' · ' + TOD[todName].name + (wxName !== 'clear' ? ' · ' + WX[wxName].name : ''), mark: !!m });
  }
  function skyLinks(on) { sky.setLinks(on); $('linkBtn').setAttribute('aria-pressed', String(on)); }
  function skyKey(k, again) {
    if (again) return;
    if (k === 'q' && cur && cur.place && cur.quiz) UI.quiz(cur.place.id);
    else if (k === 'r' && cur && cur.actions) { const i = cur.actions.findIndex(a => a.key === 'R'); if (i > 0) act(i); }
    else if (k === 'm') skyWhole(); else if (k === 'x') skyWave(); else if (k === 'z') skyRest(); else if (k === 'p') skySnap();
    else if (k === 'c') { if (!sky.over) sky.whole(); skyLinks(!sky.links); }
    else if (k === '+' || k === '=') sky.zoomBy(1.6); else if (k === '-' || k === '_') sky.zoomBy(1 / 1.6);
    else if (k === 'escape') { if (cur) { sky.clear(); setCur(null); } else if (sky.over) sky.close(); }
  }
  function skyWhole() { if (!skyOn) return goSky(() => sky.whole()); SFX.play('map'); if (sky.over) sky.close(); else sky.whole(); }
  /* 체험장(3D)으로 들어가고 나오기 */
  function visit(id) {
    if (!built[id] || !skyOn) return;
    UI.fade(() => {
      skyOn = false; stageId = id; $('banner').classList.remove('on'); document.body.classList.remove('sky', 'mapping'); sky.clear(); setCur(null); stageAt = islandAt(built[id].entry[0], built[id].entry[1]) || null; lastIsl = stageAt || lastIsl; laid = false; resize();
      $('sitBtn').lastChild.textContent = '앉기'; travel(id); last = performance.now(); update(.001); draw();
      if (!visited) { visited = true; UI.toast(coarse ? '바로 앞에 도착했어요. 카드의 단추를 눌러 체험해 보세요' : '카드의 단추를 눌러 체험해 보세요. 끌면 둘러볼 수 있어요'); }
    });
  }
  let visited = false, leaving = false;
  function goSky(then) {
    if (skyOn || leaving) return;
    const near = cur && cur.place ? cur.place.id : (nearPlace(pl.x, pl.z, 60) || { p: {} }).p.id;
    leaving = true; const ok = UI.fade(() => { leaving = false; stopRide(true); seat = null; closeBig(); setCur(null); watching = false; toSky(); if (typeof then === 'function') then(); else if (near && cards[near]) select(near); }); if (!ok) leaving = false;
  }
  function toSky() {
    skyOn = true; document.body.classList.add('sky'); document.body.classList.remove('shot', 'boarded'); target = null; marker.visible = false; $('sitBtn').lastChild.textContent = '쉬기';
    for (const t of tags) { t.on = false; t.el.style.display = 'none'; } for (const m of emos) { m.t = 0; m.on = false; m.el.style.display = 'none'; }
    sky.refresh(); last = performance.now(); skyFrame(0);
  }
  $('skyBtn').addEventListener('click', () => goSky());
  $('mapBtn').addEventListener('click', () => skyWhole());
  $('linkBtn').addEventListener('click', () => skyLinks(!sky.links));
  for (const [id, f] of [['mapIn', 1.6], ['mapOut', 1 / 1.6], ['zoomIn', 1.6], ['zoomOut', 1 / 1.6]]) $(id).addEventListener('click', () => sky.zoomBy(f));
  $('mini').addEventListener('click', () => skyWhole()); $('mapX').addEventListener('click', () => skyWhole());
  $('quest').addEventListener('click', () => { if (!quest) return; const id = quest.p.id; if (sky.sel && sky.sel.p.id === id && cur) { if (UI.needLab(quest.p)) LAB.open(id); else UI.quiz(id); } else select(id); });
  /* 끌기 · 두 손가락 · 휠 */
  {
    const fingers = new Map(), slop = e => e.pointerType === 'mouse' ? 6 : 14; let moved = 0, d0 = 0, zz = 0, lastMove = 0, sx = 0, sy = 0, x0 = 0, y0 = 0;
    const two = () => { const [a, b] = [...fingers.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    SKYC.addEventListener('pointerdown', e => { try { SKYC.setPointerCapture(e.pointerId); } catch (err) {} fingers.set(e.pointerId, [e.clientX, e.clientY]); sky.stop(); sx = sy = 0; if (fingers.size === 1) { moved = 0; x0 = e.clientX; y0 = e.clientY; } else if (fingers.size === 2) { d0 = two()[0]; zz = 0; moved = 99; } SKYC.focus(); });
    SKYC.addEventListener('pointermove', e => {
      const p = fingers.get(e.pointerId);
      if (!p) { const now = performance.now(); if (now - lastMove > 70 && started()) { lastMove = now; SKYC.classList.toggle('hot', !!sky.hit(e.clientX, e.clientY)); } return; }
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
      if (fingers.size === 1) { const was = moved > slop(e); moved = Math.max(moved, Math.hypot(e.clientX - x0, e.clientY - y0)); if (was) { const now = performance.now(), dt = Math.max(8, now - lastMove) / 1000; lastMove = now; sx = lerp(sx, dx / dt, .4); sy = lerp(sy, dy / dt, .4); sky.drag(dx, dy); SKYC.classList.add('drag');  } }
      else if (fingers.size === 2) { const [d, x, y] = two(); if (!zz && Math.abs(d - d0) > 12) { zz = sky.cam.z; d0 = d; } if (zz) sky.zoomAt(zz * Math.pow(d / d0, .85), x, y); sky.drag(dx / 2, dy / 2); }      // 두 손가락이 12px 넘게 벌어지거나 모여야 크기가 바뀜
    });
    const up = e => { if (!fingers.has(e.pointerId)) return; const one = fingers.size === 1; fingers.delete(e.pointerId); SKYC.classList.remove('drag'); if (one && moved <= slop(e) && e.type === 'pointerup') skyClick(x0, y0); else if (one && performance.now() - lastMove < 80) { const g = e.pointerType === 'mouse' ? 1 : Math.min(.5, 520 / (Math.hypot(sx, sy) || 1)); sky.fling(sx * g, sy * g); } };
    SKYC.addEventListener('pointerup', up); SKYC.addEventListener('pointercancel', up); SKYC.addEventListener('contextmenu', e => e.preventDefault());
    SKYC.addEventListener('wheel', e => { e.preventDefault(); sky.zoomAt(sky.cam.z * Math.exp(-e.deltaY * .0014), e.clientX, e.clientY); }, { passive: false });
    addEventListener('resize', () => sky.resize());
  }
  function skyHud() {
    const c = sky.cam, n = sky.over ? null : sky.nearest(c.x, c.y);
    $('zone').textContent = n ? n.name : '하늘 위';
    if (n && n.open && n !== skyLast) { skyLast = n; SFX.theme(n.music); }
    for (const it of items) if (it.quest) it.quest();
    quest = null; let bd = 1e9, spot = null; const f = sky.friend;
    for (const id in cards) { if (!UI.hasQuiz(skyPlaces[id]) || UI.stamped(id)) continue; const p = skyPlaces[id], d = Math.hypot(p.sx - f.x, p.sy + 60 - f.y); if (d < bd) { bd = d; quest = built[id] || { p: UI.place(id) }; spot = p; } }
    const el = $('quest');
    if (!quest) { el.classList.add('clear'); $('qName').textContent = '도장을 모두 모았어요!'; $('qDist').textContent = ''; return; }
    el.classList.remove('clear'); $('qName').textContent = quest.p.name; $('qDist').textContent = sky.sel && sky.sel.p.id === quest.p.id ? (UI.needLab(quest.p) ? '체험하기' : '문제 풀기') : '다음은 여기';
    $('qArrow').style.transform = 'rotate(' + Math.round(Math.atan2(spot.sx - c.x, c.y - spot.sy - 40) / (Math.PI / 4)) * 45 + 'deg)';
  }
  function skyFrame(dt) {
    time += dt; for (const m of emos) if (m.t > 0) m.t -= dt;
    if (started() && !typing()) { const ix = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0), iy = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0); const st = !ix && !iy && stickOn(); if (st || ix || iy) { if (sky.over) sky.push(ix, iy, dt); else { if (cur) { sky.clear(); setCur(null); } if (st) { const v = stickGo(dt); sky.steer(stick.dx, stick.dy, v, dt); } else sky.steer(ix, iy, keys.has('shift'), dt); } } pickUp(); }
    lookNear();
    sky.pad(cur ? Math.min(innerHeight * .26, promptEl.offsetHeight * .5) : 0);
    sky.frame(dt);
    for (const m of emos) {
      const on = m.t > 0, f = m.who && skyFolk.find(q => q.who === m.who), z = sky.cam.z;
      if (on) { const [x, y] = f ? sky.toScreen(f.x + 14, f.y - 34) : sky.toScreen(sky.friend.x + 16, sky.friend.y - 34 - (sky.friend.ride ? sky.friend.ride.up : 0)); m.el.style.transform = `translate(${Math.round(x + 8 * Math.min(2, z))}px,${Math.round(y)}px) translate(-50%,-100%)`; }
      if (on !== m.on) { m.on = on; m.el.style.display = on ? '' : 'none'; }
    }
    if (snapT > 0 && (snapT -= dt) <= 0) { snapT = 0; skyShoot(); }
    if ((hudT -= dt) <= 0) { hudT = .25; skyHud(); }
    if ((miniT -= dt) <= 0) { miniT = .15; if (!sky.over) sky.mini(mini, (g, x, y, p) => { g.fillStyle = '#54382f'; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = UI.stamped(p.id) ? '#ffd84a' : p.color; g.fillRect(x - 1, y - 1, 3, 3); if (quest && quest.p.id === p.id && time % .8 < .4) { g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.strokeRect(x - 3.5, y - 3.5, 8, 8); } }); }
  }
  { const i = islandAt(pl.x, pl.z), n = sky.nodes.find(q => q.isl === i); if (n && i !== HOME) sky.home(n); }      // 계절을 바꾸고 돌아온 길
  UI.spot = () => { if (!skyOn) return [pl.x, pl.z, pl.heading]; const i = sky.friend.at.isl || HOME; return [i.x, i.z + 1, 0]; };
  toSky();
  requestAnimationFrame(frame);
  /* 점검용: 콘솔에서 __world.travel('library'), __world.tick(60) 처럼 씁니다 */
  window.__world = { sky, goSky, visit, select, skyFrame, stage: () => !skyOn, setLite, setTod, setWx, stick, wx: () => wxName, snap, tod: () => todName, seat: () => seat, sitHere, doWave, pl, cam, built, items, acorns, marks, travel, setMap, click, setChar, tick(n = 30) { for (let i = 0; i < n; i++) if (skyOn) skyFrame(1 / 30); else update(1 / 30); if (!skyOn) draw(); } };

  UI.ready();
  /* 바로가기: #/place/장소id · #/book/책id */
  function route() {
    const h = location.hash.match(/^#\/(place|book)\/([\w-]+)/);
    if (h && h[1] === 'place' && cards[h[2]]) { UI.start(); UI.panel(false); select(h[2]); }
    else if (h && h[1] === 'book' && UI.findBook(h[2])) { UI.start(); if (built.library) select('library'); UI.openBook(h[2]); }
  }
  addEventListener('hashchange', route); route();
}
