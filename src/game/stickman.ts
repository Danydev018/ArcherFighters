import { FIRE_CONFIG, type FireType } from './constants';

export type Expression = 'normal' | 'smirk' | 'angry';

export function drawStickman(
  ctx: CanvasRenderingContext2D,
  x: number, footY: number,
  color: string, glowColor: string,
  aimAngle: number | null,
  facingRight: boolean,
  fireType: FireType = 'none',
  time: number = 0,
  expression: Expression = 'normal',
) {
  const cfg = FIRE_CONFIG[fireType];
  const scale = cfg.auraScale;
  const headR = 9 * scale, bodyLen = 20 * scale, armLen = 15 * scale, legLen = 18 * scale, legSpread = 9 * scale;
  const hipY = footY - legLen;
  const shoulderY = hipY - bodyLen;
  const headY = shoulderY - headR - 2;

  if (fireType !== 'none') drawArcherAura(ctx, x, footY, shoulderY, headY, fireType, time);

  // Body glow overlay for fire types
  if (cfg.bodyGlow > 0) {
    ctx.save();
    ctx.shadowColor = cfg.glowColor;
    ctx.shadowBlur = cfg.bodyGlow;
    ctx.strokeStyle = cfg.auraColors[2];
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.15 + Math.sin(time * 4) * 0.08;
    // Ghost outline
    ctx.beginPath(); ctx.moveTo(x - legSpread, footY); ctx.lineTo(x, hipY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + legSpread, footY); ctx.lineTo(x, hipY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x, shoulderY); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, headY, headR + 2, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 12;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Legs
  ctx.beginPath(); ctx.moveTo(x - legSpread, footY); ctx.lineTo(x, hipY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + legSpread, footY); ctx.lineTo(x, hipY); ctx.stroke();
  // Body
  ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x, shoulderY); ctx.stroke();
  // Head
  ctx.beginPath(); ctx.arc(x, headY, headR, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.fill(); ctx.stroke();

  // Face expression
  ctx.shadowBlur = 0;
  drawFace(ctx, x, headY, headR, facingRight, expression, time);

  ctx.shadowColor = glowColor; ctx.shadowBlur = 12; ctx.strokeStyle = color;

  if (aimAngle !== null) {
    const bx = x + Math.cos(aimAngle) * armLen, by = shoulderY + Math.sin(aimAngle) * armLen;
    ctx.beginPath(); ctx.moveTo(x, shoulderY); ctx.lineTo(bx, by); ctx.stroke();
    drawBow(ctx, bx, by, aimAngle, fireType, time);
    const pl = armLen * 0.6;
    ctx.strokeStyle = color; ctx.beginPath(); ctx.moveTo(x, shoulderY);
    ctx.lineTo(x + Math.cos(aimAngle + Math.PI) * pl * 0.3, shoulderY + Math.sin(aimAngle + Math.PI) * pl * 0.3);
    ctx.stroke();
  } else {
    const d = facingRight ? 1 : -1;
    ctx.beginPath(); ctx.moveTo(x, shoulderY); ctx.lineTo(x + d * 10, shoulderY + 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, shoulderY); ctx.lineTo(x - d * 5, shoulderY + 14); ctx.stroke();
    drawIdleBow(ctx, x - d * 8, shoulderY + 5, facingRight, fireType, time);
  }
  ctx.shadowBlur = 0;
}

function drawFace(ctx: CanvasRenderingContext2D, x: number, headY: number, headR: number, facingRight: boolean, expression: Expression, time: number) {
  const ed = facingRight ? 1 : -1;

  switch (expression) {
    case 'smirk': {
      // Devious smirk face
      // Eyes — one narrowed, one wide
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(x + ed * 3, headY - 2, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.arc(x + ed * 3.5, headY - 2, 1.2, 0, Math.PI * 2); ctx.fill();
      // Raised eyebrow
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + ed * 1, headY - 4.5);
      ctx.quadraticCurveTo(x + ed * 3.5, headY - 6.5, x + ed * 5.5, headY - 4);
      ctx.stroke();
      // Smirk mouth
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + ed * 0.5, headY + 3);
      ctx.quadraticCurveTo(x + ed * 3, headY + 1.5, x + ed * 5, headY + 3.5);
      ctx.stroke();
      // Glint in eye
      const glint = Math.sin(time * 6) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(255,255,200,${glint * 0.8})`;
      ctx.beginPath(); ctx.arc(x + ed * 2.5, headY - 2.5, 0.8, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'angry': {
      // Angry face
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(x + ed * 3, headY - 1, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FF2200';
      ctx.beginPath(); ctx.arc(x + ed * 3.5, headY - 1, 1.1, 0, Math.PI * 2); ctx.fill();
      // Angry eyebrows
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + ed * 1, headY - 3);
      ctx.lineTo(x + ed * 5, headY - 5);
      ctx.stroke();
      // Gritted mouth
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + ed * 1, headY + 3.5);
      ctx.lineTo(x + ed * 5, headY + 3.5);
      ctx.stroke();
      break;
    }
    default: {
      // Normal face
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + ed * 3, headY - 1, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x + ed * 3.5, headY - 1, 1, 0, Math.PI * 2); ctx.fill();
      break;
    }
  }
}

function drawArcherAura(ctx: CanvasRenderingContext2D, x: number, footY: number, shoulderY: number, headY: number, fireType: FireType, time: number) {
  const cfg = FIRE_CONFIG[fireType];
  if (!cfg.auraColors.length) return;
  const centerY = (footY + headY) / 2;
  const baseR = cfg.auraRadius + Math.sin(time * 4) * (cfg.auraRadius * 0.2);

  ctx.save();

  // Full-screen glow tint
  if (cfg.screenGlow > 0) {
    const pulse = cfg.screenGlow + Math.sin(time * 3) * (cfg.screenGlow * 0.5);
    const screenGrad = ctx.createRadialGradient(x, centerY, 10, x, centerY, baseR * 3);
    screenGrad.addColorStop(0, cfg.auraColors[2] + '40');
    screenGrad.addColorStop(0.5, cfg.auraColors[1] + '15');
    screenGrad.addColorStop(1, cfg.auraColors[0] + '00');
    ctx.globalAlpha = pulse;
    ctx.fillStyle = screenGrad;
    ctx.beginPath(); ctx.arc(x, centerY, baseR * 3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Outer aura — much larger
  const og = ctx.createRadialGradient(x, centerY, 5, x, centerY, baseR);
  og.addColorStop(0, cfg.auraColors[2] + '66');
  og.addColorStop(0.3, cfg.auraColors[1] + '44');
  og.addColorStop(0.7, cfg.auraColors[0] + '18');
  og.addColorStop(1, cfg.auraColors[0] + '00');
  ctx.fillStyle = og;
  ctx.beginPath(); ctx.arc(x, centerY, baseR, 0, Math.PI * 2); ctx.fill();

  // Middle pulse — bigger
  const midR = baseR * 0.6 + Math.sin(time * 6) * 12;
  const mg = ctx.createRadialGradient(x, centerY, 2, x, centerY, midR);
  mg.addColorStop(0, cfg.auraColors[2] + '55');
  mg.addColorStop(1, cfg.auraColors[0] + '00');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(x, centerY, midR, 0, Math.PI * 2); ctx.fill();

  // Inner core glow
  const coreR = baseR * 0.25 + Math.sin(time * 8) * 4;
  const cg = ctx.createRadialGradient(x, centerY, 0, x, centerY, coreR);
  cg.addColorStop(0, '#FFFFFF55');
  cg.addColorStop(0.5, cfg.auraColors[2] + '33');
  cg.addColorStop(1, cfg.auraColors[1] + '00');
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.arc(x, centerY, coreR, 0, Math.PI * 2); ctx.fill();

  // Ground light circle
  const glowR = cfg.auraRadius * 1.2;
  const gg = ctx.createRadialGradient(x, footY, 2, x, footY, glowR);
  gg.addColorStop(0, cfg.auraColors[1] + '30');
  gg.addColorStop(1, cfg.auraColors[0] + '00');
  ctx.fillStyle = gg;
  ctx.beginPath(); ctx.ellipse(x, footY, glowR, glowR * 0.25, 0, 0, Math.PI * 2); ctx.fill();

  // Ground shatter effect (green only)
  if (cfg.groundShatter) {
    ctx.strokeStyle = cfg.auraColors[1];
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const crackAngle = (i / 8) * Math.PI * 2 + time * 0.5;
      const crackLen = 15 + Math.sin(time * 3 + i * 1.3) * 8;
      ctx.globalAlpha = 0.3 + Math.sin(time * 4 + i) * 0.15;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(crackAngle) * 5, footY);
      ctx.lineTo(x + Math.cos(crackAngle) * crackLen, footY + Math.abs(Math.sin(crackAngle)) * 4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Expanding wave rings
  if (cfg.waveRings > 0) {
    for (let w = 0; w < cfg.waveRings; w++) {
      const wavePhase = (time * 1.2 + w * (2 / cfg.waveRings)) % 2;
      const waveR = baseR * 0.4 + wavePhase * baseR * 0.8;
      const waveAlpha = Math.max(0, 1 - wavePhase / 2) * 0.35;
      ctx.strokeStyle = cfg.auraColors[1];
      ctx.globalAlpha = waveAlpha;
      ctx.lineWidth = 2.5 - wavePhase;
      ctx.beginPath(); ctx.arc(x, centerY, waveR, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Energy bolts (blue and green)
  if (cfg.energyBolts > 0) {
    ctx.strokeStyle = cfg.auraColors[2];
    ctx.lineWidth = 1.5;
    for (let b = 0; b < cfg.energyBolts; b++) {
      const boltAngle = (time * 2.5 + b * (Math.PI * 2 / cfg.energyBolts)) % (Math.PI * 2);
      const boltR = baseR * 0.3 + Math.sin(time * 12 + b * 3) * baseR * 0.15;
      const bx1 = x + Math.cos(boltAngle) * boltR * 0.3;
      const by1 = centerY + Math.sin(boltAngle) * boltR * 0.3;
      const midBx = x + Math.cos(boltAngle + 0.2) * boltR * 0.6 + (Math.random() - 0.5) * 6;
      const midBy = centerY + Math.sin(boltAngle + 0.2) * boltR * 0.6 + (Math.random() - 0.5) * 6;
      const bx2 = x + Math.cos(boltAngle) * boltR;
      const by2 = centerY + Math.sin(boltAngle) * boltR;

      ctx.globalAlpha = 0.4 + Math.sin(time * 20 + b * 5) * 0.3;
      ctx.shadowColor = cfg.auraColors[2];
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(bx1, by1);
      ctx.lineTo(midBx, midBy);
      ctx.lineTo(bx2, by2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  // Rising particles — more and bigger
  const pc = cfg.auraParticles;
  for (let i = 0; i < pc; i++) {
    const t = (time * 1.5 + i * 0.4) % 2;
    const rp = t / 2;
    const spreadX = 15 + i * 2.8 + Math.sin(time * 2 + i) * 5;
    const px = x + Math.sin(time * 3 + i * 1.1) * spreadX;
    const py = footY - rp * (footY - headY + 50);
    const alpha = (1 - rp) * 0.8;
    const size = (1 - rp) * 4.5 + 1.5;
    const ci = i % cfg.auraColors.length;
    ctx.fillStyle = cfg.auraColors[ci];
    ctx.globalAlpha = alpha;
    ctx.shadowColor = cfg.auraColors[ci];
    ctx.shadowBlur = size * 5;
    ctx.beginPath(); ctx.arc(px, py, size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  ctx.restore();
}

function drawBow(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, fireType: FireType = 'none', time: number = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowBlur = 0;

  const active = fireType !== 'none';
  const cfg = active ? FIRE_CONFIG[fireType] : null;

  // Bow limb
  ctx.strokeStyle = active ? cfg!.auraColors[0] : '#A0652F';
  ctx.lineWidth = 3;
  if (active) { ctx.shadowColor = cfg!.glowColor; ctx.shadowBlur = cfg!.bowShadowBlur; }
  ctx.beginPath(); ctx.arc(0, 0, 18, -Math.PI / 2.8, Math.PI / 2.8); ctx.stroke();

  // String
  ctx.shadowBlur = 0;
  ctx.strokeStyle = active ? cfg!.auraColors[2] + 'CC' : 'rgba(220,220,220,0.9)';
  ctx.lineWidth = 1;
  const ss = { x: 18 * Math.cos(-Math.PI / 2.8), y: 18 * Math.sin(-Math.PI / 2.8) };
  const se = { x: 18 * Math.cos(Math.PI / 2.8), y: 18 * Math.sin(Math.PI / 2.8) };
  ctx.beginPath(); ctx.moveTo(ss.x, ss.y); ctx.lineTo(-6, 0); ctx.lineTo(se.x, se.y); ctx.stroke();

  // Nocked arrow
  if (active) {
    ctx.shadowColor = cfg!.glowColor; ctx.shadowBlur = cfg!.bowShadowBlur;
    ctx.strokeStyle = cfg!.auraColors[2]; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(22, 0); ctx.stroke();
    // Fire particles on tip
    const pc = cfg!.bowParticles;
    for (let i = 0; i < pc; i++) {
      const ft = (time * 10 + i * 1.1) % 1;
      const fpx = 12 + Math.random() * 14;
      const fpy = (Math.random() - 0.5) * (6 + pc * 0.5);
      const fs = (1 - ft) * (2 + pc * 0.15);
      ctx.fillStyle = cfg!.auraColors[i % cfg!.auraColors.length];
      ctx.globalAlpha = (1 - ft) * 0.8;
      ctx.beginPath(); ctx.arc(fpx, fpy, fs, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    ctx.fillStyle = cfg!.auraColors[2]; ctx.shadowColor = cfg!.glowColor; ctx.shadowBlur = 12;
  } else {
    ctx.strokeStyle = '#DEB887'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(22, 0); ctx.stroke();
    ctx.fillStyle = '#C0C0C0';
  }
  ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(22, -3); ctx.lineTo(22, 3); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawIdleBow(ctx: CanvasRenderingContext2D, x: number, y: number, facingRight: boolean, fireType: FireType = 'none', time: number = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(facingRight ? -0.3 : 0.3);

  const active = fireType !== 'none';
  const cfg = active ? FIRE_CONFIG[fireType] : null;

  ctx.strokeStyle = active ? cfg!.auraColors[0] : '#8B5A2B';
  ctx.lineWidth = 2;
  if (active) { ctx.shadowColor = cfg!.glowColor; ctx.shadowBlur = cfg!.bowShadowBlur * 0.6; }
  ctx.beginPath(); ctx.arc(0, 0, 14, -Math.PI / 2.5, Math.PI / 2.5); ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = active ? cfg!.auraColors[2] + '88' : 'rgba(200,200,200,0.5)';
  ctx.lineWidth = 0.8;
  const s1 = { x: 14 * Math.cos(-Math.PI / 2.5), y: 14 * Math.sin(-Math.PI / 2.5) };
  const s2 = { x: 14 * Math.cos(Math.PI / 2.5), y: 14 * Math.sin(Math.PI / 2.5) };
  ctx.beginPath(); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.stroke();

  if (active) {
    for (let i = 0; i < 4; i++) {
      const ft = (time * 5 + i * 0.8) % 1;
      const fpx = Math.cos(time * 3 + i) * 6;
      const fpy = Math.sin(time * 2 + i) * 6 - ft * 12;
      ctx.fillStyle = cfg!.auraColors[i % cfg!.auraColors.length];
      ctx.globalAlpha = (1 - ft) * 0.5;
      ctx.beginPath(); ctx.arc(fpx, fpy, (1 - ft) * 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
