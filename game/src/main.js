// Reef Twins — Coral Cove: a spot-the-difference dive across three reefs.
// Two near-identical panels, a ticking air gauge, hints in a bottle, and a
// gold ring for every difference you catch. Mouse or keyboard, fully offline.

import { LEVELS, growReef } from './reef.js';
import { paintPanel, paintMarker, paintHintRing } from './draw.js';
import { seedFromQuery } from './rng.js';
import * as sound from './audio.js';

const W = 1280;
const H = 720;
const PANEL_L = { x: 36, y: 106, w: 588, h: 552 };
const PANEL_R = { x: 656, y: 106, w: 588, h: 552 };
const WRONG_PENALTY_SECONDS = 8;

const canvas = document.getElementById('reef');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = seedFromQuery(location.search);
const shot = params.get('shot'); // start | play | play2 | end — frozen frames for screenshots

const game = {
  state: 'start', // start | play | paused | clear | over | win
  levelIndex: 0,
  scene: null,
  score: 0,
  combo: 0,
  hintsLeft: 0,
  secondsLeft: 0,
  hintDiff: null,
  hintUntil: 0,
  message: '',
  messageUntil: 0,
  misses: [], // {panel, x, y, until} red X feedback
  popups: [], // {x, y, text, until} floating score text
  lastFindAt: 0,
  startedAt: 0,
  buttons: [],
  // Keyboard magnifier: a lens that glides over both panels at once.
  lens: { x: 0.5, y: 0.45, visible: false },
};

function announce(text) { statusLine.textContent = text; }

function loadLevel(index, keepScore) {
  game.levelIndex = index;
  game.scene = growReef(index, seed);
  game.hintsLeft = game.scene.level.hints;
  game.secondsLeft = game.scene.level.seconds;
  game.combo = 0;
  game.hintDiff = null;
  game.misses = [];
  game.popups = [];
  if (!keepScore) game.score = 0;
}

function remaining() { return game.scene.diffs.filter((d) => !d.found).length; }
function foundCount() { return game.scene.diffs.length - remaining(); }

function say(text, now, seconds = 2.6) {
  game.message = text;
  game.messageUntil = now + seconds;
  announce(text);
}

function startRun(now) {
  loadLevel(0, false);
  game.state = 'play';
  game.startedAt = now;
  say(`Level 1 · ${game.scene.level.name} — find ${game.scene.diffs.length} differences!`, now, 3.2);
  sound.playSplash();
}

function panelPoint(panel, diff) {
  return { x: panel.x + diff.x * panel.w, y: panel.y + diff.y * panel.h, r: diff.r * panel.w };
}

function tryMark(panel, px, py, now) {
  if (game.state !== 'play') return;
  const nx = (px - panel.x) / panel.w;
  const ny = (py - panel.y) / panel.h;
  let best = null;
  let bestDist = Infinity;
  for (const diff of game.scene.diffs) {
    if (diff.found) continue;
    const dist = Math.hypot(diff.x - nx, (diff.y - ny) * (panel.h / panel.w));
    if (dist < bestDist) { bestDist = dist; best = diff; }
  }
  if (best && bestDist <= Math.max(best.r, 0.052)) {
    best.found = true;
    game.combo += 1;
    const gained = 100 + (game.combo - 1) * 15;
    game.score += gained;
    game.lastFindAt = now;
    if (game.hintDiff === best) game.hintDiff = null;
    const at = panelPoint(panel, best);
    game.popups.push({ x: at.x, y: at.y - at.r - 8, text: `+${gained}`, until: now + 1.1 });
    sound.playFind(game.combo);
    if (remaining() === 0) {
      const bonus = Math.ceil(game.secondsLeft) * 5;
      game.score += bonus;
      game.state = game.levelIndex >= LEVELS.length - 1 ? 'win' : 'clear';
      say(game.state === 'win' ? 'Every reef solved — you are the Reef Twin champion!' : `Reef cleared! Time bonus +${bonus}`, now, 6);
      sound.playFanfare();
    } else {
      say(`Found it! ${remaining()} difference${remaining() === 1 ? '' : 's'} left.`, now, 1.8);
    }
  } else {
    game.combo = 0;
    game.secondsLeft = Math.max(0, game.secondsLeft - WRONG_PENALTY_SECONDS);
    game.misses.push({ panel, x: px, y: py, until: now + 0.8 });
    say(`Not there — the current costs you ${WRONG_PENALTY_SECONDS} seconds of air!`, now, 2);
    sound.playMiss();
    if (game.secondsLeft <= 0) endRun(now);
  }
}

function endRun(now) {
  game.state = 'over';
  say('Out of air! The reef keeps its secrets this time.', now, 6);
  sound.playMiss();
}

function useHint(now) {
  if (game.state !== 'play' || game.hintsLeft <= 0) return;
  const open = game.scene.diffs.filter((d) => !d.found);
  if (open.length === 0) return;
  game.hintsLeft -= 1;
  game.score = Math.max(0, game.score - 50);
  game.hintDiff = open[Math.floor(Math.random() * open.length)];
  game.hintUntil = now + 3.2;
  say('A bubble trail circles one hiding spot… (−50)', now, 2.2);
  sound.playHint();
}

// ---------------------------------------------------------------- drawing

function roundRectPath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawHud(now) {
  // Deep-water backdrop for the whole frame.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#07384a');
  bg.addColorStop(1, '#04222e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#bff3ff';
  ctx.font = '800 27px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Reef Twins', 36, 34);
  ctx.font = '600 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#7fc7d9';
  const level = game.scene.level;
  ctx.fillText(`Level ${game.levelIndex + 1} · ${level.name}`, 36, 62);

  // Big remaining counter in the centre — the heart of the game.
  const left = remaining();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${left} difference${left === 1 ? '' : 's'} left`, W / 2, 32);
  // Progress dots: gold = found, hollow = still hiding.
  const total = game.scene.diffs.length;
  const dotGap = 26;
  const dotsX = W / 2 - ((total - 1) * dotGap) / 2;
  game.scene.diffs.forEach((diff, i) => {
    ctx.beginPath();
    ctx.arc(dotsX + i * dotGap, 66, 8, 0, Math.PI * 2);
    if (diff.found) {
      ctx.fillStyle = '#ffd32a';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dotsX + i * dotGap - 3.5, 66);
      ctx.lineTo(dotsX + i * dotGap - 1, 69);
      ctx.lineTo(dotsX + i * dotGap + 4, 62.5);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(191,243,255,0.75)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });

  // Air gauge (timer) top right.
  const frac = Math.max(0, game.secondsLeft / level.seconds);
  const urgent = game.secondsLeft <= 20 && game.state === 'play';
  ctx.textAlign = 'right';
  ctx.fillStyle = urgent && Math.floor(now * 2) % 2 === 0 ? '#ff6b6b' : '#ffffff';
  ctx.font = '800 30px "Trebuchet MS", Verdana, sans-serif';
  const secs = Math.ceil(game.secondsLeft);
  ctx.fillText(`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, W - 36, 32);
  ctx.font = '600 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#7fc7d9';
  ctx.fillText('AIR LEFT', W - 36, 56);
  roundRectPath(W - 216, 72, 180, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  roundRectPath(W - 216, 72, 180 * frac, 12, 6);
  ctx.fillStyle = urgent ? '#ff6b6b' : '#2ed573';
  ctx.fill();

  // Score, combo, hints on the left under the title.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd32a';
  ctx.font = '800 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Score ${game.score}`, 250, 34);
  ctx.font = '600 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#7fc7d9';
  ctx.fillText(game.combo > 1 ? `Combo ×${game.combo} — keep the streak!` : 'Click a difference in either panel', 250, 62);
}

function drawPanels(now) {
  paintPanel(ctx, PANEL_L, game.scene, game.scene.base, now);
  paintPanel(ctx, PANEL_R, game.scene, game.scene.twin, now);

  // Panel labels.
  ctx.font = '800 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  for (const [panel, label] of [[PANEL_L, 'THE REEF'], [PANEL_R, 'ITS TWIN']]) {
    roundRectPath(panel.x + panel.w / 2 - 62, panel.y + 10, 124, 26, 13);
    ctx.fillStyle = 'rgba(4,34,46,0.62)';
    ctx.fill();
    ctx.fillStyle = '#dff8ff';
    ctx.fillText(label, panel.x + panel.w / 2, panel.y + 24);
  }

  // Found markers mirrored on both panels.
  for (const diff of game.scene.diffs) {
    if (!diff.found) continue;
    for (const panel of [PANEL_L, PANEL_R]) {
      const at = panelPoint(panel, diff);
      paintMarker(ctx, at.x, at.y, at.r, now, now - game.lastFindAt < 0.7);
    }
  }

  // Hint ring on both panels while it lasts.
  if (game.hintDiff && now < game.hintUntil) {
    for (const panel of [PANEL_L, PANEL_R]) {
      const at = panelPoint(panel, game.hintDiff);
      paintHintRing(ctx, at.x, at.y, at.r + 12, now);
    }
  }

  // Red X where a wrong click splashed.
  game.misses = game.misses.filter((m) => now < m.until);
  for (const miss of game.misses) {
    ctx.strokeStyle = '#ff4757';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(miss.x - 13, miss.y - 13);
    ctx.lineTo(miss.x + 13, miss.y + 13);
    ctx.moveTo(miss.x + 13, miss.y - 13);
    ctx.lineTo(miss.x - 13, miss.y + 13);
    ctx.stroke();
  }

  // Keyboard magnifier lens, mirrored on both panels.
  if (game.lens.visible && game.state === 'play') {
    for (const panel of [PANEL_L, PANEL_R]) {
      const lx = panel.x + game.lens.x * panel.w;
      const ly = panel.y + game.lens.y * panel.h;
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(lx, ly, 34, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(84,224,255,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx - 44, ly); ctx.lineTo(lx - 14, ly);
      ctx.moveTo(lx + 14, ly); ctx.lineTo(lx + 44, ly);
      ctx.moveTo(lx, ly - 44); ctx.lineTo(lx, ly - 14);
      ctx.moveTo(lx, ly + 14); ctx.lineTo(lx, ly + 44);
      ctx.stroke();
      ctx.fillStyle = '#ffd32a';
      ctx.beginPath(); ctx.arc(lx, ly, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Floating score popups.
  game.popups = game.popups.filter((p) => now < p.until);
  ctx.textAlign = 'center';
  ctx.font = '800 24px "Trebuchet MS", Verdana, sans-serif';
  for (const pop of game.popups) {
    const rise = (pop.until - now) * 26;
    ctx.fillStyle = '#ffd32a';
    ctx.strokeStyle = 'rgba(4,34,46,0.8)';
    ctx.lineWidth = 4;
    ctx.strokeText(pop.text, pop.x, pop.y - (26 - rise));
    ctx.fillText(pop.text, pop.x, pop.y - (26 - rise));
  }
}

function drawBottomBar(now) {
  ctx.textAlign = 'left';
  ctx.font = '600 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#bff3ff';
  const text = now < game.messageUntil
    ? game.message
    : 'Arrows + Enter mark with the magnifier · H hint · P pause · M mute · R restart';
  ctx.fillText(text, 36, H - 26);

  game.buttons = [];
  const hintLabel = `Hint in a bottle × ${game.hintsLeft}  (H)`;
  drawButton(W - 36 - 252, H - 48, 252, 38, hintLabel, 'hint', game.hintsLeft > 0 && game.state === 'play');
}

function drawButton(x, y, w, h, label, id, enabled = true) {
  roundRectPath(x, y, w, h, 12);
  ctx.fillStyle = enabled ? '#ffb84d' : 'rgba(255,255,255,0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = enabled ? '#4a2c00' : 'rgba(255,255,255,0.55)';
  ctx.font = '800 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  if (enabled) game.buttons.push({ id, x, y, w, h });
}

function drawOverlayCard(title, lines, buttonLabel, buttonId) {
  ctx.fillStyle = 'rgba(3,26,36,0.55)';
  ctx.fillRect(0, 0, W, H);
  const cardW = 640;
  const cardH = 118 + lines.length * 30 + 84;
  const cardX = (W - cardW) / 2;
  const cardY = (H - cardH) / 2;
  roundRectPath(cardX, cardY, cardW, cardH, 24);
  const grad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  grad.addColorStop(0, 'rgba(9,74,96,0.97)');
  grad.addColorStop(1, 'rgba(5,44,62,0.97)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#54e0ff';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(title, W / 2, cardY + 58);
  ctx.font = '600 19px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#c9f2ff';
  lines.forEach((line, i) => ctx.fillText(line, W / 2, cardY + 108 + i * 30));
  drawButton(W / 2 - 150, cardY + cardH - 72, 300, 50, buttonLabel, buttonId, true);
}

function draw(now) {
  drawHud(now);
  drawPanels(now);
  drawBottomBar(now);

  if (game.state === 'start') {
    drawOverlayCard('Reef Twins — Coral Cove', [
      'Two reefs that look the same… almost.',
      'Click every difference in either panel before your air runs out.',
      'Wrong clicks cost 8 seconds. Hints hide in bottles (−50).',
      '',
      'Level 1 · Shallow Lagoon — 7 differences',
      'Level 2 · Coral Garden — 8 differences',
      'Level 3 · Twilight Trench — 10 differences',
    ], 'Dive in!  (Enter)', 'start');
  } else if (game.state === 'clear') {
    drawOverlayCard(`${game.scene.level.name} cleared!`, [
      `All ${game.scene.diffs.length} differences found.`,
      `Score so far: ${game.score}`,
      `Next: ${LEVELS[game.levelIndex + 1].name} — ${LEVELS[game.levelIndex + 1].diffs} differences, less air.`,
    ], 'Swim deeper  (Enter)', 'next');
  } else if (game.state === 'over') {
    drawOverlayCard('Out of air!', [
      `You found ${foundCount()} of ${game.scene.diffs.length} differences on ${game.scene.level.name}.`,
      `Final score: ${game.score}`,
      'The gold rings show what you caught — dive again!',
    ], 'Dive again  (Enter)', 'restart');
  } else if (game.state === 'win') {
    drawOverlayCard('Reef Twin Champion!', [
      'Every difference on all three reefs, found.',
      `Final score: ${game.score}`,
      'The turtle is impressed. It told the seahorse.',
    ], 'Play again  (Enter)', 'restart');
  } else if (game.state === 'paused') {
    drawOverlayCard('Paused — holding your breath', [
      'Press P or Enter to keep hunting.',
    ], 'Resume  (Enter)', 'resume');
  }
}

// ------------------------------------------------------------------- loop

let lastStamp = null;
function frame(stamp) {
  const now = shot ? 2.4 : stamp / 1000;
  if (!shot && game.state === 'play' && lastStamp !== null) {
    game.secondsLeft -= (stamp - lastStamp) / 1000;
    if (game.secondsLeft <= 0) {
      game.secondsLeft = 0;
      endRun(now);
    }
  }
  lastStamp = stamp;
  draw(now);
  if (!shot) requestAnimationFrame(frame);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
  canvas.style.left = `${(window.innerWidth - W * scale) / 2}px`;
  canvas.style.top = `${(window.innerHeight - H * scale) / 2}px`;
  canvas.style.position = 'fixed';
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

function pressButton(id, now) {
  if (id === 'start' || id === 'restart') startRun(now);
  else if (id === 'next') {
    loadLevel(game.levelIndex + 1, true);
    game.state = 'play';
    say(`Level ${game.levelIndex + 1} · ${game.scene.level.name} — find ${game.scene.diffs.length}!`, now, 3);
    sound.playSplash();
  } else if (id === 'resume') game.state = 'play';
  else if (id === 'hint') useHint(now);
}

canvas.addEventListener('pointerdown', (event) => {
  const now = performance.now() / 1000;
  const { x, y } = toGameCoords(event);
  const button = game.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (button) { pressButton(button.id, now); return; }
  for (const panel of [PANEL_L, PANEL_R]) {
    if (x >= panel.x && x <= panel.x + panel.w && y >= panel.y && y <= panel.y + panel.h) {
      tryMark(panel, x, y, now);
      return;
    }
  }
});

window.addEventListener('keydown', (event) => {
  const now = performance.now() / 1000;
  const key = event.key.toLowerCase();
  const step = event.shiftKey ? 0.012 : 0.035;
  if (key.startsWith('arrow')) {
    event.preventDefault();
    game.lens.visible = true;
    if (key === 'arrowleft') game.lens.x = Math.max(0.02, game.lens.x - step);
    if (key === 'arrowright') game.lens.x = Math.min(0.98, game.lens.x + step);
    if (key === 'arrowup') game.lens.y = Math.max(0.02, game.lens.y - step);
    if (key === 'arrowdown') game.lens.y = Math.min(0.98, game.lens.y + step);
  } else if (key === 'enter' || key === ' ') {
    event.preventDefault();
    if (game.state === 'start' || game.state === 'over' || game.state === 'win') startRun(now);
    else if (game.state === 'clear') pressButton('next', now);
    else if (game.state === 'paused') game.state = 'play';
    else if (game.state === 'play' && game.lens.visible) {
      tryMark(PANEL_L, PANEL_L.x + game.lens.x * PANEL_L.w, PANEL_L.y + game.lens.y * PANEL_L.h, now);
    }
  } else if (key === 'h') useHint(now);
  else if (key === 'm') { sound.setMuted(!sound.isMuted()); say(sound.isMuted() ? 'Sound off' : 'Sound on', now, 1.2); }
  else if (key === 'p' && (game.state === 'play' || game.state === 'paused')) {
    game.state = game.state === 'play' ? 'paused' : 'play';
  } else if (key === 'r') startRun(now);
});

// ------------------------------------------------------------- boot / shots

loadLevel(0, false);

if (shot === 'play' || shot === 'play2' || shot === 'end') {
  // Frozen mid-hunt frames: real game state, some rings found, some hiding.
  if (shot === 'play2') loadLevel(2, false);
  game.state = 'play';
  game.score = shot === 'play2' ? 1480 : 345;
  const found = shot === 'end' ? game.scene.diffs.length : (shot === 'play2' ? 4 : 3);
  game.scene.diffs.slice(0, found).forEach((d) => { d.found = true; });
  game.secondsLeft = shot === 'play2' ? 74 : 96;
  game.hintsLeft = shot === 'play2' ? 1 : 2;
  game.combo = 3;
  game.message = shot === 'end'
    ? 'Every difference found — reef cleared!'
    : `Found it! ${remaining()} differences left.`;
  game.messageUntil = 999;
  if (shot === 'end') game.state = 'clear';
  if (shot === 'play') {
    game.hintDiff = game.scene.diffs[found];
    game.hintUntil = 999;
  }
} else if (shot === 'start') {
  game.state = 'start';
}

fitCanvas();
window.addEventListener('resize', fitCanvas);
requestAnimationFrame(frame);
