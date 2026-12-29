// Stone physics: pebble friction, rotational curl, granite collisions.
// A stone curls more as it slows — the last metres bend the most, which is
// exactly why sweeping (less friction, straighter line) matters late.
import { SHEET, HOUSE, BACK_Y, HOG_Y, STONE_R, FRICTION, RESTITUTION, CURL, clamp } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, rot: Math.random() * 6.28, spin: 0, moving: false, out: false, touched: false, trail: [] };
}

export function launch(stone, angle, speed, curlDir) {
  stone.vx = Math.sin(angle) * speed;
  stone.vy = -Math.cos(angle) * speed;
  stone.spin = curlDir; // -1 in-turn (bends left), +1 out-turn (bends right)
  stone.moving = true;
  stone.touched = false;
}

// One fixed step. `sweeping` polishes the pebble ahead of the stone:
// friction drops so it runs farther, and the curl straightens.
export function stepStones(stones, dt, sweepingId, events) {
  for (const s of stones) {
    if (s.out || !s.moving) continue;
    const sp = Math.hypot(s.vx, s.vy);
    if (sp < 4) { s.vx = s.vy = 0; s.moving = false; continue; }
    const swept = sweepingId === s;
    const drag = FRICTION * (swept ? 0.52 : 1);
    const ux = s.vx / sp, uy = s.vy / sp;
    // Curl: perpendicular bend, weak at speed, strong as the stone dies.
    const bend = CURL * s.spin * clamp(150 / (sp + 60), 0.35, 1.25) * (swept ? 0.45 : 1);
    s.vx += (-uy * bend - ux * drag) * dt;
    s.vy += (ux * bend - uy * drag) * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.rot += s.spin * dt * (0.6 + sp / 220);
    if (s.trail.length === 0 || Math.hypot(s.x - s.trail[s.trail.length - 1].x, s.y - s.trail[s.trail.length - 1].y) > 9) {
      s.trail.push({ x: s.x, y: s.y, swept });
      if (s.trail.length > 90) s.trail.shift();
    }
    // Side boards and back line: fully out means removed.
    if (s.x < SHEET.x0 - STONE_R || s.x > SHEET.x1 + STONE_R || s.y < BACK_Y - STONE_R || s.y > SHEET.bottom + 30) {
      s.out = true; s.moving = false; s.vx = s.vy = 0;
      events.push({ type: 'out', stone: s });
    }
  }
  // Equal-mass elastic collisions with a little energy loss.
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (a.out || b.out) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = STONE_R * 2;
    if (d === 0 || d >= min) continue;
    const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
    a.x -= nx * overlap; a.y -= ny * overlap;
    b.x += nx * overlap; b.y += ny * overlap;
    const p = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (p <= 0) continue;
    const imp = p * (1 + RESTITUTION) / 2;
    a.vx -= imp * nx; a.vy -= imp * ny;
    b.vx += imp * nx; b.vy += imp * ny;
    // A glancing hit spins both stones up a touch.
    const tangent = (a.vx - b.vx) * -ny + (a.vy - b.vy) * nx;
    a.spin = clamp(a.spin + tangent * 0.004, -1.4, 1.4);
    b.spin = clamp(b.spin - tangent * 0.004, -1.4, 1.4);
    a.moving = b.moving = true;
    a.touched = b.touched = true;
    events.push({ type: 'hit', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: p });
  }
}

export const anyMoving = stones => stones.some(s => s.moving && !s.out);

// Hog-line rule: the delivered stone must fully cross the far hog line,
// unless it struck another stone on the way.
export function applyHogRule(stone, events) {
  if (!stone.out && !stone.touched && stone.y - STONE_R > HOG_Y) {
    stone.out = true;
    events.push({ type: 'hogged', stone });
    return true;
  }
  return false;
}

// End scoring: only the team with the closest stone scores, one point for
// every stone of theirs nearer the button than the opponent's best.
export function scoreEnd(stones) {
  const inHouse = stones.filter(s => !s.out && Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) <= HOUSE.r12 + STONE_R)
    .map(s => ({ s, d: Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) })).sort((a, b) => a.d - b.d);
  if (!inHouse.length) return { team: -1, points: 0, counting: [] };
  const winner = inHouse[0].s.team;
  const counting = [];
  for (const e of inHouse) { if (e.s.team !== winner) break; counting.push(e.s); }
  return { team: winner, points: counting.length, counting };
}

// Simulate a delivery on a clone for the aim preview dotted line.
export function predictPath(stones, angle, speed, curlDir, from) {
  const ghost = makeStone(-1, from.x, from.y);
  launch(ghost, angle, speed, curlDir);
  const clones = stones.filter(s => !s.out).map(s => ({ ...s, vx: 0, vy: 0, moving: false, trail: [] }));
  const all = [ghost, ...clones];
  const pts = [];
  const events = [];
  for (let i = 0; i < 900; i++) {
    stepStones(all, 1 / 60, null, events);
    if (i % 7 === 0) pts.push({ x: ghost.x, y: ghost.y });
    if (!ghost.moving || ghost.out) break;
  }
  return { pts, end: { x: ghost.x, y: ghost.y }, hit: ghost.touched };
}
