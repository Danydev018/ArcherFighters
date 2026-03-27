export function drawFan(ctx: CanvasRenderingContext2D, fan: any, time: number) {
  const { x, y, width: w, height: h, dirX, dirY } = fan;
  const cx = x + w / 2;

  // Base
  const baseGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  baseGrad.addColorStop(0, '#556');
  baseGrad.addColorStop(1, '#334');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#778';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);

  // Fan blades (spinning)
  ctx.save();
  ctx.translate(cx, y);
  ctx.rotate(time * 8);
  ctx.strokeStyle = '#8af';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
    ctx.stroke();
  }
  ctx.restore();

  // Wind zone visualization
  drawWindZone(ctx, fan, time);
}

export function drawWindZone(ctx: CanvasRenderingContext2D, fan: any, time: number) {
  const { zoneX, zoneY, zoneWidth, zoneHeight, dirX, dirY } = fan;

  // Faint zone
  ctx.fillStyle = 'rgba(100,180,255,0.03)';
  ctx.fillRect(zoneX, zoneY, zoneWidth, zoneHeight);

  // Wind particles
  ctx.strokeStyle = 'rgba(150,200,255,0.2)';
  ctx.lineWidth = 1.5;
  const numParticles = 8;
  for (let i = 0; i < numParticles; i++) {
    const progress = ((time * 0.8 + i / numParticles) % 1);
    const px = zoneX + zoneWidth * 0.1 + (zoneWidth * 0.8) * (0.5 + dirX * (progress - 0.5));
    const py = zoneY + zoneHeight * progress;
    if (dirY < 0) {
      // Upward fan
      const upPy = zoneY + zoneHeight * (1 - progress);
      const upPx = zoneX + zoneWidth * (0.2 + 0.6 * ((i / numParticles + progress * 0.3) % 1));
      const len = 12;
      ctx.globalAlpha = 0.15 + 0.15 * Math.sin(progress * Math.PI);
      ctx.beginPath();
      ctx.moveTo(upPx, upPy);
      ctx.lineTo(upPx + dirX * len, upPy + dirY * len);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      const len = 10;
      ctx.globalAlpha = 0.15 + 0.15 * Math.sin(progress * Math.PI);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + dirX * len, py + dirY * len);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}
