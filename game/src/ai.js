// The rival skip: reads the house, picks a shot with a plan for the end,
// then delivers with human noise scaled by difficulty.
import { HOUSE, HACK, STONE_R, DIFFICULTY, clamp, speedForDistance } from './config.js';
import { predictPath, scoreEnd } from './physics.js';

const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

// Choose target point + shot kind from the current position.
// stonesLeft counts this delivery; hammerTeam throws last.
export function planShot(stones, team, stonesLeft, hammerTeam, scoreDiff) {
  const live = stones.filter(s => !s.out);
  const mine = live.filter(s => s.team === team);
  const theirs = live.filter(s => s.team !== team);
  const dBtn = s => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);
  const theirBest = theirs.slice().sort((a, b) => dBtn(a) - dBtn(b))[0];
  const myBest = mine.slice().sort((a, b) => dBtn(a) - dBtn(b))[0];
  const counting = scoreEnd(stones);
  const iCount = counting.team === team;
  const lastStone = stonesLeft === 1;

  // Their counter sits pretty and we have weight to burn: take it out.
  if (theirBest && dBtn(theirBest) < HOUSE.r8 && !iCount && (lastStone || stonesLeft <= 4 || Math.random() < 0.55)) {
    return { kind: 'takeout', target: { x: theirBest.x, y: theirBest.y }, note: 'takeout on the counter' };
  }
  // We count and stones remain: guard the shot stone.
  if (iCount && myBest && stonesLeft > 2 && Math.random() < 0.6) {
    return { kind: 'guard', target: { x: myBest.x, y: Math.min(myBest.y + 150, 430) }, note: 'guard the counter' };
  }
  // Nothing in the house early: draw to the four-foot, favouring the open side.
  if (!theirBest || dBtn(theirBest) > HOUSE.r12) {
    const side = live.some(s => s.x < HOUSE.x && s.y < 420) ? 34 : -34;
    return { kind: 'draw', target: { x: HOUSE.x + side, y: HOUSE.y + 8 }, note: 'draw to the four-foot' };
  }
  // Chasing late with the hammer: draw for the point, tucked behind cover.
  if (lastStone && hammerTeam === team) {
    return { kind: 'draw', target: { x: HOUSE.x + (theirBest.x > HOUSE.x ? -26 : 26), y: HOUSE.y - 6 }, note: 'hammer draw for the win' };
  }
  // Behind on the board: be aggressive, freeze or hit.
  if (scoreDiff < 0 && theirBest && dBtn(theirBest) < HOUSE.r12 && Math.random() < 0.5) {
    return { kind: 'freeze', target: { x: theirBest.x, y: theirBest.y + STONE_R * 2 + 2 }, note: 'freeze to their counter' };
  }
  return { kind: 'draw', target: { x: HOUSE.x + gauss() * 30, y: HOUSE.y + gauss() * 22 }, note: 'draw around the guard' };
}

// Turn a plan into angle/speed/curl, searching curl and weight so the
// simulated stone finishes nearest the target (the skip does the maths,
// the arm adds the noise).
export function solveDelivery(stones, plan, difficulty) {
  const diff = DIFFICULTY[difficulty];
  let best = null;
  for (const curl of [-1, 1]) {
    for (let w = 0; w <= 10; w++) {
      const speed = speedForDistance(HACK.y - plan.target.y) * (0.86 + w * 0.035) * (plan.kind === 'takeout' ? 1.42 : 1);
      for (let a = -4; a <= 4; a++) {
        const angle = Math.atan2(plan.target.x - HACK.x, HACK.y - plan.target.y) + a * 0.012;
        const sim = predictPath(stones, angle, speed, curl, HACK);
        const err = Math.hypot(sim.end.x - plan.target.x, sim.end.y - plan.target.y) + (plan.kind === 'takeout' && !sim.hit ? 400 : 0);
        if (!best || err < best.err) best = { angle, speed, curl, err };
      }
    }
  }
  best.angle += gauss() * diff.aimNoise;
  best.speed *= 1 + gauss() * diff.weightNoise;
  best.speed = clamp(best.speed, 140, 455);
  return best;
}
