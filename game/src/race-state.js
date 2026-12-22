// race-state.js — the whole race: countdown, laps, positions, item
// crates, kart-to-kart bumps and the finish. Pure logic, no drawing.
import { buildTrack, segmentAt } from './track.js';
import { makeGrid, rankRacers, TOTAL_LAPS } from './racers.js';
import { makePlayerPhysics, updatePlayerKart, respawnPlayer } from './kart-physics.js';
import { updateAiDriver } from './ai-drivers.js';
import { rollItem, makePeel, makeSeeker, updateProjectiles, ITEM_DEFS } from './items.js';

export const RACE_PHASES = ['title', 'countdown', 'racing', 'paused', 'finished'];

export function createRace() {
  const track = buildTrack();
  const racers = makeGrid();
  const state = {
    phase: 'title',
    track,
    racers,
    player: racers.find((r) => r.isPlayer),
    physics: makePlayerPhysics(),
    projectiles: [],
    particles: [],
    countdown: 0,
    countdownStep: 4,
    raceTime: 0,
    lapStartTime: 0,
    lapTimes: [],
    bestLap: null,
    message: '',
    messageTime: 0,
    launchBoostArmed: false,
    finishOrder: [],
    events: [],
    itemRouletteTimer: 0,
    rouletteFace: 'chili',
    rouletteTick: 0,
    confetti: [],
    titleOrbit: 0,
  };
  rankRacers(racers);
  return state;
}

export function startCountdown(state) {
  state.phase = 'countdown';
  state.countdown = 3.6;
  state.countdownStep = 4;
  state.launchBoostArmed = false;
}

function setMessage(state, text, seconds = 2.2) {
  state.message = text;
  state.messageTime = seconds;
}

export function usePlayerItem(state, events) {
  const player = state.player;
  if (!player.item || state.itemRouletteTimer > 0) return false;
  const item = player.item;
  player.item = null;
  if (item === 'chili') {
    player.boostTime = Math.max(player.boostTime, 2.4);
    events.push({ type: 'playerBoost', racer: player });
  } else if (item === 'shield') {
    player.shieldTime = 10;
    events.push({ type: 'playerShield', racer: player });
  } else if (item === 'peel') {
    state.projectiles.push(makePeel(player, player.progress - 9, player.x));
    events.push({ type: 'playerPeel', racer: player });
  } else if (item === 'seeker') {
    state.projectiles.push(makeSeeker(player, player.progress + 8, player.x));
    events.push({ type: 'playerSeeker', racer: player });
  }
  setMessage(state, ITEM_DEFS[item].label + '!', 1.4);
  return true;
}

function collectItemCrates(state, dt, events) {
  const { track, player } = state;
  for (const seg of track.segments) {
    if (!seg.itemBoxes) continue;
    for (const box of seg.itemBoxes) {
      if (box.taken) {
        box.respawnAt -= dt;
        if (box.respawnAt <= 0) box.taken = false;
      }
    }
  }
  if (player.item || state.itemRouletteTimer > 0 || player.speed < 30) return;
  const seg = segmentAt(track, player.progress);
  if (!seg.itemBoxes) return;
  for (const box of seg.itemBoxes) {
    if (!box.taken && Math.abs(player.x - box.x) < 0.4) {
      box.taken = true;
      box.respawnAt = 9;
      state.itemRouletteTimer = 0.85;
      state.rouletteTick = 0;
      events.push({ type: 'cratePickup', racer: player });
      return;
    }
  }
}

function bumpKarts(state, dt, events) {
  const { player } = state;
  for (const other of state.racers) {
    if (other === player) continue;
    const gap = other.progress - player.progress;
    if (Math.abs(gap) < 7.5 && Math.abs(other.x - player.x) < 0.42) {
      const side = player.x >= other.x ? 1 : -1;
      player.x += side * dt * 2.6;
      other.x -= side * dt * 1.7;
      if (player.bumpCooldown <= 0 && Math.abs(player.speed - other.speed) > 12) {
        player.bumpCooldown = 0.55;
        other.bumpCooldown = 0.55;
        if (gap > 0) player.speed *= 0.84; else other.speed *= 0.88;
        state.physics.shake = Math.min(1, state.physics.shake + 0.5);
        events.push({ type: 'kartBump', racer: player, other });
      }
    }
  }
  // Rival-on-rival shuffling so the pack never stacks into one kart.
  for (let i = 0; i < state.racers.length; i++) {
    for (let j = i + 1; j < state.racers.length; j++) {
      const a = state.racers[i];
      const b = state.racers[j];
      if (a.isPlayer || b.isPlayer) continue;
      if (Math.abs(a.progress - b.progress) < 7 && Math.abs(a.x - b.x) < 0.4) {
        const side = a.x >= b.x ? 1 : -1;
        a.x += side * dt * 1.4;
        b.x -= side * dt * 1.4;
      }
    }
  }
}

function checkLapAndFinish(state, events) {
  const { track, player } = state;
  for (const racer of state.racers) {
    racer.lap = Math.min(TOTAL_LAPS, Math.floor(Math.max(0, racer.progress) / track.length) + 1);
    if (racer.finishedAt === null && racer.progress >= TOTAL_LAPS * track.length) {
      racer.finishedAt = state.raceTime;
      state.finishOrder.push(racer);
      events.push({ type: 'racerFinished', racer });
    }
  }
  const playerLap = Math.floor(Math.max(0, player.progress) / track.length) + 1;
  if (playerLap > state.lapTimes.length + 1 && player.finishedAt === null) {
    const lapTime = state.raceTime - state.lapStartTime;
    state.lapTimes.push(lapTime);
    state.lapStartTime = state.raceTime;
    if (state.bestLap === null || lapTime < state.bestLap) state.bestLap = lapTime;
    if (playerLap === TOTAL_LAPS) {
      setMessage(state, 'FINAL LAP!', 2.6);
      events.push({ type: 'finalLap', racer: player });
    } else {
      setMessage(state, 'LAP ' + playerLap + ' OF ' + TOTAL_LAPS, 2.2);
      events.push({ type: 'lapDone', racer: player, lapTime });
    }
  }
  if (player.finishedAt !== null && state.phase === 'racing') {
    const finalLapTime = state.raceTime - state.lapStartTime;
    state.lapTimes.push(finalLapTime);
    if (state.bestLap === null || finalLapTime < state.bestLap) state.bestLap = finalLapTime;
    state.phase = 'finished';
    rankRacers(state.racers);
    events.push({ type: 'playerFinished', racer: player, position: player.position });
  }
}

export function updateRace(state, input, dt) {
  const events = [];
  state.titleOrbit += dt;
  if (state.messageTime > 0) state.messageTime -= dt;

  if (state.phase === 'countdown') {
    state.countdown -= dt;
    const step = Math.ceil(state.countdown - 0.6);
    if (step !== state.countdownStep && step >= 0 && step <= 3) {
      state.countdownStep = step;
      events.push({ type: 'countBeep', final: step === 0 });
    }
    if (input.gas) state.launchBoostArmed = true;
    // Rivals rev and creep; nobody moves before GO.
    for (const racer of state.racers) racer.wheelSpin += dt * (input.gas && racer.isPlayer ? 6 : 1.5);
    if (state.countdown <= 0.6) {
      state.phase = 'racing';
      state.raceTime = 0;
      state.lapStartTime = 0;
      if (state.launchBoostArmed && input.gas) {
        state.player.boostTime = 0.85;
        setMessage(state, 'PERFECT START!', 1.6);
        events.push({ type: 'perfectStart', racer: state.player });
      } else {
        setMessage(state, 'GO!', 1.2);
      }
    }
    return events;
  }

  if (state.phase !== 'racing') return events;

  state.raceTime += dt;
  if (input.consume('respawnQueued')) {
    respawnPlayer(state, events);
    setMessage(state, 'BACK ON TRACK', 1.2);
  }
  if (input.consume('itemQueued')) usePlayerItem(state, events);

  updatePlayerKart(state, input, dt, events);
  for (const racer of state.racers) {
    if (!racer.isPlayer) updateAiDriver(state, racer, dt, events);
  }
  bumpKarts(state, dt, events);
  collectItemCrates(state, dt, events);

  if (state.itemRouletteTimer > 0) {
    state.itemRouletteTimer -= dt;
    state.rouletteTick -= dt;
    if (state.rouletteTick <= 0) {
      state.rouletteTick = 0.09;
      const ids = Object.keys(ITEM_DEFS);
      state.rouletteFace = ids[(Math.random() * ids.length) | 0];
      events.push({ type: 'rouletteTick' });
    }
    if (state.itemRouletteTimer <= 0) {
      state.player.item = rollItem(state.player.position, state.racers.length);
      events.push({ type: 'itemReady', racer: state.player, item: state.player.item });
      setMessage(state, ITEM_DEFS[state.player.item].label + ' — SPACE TO USE', 1.8);
    }
  }

  updateProjectiles(state, dt, events);
  for (const e of events) {
    if (e.type === 'spin' && e.racer.isPlayer) setMessage(state, 'SPUN OUT BY ' + e.sourceLabel.toUpperCase() + '!', 1.8);
    if (e.type === 'shieldBlock' && e.racer.isPlayer) setMessage(state, 'SHIELD BLOCKED IT!', 1.6);
    if (e.type === 'miniTurbo') setMessage(state, 'MINI-TURBO!', 1.1);
    if (e.type === 'boostPad') setMessage(state, 'BOOST PAD!', 1.0);
  }
  checkLapAndFinish(state, events);
  rankRacers(state.racers);
  return events;
}

export function standingsWithGaps(state) {
  const ranked = rankRacers(state.racers);
  const winner = ranked[0];
  return ranked.map((racer) => {
    let gapText = '';
    if (racer === winner) gapText = racer.finishedAt !== null ? formatTime(racer.finishedAt) : 'LEADER';
    else if (racer.finishedAt !== null && winner.finishedAt !== null) {
      gapText = '+' + (racer.finishedAt - winner.finishedAt).toFixed(2) + 's';
    } else {
      const metres = Math.max(0, (winner.progress - racer.progress) / 14);
      gapText = metres < 1 ? 'CLOSE!' : Math.round(metres) + 'm back';
    }
    return { racer, position: racer.position, gapText };
  });
}

export function formatTime(seconds) {
  if (seconds === null || seconds === undefined) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ':' + s.toFixed(1).padStart(4, '0');
}

export function snapshotForQc(state) {
  const p = state.player;
  const seg = segmentAt(state.track, p.progress);
  return {
    phase: state.phase,
    raceTime: state.raceTime,
    player: {
      progress: p.progress, x: p.x, speed: p.speed, lap: p.lap,
      position: p.position, item: p.item, boostTime: p.boostTime,
      shieldTime: p.shieldTime, spinTime: p.spinTime,
      finishedAt: p.finishedAt,
    },
    curveHere: seg.curve,
    curveAhead: segmentAt(state.track, p.progress + 14 * 10).curve,
    offRoad: state.physics.offRoad,
    inShortcut: state.physics.inShortcut,
    drifting: state.physics.drifting,
    driftCharge: state.physics.driftCharge,
    wrongWay: state.physics.wrongWayTime > 0.4,
    trackLength: state.track.length,
    totalLaps: TOTAL_LAPS,
    rivals: state.racers.filter((r) => !r.isPlayer)
      .map((r) => ({ name: r.driver.name, progress: r.progress, x: r.x, speed: r.speed, position: r.position, finishedAt: r.finishedAt })),
    projectiles: state.projectiles.map((pr) => ({ kind: pr.kind, progress: pr.progress, x: pr.x })),
    lapTimes: [...state.lapTimes],
    message: state.messageTime > 0 ? state.message : '',
  };
}
