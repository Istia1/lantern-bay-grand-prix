// hud.js — lap counter, position, item slot, speed, standings,
// countdown lights, title card and the finish podium panel.
import { TOTAL_LAPS } from './racers.js';
import { ITEM_DEFS } from './items.js';
import { formatTime, standingsWithGaps } from './race-state.js';
import { drawItemIcon } from './item-art.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function panel(ctx, x, y, w, h, fill = 'rgba(24,14,52,0.78)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function ordinal(n) {
  return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
}

export function drawHud(ctx, W, H, state, time) {
  const player = state.player;
  // Lap counter, top left — big enough to read at thumbnail size.
  panel(ctx, 18, 16, 218, 92);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd98a';
  ctx.font = `800 19px ${FONT}`;
  ctx.fillText('LAP', 36, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 52px ${FONT}`;
  ctx.fillText(player.lap + '/' + TOTAL_LAPS, 92, 66);
  ctx.fillStyle = '#cfc4ff';
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText('TIME ' + formatTime(state.raceTime), 36, 96);
  if (state.bestLap !== null) {
    ctx.fillStyle = '#9fe8c9';
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText('BEST ' + formatTime(state.bestLap), 150, 96);
  }

  // Position, top right, with the live standings under it.
  panel(ctx, W - 236, 16, 218, 92);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd98a';
  ctx.font = `800 19px ${FONT}`;
  ctx.fillText('POS', W - 150, 46);
  ctx.fillStyle = player.position === 1 ? '#ffe45c' : '#ffffff';
  ctx.font = `900 52px ${FONT}`;
  ctx.fillText(ordinal(player.position), W - 36, 66);
  ctx.fillStyle = '#cfc4ff';
  ctx.font = `700 17px ${FONT}`;
  ctx.fillText('of ' + state.racers.length + ' karts', W - 36, 96);
  drawStandings(ctx, W - 196, 118, state);

  drawProgressRibbon(ctx, 34, 150, 300, state);
  drawItemSlot(ctx, 24, H - 132, state, time);
  drawSpeedometer(ctx, W - 208, H - 132, state);
  drawDriftCharge(ctx, W / 2 - 130, H - 46, state);

  if (state.physics.wrongWayTime > 0.4 && state.phase === 'racing') {
    const flash = Math.sin(time * 9) > -0.2;
    if (flash) {
      panel(ctx, W / 2 - 190, 120, 380, 64, 'rgba(150,20,40,0.88)');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 38px ${FONT}`;
      ctx.fillText('⚠ WRONG WAY!', W / 2, 164);
    }
  } else if (state.messageTime > 0 && state.message) {
    ctx.textAlign = 'center';
    ctx.font = `900 40px ${FONT}`;
    const w = ctx.measureText(state.message).width + 56;
    panel(ctx, W / 2 - w / 2, 116, w, 62);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(state.message, W / 2, 160);
  }
  if (state.physics.inShortcut && state.phase === 'racing') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7dffd4';
    ctx.font = `900 24px ${FONT}`;
    ctx.fillText('LANTERN CUT!', W / 2, 214);
  }
}

function drawStandings(ctx, x, y, state) {
  const ranked = [...state.racers].sort((a, b) => a.position - b.position);
  panel(ctx, x - 8, y - 6, 188, ranked.length * 24 + 14, 'rgba(24,14,52,0.62)');
  ctx.textAlign = 'left';
  ranked.forEach((racer, i) => {
    const ry = y + 16 + i * 24;
    ctx.fillStyle = racer.driver.body;
    ctx.beginPath();
    ctx.arc(x + 8, ry - 5, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = racer.isPlayer ? '#ffe45c' : '#e8e2ff';
    ctx.font = `${racer.isPlayer ? 900 : 700} 16px ${FONT}`;
    ctx.fillText((i + 1) + '  ' + racer.driver.name, x + 24, ry);
    if (racer.finishedAt !== null) {
      ctx.fillStyle = '#9fe8c9';
      ctx.font = `800 13px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText('FIN', x + 168, ry);
      ctx.textAlign = 'left';
    }
  });
}

// Vertical ribbon: every kart as a coloured dot on the lap, so the
// shape of the race is readable in one glance.
function drawProgressRibbon(ctx, x, y, h, state) {
  panel(ctx, x - 14, y - 26, 56, h + 52, 'rgba(24,14,52,0.62)');
  ctx.fillStyle = '#ffd98a';
  ctx.font = `800 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('TRACK', x + 14, y - 8);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 14, y + h);
  ctx.lineTo(x + 14, y);
  ctx.stroke();
  // Checker cap at the finish end.
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#fff' : '#23233d';
    ctx.fillRect(x + 2 + i * 6, y - 2, 6, 6);
  }
  for (const racer of state.racers) {
    const lapProgress = ((racer.progress % state.track.length) + state.track.length) % state.track.length;
    const t = lapProgress / state.track.length;
    const dy = y + h - t * h;
    ctx.fillStyle = racer.driver.body;
    ctx.strokeStyle = racer.isPlayer ? '#ffffff' : 'rgba(20,10,40,0.6)';
    ctx.lineWidth = racer.isPlayer ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(x + 14, dy, racer.isPlayer ? 9 : 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawItemSlot(ctx, x, y, state, time) {
  const size = 108;
  panel(ctx, x, y, size, size);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = `800 15px ${FONT}`;
  ctx.fillText('ITEM', x + size / 2, y + 24);
  const player = state.player;
  if (state.itemRouletteTimer > 0) {
    drawItemIcon(ctx, state.rouletteFace, x + size / 2, y + 62, 52);
    ctx.fillStyle = '#cfc4ff';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('ROLLING…', x + size / 2, y + size - 8);
  } else if (player.item) {
    const pulse = 1 + Math.sin(time * 6) * 0.05;
    drawItemIcon(ctx, player.item, x + size / 2, y + 58, 54 * pulse);
    ctx.fillStyle = ITEM_DEFS[player.item].colour;
    ctx.font = `900 13px ${FONT}`;
    ctx.fillText(ITEM_DEFS[player.item].label, x + size / 2, y + size - 10);
  } else {
    ctx.fillStyle = 'rgba(207,196,255,0.55)';
    ctx.font = `900 40px ${FONT}`;
    ctx.fillText('?', x + size / 2, y + 72);
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText('HIT A CRATE', x + size / 2, y + size - 10);
  }
  if (player.shieldTime > 0) {
    ctx.fillStyle = 'rgba(24,14,52,0.85)';
    ctx.beginPath();
    ctx.roundRect(x + 8, y - 26, size - 16, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#6fd8ff';
    ctx.font = `800 13px ${FONT}`;
    ctx.fillText('SHIELD ' + Math.ceil(player.shieldTime) + 's', x + size / 2, y - 12);
  }
}

function drawSpeedometer(ctx, x, y, state) {
  const kmh = Math.round(Math.abs(state.player.speed) * 0.62);
  panel(ctx, x, y, 184, 108);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.player.boostTime > 0 ? '#ffb03a' : '#ffffff';
  ctx.font = `900 56px ${FONT}`;
  ctx.fillText(String(kmh), x + 92, y + 62);
  ctx.fillStyle = '#ffd98a';
  ctx.font = `800 16px ${FONT}`;
  ctx.fillText('KM/H', x + 92, y + 88);
  if (state.player.boostTime > 0) {
    ctx.fillStyle = '#ffb03a';
    ctx.font = `900 17px ${FONT}`;
    ctx.fillText('🔥 BOOST!', x + 92, y - 10);
  }
}

function drawDriftCharge(ctx, x, y, state) {
  const charge = state.physics.driftCharge;
  if (!state.physics.drifting && charge <= 0) return;
  panel(ctx, x, y, 260, 34, 'rgba(24,14,52,0.7)');
  ctx.fillStyle = '#2c2c4d';
  ctx.beginPath();
  ctx.roundRect(x + 10, y + 10, 240, 14, 7);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x + 260, y);
  grad.addColorStop(0, '#6fd8ff');
  grad.addColorStop(0.55, '#ffb03a');
  grad.addColorStop(1, '#ff5a3c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x + 10, y + 10, 240 * charge, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(charge >= 0.55 ? 'RELEASE FOR MINI-TURBO!' : 'DRIFTING…', x + 130, y + 21);
}

export function drawCountdown(ctx, W, H, state) {
  const step = state.countdownStep;
  // Start lights.
  const cx = W / 2;
  panel(ctx, cx - 150, 96, 300, 84);
  for (let i = 0; i < 3; i++) {
    const lit = step <= 3 - i && step > 0;
    ctx.fillStyle = lit ? '#ff3b30' : '#4a3550';
    ctx.beginPath();
    ctx.arc(cx - 84 + i * 84, 138, 30, 0, Math.PI * 2);
    ctx.fill();
    if (lit) {
      ctx.fillStyle = 'rgba(255,90,80,0.35)';
      ctx.beginPath();
      ctx.arc(cx - 84 + i * 84, 138, 44, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 120px ${FONT}`;
  ctx.strokeStyle = 'rgba(24,14,52,0.85)';
  ctx.lineWidth = 14;
  const label = step > 0 ? String(step) : 'GO!';
  ctx.strokeText(label, cx, 330);
  ctx.fillStyle = step > 0 ? '#ffe9a8' : '#7dff9a';
  ctx.fillText(label, cx, 330);
  ctx.font = `800 25px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(24,14,52,0.8)';
  ctx.lineWidth = 6;
  const hint = 'Hold ↑ GAS for a perfect start — finish 1st of 8 over 3 laps!';
  ctx.strokeText(hint, cx, H - 196);
  ctx.fillText(hint, cx, H - 196);
}

export function drawTitleCard(ctx, W, H, time) {
  const w = 760;
  const h = 430;
  const x = W / 2 - w / 2;
  const y = 92;
  panel(ctx, x, y, w, h, 'rgba(24,14,52,0.94)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText('🏮  LANTERN BAY  🏮', W / 2, y + 58);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 76px ${FONT}`;
  ctx.fillText('GRAND PRIX', W / 2, y + 132);
  ctx.fillStyle = '#ffb3c8';
  ctx.font = `800 27px ${FONT}`;
  ctx.fillText('Kart racing at sunset — drift, boost, outsmart 7 rivals!', W / 2, y + 176);
  ctx.fillStyle = '#e8e2ff';
  ctx.font = `700 24px ${FONT}`;
  const lines = [
    '🏁  3 laps · 8 karts · you start 8th — cross the finish FIRST',
    '🎁  Item crates: chili turbo · bubble shield · slip peel · seeker',
    '🌀  Hold SHIFT in bends to drift, release for a mini-turbo',
    '🏮  Find the green-lantern CUT inside the hairpin bend',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, y + 226 + i * 38));
  const pulse = 1 + Math.sin(time * 4) * 0.03;
  ctx.save();
  ctx.translate(W / 2, y + h - 52);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e33e5a';
  ctx.beginPath();
  ctx.roundRect(-190, -32, 380, 64, 32);
  ctx.fill();
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 32px ${FONT}`;
  ctx.fillText('▶  START RACE  (ENTER)', 0, 11);
  ctx.restore();
  ctx.fillStyle = '#cfc4ff';
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText('Drive ↑↓←→ / WASD · Drift SHIFT · Item SPACE · Pause P · Mute M', W / 2, y + h + 36);
}

export function drawPauseCard(ctx, W, H) {
  ctx.fillStyle = 'rgba(16,8,38,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 260, H / 2 - 120, 520, 240);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 56px ${FONT}`;
  ctx.fillText('PAUSED', W / 2, H / 2 - 34);
  ctx.fillStyle = '#e8e2ff';
  ctx.font = `700 23px ${FONT}`;
  ctx.fillText('P or ESC to resume · R respawn on track', W / 2, H / 2 + 22);
  ctx.fillText('ENTER restarts the whole race', W / 2, H / 2 + 60);
}

export function drawFinishCard(ctx, W, H, state, time) {
  const player = state.player;
  const won = player.position === 1;
  const w = 640;
  const h = 560;
  const x = W / 2 - w / 2;
  const y = 86;
  panel(ctx, x, y, w, h, 'rgba(24,14,52,0.96)');
  ctx.textAlign = 'center';
  ctx.font = `900 64px ${FONT}`;
  ctx.fillStyle = won ? '#ffe45c' : '#ffffff';
  ctx.fillText(won ? '🏆 YOU WIN!' : 'FINISHED ' + ordinal(player.position).toUpperCase(), W / 2, y + 78);
  ctx.fillStyle = '#ffb3c8';
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText(
    won ? 'Lantern Bay champion — the bay lights up for you!' : 'The lanterns still glow. One more race?',
    W / 2, y + 116,
  );
  const rows = standingsWithGaps(state);
  rows.forEach((row, i) => {
    const ry = y + 162 + i * 42;
    if (i < 3) {
      ctx.fillStyle = ['rgba(255,212,71,0.30)', 'rgba(210,220,235,0.24)', 'rgba(230,160,100,0.24)'][i];
      ctx.beginPath();
      ctx.roundRect(x + 36, ry - 28, w - 72, 38, 10);
      ctx.fill();
    }
    ctx.fillStyle = row.racer.driver.body;
    ctx.beginPath();
    ctx.arc(x + 78, ry - 8, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = row.racer.isPlayer ? '#ffe45c' : '#ffffff';
    ctx.font = `${row.racer.isPlayer ? 900 : 800} 25px ${FONT}`;
    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '   ';
    ctx.fillText(medal + ' ' + (i + 1) + '. ' + row.racer.driver.name, x + 104, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#cfc4ff';
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(row.gapText, x + w - 56, ry);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = '#e8e2ff';
  ctx.font = `700 21px ${FONT}`;
  ctx.fillText(
    'Your laps: ' + state.lapTimes.map(formatTime).join('  ·  ') +
    (state.bestLap !== null ? '   Best ' + formatTime(state.bestLap) : ''),
    W / 2, y + h - 74,
  );
  const pulse = 1 + Math.sin(time * 4) * 0.03;
  ctx.save();
  ctx.translate(W / 2, y + h - 34);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e33e5a';
  ctx.beginPath();
  ctx.roundRect(-170, -26, 340, 52, 26);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 26px ${FONT}`;
  ctx.fillText('↻  RACE AGAIN (ENTER)', 0, 9);
  ctx.restore();
}
