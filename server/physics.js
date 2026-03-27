const GRAVITY = 300;
const DT = 1 / 60;
const MAX_TIME = 10;
const GRACE_DISTANCE = 60;

const FIRE_CONFIG = {
  none:  { gravityMult: 1.0, damageMult: 1.0 },
  fire:  { gravityMult: 0.7, damageMult: 1.5 },
  blue:  { gravityMult: 0.45, damageMult: 2.0 },
  green: { gravityMult: 0.25, damageMult: 2.5 },
};

function simulateArrow(startX, startY, vx, vy, level, destructibles, players, potions, fireType = 'none', shooterNum = null, skyItems = []) {
  const trajectory = [];
  let x = startX;
  let y = startY;
  let time = 0;
  let hitPlayer = null;
  let damage = 0;
  const destroyedObjects = [];
  const destroyEvents = [];    // { id, frameIndex, x, y, type }
  const damageEvents = [];     // { id, newHp, frameIndex, x, y, type }
  const potionHitEvents = [];  // { id, frameIndex, x, y } - arrow pierces through
  const itemHitEvents = [];    // { id, frameIndex, x, y, type } - arrow pierces through
  let hitPosition = null;
  let totalDistance = 0;

  const hitPotionIds = new Set();
  const hitItemIds = new Set();

  const fireCfg = FIRE_CONFIG[fireType] || FIRE_CONFIG.none;
  const effectiveGravity = GRAVITY * fireCfg.gravityMult;

  while (time < MAX_TIME) {
    vy += effectiveGravity * DT;

    if (level.fans) {
      for (const fan of level.fans) {
        if (
          x >= fan.zoneX && x <= fan.zoneX + fan.zoneWidth &&
          y >= fan.zoneY && y <= fan.zoneY + fan.zoneHeight
        ) {
          const speed = Math.sqrt(vx * vx + vy * vy);
          const factor = fan.strength / (1 + speed * 0.003);
          vx += fan.dirX * factor * DT;
          vy += fan.dirY * factor * DT;
        }
      }
    }

    const prevX = x;
    const prevY = y;
    x += vx * DT;
    y += vy * DT;

    totalDistance += Math.sqrt((x - prevX) ** 2 + (y - prevY) ** 2);

    const angle = Math.atan2(vy, vx);
    trajectory.push({
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      angle: Math.round(angle * 100) / 100,
    });

    const frameIndex = trajectory.length - 1;

    // Ground collision
    for (const ground of level.ground) {
      if (x >= ground.x && x <= ground.x + ground.width && y >= ground.y && y <= ground.y + ground.height) {
        hitPosition = { x, y };
        return { trajectory, hitPlayer, damage, destroyedObjects, destroyEvents, damageEvents, potionHitEvents, itemHitEvents, hitPosition };
      }
    }

    // Platform collision
    if (level.platforms) {
      for (const plat of level.platforms) {
        if (x >= plat.x && x <= plat.x + plat.width && y >= plat.y && y <= plat.y + plat.height) {
          hitPosition = { x, y };
          return { trajectory, hitPlayer, damage, destroyedObjects, destroyEvents, damageEvents, potionHitEvents, itemHitEvents, hitPosition };
        }
      }
    }

    // Destructible collision
    for (const obj of destructibles) {
      if (destroyedObjects.includes(obj.id)) continue;
      if (x >= obj.x && x <= obj.x + obj.width && y >= obj.y && y <= obj.y + obj.height) {
        const objDmg = fireType === 'none' ? 15 : fireType === 'fire' ? 22 : fireType === 'blue' ? 30 : 40;
        obj.hp -= objDmg;
        
        if (obj.hp <= 0) {
          destroyedObjects.push(obj.id);
          destroyEvents.push({ id: obj.id, frameIndex, x, y, type: obj.type });
        } else {
          damageEvents.push({ id: obj.id, newHp: obj.hp, frameIndex, x: obj.x + obj.width / 2, y: obj.y + obj.height / 2, type: obj.type });
        }

        // Balloons: arrow pierces through
        if (obj.type === 'balloon') {
          continue;
        }
        // Box/Glass: arrow stops
        hitPosition = { x, y };
        return { trajectory, hitPlayer, damage, destroyedObjects, destroyEvents, damageEvents, potionHitEvents, itemHitEvents, hitPosition };
      }
    }

    // Potion collision — arrow PIERCES THROUGH, potion collected on contact
    if (potions) {
      for (const pot of potions) {
        if (!pot.active || hitPotionIds.has(pot.id)) continue;
        const px = pot.x - 12, py = pot.y - 16, pw = 24, ph = 32;
        if (x >= px && x <= px + pw && y >= py && y <= py + ph) {
          hitPotionIds.add(pot.id);
          potionHitEvents.push({ id: pot.id, frameIndex, x, y });
          // Arrow continues — don't return!
        }
      }
    }

    // Sky item collision — arrow PIERCES THROUGH, item collected on contact
    if (skyItems && skyItems.length > 0) {
      for (const item of skyItems) {
        if (!item.active || hitItemIds.has(item.id)) continue;
        const ix = item.x - 18, iy = item.y - 18, iw = 36, ih = 36;
        if (x >= ix && x <= ix + iw && y >= iy && y <= iy + ih) {
          hitItemIds.add(item.id);
          itemHitEvents.push({ id: item.id, frameIndex, x, y, type: item.type });
          // Arrow continues — don't return!
        }
      }
    }

    // Player collision — only after grace distance AND skip shooter
    if (totalDistance > GRACE_DISTANCE) {
      for (const [num, player] of Object.entries(players)) {
        const playerNum = parseInt(num);
        if (playerNum === shooterNum) continue;
        const px = player.x - 15;
        const py = player.y - 55;
        const pw = 30;
        const ph = 55;
        if (x >= px && x <= px + pw && y >= py && y <= py + ph) {
          hitPlayer = playerNum;
          const speed = Math.sqrt(vx * vx + vy * vy);
          const baseDamage = Math.round(15 + (speed / 800) * 15);
          damage = Math.round(Math.min(50, baseDamage * fireCfg.damageMult));
          hitPosition = { x, y };
          return { trajectory, hitPlayer, damage, destroyedObjects, destroyEvents, damageEvents, potionHitEvents, itemHitEvents, hitPosition };
        }
      }
    }

    if (x < -100 || x > 2400 || y > 1200) {
      return { trajectory, hitPlayer, damage, destroyedObjects, destroyEvents, damageEvents, potionHitEvents, itemHitEvents, hitPosition };
    }

    time += DT;
  }

  return { trajectory, hitPlayer, damage, destroyedObjects, destroyEvents, damageEvents, potionHitEvents, itemHitEvents, hitPosition };
}

module.exports = { simulateArrow, GRAVITY, FIRE_CONFIG };
