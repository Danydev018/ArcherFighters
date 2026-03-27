export const CANVAS_WIDTH = 2200;
export const CANVAS_HEIGHT = 1100;
export const GRAVITY = 300;
export const MAX_POWER = 900;
export const MIN_POWER = 200;
export const AIM_CIRCLE_RADIUS = 220;
export const MAX_DRAG = 260;
export const AIM_CLICK_RADIUS = 900;

export type FireType = 'none' | 'fire' | 'blue' | 'green';

export const FIRE_CONFIG: Record<FireType, {
  gravityMult: number; damageMult: number; staminaCost: number;
  color: string; glowColor: string; name: string;
  auraColors: string[];
  auraRadius: number; auraParticles: number; auraShadowBlur: number;
  bowShadowBlur: number; bowParticles: number;
  auraScale: number; screenGlow: number;
  energyBolts: number; groundShatter: boolean;
  waveRings: number; bodyGlow: number;
}> = {
  none:  { gravityMult: 1.0, damageMult: 1.0, staminaCost: 20, color: '', glowColor: '', name: 'Normal', auraColors: [], auraRadius: 0, auraParticles: 0, auraShadowBlur: 0, bowShadowBlur: 0, bowParticles: 0, auraScale: 1.0, screenGlow: 0, energyBolts: 0, groundShatter: false, waveRings: 0, bodyGlow: 0 },
  fire:  { gravityMult: 0.7, damageMult: 1.5, staminaCost: 40, color: '#FF6B00', glowColor: 'rgba(255,107,0,0.6)', name: '🔥 Fire', auraColors: ['#FF6B00', '#FF9900', '#FFCC00'], auraRadius: 70, auraParticles: 14, auraShadowBlur: 22, bowShadowBlur: 22, bowParticles: 7, auraScale: 1.08, screenGlow: 0.02, energyBolts: 0, groundShatter: false, waveRings: 1, bodyGlow: 10 },
  blue:  { gravityMult: 0.45, damageMult: 2.0, staminaCost: 60, color: '#00AAFF', glowColor: 'rgba(0,170,255,0.6)', name: '💎 Blue Fire', auraColors: ['#0088FF', '#00BBFF', '#88DDFF'], auraRadius: 110, auraParticles: 24, auraShadowBlur: 38, bowShadowBlur: 35, bowParticles: 12, auraScale: 1.15, screenGlow: 0.04, energyBolts: 4, groundShatter: false, waveRings: 2, bodyGlow: 20 },
  green: { gravityMult: 0.25, damageMult: 2.5, staminaCost: 80, color: '#00FF66', glowColor: 'rgba(0,255,102,0.6)', name: '☢️ Green Fire', auraColors: ['#00CC44', '#00FF66', '#88FFAA'], auraRadius: 160, auraParticles: 38, auraShadowBlur: 60, bowShadowBlur: 55, bowParticles: 20, auraScale: 1.25, screenGlow: 0.07, energyBolts: 8, groundShatter: true, waveRings: 4, bodyGlow: 35 },
};

export const FIRE_CYCLE: FireType[] = ['none', 'fire', 'blue', 'green'];

export const PLAYER_COLORS = {
  1: { main: '#4E9AF1', dark: '#2D6BBF', glow: 'rgba(78,154,241,0.4)' },
  2: { main: '#F14E4E', dark: '#BF2D2D', glow: 'rgba(241,78,78,0.4)' },
} as const;

export const MAX_STAMINA = 100;

export type ItemCategory = 'powerup' | 'debuff';

export interface SkyItemVisual {
  icon: string;
  color: string;
  glowColor: string;
  bgGradient: [string, string];
}

export const ITEM_VISUALS: Record<string, SkyItemVisual> = {
  doubleShot:    { icon: '⚔️', color: '#FFD700', glowColor: 'rgba(255,215,0,0.6)',   bgGradient: ['rgba(255,215,0,0.3)', 'rgba(255,165,0,0.1)'] },
  shield:        { icon: '🛡️', color: '#00FFFF', glowColor: 'rgba(0,255,255,0.6)',   bgGradient: ['rgba(0,255,255,0.3)', 'rgba(0,200,200,0.1)'] },
  staminaBoost:  { icon: '⚡',  color: '#00FF66', glowColor: 'rgba(0,255,102,0.6)',   bgGradient: ['rgba(0,255,102,0.3)', 'rgba(0,200,80,0.1)'] },
  heal:          { icon: '❤️', color: '#FF69B4', glowColor: 'rgba(255,105,180,0.6)', bgGradient: ['rgba(255,105,180,0.3)', 'rgba(255,80,150,0.1)'] },
  poison:        { icon: '☠️', color: '#9B30FF', glowColor: 'rgba(155,48,255,0.6)',  bgGradient: ['rgba(155,48,255,0.3)', 'rgba(100,0,200,0.1)'] },
  staminaDrain:  { icon: '💀',  color: '#8B0000', glowColor: 'rgba(139,0,0,0.6)',     bgGradient: ['rgba(139,0,0,0.3)', 'rgba(100,0,0,0.1)'] },
  heavyGravity:  { icon: '🌑',  color: '#666666', glowColor: 'rgba(100,100,100,0.6)', bgGradient: ['rgba(100,100,100,0.3)', 'rgba(60,60,60,0.1)'] },
};

// Challenger phrases for intro cinematic (Spanish)
export const CHALLENGER_PHRASES = [
  '¡Prepárate para caer!',
  '¡Ni las manzanas se me escapan!',
  '¡Tu turno de sufrir!',
  '¡Nadie me gana con el arco!',
  '¡Tiembla ante mi puntería!',
  '¡Vas a necesitar más que suerte!',
  '¡Mi flecha nunca falla!',
  '¡Esto será rápido!',
];
