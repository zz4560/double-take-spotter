// Double Take — game logic.
import { LEVELS, W, H, rng } from './scenes.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const panels = [$('panel-a'), $('panel-b')];
const params = new URLSearchParams(location.search);
const seed = (parseInt(params.get('seed') || '20261215', 10) >>> 0) || 1;
const shot = params.get('shot'); // start | play | found | end (screenshot staging)

// ---------- persistent progress ----------
const SAVE_KEY = 'double-take-v1';
let save = { unlocked: 1, stars: {}, best: {} };
try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { /* private mode */ }
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ } };

// ---------- state ----------
const S = {
  level: 0, found: new Set(), score: 0, mistakes: 0, streak: 0,
  timeLeft: 0, hints: 3, playing: false, paused: false, over: false,
  hintUntil: 0, hintIdx: -1, wrongMarks: [], popUntil: new Map(),
  cross: { panel: 1, x: W / 2, y: H / 2, visible: false },
  lastTickSecond: -1, startedAt: 0,
};
let sceneCache = [null, null]; // offscreen canvases per variant

function renderSceneCache() {
  const lv = LEVELS[S.level];
  sceneCache = [0, 1].map((variant) => {
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    lv.draw(cv.getContext('2d'), variant === 1, rng(seed + S.level * 977));
    return cv;
  });
}

// ---------- HUD ----------
function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function say(text, kind = '') {
  const m = $('msg'); m.textContent = text; m.className = 'msg ' + kind;
}
function refreshHud() {
  const lv = LEVELS[S.level];
  $('level-name').textContent = `Level ${S.level + 1} · ${lv.name}`;
  $('level-sub').textContent = lv.sub;
  $('time').textContent = fmtTime(S.timeLeft);
  $('time-stat').classList.toggle('warn', S.playing && S.timeLeft <= 15);
  $('score').textContent = S.score;
  $('mistakes').textContent = S.mistakes;
  $('hint-count').textContent = `(${S.hints})`;
  $('btn-hint').disabled = S.hints <= 0 || !S.playing;
  $('streak').textContent = S.streak >= 2 ? `🔥 Streak ×${S.streak}` : '';
  const best = save.best[lv.id];
  $('best').textContent = best ? best : '—';
  const dots = $('found-dots');
  dots.innerHTML = '';
  lv.diffs.forEach((_, i) => {
    const d = document.createElement('div');
    d.className = 'dot' + (S.found.has(i) ? ' on' : '');
    dots.appendChild(d);
  });
  // level select
  const nav = $('level-select');
  nav.innerHTML = '';
  LEVELS.forEach((l, i) => {
    const b = document.createElement('button');
    const locked = i >= save.unlocked && !shot;
    const stars = save.stars[l.id] || 0;
    b.innerHTML = `${locked ? '🔒 ' : ''}${i + 1}. ${l.name}` +
      (stars ? ` <span class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>` : '');
    b.className = i === S.level ? 'current' : '';
    b.disabled = locked;
    b.onclick = () => { sfx.click(); startLevel(i); };
    nav.appendChild(b);
  });
}

// ---------- drawing overlays ----------
function drawPanel(idx, now) {
  const c = panels[idx].getContext('2d');
  const lv = LEVELS[S.level];
  c.clearRect(0, 0, W, H);
  if (sceneCache[idx]) c.drawImage(sceneCache[idx], 0, 0);
  // found rings on BOTH panels
  for (const i of S.found) {
    const d = lv.diffs[i];
    const pop = Math.max(0, (S.popUntil.get(i) || 0) - now);
    const scale = 1 + (pop / 350) * 0.45;
    c.strokeStyle = '#e4572e'; c.lineWidth = 5;
    c.beginPath(); c.arc(d.x, d.y, d.r * 0.82 * scale, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2;
    c.beginPath(); c.arc(d.x, d.y, d.r * 0.82 * scale + 4, 0, 7); c.stroke();
    // check badge
    const bx = d.x + d.r * 0.58, by = d.y - d.r * 0.58;
    c.fillStyle = '#1c9e57'; c.beginPath(); c.arc(bx, by, 13, 0, 7); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 3.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(bx - 6, by); c.lineTo(bx - 1.5, by + 5); c.lineTo(bx + 7, by - 5); c.stroke();
  }
  // hint pulse
  if (S.hintIdx >= 0 && now < S.hintUntil) {
    const d = lv.diffs[S.hintIdx];
    const t = (S.hintUntil - now) / 2200;
    const r = 130 - t * 55 + Math.sin(now / 90) * 7;
    c.strokeStyle = 'rgba(242,183,5,.95)'; c.lineWidth = 5;
    c.setLineDash([14, 10]);
    c.beginPath(); c.arc(d.x, d.y, Math.max(r, d.r), 0, 7); c.stroke();
    c.setLineDash([]);
  }
  // wrong marks (only on the panel clicked)
  S.wrongMarks = S.wrongMarks.filter((m) => now - m.at < 650);
  for (const m of S.wrongMarks) {
    if (m.panel !== idx) continue;
    const a = 1 - (now - m.at) / 650;
    c.strokeStyle = `rgba(227,63,46,${a})`; c.lineWidth = 6; c.lineCap = 'round';
    const r = 17;
    c.beginPath();
    c.moveTo(m.x - r, m.y - r); c.lineTo(m.x + r, m.y + r);
    c.moveTo(m.x + r, m.y - r); c.lineTo(m.x - r, m.y + r);
    c.stroke();
  }
  // keyboard crosshair
  if (S.cross.visible && S.cross.panel === idx && S.playing) {
    const { x, y } = S.cross;
    c.strokeStyle = '#1d2440'; c.lineWidth = 3;
    c.beginPath(); c.arc(x, y, 26, 0, 7); c.stroke();
    c.strokeStyle = '#f2b705'; c.lineWidth = 2;
    c.beginPath(); c.arc(x, y, 30, 0, 7); c.stroke();
    c.strokeStyle = '#1d2440';
    for (const [dx, dy] of [[0, -40], [0, 40], [-40, 0], [40, 0]]) {
      c.beginPath(); c.moveTo(x + dx * 0.72, y + dy * 0.72); c.lineTo(x + dx, y + dy); c.stroke();
    }
  }
  if (S.paused) {
    c.fillStyle = 'rgba(24,28,52,.72)'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff'; c.font = '900 54px system-ui,sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('⏸ Paused', W / 2, H / 2);
  }
}

// ---------- core guessing ----------
export function hitTest(lv, found, x, y) {
  let best = -1, bestDist = Infinity;
  lv.diffs.forEach((d, i) => {
    if (found.has(i)) return;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r && dist < bestDist) { best = i; bestDist = dist; }
  });
  return best;
}

function guess(panel, x, y) {
  if (!S.playing || S.paused || S.over) return;
  const lv = LEVELS[S.level];
  const hit = hitTest(lv, S.found, x, y);
  if (hit >= 0) {
    S.found.add(hit);
    S.streak += 1;
    const gained = 100 + (S.streak - 1) * 25;
    S.score += gained;
    S.popUntil.set(hit, performance.now() + 350);
    if (S.hintIdx === hit) S.hintIdx = -1;
    sfx.found(S.streak);
    say(`✓ ${lv.diffs[hit].label}  (+${gained})`, 'good');
    if (S.found.size === lv.diffs.length) return levelCleared();
  } else {
    // clicking an already-found ring is forgiven
    const already = lv.diffs.some((d, i) => S.found.has(i) && Math.hypot(x - d.x, y - d.y) <= d.r);
    if (already) { say('Already ringed that one — keep looking!'); return; }
    S.mistakes += 1; S.streak = 0;
    S.score = Math.max(0, S.score - 50);
    S.timeLeft = Math.max(0, S.timeLeft - 5);
    S.wrongMarks.push({ panel, x, y, at: performance.now() });
    sfx.wrong();
    say('✗ Not there — −50 pts and 5 seconds gone.', 'bad');
    if (S.timeLeft <= 0) return gameOver();
  }
  refreshHud();
}

function useHint() {
  if (!S.playing || S.paused || S.hints <= 0) return;
  const lv = LEVELS[S.level];
  const remaining = lv.diffs.map((_, i) => i).filter((i) => !S.found.has(i));
  if (!remaining.length) return;
  S.hints -= 1; S.score = Math.max(0, S.score - 75); S.streak = 0;
  S.hintIdx = remaining[Math.floor(Math.random() * remaining.length)];
  S.hintUntil = performance.now() + 2200;
  sfx.hint();
  say('💡 Something inside the dashed ring is different… (−75 pts)');
  refreshHud();
}

// ---------- level flow ----------
function startLevel(i) {
  S.level = i;
  S.found = new Set(); S.score = 0; S.mistakes = 0; S.streak = 0;
  S.timeLeft = LEVELS[i].time; S.hints = 3;
  S.playing = true; S.paused = false; S.over = false;
  S.hintIdx = -1; S.wrongMarks = []; S.lastTickSecond = -1;
  S.startedAt = performance.now();
  hideOverlay();
  renderSceneCache();
  say(`Find ${LEVELS[i].diffs.length} differences. Click either picture!`);
  refreshHud();
}

function starsFor() {
  if (S.mistakes === 0 && S.timeLeft >= LEVELS[S.level].time * 0.35) return 3;
  if (S.mistakes <= 3) return 2;
  return 1;
}

function levelCleared() {
  S.playing = false; S.over = true;
  const lv = LEVELS[S.level];
  const timeBonus = Math.round(S.timeLeft) * 5;
  const total = S.score + timeBonus;
  const stars = starsFor();
  save.stars[lv.id] = Math.max(save.stars[lv.id] || 0, stars);
  save.best[lv.id] = Math.max(save.best[lv.id] || 0, total);
  save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, S.level + 2));
  persist();
  sfx.win(); confetti();
  const isLast = S.level === LEVELS.length - 1;
  const allStars = LEVELS.reduce((n, l) => n + (save.stars[l.id] || 0), 0);
  showSheet(`
    <div class="big-eyes">${isLast ? '🏆' : '🎉'}</div>
    <h2>${isLast ? 'You beat Double Take!' : 'Level clear!'}</h2>
    <div class="star-row">${[1, 2, 3].map((n) => `<span class="${n <= stars ? 'lit' : ''}">★</span>`).join('')}</div>
    <p>${isLast
      ? `Every scene solved — ${allStars} of ${LEVELS.length * 3} stars. Eagle eyes, officially.`
      : `All ${lv.diffs.length} differences found in ${lv.name}.`}</p>
    <div class="score-lines">
      <span>Finding points</span><b>${S.score}</b>
      <span>Time bonus (${fmtTime(S.timeLeft)} left)</span><b>+${timeBonus}</b>
      <span>Mistakes</span><b>${S.mistakes}</b>
      <span class="total">Total</span><b class="total">${total}</b>
    </div>
    <div class="row">
      ${isLast ? '' : '<button class="primary" id="ov-next">Next level →</button>'}
      <button id="ov-replay">↺ Replay</button>
      <button id="ov-menu">Levels</button>
    </div>`);
  if (!isLast) $('ov-next').onclick = () => startLevel(S.level + 1);
  $('ov-replay').onclick = () => startLevel(S.level);
  $('ov-menu').onclick = () => { hideOverlay(); showTitle(); };
  refreshHud();
}

function gameOver() {
  S.playing = false; S.over = true;
  const lv = LEVELS[S.level];
  sfx.lose();
  const missing = lv.diffs.filter((_, i) => !S.found.has(i)).map((d) => d.label);
  showSheet(`
    <div class="big-eyes">⏰</div>
    <h2>Out of time!</h2>
    <p>You found ${S.found.size} of ${lv.diffs.length} in ${lv.name}. Still hiding:</p>
    <div class="how"><ul>${missing.map((m) => `<li>${m}</li>`).join('')}</ul></div>
    <div class="row">
      <button class="primary" id="ov-retry">Try again</button>
      <button id="ov-menu">Levels</button>
    </div>`);
  $('ov-retry').onclick = () => startLevel(S.level);
  $('ov-menu').onclick = () => { hideOverlay(); showTitle(); };
  refreshHud();
}

function showTitle() {
  S.playing = false;
  renderSceneCache();
  showSheet(`
    <div class="big-eyes">👀</div>
    <h2>Double Take</h2>
    <p>Six hand-drawn scenes, each with a twin that is <b>almost</b> identical.
       Ring every difference before the clock runs out.</p>
    <div class="how"><ul>
      <li>🖱️ Click / tap a difference on <b>either</b> picture — it rings on both.</li>
      <li>✗ Wrong guesses cost <b>−50 pts</b> and <b>5 seconds</b>; streaks pay bonus points.</li>
      <li>💡 Three hints per level highlight a region (−75 pts each).</li>
      <li>⌨️ Arrow keys + Enter work too. Progress and stars are saved.</li>
    </ul></div>
    <div class="row">
      <button class="primary" id="ov-play">▶ Play level ${Math.min(save.unlocked, LEVELS.length)}</button>
      <button class="teal" id="ov-first">Start from level 1</button>
    </div>`);
  $('ov-play').onclick = () => startLevel(Math.min(save.unlocked, LEVELS.length) - 1);
  $('ov-first').onclick = () => startLevel(0);
  refreshHud();
}

function showSheet(html) { $('sheet').innerHTML = html; $('overlay').classList.add('show'); }
function hideOverlay() { $('overlay').classList.remove('show'); }

// ---------- confetti ----------
function confetti() {
  const cv = $('confetti'), c = cv.getContext('2d');
  cv.width = innerWidth; cv.height = innerHeight;
  const cols = ['#e4572e', '#f2b705', '#128091', '#ef6f9c', '#7bc950'];
  const bits = Array.from({ length: 130 }, () => ({
    x: Math.random() * cv.width, y: -30 - Math.random() * cv.height * 0.4,
    w: 6 + Math.random() * 7, h: 9 + Math.random() * 9,
    vy: 2.4 + Math.random() * 3.4, vx: -1.4 + Math.random() * 2.8,
    rot: Math.random() * 7, vr: -0.14 + Math.random() * 0.28,
    col: cols[Math.floor(Math.random() * cols.length)],
  }));
  const t0 = performance.now();
  (function frame(now) {
    c.clearRect(0, 0, cv.width, cv.height);
    for (const b of bits) {
      b.x += b.vx; b.y += b.vy; b.rot += b.vr;
      c.save(); c.translate(b.x, b.y); c.rotate(b.rot);
      c.fillStyle = b.col; c.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); c.restore();
    }
    if (now - t0 < 2600) requestAnimationFrame(frame);
    else c.clearRect(0, 0, cv.width, cv.height);
  })(t0);
}

// ---------- input ----------
panels.forEach((cv, idx) => {
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * W;
    const y = (e.clientY - r.top) / r.height * H;
    S.cross = { panel: idx, x, y, visible: S.cross.visible };
    guess(idx, x, y);
  });
});
$('btn-hint').onclick = useHint;
$('btn-restart').onclick = () => { sfx.click(); startLevel(S.level); };
$('btn-pause').onclick = togglePause;
$('btn-sound').onclick = () => {
  setMuted(!isMuted());
  $('btn-sound').textContent = isMuted() ? '🔇 Muted' : '🔊 Sound';
  $('btn-sound').setAttribute('aria-pressed', String(!isMuted()));
  if (!isMuted()) sfx.click();
};
function togglePause() {
  if (!S.playing) return;
  S.paused = !S.paused;
  $('btn-pause').textContent = S.paused ? '▶ Resume' : '⏸ Pause';
  say(S.paused ? 'Paused. The differences wait for no one… except now.' : 'Go, go, go!');
}
document.addEventListener('keydown', (e) => {
  const k = e.key;
  if (k === 'h' || k === 'H') return useHint();
  if (k === 'p' || k === 'P' || k === 'Escape') return togglePause();
  if (k === 'm' || k === 'M') return $('btn-sound').click();
  if (!S.playing || S.paused) return;
  const step = e.shiftKey ? 42 : 16;
  const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (moves[k]) {
    e.preventDefault();
    S.cross.visible = true;
    S.cross.x = Math.min(W - 8, Math.max(8, S.cross.x + moves[k][0]));
    S.cross.y = Math.min(H - 8, Math.max(8, S.cross.y + moves[k][1]));
  } else if (k === 'Enter' || k === ' ') {
    if (document.activeElement === $('boards') || S.cross.visible) {
      e.preventDefault();
      S.cross.visible = true;
      guess(S.cross.panel, S.cross.x, S.cross.y);
    }
  } else if (k === 'Tab' && S.cross.visible) {
    e.preventDefault();
    S.cross.panel = 1 - S.cross.panel;
    say(`Crosshair on the ${S.cross.panel ? 'right' : 'left'} picture.`);
  }
});

// ---------- main loop ----------
let lastFrame = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (S.playing && !S.paused && !shot) {
    S.timeLeft -= dt;
    const sec = Math.ceil(S.timeLeft);
    if (sec <= 10 && sec !== S.lastTickSecond && sec > 0) { S.lastTickSecond = sec; sfx.tick(); }
    if (S.timeLeft <= 0) { S.timeLeft = 0; refreshHud(); gameOver(); }
    else if (sec !== S.lastTickSecond) { /* HUD time refresh below */ }
    $('time').textContent = fmtTime(S.timeLeft);
    $('time-stat').classList.toggle('warn', S.timeLeft <= 15);
  }
  drawPanel(0, now); drawPanel(1, now);
  requestAnimationFrame(loop);
}

// ---------- boot / screenshot staging ----------
function stageShot() {
  // Deterministic staged states for screenshots: ?shot=start|play|found|end
  save.unlocked = LEVELS.length;
  if (shot === 'start') { save.unlocked = 1; S.level = 0; S.timeLeft = LEVELS[0].time; renderSceneCache(); showTitle(); return; }
  if (shot === 'play') {
    startLevel(0);
    [0, 1].forEach((i) => S.found.add(i));
    S.score = 225; S.streak = 2; S.timeLeft = 96;
    say('✓ The sail changed colour  (+125)', 'good');
  } else if (shot === 'found') {
    startLevel(4);
    [0, 2, 5, 6].forEach((i) => S.found.add(i));
    S.score = 550; S.streak = 4; S.timeLeft = 63; S.mistakes = 1;
    say('🔥 Four found in the Night Market — four to go!', 'good');
  } else if (shot === 'end') {
    startLevel(3);
    LEVELS[3].diffs.forEach((_, i) => S.found.add(i));
    S.score = 925; S.timeLeft = 48; S.mistakes = 0;
    levelCleared();
    return;
  }
  refreshHud();
}

const levelParam = parseInt(params.get('level') || '', 10);
if (shot) stageShot();
else if (levelParam >= 1 && levelParam <= LEVELS.length) {
  save.unlocked = Math.max(save.unlocked, levelParam);
  startLevel(levelParam - 1);
} else { S.level = 0; S.timeLeft = LEVELS[0].time; renderSceneCache(); showTitle(); }
requestAnimationFrame(loop);
