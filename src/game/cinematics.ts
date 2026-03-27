import { CANVAS_WIDTH, CANVAS_HEIGHT, PLAYER_COLORS, CHALLENGER_PHRASES } from './constants';
import { drawStickman } from './stickman';
import type { Expression } from './stickman';

// ============================
// INTRO CINEMATIC ENGINE v2
// Fluid choreography with apple-pinning sequence
// ============================

export interface IntroApple {
  x: number; y: number;
  vx: number; vy: number;
  pinned: boolean;
  pinTime: number; // time when pinned
  arrowAngle: number;
  rotation: number;
  scale: number;
}

export interface IntroArrow {
  x: number; y: number;
  targetX: number; targetY: number;
  angle: number;
  speed: number;
  active: boolean;
  arrived: boolean;
  targetAppleIdx: number;
  trail: { x: number; y: number }[];
}

export interface IntroCinematicState {
  active: boolean;
  time: number;
  phase: number;
  p1Phrase: string;
  p2Phrase: string;
  apples: IntroApple[];
  arrows: IntroArrow[];
  done: boolean;
  // Animation state
  p1SlideProgress: number;
  p2SlideProgress: number;
  p1ArmAngle: number;
  p2ArmAngle: number;
  applesFired: number;
  lastArrowTime: number;
  flashParticles: { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number }[];
  cameraShake: number;
  nextArrowIdx: number;
}

export function createIntroCinematic(): IntroCinematicState {
  const shuffled = [...CHALLENGER_PHRASES].sort(() => Math.random() - 0.5);
  return {
    active: true,
    time: 0,
    phase: 0,
    p1Phrase: shuffled[0],
    p2Phrase: shuffled[1],
    apples: [],
    arrows: [],
    done: false,
    p1SlideProgress: 0,
    p2SlideProgress: 0,
    p1ArmAngle: 0,
    p2ArmAngle: 0,
    applesFired: 0,
    lastArrowTime: 0,
    flashParticles: [],
    cameraShake: 0,
    nextArrowIdx: 0,
  };
}

// Phase durations: Title(1.5) → P1 Intro(3.0) → P2 + Apple Throw(3.0) → Arrow Sequence(3.5) → VS(2.0) → FlashOut(0.6)
const PHASE_DURATIONS = [1.5, 3.0, 3.0, 3.5, 2.0, 0.6];

const APPLE_COUNT = 5;
const P1_X = CANVAS_WIDTH * 0.18;
const P2_X = CANVAS_WIDTH * 0.82;
const FOOT_Y = CANVAS_HEIGHT * 0.72;
const GRAVITY_INTRO = 280;

export function updateIntroCinematic(state: IntroCinematicState, dt: number): boolean {
  if (state.done) return true;
  state.time += dt;

  const phaseStart = PHASE_DURATIONS.slice(0, state.phase).reduce((a, b) => a + b, 0);
  const phaseTime = state.time - phaseStart;
  const phaseDuration = PHASE_DURATIONS[state.phase];

  // Camera shake decay
  if (state.cameraShake > 0) state.cameraShake = Math.max(0, state.cameraShake - dt * 8);

  // Update flash particles
  for (let i = state.flashParticles.length - 1; i >= 0; i--) {
    const p = state.flashParticles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 200 * dt;
    p.life -= dt;
    if (p.life <= 0) state.flashParticles.splice(i, 1);
  }

  switch (state.phase) {
    case 0: // Title
      break;

    case 1: // P1 intro - slides in, points arrow at P2
      state.p1SlideProgress = Math.min(1, phaseTime * 0.8);
      // Arm transitions from down to pointing right at ~1.5s
      if (phaseTime > 1.2) {
        const pointProgress = Math.min(1, (phaseTime - 1.2) * 2);
        state.p1ArmAngle = easeOutBack(pointProgress) * -0.3; // pointing slightly upward toward P2
      }
      break;

    case 2: { // P2 intro + apple throw
      state.p2SlideProgress = Math.min(1, phaseTime * 0.8);
      // P2 arm raises to throw apples at ~2.0s
      if (phaseTime > 1.5) {
        const throwProgress = Math.min(1, (phaseTime - 1.5) * 2.5);
        state.p2ArmAngle = -Math.PI * 0.6 * easeOutBack(throwProgress); // arm goes up to throw

        // Launch apples at the throw moment
        if (throwProgress > 0.3 && state.apples.length < APPLE_COUNT) {
          const numToSpawn = APPLE_COUNT - state.apples.length;
          for (let i = 0; i < numToSpawn; i++) {
            const spreadX = (i - 2) * 60; // spread horizontally
            state.apples.push({
              x: P2_X + spreadX * 0.3,
              y: FOOT_Y - 50,
              vx: -80 + spreadX * 0.8 + (Math.random() - 0.5) * 30,
              vy: -350 - Math.random() * 100 - i * 20,
              pinned: false,
              pinTime: 0,
              arrowAngle: 0,
              rotation: 0,
              scale: 1,
            });
          }
        }
      }
      break;
    }

    case 3: { // Arrow shooting sequence - P1 rapid-fires at apples
      // Update apple physics
      for (const apple of state.apples) {
        if (!apple.pinned) {
          apple.x += apple.vx * dt;
          apple.y += apple.vy * dt;
          apple.vy += GRAVITY_INTRO * dt;
          apple.rotation += dt * 3;
        }
      }

      // Fire arrows sequentially
      const arrowInterval = 0.45;
      const unpinnedApples = state.apples.filter(a => !a.pinned);

      if (phaseTime - state.lastArrowTime > arrowInterval && state.nextArrowIdx < APPLE_COUNT && unpinnedApples.length > 0) {
        const targetApple = unpinnedApples[0];
        const targetIdx = state.apples.indexOf(targetApple);

        // Predict where apple will be (lead the shot)
        const travelTime = 0.25;
        const predictX = targetApple.x + targetApple.vx * travelTime;
        const predictY = targetApple.y + targetApple.vy * travelTime + 0.5 * GRAVITY_INTRO * travelTime * travelTime;

        const angle = Math.atan2(predictY - (FOOT_Y - 45), predictX - P1_X);
        const speed = 1800;

        state.arrows.push({
          x: P1_X + 20,
          y: FOOT_Y - 45,
          targetX: predictX,
          targetY: predictY,
          angle,
          speed,
          active: true,
          arrived: false,
          targetAppleIdx: targetIdx,
          trail: [],
        });

        state.lastArrowTime = phaseTime;
        state.nextArrowIdx++;

        // P1 arm snaps to new angle
        state.p1ArmAngle = angle;
      }

      // Update arrows
      for (const arrow of state.arrows) {
        if (!arrow.active) continue;

        // Store trail
        arrow.trail.push({ x: arrow.x, y: arrow.y });
        if (arrow.trail.length > 20) arrow.trail.shift();

        arrow.x += Math.cos(arrow.angle) * arrow.speed * dt;
        arrow.y += Math.sin(arrow.angle) * arrow.speed * dt;

        // Check if arrow reached its target apple
        const targetApple = state.apples[arrow.targetAppleIdx];
        if (targetApple && !targetApple.pinned) {
          const dist = Math.sqrt((arrow.x - targetApple.x) ** 2 + (arrow.y - targetApple.y) ** 2);
          if (dist < 25) {
            // Pin the apple!
            targetApple.pinned = true;
            targetApple.pinTime = state.time;
            targetApple.arrowAngle = arrow.angle;
            arrow.active = false;
            arrow.arrived = true;
            // Camera shake
            state.cameraShake = 3;
            // Juice particles
            for (let j = 0; j < 8; j++) {
              state.flashParticles.push({
                x: targetApple.x,
                y: targetApple.y,
                vx: (Math.random() - 0.5) * 200,
                vy: (Math.random() - 0.5) * 200 - 50,
                life: 0.5 + Math.random() * 0.3,
                color: ['#FF4444', '#FF6B6B', '#E74C3C', '#FFCC00'][Math.floor(Math.random() * 4)],
                size: 2 + Math.random() * 3,
              });
            }
          }
        }

        // Arrow went off screen
        if (arrow.x > CANVAS_WIDTH + 50 || arrow.y > CANVAS_HEIGHT + 50 || arrow.x < -50) {
          arrow.active = false;
        }
      }
      break;
    }

    case 4: // VS screen
      break;

    case 5: // Flash out
      break;
  }

  if (phaseTime >= phaseDuration) {
    state.phase++;
    if (state.phase >= PHASE_DURATIONS.length) {
      state.done = true;
      state.active = false;
      return true;
    }
    // Reset phase-specific state on transition
    if (state.phase === 3) {
      state.lastArrowTime = -1; // fire first arrow quickly
      state.nextArrowIdx = 0;
    }
  }

  return false;
}

export function drawIntroCinematic(ctx: CanvasRenderingContext2D, state: IntroCinematicState, time: number) {
  const W = CANVAS_WIDTH;
  const H = CANVAS_HEIGHT;

  const phaseStart = PHASE_DURATIONS.slice(0, state.phase).reduce((a, b) => a + b, 0);
  const phaseTime = state.time - phaseStart;
  const phaseDuration = PHASE_DURATIONS[state.phase];
  const phaseProgress = Math.min(1, phaseTime / phaseDuration);

  ctx.save();

  // Global camera shake
  if (state.cameraShake > 0) {
    const sx = Math.sin(time * 50) * state.cameraShake;
    const sy = Math.cos(time * 60) * state.cameraShake * 0.7;
    ctx.translate(sx, sy);
  }

  // Dark cinematic background
  ctx.fillStyle = '#030308';
  ctx.fillRect(0, 0, W, H);

  // Animated nebula background
  for (let i = 0; i < 4; i++) {
    const aGrad = ctx.createRadialGradient(
      W * (0.2 + i * 0.2) + Math.sin(time * 0.5 + i * 1.5) * 150, H * 0.35 + Math.cos(time * 0.3 + i) * 50, 10,
      W * (0.2 + i * 0.2) + Math.sin(time * 0.5 + i * 1.5) * 150, H * 0.35 + Math.cos(time * 0.3 + i) * 50, 350,
    );
    const hue = (time * 15 + i * 70) % 360;
    aGrad.addColorStop(0, `hsla(${hue}, 70%, 35%, 0.05)`);
    aGrad.addColorStop(0.5, `hsla(${hue + 20}, 50%, 25%, 0.02)`);
    aGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = aGrad;
    ctx.fillRect(0, 0, W, H);
  }

  // Twinkling stars
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 40; i++) {
    const sx = ((i * 137.5) % W);
    const sy = ((i * 73.1) % (H * 0.5));
    const twinkle = 0.2 + 0.8 * (Math.sin(time * 3 + i * 2.3) * 0.5 + 0.5);
    ctx.globalAlpha = twinkle * 0.6;
    ctx.beginPath();
    ctx.arc(sx, sy, 0.5 + (i % 3) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  switch (state.phase) {
    case 0:
      drawPhase0_Title(ctx, phaseProgress, time, W, H);
      break;
    case 1:
      drawPhase1_P1Intro(ctx, phaseTime, phaseProgress, time, W, H, state);
      break;
    case 2:
      drawPhase2_P2IntroAppleThrow(ctx, phaseTime, phaseProgress, time, W, H, state);
      break;
    case 3:
      drawPhase3_ArrowSequence(ctx, phaseTime, phaseProgress, time, W, H, state);
      break;
    case 4:
      drawPhase4_VSScreen(ctx, phaseProgress, time, W, H, state);
      break;
    case 5:
      drawPhase5_FlashOut(ctx, phaseProgress, W, H);
      break;
  }

  // Flash particles (always drawn)
  for (const p of state.flashParticles) {
    const alpha = Math.max(0, p.life / 0.8);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = p.size * 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;

  // Skip hint
  if (state.phase < 5) {
    ctx.font = '12px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(255,255,255,${0.15 + Math.sin(time * 3) * 0.08})`;
    ctx.fillText('Click to skip', W / 2, H - 20);
  }

  ctx.restore();
}

// ===== PHASE 0: EPIC TITLE =====
function drawPhase0_Title(ctx: CanvasRenderingContext2D, progress: number, time: number, W: number, H: number) {
  const alpha = Math.min(1, progress * 2.5);
  const slideY = H * 0.38 + (1 - smoothstep(0, 0.6, progress)) * 60;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.globalAlpha = alpha;

  // Dramatic light beam behind title
  const beamGrad = ctx.createRadialGradient(W / 2, slideY, 5, W / 2, slideY, 400);
  beamGrad.addColorStop(0, 'rgba(255,200,100,0.08)');
  beamGrad.addColorStop(0.5, 'rgba(255,150,50,0.03)');
  beamGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = beamGrad;
  ctx.fillRect(0, 0, W, H);

  // Main title with gradient
  ctx.font = 'bold 56px Orbitron, sans-serif';
  const titleGrad = ctx.createLinearGradient(W * 0.25, slideY - 20, W * 0.75, slideY + 20);
  titleGrad.addColorStop(0, '#4E9AF1');
  titleGrad.addColorStop(0.3, '#88CCFF');
  titleGrad.addColorStop(0.5, '#FFFFFF');
  titleGrad.addColorStop(0.7, '#FF8888');
  titleGrad.addColorStop(1, '#F14E4E');
  ctx.fillStyle = titleGrad;
  ctx.shadowColor = 'rgba(100,180,255,0.5)';
  ctx.shadowBlur = 40;
  ctx.fillText('ARCHER FIGHTERS', W / 2, slideY);

  // Subtitle
  const subAlpha = Math.max(0, (progress - 0.4) * 3);
  ctx.globalAlpha = alpha * subAlpha;
  ctx.font = 'bold 22px Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,210,120,0.9)';
  ctx.shadowColor = 'rgba(255,200,100,0.4)';
  ctx.shadowBlur = 20;
  ctx.fillText('⚔️  PREPARE FOR BATTLE  ⚔️', W / 2, slideY + 50);

  // Decorative lines
  ctx.strokeStyle = 'rgba(255,200,100,0.3)';
  ctx.lineWidth = 1;
  const lineW = 150 * Math.min(1, progress * 2);
  ctx.beginPath();
  ctx.moveTo(W / 2 - lineW, slideY + 70);
  ctx.lineTo(W / 2 + lineW, slideY + 70);
  ctx.stroke();

  ctx.restore();
}

// ===== PHASE 1: P1 INTRO =====
function drawPhase1_P1Intro(ctx: CanvasRenderingContext2D, phaseTime: number, progress: number, time: number, W: number, H: number, state: IntroCinematicState) {
  const slideIn = easeOutBack(Math.min(1, phaseTime * 0.8));
  const offsetX = (1 - slideIn) * -350;

  // Dramatic spotlight
  drawSpotlight(ctx, P1_X + offsetX, FOOT_Y, PLAYER_COLORS[1].main, 0.15);

  // Ground line
  drawGroundLine(ctx, W, FOOT_Y);

  ctx.save();
  ctx.translate(offsetX, 0);

  // Draw P1 stickman at large scale with pointing pose
  ctx.save();
  ctx.translate(P1_X, FOOT_Y);
  ctx.scale(2.5, 2.5);
  ctx.translate(-P1_X, -FOOT_Y);
  const aimAngle = phaseTime > 1.2 ? state.p1ArmAngle : null;
  drawStickman(ctx, P1_X, FOOT_Y, PLAYER_COLORS[1].main, PLAYER_COLORS[1].glow, aimAngle, true, 'none', time, 'smirk');
  ctx.restore();

  // Player label with dramatic entrance
  if (phaseTime > 0.5) {
    const labelAlpha = Math.min(1, (phaseTime - 0.5) * 3);
    ctx.globalAlpha = labelAlpha;
    ctx.font = 'bold 32px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PLAYER_COLORS[1].main;
    ctx.shadowColor = PLAYER_COLORS[1].glow;
    ctx.shadowBlur = 25;
    ctx.fillText('PLAYER 1', P1_X, FOOT_Y - 150);
    ctx.shadowBlur = 0;

    // Underline
    ctx.strokeStyle = PLAYER_COLORS[1].main;
    ctx.lineWidth = 2;
    ctx.globalAlpha = labelAlpha * 0.5;
    const ulW = 80 * labelAlpha;
    ctx.beginPath();
    ctx.moveTo(P1_X - ulW, FOOT_Y - 140);
    ctx.lineTo(P1_X + ulW, FOOT_Y - 140);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Pointing arrow indicator (visual cue that P1 is challenging)
  if (phaseTime > 1.8) {
    const indicAlpha = Math.min(1, (phaseTime - 1.8) * 2);
    ctx.globalAlpha = indicAlpha;

    // Arrow pointing right with pulse
    const arrowPulse = 1 + Math.sin(time * 6) * 0.1;
    const arrowX = P1_X + 120 * arrowPulse;
    const arrowY = FOOT_Y - 60;

    ctx.strokeStyle = PLAYER_COLORS[1].main;
    ctx.lineWidth = 3;
    ctx.shadowColor = PLAYER_COLORS[1].glow;
    ctx.shadowBlur = 15;

    // Arrow shaft
    ctx.beginPath();
    ctx.moveTo(arrowX, arrowY);
    ctx.lineTo(arrowX + 50, arrowY);
    ctx.stroke();
    // Arrowhead
    ctx.fillStyle = PLAYER_COLORS[1].main;
    ctx.beginPath();
    ctx.moveTo(arrowX + 60, arrowY);
    ctx.lineTo(arrowX + 48, arrowY - 6);
    ctx.lineTo(arrowX + 48, arrowY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  // Speech bubble
  if (phaseTime > 2.0) {
    const bubbleAlpha = Math.min(1, (phaseTime - 2.0) * 3);
    drawSpeechBubble(ctx, P1_X + 110, FOOT_Y - 190, state.p1Phrase, PLAYER_COLORS[1].main, true, bubbleAlpha);
  }

  ctx.restore();
}

// ===== PHASE 2: P2 INTRO + APPLE THROW =====
function drawPhase2_P2IntroAppleThrow(ctx: CanvasRenderingContext2D, phaseTime: number, progress: number, time: number, W: number, H: number, state: IntroCinematicState) {
  // P1 stays visible (static) on left
  drawSpotlight(ctx, P1_X, FOOT_Y, PLAYER_COLORS[1].main, 0.08);
  drawGroundLine(ctx, W, FOOT_Y);

  ctx.save();
  ctx.translate(P1_X, FOOT_Y);
  ctx.scale(2.2, 2.2);
  ctx.translate(-P1_X, -FOOT_Y);
  drawStickman(ctx, P1_X, FOOT_Y, PLAYER_COLORS[1].main, PLAYER_COLORS[1].glow, -0.3, true, 'none', time, 'smirk');
  ctx.restore();

  // P2 enters from right
  const slideIn = easeOutBack(Math.min(1, phaseTime * 0.8));
  const offsetX = (1 - slideIn) * 350;

  drawSpotlight(ctx, P2_X + offsetX, FOOT_Y, PLAYER_COLORS[2].main, 0.15);

  ctx.save();
  ctx.translate(offsetX, 0);

  // P2 stickman
  ctx.save();
  ctx.translate(P2_X, FOOT_Y);
  ctx.scale(2.5, 2.5);
  ctx.translate(-P2_X, -FOOT_Y);
  drawStickman(ctx, P2_X, FOOT_Y, PLAYER_COLORS[2].main, PLAYER_COLORS[2].glow, null, false, 'none', time, 'angry');
  ctx.restore();

  // Player 2 label
  if (phaseTime > 0.5) {
    const labelAlpha = Math.min(1, (phaseTime - 0.5) * 3);
    ctx.globalAlpha = labelAlpha;
    ctx.font = 'bold 32px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PLAYER_COLORS[2].main;
    ctx.shadowColor = PLAYER_COLORS[2].glow;
    ctx.shadowBlur = 25;
    ctx.fillText('PLAYER 2', P2_X, FOOT_Y - 150);
    ctx.shadowBlur = 0;

    const ulW = 80 * labelAlpha;
    ctx.strokeStyle = PLAYER_COLORS[2].main;
    ctx.lineWidth = 2;
    ctx.globalAlpha = labelAlpha * 0.5;
    ctx.beginPath();
    ctx.moveTo(P2_X - ulW, FOOT_Y - 140);
    ctx.lineTo(P2_X + ulW, FOOT_Y - 140);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Speech bubble for P2
  if (phaseTime > 1.5) {
    const bubbleAlpha = Math.min(1, (phaseTime - 1.5) * 3);
    drawSpeechBubble(ctx, P2_X - 110, FOOT_Y - 190, state.p2Phrase, PLAYER_COLORS[2].main, false, bubbleAlpha);
  }

  // Draw throw gesture text
  if (phaseTime > 2.2 && state.apples.length > 0) {
    const throwAlpha = Math.min(1, (phaseTime - 2.2) * 4) * (1 - Math.max(0, (phaseTime - 2.8) * 5));
    if (throwAlpha > 0) {
      ctx.globalAlpha = Math.max(0, throwAlpha);
      ctx.font = 'bold 18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFD700';
      ctx.shadowColor = 'rgba(255,215,0,0.5)';
      ctx.shadowBlur = 15;
      ctx.fillText('🍎 ¡Intenta clavar estas! 🍎', P2_X, FOOT_Y - 200);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
  }

  ctx.restore();

  // Draw apples in flight (they're being thrown)
  for (const apple of state.apples) {
    if (!apple.pinned) {
      drawApple(ctx, apple.x, apple.y, time, apple.rotation, apple.scale);
    }
  }
}

// ===== PHASE 3: ARROW SHOOTING SEQUENCE =====
function drawPhase3_ArrowSequence(ctx: CanvasRenderingContext2D, phaseTime: number, progress: number, time: number, W: number, H: number, state: IntroCinematicState) {
  drawGroundLine(ctx, W, FOOT_Y);

  // Dramatic dark overlay with spotlight on action
  const actionCenterX = (P1_X + P2_X) / 2;
  const actionSpot = ctx.createRadialGradient(actionCenterX, FOOT_Y * 0.6, 50, actionCenterX, FOOT_Y * 0.6, 600);
  actionSpot.addColorStop(0, 'rgba(255,220,100,0.04)');
  actionSpot.addColorStop(1, 'transparent');
  ctx.fillStyle = actionSpot;
  ctx.fillRect(0, 0, W, H);

  // P1 in shooting stance (left side)
  drawSpotlight(ctx, P1_X, FOOT_Y, PLAYER_COLORS[1].main, 0.12);
  ctx.save();
  ctx.translate(P1_X, FOOT_Y);
  ctx.scale(2.2, 2.2);
  ctx.translate(-P1_X, -FOOT_Y);
  const currentAimAngle = state.p1ArmAngle;
  drawStickman(ctx, P1_X, FOOT_Y, PLAYER_COLORS[1].main, PLAYER_COLORS[1].glow, currentAimAngle, true, 'none', time, 'smirk');
  ctx.restore();

  // P2 watching (right side, smaller, arms crossed look)
  ctx.save();
  ctx.translate(P2_X, FOOT_Y);
  ctx.scale(1.8, 1.8);
  ctx.translate(-P2_X, -FOOT_Y);
  drawStickman(ctx, P2_X, FOOT_Y, PLAYER_COLORS[2].main, PLAYER_COLORS[2].glow, null, false, 'none', time, 'angry');
  ctx.restore();

  // Draw unpinned apples (still falling)
  for (const apple of state.apples) {
    if (!apple.pinned) {
      drawApple(ctx, apple.x, apple.y, time, apple.rotation, apple.scale);
    }
  }

  // Draw pinned apples (with arrows through them)
  for (const apple of state.apples) {
    if (apple.pinned) {
      // Pinned apple grows/pops slightly
      const timeSincePin = state.time - apple.pinTime;
      const popScale = 1 + Math.max(0, 0.3 - timeSincePin * 2);
      drawPinnedApple(ctx, apple.x, apple.y, apple.arrowAngle, time, popScale);
    }
  }

  // Draw active arrows with trails
  for (const arrow of state.arrows) {
    if (!arrow.active && !arrow.arrived) continue;
    if (arrow.active) {
      // Arrow trail
      if (arrow.trail.length > 1) {
        for (let i = 0; i < arrow.trail.length - 1; i++) {
          const alpha = (i / arrow.trail.length) * 0.6;
          ctx.strokeStyle = `rgba(255,220,150,${alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(arrow.trail[i].x, arrow.trail[i].y);
          ctx.lineTo(arrow.trail[i + 1].x, arrow.trail[i + 1].y);
          ctx.stroke();
        }
      }

      // Arrow body
      drawIntroArrow(ctx, arrow.x, arrow.y, arrow.angle, time);
    }
  }

  // Counter text - "X/5 APPLES PINNED"
  const pinnedCount = state.apples.filter(a => a.pinned).length;
  if (pinnedCount > 0) {
    ctx.save();
    ctx.font = 'bold 20px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = pinnedCount === APPLE_COUNT ? '#FFD700' : '#FFF';
    ctx.shadowColor = pinnedCount === APPLE_COUNT ? 'rgba(255,215,0,0.6)' : 'rgba(255,255,255,0.3)';
    ctx.shadowBlur = pinnedCount === APPLE_COUNT ? 30 : 10;
    ctx.fillText(`🎯 ${pinnedCount}/${APPLE_COUNT}`, W / 2, 50);

    if (pinnedCount === APPLE_COUNT) {
      // "PERFECT!" text
      const perfectAlpha = Math.min(1, (phaseTime - state.lastArrowTime) * 3);
      ctx.globalAlpha = perfectAlpha;
      ctx.font = 'bold 36px Orbitron, sans-serif';
      ctx.fillStyle = '#FFD700';
      ctx.shadowColor = 'rgba(255,215,0,0.8)';
      ctx.shadowBlur = 40;
      ctx.fillText('¡PERFECTO!', W / 2, 100);
    }
    ctx.restore();
  }
}

// ===== PHASE 4: VS SCREEN =====
function drawPhase4_VSScreen(ctx: CanvasRenderingContext2D, progress: number, time: number, W: number, H: number, state: IntroCinematicState) {
  const slideIn = Math.min(1, progress * 3);

  // Energy lines converging to center
  if (progress > 0.1) {
    ctx.save();
    const lineAlpha = Math.min(0.3, (progress - 0.1) * 0.8);
    ctx.strokeStyle = `rgba(255,200,100,${lineAlpha})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 2;
      const r1 = 400 + Math.sin(time * 3 + i) * 50;
      const r2 = 50;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(angle) * r1, H * 0.45 + Math.sin(angle) * r1 * 0.5);
      ctx.lineTo(W / 2 + Math.cos(angle) * r2, H * 0.45 + Math.sin(angle) * r2 * 0.3);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawGroundLine(ctx, W, FOOT_Y);

  // P1 from left
  ctx.save();
  ctx.translate(-(1 - easeOutBack(slideIn)) * 400, 0);
  drawSpotlight(ctx, W * 0.28, FOOT_Y, PLAYER_COLORS[1].main, 0.1);
  ctx.save();
  ctx.translate(W * 0.28, FOOT_Y);
  ctx.scale(2.2, 2.2);
  ctx.translate(-W * 0.28, -FOOT_Y);
  drawStickman(ctx, W * 0.28, FOOT_Y, PLAYER_COLORS[1].main, PLAYER_COLORS[1].glow, -0.2, true, 'none', time, 'angry');
  ctx.restore();
  ctx.restore();

  // P2 from right
  ctx.save();
  ctx.translate((1 - easeOutBack(slideIn)) * 400, 0);
  drawSpotlight(ctx, W * 0.72, FOOT_Y, PLAYER_COLORS[2].main, 0.1);
  ctx.save();
  ctx.translate(W * 0.72, FOOT_Y);
  ctx.scale(2.2, 2.2);
  ctx.translate(-W * 0.72, -FOOT_Y);
  drawStickman(ctx, W * 0.72, FOOT_Y, PLAYER_COLORS[2].main, PLAYER_COLORS[2].glow, Math.PI + 0.2, false, 'none', time, 'angry');
  ctx.restore();
  ctx.restore();

  // VS text with epic entrance
  if (progress > 0.15) {
    const vsProgress = Math.min(1, (progress - 0.15) * 2.5);
    const vsScale = easeOutBack(vsProgress);
    ctx.save();
    ctx.translate(W / 2, H * 0.4);
    ctx.scale(vsScale, vsScale);
    ctx.globalAlpha = Math.min(1, vsProgress * 2);

    // VS glow background
    const vsGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, 120);
    vsGlow.addColorStop(0, 'rgba(255,200,0,0.15)');
    vsGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = vsGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = 'rgba(255,200,0,0.7)';
    ctx.shadowBlur = 50;
    ctx.font = 'bold 100px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const vsGrad = ctx.createLinearGradient(-100, -30, 100, 30);
    vsGrad.addColorStop(0, '#FFD700');
    vsGrad.addColorStop(0.5, '#FFF');
    vsGrad.addColorStop(1, '#FFA500');
    ctx.fillStyle = vsGrad;
    ctx.fillText('VS', 0, 0);

    ctx.restore();
  }

  // FIGHT text
  if (progress > 0.55) {
    const fightProgress = Math.min(1, (progress - 0.55) * 3);
    const fightScale = easeOutBack(fightProgress);
    ctx.save();
    ctx.translate(W / 2, H * 0.56);
    ctx.scale(fightScale, fightScale);
    ctx.globalAlpha = fightProgress;
    ctx.font = 'bold 38px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FF4444';
    ctx.shadowColor = 'rgba(255,0,0,0.6)';
    ctx.shadowBlur = 30;
    ctx.fillText('¡FIGHT!', 0, 0);
    ctx.restore();
  }
}

// ===== PHASE 5: FLASH OUT =====
function drawPhase5_FlashOut(ctx: CanvasRenderingContext2D, progress: number, W: number, H: number) {
  ctx.fillStyle = `rgba(255,255,255,${(1 - progress) * 0.9})`;
  ctx.fillRect(0, 0, W, H);
}

// ===== HELPER FUNCTIONS =====

function drawSpotlight(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, intensity: number) {
  // Extract RGB from hex
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);

  const spotGrad = ctx.createRadialGradient(x, y - 40, 10, x, y - 40, 250);
  spotGrad.addColorStop(0, `rgba(${r},${g},${b},${intensity})`);
  spotGrad.addColorStop(0.7, `rgba(${r},${g},${b},${intensity * 0.3})`);
  spotGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = spotGrad;
  ctx.beginPath();
  ctx.arc(x, y - 40, 250, 0, Math.PI * 2);
  ctx.fill();
}

function drawGroundLine(ctx: CanvasRenderingContext2D, W: number, footY: number) {
  // Subtle ground surface
  const groundGrad = ctx.createLinearGradient(0, footY, 0, footY + 4);
  groundGrad.addColorStop(0, 'rgba(100,200,150,0.3)');
  groundGrad.addColorStop(1, 'rgba(50,100,70,0.1)');
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, footY, W, 4);
}

function drawSpeechBubble(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, color: string, fromLeft: boolean, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;

  const bw = 240, bh = 44;
  const bx = x - bw / 2;
  const by = y - bh / 2;

  // Bubble background
  ctx.fillStyle = 'rgba(10,10,30,0.92)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.shadowColor = color;
  ctx.shadowBlur = 15;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 14);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Tail
  const tailDir = fromLeft ? 1 : -1;
  ctx.fillStyle = 'rgba(10,10,30,0.92)';
  ctx.beginPath();
  ctx.moveTo(x + tailDir * (-50), by + bh);
  ctx.lineTo(x + tailDir * (-70), by + bh + 20);
  ctx.lineTo(x + tailDir * (-30), by + bh);
  ctx.fill();

  // Text
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText(text, x, y + 5);

  ctx.restore();
}

function drawApple(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, rotation: number = 0, scale: number = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);

  // Apple body
  const grad = ctx.createRadialGradient(-2, -2, 1, 0, 0, 12);
  grad.addColorStop(0, '#FF5555');
  grad.addColorStop(0.7, '#E74C3C');
  grad.addColorStop(1, '#C0392B');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();

  // Highlight
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(-4, -4, 4, 0, Math.PI * 2);
  ctx.fill();

  // Stem
  ctx.strokeStyle = '#5D4037';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(2, -18);
  ctx.stroke();

  // Leaf
  ctx.fillStyle = '#4CAF50';
  ctx.beginPath();
  ctx.ellipse(5, -16, 5, 2.5, 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPinnedApple(ctx: CanvasRenderingContext2D, x: number, y: number, arrowAngle: number, time: number, scale: number = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-x, -y);

  // Apple
  drawApple(ctx, x, y, time, 0, 1);

  // Arrow through apple
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(arrowAngle);
  ctx.strokeStyle = '#DEB887';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(20, 0);
  ctx.stroke();
  // Arrowhead
  ctx.fillStyle = '#C0C0C0';
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(20, -3.5);
  ctx.lineTo(20, 3.5);
  ctx.closePath();
  ctx.fill();
  // Fletching
  ctx.fillStyle = '#E74C3C';
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(-26, -4);
  ctx.lineTo(-22, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(-26, 4);
  ctx.lineTo(-22, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Juice droplets
  ctx.fillStyle = 'rgba(200,50,50,0.5)';
  for (let i = 0; i < 4; i++) {
    const jx = x + Math.cos(arrowAngle + i * 0.7 + 0.3) * (14 + i * 4);
    const jy = y + Math.sin(arrowAngle + i * 0.7 + 0.3) * (14 + i * 4);
    ctx.beginPath();
    ctx.arc(jx, jy, 2.5 - i * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawIntroArrow(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, time: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Glow
  ctx.shadowColor = 'rgba(255,200,100,0.6)';
  ctx.shadowBlur = 12;

  // Shaft
  ctx.strokeStyle = '#DEB887';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(16, 0);
  ctx.stroke();

  // Arrowhead
  ctx.fillStyle = '#D0D0D0';
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(16, -4);
  ctx.lineTo(18, 0);
  ctx.lineTo(16, 4);
  ctx.closePath();
  ctx.fill();

  // Fletching
  ctx.fillStyle = '#E74C3C';
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-22, -4);
  ctx.lineTo(-19, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-22, 4);
  ctx.lineTo(-19, 0);
  ctx.closePath();
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.restore();
}

// ===== EASING FUNCTIONS =====
function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// ============================
// EPIC MOMENT ZOOM ENGINE
// ============================

export interface EpicZoomState {
  active: boolean;
  time: number;
  duration: number;
  targetX: number;
  targetY: number;
  zoomLevel: number;
  fireType: string;
  phase: 'zoom_in' | 'hold' | 'zoom_out';
  showSmirk: boolean;
  smirkPlayer: number;
}

export function createEpicZoom(targetX: number, targetY: number, fireType: string, smirkPlayer: number): EpicZoomState {
  return {
    active: true,
    time: 0,
    duration: 1.8,
    targetX,
    targetY,
    zoomLevel: 1,
    fireType,
    phase: 'zoom_in',
    showSmirk: true,
    smirkPlayer,
  };
}

export function updateEpicZoom(state: EpicZoomState, dt: number): boolean {
  if (!state.active) return true;
  state.time += dt;

  const progress = state.time / state.duration;

  if (progress < 0.35) {
    state.phase = 'zoom_in';
    const t = progress / 0.35;
    state.zoomLevel = 1 + easeOutBack(t) * 0.8;
  } else if (progress < 0.65) {
    state.phase = 'hold';
    state.zoomLevel = 1.8 + Math.sin(state.time * 8) * 0.05;
  } else if (progress < 1.0) {
    state.phase = 'zoom_out';
    const t = (progress - 0.65) / 0.35;
    state.zoomLevel = 1.8 - t * 0.8;
  } else {
    state.active = false;
    state.zoomLevel = 1;
    return true;
  }

  return false;
}

export function applyEpicZoom(ctx: CanvasRenderingContext2D, state: EpicZoomState, canvasW: number, canvasH: number) {
  if (!state.active || state.zoomLevel <= 1) return;

  const zoom = state.zoomLevel;
  ctx.translate(state.targetX, state.targetY);
  ctx.scale(zoom, zoom);
  ctx.translate(-state.targetX, -state.targetY);

  if (state.phase === 'hold') {
    const flashAlpha = 0.03 + Math.sin(state.time * 15) * 0.02;
    const colors: Record<string, string> = {
      fire: `rgba(255,107,0,${flashAlpha})`,
      blue: `rgba(0,170,255,${flashAlpha})`,
      green: `rgba(0,255,102,${flashAlpha})`,
      none: 'transparent',
    };
    ctx.fillStyle = colors[state.fireType] || colors.none;
    ctx.fillRect(-canvasW, -canvasH, canvasW * 3, canvasH * 3);
  }
}

// Impact flash effect
export function drawImpactFlash(ctx: CanvasRenderingContext2D, x: number, y: number, progress: number, fireType: string) {
  if (progress > 1 || progress < 0) return;

  const colors: Record<string, string[]> = {
    fire: ['#FFCC00', '#FF6B00', '#FF4400'],
    blue: ['#AADDFF', '#00AAFF', '#0066FF'],
    green: ['#AAFFCC', '#00FF66', '#00CC44'],
    none: ['#FFFFFF', '#CCCCCC', '#999999'],
  };

  const c = colors[fireType] || colors.none;
  const maxR = 80 + progress * 120;
  const alpha = (1 - progress) * 0.6;

  ctx.save();
  ctx.strokeStyle = c[0];
  ctx.lineWidth = (1 - progress) * 6;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, maxR * progress, 0, Math.PI * 2);
  ctx.stroke();

  const innerGrad = ctx.createRadialGradient(x, y, 0, x, y, maxR * progress * 0.5);
  innerGrad.addColorStop(0, c[1]);
  innerGrad.addColorStop(1, 'transparent');
  ctx.globalAlpha = alpha * 0.5;
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.arc(x, y, maxR * progress * 0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = c[2];
  ctx.lineWidth = 2;
  ctx.globalAlpha = alpha * 0.4;
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const inner = maxR * progress * 0.3;
    const outer = maxR * progress;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
    ctx.lineTo(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.restore();
}
