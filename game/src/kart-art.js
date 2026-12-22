// kart-art.js — every kart drawn as vector shapes from behind:
// chunky rear wheels, spoiler, driver helmet and exhaust flames.
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawKart(ctx, x, y, w, driver, opts = {}) {
  const h = w * 0.82;
  const steer = opts.steer || 0;
  const drift = opts.drift || 0;
  ctx.save();
  ctx.translate(x, y);
  // Ground shadow stays flat even while the kart yaws.
  ctx.fillStyle = 'rgba(20,10,40,0.38)';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.02, w * 0.52, h * 0.10, 0, 0, Math.PI * 2);
  ctx.fill();
  if (opts.spinAngle) ctx.rotate(Math.sin(opts.spinAngle) * 0.9);
  else ctx.rotate(drift * 0.16 + steer * 0.045);
  ctx.translate(steer * w * 0.02, 0);

  const wheelW = w * 0.20;
  const wheelH = h * 0.42;
  const wheelY = -wheelH;
  // Rear wheels with coloured hubs.
  for (const side of [-1, 1]) {
    const wx = side * w * 0.40 - wheelW / 2;
    ctx.fillStyle = '#191922';
    roundRect(ctx, wx, wheelY, wheelW, wheelH, wheelW * 0.32);
    ctx.fill();
    ctx.fillStyle = '#2c2c3a';
    roundRect(ctx, wx + wheelW * 0.14, wheelY + wheelH * 0.10, wheelW * 0.72, wheelH * 0.80, wheelW * 0.24);
    ctx.fill();
    ctx.fillStyle = driver.trim;
    ctx.beginPath();
    ctx.arc(wx + wheelW / 2, wheelY + wheelH / 2, wheelW * 0.20, 0, Math.PI * 2);
    ctx.fill();
  }
  // Front wheels peeking out, turned with the steering.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * w * 0.34, -h * 0.40);
    ctx.rotate(steer * 0.38);
    ctx.fillStyle = '#191922';
    roundRect(ctx, -w * 0.055, -h * 0.13, w * 0.11, h * 0.26, w * 0.04);
    ctx.fill();
    ctx.restore();
  }
  // Body shell.
  const bodyGrad = ctx.createLinearGradient(0, -h * 0.72, 0, -h * 0.08);
  bodyGrad.addColorStop(0, driver.body);
  bodyGrad.addColorStop(1, shade(driver.body, -38));
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.40, -h * 0.10);
  ctx.quadraticCurveTo(-w * 0.44, -h * 0.46, -w * 0.30, -h * 0.56);
  ctx.lineTo(w * 0.30, -h * 0.56);
  ctx.quadraticCurveTo(w * 0.44, -h * 0.46, w * 0.40, -h * 0.10);
  ctx.quadraticCurveTo(0, h * 0.02, -w * 0.40, -h * 0.10);
  ctx.fill();
  // Racing stripe down the middle.
  ctx.fillStyle = driver.trim;
  ctx.beginPath();
  ctx.moveTo(-w * 0.085, -h * 0.56);
  ctx.lineTo(w * 0.085, -h * 0.56);
  ctx.lineTo(w * 0.13, -h * 0.08);
  ctx.lineTo(-w * 0.13, -h * 0.08);
  ctx.closePath();
  ctx.fill();
  // Number plate.
  ctx.fillStyle = '#fff8ea';
  roundRect(ctx, -w * 0.13, -h * 0.40, w * 0.26, h * 0.20, w * 0.04);
  ctx.fill();
  ctx.fillStyle = '#23233d';
  ctx.font = `900 ${Math.max(9, w * 0.16)}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(opts.number || ''), 0, -h * 0.295);
  // Seat back and driver.
  ctx.fillStyle = '#23233d';
  roundRect(ctx, -w * 0.20, -h * 0.78, w * 0.40, h * 0.30, w * 0.09);
  ctx.fill();
  ctx.fillStyle = shade(driver.body, -18);
  roundRect(ctx, -w * 0.16, -h * 0.82, w * 0.32, h * 0.26, w * 0.08);
  ctx.fill();
  // Arms to the wheel.
  ctx.strokeStyle = shade(driver.body, -30);
  ctx.lineWidth = Math.max(2, w * 0.055);
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * w * 0.15, -h * 0.74);
    ctx.quadraticCurveTo(side * w * 0.26, -h * 0.66, side * w * 0.17, -h * 0.58);
    ctx.stroke();
  }
  // Helmet with stripe and visor shadow.
  const helmetR = w * 0.17;
  const helmetY = -h * 0.90;
  const helmetGrad = ctx.createRadialGradient(-helmetR * 0.4, helmetY - helmetR * 0.5, helmetR * 0.2, 0, helmetY, helmetR * 1.25);
  helmetGrad.addColorStop(0, '#ffffff');
  helmetGrad.addColorStop(0.35, driver.helmet);
  helmetGrad.addColorStop(1, shade(driver.helmet, -42));
  ctx.fillStyle = helmetGrad;
  ctx.beginPath();
  ctx.arc(0, helmetY, helmetR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = driver.trim;
  ctx.beginPath();
  ctx.ellipse(0, helmetY - helmetR * 0.18, helmetR * 0.34, helmetR * 0.86, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(20,20,40,0.30)';
  ctx.beginPath();
  ctx.ellipse(0, helmetY + helmetR * 0.52, helmetR * 0.78, helmetR * 0.30, 0, 0, Math.PI);
  ctx.fill();
  // Spoiler on two struts.
  ctx.fillStyle = '#23233d';
  ctx.fillRect(-w * 0.28, -h * 0.60, w * 0.05, h * 0.12);
  ctx.fillRect(w * 0.23, -h * 0.60, w * 0.05, h * 0.12);
  const spoilerGrad = ctx.createLinearGradient(0, -h * 0.78, 0, -h * 0.64);
  spoilerGrad.addColorStop(0, shade(driver.trim, 26));
  spoilerGrad.addColorStop(1, shade(driver.trim, -30));
  ctx.fillStyle = spoilerGrad;
  roundRect(ctx, -w * 0.43, -h * 0.70, w * 0.86, h * 0.115, w * 0.04);
  ctx.fill();
  // Exhausts, with flames while boosting.
  for (const side of [-1, 1]) {
    const ex = side * w * 0.24;
    const ey = -h * 0.10;
    if (opts.boost) {
      const flame = h * (0.34 + Math.random() * 0.22);
      const fg = ctx.createLinearGradient(0, ey, 0, ey + flame);
      fg.addColorStop(0, '#fff3b0');
      fg.addColorStop(0.4, '#ffb03a');
      fg.addColorStop(1, 'rgba(255,80,40,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(ex - w * 0.055, ey);
      ctx.quadraticCurveTo(ex, ey + flame, ex + w * 0.055, ey);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#3a3a4d';
    ctx.beginPath();
    ctx.ellipse(ex, ey, w * 0.062, h * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#101018';
    ctx.beginPath();
    ctx.ellipse(ex, ey, w * 0.040, h * 0.028, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (opts.shield) {
    ctx.save();
    ctx.translate(x, y - h * 0.48);
    const pulse = 1 + Math.sin(performance.now() / 180) * 0.03;
    ctx.strokeStyle = 'rgba(140,225,255,0.9)';
    ctx.lineWidth = Math.max(2, w * 0.018);
    ctx.fillStyle = 'rgba(120,210,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.58 * pulse, h * 0.62 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(-w * 0.28, -h * 0.34, w * 0.13, h * 0.07, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (opts.name && w > 46) {
    ctx.save();
    ctx.font = `800 ${Math.max(11, Math.min(19, w * 0.17))}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    const label = opts.name;
    const tw = ctx.measureText(label).width + 14;
    const ly = y - h * 1.22;
    ctx.fillStyle = 'rgba(24,16,52,0.72)';
    roundRect(ctx, x - tw / 2, ly - 12, tw, 22, 11);
    ctx.fill();
    ctx.fillStyle = driver.body;
    ctx.beginPath();
    ctx.arc(x - tw / 2 + 11, ly - 1, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 6, ly);
    ctx.restore();
  }
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amount);
  const g = clamp(((n >> 8) & 0xff) + amount);
  const b = clamp((n & 0xff) + amount);
  return `rgb(${r},${g},${b})`;
}
