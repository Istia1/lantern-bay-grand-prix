// items.js — fair comeback items: chili turbo, bubble shield, slip peel
// and the seeker sprocket. Nothing here guarantees a win; position in
// the pack decides what the crate hands you.
export const ITEM_DEFS = {
  chili:  { label: 'CHILI TURBO',    icon: 'chili',  colour: '#ff5a3c' },
  shield: { label: 'BUBBLE SHIELD',  icon: 'bubble', colour: '#6fd8ff' },
  peel:   { label: 'SLIP PEEL',      icon: 'peel',   colour: '#ffd93d' },
  seeker: { label: 'SEEKER SPROCKET', icon: 'gear',  colour: '#c0c8d8' },
};

// Leaders get defence and traps; the back of the pack gets speed and a
// seeker. Weighted, never certain.
export function rollItem(position, fieldSize, rand = Math.random) {
  const backness = fieldSize <= 1 ? 0 : (position - 1) / (fieldSize - 1);
  const weights = [
    ['chili', 0.16 + backness * 0.42],
    ['shield', 0.34 - backness * 0.16],
    ['peel', 0.34 - backness * 0.18],
    ['seeker', 0.16 + backness * 0.30],
  ];
  let total = 0;
  for (const [, w] of weights) total += Math.max(0.02, w);
  let pick = rand() * total;
  for (const [id, w] of weights) {
    pick -= Math.max(0.02, w);
    if (pick <= 0) return id;
  }
  return 'chili';
}

export function makePeel(owner, progress, x) {
  return { kind: 'peel', owner, progress, x, age: 0, dead: false };
}

export function makeSeeker(owner, progress, x) {
  return { kind: 'seeker', owner, progress, x, age: 0, dead: false, target: null };
}

// A hit spins a kart exactly once, then grants brief immunity so a
// second item in the same moment cannot chain-spin it.
export function applyHit(racer, events, sourceLabel) {
  if (racer.invulnerableTime > 0 || racer.spinTime > 0) return 'immune';
  if (racer.shieldTime > 0) {
    racer.shieldTime = 0;
    racer.invulnerableTime = 1.2;
    events.push({ type: 'shieldBlock', racer, sourceLabel });
    return 'blocked';
  }
  racer.spinTime = 1.15;
  racer.invulnerableTime = 2.4;
  racer.boostTime = 0;
  events.push({ type: 'spin', racer, sourceLabel });
  return 'spun';
}

export function updateProjectiles(state, dt, events) {
  const { racers, projectiles } = state;
  for (const p of projectiles) {
    if (p.dead) continue;
    p.age += dt;
    if (p.kind === 'peel') {
      if (p.age > 45) p.dead = true;
      for (const r of racers) {
        if (r === p.owner && p.age < 1.5) continue;
        if (Math.abs(r.progress - p.progress) < 5 && Math.abs(r.x - p.x) < 0.34 && r.speed > 30) {
          if (applyHit(r, events, 'slip peel') !== 'immune') p.dead = true;
          break;
        }
      }
    } else if (p.kind === 'seeker') {
      p.progress += 335 * dt;
      if (p.age > 6) { p.dead = true; continue; }
      // Home on the nearest racer ahead of the owner within range.
      let best = null;
      for (const r of racers) {
        if (r === p.owner) continue;
        const gap = r.progress - p.progress;
        if (gap > -4 && gap < 260 && (!best || gap < best.progress - p.progress)) best = r;
      }
      p.target = best;
      if (best) {
        const want = best.x;
        p.x += Math.max(-2.4 * dt, Math.min(2.4 * dt, (want - p.x) * 3.2 * dt));
        if (Math.abs(best.progress - p.progress) < 6 && Math.abs(best.x - p.x) < 0.5) {
          applyHit(best, events, 'seeker sprocket');
          p.dead = true;
        }
      }
    }
  }
  state.projectiles = projectiles.filter((p) => !p.dead);
}
