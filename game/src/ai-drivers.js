// ai-drivers.js — seven rival drivers: racing lines, fair rubber-
// banding (speed only, never teleporting), item use and mistakes.
import { segmentAt, curveAhead } from './track.js';
import { rollItem, makePeel, makeSeeker } from './items.js';

const AI_TOP_SPEED = 277;

export function updateAiDriver(state, racer, dt, events, rand = Math.random) {
  const { track, player } = state;
  const seg = segmentAt(track, racer.progress);
  if (racer.boostTime > 0) racer.boostTime -= dt;
  if (racer.shieldTime > 0) racer.shieldTime -= dt;
  if (racer.invulnerableTime > 0) racer.invulnerableTime -= dt;
  if (racer.bumpCooldown > 0) racer.bumpCooldown -= dt;

  if (racer.spinTime > 0) {
    racer.spinTime -= dt;
    racer.spinAngle += dt * 11;
    racer.speed = Math.max(24, racer.speed - 290 * dt);
    racer.progress += racer.speed * dt;
    racer.wheelSpin += racer.speed * dt * 0.11;
    return;
  }
  racer.spinAngle = 0;

  // Target speed: driver skill, bend ahead, and a gentle rubber band
  // around the player so races stay honest but close.
  const bend = Math.abs(curveAhead(track, racer.progress, 12));
  let target = AI_TOP_SPEED * racer.driver.skill * (1 - Math.min(0.26, bend * 2.7));
  const gapToPlayer = racer.progress - player.progress;
  if (gapToPlayer > 820) target *= 0.945;         // leader eases off a touch
  else if (gapToPlayer < -520) target *= 1.06;   // tail gets a tow, capped
  if (racer.boostTime > 0) target = 318;
  const accel = racer.speed < target ? 119 : 240;
  racer.speed += Math.max(-accel * dt, Math.min(accel * dt, target - racer.speed));

  // Racing line: aim for the inside of the coming bend, wander a
  // little, and avoid a peel or kart directly ahead when seen.
  racer.laneTimer -= dt;
  if (racer.laneTimer <= 0) {
    racer.laneTimer = 1.6 + rand() * 2.6;
    const inside = -Math.sign(curveAhead(track, racer.progress, 18)) * 0.52;
    racer.laneTarget = Math.max(-0.78, Math.min(0.78, inside + (rand() - 0.5) * 0.55));
  }
  let wantX = racer.laneTarget;
  for (const p of state.projectiles) {
    if (p.kind === 'peel' && p.owner !== racer) {
      const gap = p.progress - racer.progress;
      if (gap > 0 && gap < 90 && Math.abs(p.x - racer.x) < 0.4 && rand() < 0.86) {
        wantX = p.x + (racer.x >= p.x ? 0.72 : -0.72);
      }
    }
  }
  for (const other of state.racers) {
    if (other === racer) continue;
    const gap = other.progress - racer.progress;
    if (gap > 0 && gap < 34 && Math.abs(other.x - racer.x) < 0.44) {
      wantX = other.x + (racer.x >= other.x ? 0.66 : -0.66);
      if (gap < 16) racer.speed = Math.min(racer.speed, other.speed + 26);
    }
  }
  wantX = Math.max(-0.92, Math.min(0.92, wantX));
  const lateralRate = 1.15 + racer.driver.aggression * 0.5;
  const dx = wantX - racer.x;
  racer.x += Math.max(-lateralRate * dt, Math.min(lateralRate * dt, dx * 2.2 * dt));
  racer.steerVisual += (Math.max(-1, Math.min(1, dx * 2)) - racer.steerVisual) * Math.min(1, dt * 6);
  racer.driftVisual = Math.abs(seg.curve) > 0.034 && racer.speed > 170
    ? -Math.sign(seg.curve) * 0.8 : racer.driftVisual * 0.9;

  // Items: rivals collect from the same crates on a timer that only
  // runs near item rows, then use what they rolled after a delay.
  racer.itemTimer -= dt;
  const nearRow = track.itemRowIndexes.some((idx) => {
    const rowProgress = idx * 14;
    const lapProgress = ((racer.progress % track.length) + track.length) % track.length;
    return Math.abs(lapProgress - rowProgress) < 26;
  });
  if (!racer.item && nearRow && racer.itemTimer <= 0) {
    racer.item = rollItem(racer.position, state.racers.length, rand);
    racer.itemTimer = 3.5 + rand() * 5;
    events.push({ type: 'aiItemPickup', racer, item: racer.item });
  } else if (racer.item && racer.itemTimer <= 0) {
    useAiItem(state, racer, events);
    racer.item = null;
    racer.itemTimer = 7 + rand() * 8;
  }

  racer.progress += racer.speed * dt;
  racer.wheelSpin += racer.speed * dt * 0.11;
}

function useAiItem(state, racer, events) {
  const item = racer.item;
  if (item === 'chili') {
    racer.boostTime = Math.max(racer.boostTime, 2.1);
  } else if (item === 'shield') {
    racer.shieldTime = 9;
  } else if (item === 'peel') {
    state.projectiles.push(makePeel(racer, racer.progress - 9, racer.x));
  } else if (item === 'seeker') {
    // Only fire with somebody plausibly ahead; otherwise hold the shot
    // as a boost so the item is never pure waste.
    const ahead = state.racers.some((r) => r !== racer && r.progress > racer.progress && r.progress - racer.progress < 420);
    if (ahead) state.projectiles.push(makeSeeker(racer, racer.progress + 8, racer.x));
    else racer.boostTime = Math.max(racer.boostTime, 1.4);
  }
  events.push({ type: 'aiItemUse', racer, item });
}
