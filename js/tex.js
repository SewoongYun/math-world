/* 수학 섬 여행 — 점을 찍어 만든 무늬 (돌길·풀밭·기와·나뭇잎·바다)
   흰빛 무늬는 재질 색이 곱해져서 섬마다 다른 빛깔이 됩니다. 1칸(8px)이 땅 1만큼. */
import { pixelTex, mulberry32 } from './kit.js';

const dot = (g, x, y, c, s) => { g.fillStyle = c; g.fillRect(((x % s) + s) % s, ((y % s) + s) % s, 1, 1); };
const pick = (r, a) => a[Math.floor(r() * a.length)];
function wrapRect(g, x, y, w, h, c, s) { g.fillStyle = c; for (const ox of [0, -s]) for (const oy of [0, -s]) g.fillRect(x + ox, y + oy, w, h); }

export const TEX = {};

/* 풀밭: 흰 바탕에 옅은 얼룩과 풀포기 (재질 색으로 물듦) */
TEX.grass = pixelTex(64, (g, s) => {
  const r = mulberry32(7); g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 520; i++) dot(g, r() * s | 0, r() * s | 0, pick(r, ['#e4e4e4', '#ffffff', '#dadada', '#f9f9f9']), s);
  for (let i = 0; i < 40; i++) {
    const x = r() * s | 0, y = r() * s | 0, c = r() < .5 ? '#c6c6c6' : '#b4b4b4';
    dot(g, x, y, c, s); dot(g, x - 1, y - 1, c, s); dot(g, x + 1, y - 1, c, s); dot(g, x, y - 2, '#ffffff', s);
  }
});

/* 돌길: 크기가 제각각인 돌을 줄줄이 깔고, 틈에는 이끼 */
TEX.cobble = pixelTex(64, (g, s) => {
  const r = mulberry32(11); g.fillStyle = '#7d6a52'; g.fillRect(0, 0, s, s);
  const tones = ['#d3c3a2', '#c4b391', '#dccfb0', '#b9a888', '#cbbb9b', '#b3a48a', '#d8c8a6', '#c9b08a'];
  for (let row = 0; row < 8; row++) {
    let x = r() * 10 | 0; const y = row * 8, end = x + s;
    while (x < end) {
      const w = Math.min(7 + (r() * 7 | 0), end - x), c = pick(r, tones);
      wrapRect(g, x, y, w - 1, 7, c, s);
      wrapRect(g, x, y, w - 1, 1, '#eadfc4', s); wrapRect(g, x, y + 6, w - 1, 1, '#a39274', s);
      if (r() < .3) dot(g, x + 2 + (r() * (w - 4) | 0), y + 2 + (r() * 3 | 0), '#a89878', s);
      x += w;
    }
  }
  for (let i = 0; i < 26; i++) dot(g, r() * s | 0, (r() * 8 | 0) * 8 + 7, pick(r, ['#7f9c52', '#93b060', '#6d8a48']), s);
});

/* 모래: 흰 바탕에 잔 알갱이 (꼭짓점 색으로 물듦) */
TEX.sand = pixelTex(32, (g, s) => {
  const r = mulberry32(5); g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 150; i++) dot(g, r() * s | 0, r() * s | 0, pick(r, ['#e2e2e2', '#ffffff', '#d6d6d6']), s);
});

/* 바다: 짧은 물결 줄 */
TEX.sea = pixelTex(64, (g, s) => {
  const r = mulberry32(3); g.fillStyle = '#d2d2d2'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 26; i++) {
    const x = r() * s | 0, y = r() * s | 0, w = 3 + (r() * 6 | 0);
    wrapRect(g, x, y, w, 1, '#ffffff', s); if (r() < .5) wrapRect(g, x + 1, y + 1, w - 2, 1, '#bcbcbc', s);
  }
});
TEX.sea.repeat.set(190, 190);

/* 기와: 줄마다 엇갈린 기와 (지붕 색으로 물듦). 땅 4만큼에 한 장 */
TEX.roof = pixelTex(32, (g, s) => {
  const r = mulberry32(13); g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, s, s);
  for (let row = 0; row < 4; row++) for (let k = -1; k < 5; k++) {
    const x = k * 8 + (row % 2 ? 4 : 0), y = row * 8, c = pick(r, ['#ffffff', '#f0f0f0', '#e2e2e2', '#fafafa', '#d8d8d8']);
    wrapRect(g, x, y, 7, 7, c, s); wrapRect(g, x, y + 6, 7, 1, '#b4b4b4', s); wrapRect(g, x + 1, y, 5, 1, '#ffffff', s);
  }
});
TEX.roof.repeat.set(.25, .25);

/* 벽: 흰 회벽에 나무 뼈대 (벽 한 면에 한 장) */
TEX.timber = pixelTex(64, (g, s) => {
  const r = mulberry32(17), wood = '#5e4230', dark = '#48311f';
  g.fillStyle = '#efe5cc'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 160; i++) dot(g, r() * s | 0, r() * s | 0, pick(r, ['#e4d8ba', '#f7efda', '#dccfae']), s);
  g.fillStyle = wood;
  g.fillRect(0, 0, s, 5); g.fillRect(0, 30, s, 4); g.fillRect(0, 0, 4, s); g.fillRect(s - 4, 0, 4, s); g.fillRect(20, 0, 3, s); g.fillRect(41, 0, 3, s);
  g.strokeStyle = wood; g.lineWidth = 3;
  for (const [x0, x1] of [[4, 20], [44, 60]]) { g.beginPath(); g.moveTo(x0, 30); g.lineTo(x1, 5); g.stroke(); g.beginPath(); g.moveTo(x0, 34); g.lineTo(x1, 52); g.stroke(); }
  g.fillStyle = dark; g.fillRect(0, 4, s, 1); g.fillRect(0, 33, s, 1);
  for (let x = 0; x < s; x += 8) { g.fillStyle = pick(r, ['#a39d90', '#8f8a7e', '#b3ad9f']); g.fillRect(x, 52, 7, 5); g.fillStyle = pick(r, ['#a39d90', '#8f8a7e', '#b3ad9f']); g.fillRect(x - 4, 58, 7, 6); }
  g.fillStyle = '#6e695f'; g.fillRect(0, 57, s, 1); g.fillRect(0, 51, s, 1);
});

/* 나뭇잎: 밝고 어두운 잎 뭉치 (나무 색으로 물듦) */
TEX.leaf = pixelTex(32, (g, s) => {
  const r = mulberry32(23); g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 46; i++) {
    const x = r() * s | 0, y = r() * s | 0, light = r() < .55;
    wrapRect(g, x, y, 2 + (r() * 2 | 0), 2, light ? '#f4f4f4' : '#9c9c9c', s); dot(g, x + 1, y - 1, light ? '#ffffff' : '#8a8a8a', s);
  }
});
TEX.leaf.repeat.set(3, 2);

/* 널빤지: 다리와 나루터 바닥 */
TEX.plank = pixelTex(32, (g, s) => {
  const r = mulberry32(29);
  for (let k = 0; k < 4; k++) { g.fillStyle = pick(r, ['#c9995c', '#bd8c52', '#d3a468', '#b58449']); g.fillRect(k * 8, 0, 8, s); g.fillStyle = '#8a6238'; g.fillRect(k * 8 + 7, 0, 1, s); }
  for (let i = 0; i < 30; i++) dot(g, r() * s | 0, r() * s | 0, '#a87b45', s);
});

/* 마룻바닥: 밝은 나무 (도서관 안) */
TEX.floor = pixelTex(32, (g, s) => {
  const r = mulberry32(31);
  for (let k = 0; k < 4; k++) {
    g.fillStyle = pick(r, ['#e6d6b4', '#dccba6', '#ecdcbc', '#d6c49e']); g.fillRect(k * 8, 0, 8, s); g.fillStyle = '#b9a47c'; g.fillRect(k * 8 + 7, 0, 1, s);
    const y = r() * s | 0; g.fillRect(k * 8, y, 7, 1);
  }
  for (let i = 0; i < 24; i++) dot(g, r() * s | 0, r() * s | 0, '#cdb98f', s);
});
