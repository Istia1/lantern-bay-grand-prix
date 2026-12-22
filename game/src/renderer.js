// renderer.js — pseudo-3D road projection and scene composition:
// sunset sky, segmented tarmac with rumble strips, sprites, karts,
// item crates, particles and the HUD on top.
import { SEG_LEN, ROAD_HALF, DRAW_SEGMENTS, CAMERA_HEIGHT, CAMERA_DEPTH, CAMERA_BACK, segmentAt } from './track.js';
import { drawSky, drawSprite, drawGantry } from './scenery.js';
import { drawKart } from './kart-art.js';
import { drawItemCrate, drawPeelOnRoad, drawSeeker } from './item-art.js';
import { drawHud, drawCountdown, drawTitleCard, drawPauseCard, drawFinishCard } from './hud.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

const COLOURS = {
  grassLight: '#31916f', grassDark: '#227052',
  sandLight: '#e8b07d', sandDark: '#dd9f66',
  roadLight: '#4a4a63', roadDark: '#43435b',
  rumbleLight: '#f4f1ea', rumbleDark: '#e33e5a',
  lane: 'rgba(255,243,196,0.85)',
  cutLight: '#8a6a4a', cutDark: '#7d5f40',
};

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function project(p, cameraX, cameraY, cameraZ, W, H) {
  const dz = p.z - cameraZ;
  p.scale = CAMERA_DEPTH / Math.max(1, dz);
  p.sx = W / 2 + (p.scale * (p.x - cameraX) * W) / 2;
  p.sy = H / 2 - (p.scale * (p.y - cameraY) * H) / 2;
  p.w = (p.scale * ROAD_HALF * W) / 2;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.skyOffset = 0;
    this.particles = [];
    this.time = 0;
  }

  spawnParticle(p) {
    if (this.particles.length < 420) this.particles.push(p);
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.gravity || 0) * dt;
      p.size += (p.grow || 0) * dt;
      if (p.spin) p.angle += p.spin * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife || 1)));
      ctx.save();
      ctx.globalAlpha = alpha * (p.alpha ?? 1);
      ctx.translate(p.x, p.y);
      if (p.angle) ctx.rotate(p.angle);
      ctx.fillStyle = p.colour;
      if (p.shape === 'rect') ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      else {
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.5, p.size), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  render(state, dt) {
    const ctx = this.ctx;
    const W = VIEW_W;
    const H = VIEW_H;
    this.time += dt;
    const time = this.time;
    const { track, player } = state;
    const playerSeg = segmentAt(track, player.progress);
    const playerPercent = (((player.progress % SEG_LEN) + SEG_LEN) % SEG_LEN) / SEG_LEN;
    const cameraZ = player.progress - CAMERA_BACK;
    const cameraX = player.x * ROAD_HALF * 0.92;
    const playerY = playerSeg.y1 + (playerSeg.y2 - playerSeg.y1) * playerPercent;
    const cameraY = playerY + CAMERA_HEIGHT;
    const speedRatio = Math.abs(player.speed) / 268;
    this.skyOffset += playerSeg.curve * speedRatio * dt * 2600;

    const shake = state.physics.shake;
    ctx.save();
    if (shake > 0.02) {
      ctx.translate((Math.random() - 0.5) * shake * 14, (Math.random() - 0.5) * shake * 10);
    }
    const horizon = drawSky(ctx, W, H, this.skyOffset, -(playerY * 2.2), time);
    // Ground base under the segments.
    const ground = ctx.createLinearGradient(0, horizon, 0, H);
    ground.addColorStop(0, '#27795f');
    ground.addColorStop(0.25, '#2e8b6e');
    ground.addColorStop(1, '#1f6b52');
    ctx.fillStyle = ground;
    ctx.fillRect(0, horizon, W, H - horizon);

    // Project the visible segments.
    const baseIndex = playerSeg.index;
    let x = 0;
    let dx = -(playerSeg.curve * playerPercent);
    let maxY = H;
    const drawn = [];
    for (let n = 0; n < DRAW_SEGMENTS; n++) {
      const seg = track.segments[(baseIndex + n) % track.segments.length];
      const looped = seg.index < baseIndex;
      const zOffset = looped ? track.length : 0;
      const lapBase = Math.floor(player.progress / track.length) * track.length;
      seg.p1.x = x;
      seg.p1.y = seg.y1;
      seg.p1.z = lapBase + zOffset + seg.z1;
      seg.p2.x = x + dx;
      seg.p2.y = seg.y2;
      seg.p2.z = lapBase + zOffset + seg.z2;
      x += dx;
      dx += seg.curve;
      seg.clip = maxY;
      seg.fog = Math.pow(n / DRAW_SEGMENTS, 2.1) * 0.82;
      project(seg.p1, cameraX, cameraY, cameraZ, W, H);
      project(seg.p2, cameraX, cameraY, cameraZ, W, H);
      if (seg.p2.z - cameraZ <= CAMERA_DEPTH || seg.p2.sy >= maxY) {
        seg.hidden = true;
        continue;
      }
      seg.hidden = false;
      drawn.push(seg);
      maxY = seg.p1.sy;
    }

    for (const seg of drawn) this.drawSegment(ctx, seg, W);
    this.drawEntities(ctx, state, drawn, cameraX, cameraZ, time);
    this.drawPlayerKart(ctx, state, cameraX, time);
    this.updateParticles(dt);
    this.drawParticles(ctx);
    ctx.restore();

    if (player.boostTime > 0 && state.phase === 'racing') this.drawBoostVignette(ctx, W, H, time);

    if (state.phase === 'title') {
      drawTitleCard(ctx, W, H, time);
    } else if (state.phase === 'countdown') {
      drawHud(ctx, W, H, state, time);
      drawCountdown(ctx, W, H, state);
    } else if (state.phase === 'racing' || state.phase === 'paused') {
      drawHud(ctx, W, H, state, time);
      if (state.phase === 'paused') drawPauseCard(ctx, W, H);
    } else if (state.phase === 'finished') {
      drawFinishCard(ctx, W, H, state, time);
    }
  }

  drawSegment(ctx, seg, W) {
    const p1 = seg.p1;
    const p2 = seg.p2;
    const band = Math.floor(seg.index / 3) % 2 === 0;
    const rumble1 = p1.w * 0.16;
    const rumble2 = p2.w * 0.16;
    // Grass / sand shoulders to the screen edges.
    ctx.fillStyle = band ? COLOURS.grassLight : COLOURS.grassDark;
    ctx.fillRect(0, p2.sy, W, p1.sy - p2.sy);
    const sand1 = p1.w * 1.55;
    const sand2 = p2.w * 1.55;
    polygon(ctx, p1.sx - sand1, p1.sy, p1.sx + sand1, p1.sy, p2.sx + sand2, p2.sy, p2.sx - sand2, p2.sy,
      band ? COLOURS.sandLight : COLOURS.sandDark);
    // Lantern cut gravel on the inside (left) of its bend.
    if (seg.shortcut) {
      polygon(ctx,
        p1.sx - p1.w * 2.05, p1.sy, p1.sx - p1.w * 1.0, p1.sy,
        p2.sx - p2.w * 1.0, p2.sy, p2.sx - p2.w * 2.05, p2.sy,
        band ? COLOURS.cutLight : COLOURS.cutDark);
      ctx.fillStyle = 'rgba(125,255,212,0.85)';
      const edgeW = Math.max(1, p1.w * 0.035);
      polygon(ctx,
        p1.sx - p1.w * 2.05, p1.sy, p1.sx - p1.w * 2.05 + edgeW, p1.sy,
        p2.sx - p2.w * 2.05 + edgeW, p2.sy, p2.sx - p2.w * 2.05, p2.sy,
        'rgba(125,255,212,0.85)');
    }
    // Rumble strips and tarmac.
    polygon(ctx, p1.sx - p1.w - rumble1, p1.sy, p1.sx + p1.w + rumble1, p1.sy,
      p2.sx + p2.w + rumble2, p2.sy, p2.sx - p2.w - rumble2, p2.sy,
      band ? COLOURS.rumbleLight : COLOURS.rumbleDark);
    polygon(ctx, p1.sx - p1.w, p1.sy, p1.sx + p1.w, p1.sy, p2.sx + p2.w, p2.sy, p2.sx - p2.w, p2.sy,
      band ? COLOURS.roadLight : COLOURS.roadDark);
    if (seg.startLine) {
      const cells = 10;
      for (let i = 0; i < cells; i++) {
        const t0 = -1 + (i / cells) * 2;
        const t1 = -1 + ((i + 1) / cells) * 2;
        polygon(ctx,
          p1.sx + p1.w * t0, p1.sy, p1.sx + p1.w * t1, p1.sy,
          p2.sx + p2.w * t1, p2.sy, p2.sx + p2.w * t0, p2.sy,
          (i + seg.index) % 2 === 0 ? '#f8f6f0' : '#23233d');
      }
    } else if (band) {
      for (const laneX of [-0.34, 0.34]) {
        const lw1 = Math.max(1, p1.w * 0.028);
        const lw2 = Math.max(1, p2.w * 0.028);
        polygon(ctx,
          p1.sx + p1.w * laneX - lw1, p1.sy, p1.sx + p1.w * laneX + lw1, p1.sy,
          p2.sx + p2.w * laneX + lw2, p2.sy, p2.sx + p2.w * laneX - lw2, p2.sy,
          COLOURS.lane);
      }
    }
    if (seg.boostPad) {
      const bx1 = p1.sx + p1.w * seg.boostPad.x;
      const bx2 = p2.sx + p2.w * seg.boostPad.x;
      const bw1 = p1.w * 0.40;
      const bw2 = p2.w * 0.40;
      polygon(ctx, bx1 - bw1, p1.sy, bx1 + bw1, p1.sy, bx2 + bw2, p2.sy, bx2 - bw2, p2.sy, 'rgba(30,90,160,0.85)');
      ctx.fillStyle = '#7dd8ff';
      const midY = (p1.sy + p2.sy) / 2;
      const midX = (bx1 + bx2) / 2;
      const cw = (bw1 + bw2) / 2 * 0.62;
      const ch = Math.max(2, (p1.sy - p2.sy) * 0.30);
      ctx.beginPath();
      ctx.moveTo(midX - cw, midY + ch);
      ctx.lineTo(midX, midY - ch);
      ctx.lineTo(midX + cw, midY + ch);
      ctx.lineTo(midX + cw * 0.55, midY + ch);
      ctx.lineTo(midX, midY - ch * 0.25);
      ctx.lineTo(midX - cw * 0.55, midY + ch);
      ctx.closePath();
      ctx.fill();
    }
    if (seg.fog > 0.02) {
      ctx.fillStyle = `rgba(255,170,130,${(seg.fog * 0.55).toFixed(3)})`;
      ctx.fillRect(0, p2.sy, W, p1.sy - p2.sy);
    }
  }

  // Screen position of anything at a raw progress + lateral x.
  locate(state, progress, lateralX, cameraX) {
    const { track, player } = state;
    const relZ = progress - (player.progress - CAMERA_BACK);
    if (relZ < 6 || relZ > DRAW_SEGMENTS * SEG_LEN) return null;
    const seg = segmentAt(track, progress);
    if (seg.hidden) return null;
    const percent = (((progress % SEG_LEN) + SEG_LEN) % SEG_LEN) / SEG_LEN;
    const scale = seg.p1.scale + (seg.p2.scale - seg.p1.scale) * percent;
    const roadSx = seg.p1.sx + (seg.p2.sx - seg.p1.sx) * percent;
    const roadSy = seg.p1.sy + (seg.p2.sy - seg.p1.sy) * percent;
    const sx = roadSx + (scale * lateralX * ROAD_HALF * VIEW_W) / 2;
    void cameraX;
    return { sx, sy: roadSy, scale, relZ, clip: seg.clip };
  }

  drawEntities(ctx, state, drawn, cameraX, cameraZ, time) {
    void cameraZ;
    // Sprites far to near.
    for (let i = drawn.length - 1; i >= 0; i--) {
      const seg = drawn[i];
      for (const sprite of seg.sprites) {
        const scalePx = (seg.p1.scale * VIEW_W) / 2; // px per world unit
        if (sprite.kind === 'gantry') {
          drawGantry(ctx, seg.p1.sx, seg.p1.sy, seg.p1.w, scalePx, time);
        } else {
          const sx = seg.p1.sx + (seg.p1.scale * sprite.offset * ROAD_HALF * VIEW_W) / 2;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, VIEW_W, seg.clip);
          ctx.clip();
          drawSprite(ctx, sprite.kind, sx, seg.p1.sy, scalePx, time, sprite.word);
          ctx.restore();
        }
      }
      if (seg.itemBoxes) {
        for (const box of seg.itemBoxes) {
          if (box.taken) continue;
          const lapBase = Math.floor(state.player.progress / state.track.length) * state.track.length;
          const boxProgress = seg.z1 + SEG_LEN / 2 + lapBase + (seg.index < segmentAt(state.track, state.player.progress).index ? state.track.length : 0);
          const loc = this.locate(state, boxProgress, box.x, cameraX);
          if (!loc) continue;
          const size = Math.max(7, loc.scale * 5.4 * VIEW_W / 2);
          drawItemCrate(ctx, loc.sx, loc.sy - size * 0.95, size, time, box.x * 5);
        }
      }
    }
    // Projectiles and rival karts, far to near.
    const entities = [];
    for (const p of state.projectiles) entities.push({ kind: p.kind, progress: p.progress, x: p.x, ref: p });
    for (const racer of state.racers) {
      if (!racer.isPlayer) entities.push({ kind: 'kart', progress: racer.progress, x: racer.x, ref: racer });
    }
    entities.sort((a, b) => b.progress - a.progress);
    for (const e of entities) {
      const loc = this.locate(state, e.progress, e.x, cameraX);
      if (!loc) continue;
      if (e.kind === 'kart') {
        const w = Math.max(8, loc.scale * 4.6 * VIEW_W / 2);
        if (loc.sy - w > loc.clip + 4 && loc.relZ > 60) continue;
        drawKart(ctx, loc.sx, loc.sy, w, e.ref.driver, {
          steer: e.ref.steerVisual,
          drift: e.ref.driftVisual,
          spinAngle: e.ref.spinTime > 0 ? e.ref.spinAngle : 0,
          boost: e.ref.boostTime > 0,
          shield: e.ref.shieldTime > 0,
          number: e.ref.position,
          name: loc.relZ < 420 ? e.ref.driver.name : null,
        });
        if (e.ref.driftVisual !== 0 && Math.abs(e.ref.driftVisual) > 0.4 && loc.relZ < 260) {
          this.spawnParticle({
            x: loc.sx + (Math.random() - 0.5) * w * 0.7, y: loc.sy - 4,
            vx: (Math.random() - 0.5) * 30, vy: -26 - Math.random() * 30,
            size: 4 + Math.random() * 6, grow: 16, life: 0.55, maxLife: 0.55,
            colour: 'rgba(240,240,250,0.8)', alpha: 0.5,
          });
        }
      } else if (e.kind === 'peel') {
        const size = Math.max(6, loc.scale * 2.2 * VIEW_W / 2);
        drawPeelOnRoad(ctx, loc.sx, loc.sy, size);
      } else if (e.kind === 'seeker') {
        const size = Math.max(8, loc.scale * 2.6 * VIEW_W / 2);
        drawSeeker(ctx, loc.sx, loc.sy, size, time);
      }
    }
  }

  drawPlayerKart(ctx, state, cameraX, time) {
    const player = state.player;
    const scale = CAMERA_DEPTH / CAMERA_BACK;
    const sx = VIEW_W / 2 + (scale * (player.x * ROAD_HALF - cameraX) * VIEW_W) / 2;
    const bob = Math.abs(player.speed) > 20 ? Math.sin(time * 26) * 1.6 : 0;
    const sy = VIEW_H - 64 + bob;
    const w = 216;
    if (state.physics.drifting) {
      const sparkColour = state.physics.driftCharge >= 0.55 ? '#ffb03a' : '#8fd8ff';
      for (const side of [-1, 1]) {
        this.spawnParticle({
          x: sx + side * w * 0.40, y: sy - 8,
          vx: -side * (60 + Math.random() * 90) - state.physics.driftDirection * 40,
          vy: -30 - Math.random() * 60,
          size: 3 + Math.random() * 4, grow: 10, life: 0.4, maxLife: 0.4,
          colour: sparkColour, alpha: 0.95,
        });
        this.spawnParticle({
          x: sx + side * w * 0.42, y: sy - 4,
          vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 26,
          size: 5 + Math.random() * 6, grow: 20, life: 0.5, maxLife: 0.5,
          colour: 'rgba(245,245,252,0.85)', alpha: 0.30,
        });
      }
    }
    if (player.boostTime > 0) {
      for (const side of [-1, 1]) {
        this.spawnParticle({
          x: sx + side * w * 0.24, y: sy + 6,
          vx: (Math.random() - 0.5) * 26, vy: 130 + Math.random() * 90,
          size: 6 + Math.random() * 7, grow: -8, life: 0.34, maxLife: 0.34,
          colour: Math.random() < 0.5 ? '#ffb03a' : '#ff7a3c', alpha: 0.9,
        });
      }
    }
    drawKart(ctx, sx, sy, w, player.driver, {
      steer: player.steerVisual,
      drift: player.driftVisual,
      spinAngle: player.spinTime > 0 ? player.spinAngle : 0,
      boost: player.boostTime > 0,
      shield: player.shieldTime > 0,
      number: player.position,
      name: null,
    });
  }

  drawBoostVignette(ctx, W, H, time) {
    const grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.78);
    grad.addColorStop(0, 'rgba(255,140,60,0)');
    grad.addColorStop(1, 'rgba(255,120,50,0.30)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + time * 0.7;
      const r0 = H * 0.52;
      const r1 = r0 + 46 + (i % 3) * 22;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0 * 0.72);
      ctx.lineTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1 * 0.72);
      ctx.stroke();
    }
  }

  celebrate(state) {
    const colours = ['#ffd166', '#ff8ac2', '#6fd8ff', '#57cc5e', '#ff8a3d', '#ffffff'];
    for (let i = 0; i < 130; i++) {
      this.spawnParticle({
        x: Math.random() * VIEW_W,
        y: -20 - Math.random() * 260,
        vx: (Math.random() - 0.5) * 70,
        vy: 90 + Math.random() * 150,
        gravity: 60,
        size: 7 + Math.random() * 8,
        life: 2.6 + Math.random() * 1.6,
        maxLife: 4,
        colour: colours[i % colours.length],
        shape: 'rect',
        angle: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 9,
        alpha: 0.95,
      });
    }
    void state;
  }
}
