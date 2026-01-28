export enum UnitType {
  SOLDIER = 'SOLDIER', // Basic melee
  RANGER = 'RANGER',   // Fast fire, low dmg
  TANK = 'TANK',       // High HP, slow
  MAGE = 'MAGE',       // AOE Splash
  HERO_BLADE = 'HERO_BLADE', // Player Hero (Melee)
  HERO_GUN = 'HERO_GUN',     // Player Hero (Ranged)
  ENEMY_MINION = 'ENEMY_MINION',
  ENEMY_BOSS = 'ENEMY_BOSS'
}

export enum Side {
  PLAYER = 'PLAYER',
  ENEMY = 'ENEMY'
}

export enum GameState {
  MENU = 'MENU',
  PLANNING = 'PLANNING',
  BATTLE = 'BATTLE',
  VICTORY = 'VICTORY',
  DEFEAT = 'DEFEAT',
  UPGRADE = 'UPGRADE'
}

export interface UnitStats {
  hp: number;
  maxHp: number;
  damage: number;
  range: number; // Attack range
  speed: number; // Movement speed
  attackSpeed: number; // Cooldown in frames
  cost: number;
  color: string;
  radius: number;
}

export interface Unit {
  id: string;
  type: UnitType;
  side: Side;
  x: number;
  y: number;
  stats: UnitStats;
  cooldown: number;
  targetId: string | null;
  isDead: boolean;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  targetId: string;
  damage: number;
  speed: number;
  color: string;
  isAOE: boolean;
  side: Side;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

export interface Upgrade {
  id: string;
  name: string;
  description: string;
  rarity: 'COMMON' | 'RARE' | 'LEGENDARY';
  icon: string;
}
