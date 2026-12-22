// main.js — boots Lantern Bay Grand Prix: fixed-step race simulation,
// event sounds, phase changes (title → countdown → race → podium).
import { createRace, startCountdown, updateRace, snapshotForQc } from './race-state.js';
import { Renderer } from './renderer.js';
import { InputState } from './input.js';
import { SoundBank } from './audio.js';

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const input = new InputState(canvas);
const sound = new SoundBank();
let state = createRace();
let lastTime = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function resetRace(toCountdown) {
  state = createRace();
  renderer.particles = [];
  if (toCountdown) startCountdown(state);
}

function handleEvents(events) {
  for (const e of events) {
    switch (e.type) {
      case 'countBeep': sound.countBeep(e.final); break;
      case 'perfectStart': sound.boostWhoosh(); break;
      case 'cratePickup': sound.itemPickup(); break;
      case 'rouletteTick': sound.rouletteTick(); break;
      case 'itemReady': sound.itemPickup(); break;
      case 'playerBoost': case 'boostPad': sound.boostWhoosh(); break;
      case 'miniTurbo': sound.miniTurbo(); break;
      case 'playerShield': sound.shieldPop(); break;
      case 'playerSeeker': sound.seekerLaunch(); break;
      case 'kartBump': case 'wallScrape': sound.thud(); break;
      case 'spin': if (e.racer.isPlayer) sound.spinOut(); break;
      case 'shieldBlock': if (e.racer.isPlayer) sound.shieldPop(); break;
      case 'lapDone': sound.lapChime(false); break;
      case 'finalLap': sound.lapChime(true); break;
      case 'playerFinished':
        sound.finishJingle(e.position === 1);
        renderer.celebrate(state);
        break;
      default: break;
    }
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - lastTime) / 1000;
  lastTime = now;
  dt = Math.min(dt, 0.1);
  if (input.anyGesture) sound.ensureStarted();
  if (input.consume('muteQueued')) sound.setMuted(!sound.muted);

  if (state.phase === 'title') {
    if (input.consume('confirmQueued') || input.consume('itemQueued')) {
      sound.ensureStarted();
      startCountdown(state);
    }
  } else if (state.phase === 'finished') {
    if (input.consume('confirmQueued')) resetRace(true);
  } else if (state.phase === 'paused') {
    if (input.consume('pauseQueued')) state.phase = 'racing';
    else if (input.consume('confirmQueued')) resetRace(true);
  } else {
    if (state.phase === 'racing' && input.consume('pauseQueued')) {
      state.phase = 'paused';
    } else {
      accumulator += dt;
      let guard = 0;
      while (accumulator >= STEP && guard < 6) {
        const events = updateRace(state, input, STEP);
        handleEvents(events);
        accumulator -= STEP;
        guard++;
        if (state.phase !== 'racing' && state.phase !== 'countdown') break;
      }
      if (guard >= 6) accumulator = 0;
    }
  }

  const racing = state.phase === 'racing' || state.phase === 'countdown';
  sound.updateEngine(
    Math.abs(state.player.speed) / 300,
    state.physics.drifting,
    racing,
  );
  renderer.render(state, dt);
}
requestAnimationFrame(frame);

// Read-only handle for automated play-testing: lets a test driver read
// race state while steering with real keyboard events.
window.__lanternBay = {
  version: '1.0.0',
  snapshot: () => snapshotForQc(state),
};
