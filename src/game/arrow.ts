import type { FireType } from './constants';

export function drawFlyingArrow(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, fireType: FireType, time: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const shaft = 28;
  const head = 9;
  const fletch = 9;

  // Fire glow
  if (fireType !== 'none') {
    const colors: Record<string, string[]> = {
      fire:  ['rgba(255,150,0,0.6)', 'rgba(255,80,0,0.3)', 'rgba(255,200,50,0.15)'],
      blue:  ['rgba(0,170,255,0.7)', 'rgba(0,100,255,0.4)', 'rgba(100,200,255,0.15)'],
      green: ['rgba(0,255,100,0.7)', 'rgba(0,200,80,0.4)', 'rgba(100,255,150,0.15)'],
    };
    const c = colors[fireType] || colors.fire;
    // Outer aura
    ctx.shadowColor = c[0];
    ctx.shadowBlur = fireType === 'green' ? 35 : fireType === 'blue' ? 25 : 18;
    ctx.fillStyle = c[2];
    ctx.beginPath();
    ctx.ellipse(0, 0, shaft * 0.9, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Inner glow
    ctx.fillStyle = c[1];
    ctx.beginPath();
    ctx.ellipse(shaft * 0.15, 0, shaft * 0.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Shaft
  ctx.strokeStyle = fireType !== 'none' ? '#FFF' : '#DEB887';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = fireType === 'fire' ? '#FF6B00' : fireType === 'blue' ? '#00AAFF' : fireType === 'green' ? '#00FF66' : 'transparent';
  ctx.shadowBlur = fireType !== 'none' ? 8 : 0;
  ctx.beginPath();
  ctx.moveTo(-shaft / 2, 0);
  ctx.lineTo(shaft / 2, 0);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Arrowhead
  ctx.fillStyle = fireType !== 'none' ? '#FFF' : '#D0D0D0';
  ctx.beginPath();
  ctx.moveTo(shaft / 2 + head, 0);
  ctx.lineTo(shaft / 2, -4);
  ctx.lineTo(shaft / 2 + 2, 0);
  ctx.lineTo(shaft / 2, 4);
  ctx.closePath();
  ctx.fill();

  // Fletching
  const fletchColor = fireType === 'fire' ? '#FF4400' : fireType === 'blue' ? '#0088DD' : fireType === 'green' ? '#00CC55' : '#E74C3C';
  ctx.fillStyle = fletchColor;
  ctx.beginPath();
  ctx.moveTo(-shaft / 2, 0);
  ctx.lineTo(-shaft / 2 - fletch, -4);
  ctx.lineTo(-shaft / 2 - fletch + 4, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-shaft / 2, 0);
  ctx.lineTo(-shaft / 2 - fletch, 4);
  ctx.lineTo(-shaft / 2 - fletch + 4, 0);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // Fire particles around arrow
  if (fireType !== 'none') {
    drawFireTrailParticles(ctx, x, y, angle, fireType, time);
  }
}

function drawFireTrailParticles(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, fireType: FireType, time: number) {
  const count = fireType === 'green' ? 12 : fireType === 'blue' ? 8 : 5;
  const baseColor = fireType === 'fire' ? [255, 120, 0] : fireType === 'blue' ? [50, 150, 255] : [50, 255, 120];
  const brightColor = fireType === 'fire' ? [255, 220, 80] : fireType === 'blue' ? [180, 230, 255] : [180, 255, 200];

  for (let i = 0; i < count; i++) {
    const t = (time * 8 + i * 1.7) % 1;
    const spread = (Math.sin(time * 15 + i * 2.5) * 12);
    const backOffset = -15 - t * 30;
    const px = x + Math.cos(angle) * backOffset - Math.sin(angle) * spread;
    const py = y + Math.sin(angle) * backOffset + Math.cos(angle) * spread;
    const size = (1 - t) * (fireType === 'green' ? 5 : fireType === 'blue' ? 4 : 3);
    const alpha = (1 - t) * 0.8;

    const c = t < 0.5 ? brightColor : baseColor;
    ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
    ctx.shadowColor = `rgba(${c[0]},${c[1]},${c[2]},0.5)`;
    ctx.shadowBlur = size * 2;
    ctx.beginPath();
    ctx.arc(px, py, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}

export function drawArrowTrail(ctx: CanvasRenderingContext2D, trajectory: { x: number; y: number }[], currentIndex: number, fireType: FireType) {
  const trailLen = fireType === 'green' ? 40 : fireType === 'blue' ? 30 : fireType === 'fire' ? 25 : 18;
  const startIdx = Math.max(0, currentIndex - trailLen);
  const baseColor = fireType === 'fire' ? [255, 130, 0] : fireType === 'blue' ? [0, 170, 255] : fireType === 'green' ? [0, 255, 100] : [255, 180, 50];

  for (let i = startIdx; i < currentIndex; i++) {
    const alpha = (i - startIdx) / trailLen;
    const size = fireType !== 'none' ? 2 + alpha * 4 : 1.5 + alpha * 1.5;
    ctx.fillStyle = `rgba(${baseColor[0]},${baseColor[1]},${baseColor[2]},${alpha * (fireType !== 'none' ? 0.7 : 0.5)})`;
    if (fireType !== 'none') {
      ctx.shadowColor = `rgba(${baseColor[0]},${baseColor[1]},${baseColor[2]},${alpha * 0.4})`;
      ctx.shadowBlur = 6;
    }
    ctx.beginPath();
    ctx.arc(trajectory[i].x, trajectory[i].y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}
