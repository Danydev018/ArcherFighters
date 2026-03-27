const STAMINA_COST = { none: 20, fire: 40, blue: 60, green: 80 };
const MAX_STAMINA = 100;
const POTION_STAMINA = 30;
const STAMINA_REGEN_RATE = 5; // Faster regen for real-time combat
const STAMINA_REGEN_INTERVAL = 2500; // ms between regen ticks (faster)
const ITEM_LIFETIME = 90;
const ITEM_BLINK_START = 15;
const MAX_SKY_ITEMS = 12;
const ITEM_SPAWN_INTERVAL = 3000; // ms between item spawn attempts (was 6000)
const POTION_SPAWN_INTERVAL = 4000; // ms between potion spawn attempts (was 8000)

const ITEM_TYPES = {
  doubleShot:    { category: 'powerup', label: '⚔️ Double Damage!',     effect: 'doubleShot' },
  shield:        { category: 'powerup', label: '🛡️ Shield Active!',     effect: 'shield' },
  staminaBoost:  { category: 'powerup', label: '⚡ +50 Stamina!',       effect: 'staminaBoost' },
  heal:          { category: 'powerup', label: '❤️ +25 HP!',            effect: 'heal' },
  poison:        { category: 'debuff',  label: '☠️ Poisoned! -15 HP',   effect: 'poison' },
  staminaDrain:  { category: 'debuff',  label: '💀 -30 Stamina!',       effect: 'staminaDrain' },
  heavyGravity:  { category: 'debuff',  label: '🌑 Heavy Gravity!',     effect: 'heavyGravity' },
};

const POWERUP_KEYS = ['doubleShot', 'shield', 'staminaBoost', 'heal'];
const DEBUFF_KEYS = ['poison', 'staminaDrain', 'heavyGravity'];

class GameState {
  constructor(player1Id, player2Id, level, levelIndex) {
    this.players = {
      1: { id: player1Id, x: level.player1.x, y: level.player1.y, hp: 100, stamina: MAX_STAMINA, effects: {} },
      2: { id: player2Id, x: level.player2.x, y: level.player2.y, hp: 100, stamina: MAX_STAMINA, effects: {} },
    };
    this.level = level;
    this.levelIndex = levelIndex;
    this.destructibles = JSON.parse(JSON.stringify(level.destructibles));
    this.potions = [];
    this.potionIdCounter = 0;
    this.skyItems = [];
    this.itemIdCounter = 0;
    this.gameStartTime = Date.now();
    this.intervals = [];
  }

  getPlayerNumber(socketId) {
    if (this.players[1].id === socketId) return 1;
    if (this.players[2].id === socketId) return 2;
    return null;
  }

  // Real-time: only check stamina, no turn or shooting restrictions
  canShoot(playerNum, fireType) {
    const cost = STAMINA_COST[fireType] || STAMINA_COST.none;
    return this.players[playerNum].stamina >= cost;
  }

  deductStamina(playerNum, fireType) {
    const cost = STAMINA_COST[fireType] || STAMINA_COST.none;
    this.players[playerNum].stamina = Math.max(0, this.players[playerNum].stamina - cost);
  }

  addStamina(playerNum, amount) {
    this.players[playerNum].stamina = Math.min(MAX_STAMINA, this.players[playerNum].stamina + amount);
  }

  regenStamina() {
    this.players[1].stamina = Math.min(MAX_STAMINA, this.players[1].stamina + STAMINA_REGEN_RATE);
    this.players[2].stamina = Math.min(MAX_STAMINA, this.players[2].stamina + STAMINA_REGEN_RATE);
  }

  // --- Potions ---
  shouldSpawnPotion() {
    return Math.random() < 0.70; // increased from 0.50
  }

  spawnPotion() {
    this.potionIdCounter++;
    const startY = 100 + Math.random() * 300;
    const pot = {
      id: `pot_${this.potionIdCounter}`,
      x: 200 + Math.random() * 1800,
      y: startY,
      startY: startY,
      active: true,
      spawnTime: Date.now(),
    };
    this.potions.push(pot);
    return pot;
  }

  removePotion(potionId) {
    this.potions = this.potions.filter(p => p.id !== potionId);
  }

  // --- Sky Items (PowerUps & Debuffs) ---
  shouldSpawnItem() {
    if (this.skyItems.length >= MAX_SKY_ITEMS) return false;
    return Math.random() < 0.85; // increased from 0.65
  }

  spawnItem() {
    if (this.skyItems.length >= MAX_SKY_ITEMS) return null;
    this.itemIdCounter++;
    const isPowerup = Math.random() < 0.70;
    const pool = isPowerup ? POWERUP_KEYS : DEBUFF_KEYS;
    const typeKey = pool[Math.floor(Math.random() * pool.length)];
    const itemDef = ITEM_TYPES[typeKey];

    const item = {
      id: `item_${this.itemIdCounter}`,
      type: typeKey,
      category: itemDef.category,
      label: itemDef.label,
      x: 100 + Math.random() * 2000,
      y: 35 + Math.random() * 200,
      startY: 0, // will be set below
      active: true,
      spawnTime: Date.now(),
      lifetime: ITEM_LIFETIME,
    };
    item.startY = item.y;
    this.skyItems.push(item);
    return item;
  }

  expireItems() {
    const now = Date.now();
    const groundY = Math.min(this.players[1].y, this.players[2].y) - 20;
    const ITEM_FALL_SPEED = 18; // px/sec
    const POTION_FALL_SPEED = 15; // px/sec

    // Update sky item positions (falling)
    for (const item of this.skyItems) {
      const age = (now - item.spawnTime) / 1000;
      item.y = item.startY !== undefined ? item.startY + age * ITEM_FALL_SPEED : item.y;
    }
    this.skyItems = this.skyItems.filter(item => {
      const age = (now - item.spawnTime) / 1000;
      return age < item.lifetime && item.y < groundY;
    });

    // Update potion positions (falling)
    for (const pot of this.potions) {
      if (pot.spawnTime) {
        const age = (now - pot.spawnTime) / 1000;
        pot.y = pot.startY !== undefined ? pot.startY + age * POTION_FALL_SPEED : pot.y;
      }
    }
    this.potions = this.potions.filter(pot => pot.y < groundY);
  }

  getItemsWithAge() {
    const now = Date.now();
    return this.skyItems.map(item => ({
      ...item,
      age: (now - item.spawnTime) / 1000,
      blinking: ((now - item.spawnTime) / 1000) > (item.lifetime - ITEM_BLINK_START),
      timeLeft: item.lifetime - (now - item.spawnTime) / 1000,
    }));
  }

  removeItem(itemId) {
    this.skyItems = this.skyItems.filter(i => i.id !== itemId);
  }

  applyItemEffect(itemId, playerNum) {
    const item = this.skyItems.find(i => i.id === itemId);
    if (!item) return null;

    const p = this.players[playerNum];
    const result = { type: item.type, category: item.category, label: item.label };

    switch (item.type) {
      case 'doubleShot':
        p.effects.doubleShot = true;
        break;
      case 'shield':
        p.effects.shield = true;
        break;
      case 'staminaBoost':
        p.stamina = Math.min(MAX_STAMINA, p.stamina + 50);
        break;
      case 'heal':
        p.hp = Math.min(100, p.hp + 25);
        break;
      case 'poison':
        p.hp = Math.max(1, p.hp - 15);
        break;
      case 'staminaDrain':
        p.stamina = Math.max(0, p.stamina - 30);
        break;
      case 'heavyGravity':
        p.effects.heavyGravity = true;
        // Auto-clear after 10 seconds
        setTimeout(() => { delete p.effects.heavyGravity; }, 10000);
        break;
    }

    this.removeItem(itemId);
    return result;
  }

  applyDamage(targetNum, rawDamage, shooterNum) {
    const target = this.players[targetNum];
    let finalDamage = rawDamage;

    const shooter = this.players[shooterNum];
    if (shooter && shooter.effects.doubleShot) {
      finalDamage = Math.round(finalDamage * 2);
      delete shooter.effects.doubleShot;
    }

    if (target.effects.shield) {
      finalDamage = Math.round(finalDamage * 0.5);
      delete target.effects.shield;
    }

    target.hp = Math.max(0, target.hp - finalDamage);
    return finalDamage;
  }

  checkWinner() {
    if (this.players[1].hp <= 0) return 2;
    if (this.players[2].hp <= 0) return 1;
    return null;
  }

  getPlayersData() {
    return {
      1: { x: this.players[1].x, y: this.players[1].y, hp: this.players[1].hp, stamina: this.players[1].stamina, effects: { ...this.players[1].effects } },
      2: { x: this.players[2].x, y: this.players[2].y, hp: this.players[2].hp, stamina: this.players[2].stamina, effects: { ...this.players[2].effects } },
    };
  }

  removeDestructible(id) {
    this.destructibles = this.destructibles.filter(d => d.id !== id);
  }

  clearIntervals() {
    for (const id of this.intervals) clearInterval(id);
    this.intervals = [];
  }
}

module.exports = { GameState, STAMINA_COST, MAX_STAMINA, POTION_STAMINA, STAMINA_REGEN_INTERVAL, ITEM_SPAWN_INTERVAL, POTION_SPAWN_INTERVAL, ITEM_TYPES, ITEM_LIFETIME, ITEM_BLINK_START, MAX_SKY_ITEMS };
