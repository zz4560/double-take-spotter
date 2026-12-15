// Double Take — six hand-coded, procedurally drawn scenes.
// Every scene is drawn twice: variant 0 (original) and variant 1 (altered).
// `alt` is true only for the altered copy, and each difference in `diffs`
// records the exact centre/radius (in 800x600 scene coordinates) where the
// drawing code branches, so hit-testing is precise and fair.

export const W = 800, H = 600;

// Deterministic RNG (mulberry32) so ?seed= reproduces the same decoration.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- tiny drawing helpers ----------
const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const RR = (c, x, y, w, h, r, col) => {
  c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
};
const C = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const E = (c, x, y, rx, ry, col, rot = 0) => {
  c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill();
};
const TRI = (c, x1, y1, x2, y2, x3, y3, col) => {
  c.fillStyle = col; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath(); c.fill();
};
const LINE = (c, x1, y1, x2, y2, col, w = 3) => {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
};
const TXT = (c, s, x, y, size, col, align = 'center', weight = 800) => {
  c.fillStyle = col; c.font = `${weight} ${size}px "Avenir Next","Segoe UI",system-ui,sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
};
function skyGrad(c, stops) {
  const g = c.createLinearGradient(0, 0, 0, H);
  for (const [p, col] of stops) g.addColorStop(p, col);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function cloud(c, x, y, s, col = 'rgba(255,255,255,.92)') {
  E(c, x, y, 46 * s, 20 * s, col); E(c, x - 34 * s, y + 6 * s, 32 * s, 15 * s, col);
  E(c, x + 36 * s, y + 6 * s, 34 * s, 16 * s, col); E(c, x + 2 * s, y - 13 * s, 30 * s, 18 * s, col);
}
function gull(c, x, y, s = 1, col = '#33506b') {
  c.strokeStyle = col; c.lineWidth = 3.4 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 18 * s, y); c.quadraticCurveTo(x - 6 * s, y - 11 * s, x, y);
  c.quadraticCurveTo(x + 6 * s, y - 11 * s, x + 18 * s, y); c.stroke();
}
function pine(c, x, y, s, col = '#1f6f4a', trunk = '#6b4632') {
  R(c, x - 5 * s, y - 26 * s, 10 * s, 26 * s, trunk);
  TRI(c, x - 34 * s, y - 20 * s, x + 34 * s, y - 20 * s, x, y - 92 * s, col);
  TRI(c, x - 27 * s, y - 58 * s, x + 27 * s, y - 58 * s, x, y - 122 * s, col);
  TRI(c, x - 19 * s, y - 94 * s, x + 19 * s, y - 94 * s, x, y - 148 * s, col);
}
function roundTree(c, x, y, s, leaf = '#3d9950') {
  R(c, x - 6 * s, y - 62 * s, 12 * s, 62 * s, '#7a5238');
  C(c, x, y - 96 * s, 42 * s, leaf); C(c, x - 34 * s, y - 74 * s, 30 * s, leaf);
  C(c, x + 34 * s, y - 74 * s, 30 * s, leaf); C(c, x, y - 122 * s, 30 * s, leaf);
  C(c, x - 14 * s, y - 104 * s, 5 * s, '#e4572e'); C(c, x + 18 * s, y - 84 * s, 5 * s, '#e4572e');
  C(c, x + 4 * s, y - 128 * s, 5 * s, '#e4572e');
}
function person(c, x, y, s, shirt, pants, skin = '#f2c29b', hair = '#3a2a20', hat = null) {
  // y = feet
  LINE(c, x - 7 * s, y - 34 * s, x - 8 * s, y, pants, 9 * s);
  LINE(c, x + 7 * s, y - 34 * s, x + 9 * s, y, pants, 9 * s);
  RR(c, x - 13 * s, y - 72 * s, 26 * s, 42 * s, 9 * s, shirt);
  LINE(c, x - 13 * s, y - 64 * s, x - 24 * s, y - 38 * s, shirt, 8 * s);
  LINE(c, x + 13 * s, y - 64 * s, x + 24 * s, y - 40 * s, shirt, 8 * s);
  C(c, x, y - 86 * s, 14 * s, skin);
  c.fillStyle = hair; c.beginPath(); c.arc(x, y - 90 * s, 14 * s, Math.PI, 0); c.fill();
  if (hat) { E(c, x, y - 97 * s, 20 * s, 6 * s, hat); RR(c, x - 12 * s, y - 112 * s, 24 * s, 16 * s, 6 * s, hat); }
}
function cat(c, x, y, s, col = '#4a4a5a') {
  E(c, x, y - 14 * s, 24 * s, 15 * s, col);
  C(c, x + 22 * s, y - 28 * s, 13 * s, col);
  TRI(c, x + 12 * s, y - 38 * s, x + 18 * s, y - 52 * s, x + 24 * s, y - 38 * s, col);
  TRI(c, x + 24 * s, y - 38 * s, x + 32 * s, y - 52 * s, x + 36 * s, y - 36 * s, col);
  c.strokeStyle = col; c.lineWidth = 7 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 22 * s, y - 18 * s);
  c.quadraticCurveTo(x - 44 * s, y - 34 * s, x - 38 * s, y - 56 * s); c.stroke();
  C(c, x + 26 * s, y - 30 * s, 2.4 * s, '#ffe9a8');
}
function flower(c, x, y, s, petal) {
  LINE(c, x, y, x, y - 22 * s, '#2e7d46', 3.4 * s);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    C(c, x + Math.cos(a) * 8 * s, y - 28 * s + Math.sin(a) * 8 * s, 6.5 * s, petal);
  }
  C(c, x, y - 28 * s, 5 * s, '#f7c948');
}
function lampPost(c, x, y, s, lit, col = '#2c3550') {
  LINE(c, x, y, x, y - 108 * s, col, 6 * s);
  if (lit) { const g = c.createRadialGradient(x, y - 118 * s, 2, x, y - 118 * s, 42 * s);
    g.addColorStop(0, 'rgba(255,214,120,.85)'); g.addColorStop(1, 'rgba(255,214,120,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y - 118 * s, 42 * s, 0, 7); c.fill(); }
  C(c, x, y - 118 * s, 11 * s, lit ? '#ffd678' : '#cfd6e4');
  TRI(c, x - 15 * s, y - 126 * s, x + 15 * s, y - 126 * s, x, y - 142 * s, col);
}
function windowPane(c, x, y, w, h, lit = '#bfe6f2') {
  R(c, x - 3, y - 3, w + 6, h + 6, '#ffffff'); R(c, x, y, w, h, lit);
  LINE(c, x + w / 2, y, x + w / 2, y + h, '#ffffff', 3);
  LINE(c, x, y + h / 2, x + w, y + h / 2, '#ffffff', 3);
}

// ============================ LEVEL 1 · SEASIDE CAFÉ ============================
function drawCafe(c, alt, rand) {
  skyGrad(c, [[0, '#7fd4f2'], [0.45, '#c9f0fb'], [0.62, '#eafafc']]);
  // sun with rays
  C(c, 92, 86, 40, '#ffd93b'); C(c, 92, 86, 52, 'rgba(255,217,59,.30)');
  cloud(c, 300, 74, 1); cloud(c, 560, 52, 0.8); cloud(c, 712, 118, 0.65);
  gull(c, 392, 128, 1); gull(c, 452, 100, 0.8);
  if (!alt) gull(c, 505, 150, 1.1);               // DIFF: gull vanishes
  // sea
  const sea = c.createLinearGradient(0, 300, 0, 452);
  sea.addColorStop(0, '#1b9aaa'); sea.addColorStop(1, '#57c4d6');
  c.fillStyle = sea; c.fillRect(0, 300, W, 152);
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = 20 + rand() * 760, y = 318 + rand() * 118;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 5, x + 28, y); c.stroke();
  }
  // sailboat (DIFF: sail colour)
  LINE(c, 628, 196, 628, 306, '#6b4632', 5);
  TRI(c, 634, 202, 634, 298, 700, 298, alt ? '#128091' : '#e4572e');
  TRI(c, 622, 216, 622, 298, 574, 298, '#ffffff');
  c.fillStyle = '#274156'; c.beginPath();
  c.moveTo(566, 306); c.lineTo(712, 306); c.lineTo(688, 332); c.lineTo(588, 332); c.closePath(); c.fill();
  R(c, 566, 300, 146, 8, '#f2b705');
  // distant headland + lighthouse silhouette
  TRI(c, 742, 300, 800, 238, 800, 300, '#4f8f7b');
  R(c, 772, 196, 18, 46, '#ffffff'); R(c, 772, 208, 18, 9, '#e4572e'); R(c, 772, 226, 18, 9, '#e4572e');
  C(c, 781, 190, 8, '#ffd93b');
  // sand
  c.fillStyle = '#f7dfae'; c.beginPath();
  c.moveTo(0, 452); c.quadraticCurveTo(400, 428, 800, 452); c.lineTo(800, 600); c.lineTo(0, 600); c.fill();
  for (let i = 0; i < 40; i++) C(c, rand() * 800, 470 + rand() * 120, 2.2, 'rgba(190,150,90,.5)');
  // café building
  R(c, 52, 252, 300, 238, '#fff3df');
  R(c, 52, 252, 300, 16, '#e8b04b');
  TRI(c, 36, 256, 368, 256, 202, 196, '#c75146');
  R(c, 182, 168, 40, 34, '#a9714b'); // chimney-ish vent
  // sign (DIFF: number 12 -> 17)
  RR(c, 108, 272, 188, 44, 10, '#274156');
  TXT(c, alt ? 'CAFÉ · 17' : 'CAFÉ · 12', 202, 295, 30, '#ffd93b');
  windowPane(c, 76, 338, 62, 74); windowPane(c, 266, 338, 62, 74, '#ffe9b8');
  RR(c, 172, 352, 60, 138, 8, '#128091'); C(c, 222, 424, 5, '#ffd93b');
  windowPane(c, 184, 366, 36, 44);
  // awning (DIFF: stripe colour)
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i % 2 ? '#ffffff' : (alt ? '#2e6fd8' : '#e4572e');
    c.beginPath();
    c.moveTo(60 + i * 36, 330); c.lineTo(96 + i * 36, 330);
    c.lineTo(102 + i * 36, 362); c.lineTo(54 + i * 36, 362); c.closePath(); c.fill();
  }
  // terrace tables + parasols
  const table = (x, y, umb) => {
    LINE(c, x, y, x, y - 66, '#8a6a4a', 5);
    c.fillStyle = umb; c.beginPath(); c.arc(x, y - 62, 54, Math.PI, 0); c.fill();
    for (let i = -2; i <= 2; i++) LINE(c, x, y - 116, x + i * 26, y - 64, 'rgba(255,255,255,.7)', 3);
    E(c, x, y - 18, 40, 9, '#ffffff'); R(c, x - 4, y - 18, 8, 20, '#8a6a4a');
    C(c, x - 16, y - 26, 7, '#e4572e'); C(c, x + 14, y - 26, 7, '#128091');
  };
  table(452, 512, '#f2b705'); table(596, 534, '#ef6f9c');
  person(c, 416, 528, 0.92, '#2e6fd8', '#274156');
  person(c, 640, 548, 0.92, '#f2b705', '#c75146', '#8a5a3b', '#1c1c28', '#ffffff');
  person(c, 118, 540, 0.95, '#7bc950', '#274156', '#f2c29b', '#6b4632');
  cat(c, 300, 556, 0.9, '#e8913a');
  // palm
  c.strokeStyle = '#8a6a4a'; c.lineWidth = 13; c.lineCap = 'round';
  c.beginPath(); c.moveTo(726, 560); c.quadraticCurveTo(714, 452, 742, 372); c.stroke();
  c.strokeStyle = '#2e9e5b'; c.lineWidth = 9;
  for (const [dx, dy] of [[-86, -34], [-52, -62], [0, -74], [56, -58], [88, -26], [-92, 6], [94, 10]]) {
    c.beginPath(); c.moveTo(742, 372);
    c.quadraticCurveTo(742 + dx * 0.6, 372 + dy, 742 + dx, 372 + dy + 42); c.stroke();
  }
  C(c, 734, 384, 9, '#6b4632'); C(c, 752, 386, 9, '#6b4632');
  // beach ball (DIFF: missing)
  if (!alt) {
    C(c, 512, 558, 24, '#ffffff');
    c.fillStyle = '#e4572e'; c.beginPath(); c.moveTo(512, 558);
    c.arc(512, 558, 24, -2.4, -0.7); c.fill();
    c.fillStyle = '#2e6fd8'; c.beginPath(); c.moveTo(512, 558);
    c.arc(512, 558, 24, 0.4, 2.0); c.fill();
    C(c, 512, 558, 6, '#f2b705');
  }
  // bucket & spade, starfish, shells
  TRI(c, 664, 556, 700, 556, 694, 592, '#ef6f9c'); TRI(c, 664, 556, 700, 556, 670, 592, '#e4572e');
  LINE(c, 716, 592, 734, 560, '#2e6fd8', 6); E(c, 738, 554, 10, 14, '#2e6fd8', 0.5);
  TXT(c, '★', 382, 572, 30, '#f2994a'); TXT(c, '★', 168, 584, 22, '#ef6f9c');
}

// ============================ LEVEL 2 · MOUNTAIN CABIN ============================
function drawCabin(c, alt, rand) {
  skyGrad(c, [[0, '#a8dcf0'], [0.5, '#dff3f8'], [1, '#eef9ee']]);
  C(c, 712, 78, 34, '#ffd93b'); C(c, 712, 78, 46, 'rgba(255,217,59,.3)');
  cloud(c, 150, 66, 0.9); cloud(c, 470, 48, 0.7);
  gull(c, 330, 96, 0.8, '#4a6a85');
  // mountains
  TRI(c, -60, 380, 240, 96, 540, 380, '#7d9bb5');
  TRI(c, 196, 150, 240, 96, 288, 152, '#ffffff');
  TRI(c, 226, 168, 258, 132, 292, 170, '#ffffff');
  TRI(c, 300, 390, 580, 130, 860, 390, '#6888a6');
  TRI(c, 532, 182, 580, 130, 630, 184, '#ffffff');
  TRI(c, 560, 198, 592, 164, 626, 200, '#ffffff');
  TRI(c, 60, 400, 330, 200, 600, 400, '#5d8a72');
  // meadow + lake
  R(c, 0, 392, W, 208, '#79bd6e');
  E(c, 620, 520, 210, 66, '#8fd0e8'); E(c, 620, 512, 196, 56, '#a8dcf2');
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const x = 470 + rand() * 300, y = 486 + rand() * 62;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 12, y - 4, x + 24, y); c.stroke();
  }
  // rowboat (DIFF: hull colour)
  c.fillStyle = alt ? '#2e6fd8' : '#c75146'; c.beginPath();
  c.moveTo(566, 516); c.lineTo(680, 516); c.lineTo(656, 542); c.lineTo(590, 542); c.closePath(); c.fill();
  R(c, 566, 510, 114, 8, '#8a6a4a');
  LINE(c, 640, 514, 690, 486, '#8a6a4a', 5); E(c, 696, 482, 8, 14, '#8a6a4a', 0.7);
  // cabin
  R(c, 120, 340, 280, 168, '#a9714b');
  for (let y = 356; y < 508; y += 24) LINE(c, 120, y, 400, y, 'rgba(90,55,30,.45)', 3);
  TRI(c, 96, 348, 424, 348, 260, 252, '#6e4a2f');
  TRI(c, 96, 348, 424, 348, 260, 252, 'rgba(255,255,255,.0)');
  c.strokeStyle = '#54382a'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(96, 348); c.lineTo(260, 252); c.lineTo(424, 348); c.stroke();
  // chimney + smoke (DIFF: smoke missing)
  R(c, 336, 240, 34, 62, '#8d8d99'); R(c, 330, 232, 46, 12, '#6d6d7a');
  if (!alt) {
    C(c, 356, 214, 15, 'rgba(255,255,255,.9)'); C(c, 372, 188, 20, 'rgba(255,255,255,.85)');
    C(c, 396, 158, 26, 'rgba(255,255,255,.75)'); C(c, 428, 126, 32, 'rgba(255,255,255,.6)');
  }
  // door + windows (DIFF: curtain colour)
  RR(c, 236, 404, 52, 104, 8, '#5d3d26'); C(c, 278, 458, 5, '#f2b705');
  windowPane(c, 146, 380, 54, 60, '#ffe9b8');
  R(c, 146, 380, 14, 60, alt ? '#2e9e5b' : '#e4572e');
  R(c, 186, 380, 14, 60, alt ? '#2e9e5b' : '#e4572e');
  windowPane(c, 322, 380, 54, 60, '#ffe9b8');
  R(c, 322, 380, 14, 60, '#e4572e'); R(c, 362, 380, 14, 60, '#e4572e');
  // porch, lantern, woodpile
  R(c, 104, 504, 312, 14, '#7a5238');
  lampPost(c, 452, 522, 0.8, true);
  for (let rI = 0; rI < 3; rI++) for (let i = 0; i < 4 - rI; i++) {
    C(c, 56 + i * 26 + rI * 13, 496 - rI * 22, 12, '#c99a68');
    C(c, 56 + i * 26 + rI * 13, 496 - rI * 22, 6, '#a9714b');
  }
  // signpost (DIFF: number)
  LINE(c, 486, 560, 486, 452, '#6b4632', 8);
  RR(c, 430, 448, 116, 36, 8, '#8a6a4a');
  TXT(c, alt ? 'PINE · 8' : 'PINE · 3', 488, 467, 22, '#fff3df');
  // pines (DIFF: one pine much taller)
  pine(c, 66, 420, 1.15); pine(c, 470, 430, 0.95); pine(c, 760, 446, 1.25);
  pine(c, 706, 420, 0.85, '#2a7d55'); pine(c, 36, 500, 0.8, '#2a7d55');
  pine(c, 540, 452, alt ? 1.55 : 0.9);
  // deer (DIFF: missing)
  if (!alt) {
    const x = 268, y = 566;
    E(c, x, y - 42, 42, 24, '#b07a4f');
    LINE(c, x - 28, y - 24, x - 30, y, '#96653f', 8); LINE(c, x + 28, y - 24, x + 30, y, '#96653f', 8);
    LINE(c, x + 34, y - 54, x + 52, y - 88, '#b07a4f', 15);
    E(c, x + 60, y - 92, 17, 12, '#b07a4f', -0.4);
    c.strokeStyle = '#7a5238'; c.lineWidth = 4; c.lineCap = 'round';
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(x + 52, y - 100);
      c.quadraticCurveTo(x + 52 + s * 8, y - 126, x + 44 + s * 16, y - 138); c.stroke();
      LINE(c, x + 50 + s * 6, y - 118, x + 38 + s * 18, y - 124, '#7a5238', 3.4);
    }
    C(c, x + 66, y - 96, 3.4, '#2b2b33'); C(c, x - 44, y - 52, 8, '#ffffff');
    C(c, x - 8, y - 50, 5, 'rgba(255,255,255,.8)'); C(c, x + 14, y - 36, 5, 'rgba(255,255,255,.8)');
  }
  // mushrooms + flowers + fence
  for (const [x, y] of [[150, 566], [180, 580], [690, 584]]) {
    R(c, x - 5, y - 14, 10, 14, '#fff3df');
    c.fillStyle = '#e4572e'; c.beginPath(); c.arc(x, y - 14, 17, Math.PI, 0); c.fill();
    C(c, x - 7, y - 22, 3.4, '#fff'); C(c, x + 6, y - 26, 3, '#fff');
  }
  for (let i = 0; i < 16; i++)
    flower(c, 24 + rand() * 750, 536 + rand() * 54, 0.8, ['#ef6f9c', '#f7c948', '#ffffff', '#b388eb'][i % 4]);
  for (let x = 560; x <= 776; x += 36) { R(c, x, 428, 8, 44, '#8a6a4a'); TRI(c, x, 428, x + 8, 428, x + 4, 418, '#8a6a4a'); }
  LINE(c, 556, 444, 788, 444, '#8a6a4a', 6); LINE(c, 556, 462, 788, 462, '#8a6a4a', 6);
  person(c, 420, 560, 0.9, '#c75146', '#274156', '#8a5a3b', '#1c1c28', '#f2b705');
}

// ============================ LEVEL 3 · CITY STREET ============================
function drawCity(c, alt, rand) {
  skyGrad(c, [[0, '#8ec9e8'], [0.55, '#cfe9f5'], [1, '#fdeeda']]);
  C(c, 96, 74, 32, '#ffd93b'); cloud(c, 330, 62, 0.85); cloud(c, 640, 88, 0.7);
  // back buildings
  const bld = (x, w, h, col, litRatio) => {
    R(c, x, 430 - h, w, h, col);
    for (let wy = 430 - h + 18; wy < 412; wy += 34)
      for (let wx = x + 12; wx < x + w - 18; wx += 30)
        R(c, wx, wy, 18, 22, rand() < litRatio ? '#ffe9a8' : '#a9c8dc');
  };
  bld(-10, 130, 300, '#b0899e', 0.25); bld(128, 110, 240, '#8fa8c8', 0.3);
  bld(560, 120, 330, '#a8b8a0', 0.2); bld(688, 130, 270, '#c8a888', 0.3);
  // clock tower (DIFF: clock hands)
  R(c, 356, 150, 88, 280, '#d9b48a'); TRI(c, 344, 154, 456, 154, 400, 84, '#8a4a3a');
  C(c, 400, 196, 34, '#ffffff'); c.strokeStyle = '#274156'; c.lineWidth = 4;
  c.beginPath(); c.arc(400, 196, 34, 0, 7); c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    LINE(c, 400 + Math.cos(a) * 27, 196 + Math.sin(a) * 27, 400 + Math.cos(a) * 31, 196 + Math.sin(a) * 31, '#274156', 3);
  }
  LINE(c, 400, 196, 400, 174, '#274156', 5);                       // minute hand up
  if (alt) LINE(c, 400, 196, 416, 206, '#e4572e', 5);              // hour hand 4
  else LINE(c, 400, 196, 384, 206, '#e4572e', 5);                  // hour hand 8
  C(c, 400, 196, 4, '#274156');
  windowPane(c, 380, 262, 40, 52); RR(c, 378, 366, 44, 64, 20, '#6e4a2f');
  // shops with signs
  R(c, 8, 330, 200, 104, '#fff3df'); R(c, 8, 330, 200, 34, '#128091');
  TXT(c, 'BAKERY', 108, 348, 24, '#ffffff');
  windowPane(c, 26, 376, 66, 48, '#ffe9b8'); windowPane(c, 116, 376, 66, 48, '#ffe9b8');
  TXT(c, '🥐', 59, 402, 30, '#000'); TXT(c, '🍰', 149, 402, 30, '#000');
  R(c, 600, 330, 192, 104, '#fdeeda'); R(c, 600, 330, 192, 34, '#c75146');
  TXT(c, 'BOOKS', 696, 348, 24, '#ffffff');
  windowPane(c, 618, 376, 66, 48); windowPane(c, 708, 376, 66, 48, '#ffe9b8');
  for (let i = 0; i < 5; i++) R(c, 626 + i * 12, 392, 9, 30, ['#e4572e', '#2e6fd8', '#2e9e5b', '#f2b705', '#7b4fa6'][i]);
  // billboard (DIFF: star missing)
  R(c, 238, 196, 104, 72, '#274156'); R(c, 244, 202, 92, 60, '#7fd4f2');
  TXT(c, 'JAZZ', 290, 222, 26, '#274156'); TXT(c, 'FEST', 290, 248, 22, '#c75146');
  if (!alt) TXT(c, '★', 322, 214, 26, '#f2b705');
  LINE(c, 262, 268, 262, 330, '#6d6d7a', 7); LINE(c, 318, 268, 318, 330, '#6d6d7a', 7);
  // one lit window high up (DIFF)
  R(c, 730, 212, 18, 22, alt ? '#ffe9a8' : '#a9c8dc');
  // street
  R(c, 0, 434, W, 166, '#5a6274'); R(c, 0, 434, W, 26, '#c9cdd8');
  for (let x = 16; x < 800; x += 72) R(c, x, 528, 42, 9, '#f7e9a8');
  // zebra crossing
  for (let i = 0; i < 5; i++) {
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath();
    c.moveTo(330 + i * 34, 600); c.lineTo(348 + i * 34, 600);
    c.lineTo(356 + i * 30, 468); c.lineTo(340 + i * 30, 468); c.closePath(); c.fill();
  }
  // bus (DIFF: route number)
  RR(c, 36, 452, 238, 104, 18, '#2e9e5b');
  RR(c, 36, 452, 238, 40, 18, '#37b06a');
  for (let i = 0; i < 4; i++) RR(c, 52 + i * 52, 462, 42, 34, 6, '#cfeef5');
  RR(c, 228, 462, 36, 62, 6, '#cfeef5');
  C(c, 92, 556, 21, '#2b2b33'); C(c, 92, 556, 10, '#c9cdd8');
  C(c, 222, 556, 21, '#2b2b33'); C(c, 222, 556, 10, '#c9cdd8');
  RR(c, 120, 506, 74, 34, 8, '#ffffff');
  TXT(c, alt ? '42' : '24', 157, 524, 28, '#274156');
  C(c, 48, 530, 7, '#ffe9a8');
  // taxi (DIFF: colour)
  const taxi = alt ? '#ef6f9c' : '#f2b705';
  RR(c, 520, 500, 196, 52, 16, taxi);
  c.fillStyle = taxi; c.beginPath();
  c.moveTo(556, 502); c.lineTo(584, 462); c.lineTo(664, 462); c.lineTo(692, 502); c.closePath(); c.fill();
  RR(c, 590, 470, 32, 28, 5, '#cfeef5'); RR(c, 628, 470, 32, 28, 5, '#cfeef5');
  RR(c, 600, 440, 48, 20, 6, '#ffffff'); TXT(c, 'TAXI', 624, 451, 14, '#274156');
  C(c, 566, 552, 20, '#2b2b33'); C(c, 566, 552, 9, '#c9cdd8');
  C(c, 672, 552, 20, '#2b2b33'); C(c, 672, 552, 9, '#c9cdd8');
  C(c, 708, 522, 7, '#ffe9a8'); R(c, 520, 516, 196, 7, 'rgba(0,0,0,.18)');
  // traffic light (DIFF: which lamp is lit)
  LINE(c, 492, 560, 492, 392, '#2c3550', 8);
  RR(c, 472, 316, 40, 82, 10, '#2c3550');
  C(c, 492, 334, 11, alt ? '#5a2a2a' : '#e33f2e');
  C(c, 492, 357, 11, '#5a4a2a');
  C(c, 492, 380, 11, alt ? '#2ee66b' : '#245a38');
  // people + dog (DIFF: dog missing)
  person(c, 318, 500, 0.95, '#e4572e', '#274156');
  person(c, 372, 512, 0.9, '#7b4fa6', '#2c3550', '#8a5a3b', '#1c1c28');
  person(c, 762, 506, 0.92, '#128091', '#5a3a2a', '#f2c29b', '#c75146', '#f2b705');
  if (!alt) {
    const x = 420, y = 528;
    E(c, x, y - 18, 30, 17, '#c99a68'); C(c, x + 30, y - 34, 15, '#c99a68');
    E(c, x + 22, y - 40, 7, 13, '#8a6a4a', 0.4);
    LINE(c, x - 20, y - 8, x - 20, y + 8, '#a9714b', 7); LINE(c, x + 18, y - 8, x + 18, y + 8, '#a9714b', 7);
    c.strokeStyle = '#c99a68'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - 28, y - 26); c.quadraticCurveTo(x - 46, y - 40, x - 42, y - 54); c.stroke();
    C(c, x + 36, y - 38, 3, '#2b2b33'); R(c, x + 16, y - 30, 16, 7, '#e4572e');
  }
  roundTree(c, 252, 452, 0.85); lampPost(c, 468, 470, 0.85, false);
  // pigeons
  for (const [x, y] of [[300, 574], [338, 586], [700, 584]]) {
    E(c, x, y - 8, 13, 9, '#8fa3b8'); C(c, x + 12, y - 16, 6, '#6d87a0');
    TRI(c, x - 12, y - 10, x - 26, y - 16, x - 12, y - 2, '#6d87a0');
  }
}

// ============================ LEVEL 4 · GARDEN PARTY ============================
function drawGarden(c, alt, rand) {
  skyGrad(c, [[0, '#9fdcf5'], [0.5, '#dcf5e3'], [1, '#eafbe7']]);
  C(c, 724, 72, 34, '#ffd93b'); C(c, 724, 72, 47, 'rgba(255,217,59,.3)');
  cloud(c, 160, 64, 0.95); cloud(c, 470, 48, 0.75);
  // lawn with mowing stripes
  for (let i = 0; i < 8; i++) R(c, i * 100, 360, 100, 240, i % 2 ? '#7cc96f' : '#8fd47f');
  // hedge backdrop
  for (let x = 20; x < 800; x += 56) C(c, x, 372, 40, '#3d8a4e');
  for (let x = 48; x < 800; x += 56) C(c, x, 352, 34, '#479c5a');
  for (let i = 0; i < 26; i++) C(c, rand() * 800, 336 + rand() * 52, 4, ['#ef6f9c', '#ffffff', '#f7c948'][i % 3]);
  // gazebo (DIFF: flag colour)
  R(c, 96, 300, 10, 150, '#ffffff'); R(c, 286, 300, 10, 150, '#ffffff');
  R(c, 140, 312, 8, 138, '#e8e2d2'); R(c, 244, 312, 8, 138, '#e8e2d2');
  TRI(c, 66, 306, 326, 306, 196, 214, '#c75146');
  TRI(c, 66, 306, 326, 306, 196, 214, 'rgba(255,255,255,.08)');
  LINE(c, 196, 214, 196, 172, '#6d6d7a', 4);
  TRI(c, 196, 172, 196, 198, 240, 185, alt ? '#2e6fd8' : '#f2b705');
  R(c, 88, 446, 216, 12, '#d9c9a8');
  // bunting under gazebo roof
  c.strokeStyle = 'rgba(90,70,50,.6)'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(100, 312); c.quadraticCurveTo(196, 344, 292, 312); c.stroke();
  const buntCols = ['#e4572e', '#f2b705', '#128091', '#ef6f9c', '#7bc950'];
  for (let i = 0; i < 7; i++) {
    const x = 116 + i * 27, y = 322 + Math.sin(i / 6 * Math.PI) * 12;
    TRI(c, x, y, x + 20, y + 2, x + 10, y + 24, buntCols[i % 5]);
  }
  // picnic table with teapot & cake
  R(c, 140, 412, 112, 10, '#ffffff');
  LINE(c, 156, 422, 146, 452, '#8a6a4a', 6); LINE(c, 236, 422, 246, 452, '#8a6a4a', 6);
  E(c, 176, 398, 17, 13, '#128091'); C(c, 176, 384, 6, '#128091');
  TRI(c, 192, 394, 208, 386, 194, 406, '#128091');
  R(c, 208, 392, 34, 20, '#ffffff'); R(c, 208, 392, 34, 7, '#ef6f9c');
  C(c, 225, 386, 6, '#e33f2e');
  person(c, 120, 470, 0.85, '#ef6f9c', '#ffffff', '#8a5a3b', '#1c1c28');
  // fountain (DIFF: water arcs missing)
  E(c, 520, 512, 118, 34, '#b9c4d4'); E(c, 520, 504, 106, 28, '#8fd0e8');
  R(c, 510, 420, 20, 78, '#b9c4d4');
  E(c, 520, 424, 52, 15, '#b9c4d4'); E(c, 520, 420, 44, 12, '#8fd0e8');
  C(c, 520, 398, 13, '#b9c4d4');
  if (!alt) {
    c.strokeStyle = 'rgba(90,190,230,.9)'; c.lineWidth = 4.4; c.lineCap = 'round';
    for (const dx of [-86, -52, 52, 86]) {
      c.beginPath(); c.moveTo(520, 392);
      c.quadraticCurveTo(520 + dx * 0.7, 372, 520 + dx, 496); c.stroke();
    }
    for (const dx of [-34, 34]) {
      c.beginPath(); c.moveTo(520, 392);
      c.quadraticCurveTo(520 + dx * 0.8, 380, 520 + dx, 416); c.stroke();
    }
  }
  // sunflowers (DIFF: one sunflower missing)
  const sunflower = (x, y, s) => {
    LINE(c, x, y, x, y - 86 * s, '#2e7d46', 6 * s);
    E(c, x - 16 * s, y - 44 * s, 16 * s, 8 * s, '#3d9950', -0.6);
    E(c, x + 16 * s, y - 60 * s, 16 * s, 8 * s, '#3d9950', 0.6);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      E(c, x + Math.cos(a) * 22 * s, y - 96 * s + Math.sin(a) * 22 * s, 13 * s, 7 * s, '#f7c948', a);
    }
    C(c, x, y - 96 * s, 17 * s, '#6e4a2f');
  };
  sunflower(372, 540, 1); sunflower(424, 556, 0.85);
  if (!alt) sunflower(668, 548, 1.05);
  sunflower(724, 566, 0.8);
  // flower beds (DIFF: bed colour pink -> purple)
  E(c, 150, 560, 130, 38, '#6e4a2f');
  for (let i = 0; i < 22; i++)
    flower(c, 48 + rand() * 204, 536 + rand() * 44, 0.95, i % 3 ? '#ef6f9c' : '#ffffff');
  E(c, 664, 470, 96, 30, '#6e4a2f');
  for (let i = 0; i < 16; i++)
    flower(c, 592 + rand() * 144, 450 + rand() * 36, 0.9,
      alt ? (i % 3 ? '#9b6dd6' : '#ffffff') : (i % 3 ? '#e4572e' : '#f7c948'));
  // birdhouse (DIFF: roof colour)
  LINE(c, 352, 470, 352, 392, '#8a6a4a', 8);
  R(c, 322, 330, 60, 64, '#f2b705');
  TRI(c, 312, 334, 392, 334, 352, 292, alt ? '#128091' : '#c75146');
  C(c, 352, 358, 13, '#5d3d26'); LINE(c, 352, 382, 352, 394, '#8a6a4a', 5);
  C(c, 352, 352, 8, '#5aa7d6'); E(c, 352, 366, 9, 7, '#8fd0e8');
  // butterflies (DIFF: one changes colour)
  const butterfly = (x, y, col) => {
    E(c, x - 14, y - 8, 15, 10, col, -0.6); E(c, x + 14, y - 8, 15, 10, col, 0.6);
    E(c, x - 11, y + 9, 11, 8, col, 0.5); E(c, x + 11, y + 9, 11, 8, col, -0.5);
    E(c, x, y, 4, 14, '#2b2b33');
  };
  butterfly(470, 250, alt ? '#2ee6a8' : '#b388eb');
  butterfly(640, 300, '#f2994a'); butterfly(250, 150, '#5aa7d6');
  // bench, watering can, cat (DIFF: cat missing), trees, bees
  R(c, 430, 330, 104, 10, '#a9714b'); R(c, 430, 306, 104, 9, '#a9714b'); R(c, 430, 320, 104, 8, '#a9714b');
  R(c, 438, 340, 9, 34, '#5d3d26'); R(c, 516, 340, 9, 34, '#5d3d26');
  E(c, 584, 560, 26, 20, '#128091'); TRI(c, 606, 548, 644, 528, 610, 566, '#128091');
  c.strokeStyle = '#128091'; c.lineWidth = 6;
  c.beginPath(); c.arc(566, 548, 17, Math.PI * 0.7, Math.PI * 1.7); c.stroke();
  if (!alt) cat(c, 330, 584, 1, '#3a3a4a');
  roundTree(c, 764, 430, 1.05); roundTree(c, 40, 440, 0.9, '#479c5a');
  for (const [x, y] of [[520, 180], [580, 220]]) {
    E(c, x, y, 11, 8, '#f7c948'); R(c, x - 3, y - 8, 5, 16, '#2b2b33');
    E(c, x - 2, y - 12, 9, 5, 'rgba(255,255,255,.85)', -0.5);
  }
  person(c, 612, 420, 0.88, '#2e6fd8', '#ffffff', '#f2c29b', '#6b4632', '#f7e9a8');
}

// ============================ LEVEL 5 · NIGHT MARKET ============================
function drawMarket(c, alt, rand) {
  skyGrad(c, [[0, '#141b3d'], [0.55, '#27335f'], [1, '#3d3a63']]);
  for (let i = 0; i < 90; i++) {
    const x = rand() * 800, y = rand() * 300;
    C(c, x, y, rand() * 1.9 + 0.6, 'rgba(255,255,255,.85)');
  }
  // moon (DIFF: crescent -> full)
  C(c, 700, 84, 36, '#f7e9a8');
  if (!alt) C(c, 722, 72, 32, '#1a2148');
  else { C(c, 688, 74, 7, 'rgba(200,180,120,.6)'); C(c, 712, 98, 5, 'rgba(200,180,120,.6)'); }
  // rooftops silhouette
  R(c, -10, 250, 180, 160, '#1e2647'); R(c, 620, 236, 190, 174, '#1e2647');
  for (let i = 0; i < 14; i++)
    R(c, 16 + (i % 4) * 40, 276 + Math.floor(i / 4) * 36, 18, 22, rand() < 0.6 ? '#ffd678' : '#2c3866');
  for (let i = 0; i < 12; i++)
    R(c, 644 + (i % 4) * 40, 262 + Math.floor(i / 4) * 36, 18, 22, rand() < 0.6 ? '#ffd678' : '#2c3866');
  // string lights (DIFF: one bulb colour)
  const bulbCols = ['#ffd93b', '#ef6f9c', '#5ad6e6', '#ffb35c'];
  for (const [y0, sag] of [[150, 46], [206, 38]]) {
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(-6, y0); c.quadraticCurveTo(400, y0 + sag * 2, 806, y0 - 8); c.stroke();
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, x = -6 + t * 812;
      const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag * 2) + t * t * (y0 - 8);
      let col = bulbCols[i % 4];
      if (alt && y0 === 150 && i === 11) col = '#7CFC00';
      const g = c.createRadialGradient(x, y + 10, 1, x, y + 10, 17);
      g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y + 10, 17, 0, 7); c.fill();
      C(c, x, y + 10, 5.4, col);
    }
  }
  // ground
  R(c, 0, 470, W, 130, '#4a3f57'); R(c, 0, 470, W, 10, '#5d5170');
  for (let x = 30; x < 800; x += 90) LINE(c, x, 600, x + 44, 482, 'rgba(255,255,255,.08)', 8);
  // stalls
  const stall = (x, awnA, awnB, sign, signCol) => {
    R(c, x, 356, 196, 122, '#6e4a2f');
    R(c, x + 8, 398, 180, 80, '#8a6a4a');
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? awnB : awnA;
      c.beginPath();
      c.moveTo(x - 12 + i * 37, 356); c.lineTo(x + 25 + i * 37, 356);
      c.lineTo(x + 18 + i * 37, 316); c.lineTo(x - 4 + i * 37, 316); c.closePath(); c.fill();
    }
    RR(c, x + 34, 360, 128, 34, 8, '#241d33');
    TXT(c, sign, x + 98, 378, 21, signCol);
  };
  // left stall: fruit (DIFF: orange pile -> apples red is subtle; use green->red grapes)
  stall(28, '#e4572e', '#fff3df', 'FRUIT', '#ffd93b');
  for (let rI = 0; rI < 3; rI++) for (let i = 0; i < 5 - rI; i++)
    C(c, 62 + i * 26 + rI * 13, 462 - rI * 20, 13, '#f2994a');
  for (let rI = 0; rI < 3; rI++) for (let i = 0; i < 4 - rI; i++)
    C(c, 176 + i * 24 + rI * 12, 462 - rI * 19, 12, alt ? '#e33f2e' : '#7bc950');
  // middle stall: noodles (DIFF: price)
  stall(302, '#128091', '#fff3df', alt ? 'NOODLES ¥6' : 'NOODLES ¥9', '#5ad6e6');
  E(c, 352, 452, 30, 13, '#ffffff'); E(c, 352, 446, 26, 10, '#f7c948');
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3.4; c.lineCap = 'round';
  for (const dx of [-12, 0, 12]) {
    c.beginPath(); c.moveTo(352 + dx, 432);
    c.quadraticCurveTo(352 + dx - 7, 416, 352 + dx, 402); c.stroke();
  }
  E(c, 446, 452, 30, 13, '#ffffff'); E(c, 446, 446, 26, 10, '#e4572e');
  person(c, 400, 420, 0.8, '#ffffff', '#2c3550', '#f2c29b', '#1c1c28', '#e4572e');
  RR(c, 336, 360, 128, 34, 8, '#241d33');
  TXT(c, alt ? 'NOODLES ¥6' : 'NOODLES ¥9', 400, 378, 21, '#5ad6e6');
  // right stall: lanterns (DIFF: awning pattern stripes -> solid teal)
  if (alt) stall(576, '#128091', '#128091', 'LANTERNS', '#ef6f9c');
  else stall(576, '#7b4fa6', '#fff3df', 'LANTERNS', '#ef6f9c');
  const lantern = (x, y, col) => {
    LINE(c, x, y - 34, x, y - 18, '#2b2b33', 3);
    E(c, x, y, 17, 21, col);
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2;
    for (const dx of [-9, 0, 9]) { c.beginPath(); c.moveTo(x + dx, y - 19); c.quadraticCurveTo(x + dx * 1.5, y, x + dx, y + 19); c.stroke(); }
    LINE(c, x, y + 21, x, y + 34, '#f2b705', 3.4);
  };
  lantern(618, 446, '#e33f2e'); lantern(674, 452, '#f2b705'); lantern(730, 446, '#ef6f9c');
  // big hanging lantern (DIFF: colour)
  lantern(258, 286, alt ? '#5ad6e6' : '#e33f2e');
  E(c, 258, 286, 17, 21, alt ? 'rgba(90,214,230,.0)' : 'rgba(227,63,46,0)');
  // crates + cat (DIFF: cat missing)
  R(c, 238, 516, 64, 48, '#8a6a4a'); R(c, 238, 516, 64, 10, '#6e4a2f');
  R(c, 252, 474, 64, 44, '#a9714b'); R(c, 252, 474, 64, 10, '#7a5238');
  if (!alt) cat(c, 282, 474, 0.95, '#8a8aa0');
  // scooter (DIFF: colour)
  const sc = alt ? '#f2b705' : '#e4572e';
  C(c, 560, 566, 19, '#2b2b33'); C(c, 560, 566, 8, '#c9cdd8');
  C(c, 668, 566, 19, '#2b2b33'); C(c, 668, 566, 8, '#c9cdd8');
  c.fillStyle = sc; c.beginPath();
  c.moveTo(560, 566); c.quadraticCurveTo(590, 512, 640, 520);
  c.quadraticCurveTo(676, 526, 668, 566); c.lineTo(646, 566);
  c.quadraticCurveTo(620, 540, 586, 566); c.closePath(); c.fill();
  RR(c, 584, 500, 62, 16, 8, '#2b2b33');
  LINE(c, 652, 522, 668, 478, sc, 9); LINE(c, 668, 478, 646, 470, '#2b2b33', 6);
  C(c, 660, 492, 9, '#ffe9a8');
  // crowd
  person(c, 130, 574, 0.95, '#f2b705', '#27335f', '#8a5a3b', '#1c1c28');
  person(c, 196, 586, 0.9, '#ef6f9c', '#2c3550');
  person(c, 470, 580, 0.95, '#5ad6e6', '#241d33', '#f2c29b', '#6b4632');
  person(c, 756, 584, 0.9, '#7bc950', '#27335f', '#8a5a3b', '#1c1c28', '#e4572e');
}

// ============================ LEVEL 6 · HARBOR SUNSET ============================
function drawHarbor(c, alt, rand) {
  skyGrad(c, [[0, '#3d4a8a'], [0.34, '#c65d7b'], [0.55, '#f2994a'], [0.66, '#f7c948']]);
  // sun (DIFF: size)
  const sunR = alt ? 40 : 58;
  C(c, 400, 398, sunR + 26, 'rgba(247,201,72,.35)');
  C(c, 400, 398, sunR, '#ffd93b');
  cloud(c, 150, 110, 1, 'rgba(255,205,190,.9)'); cloud(c, 640, 84, 0.85, 'rgba(255,205,190,.85)');
  cloud(c, 430, 160, 0.7, 'rgba(255,190,180,.8)');
  gull(c, 240, 190, 1, '#3d2c4a'); gull(c, 560, 150, 0.85, '#3d2c4a');
  if (!alt) gull(c, 650, 216, 1.05, '#3d2c4a');            // DIFF: gull missing
  // sea
  const sea = c.createLinearGradient(0, 400, 0, 600);
  sea.addColorStop(0, '#7b4a6e'); sea.addColorStop(0.35, '#4a4a7d'); sea.addColorStop(1, '#2c3560');
  c.fillStyle = sea; c.fillRect(0, 400, W, 200);
  // sun reflection
  for (let i = 0; i < 26; i++) {
    const y = 412 + i * 7.4, w = 30 + rand() * 90 - i * 1.6;
    R(c, 400 - w / 2 + (rand() - 0.5) * 30, y, Math.max(w, 12), 3.4, 'rgba(247,201,72,.55)');
  }
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2.6; c.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const x = rand() * 780, y = 416 + rand() * 160;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 12, y - 4, x + 24, y); c.stroke();
  }
  // lighthouse on rocks (DIFF: stripe colour) + beam (DIFF: beam missing)
  TRI(c, 30, 470, 210, 470, 120, 408, '#3a3550');
  TRI(c, 60, 470, 190, 470, 128, 424, '#4a4464');
  c.fillStyle = '#f4f0e6'; c.beginPath();
  c.moveTo(96, 428); c.lineTo(106, 262); c.lineTo(142, 262); c.lineTo(152, 428); c.closePath(); c.fill();
  const stripe = alt ? '#128091' : '#e33f2e';
  c.fillStyle = stripe;
  c.beginPath(); c.moveTo(101, 368); c.lineTo(104, 322); c.lineTo(144, 322); c.lineTo(147, 368); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(98, 428); c.lineTo(99.6, 400); c.lineTo(148.4, 400); c.lineTo(150, 428); c.closePath(); c.fill();
  R(c, 100, 238, 48, 26, '#2c3550'); C(c, 124, 251, 11, '#ffe9a8');
  TRI(c, 94, 240, 154, 240, 124, 206, '#2c3550');
  if (!alt) {
    const g = c.createLinearGradient(136, 251, 470, 300);
    g.addColorStop(0, 'rgba(255,233,168,.55)'); g.addColorStop(1, 'rgba(255,233,168,0)');
    c.fillStyle = g; c.beginPath();
    c.moveTo(136, 240); c.lineTo(478, 268); c.lineTo(478, 348); c.lineTo(136, 262); c.closePath(); c.fill();
  }
  // big ship (DIFF: flag colour)
  c.fillStyle = '#27335f'; c.beginPath();
  c.moveTo(470, 452); c.lineTo(790, 452); c.lineTo(756, 496); c.lineTo(506, 496); c.closePath(); c.fill();
  R(c, 470, 444, 320, 10, '#c75146');
  R(c, 520, 398, 150, 46, '#f4f0e6');
  for (let i = 0; i < 5; i++) R(c, 534 + i * 28, 410, 18, 18, '#ffd678');
  R(c, 700, 372, 30, 74, '#c75146'); R(c, 700, 372, 30, 14, '#2c3550');
  LINE(c, 560, 398, 560, 330, '#2c3550', 5);
  TRI(c, 560, 330, 560, 356, 606, 343, alt ? '#7bc950' : '#e4572e');
  for (let i = 0; i < 7; i++) C(c, 516 + i * 38, 472, 6, '#ffd678');
  // small fishing boat with patterned sail (DIFF: sail stripes)
  LINE(c, 268, 420, 268, 512, '#4a3525', 5);
  TRI(c, 274, 428, 274, 506, 340, 506, '#f4f0e6');
  if (!alt) {
    c.save(); c.beginPath(); c.moveTo(274, 428); c.lineTo(274, 506); c.lineTo(340, 506); c.closePath(); c.clip();
    for (let y = 442; y < 510; y += 18) R(c, 270, y, 80, 8, '#e4572e');
    c.restore();
  }
  TRI(c, 262, 444, 262, 506, 214, 506, '#f7c948');
  c.fillStyle = '#6e4a2f'; c.beginPath();
  c.moveTo(200, 512); c.lineTo(356, 512); c.lineTo(330, 540); c.lineTo(224, 540); c.closePath(); c.fill();
  person(c, 292, 512, 0.62, '#128091', '#2c3550', '#8a5a3b', '#1c1c28', '#f2b705');
  // dock + containers (DIFF: container number) + crane crate (DIFF: crate moved/missing)
  R(c, 0, 540, W, 60, '#3a3348');
  for (let x = 20; x < 800; x += 64) R(c, x, 540, 6, 60, 'rgba(0,0,0,.25)');
  const cont = (x, y, col, label) => {
    R(c, x, y, 128, 46, col);
    for (let i = 1; i < 6; i++) LINE(c, x + i * 21, y + 3, x + i * 21, y + 43, 'rgba(0,0,0,.22)', 4);
    if (label) TXT(c, label, x + 64, y + 24, 24, '#ffffff');
  };
  cont(44, 494, '#2e6fd8', alt ? 'K-42' : 'K-24');
  cont(44, 446, '#e4572e', null); cont(180, 494, '#2e9e5b', null);
  // crane
  LINE(c, 664, 540, 664, 330, '#f2b705', 12); LINE(c, 712, 540, 712, 330, '#f2b705', 12);
  LINE(c, 520, 330, 760, 330, '#f2b705', 12);
  LINE(c, 664, 330, 540, 396, 'rgba(242,183,5,.8)', 5);
  LINE(c, 712, 330, 748, 396, 'rgba(242,183,5,.8)', 5);
  if (!alt) {
    LINE(c, 576, 336, 576, 404, '#2c3550', 4);
    R(c, 544, 404, 64, 42, '#a9714b'); R(c, 544, 404, 64, 9, '#7a5238');
    LINE(c, 544, 404, 608, 446, 'rgba(0,0,0,.25)', 4); LINE(c, 608, 404, 544, 446, 'rgba(0,0,0,.25)', 4);
  }
  // buoy (DIFF: colour) + dock lamps
  E(c, 384, 502, 28, 10, 'rgba(255,255,255,.35)');
  TRI(c, 368, 502, 400, 502, 392, 466, alt ? '#2e9e5b' : '#e33f2e');
  R(c, 374, 480, 20, 8, '#ffffff'); C(c, 384, 460, 6, '#ffe9a8');
  lampPost(c, 356, 586, 0.85, true, '#1e2647');
  lampPost(c, 800 - 30, 586, 0.85, true, '#1e2647');
  cat(c, 478, 588, 0.85, '#1e1e28');
  person(c, 620, 592, 0.85, '#f2b705', '#2c3550', '#f2c29b', '#3a2a20');
}

export const LEVELS = [
  {
    id: 'cafe', name: 'Seaside Café', sub: 'Salt air, striped awnings and one very sneaky gull.',
    time: 120, draw: drawCafe,
    diffs: [
      { x: 505, y: 150, r: 42, label: 'A seagull has flown away' },
      { x: 664, y: 252, r: 52, label: 'The sail changed colour' },
      { x: 202, y: 295, r: 38, label: 'The café number changed' },
      { x: 202, y: 350, r: 40, label: 'The awning stripes changed colour' },
      { x: 512, y: 558, r: 38, label: 'The beach ball is missing' },
    ],
  },
  {
    id: 'cabin', name: 'Mountain Cabin', sub: 'Pine trees, a lake, and a deer who may not stay.',
    time: 120, draw: drawCabin,
    diffs: [
      { x: 390, y: 170, r: 58, label: 'The chimney smoke vanished' },
      { x: 173, y: 410, r: 48, label: 'The curtains changed colour' },
      { x: 622, y: 522, r: 58, label: 'The rowboat changed colour' },
      { x: 488, y: 467, r: 42, label: 'The signpost number changed' },
      { x: 540, y: 356, r: 52, label: 'A pine tree grew much taller' },
      { x: 292, y: 512, r: 66, label: 'The deer wandered off' },
    ],
  },
  {
    id: 'city', name: 'City Street', sub: 'Buses, taxis and a clock that cannot agree with itself.',
    time: 110, draw: drawCity,
    diffs: [
      { x: 400, y: 196, r: 42, label: 'The clock shows a different time' },
      { x: 322, y: 214, r: 34, label: 'The billboard star is gone' },
      { x: 739, y: 223, r: 36, label: 'A window lit up' },
      { x: 157, y: 524, r: 48, label: 'The bus route number changed' },
      { x: 618, y: 508, r: 72, label: 'The taxi changed colour' },
      { x: 492, y: 357, r: 52, label: 'The traffic light changed' },
      { x: 420, y: 508, r: 58, label: 'The dog is missing' },
    ],
  },
  {
    id: 'garden', name: 'Garden Party', sub: 'Fountains, butterflies and tea under the gazebo.',
    time: 105, draw: drawGarden,
    diffs: [
      { x: 218, y: 185, r: 42, label: 'The gazebo flag changed colour' },
      { x: 520, y: 440, r: 72, label: 'The fountain stopped spraying' },
      { x: 668, y: 447, r: 46, label: 'A sunflower is missing' },
      { x: 612, y: 474, r: 44, label: 'The flower bed changed colour' },
      { x: 352, y: 316, r: 50, label: 'The birdhouse roof changed colour' },
      { x: 470, y: 250, r: 46, label: 'A butterfly changed colour' },
      { x: 330, y: 556, r: 40, label: 'The cat slipped away' },
    ],
  },
  {
    id: 'market', name: 'Night Market', sub: 'Lanterns, noodles and a moon up to something.',
    time: 100, draw: drawMarket,
    diffs: [
      { x: 700, y: 84, r: 52, label: 'The crescent moon became full' },
      { x: 552, y: 196, r: 46, label: 'One string-light bulb changed colour' },
      { x: 212, y: 446, r: 42, label: 'The green fruit turned red' },
      { x: 400, y: 378, r: 62, label: 'The noodle price changed' },
      { x: 674, y: 336, r: 72, label: 'The lantern stall awning lost its stripes' },
      { x: 258, y: 286, r: 50, label: 'The big lantern changed colour' },
      { x: 282, y: 448, r: 42, label: 'The cat on the crates is gone' },
      { x: 614, y: 528, r: 66, label: 'The scooter changed colour' },
    ],
  },
  {
    id: 'harbor', name: 'Harbor Sunset', sub: 'Nine differences hide in the last light of the day.',
    time: 95, draw: drawHarbor,
    diffs: [
      { x: 400, y: 398, r: 58, label: 'The sun shrank' },
      { x: 650, y: 216, r: 42, label: 'A seagull is missing' },
      { x: 124, y: 356, r: 62, label: 'The lighthouse stripes changed colour' },
      { x: 296, y: 292, r: 62, label: 'The lighthouse beam went out' },
      { x: 580, y: 343, r: 40, label: 'The ship flag changed colour' },
      { x: 300, y: 470, r: 50, label: 'The sail lost its stripes' },
      { x: 108, y: 517, r: 62, label: 'The container number changed' },
      { x: 576, y: 435, r: 48, label: 'The crane crate is missing' },
      { x: 384, y: 484, r: 44, label: 'The buoy changed colour' },
    ],
  },
];
