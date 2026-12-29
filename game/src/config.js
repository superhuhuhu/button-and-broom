// Button & Broom — sheet geometry and tuning, in canvas pixels.
// The sheet is seen from above: hack at the bottom, house at the top.
export const W = 1280, H = 800;
export const SHEET = { x0: 372, x1: 908, cx: 640, top: 26, bottom: 774 };
export const HOUSE = { x: 640, y: 178, r12: 124, r8: 84, r4: 46, button: 15 };
export const HACK = { x: 640, y: 736 };
export const HOG_Y = 336;          // far hog line: a stone must fully cross it
export const BACK_Y = 40;          // back line: fully past it and the stone is gone
export const STONE_R = 17;
export const FRICTION = 58;        // px/s^2 of pebble drag on a sliding stone
export const RESTITUTION = 0.93;   // granite on granite is lively
export const CURL = 11;          // lateral bend at full rotation, grows as stone slows
export const MIN_SPEED = 130, MAX_SPEED = 455;
export const TEAMS = [
  { name: 'YOU', club: 'Granite City', color: '#d7263d', dark: '#8f1425', handle: '#ff5964' },
  { name: 'RIVAL', club: 'Frosthaven', color: '#f4b41a', dark: '#a87408', handle: '#ffd23f' },
];
export const SHOT_TYPES = [
  { id: 'draw', name: 'Draw', hint: 'slide it into the house', weight: 0.39 },
  { id: 'guard', name: 'Guard', hint: 'park it in front', weight: 0.3 },
  { id: 'takeout', name: 'Takeout', hint: 'blast their stone out', weight: 0.78 },
  { id: 'freeze', name: 'Freeze', hint: 'kiss their counter', weight: 0.4 },
];
export const DIFFICULTY = {
  club:     { label: 'Club',     aimNoise: 0.030, weightNoise: 0.055, sweep: 0.35 },
  pro:      { label: 'Pro',      aimNoise: 0.016, weightNoise: 0.030, sweep: 0.65 },
  champion: { label: 'Champion', aimNoise: 0.008, weightNoise: 0.016, sweep: 0.9 },
};
export const COMMENTARY = {
  draw: ['A delicate draw, feathered toward the button…', 'Weight looks lovely — the sweepers are hovering.'],
  guard: ['A guard goes up, a granite sentry at the gate.', 'That one is parked right where the skip asked.'],
  takeout: ['Peel weight! Granite meets granite!', 'A thunderous takeout — the house echoes.'],
  freeze: ['Freezing right onto the counter, bold as brass.', 'A kiss, not a crash. Beautiful touch.'],
  score: ['The measure comes out… and the crowd holds its breath.', 'Counting stones in the house — every inch matters.'],
  steal: ['A steal! Points without the hammer sting twice.', 'They stole the end right out from under the hammer.'],
  blank: ['A blank end — the hammer stays home.', 'Nothing counts. The chess match continues.'],
};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const speedForDistance = d => Math.sqrt(2 * FRICTION * Math.max(0, d));
