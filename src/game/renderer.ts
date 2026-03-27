import { CANVAS_WIDTH, CANVAS_HEIGHT, GRAVITY, AIM_CIRCLE_RADIUS, FIRE_CONFIG, ITEM_VISUALS, type FireType } from './constants';

// Shooting stars (cinematic sky element)
const shootingStars: { x: number; y: number; vx: number; vy: number; life: number; maxLife: number }[] = [];
let lastShootingStar = 0;

export function drawBackground(ctx: CanvasRenderingContext2D, time: number = 0) {
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  gradient.addColorStop(0, '#0a0a1a');
  gradient.addColorStop(0.3, '#121230');
  gradient.addColorStop(0.7, '#1a1a3e');
  gradient.addColorStop(1, '#0f2847');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Static stars with twinkling
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  const stars = [
    [50,30],[120,80],[200,20],[310,60],[400,40],[520,70],[600,25],
    [720,55],[830,35],[950,65],[1050,45],[1150,75],[80,110],[250,95],
    [460,115],[680,90],[900,105],[1100,120],[150,140],[550,130],[780,145],
    [30,160],[170,50],[380,88],[640,42],[860,72],[1080,58],[990,128],
  ];
  for (let i = 0; i < stars.length; i++) {
    const [sx, sy] = stars[i];
    const twinkle = 0.3 + 0.7 * (Math.sin(time * 2 + i * 1.7) * 0.5 + 0.5);
    ctx.globalAlpha = twinkle;
    ctx.beginPath();
    const size = 0.5 + (i % 3) * 0.4;
    ctx.arc(sx, sy, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Aurora borealis effect (subtle)
  if (time > 0) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const xOff = Math.sin(time * 0.3 + i * 2) * 200;
      const auroraGrad = ctx.createRadialGradient(
        CANVAS_WIDTH / 2 + xOff, 40, 10,
        CANVAS_WIDTH / 2 + xOff, 60, 300
      );
      const hue = (time * 20 + i * 40) % 360;
      auroraGrad.addColorStop(0, `hsla(${hue}, 80%, 60%, 0.03)`);
      auroraGrad.addColorStop(0.5, `hsla(${hue + 30}, 70%, 50%, 0.015)`);
      auroraGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = auroraGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, 250);
    }
    ctx.restore();
  }

  // Shooting stars
  if (time > 0) {
    if (time - lastShootingStar > 3 + Math.random() * 5) {
      lastShootingStar = time;
      shootingStars.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * 100,
        vx: 300 + Math.random() * 400,
        vy: 80 + Math.random() * 120,
        life: 0.6 + Math.random() * 0.8,
        maxLife: 0.6 + Math.random() * 0.8,
      });
    }

    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const ss = shootingStars[i];
      const dt = 1 / 60;
      ss.x += ss.vx * dt;
      ss.y += ss.vy * dt;
      ss.life -= dt;
      if (ss.life <= 0 || ss.x > CANVAS_WIDTH + 50) {
        shootingStars.splice(i, 1);
        continue;
      }
      const alpha = ss.life / ss.maxLife;
      const tailLen = 30;
      const grad = ctx.createLinearGradient(
        ss.x, ss.y,
        ss.x - (ss.vx / Math.sqrt(ss.vx * ss.vx + ss.vy * ss.vy)) * tailLen,
        ss.y - (ss.vy / Math.sqrt(ss.vx * ss.vx + ss.vy * ss.vy)) * tailLen,
      );
      grad.addColorStop(0, `rgba(255,255,255,${alpha * 0.8})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ss.x, ss.y);
      ctx.lineTo(
        ss.x - (ss.vx / Math.sqrt(ss.vx * ss.vx + ss.vy * ss.vy)) * tailLen,
        ss.y - (ss.vy / Math.sqrt(ss.vx * ss.vx + ss.vy * ss.vy)) * tailLen,
      );
      ctx.stroke();
    }
  }
}

export function drawGround(ctx: CanvasRenderingContext2D, grounds: any[]) {
  for (const g of grounds) {
    const gradient = ctx.createLinearGradient(g.x, g.y, g.x, g.y + g.height);
    gradient.addColorStop(0, '#3d7a4a');
    gradient.addColorStop(0.1, '#2d6b3f');
    gradient.addColorStop(0.5, '#5c3d2e');
    gradient.addColorStop(1, '#4a2e20');
    ctx.fillStyle = gradient;
    ctx.fillRect(g.x, g.y, g.width, g.height);
    ctx.strokeStyle = '#5dc05d';
    ctx.lineWidth = 1.5;
    for (let i = g.x; i < g.x + g.width; i += 6) {
      const h = Math.random() * 6 + 3;
      ctx.beginPath();
      ctx.moveTo(i, g.y);
      ctx.lineTo(i + (Math.random() - 0.5) * 4, g.y - h);
      ctx.stroke();
    }
  }
}

export function drawPlatforms(ctx: CanvasRenderingContext2D, platforms: any[]) {
  for (const p of platforms) {
    const gradient = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.height);
    gradient.addColorStop(0, '#9B8B70');
    gradient.addColorStop(0.5, '#8B7B60');
    gradient.addColorStop(1, '#6B5B40');
    ctx.fillStyle = gradient;
    ctx.fillRect(p.x, p.y, p.width, p.height);
    ctx.strokeStyle = '#BBA880';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.width, p.y);
    ctx.stroke();
    ctx.strokeStyle = '#4A3A20';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + p.height); ctx.lineTo(p.x + p.width, p.y + p.height);
    ctx.stroke();
  }
}

export function drawAimCircle(ctx: CanvasRenderingContext2D, x: number, footY: number, time: number, isAiming: boolean) {
  const cy = footY - 28;
  const pulse = 1 + Math.sin(time * 3) * 0.05;
  const r = AIM_CIRCLE_RADIUS * pulse;

  ctx.save();
  const gradient = ctx.createRadialGradient(x, cy, r * 0.15, x, cy, r);
  gradient.addColorStop(0, 'rgba(255,255,255,0.01)');
  gradient.addColorStop(0.5, 'rgba(100,200,255,0.015)');
  gradient.addColorStop(0.85, 'rgba(100,200,255,0.025)');
  gradient.addColorStop(1, 'rgba(100,200,255,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isAiming ? 'rgba(100,200,255,0.25)' : 'rgba(100,200,255,0.08)';
  ctx.lineWidth = isAiming ? 1.5 : 1;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(x, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawDragLine(ctx: CanvasRenderingContext2D, sx: number, sy: number, mx: number, my: number, fireType: FireType) {
  const cfg = FIRE_CONFIG[fireType];

  ctx.strokeStyle = fireType === 'none' ? 'rgba(220,220,220,0.6)' : cfg.glowColor;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(mx, my);
  ctx.stroke();
  ctx.setLineDash([]);

  if (fireType !== 'none') {
    ctx.fillStyle = cfg.color;
    ctx.shadowColor = cfg.glowColor;
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(mx, my, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

export function drawTrajectoryPreview(
  ctx: CanvasRenderingContext2D,
  startX: number, startY: number,
  vx: number, vy: number,
  level: any, maxDist: number,
  fireType: FireType
) {
  const dt = 1 / 60;
  const gravMult = FIRE_CONFIG[fireType].gravityMult;
  const gravity = GRAVITY * gravMult;
  let x = startX, y = startY;
  let cvx = vx, cvy = vy;
  let distTraveled = 0;

  const color = fireType === 'fire' ? 'rgba(255,150,50,0.4)' : fireType === 'blue' ? 'rgba(100,200,255,0.4)' : fireType === 'green' ? 'rgba(100,255,150,0.4)' : 'rgba(255,255,255,0.3)';

  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  if (fireType !== 'none') {
    ctx.shadowColor = FIRE_CONFIG[fireType].glowColor;
    ctx.shadowBlur = 6;
  }
  ctx.beginPath();
  ctx.moveTo(x, y);

  for (let i = 0; i < 300 && distTraveled < maxDist; i++) {
    cvy += gravity * dt;
    if (level.fans) {
      for (const fan of level.fans) {
        if (x >= fan.zoneX && x <= fan.zoneX + fan.zoneWidth && y >= fan.zoneY && y <= fan.zoneY + fan.zoneHeight) {
          const speed = Math.sqrt(cvx * cvx + cvy * cvy);
          const factor = fan.strength / (1 + speed * 0.003);
          cvx += fan.dirX * factor * dt;
          cvy += fan.dirY * factor * dt;
        }
      }
    }
    const prevX = x, prevY = y;
    x += cvx * dt;
    y += cvy * dt;
    distTraveled += Math.sqrt((x - prevX) ** 2 + (y - prevY) ** 2);

    let hit = false;
    for (const g of level.ground) {
      if (x >= g.x && x <= g.x + g.width && y >= g.y) { hit = true; break; }
    }
    if (!hit && level.platforms) {
      for (const p of level.platforms) {
        if (x >= p.x && x <= p.x + p.width && y >= p.y && y <= p.y + p.height) { hit = true; break; }
      }
    }
    if (hit || y > CANVAS_HEIGHT) break;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.shadowBlur = 0;
}

export function drawPotion(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  const bobY = y + Math.sin(time * 2.5) * 4;

  ctx.fillStyle = 'rgba(0,255,150,0.08)';
  ctx.beginPath();
  ctx.arc(x, bobY, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, bobY);

  const bodyGrad = ctx.createLinearGradient(-8, -8, 8, 12);
  bodyGrad.addColorStop(0, 'rgba(0,255,180,0.8)');
  bodyGrad.addColorStop(0.5, 'rgba(0,200,130,0.7)');
  bodyGrad.addColorStop(1, 'rgba(0,150,100,0.9)');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(-8, -4, 16, 16, 4);
  ctx.fill();

  ctx.fillStyle = 'rgba(0,220,160,0.7)';
  ctx.fillRect(-3, -10, 6, 7);
  ctx.fillStyle = '#A07040';
  ctx.fillRect(-4, -13, 8, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.fillRect(-5, -2, 3, 8);

  const sparkle = Math.sin(time * 5) * 0.5 + 0.5;
  ctx.fillStyle = `rgba(255,255,255,${sparkle * 0.6})`;
  ctx.beginPath();
  ctx.arc(4, 2, 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFF';
  ctx.font = 'bold 8px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚡', 0, 8);

  ctx.restore();
}

// ---- Sky Item Rendering with Blink ----
export function drawSkyItem(ctx: CanvasRenderingContext2D, item: any, time: number) {
  const visual = ITEM_VISUALS[item.type];
  if (!visual) return;

  // Blinking logic: if item is blinking, rapidly toggle visibility
  if (item.blinking) {
    const blinkRate = item.timeLeft < 5 ? 8 : 4; // faster blink when almost gone
    const visible = Math.sin(time * blinkRate * Math.PI * 2) > 0;
    if (!visible) return; // skip rendering = blink
  }

  const bobY = item.y + Math.sin(time * 2 + item.x * 0.01) * 6;
  const pulse = 1 + Math.sin(time * 3.5) * 0.1;
  const isDebuff = item.category === 'debuff';
  const baseRadius = 18;
  const r = baseRadius * pulse;

  // Fade out when blinking
  const blinkAlpha = item.blinking ? (0.4 + Math.sin(time * 6) * 0.3) : 1;

  ctx.save();
  ctx.globalAlpha = blinkAlpha;

  // Outer glow ring
  const glowGrad = ctx.createRadialGradient(item.x, bobY, r * 0.3, item.x, bobY, r * 2);
  glowGrad.addColorStop(0, visual.bgGradient[0]);
  glowGrad.addColorStop(1, visual.bgGradient[1]);
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(item.x, bobY, r * 2, 0, Math.PI * 2);
  ctx.fill();

  // Rotating ring
  ctx.strokeStyle = visual.color;
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = blinkAlpha * (0.4 + Math.sin(time * 4) * 0.2);
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(item.x, bobY, r * 1.4, time * 2, time * 2 + Math.PI * 1.5);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = blinkAlpha;

  // Background circle
  const bgGrad = ctx.createRadialGradient(item.x - 3, bobY - 3, 2, item.x, bobY, r);
  if (isDebuff) {
    bgGrad.addColorStop(0, 'rgba(60,0,60,0.9)');
    bgGrad.addColorStop(1, 'rgba(30,0,30,0.7)');
  } else {
    bgGrad.addColorStop(0, 'rgba(40,40,80,0.9)');
    bgGrad.addColorStop(1, 'rgba(20,20,50,0.7)');
  }
  ctx.fillStyle = bgGrad;
  ctx.shadowColor = visual.glowColor;
  ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.arc(item.x, bobY, r, 0, Math.PI * 2);
  ctx.fill();

  // Border
  ctx.strokeStyle = visual.color;
  ctx.lineWidth = 2;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(item.x, bobY, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Icon
  ctx.font = `${Math.round(r * 0.9)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(visual.icon, item.x, bobY + 1);

  // Sparkle particles
  const sparkleCount = isDebuff ? 3 : 5;
  for (let i = 0; i < sparkleCount; i++) {
    const angle = (time * 2 + i * (Math.PI * 2 / sparkleCount)) % (Math.PI * 2);
    const dist = r * 1.6 + Math.sin(time * 5 + i) * 4;
    const sx = item.x + Math.cos(angle) * dist;
    const sy = bobY + Math.sin(angle) * dist;
    const sparkAlpha = 0.3 + Math.sin(time * 6 + i * 1.5) * 0.3;
    ctx.fillStyle = visual.color;
    ctx.globalAlpha = sparkAlpha * blinkAlpha;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Category label
  ctx.font = 'bold 9px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = isDebuff ? 'rgba(255,100,100,0.6)' : 'rgba(100,255,200,0.6)';
  ctx.fillText(isDebuff ? 'DEBUFF' : 'POWER-UP', item.x, bobY + r + 14);

  ctx.restore();
}

// Screen shake effect helper
export function applyScreenShake(ctx: CanvasRenderingContext2D, intensity: number, time: number) {
  if (intensity <= 0) return;
  const shakeX = Math.sin(time * 50) * intensity;
  const shakeY = Math.cos(time * 60) * intensity;
  ctx.translate(shakeX, shakeY);
}

// Low HP danger vignette
export function drawDangerVignette(ctx: CanvasRenderingContext2D, hp: number, time: number) {
  if (hp > 25) return;
  const intensity = (25 - hp) / 25;
  const pulse = 0.3 + Math.sin(time * 3) * 0.15;
  const alpha = intensity * pulse;

  ctx.save();
  const grad = ctx.createRadialGradient(
    CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.3,
    CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.7
  );
  grad.addColorStop(0, 'rgba(255,0,0,0)');
  grad.addColorStop(1, `rgba(255,0,0,${alpha})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.restore();
}
