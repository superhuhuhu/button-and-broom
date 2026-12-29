// Button & Broom — championship curling against the Frosthaven rival.
// Aim with the mouse, choose the turn (A/D), hold to charge the weight,
// release to deliver, then sweep it home. Four ends, eight stones a side,
// hammer to the team that did not score. Blank ends keep the hammer.
import { W, H, HACK, HOUSE, TEAMS, SHOT_TYPES, COMMENTARY, MIN_SPEED, MAX_SPEED, clamp } from './config.js';
import { makeStone, launch, stepStones, anyMoving, applyHogRule, scoreEnd, predictPath } from './physics.js';
import { planShot, solveDelivery } from './ai.js';
import { drawSheet, drawTrails, drawStone, drawSweepers, drawAim, drawHud, drawBanner, label } from './render.js';
import * as sfx from './audio.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
let seed = Number(params.get('seed') || 7);
const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const game = {
  phase: 'menu', // menu | aim | charging | sliding | aiAim | endScore | over | help
  mode: 'ai', difficulty: 'pro', endsTotal: 4,
  end: 1, hammer: 1, turn: 0, stones: [], stonesLeft: [8, 8],
  score: [0, 0], endScores: [], countingNow: { team: -1, points: 0 },
  aimAngle: 0, weight: 0.39, chargeDir: 1, curlDir: 1, shotType: 'draw',
  activeStone: null, sweeping: false, sweepStamina: 1, aiTimer: 0, aiPlan: null,
  message: '', subMessage: '', commentary: '', prediction: null,
  particles: [], shake: 0, banner: null, lastScorer: -1,
};
let mouse = { x: 640, y: 200, down: false };
let keys = {};
let tGlobal = 0;

function say(kind) {
  const lines = COMMENTARY[kind] || [];
  if (lines.length) game.commentary = lines[Math.floor(Math.random() * lines.length)];
}

function newMatch() {
  game.score = [0, 0]; game.endScores = []; game.end = 1; game.hammer = 1;
  startEnd();
}
function startEnd() {
  game.stones = []; game.stonesLeft = [8, 8]; game.activeStone = null;
  game.turn = game.hammer === 0 ? 1 : 0; // hammer throws last, so the other side leads
  game.sweepStamina = 1;
  game.message = `End ${game.end} — ${TEAMS[game.turn].club} to throw`;
  game.subMessage = `${game.hammer === 0 ? 'You hold' : 'Frosthaven holds'} the hammer (last stone).`;
  game.countingNow = { team: -1, points: 0 };
  beginTurn();
}
function beginTurn() {
  game.activeStone = null; game.sweeping = false;
  if (game.stonesLeft[0] === 0 && game.stonesLeft[1] === 0) return finishEnd();
  const aiTurn = game.mode === 'ai' && game.turn === 1;
  game.phase = aiTurn ? 'aiAim' : 'aim';
  game.aiTimer = 0;
  if (aiTurn) {
    const left = game.stonesLeft[1] + game.stonesLeft[0];
    game.aiPlan = planShot(game.stones, 1, game.stonesLeft[1], game.hammer, game.score[1] - game.score[0]);
    const sol = solveDelivery(game.stones, game.aiPlan, game.difficulty);
    game.aiDelivery = sol; game.shotType = game.aiPlan.kind;
    game.message = 'Frosthaven skip calls the shot…';
    game.subMessage = `Plan: ${game.aiPlan.note}. Watch the line they take.`;
  } else {
    game.message = `${game.mode === '2p' ? (game.turn === 0 ? 'Red' : 'Yellow') : 'Your'} stone — aim at the broom`;
    game.subMessage = 'Mouse aims · A/D turn · hold to charge weight · 1-4 shot type';
    updatePrediction();
  }
}

function currentSpeed() { return MIN_SPEED + game.weight * (MAX_SPEED - MIN_SPEED); }
function updatePrediction() {
  game.prediction = predictPath(game.stones, game.aimAngle, currentSpeed(), game.curlDir, HACK);
}

function deliver(team, angle, speed, curl) {
  const stone = makeStone(team, HACK.x, HACK.y);
  game.stones.push(stone);
  game.stonesLeft[team]--;
  launch(stone, angle, speed, curl);
  game.activeStone = stone;
  game.phase = 'sliding';
  game.sweepStamina = Math.min(1, game.sweepStamina + 0.45);
  say(game.shotType);
  sfx.releaseWhoosh();
  game.message = team === 0 || game.mode === '2p' ? 'Away! Sweep it home!' : 'Frosthaven delivers…';
  game.subMessage = 'Hold mouse / SPACE to sweep: farther and straighter.';
}

function finishEnd() {
  const result = scoreEnd(game.stones);
  game.countingNow = result;
  game.endScores[game.end - 1] = [result.team === 0 ? result.points : 0, result.team === 1 ? result.points : 0];
  if (result.team >= 0) {
    game.score[result.team] += result.points;
    const stole = result.team !== game.hammer;
    say(stole ? 'steal' : 'score');
    sfx.scoreChime(result.points);
    game.banner = {
      title: `END ${game.end}: ${result.team === 0 ? 'RED' : 'YELLOW'} +${result.points}`,
      lines: [stole ? 'A steal — points without the hammer!' : 'The hammer converts, as drawn up.',
        `Score: Granite City ${game.score[0]} — ${game.score[1]} Frosthaven`,
        result.counting.length ? 'Counting stones are ringed in gold.' : ''],
      footer: game.end >= game.endsTotal ? 'Click for the final result' : 'Click for the next end',
    };
    game.hammer = result.team === 0 ? 1 : 0; // hammer passes to the team that did not score
  } else {
    say('blank');
    game.banner = {
      title: `END ${game.end}: BLANK`,
      lines: ['No stone counted. The hammer stays where it is.',
        `Score: Granite City ${game.score[0]} — ${game.score[1]} Frosthaven`],
      footer: game.end >= game.endsTotal ? 'Click for the final result' : 'Click for the next end',
    };
  }
  game.phase = 'endScore';
}

function finishMatch() {
  const [a, b] = game.score;
  const winner = a === b ? -1 : a > b ? 0 : 1;
  game.phase = 'over';
  game.banner = {
    title: winner < 0 ? 'A SHARED TROPHY' : winner === 0 ? '🏆 GRANITE CITY WINS!' : 'FROSTHAVEN TAKES IT',
    lines: [`Final: Granite City ${a} — ${b} Frosthaven`,
      winner === 0 ? 'The button was yours all afternoon.' : winner === 1 ? 'Their skip read the ice a shade better.' : 'Dead level — honours even on keen ice.'],
    footer: 'Click to play another match',
  };
  if (winner === 0) sfx.scoreChime(4);
}

function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.29, v = 40 + Math.random() * 150;
    game.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.7, color });
  }
}

function update(dt) {
  tGlobal += dt;
  game.shake = Math.max(0, game.shake - dt * 26);
  for (const p of game.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt; }
  game.particles = game.particles.filter(p => p.life > 0);

  if (game.phase === 'charging') {
    game.weight += game.chargeDir * dt * 0.85;
    if (game.weight >= 1) { game.weight = 1; game.chargeDir = -1; }
    if (game.weight <= 0.04) { game.weight = 0.04; game.chargeDir = 1; }
    updatePrediction();
  }
  if (game.phase === 'aiAim') {
    game.aiTimer += dt;
    const sol = game.aiDelivery;
    game.aimAngle = sol.angle; game.curlDir = sol.curl;
    game.weight = (sol.speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED);
    updatePrediction();
    if (game.aiTimer > 1.5) deliver(1, sol.angle, sol.speed, sol.curl);
  }
  if (game.phase === 'sliding') {
    const stone = game.activeStone;
    const humanSweep = (mouse.down || keys[' ']) && stone && stone.team === (game.mode === '2p' ? stone.team : 0);
    const aiSweep = stone && stone.team === 1 && game.mode === 'ai' &&
      Math.hypot(stone.vx, stone.vy) > 90 && Math.random() < ({ club: 0.35, pro: 0.65, champion: 0.9 })[game.difficulty];
    game.sweeping = !!(stone && stone.moving && (humanSweep || aiSweep) && game.sweepStamina > 0.02);
    if (game.sweeping) {
      game.sweepStamina = Math.max(0, game.sweepStamina - dt * 0.34);
      if (Math.random() < dt * 9) sfx.sweepSwish();
      burst(stone.x, stone.y - 26, 'rgba(255,255,255,0.9)', 2);
    } else {
      game.sweepStamina = Math.min(1, game.sweepStamina + dt * 0.1);
    }
    const events = [];
    const steps = 3;
    for (let i = 0; i < steps; i++) stepStones(game.stones, dt / steps, game.sweeping ? stone : null, events);
    for (const e of events) {
      if (e.type === 'hit') { sfx.clack(e.power); game.shake = Math.min(7, e.power / 45); burst(e.x, e.y, '#ffffff', 10); }
      if (e.type === 'out') game.commentary = 'Through the house and gone — too much weight!';
    }
    const sp = stone && !stone.out ? Math.hypot(stone.vx, stone.vy) : 0;
    sfx.setRumble(sp, game.sweeping);
    if (!anyMoving(game.stones)) {
      sfx.setRumble(0, false);
      if (stone && applyHogRule(stone, events)) {
        sfx.hogBuzz();
        game.commentary = 'Hogged! It never crossed the hog line — stone removed.';
        game.message = 'Hog-line violation';
      }
      game.countingNow = scoreEnd(game.stones);
      game.activeStone = null; game.sweeping = false;
      // Alternate throws; hammer side always throws the last stone of the end.
      game.turn = game.turn === 0 ? 1 : 0;
      if (game.stonesLeft[game.turn] === 0) game.turn = 1 - game.turn;
      beginTurn();
    }
  }
}

function draw() {
  ctx.save();
  if (game.shake > 0) ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  drawSheet(ctx, tGlobal);
  drawTrails(ctx, game.stones);
  if ((game.phase === 'aim' || game.phase === 'charging' || game.phase === 'aiAim') && !shotMode?.startsWith('end')) {
    drawAim(ctx, game);
    const ghost = makeStone(game.turn, HACK.x, HACK.y);
    ghost.rot = tGlobal * 0.4; ghost.spin = game.curlDir;
    drawStone(ctx, ghost, { active: true });
  }
  const counting = new Set((game.countingNow?.counting) || []);
  for (const s of game.stones) if (!s.out) drawStone(ctx, s, { counting: counting.has(s), active: s === game.activeStone });
  if (game.phase === 'sliding' && game.activeStone) {
    drawSweepers(ctx, game.activeStone, tGlobal, game.sweeping ? 1 : 0);
    if (game.sweeping) label(ctx, '🧹 SWEEP! SWEEP!', game.activeStone.x, game.activeStone.y - 64, '#ffd23f', 24);
  }
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawHud(ctx, game);
  if (game.phase === 'menu') {
    drawBanner(ctx, 'BUTTON & BROOM', [
      'Championship curling: 4 ends · 8 stones a side · hammer last',
      'Aim with the mouse — the dotted line reads the curl for you',
      'A / D choose in-turn or out-turn · 1–4 call the shot',
      'Hold mouse or SPACE to charge weight, release to deliver',
      'Then hold again to SWEEP it farther and straighter',
      'Closest to the button scores. Blank ends keep the hammer.',
    ], 'Click: vs Pro rival · P: hot-seat 2P · C: Champion · L: Club');
  } else if (game.phase === 'help') {
    drawBanner(ctx, 'HOW TO CURL', [
      'Draw: slide into the house. Guard: park in front of it.',
      'Takeout: peel weight removes their counter. Freeze: kiss it.',
      'Stones curl more as they slow — sweep late to straighten.',
      'A stone that never crosses the hog line is removed.',
      'Only the closest team scores, one per counting stone.',
      'Steal points without the hammer to break their hearts.',
    ], 'Click or H to return to the ice');
  } else if ((game.phase === 'endScore' || game.phase === 'over') && game.banner) {
    drawBanner(ctx, game.banner.title, game.banner.lines, game.banner.footer);
  }
}

// ---- input -------------------------------------------------------------
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  const cx = (e.touches ? e.touches[0].clientX : e.clientX), cy = (e.touches ? e.touches[0].clientY : e.clientY);
  return { x: (cx - r.left) / r.width * W, y: (cy - r.top) / r.height * H };
}
function press() {
  sfx.initAudio();
  if (game.phase === 'menu') { game.mode = 'ai'; newMatch(); return; }
  if (game.phase === 'help') { game.phase = game.beforeHelp || 'aim'; return; }
  if (game.phase === 'endScore') {
    if (game.end >= game.endsTotal) finishMatch();
    else { game.end++; startEnd(); }
    return;
  }
  if (game.phase === 'over') { game.phase = 'menu'; return; }
  if (game.phase === 'aim') { game.phase = 'charging'; game.chargeDir = 1; game.weight = Math.min(game.weight, 0.2); }
}
function release() {
  if (game.phase === 'charging') {
    deliver(game.turn, game.aimAngle, currentSpeed(), game.curlDir);
  }
}
canvas.addEventListener('mousemove', e => {
  mouse = { ...mouse, ...toGame(e) };
  if (game.phase === 'aim' || game.phase === 'charging') {
    game.aimAngle = clamp(Math.atan2(mouse.x - HACK.x, HACK.y - mouse.y), -0.24, 0.24);
    if (game.phase === 'aim') updatePrediction();
  }
});
canvas.addEventListener('mousedown', e => { mouse.down = true; mouse = { ...mouse, ...toGame(e) }; press(); });
window.addEventListener('mouseup', () => { mouse.down = false; release(); });
canvas.addEventListener('touchstart', e => { e.preventDefault(); mouse.down = true; mouse = { ...mouse, ...toGame(e) };
  if (game.phase === 'aim') game.aimAngle = clamp(Math.atan2(mouse.x - HACK.x, HACK.y - mouse.y), -0.24, 0.24);
  press(); }, { passive: false });
canvas.addEventListener('touchmove', e => { e.preventDefault(); mouse = { ...mouse, ...toGame(e) };
  if (game.phase === 'aim') { game.aimAngle = clamp(Math.atan2(mouse.x - HACK.x, HACK.y - mouse.y), -0.24, 0.24); updatePrediction(); } }, { passive: false });
canvas.addEventListener('touchend', e => { e.preventDefault(); mouse.down = false; release(); }, { passive: false });

window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keys[e.key === ' ' ? ' ' : k] = true;
  sfx.initAudio();
  if (k === 'm') game.subMessage = sfx.toggleMute() ? 'Sound off.' : 'Sound on.';
  if (k === 'h') { if (game.phase !== 'help') { game.beforeHelp = game.phase; game.phase = 'help'; } else game.phase = game.beforeHelp || 'aim'; }
  if (k === 'r') { game.phase = 'menu'; }
  if (game.phase === 'menu') {
    if (k === 'p') { game.mode = '2p'; newMatch(); }
    if (k === 'c') { game.mode = 'ai'; game.difficulty = 'champion'; newMatch(); }
    if (k === 'l') { game.mode = 'ai'; game.difficulty = 'club'; newMatch(); }
    if (k === ' ') { game.mode = 'ai'; game.difficulty = 'pro'; newMatch(); }
    return;
  }
  if (k === 'a' || k === 'arrowleft') { game.curlDir = -1; updatePrediction(); }
  if (k === 'd' || k === 'arrowright') { game.curlDir = 1; updatePrediction(); }
  const idx = ['1', '2', '3', '4'].indexOf(k);
  if (idx >= 0) { game.shotType = SHOT_TYPES[idx].id; game.weight = SHOT_TYPES[idx].weight; updatePrediction(); }
  if (e.key === ' ' && game.phase === 'aim' && !e.repeat) press();
});
window.addEventListener('keyup', e => {
  keys[e.key === ' ' ? ' ' : e.key.toLowerCase()] = false;
  if (e.key === ' ') release();
});
document.querySelectorAll('#touchbar button').forEach(btn => {
  btn.addEventListener('touchstart', e => {
    e.preventDefault(); sfx.initAudio();
    const act = btn.dataset.act;
    if (act === 'curlL') { game.curlDir = -1; updatePrediction(); }
    if (act === 'curlR') { game.curlDir = 1; updatePrediction(); }
    if (act === 'shot') {
      const i = SHOT_TYPES.findIndex(s => s.id === game.shotType);
      const next = SHOT_TYPES[(i + 1) % SHOT_TYPES.length];
      game.shotType = next.id; game.weight = next.weight; updatePrediction();
    }
    if (act === 'sweep') mouse.down = true;
  }, { passive: false });
  btn.addEventListener('touchend', () => { if (btn.dataset.act === 'sweep') mouse.down = false; });
});

// ---- deterministic screenshot scenes ------------------------------------
function placeStone(team, x, y, trailFrom) {
  const s = makeStone(team, x, y);
  s.rot = rand() * 6.28; s.spin = rand() < 0.5 ? -1 : 1;
  if (trailFrom) for (let i = 0; i <= 14; i++) {
    const f = i / 14;
    s.trail.push({ x: HACK.x + (x - HACK.x) * f + Math.sin(f * 3.1) * 16 * s.spin, y: HACK.y + (y - HACK.y) * f, swept: f > 0.55 });
  }
  game.stones.push(s); return s;
}
function setupShot(kind) {
  game.mode = 'ai'; game.difficulty = 'pro'; game.endsTotal = 4;
  if (kind === 'menu') { game.phase = 'menu'; return; }
  game.score = [3, 2]; game.endScores = [[2, 0], [0, 2], [1, 0]];
  game.end = 4; game.hammer = 0; game.turn = 0;
  if (kind === 'aim') {
    placeStone(1, HOUSE.x - 12, HOUSE.y - 4, true);
    placeStone(0, HOUSE.x + 58, HOUSE.y + 40, true);
    placeStone(1, HOUSE.x - 70, HOUSE.y + 118, true); // guard
    placeStone(0, HOUSE.x + 96, HOUSE.y - 62, true);
    game.stonesLeft = [5, 4]; game.phase = 'aim'; game.shotType = 'takeout'; game.weight = 0.84; game.curlDir = 1;
    game.aimAngle = -0.028; updatePrediction();
    game.countingNow = scoreEnd(game.stones);
    game.message = 'Your stone — peel the counter!';
    game.subMessage = 'Takeout weight called. The dotted line reads the curl.';
    game.commentary = 'Last end, one point in it, and the hammer in hand. The whole rink leans in.';
  } else if (kind === 'sweep') {
    placeStone(1, HOUSE.x - 30, HOUSE.y + 10, true);
    placeStone(0, HOUSE.x + 44, HOUSE.y - 38, true);
    placeStone(1, HOUSE.x + 84, HOUSE.y + 66, true);
    placeStone(0, HOUSE.x - 92, HOUSE.y + 30, true);
    placeStone(1, HOUSE.x - 46, HOUSE.y + 150, true);
    const hero = placeStone(0, HOUSE.x - 66, 470, true);
    hero.vx = 14; hero.vy = -196; hero.moving = true; hero.spin = 1;
    game.activeStone = hero; game.phase = 'sliding'; game.sweeping = true; game.sweepStamina = 0.72;
    game.stonesLeft = [3, 3]; game.shotType = 'draw'; game.weight = 0.5;
    game.message = 'Away! Sweep it home!';
    game.subMessage = 'Sweeping bends the line straight and carries it farther.';
    game.commentary = 'The sweepers are all over it — hard, hard, HARD!';
    game.countingNow = scoreEnd(game.stones);
  } else if (kind === 'end') {
    placeStone(0, HOUSE.x - 8, HOUSE.y - 6, true);
    placeStone(0, HOUSE.x + 40, HOUSE.y + 30, true);
    placeStone(1, HOUSE.x - 74, HOUSE.y + 44, true);
    placeStone(0, HOUSE.x - 52, HOUSE.y - 66, true);
    placeStone(1, HOUSE.x + 104, HOUSE.y - 20, true);
    placeStone(1, HOUSE.x + 20, HOUSE.y + 132, true);
    game.stonesLeft = [0, 0]; game.score = [5, 2]; game.endScores[3] = [2, 0];
    game.countingNow = scoreEnd(game.stones);
    game.phase = 'endScore';
    game.banner = { title: 'END 4: RED +2', lines: ['The hammer converts, as drawn up.', 'Score: Granite City 5 — 2 Frosthaven', 'Counting stones are ringed in gold.'], footer: 'Click for the final result' };
    game.commentary = 'Two counting, and the trophy leans toward Granite City.';
  } else { // cover: a living house, both colours, brush trail, hammer shown
    placeStone(1, HOUSE.x - 26, HOUSE.y - 14, true);
    placeStone(0, HOUSE.x + 34, HOUSE.y + 26, true);
    placeStone(0, HOUSE.x - 66, HOUSE.y + 52, true);
    placeStone(1, HOUSE.x + 88, HOUSE.y - 44, true);
    placeStone(1, HOUSE.x - 18, HOUSE.y + 158, true);
    placeStone(0, HOUSE.x + 118, HOUSE.y + 92, true);
    const hero = placeStone(0, HOUSE.x - 88, 512, true);
    hero.vx = 20; hero.vy = -210; hero.moving = true; hero.spin = 1;
    game.activeStone = hero; game.phase = 'sliding'; game.sweeping = true; game.sweepStamina = 0.8;
    game.stonesLeft = [2, 2]; game.shotType = 'draw'; game.weight = 0.52;
    game.message = 'Final end — draw for the win!';
    game.subMessage = 'Hold to sweep: farther, straighter, into the four-foot.';
    game.commentary = 'Granite City leads by one, hammer in hand, house full of granite.';
    game.countingNow = scoreEnd(game.stones);
  }
}
if (shotMode) setupShot(shotMode);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (!shotMode) update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
