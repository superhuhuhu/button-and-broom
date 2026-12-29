// All drawing: pebbled ice, painted house, granite stones with handles,
// sweepers with brooms, brush-frost trails, and the scoreboard panels.
import { W, H, SHEET, HOUSE, HACK, HOG_Y, BACK_Y, STONE_R, TEAMS, SHOT_TYPES, clamp } from './config.js';

let pebble = null;
function makePebble() {
  pebble = document.createElement('canvas'); pebble.width = 256; pebble.height = 256;
  const g = pebble.getContext('2d');
  g.fillStyle = '#dcebf5'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = Math.random() * 1.7 + 0.4;
    g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(150,180,205,0.35)';
    g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill();
  }
}

export function drawSheet(ctx, t) {
  if (!pebble) makePebble();
  // Arena surround: dark boards, crowd glow, ad hoardings.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#10263f'); bg.addColorStop(1, '#0a1828');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { // crowd specks in the gloom
    ctx.fillStyle = `rgba(${180 + (i * 37) % 60},${190 + (i * 53) % 50},220,${0.05 + (i % 5) * 0.02})`;
    ctx.beginPath(); ctx.arc((i * 149) % W, 8 + (i * 29) % 16, 2.2, 0, 6.29); ctx.fill();
  }
  // Ice
  const ice = ctx.createLinearGradient(SHEET.x0, 0, SHEET.x1, 0);
  ice.addColorStop(0, '#c9dfee'); ice.addColorStop(0.5, '#eef6fc'); ice.addColorStop(1, '#c9dfee');
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.x0 - 14, 14, SHEET.x1 - SHEET.x0 + 28, H - 28, 16); ctx.fill();
  ctx.save();
  roundRect(ctx, SHEET.x0 - 14, 14, SHEET.x1 - SHEET.x0 + 28, H - 28, 16); ctx.clip();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = ctx.createPattern(pebble, 'repeat');
  ctx.fillRect(SHEET.x0 - 14, 14, SHEET.x1 - SHEET.x0 + 28, H - 28);
  ctx.globalAlpha = 1;
  // Skate-scratch sheen sweeping slowly down the sheet
  const sheen = ctx.createLinearGradient(0, (t * 26) % 1100 - 200, 0, (t * 26) % 1100 + 60);
  sheen.addColorStop(0, 'rgba(255,255,255,0)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0.10)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen; ctx.fillRect(SHEET.x0, 0, SHEET.x1 - SHEET.x0, H);
  // House rings: 12ft blue, 8ft white, 4ft red, button
  ring(ctx, HOUSE.r12, '#2b6cb0'); ring(ctx, HOUSE.r8, '#f7fafc'); ring(ctx, HOUSE.r4, '#c53030'); ring(ctx, HOUSE.button, '#f7fafc');
  ctx.strokeStyle = 'rgba(30,60,90,0.35)'; ctx.lineWidth = 1.5;
  for (const r of [HOUSE.r12, HOUSE.r8, HOUSE.r4, HOUSE.button]) { ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 6.29); ctx.stroke(); }
  // Lines: centre, tee, back, hog (thick red), hack
  line(ctx, HOUSE.x, 22, HOUSE.x, H - 22, 'rgba(43,108,176,0.4)', 2);
  line(ctx, SHEET.x0, HOUSE.y, SHEET.x1, HOUSE.y, 'rgba(43,108,176,0.45)', 2);
  line(ctx, SHEET.x0, BACK_Y, SHEET.x1, BACK_Y, 'rgba(197,48,48,0.7)', 3);
  line(ctx, SHEET.x0, HOG_Y, SHEET.x1, HOG_Y, '#c53030', 7);
  label(ctx, 'HOG LINE', SHEET.x0 + 8, HOG_Y - 10, '#a02c2c', 13, 'left');
  label(ctx, 'BACK LINE', SHEET.x0 + 8, BACK_Y - 8, '#a02c2c', 12, 'left');
  label(ctx, 'TEE LINE', SHEET.x1 - 8, HOUSE.y - 8, '#2b6cb0', 12, 'right');
  // Hacks
  ctx.fillStyle = '#33475e';
  roundRect(ctx, HACK.x - 26, HACK.y + 14, 20, 9, 3); ctx.fill();
  roundRect(ctx, HACK.x + 6, HACK.y + 14, 20, 9, 3); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#7fa8c9'; ctx.lineWidth = 3;
  roundRect(ctx, SHEET.x0 - 14, 14, SHEET.x1 - SHEET.x0 + 28, H - 28, 16); ctx.stroke();
  // Hoardings
  hoarding(ctx, SHEET.x0 - 14, H - 34, 'BUTTON & BROOM');
  hoarding(ctx, SHEET.x1 - 150, H - 34, 'GRANITE CITY RINK');
}

function ring(ctx, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 6.29); ctx.fill(); }
function line(ctx, x1, y1, x2, y2, color, w) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function label(ctx, text, x, y, color, size, align = 'center', font = 'Georgia') {
  ctx.fillStyle = color; ctx.font = `bold ${size}px ${font}, serif`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}
function hoarding(ctx, x, y, text) {
  ctx.fillStyle = 'rgba(16,38,63,0.85)'; roundRect(ctx, x, y, 164, 22, 5); ctx.fill();
  label(ctx, text, x + 82, y + 11, '#cfe4f7', 12);
}

// Frosty brush trail + the stone's own polished path.
export function drawTrails(ctx, stones) {
  for (const s of stones) {
    if (s.out || s.trail.length < 2) continue;
    for (let i = 1; i < s.trail.length; i++) {
      const a = s.trail[i - 1], b = s.trail[i], f = i / s.trail.length;
      ctx.strokeStyle = b.swept ? `rgba(255,255,255,${0.55 * f})` : `rgba(140,175,205,${0.3 * f})`;
      ctx.lineWidth = b.swept ? 19 : 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
}

export function drawStone(ctx, s, opts = {}) {
  const team = TEAMS[s.team] || TEAMS[0];
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(20,40,60,0.30)';
  ctx.beginPath(); ctx.ellipse(3, 6, STONE_R, STONE_R * 0.82, 0, 0, 6.29); ctx.fill();
  const body = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE_R + 2);
  body.addColorStop(0, '#f4f6f8'); body.addColorStop(0.55, '#c3ccd4'); body.addColorStop(1, '#7e8b97');
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, 6.29); ctx.fill();
  // Granite speckle, rotating with the stone
  ctx.save(); ctx.rotate(s.rot);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.399, r = 3 + (i * 7) % 12;
    ctx.fillStyle = i % 3 ? 'rgba(70,85,100,0.5)' : 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.3, 0, 6.29); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = '#5b6a77'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R - 1, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,105,120,0.55)'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R - 5.5, 0, 6.29); ctx.stroke(); // running band
  // Handle: coloured grip on two posts, turned by the rotation
  ctx.save(); ctx.rotate(s.rot + (s.spin < 0 ? -0.5 : 0.5));
  ctx.fillStyle = '#39434e';
  ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = team.dark; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -12); ctx.stroke();
  ctx.strokeStyle = team.handle; ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.moveTo(-8, -12); ctx.lineTo(8, -12); ctx.stroke();
  ctx.restore();
  if (opts.counting) {
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(0, 0, STONE_R + 6, 0, 6.29); ctx.stroke(); ctx.setLineDash([]);
  }
  if (opts.active) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, STONE_R + 4 + Math.sin(Date.now() / 160) * 1.6, 0, 6.29); ctx.stroke();
  }
  ctx.restore();
}

// Two sweepers skating ahead of the stone, brooms scrubbing side to side.
export function drawSweepers(ctx, stone, t, intensity) {
  if (!stone || stone.out) return;
  const sp = Math.hypot(stone.vx, stone.vy); if (sp < 8) return;
  const ux = stone.vx / sp, uy = stone.vy / sp, px = -uy, py = ux;
  for (const side of [-1, 1]) {
    const scrub = Math.sin(t * (intensity > 0 ? 26 : 7) + side * 2) * (intensity > 0 ? 13 : 4);
    const bx = stone.x + ux * 34 + px * (side * 20 + scrub);
    const by = stone.y + uy * 34 + py * (side * 20 + scrub);
    const hx = stone.x + ux * 58 + px * side * 30, hy = stone.y + uy * 58 + py * side * 30;
    ctx.strokeStyle = '#8a6b45'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = intensity > 0 ? '#ffd23f' : '#d9c08a';
    ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.atan2(uy, ux));
    roundRect(ctx, -5, -13, 10, 26, 4); ctx.fill(); ctx.restore();
    // Skater: jacket, head, legs in stride
    const team = TEAMS[stone.team];
    ctx.fillStyle = team.color;
    ctx.beginPath(); ctx.ellipse(hx, hy, 10, 13, Math.atan2(uy, ux) + Math.PI / 2, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#f2c9a0'; ctx.beginPath(); ctx.arc(hx - ux * 4, hy - uy * 4, 6, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#22303f'; ctx.lineWidth = 4.5;
    const stride = Math.sin(t * 11 + side * 3) * 8;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - ux * 15 + px * stride, hy - uy * 15 + py * stride); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - ux * 15 - px * stride, hy - uy * 15 - py * stride); ctx.stroke();
  }
}

export function drawAim(ctx, game) {
  const { aimAngle, weight, curlDir, prediction } = game;
  if (prediction) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    prediction.pts.forEach((p, i) => {
      if (i % 2) return;
      ctx.globalAlpha = 0.25 + 0.6 * (i / prediction.pts.length);
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, 6.29); ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.strokeStyle = prediction.hit ? '#ffd23f' : '#ffffff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(prediction.end.x, prediction.end.y, STONE_R, 0, 6.29); ctx.stroke();
    label(ctx, prediction.hit ? 'CONTACT!' : 'stops here', prediction.end.x + 64, prediction.end.y - STONE_R - 16, prediction.hit ? '#b8860b' : '#2b6cb0', 16);
  }
  // Broom target the skip holds up
  const tx = HACK.x + Math.sin(aimAngle) * 430, ty = HACK.y - Math.cos(aimAngle) * 430;
  ctx.strokeStyle = TEAMS[game.turn].handle; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(tx, ty - 26); ctx.lineTo(tx, ty + 18); ctx.stroke();
  ctx.fillStyle = TEAMS[game.turn].color; roundRect(ctx, tx - 13, ty + 16, 26, 9, 4); ctx.fill();
  label(ctx, curlDir < 0 ? '⟲ in-turn' : 'out-turn ⟳', HACK.x, HACK.y + 46, '#eaf4ff', 16);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(13,32,52,0.88)'; roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(127,168,201,0.5)'; ctx.lineWidth = 1.5; roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}

export function drawHud(ctx, game) {
  // Left: title, scoreboard, end-by-end table, hammer
  panel(ctx, 18, 18, 330, 764);
  label(ctx, 'BUTTON & BROOM', 183, 52, '#ffd23f', 30);
  label(ctx, '— championship curling —', 183, 80, '#9fc3e2', 15);
  TEAMS.forEach((team, i) => {
    const y = 132 + i * 86, active = game.turn === i && game.phase !== 'over';
    ctx.fillStyle = active ? 'rgba(255,210,63,0.14)' : 'rgba(255,255,255,0.04)';
    roundRect(ctx, 36, y - 34, 294, 72, 10); ctx.fill();
    ctx.fillStyle = team.color; ctx.beginPath(); ctx.arc(66, y + 2, 17, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(66, y + 2, 7, 0, 6.29); ctx.fill();
    label(ctx, i === 0 ? (game.mode === '2p' ? 'RED' : 'YOU') : (game.mode === '2p' ? 'YELLOW' : 'RIVAL'), 96, y - 8, '#ffffff', 21, 'left');
    label(ctx, team.club, 96, y + 16, '#9fc3e2', 14, 'left');
    label(ctx, String(game.score[i]), 292, y + 2, '#ffd23f', 44, 'right');
  });
  label(ctx, `END ${Math.min(game.end, game.endsTotal)} of ${game.endsTotal}`, 150, 322, '#ffffff', 24);
  label(ctx, `🔨 ${game.hammer === 0 ? 'RED' : 'YELLOW'}`, 268, 322, '#ffd23f', 17);
  // Stones remaining as pips
  TEAMS.forEach((team, i) => {
    label(ctx, i === 0 ? 'RED' : 'YEL', 52, 356 + i * 30, team.handle, 14, 'left');
    for (let k = 0; k < 8; k++) {
      ctx.fillStyle = k < game.stonesLeft[i] ? team.color : 'rgba(255,255,255,0.14)';
      ctx.beginPath(); ctx.arc(104 + k * 27, 356 + i * 30, 10, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(104 + k * 27, 356 + i * 30, 3.6, 0, 6.29); ctx.fill();
    }
  });
  // End-by-end score table
  const ty = 432;
  label(ctx, 'END', 52, ty, '#9fc3e2', 13, 'left');
  for (let e = 0; e < game.endsTotal; e++) label(ctx, String(e + 1), 104 + e * 30, ty, '#9fc3e2', 14);
  label(ctx, 'TOT', 104 + game.endsTotal * 30 + 14, ty, '#ffd23f', 13);
  TEAMS.forEach((team, i) => {
    label(ctx, i === 0 ? 'RED' : 'YEL', 52, ty + 26 + i * 26, team.handle, 14, 'left');
    for (let e = 0; e < game.endsTotal; e++) {
      const v = game.endScores[e] ? game.endScores[e][i] : null;
      label(ctx, v === null ? '·' : String(v), 104 + e * 30, ty + 26 + i * 26, '#ffffff', 16);
    }
    label(ctx, String(game.score[i]), 104 + game.endsTotal * 30 + 14, ty + 26 + i * 26, '#ffd23f', 16);
  });
  // Counting-now readout
  const c = game.countingNow;
  panel(ctx, 36, 540, 294, 62);
  if (c && c.points > 0) {
    label(ctx, `${c.team === 0 ? 'RED' : 'YELLOW'} counting ${c.points}`, 183, 562, TEAMS[c.team].handle, 19);
    label(ctx, 'closest stone to the button scores', 183, 586, '#9fc3e2', 13);
  } else {
    label(ctx, 'House is empty', 183, 562, '#ffffff', 19);
    label(ctx, 'first stone in sets the pace', 183, 586, '#9fc3e2', 13);
  }
  label(ctx, game.message || '', 183, 640, '#eaf4ff', 16);
  wrapText(ctx, game.subMessage || '', 183, 668, 290, 19, '#9fc3e2', 14);
  label(ctx, 'M mute · H help · R restart', 183, 756, '#6f93b4', 13);

  // Right: shot caller, weight meter, commentary
  panel(ctx, 932, 18, 330, 764);
  label(ctx, 'THE SKIP CALLS', 1097, 52, '#ffd23f', 22);
  SHOT_TYPES.forEach((s, i) => {
    const y = 92 + i * 58, sel = game.shotType === s.id;
    ctx.fillStyle = sel ? 'rgba(255,210,63,0.20)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, 950, y, 294, 50, 10); ctx.fill();
    if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; roundRect(ctx, 950, y, 294, 50, 10); ctx.stroke(); }
    label(ctx, `${i + 1}  ${s.name}`, 968, y + 25, sel ? '#ffd23f' : '#ffffff', 19, 'left');
    label(ctx, s.hint, 1228, y + 25, '#9fc3e2', 13, 'right');
  });
  label(ctx, 'WEIGHT', 1097, 348, '#ffffff', 17);
  // Weight meter with zones: guard / draw / takeout
  const mx = 962, mw = 270, my = 372;
  const zones = [[0, 0.34, '#3d6b96', 'GUARD'], [0.34, 0.5, '#2f9e6e', 'DRAW'], [0.5, 0.72, '#c9972f', 'HIT'], [0.72, 1, '#c53030', 'PEEL']];
  for (const [a, b, col, name] of zones) {
    ctx.fillStyle = col; ctx.globalAlpha = 0.75;
    ctx.fillRect(mx + a * mw, my, (b - a) * mw, 26); ctx.globalAlpha = 1;
    label(ctx, name, mx + (a + b) / 2 * mw, my + 40, col, 12);
  }
  const wx = mx + clamp(game.weight, 0, 1) * mw;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(wx, my - 8); ctx.lineTo(wx - 8, my - 20); ctx.lineTo(wx + 8, my - 20); ctx.closePath(); ctx.fill();
  ctx.fillRect(wx - 2, my - 6, 4, 38);
  label(ctx, game.phase === 'charging' ? 'RELEASE TO DELIVER!' : 'hold mouse / SPACE to charge', 1097, 442, game.phase === 'charging' ? '#ffd23f' : '#9fc3e2', 15);
  label(ctx, 'SWEEP POWER', 1097, 482, '#ffffff', 17);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; roundRect(ctx, mx, 500, mw, 18, 8); ctx.fill();
  ctx.fillStyle = game.sweepStamina > 0.3 ? '#ffd23f' : '#c53030';
  roundRect(ctx, mx, 500, mw * clamp(game.sweepStamina, 0, 1), 18, 8); ctx.fill();
  label(ctx, 'hold mouse / SPACE while it slides', 1097, 538, '#9fc3e2', 14);
  label(ctx, 'sweeping = farther + straighter', 1097, 560, '#9fc3e2', 14);
  panel(ctx, 950, 592, 294, 118);
  label(ctx, '🎙 RINK SIDE', 1097, 616, '#ffd23f', 15);
  wrapText(ctx, game.commentary || 'Welcome to Granite City, where the ice is keen and the granite is honest.', 1097, 646, 270, 20, '#eaf4ff', 15);
  label(ctx, `vs ${game.mode === '2p' ? 'a friend (hot-seat)' : game.difficulty} · ${game.endsTotal} ends`, 1097, 744, '#6f93b4', 14);
}

export function wrapText(ctx, text, cx, y, maxW, lh, color, size) {
  ctx.fillStyle = color; ctx.font = `${size}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const words = String(text).split(' '); let lineTxt = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(lineTxt + w).width > maxW && lineTxt) { ctx.fillText(lineTxt, cx, yy); yy += lh; lineTxt = ''; }
    lineTxt += w + ' ';
  }
  if (lineTxt) ctx.fillText(lineTxt.trim(), cx, yy);
  return yy;
}

export function drawBanner(ctx, title, lines, footer) {
  ctx.fillStyle = 'rgba(6,16,28,0.72)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 190, 600, 420);
  label(ctx, title, 640, 262, '#ffd23f', 46);
  lines.forEach((l, i) => label(ctx, l, 640, 330 + i * 38, '#eaf4ff', 21));
  if (footer) label(ctx, footer, 640, 556, '#9fc3e2', 17);
}
