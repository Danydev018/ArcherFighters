export function drawDestructible(ctx: CanvasRenderingContext2D, obj: any, time: number) {
  switch (obj.type) {
    case 'box': drawBox(ctx, obj, time); break;
    case 'glass': drawGlass(ctx, obj, time); break;
    case 'balloon': drawBalloon(ctx, obj, time); break;
  }
}

function drawBox(ctx: CanvasRenderingContext2D, obj: any, time: number) {
  const { x, y, width: w, height: h, hp } = obj;
  const maxHp = 30;
  const dmgRatio = 1 - Math.max(0, hp) / maxHp;

  // Darken color as damage increases
  const r = Math.round(160 - dmgRatio * 60);
  const g = Math.round(120 - dmgRatio * 50);
  const b = Math.round(48 - dmgRatio * 30);
  const gradient = ctx.createLinearGradient(x, y, x + w, y + h);
  gradient.addColorStop(0, `rgb(${r},${g},${b})`);
  gradient.addColorStop(0.5, `rgb(${r + 20},${g + 15},${b + 8})`);
  gradient.addColorStop(1, `rgb(${r - 20},${g - 15},${b - 8})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, w, h);

  // Edge — redder as damage increases
  ctx.strokeStyle = `rgb(${107 - dmgRatio * 40},${72 - dmgRatio * 30},${16})`;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);

  // Wood grain
  ctx.strokeStyle = `rgba(90,50,10,${0.3 - dmgRatio * 0.1})`;
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    const ly = y + h * 0.25 * (i + 1);
    ctx.beginPath();
    ctx.moveTo(x + 3, ly);
    ctx.lineTo(x + w - 3, ly);
    ctx.stroke();
  }

  // Progressive damage cracks
  if (dmgRatio > 0.1) {
    ctx.strokeStyle = `rgba(0,0,0,${0.3 + dmgRatio * 0.4})`;
    ctx.lineWidth = 1 + dmgRatio;

    // First crack
    ctx.beginPath();
    ctx.moveTo(x + w * 0.3, y);
    ctx.lineTo(x + w * 0.45, y + h * 0.3 * dmgRatio);
    ctx.lineTo(x + w * 0.35, y + h * 0.55 * dmgRatio);
    ctx.stroke();

    if (dmgRatio > 0.35) {
      // Second crack
      ctx.beginPath();
      ctx.moveTo(x + w * 0.7, y + h);
      ctx.lineTo(x + w * 0.6, y + h * (1 - 0.4 * dmgRatio));
      ctx.lineTo(x + w * 0.75, y + h * (1 - 0.6 * dmgRatio));
      ctx.stroke();
    }

    if (dmgRatio > 0.6) {
      // Third crack — diagonal
      ctx.beginPath();
      ctx.moveTo(x, y + h * 0.4);
      ctx.lineTo(x + w * 0.3, y + h * 0.5);
      ctx.lineTo(x + w * 0.5, y + h * 0.35);
      ctx.stroke();

      // Splinter particles
      ctx.fillStyle = `rgba(160,120,48,${0.3 + Math.sin(time * 5) * 0.15})`;
      for (let i = 0; i < 3; i++) {
        const sx = x + w * (0.3 + Math.sin(time * 2 + i) * 0.2);
        const sy = y + h * (0.3 + Math.cos(time * 3 + i) * 0.2);
        ctx.fillRect(sx, sy, 2, 2);
      }
    }

    if (dmgRatio > 0.8) {
      // Nearly destroyed — shake and deep cracks
      const shake = Math.sin(time * 15) * dmgRatio * 1.5;
      ctx.save();
      ctx.translate(shake, 0);
      ctx.strokeStyle = 'rgba(50,20,0,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.1, y + h * 0.2);
      ctx.lineTo(x + w * 0.9, y + h * 0.8);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawGlass(ctx: CanvasRenderingContext2D, obj: any, time: number) {
  const { x, y, width: w, height: h, hp } = obj;
  const maxHp = 10;
  const dmgRatio = 1 - Math.max(0, hp) / maxHp;

  // Glass becomes more opaque/cracked as damaged
  const alpha = 0.25 + dmgRatio * 0.15;
  ctx.fillStyle = `rgba(150,200,255,${alpha})`;
  ctx.fillRect(x, y, w, h);

  // Border — gets more jagged looking when damaged
  ctx.strokeStyle = `rgba(180,220,255,${0.6 + dmgRatio * 0.2})`;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);

  // Reflection (fades with damage)
  ctx.strokeStyle = `rgba(255,255,255,${0.2 * (1 - dmgRatio)})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 5);
  ctx.lineTo(x + 2, y + h * 0.4);
  ctx.stroke();

  // Progressive cracks
  if (dmgRatio > 0.15) {
    ctx.strokeStyle = `rgba(255,255,255,${0.3 + dmgRatio * 0.3})`;
    ctx.lineWidth = 1;
    const cx = x + w / 2, cy = y + h / 2;
    const numCracks = Math.min(8, Math.floor(2 + dmgRatio * 8));

    for (let i = 0; i < numCracks; i++) {
      const ang = (i / numCracks) * Math.PI * 2;
      const len = 8 + dmgRatio * 15;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      // Jagged crack with midpoint
      const midX = cx + Math.cos(ang) * len * 0.5 + (Math.sin(ang * 3) * 3);
      const midY = cy + Math.sin(ang) * len * 0.5 + (Math.cos(ang * 3) * 3);
      ctx.lineTo(midX, midY);
      ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
      ctx.stroke();
    }

    // Secondary cracks branching
    if (dmgRatio > 0.5) {
      for (let i = 0; i < 3; i++) {
        const bx = cx + Math.cos(i * 2.1) * 10;
        const by = cy + Math.sin(i * 2.1) * 10;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(i * 1.5 + 1) * 8, by + Math.sin(i * 1.5 + 1) * 8);
        ctx.stroke();
      }
    }

    // Sparkle/dust from damaged glass
    if (dmgRatio > 0.7) {
      const sparkle = Math.sin(time * 8) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(200,230,255,${sparkle * 0.4})`;
      for (let i = 0; i < 4; i++) {
        const px = x + Math.sin(time + i * 2) * w;
        const py = y + Math.abs(Math.cos(time * 2 + i)) * h;
        ctx.beginPath();
        ctx.arc(px, py, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawBalloon(ctx: CanvasRenderingContext2D, obj: any, time: number) {
  const { x, y, width: w, height: h } = obj;
  const cx = x + w / 2;
  const bobY = y + h / 2 + Math.sin(time * 2) * 3;
  const rx = w / 2;
  const ry = h / 2;

  // String
  ctx.strokeStyle = 'rgba(200,200,200,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, bobY + ry);
  ctx.lineTo(cx + Math.sin(time * 1.5) * 3, bobY + ry + 20);
  ctx.stroke();

  // Balloon body
  const gradient = ctx.createRadialGradient(cx - 3, bobY - 4, 2, cx, bobY, Math.max(rx, ry));
  gradient.addColorStop(0, '#FF6B6B');
  gradient.addColorStop(0.7, '#E74C3C');
  gradient.addColorStop(1, '#C0392B');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.ellipse(cx, bobY, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shine
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.3, bobY - ry * 0.3, rx * 0.25, ry * 0.2, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Knot
  ctx.fillStyle = '#C0392B';
  ctx.beginPath();
  ctx.moveTo(cx - 3, bobY + ry);
  ctx.lineTo(cx + 3, bobY + ry);
  ctx.lineTo(cx, bobY + ry + 5);
  ctx.closePath();
  ctx.fill();
}
