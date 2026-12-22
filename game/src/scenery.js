// scenery.js — sunset sky over Lantern Bay and the roadside sprites:
// paper lanterns on poles, palms, billboards, grandstand and gantry.
export function drawSky(ctx, W, H, skyOffset, hillOffset, time) {
  const horizon = H * 0.52 + hillOffset;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 40);
  sky.addColorStop(0, '#2b1b5e');
  sky.addColorStop(0.38, '#7a2e7d');
  sky.addColorStop(0.68, '#e85d75');
  sky.addColorStop(0.92, '#ffb36b');
  sky.addColorStop(1, '#ffd98a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizon + 42);
  // Sun low over the bay.
  const sunX = W * 0.72 - (skyOffset * 0.25 % W);
  const sunY = horizon - H * 0.16;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 240);
  glow.addColorStop(0, 'rgba(255,236,170,0.95)');
  glow.addColorStop(0.25, 'rgba(255,190,110,0.55)');
  glow.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();
  // Stars fading in up top.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 46; i++) {
    const sx = ((i * 173.3 - skyOffset * 0.06) % W + W) % W;
    const sy = (i * 61.7) % (H * 0.30);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.4 + i));
    ctx.globalAlpha = tw * (1 - sy / (H * 0.34));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Clouds, two parallax layers of soft ellipses.
  drawCloudLayer(ctx, W, horizon, skyOffset * 0.12, H * 0.10, 'rgba(255,183,197,0.55)', 7);
  drawCloudLayer(ctx, W, horizon, skyOffset * 0.30, H * 0.22, 'rgba(255,214,170,0.65)', 5);
  // Far headland and near hills.
  drawRidge(ctx, W, horizon, skyOffset * 0.45, 74, '#5b2a6e', 0.9);
  drawRidge(ctx, W, horizon, skyOffset * 0.85, 46, '#3c1f57', 1.7);
  // Lighthouse on the left headland, beam sweeping.
  const lx = W * 0.13 - (skyOffset * 0.45 % (W * 0.5));
  const ly = horizon - 66;
  ctx.fillStyle = '#2c1847';
  ctx.fillRect(lx - 7, ly, 14, 66);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(lx - 5, ly - 9, 10, 10);
  const beamAngle = Math.sin(time * 0.7) * 0.5;
  ctx.save();
  ctx.translate(lx, ly - 4);
  ctx.rotate(beamAngle);
  const beam = ctx.createLinearGradient(0, 0, 340, 0);
  beam.addColorStop(0, 'rgba(255,240,190,0.40)');
  beam.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.lineTo(340, -26);
  ctx.lineTo(340, 26);
  ctx.lineTo(0, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Festival town lights along the shore.
  for (let i = 0; i < 60; i++) {
    const tx = ((i * 97.3 - skyOffset * 0.9) % W + W) % W;
    const ty = horizon - 4 - ((i * 29) % 16);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,210,130,0.95)' : 'rgba(255,170,120,0.8)';
    ctx.beginPath();
    ctx.arc(tx, ty, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  return horizon;
}

function drawCloudLayer(ctx, W, horizon, offset, baseY, colour, count) {
  ctx.fillStyle = colour;
  for (let i = 0; i < count; i++) {
    const cx = (((i * (W / count) + i * 67 - offset) % (W + 320)) + W + 320) % (W + 320) - 160;
    const cy = baseY + (i % 3) * 30;
    const s = 30 + (i % 4) * 11;
    // A cluster of overlapping puffs, not one flat disc.
    for (const [ox, oy, r] of [[-1.5, 0.18, 0.62], [-0.8, -0.12, 0.85], [0, -0.3, 1], [0.85, -0.1, 0.88], [1.55, 0.16, 0.6], [0.2, 0.22, 0.95]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * s, cy + oy * s, s * r * 1.25, s * r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  void horizon;
}

function drawRidge(ctx, W, horizon, offset, height, colour, seed) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, horizon + 2);
  for (let x = 0; x <= W; x += 16) {
    const t = (x + offset) * 0.004;
    const y = horizon - height * (0.45 + 0.30 * Math.sin(t * 2.1 + seed) + 0.25 * Math.sin(t * 5.3 + seed * 2));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, horizon + 2);
  ctx.closePath();
  ctx.fill();
}

// Roadside sprites. x/y is the ground point, scale converts world
// units to pixels at that depth.
export function drawSprite(ctx, kind, x, y, scale, time, word) {
  const u = scale; // pixels per world unit
  if (u < 0.6) return;
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'lantern' || kind === 'cutLantern') {
    const poleH = 6.4 * u;
    ctx.strokeStyle = '#33254d';
    ctx.lineWidth = Math.max(1, 0.16 * u);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -poleH - 0.9 * u);
    ctx.moveTo(-0.85 * u, -poleH - 0.9 * u);
    ctx.lineTo(0.85 * u, -poleH - 0.9 * u);
    ctx.stroke();
    const sway = Math.sin(time * 2 + x * 0.01) * 0.12 * u;
    ctx.strokeStyle = 'rgba(51,37,77,0.8)';
    ctx.lineWidth = Math.max(1, 0.06 * u);
    ctx.beginPath();
    ctx.moveTo(sway, -poleH - 0.9 * u);
    ctx.lineTo(sway, -poleH - 0.72 * u);
    ctx.stroke();
    const warm = kind === 'cutLantern' ? '#7dffd4' : '#ffb36b';
    const glow = ctx.createRadialGradient(sway, -poleH, 1, sway, -poleH, 2.1 * u);
    glow.addColorStop(0, kind === 'cutLantern' ? 'rgba(125,255,212,0.75)' : 'rgba(255,190,110,0.80)');
    glow.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sway, -poleH, 2.1 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = warm;
    ctx.beginPath();
    ctx.ellipse(sway, -poleH, 0.62 * u, 0.78 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,50,20,0.55)';
    ctx.lineWidth = Math.max(1, 0.05 * u);
    for (const f of [-0.4, 0, 0.4]) {
      ctx.beginPath();
      ctx.ellipse(sway, -poleH, Math.abs(f) * 1.4 * u + 0.08 * u, 0.78 * u, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (kind === 'palm') {
    const trunkH = 7.5 * u;
    ctx.strokeStyle = '#4a2f3f';
    ctx.lineWidth = Math.max(1.5, 0.34 * u);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(0.8 * u, -trunkH * 0.6, 1.5 * u, -trunkH);
    ctx.stroke();
    ctx.strokeStyle = '#1f7a5c';
    ctx.lineWidth = Math.max(1.5, 0.30 * u);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 1.15 + 0.2;
      const ex = 1.5 * u + Math.cos(a) * 3.4 * u;
      const ey = -trunkH - Math.sin(a) * 1.7 * u + 0.9 * u;
      ctx.beginPath();
      ctx.moveTo(1.5 * u, -trunkH);
      ctx.quadraticCurveTo(1.5 * u + Math.cos(a) * 2.2 * u, -trunkH - Math.sin(a) * 2.0 * u, ex, ey);
      ctx.stroke();
    }
  } else if (kind === 'pine') {
    ctx.fillStyle = '#3c2a20';
    ctx.fillRect(-0.18 * u, -1.6 * u, 0.36 * u, 1.6 * u);
    ctx.fillStyle = '#175c46';
    for (let i = 0; i < 3; i++) {
      const wTier = (3.6 - i * 0.85) * u;
      const yTier = -(1.2 + i * 1.9) * u;
      ctx.beginPath();
      ctx.moveTo(-wTier / 2, yTier);
      ctx.lineTo(0, yTier - 2.6 * u);
      ctx.lineTo(wTier / 2, yTier);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === 'rock') {
    ctx.fillStyle = '#5a4a6e';
    ctx.beginPath();
    ctx.moveTo(-1.5 * u, 0);
    ctx.lineTo(-0.7 * u, -1.5 * u);
    ctx.lineTo(0.5 * u, -1.9 * u);
    ctx.lineTo(1.6 * u, -0.5 * u);
    ctx.lineTo(1.4 * u, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,200,160,0.35)';
    ctx.beginPath();
    ctx.moveTo(-0.7 * u, -1.5 * u);
    ctx.lineTo(0.5 * u, -1.9 * u);
    ctx.lineTo(0.2 * u, -0.6 * u);
    ctx.lineTo(-0.5 * u, -0.7 * u);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'sign' || kind === 'cutSign') {
    ctx.fillStyle = '#33254d';
    ctx.fillRect(-0.12 * u, -3.4 * u, 0.24 * u, 3.4 * u);
    ctx.fillStyle = kind === 'cutSign' ? '#0d5c46' : '#7a2e7d';
    const bw = 4.6 * u;
    const bh = 1.7 * u;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -3.4 * u - bh, bw, bh, 0.3 * u);
    ctx.fill();
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = Math.max(1, 0.09 * u);
    ctx.stroke();
    if (u > 4) {
      ctx.fillStyle = '#fff3c4';
      ctx.font = `900 ${Math.max(8, 0.95 * u)}px "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kind === 'cutSign' ? 'CUT →' : 'BAY →', 0, -3.4 * u - bh / 2);
    }
  } else if (kind === 'billboard') {
    ctx.fillStyle = '#33254d';
    ctx.fillRect(-0.22 * u, -5.2 * u, 0.44 * u, 5.2 * u);
    const bw = 11 * u;
    const bh = 3.6 * u;
    const grad = ctx.createLinearGradient(0, -5.2 * u - bh, 0, -5.2 * u);
    grad.addColorStop(0, '#ff8a5c');
    grad.addColorStop(1, '#e33e5a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -5.2 * u - bh, bw, bh, 0.4 * u);
    ctx.fill();
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = Math.max(1, 0.14 * u);
    ctx.stroke();
    if (u > 2.2) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.max(9, 1.9 * u)}px "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(word || 'LANTERN BAY', 0, -5.2 * u - bh / 2);
    }
  } else if (kind === 'grandstand') {
    const bw = 26 * u;
    const bh = 8.5 * u;
    ctx.fillStyle = '#3c1f57';
    ctx.fillRect(-bw / 2, -bh, bw, bh);
    ctx.fillStyle = '#e85d75';
    ctx.beginPath();
    ctx.moveTo(-bw / 2 - u, -bh);
    ctx.lineTo(0, -bh - 3.2 * u);
    ctx.lineTo(bw / 2 + u, -bh);
    ctx.closePath();
    ctx.fill();
    // Crowd dots in festival colours.
    const colours = ['#ffd166', '#ff8ac2', '#6fd8ff', '#ffffff', '#57cc5e'];
    for (let row = 0; row < 5; row++) {
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = colours[(i * 7 + row * 3) % colours.length];
        const cx = -bw / 2 + (i + 0.5) * (bw / 26);
        const cy = -bh + (row + 0.7) * (bh / 6);
        ctx.beginPath();
        ctx.arc(cx, cy + Math.sin(time * 6 + i + row) * 0.08 * u, Math.max(1, 0.30 * u), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (u > 2) {
      ctx.fillStyle = '#fff3c4';
      ctx.font = `900 ${Math.max(9, 1.5 * u)}px "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('LANTERN BAY GP', 0, -bh - 0.6 * u);
    }
  }
  ctx.restore();
}

export function drawGantry(ctx, x, y, roadHalfPx, scale, time) {
  const u = scale;
  if (u < 0.8) return;
  const postH = 10.5 * u;
  ctx.save();
  for (const side of [-1, 1]) {
    const px = x + side * (roadHalfPx + 1.6 * u);
    ctx.fillStyle = '#33254d';
    ctx.fillRect(px - 0.35 * u, y - postH, 0.7 * u, postH);
    ctx.fillStyle = '#ffb36b';
    ctx.beginPath();
    ctx.ellipse(px, y - postH - 0.8 * u, 0.7 * u, 0.9 * u, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const left = x - roadHalfPx - 1.6 * u;
  const width = (roadHalfPx + 1.6 * u) * 2;
  const bannerH = 2.6 * u;
  const bannerY = y - postH;
  ctx.fillStyle = '#2b1b5e';
  ctx.fillRect(left, bannerY, width, bannerH);
  // Checker trim.
  const cell = Math.max(3, 0.85 * u);
  for (let i = 0; i * cell < width; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#23233d';
    ctx.fillRect(left + i * cell, bannerY, cell, cell * 0.55);
    ctx.fillStyle = i % 2 === 0 ? '#23233d' : '#ffffff';
    ctx.fillRect(left + i * cell, bannerY + bannerH - cell * 0.55, cell, cell * 0.55);
  }
  if (u > 2.4) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = `900 ${Math.max(10, 1.55 * u)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★ LANTERN BAY GRAND PRIX ★', x, bannerY + bannerH / 2);
  }
  void time;
  ctx.restore();
}
