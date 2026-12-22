// racers.js — the eight drivers of Lantern Bay and their kart colours.
export const TOTAL_LAPS = 3;

export const DRIVERS = [
  { name: 'YOU',   body: '#ffcf3f', trim: '#e33e5a', helmet: '#ffffff', skill: 1.00, aggression: 0.5 },
  { name: 'ZARA',  body: '#e33e5a', trim: '#ffd166', helmet: '#2b2d5c', skill: 0.985, aggression: 0.8 },
  { name: 'MILO',  body: '#2ec4b6', trim: '#ffffff', helmet: '#ff8a3d', skill: 0.972, aggression: 0.45 },
  { name: 'KIKO',  body: '#7b5cff', trim: '#ffcf3f', helmet: '#ffe9f3', skill: 0.966, aggression: 0.65 },
  { name: 'BRAM',  body: '#3d8bff', trim: '#ffffff', helmet: '#12263a', skill: 0.958, aggression: 0.55 },
  { name: 'SUKI',  body: '#ff8ac2', trim: '#7b5cff', helmet: '#ffffff', skill: 0.950, aggression: 0.4 },
  { name: 'OTTO',  body: '#57cc5e', trim: '#1d5c2e', helmet: '#ffd166', skill: 0.942, aggression: 0.6 },
  { name: 'PIP',   body: '#ff8a3d', trim: '#5c2e12', helmet: '#2ec4b6', skill: 0.934, aggression: 0.35 },
];

export function makeRacer(driver, gridSlot) {
  const row = Math.floor(gridSlot / 2);
  const col = gridSlot % 2 === 0 ? -0.42 : 0.42;
  return {
    driver,
    isPlayer: gridSlot === 7,
    // Grid: pole position furthest forward; the player starts last (8th)
    // so the whole field is in view at the countdown.
    progress: (7 - gridSlot) * 16,
    x: col,
    speed: 0,
    steerVisual: 0,
    driftVisual: 0,
    spinTime: 0,
    spinAngle: 0,
    invulnerableTime: 0,
    boostTime: 0,
    shieldTime: 0,
    item: null,
    itemRoulette: 0,
    finishedAt: null,
    lap: 1,
    position: gridSlot + 1,
    laneTarget: col,
    laneTimer: 2 + gridSlot,
    itemTimer: 6 + gridSlot * 2.5,
    bumpCooldown: 0,
    wheelSpin: 0,
  };
}

export function makeGrid() {
  // Grid order: rivals in slots 0..6 (Zara on pole), player slot 7.
  const order = [1, 2, 3, 4, 5, 6, 7, 0];
  return order.map((driverIndex, slot) => makeRacer(DRIVERS[driverIndex], slot));
}

export function rankRacers(racers) {
  const sorted = [...racers].sort((a, b) => {
    if (a.finishedAt !== null && b.finishedAt !== null) return a.finishedAt - b.finishedAt;
    if (a.finishedAt !== null) return -1;
    if (b.finishedAt !== null) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((r, i) => { r.position = i + 1; });
  return sorted;
}
