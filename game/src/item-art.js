// item-art.js — floating item crates and the four item icons.
export function drawItemCrate(ctx, x, y, size, time, seed = 0) {
  const bob = Math.sin(time * 3.2 + seed) * size * 0.10;
  const spin = Math.sin(time * 2.4 + seed) * 0.16;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(spin);
  const s = size;
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 1.15);
  glow.addColorStop(0, 'rgba(255,220,130,0.55)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, s * 1.15, 0, Math.PI * 2);
  ctx.fill();
  const grad = ctx.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(0.5, '#ffb36b');
  grad.addColorStop(1, '#e85d75');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(-s / 2, -s / 2, s, s, s * 0.18);
  ctx.fill();
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = Math.max(1.5, s * 0.06);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(122,46,125,0.65)';
  ctx.lineWidth = Math.max(1, s * 0.045);
  ctx.beginPath();
  ctx.roundRect(-s * 0.34, -s * 0.34, s * 0.68, s * 0.68, s * 0.12);
  ctx.stroke();
  ctx.fillStyle = '#5c1a63';
  ctx.font = `900 ${s * 0.62}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, s * 0.04);
  ctx.restore();
}

export function drawItemIcon(ctx, itemId, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const s = size;
  if (itemId === 'chili') {
    ctx.rotate(-0.5);
    ctx.fillStyle = '#e8321e';
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, -s * 0.10);
    ctx.quadraticCurveTo(s * 0.30, -s * 0.42, s * 0.46, s * 0.30);
    ctx.quadraticCurveTo(s * 0.10, s * 0.46, -s * 0.30, s * 0.34);
    ctx.quadraticCurveTo(-s * 0.52, s * 0.10, -s * 0.42, -s * 0.10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(-s * 0.12, -s * 0.08, s * 0.20, s * 0.08, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1f7a3c';
    ctx.lineWidth = s * 0.13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s * 0.40, -s * 0.12);
    ctx.quadraticCurveTo(-s * 0.52, -s * 0.40, -s * 0.24, -s * 0.46);
    ctx.stroke();
  } else if (itemId === 'shield') {
    const grad = ctx.createRadialGradient(-s * 0.18, -s * 0.22, s * 0.08, 0, 0, s * 0.55);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.4, 'rgba(150,225,255,0.55)');
    grad.addColorStop(1, 'rgba(70,160,255,0.35)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#bdefff';
    ctx.lineWidth = s * 0.06;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(-s * 0.20, -s * 0.26, s * 0.15, s * 0.08, -0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'peel') {
    ctx.fillStyle = '#ffd93d';
    for (const a of [-0.9, -0.3, 0.3, 0.9]) {
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, s * 0.30);
      ctx.quadraticCurveTo(s * 0.16, -s * 0.05, s * 0.05, -s * 0.48);
      ctx.quadraticCurveTo(-s * 0.10, -s * 0.05, -s * 0.08, s * 0.30);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#8a6d1f';
    ctx.fillRect(-s * 0.05, s * 0.26, s * 0.10, s * 0.20);
  } else if (itemId === 'seeker') {
    ctx.fillStyle = '#aeb9cc';
    const teeth = 8;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? s * 0.5 : s * 0.38;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5c6a82';
    ctx.lineWidth = s * 0.05;
    ctx.stroke();
    ctx.fillStyle = '#e33e5a';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-s * 0.05, -s * 0.05, s * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPeelOnRoad(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(20,10,40,0.30)';
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.55, size * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  drawItemIcon(ctx, 'peel', 0, -size * 0.28, size * 0.9);
  ctx.restore();
}

export function drawSeeker(ctx, x, y, size, time) {
  ctx.save();
  ctx.translate(x, y - size * 0.5);
  ctx.rotate(time * 14);
  drawItemIcon(ctx, 'seeker', 0, 0, size);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = 'rgba(255,120,80,0.5)';
  ctx.beginPath();
  ctx.ellipse(x, y - size * 0.18, size * 0.30, size * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
