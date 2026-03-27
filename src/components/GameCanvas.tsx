import { useRef, useEffect, useState, useCallback } from 'react';
import { socketManager } from '../networking/socket';
import { HUD } from './HUD';
import { PowerBar } from './PowerBar';
import { drawBackground, drawGround, drawPlatforms, drawTrajectoryPreview, drawAimCircle, drawDragLine, drawPotion, drawSkyItem, applyScreenShake, drawDangerVignette } from '../game/renderer';
import { drawStickman } from '../game/stickman';
import { drawFlyingArrow, drawArrowTrail } from '../game/arrow';
import { drawDestructible } from '../game/objects';
import { drawFan } from '../game/fan';
import { ParticleSystem } from '../game/particles';
import { CANVAS_WIDTH, CANVAS_HEIGHT, MAX_POWER, MIN_POWER, MAX_DRAG, FIRE_CYCLE, FIRE_CONFIG, PLAYER_COLORS, MAX_STAMINA, AIM_CLICK_RADIUS } from '../game/constants';
import { createIntroCinematic, updateIntroCinematic, drawIntroCinematic, createEpicZoom, updateEpicZoom, applyEpicZoom, drawImpactFlash } from '../game/cinematics';
import type { IntroCinematicState, EpicZoomState } from '../game/cinematics';
import type { GameData } from '../App';
import type { FireType } from '../game/constants';
import type { Expression } from '../game/stickman';

interface Props { gameData: GameData; playerNumber: number; }
const LEVEL_NAMES = ['Open Field', 'The Wall', 'Glass House', 'Wind Tunnel', 'The Fortress'];

interface FlyingArrow {
  id: string;
  trajectory: { x: number; y: number; angle: number }[];
  index: number;
  fireType: FireType;
  hitData: any;
  pendingDestroys: string[];
  shooterNum: number;
  destroyEvents: { id: string; frameIndex: number; x: number; y: number; type: string }[];
  damageEvents: { id: string; newHp: number; frameIndex: number; x: number; y: number; type: string }[];
  potionHitEvents: { id: string; frameIndex: number; x: number; y: number }[];
  itemHitEvents: { id: string; frameIndex: number; x: number; y: number; type: string }[];
  processedDestroyFrames: Set<number>;
  processedDamageFrames: Set<number>;
  processedPotionFrames: Set<number>;
  processedItemFrames: Set<number>;
  completed: boolean;
}

export function GameCanvas({ gameData, playerNumber }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({
    players: { ...gameData.players } as any,
    destructibles: JSON.parse(JSON.stringify(gameData.destructibles)),
    potions: [] as any[],
    skyItems: [] as any[],
    flyingArrows: [] as FlyingArrow[],
    arrowIdCounter: 0,
    particles: new ParticleSystem(),
    mouseX: CANVAS_WIDTH / 2,
    mouseY: CANVAS_HEIGHT / 2,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    fireTypeIndex: 0,
    fireType: 'none' as FireType,
    time: 0,
    hitMessage: '',
    hitMessageTimer: 0,
    staminaBlink: 0,
    screenShake: 0,
    canvasScale: 1,
    // Cinematic states
    introCinematic: createIntroCinematic(),
    epicZoom: null as EpicZoomState | null,
    impactFlash: null as { x: number; y: number; progress: number; fireType: string } | null,
    // Expression states
    p1Expression: 'normal' as Expression,
    p2Expression: 'normal' as Expression,
    expressionTimer: 0,
    // Fire type per player for aura rendering
    p1FireType: 'none' as FireType,
    p2FireType: 'none' as FireType,
  });

  const [hudState, setHudState] = useState({
    p1Hp: gameData.players[1]?.hp ?? 100,
    p2Hp: gameData.players[2]?.hp ?? 100,
    p1Stamina: (gameData.players[1] as any)?.stamina ?? 100,
    p2Stamina: (gameData.players[2] as any)?.stamina ?? 100,
    staminaBlink: false,
  });
  const [powerDisplay, setPowerDisplay] = useState({ power: 0, visible: false, fireType: 'none' as FireType });
  const [introPlaying, setIntroPlaying] = useState(true);

  // Handle canvas resize to fill viewport
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const parent = canvas.parentElement;
      if (!parent) return;
      const parentW = parent.clientWidth;
      const parentH = parent.clientHeight - 60;
      const scaleX = parentW / CANVAS_WIDTH;
      const scaleY = parentH / CANVAS_HEIGHT;
      stateRef.current.canvasScale = Math.min(scaleX, scaleY);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Socket events
  useEffect(() => {
    const socket = socketManager.getSocket();
    if (!socket) return;

    const onArrowFlight = (data: any) => {
      const s = stateRef.current;
      s.arrowIdCounter++;
      const newArrow: FlyingArrow = {
        id: `arrow_${s.arrowIdCounter}`,
        trajectory: data.trajectory,
        index: 0,
        fireType: data.fireType || 'none',
        hitData: data,
        pendingDestroys: data.destroyedObjects || [],
        shooterNum: data.shooterNum || 0,
        destroyEvents: data.destroyEvents || [],
        damageEvents: data.damageEvents || [],
        potionHitEvents: data.potionHitEvents || [],
        itemHitEvents: data.itemHitEvents || [],
        processedDestroyFrames: new Set(),
        processedDamageFrames: new Set(),
        processedPotionFrames: new Set(),
        processedItemFrames: new Set(),
        completed: false,
      };
      s.flyingArrows.push(newArrow);

      // Set fire type aura for the shooter
      if (data.shooterNum === 1) s.p1FireType = data.fireType || 'none';
      if (data.shooterNum === 2) s.p2FireType = data.fireType || 'none';
    };

    const onStateUpdate = (data: any) => {
      const s = stateRef.current;
      if (data.players) {
        s.players = data.players;
        setHudState(prev => ({
          ...prev,
          p1Hp: data.players[1].hp,
          p2Hp: data.players[2].hp,
          p1Stamina: data.players[1].stamina,
          p2Stamina: data.players[2].stamina,
        }));
      }
      if (data.destructibles) {
        const pendingIds = new Set(s.flyingArrows.flatMap(a => a.destroyEvents.map(e => e.id)));
        const preserved = s.destructibles.filter((d: any) => pendingIds.has(d.id) && !data.destructibles.find((nd: any) => nd.id === d.id));
        s.destructibles = [...JSON.parse(JSON.stringify(data.destructibles)), ...preserved];
      }
      if (data.potions) {
        const pendingIds = new Set(s.flyingArrows.flatMap(a => a.potionHitEvents.map(e => e.id)));
        const preserved = s.potions.filter((p: any) => pendingIds.has(p.id) && !data.potions.find((np: any) => np.id === p.id));
        s.potions = [...data.potions, ...preserved];
      }
      if (data.skyItems) {
        const pendingIds = new Set(s.flyingArrows.flatMap(a => a.itemHitEvents.map(e => e.id)));
        const preserved = s.skyItems.filter((i: any) => pendingIds.has(i.id) && !data.skyItems.find((ni: any) => ni.id === i.id));
        s.skyItems = [...data.skyItems, ...preserved];
      }
    };

    const onNotEnoughStamina = () => {
      stateRef.current.staminaBlink = 2;
      setHudState(prev => ({ ...prev, staminaBlink: true }));
      setTimeout(() => setHudState(prev => ({ ...prev, staminaBlink: false })), 1500);
    };

    socket.on('arrowFlight', onArrowFlight);
    socket.on('stateUpdate', onStateUpdate);
    socket.on('notEnoughStamina', onNotEnoughStamina);
    return () => {
      socket.off('arrowFlight', onArrowFlight);
      socket.off('stateUpdate', onStateUpdate);
      socket.off('notEnoughStamina', onNotEnoughStamina);
    };
  }, [playerNumber]);

  // Mouse handlers — slingshot aiming (always available, no turn check)
  const getCanvasPos = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { cx: 0, cy: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      cx: (e.clientX - rect.left) * (CANVAS_WIDTH / rect.width),
      cy: (e.clientY - rect.top) * (CANVAS_HEIGHT / rect.height),
    };
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;

    // Skip intro on click
    if (s.introCinematic && s.introCinematic.active) {
      s.introCinematic.done = true;
      s.introCinematic.active = false;
      setIntroPlaying(false);
      return;
    }

    const { cx, cy } = getCanvasPos(e);
    const p = s.players[playerNumber];
    if (!p) return;
    const shoulderY = p.y - 40;
    const dist = Math.sqrt((cx - p.x) ** 2 + (cy - shoulderY) ** 2);
    if (dist < AIM_CLICK_RADIUS) {
      s.isDragging = true;
      s.dragStartX = cx;
      s.dragStartY = cy;
    }
  }, [playerNumber, getCanvasPos]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const { cx, cy } = getCanvasPos(e);
    stateRef.current.mouseX = cx;
    stateRef.current.mouseY = cy;
  }, [getCanvasPos]);

  const handleMouseUp = useCallback(() => {
    const s = stateRef.current;
    if (!s.isDragging) return;
    s.isDragging = false;

    const p = s.players[playerNumber];
    if (!p) return;
    const sx = p.x, sy = p.y - 40;
    const dx = s.mouseX - sx;
    const dy = s.mouseY - sy;
    const dragDist = Math.sqrt(dx * dx + dy * dy);
    if (dragDist < 15) return;

    const shootAngle = Math.atan2(-dy, -dx);
    const power = MIN_POWER + (Math.min(dragDist, MAX_DRAG) / MAX_DRAG) * (MAX_POWER - MIN_POWER);

    const socket = socketManager.getSocket();
    if (!socket) return;
    socket.emit('shoot', { angle: shootAngle, power, fireType: s.fireType });
    // Reset fire type to normal after each shot
    s.fireType = 'none';
    s.fireTypeIndex = 0;
    setPowerDisplay({ power: 0, visible: false, fireType: 'none' });
  }, [playerNumber]);

  // Space for fire type cycling
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        const s = stateRef.current;
        if (s.introCinematic && s.introCinematic.active) return;
        s.fireTypeIndex = (s.fireTypeIndex + 1) % FIRE_CYCLE.length;
        s.fireType = FIRE_CYCLE[s.fireTypeIndex];
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Game loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let animId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const s = stateRef.current;
      s.time += dt;

      // ===== INTRO CINEMATIC =====
      if (s.introCinematic && s.introCinematic.active) {
        updateIntroCinematic(s.introCinematic, dt);
        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        drawIntroCinematic(ctx, s.introCinematic, s.time);
        if (s.introCinematic.done) {
          setIntroPlaying(false);
        }
        animId = requestAnimationFrame(loop);
        return;
      }

      // Power display during drag
      if (s.isDragging) {
        const p = s.players[playerNumber];
        if (p) {
          const dx = s.mouseX - p.x;
          const dy = s.mouseY - (p.y - 40);
          const dist = Math.sqrt(dx * dx + dy * dy);
          const pwr = Math.min(dist, MAX_DRAG) / MAX_DRAG;
          setPowerDisplay({ power: pwr, visible: true, fireType: s.fireType });
        }
      } else {
        setPowerDisplay(prev => prev.visible ? { power: 0, visible: false, fireType: s.fireType } : prev);
      }

      // Stamina blink countdown
      if (s.staminaBlink > 0) { s.staminaBlink -= dt; }

      // Screen shake decay
      if (s.screenShake > 0) { s.screenShake = Math.max(0, s.screenShake - dt * 15); }

      // Expression timer
      if (s.expressionTimer > 0) {
        s.expressionTimer -= dt;
        if (s.expressionTimer <= 0) {
          s.p1Expression = 'normal';
          s.p2Expression = 'normal';
        }
      }

      // Update epic zoom
      if (s.epicZoom && s.epicZoom.active) {
        updateEpicZoom(s.epicZoom, dt);
      }

      // Update impact flash
      if (s.impactFlash) {
        s.impactFlash.progress += dt * 2.5;
        if (s.impactFlash.progress > 1) s.impactFlash = null;
      }

      // Item age update + slow falling
      const groundThreshold = (s.players[playerNumber]?.y ?? 900) - 20;
      for (const item of s.skyItems) {
        if (item.timeLeft !== undefined) {
          item.timeLeft -= dt;
          item.blinking = item.timeLeft < 15;
        }
        // Slow fall — items drift downward
        item.y = (item.y || 0) + 18 * dt;
      }
      s.skyItems = s.skyItems.filter((item: any) =>
        (item.timeLeft === undefined || item.timeLeft > 0) && item.y < groundThreshold
      );

      // Potions also fall slowly
      for (const pot of s.potions) {
        pot.y = (pot.y || 0) + 15 * dt;
      }
      s.potions = s.potions.filter((pot: any) => pot.y < groundThreshold);

      // ===== MULTI-ARROW FLIGHT SYSTEM =====
      for (let ai = s.flyingArrows.length - 1; ai >= 0; ai--) {
        const arrow = s.flyingArrows[ai];
        if (arrow.completed) continue;

        // Slow down arrow for last frames if epic zoom is active
        const arrowSpeed = (s.epicZoom && s.epicZoom.active && s.epicZoom.phase === 'hold') ? 0.3 : 1;
        arrow.index += arrowSpeed;

        const currentFrame = Math.floor(arrow.index);

        // Process destroy events at exact frames (balloons pop, boxes/glass break)
        for (const dEvent of arrow.destroyEvents) {
          if (currentFrame >= dEvent.frameIndex && !arrow.processedDestroyFrames.has(dEvent.frameIndex)) {
            arrow.processedDestroyFrames.add(dEvent.frameIndex);
            const pType = dEvent.type === 'box' ? 'wood' : dEvent.type === 'glass' ? 'glass' : 'balloon';
            s.particles.emit(dEvent.x, dEvent.y, pType, dEvent.type === 'balloon' ? 20 : 15);
            // Remove from local destructibles
            s.destructibles = s.destructibles.filter((d: any) => d.id !== dEvent.id);
            if (dEvent.type === 'balloon') {
              s.screenShake = Math.max(s.screenShake, 2);
            }
          }
        }

        // Process damage events at exact frames (cracks appear)
        for (const dmgEvent of arrow.damageEvents) {
          if (currentFrame >= dmgEvent.frameIndex && !arrow.processedDamageFrames.has(dmgEvent.frameIndex)) {
            arrow.processedDamageFrames.add(dmgEvent.frameIndex);
            // Update HP on local destructible for visual cracking
            const localObj = s.destructibles.find((d: any) => d.id === dmgEvent.id);
            if (localObj) {
              localObj.hp = dmgEvent.newHp;
            }
            // Small impact particles
            s.particles.emit(dmgEvent.x, dmgEvent.y, 'impact', 5);
            s.screenShake = Math.max(s.screenShake, 1.5);
          }
        }

        // Process potion hit events at exact frames (pierce through)
        for (const pEvent of arrow.potionHitEvents) {
          if (currentFrame >= pEvent.frameIndex && !arrow.processedPotionFrames.has(pEvent.frameIndex)) {
            arrow.processedPotionFrames.add(pEvent.frameIndex);
            s.particles.emit(pEvent.x, pEvent.y, 'potion', 18);
            s.potions = s.potions.filter((p: any) => p.id !== pEvent.id);
            s.hitMessage = '⚡ +30 Stamina!';
            s.hitMessageTimer = 2;
          }
        }

       // Process item hit events at exact frames (pierce through)
        for (const iEvent of arrow.itemHitEvents) {
          if (currentFrame >= iEvent.frameIndex && !arrow.processedItemFrames.has(iEvent.frameIndex)) {
            arrow.processedItemFrames.add(iEvent.frameIndex);
            // Find the effect corresponding to this item if server sent it
            const hd = arrow.hitData;
            let effect = null;
            if (hd.itemEffects && hd.itemEffects.length > 0) {
              // Not exact matching by ID (server didn't send ID in effect), but we can just use the first available effect
              effect = hd.itemEffects.shift();
            }

            const particleType = effect && effect.category === 'powerup' ? 'powerup' : 'debuff';
            s.particles.emit(iEvent.x, iEvent.y, particleType, 22);
            s.skyItems = s.skyItems.filter((i: any) => i.id !== iEvent.id);
            
            if (effect) {
              s.hitMessage = effect.label;
              s.hitMessageTimer = 2.5;
              s.screenShake = effect.category === 'debuff' ? 4 : 2;
            }
          }
        }

        // Arrow completed its trajectory
        if (arrow.index >= arrow.trajectory.length) {
          arrow.completed = true;
          const lastPt = arrow.trajectory[arrow.trajectory.length - 1];
          const hd = arrow.hitData;
          const ft = arrow.fireType;

          if (hd) {
            if (hd.hitPlayer) {
              const hitType = ft === 'green' ? 'green_hit' : ft === 'blue' ? 'blue_hit' : ft === 'fire' ? 'fire_hit' : 'impact';
              s.particles.emit(lastPt.x, lastPt.y, hitType, ft !== 'none' ? 25 : 10);
              s.hitMessage = `💥 -${hd.damage} HP!`;
              s.hitMessageTimer = 2;
              s.screenShake = Math.min(8, 3 + hd.damage * 0.1);

              // Epic zoom for fire-type hits
              if (ft !== 'none') {
                s.epicZoom = createEpicZoom(lastPt.x, lastPt.y, ft, arrow.shooterNum);
                s.impactFlash = { x: lastPt.x, y: lastPt.y, progress: 0, fireType: ft };
              }

              // Smirk expression on shooter
              if (arrow.shooterNum === 1) s.p1Expression = 'smirk';
              else if (arrow.shooterNum === 2) s.p2Expression = 'smirk';
              s.expressionTimer = 3;
            }
            // If arrow hit nothing else and landed on ground
            if (!hd.hitPlayer && lastPt) {
              s.particles.emit(lastPt.x, lastPt.y, 'impact', 5);
            }
          }

          // Reset fire type aura after arrow lands
          if (arrow.shooterNum === 1) s.p1FireType = 'none';
          if (arrow.shooterNum === 2) s.p2FireType = 'none';
        }
      }

      // Clean up completed arrows after a short delay (for trail rendering)
      s.flyingArrows = s.flyingArrows.filter(a => !a.completed || a.index < a.trajectory.length + 30);

      if (s.hitMessageTimer > 0) { s.hitMessageTimer -= dt; if (s.hitMessageTimer <= 0) s.hitMessage = ''; }
      s.particles.update(dt);

      // === RENDER ===
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      ctx.save();

      // Screen shake
      if (s.screenShake > 0) {
        applyScreenShake(ctx, s.screenShake, s.time);
      }

      // Epic zoom transform
      if (s.epicZoom && s.epicZoom.active) {
        applyEpicZoom(ctx, s.epicZoom, CANVAS_WIDTH, CANVAS_HEIGHT);
      }

      drawBackground(ctx, s.time);
      drawGround(ctx, gameData.levelData.ground);
      if (gameData.levelData.platforms) drawPlatforms(ctx, gameData.levelData.platforms);

      // Fans
      if (gameData.levelData.fans) {
        for (const fan of gameData.levelData.fans) drawFan(ctx, fan, s.time);
      }

      // Destructibles
      for (const obj of s.destructibles) drawDestructible(ctx, obj, s.time);

      // Potions
      for (const pot of s.potions) drawPotion(ctx, pot.x, pot.y, s.time);

      // Sky Items
      for (const item of s.skyItems) drawSkyItem(ctx, item, s.time);

      // Always show aim circle for current player (real-time - always active)
      const myPlayer = s.players[playerNumber];
      if (myPlayer) drawAimCircle(ctx, myPlayer.x, myPlayer.y, s.time, s.isDragging);

      // Stickmen with fire type auras
      const p1 = s.players[1];
      const p2 = s.players[2];

      if (p1) {
        const isAiming1 = s.isDragging && playerNumber === 1;
        let aim1: number | null = null;
        if (isAiming1) aim1 = Math.atan2(-(s.mouseY - (p1.y - 40)), -(s.mouseX - p1.x));
        // Show fire aura: either from current fire type selection (if this player) or from flying arrow
        const ft1 = playerNumber === 1 ? s.fireType : s.p1FireType;
        drawStickman(ctx, p1.x, p1.y, PLAYER_COLORS[1].main, PLAYER_COLORS[1].glow, aim1, true, ft1, s.time, s.p1Expression);
      }
      if (p2) {
        const isAiming2 = s.isDragging && playerNumber === 2;
        let aim2: number | null = null;
        if (isAiming2) aim2 = Math.atan2(-(s.mouseY - (p2.y - 40)), -(s.mouseX - p2.x));
        const ft2 = playerNumber === 2 ? s.fireType : s.p2FireType;
        drawStickman(ctx, p2.x, p2.y, PLAYER_COLORS[2].main, PLAYER_COLORS[2].glow, aim2, false, ft2, s.time, s.p2Expression);
      }

      // Drag line + trajectory preview
      if (s.isDragging) {
        const myP = s.players[playerNumber];
        if (myP) {
          const sx = myP.x, sy = myP.y - 40;
          drawDragLine(ctx, sx, sy, s.mouseX, s.mouseY, s.fireType);

          const dx = s.mouseX - sx;
          const dy = s.mouseY - sy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const power = MIN_POWER + (Math.min(dist, MAX_DRAG) / MAX_DRAG) * (MAX_POWER - MIN_POWER);
          const shootAngle = Math.atan2(-dy, -dx);
          const vx = Math.cos(shootAngle) * power;
          const vy = Math.sin(shootAngle) * power;
          drawTrajectoryPreview(ctx, sx, sy, vx, vy, gameData.levelData, CANVAS_WIDTH / 2, s.fireType);
        }
      }

      // All arrows in flight
      for (const arrow of s.flyingArrows) {
        const frameIdx = Math.floor(arrow.index);
        if (frameIdx < arrow.trajectory.length) {
          const pt = arrow.trajectory[frameIdx];
          drawArrowTrail(ctx, arrow.trajectory, frameIdx, arrow.fireType);
          drawFlyingArrow(ctx, pt.x, pt.y, pt.angle, arrow.fireType, s.time);
        }
      }

      // Impact flash
      if (s.impactFlash) {
        drawImpactFlash(ctx, s.impactFlash.x, s.impactFlash.y, s.impactFlash.progress, s.impactFlash.fireType);
      }

      s.particles.draw(ctx);

      // Danger vignette for low HP
      const myHp = s.players[playerNumber]?.hp ?? 100;
      drawDangerVignette(ctx, myHp, s.time);

      ctx.restore();

      // Hit message (outside transforms so it stays stable)
      if (s.hitMessage) {
        ctx.save();
        ctx.font = 'bold 28px Inter, sans-serif';
        ctx.textAlign = 'center';
        let msgColor = 'rgba(255,100,100,';
        let shadowColor = 'rgba(255,0,0,0.5)';
        if (s.hitMessage.includes('Stamina') && s.hitMessage.includes('+')) {
          msgColor = 'rgba(0,255,150,';
          shadowColor = 'rgba(0,255,100,0.5)';
        } else if (s.hitMessage.includes('⚔️') || s.hitMessage.includes('🛡️') || s.hitMessage.includes('❤️') || s.hitMessage.includes('⚡')) {
          msgColor = 'rgba(255,215,0,';
          shadowColor = 'rgba(255,200,0,0.5)';
        } else if (s.hitMessage.includes('☠️') || s.hitMessage.includes('💀') || s.hitMessage.includes('🌑')) {
          msgColor = 'rgba(155,48,255,';
          shadowColor = 'rgba(155,0,255,0.5)';
        }
        ctx.fillStyle = `${msgColor}${Math.min(1, s.hitMessageTimer)})`;
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = 15;
        ctx.fillText(s.hitMessage, CANVAS_WIDTH / 2, 80);
        ctx.restore();
      }

      // Fire type indicator
      if (s.fireType !== 'none') {
        const cfg = FIRE_CONFIG[s.fireType];
        ctx.save();
        ctx.font = 'bold 16px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = cfg.color;
        ctx.shadowColor = cfg.glowColor;
        ctx.shadowBlur = 20;
        ctx.fillText(cfg.name, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 50);
        ctx.restore();
      }

      // Active effects indicator
      {
        const myP = s.players[playerNumber];
        if (myP && myP.effects) {
          const effectNames: string[] = [];
          if (myP.effects.doubleShot) effectNames.push('⚔️ 2x Damage');
          if (myP.effects.shield) effectNames.push('🛡️ Shield');
          if (myP.effects.heavyGravity) effectNames.push('🌑 Heavy Gravity');
          if (effectNames.length > 0) {
            ctx.save();
            ctx.font = 'bold 14px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(255,255,200,0.8)';
            ctx.shadowColor = 'rgba(255,200,0,0.4)';
            ctx.shadowBlur = 10;
            ctx.fillText(`Active: ${effectNames.join(' | ')}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 30);
            ctx.restore();
          }
        }
      }

      // Controls hint
      ctx.save();
      ctx.font = '13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillText('Click & drag to aim · Release to shoot · SPACE to cycle fire type', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 12);
      ctx.restore();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [gameData, playerNumber]);

  return (
    <div className="game-container">
      {!introPlaying && (
        <HUD
          player1Hp={hudState.p1Hp}
          player2Hp={hudState.p2Hp}
          player1Stamina={hudState.p1Stamina}
          player2Stamina={hudState.p2Stamina}
          playerNumber={playerNumber}
          levelName={LEVEL_NAMES[gameData.level] || 'Unknown'}
          staminaBlink={hudState.staminaBlink}
        />
      )}
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="game-canvas"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      {!introPlaying && (
        <PowerBar power={powerDisplay.power} visible={powerDisplay.visible} fireType={powerDisplay.fireType} />
      )}
    </div>
  );
}
