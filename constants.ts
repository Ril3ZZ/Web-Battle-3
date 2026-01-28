import { UnitType, UnitStats } from './types';

export const CANVAS_WIDTH = 1000;
export const CANVAS_HEIGHT = 600;

export const UNIT_TEMPLATES: Record<UnitType, UnitStats> = {
  [UnitType.SOLDIER]: {
    hp: 40, maxHp: 40, damage: 8, range: 25, speed: 2.5, attackSpeed: 40, cost: 10, color: '#3b82f6', radius: 10
  },
  [UnitType.RANGER]: {
    hp: 25, maxHp: 25, damage: 12, range: 180, speed: 2, attackSpeed: 50, cost: 15, color: '#10b981', radius: 8
  },
  [UnitType.TANK]: {
    hp: 100, maxHp: 100, damage: 5, range: 25, speed: 1.5, attackSpeed: 60, cost: 25, color: '#6366f1', radius: 14
  },
  [UnitType.MAGE]: {
    hp: 30, maxHp: 30, damage: 20, range: 150, speed: 1.8, attackSpeed: 90, cost: 35, color: '#a855f7', radius: 9
  },
  [UnitType.HERO_BLADE]: {
    hp: 250, maxHp: 250, damage: 25, range: 35, speed: 3, attackSpeed: 30, cost: 0, color: '#f59e0b', radius: 16
  },
  [UnitType.HERO_GUN]: {
    hp: 180, maxHp: 180, damage: 35, range: 220, speed: 2.5, attackSpeed: 35, cost: 0, color: '#f43f5e', radius: 14
  },
  [UnitType.ENEMY_MINION]: {
    hp: 30, maxHp: 30, damage: 5, range: 25, speed: 2, attackSpeed: 45, cost: 0, color: '#ef4444', radius: 10
  },
  [UnitType.ENEMY_BOSS]: {
    hp: 500, maxHp: 500, damage: 20, range: 40, speed: 1.5, attackSpeed: 60, cost: 0, color: '#b91c1c', radius: 25
  }
};

export const UPGRADES = [
  { id: 'vitality', name: 'Cybernetic Hearts', description: 'All units gain +25% HP', rarity: 'COMMON', icon: 'heart' },
  { id: 'sharpen', name: 'Plasma Edges', description: 'Melee units deal +30% Damage', rarity: 'COMMON', icon: 'sword' },
  { id: 'haste', name: 'Overclocked Servos', description: 'Attack speed increased by 20%', rarity: 'RARE', icon: 'zap' },
  { id: 'economy', name: 'Crypto Mining', description: 'Gain +30% more budget per level', rarity: 'RARE', icon: 'coins' },
  { id: 'lifesteal', name: 'Vampiric Nanobots', description: 'Units heal for 20% of damage dealt', rarity: 'LEGENDARY', icon: 'droplet' },
  { id: 'explosion', name: 'Death Protocol', description: 'Units explode on death dealing 30 DMG', rarity: 'LEGENDARY', icon: 'bomb' },
] as const;
