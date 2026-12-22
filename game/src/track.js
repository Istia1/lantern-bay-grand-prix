// track.js — Lantern Bay circuit geometry: segments, curves, hills,
// item rows, boost pads and the lantern shortcut cut.
export const SEG_LEN = 14;          // world units per segment
export const ROAD_HALF = 11;        // world half-width of the tarmac
export const DRAW_SEGMENTS = 120;   // segments projected each frame
export const CAMERA_HEIGHT = 4.7;
export const CAMERA_DEPTH = 1.02;
export const CAMERA_BACK = 6;      // camera sits this far behind the kart

const easeIn = (a, b, t) => a + (b - a) * t * t;
const easeInOut = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);
const lastY = (segs) => (segs.length === 0 ? 0 : segs[segs.length - 1].y2);

function addSegment(segs, curve, y) {
  const n = segs.length;
  segs.push({
    index: n,
    curve,
    y1: lastY(segs),
    y2: y,
    z1: n * SEG_LEN,
    z2: (n + 1) * SEG_LEN,
    sprites: [],
    itemBoxes: null,
    boostPad: null,
    shortcut: false,
    startLine: false,
    fog: 0,
    clip: 0,
    p1: { x: 0, y: 0, z: 0, scale: 0, sx: 0, sy: 0, w: 0 },
    p2: { x: 0, y: 0, z: 0, scale: 0, sx: 0, sy: 0, w: 0 },
  });
}

function addRoad(segs, enter, hold, leave, curve, hill) {
  const startY = lastY(segs);
  const endY = startY + hill * 1.7;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) {
    addSegment(segs, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  }
  for (let n = 0; n < hold; n++) {
    addSegment(segs, curve, easeInOut(startY, endY, (enter + n) / total));
  }
  for (let n = 0; n < leave; n++) {
    addSegment(segs, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
  }
}

// Deterministic pseudo-random from a seed, so scenery is stable per load.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const SCENERY_KINDS = ['lantern', 'palm', 'lantern', 'pine', 'sign', 'lantern', 'rock', 'palm'];

export function buildTrack() {
  const segs = [];
  // One lap of Lantern Bay: harbour straight, lighthouse hairpin, the
  // S-bends over the causeway, a sunset sweeper, the lantern cut, home.
  addRoad(segs, 18, 22, 10, 0, 0);          // start straight past the grandstand
  addRoad(segs, 22, 26, 22, 0.020, 3);      // gentle right, climbing
  addRoad(segs, 14, 16, 14, 0, -2);         // harbour straight
  addRoad(segs, 26, 30, 26, -0.052, 7);     // lighthouse hairpin (left)
  addRoad(segs, 16, 20, 16, 0.012, -8);     // downhill release
  addRoad(segs, 20, 22, 20, 0.036, 2);      // causeway S, right first
  addRoad(segs, 20, 22, 20, -0.036, -2);    // causeway S, then left
  addRoad(segs, 14, 18, 14, 0, 1);          // market straight
  addRoad(segs, 28, 34, 28, 0.030, 5);      // sunset sweeper (right)
  addRoad(segs, 24, 30, 24, -0.046, -4);    // lantern cut bend (left, shortcut inside)
  addRoad(segs, 16, 22, 16, 0.014, -3);     // boardwalk run
  addRoad(segs, 20, 24, 20, 0.026, 1);      // final right onto the straight
  addRoad(segs, 16, 26, 10, 0, 0);          // home straight
  // Flatten the seam so the lap joins smoothly.
  const seamY = lastY(segs);
  for (let n = 0; n < segs.length; n++) {
    const t = n / segs.length;
    segs[n].y1 -= seamY * t;
    segs[n].y2 -= seamY * ((n + 1) / segs.length);
  }
  const rand = seededRandom(20261222);
  for (let n = 0; n < segs.length; n++) {
    const seg = segs[n];
    if (n % 4 === 0) seg.sprites.push({ kind: 'lantern', side: -1, offset: -1.55 });
    if (n % 4 === 2) seg.sprites.push({ kind: 'lantern', side: 1, offset: 1.55 });
    if (n % 3 === 1 && rand() < 0.8) {
      const side = rand() < 0.5 ? -1 : 1;
      seg.sprites.push({ kind: SCENERY_KINDS[(rand() * SCENERY_KINDS.length) | 0], side, offset: side * (2.1 + rand() * 2.4) });
    }
    if (n % 23 === 11) seg.sprites.push({ kind: 'billboard', side: n % 46 === 11 ? -1 : 1, offset: (n % 46 === 11 ? -1 : 1) * 2.6, word: ['LANTERN BAY', 'DRIFT!', 'TURBO TEA', 'PIER 9', 'GO GO GO'][(n / 23 | 0) % 5] });
  }
  // Start/finish gantry segments.
  for (let n = 0; n < 4; n++) segs[n].startLine = true;
  segs[2].sprites.push({ kind: 'gantry', side: 0, offset: 0 });
  segs[8].sprites.push({ kind: 'grandstand', side: -1, offset: -3.4 });
  segs[14].sprites.push({ kind: 'grandstand', side: 1, offset: 3.4 });
  // Item rows: three floating crates across the road, four times a lap.
  const itemRows = [0.10, 0.34, 0.58, 0.84];
  for (const f of itemRows) {
    const idx = Math.floor(f * segs.length);
    segs[idx].itemBoxes = [-0.55, 0, 0.55].map((x) => ({ x, taken: false, respawnAt: 0 }));
  }
  // Boost pads reward a brave line.
  const pads = [[0.22, -0.5], [0.47, 0.45], [0.70, -0.45], [0.93, 0.3]];
  for (const [f, x] of pads) segs[Math.floor(f * segs.length)].boostPad = { x };
  // The lantern cut: inside gravel of the left bend (segments ~0.66–0.74).
  const cutStart = Math.floor(0.665 * segs.length);
  const cutEnd = Math.floor(0.735 * segs.length);
  for (let n = cutStart; n < cutEnd; n++) {
    segs[n].shortcut = true;
    if (n % 4 === 0) segs[n].sprites.push({ kind: 'cutLantern', side: -1, offset: -2.15 });
  }
  segs[cutStart].sprites.push({ kind: 'cutSign', side: -1, offset: -2.3 });
  return {
    segments: segs,
    length: segs.length * SEG_LEN,
    itemRowIndexes: itemRows.map((f) => Math.floor(f * segs.length)),
    cutStart, cutEnd,
  };
}

export function segmentAt(track, z) {
  const n = track.segments.length;
  const idx = ((Math.floor(z / SEG_LEN) % n) + n) % n;
  return track.segments[idx];
}

export function curveAhead(track, z, lookSegments = 14) {
  let sum = 0;
  for (let i = 0; i < lookSegments; i++) sum += segmentAt(track, z + i * SEG_LEN).curve;
  return sum / lookSegments;
}
