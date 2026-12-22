// kart-physics.js — player kart handling: acceleration, steering,
// drift with a chargeable mini-turbo, off-road drag and boost pads.
import { segmentAt, SEG_LEN } from './track.js';

export const PLAYER_MAX_SPEED = 268;
export const BOOST_MAX_SPEED = 322;
export const REVERSE_MAX_SPEED = -46;

export function makePlayerPhysics() {
  return {
    drifting: false,
    driftDirection: 0,
    driftCharge: 0,       // 0..1, full charge pays a mini-turbo
    offRoad: false,
    inShortcut: false,
    wrongWayTime: 0,
    shake: 0,
    lastPadSegment: -1,
  };
}

export function updatePlayerKart(state, input, dt, events) {
  const { track, player, physics } = state;
  const seg = segmentAt(track, player.progress);
  const speedRatio = Math.abs(player.speed) / PLAYER_MAX_SPEED;
  physics.offRoad = Math.abs(player.x) > 1.02;
  physics.inShortcut = seg.shortcut && player.x < -1.02 && player.x > -2.05;
  const onCut = physics.inShortcut;

  if (player.spinTime > 0) {
    player.spinTime -= dt;
    player.spinAngle += dt * 11;
    player.speed = Math.max(26, player.speed - 300 * dt);
    physics.drifting = false;
    physics.driftCharge = 0;
  } else {
    player.spinAngle = 0;
    const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    // Drift: hold drift while steering at speed; the kart yaws, turns
    // harder and charges a mini-turbo released with the button.
    const wantDrift = input.drift && steer !== 0 && player.speed > 120;
    if (wantDrift && !physics.drifting) {
      physics.drifting = true;
      physics.driftDirection = steer;
      physics.driftCharge = 0;
      events.push({ type: 'driftStart', racer: player });
    }
    if (physics.drifting) {
      if (!input.drift || player.speed < 70) {
        if (physics.driftCharge >= 0.55) {
          player.boostTime = Math.max(player.boostTime, 0.7 + physics.driftCharge * 0.9);
          events.push({ type: 'miniTurbo', racer: player, charge: physics.driftCharge });
        }
        physics.drifting = false;
        physics.driftCharge = 0;
      } else {
        physics.driftCharge = Math.min(1, physics.driftCharge + dt * 0.62);
        const steerInto = steer === physics.driftDirection ? 1 : steer === 0 ? 0.45 : 0.12;
        player.x += physics.driftDirection * steerInto * dt * (1.55 + speedRatio * 0.9);
        player.speed = Math.max(120, player.speed - 14 * dt);
      }
    }
    if (!physics.drifting) {
      const steerRate = 2.35 * Math.min(1, speedRatio * 2.2 + 0.12);
      player.x += steer * steerRate * dt * (player.speed < 0 ? -1 : 1);
    }
    player.steerVisual += ((steer * (physics.drifting ? 1.6 : 1)) - player.steerVisual) * Math.min(1, dt * 10);
    player.driftVisual += ((physics.drifting ? physics.driftDirection : 0) - player.driftVisual) * Math.min(1, dt * 8);

    // The bend throws the kart outward; drifting resists it.
    const centrifugal = physics.drifting ? 0.55 : 1;
    player.x -= seg.curve * speedRatio * speedRatio * 26 * centrifugal * dt;

    const boosting = player.boostTime > 0;
    const topSpeed = boosting ? BOOST_MAX_SPEED : PLAYER_MAX_SPEED;
    if (input.gas) {
      player.speed += (boosting ? 190 : 128) * dt * (1 - Math.max(0, player.speed) / (topSpeed * 1.25));
    } else if (input.brake) {
      player.speed -= (player.speed > 4 ? 300 : 95) * dt;
    } else {
      player.speed -= 34 * dt;
    }
    if (physics.offRoad && !onCut && player.speed > 118) {
      player.speed -= 235 * dt; // grass and sand drag hard
    }
    if (!boosting && player.speed > PLAYER_MAX_SPEED) {
      player.speed = Math.max(PLAYER_MAX_SPEED, player.speed - 160 * dt);
    }
    player.speed = Math.max(REVERSE_MAX_SPEED, Math.min(BOOST_MAX_SPEED, player.speed));
  }

  if (player.boostTime > 0) player.boostTime -= dt;
  if (player.shieldTime > 0) player.shieldTime -= dt;
  if (player.invulnerableTime > 0) player.invulnerableTime -= dt;
  if (player.bumpCooldown > 0) player.bumpCooldown -= dt;
  physics.shake = Math.max(0, physics.shake - dt * 2.6);

  // Walls of the world: the bay on one side, festival fences on the
  // other. Hitting them scrubs speed but never traps the kart.
  if (player.x < -2.35 || player.x > 2.35) {
    player.x = Math.max(-2.35, Math.min(2.35, player.x));
    if (Math.abs(player.speed) > 90) {
      player.speed *= 0.72;
      physics.shake = Math.min(1, physics.shake + 0.55);
      events.push({ type: 'wallScrape', racer: player });
    }
  }

  // The lantern cut is genuinely shorter: progress counts faster on
  // its gravel, which is the whole point of finding it.
  const progressRate = onCut && player.speed > 0 ? 1.32 : 1;
  player.progress += player.speed * progressRate * dt;
  player.wheelSpin += player.speed * dt * 0.11;

  physics.wrongWayTime = player.speed < -8 ? physics.wrongWayTime + dt : 0;

  // Boost pads.
  const nowSeg = segmentAt(track, player.progress);
  if (nowSeg.boostPad && nowSeg.index !== physics.lastPadSegment &&
      Math.abs(player.x - nowSeg.boostPad.x) < 0.42 && player.speed > 40) {
    physics.lastPadSegment = nowSeg.index;
    player.boostTime = Math.max(player.boostTime, 1.15);
    events.push({ type: 'boostPad', racer: player });
  }
  if (!nowSeg.boostPad) physics.lastPadSegment = -1;
  return seg;
}

export function respawnPlayer(state, events) {
  const { player, physics } = state;
  player.x = 0;
  player.speed = Math.min(player.speed, 40);
  player.spinTime = 0;
  physics.drifting = false;
  physics.driftCharge = 0;
  events.push({ type: 'respawn', racer: player });
}

export function segmentIndexAt(track, progress) {
  const n = track.segments.length;
  return ((Math.floor(progress / SEG_LEN) % n) + n) % n;
}
