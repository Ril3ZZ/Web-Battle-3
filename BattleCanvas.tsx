import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Unit, Projectile, Particle, GameState, Side, UnitType } from '../types';
import { UNIT_TEMPLATES, CANVAS_WIDTH, CANVAS_HEIGHT } from '../constants';

interface BattleCanvasProps {
  gameState: GameState;
  units: Unit[];
  setUnits: React.Dispatch<React.SetStateAction<Unit[]>>;
  onBattleEnd: (winner: Side) => void;
  playerUpgrades: string[];
}

export const BattleCanvas: React.FC<BattleCanvasProps> = ({ 
  gameState, 
  units, 
  setUnits, 
  onBattleEnd,
  playerUpgrades 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const projectilesRef = useRef<Projectile[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const animationFrameId = useRef<number>();
  const unitsRef = useRef<Unit[]>(units); // Ref for loop access without dependency stale closures

  // Sync props to ref
  useEffect(() => {
    unitsRef.current = units;
  }, [units]);

  const createParticles = (x: number, y: number, color: string, count: number) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        id: Math.random().toString(),
        x,
        y,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 5,
        life: 30 + Math.random() * 20,
        color,
        size: Math.random() * 3 + 1
      });
    }
  };

  const update = useCallback(() => {
    if (gameState !== GameState.BATTLE) return;

    const currentUnits = [...unitsRef.current];
    const projectiles = projectilesRef.current;
    
    // Check win condition
    const playerAlive = currentUnits.some(u => u.side === Side.PLAYER && !u.isDead);
    const enemyAlive = currentUnits.some(u => u.side === Side.ENEMY && !u.isDead);

    if (!playerAlive && !enemyAlive) {
      onBattleEnd(Side.ENEMY); // Draw favors house
      return;
    } else if (!playerAlive) {
      onBattleEnd(Side.ENEMY);
      return;
    } else if (!enemyAlive) {
      onBattleEnd(Side.PLAYER);
      return;
    }

    // Update Units
    currentUnits.forEach(unit => {
      if (unit.isDead) return;

      // Find target
      let target: Unit | null = null;
      let minDst = Infinity;

      currentUnits.forEach(other => {
        if (other.side !== unit.side && !other.isDead) {
          const dst = Math.hypot(other.x - unit.x, other.y - unit.y);
          if (dst < minDst) {
            minDst = dst;
            target = other;
          }
        }
      });

      if (target) {
        const angle = Math.atan2(target.y - unit.y, target.x - unit.x);
        
        // Move if out of range
        if (minDst > unit.stats.range) {
          unit.x += Math.cos(angle) * unit.stats.speed;
          unit.y += Math.sin(angle) * unit.stats.speed;
          
          // Keep in bounds
          unit.x = Math.max(10, Math.min(CANVAS_WIDTH - 10, unit.x));
          unit.y = Math.max(10, Math.min(CANVAS_HEIGHT - 10, unit.y));
        } else {
          // Attack
          if (unit.cooldown <= 0) {
            unit.cooldown = unit.stats.attackSpeed;
            
            // Apply Haste Upgrade logic if relevant
            if (unit.side === Side.PLAYER && playerUpgrades.includes('haste')) {
               unit.cooldown *= 0.8;
            }

            if (unit.stats.range > 50) {
              // Ranged Attack (Projectile)
              const isAOE = unit.type === UnitType.MAGE;
              projectiles.push({
                id: Math.random().toString(),
                x: unit.x,
                y: unit.y,
                targetId: target.id,
                damage: unit.stats.damage,
                speed: 8,
                color: unit.stats.color,
                isAOE: isAOE,
                side: unit.side
              });
            } else {
              // Melee Attack (Instant)
              let dmg = unit.stats.damage;
              if (unit.side === Side.PLAYER && playerUpgrades.includes('sharpen') && 
                 (unit.type === UnitType.SOLDIER || unit.type === UnitType.HERO_BLADE || unit.type === UnitType.TANK)) {
                dmg *= 1.3;
              }

              target.stats.hp -= dmg;
              
              // Lifesteal
              if (unit.side === Side.PLAYER && playerUpgrades.includes('lifesteal')) {
                unit.stats.hp = Math.min(unit.stats.maxHp, unit.stats.hp + (dmg * 0.2));
              }

              createParticles((unit.x + target.x)/2, (unit.y + target.y)/2, '#fff', 3);
            }
          }
        }
      }

      if (unit.cooldown > 0) unit.cooldown--;
    });

    // Update Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      const target = currentUnits.find(u => u.id === p.targetId);
      
      if (!target || target.isDead) {
        projectiles.splice(i, 1);
        continue;
      }

      const angle = Math.atan2(target.y - p.y, target.x - p.x);
      p.x += Math.cos(angle) * p.speed;
      p.y += Math.sin(angle) * p.speed;

      const dist = Math.hypot(target.x - p.x, target.y - p.y);
      if (dist < 10) {
        // Hit
        if (p.isAOE) {
          currentUnits.forEach(u => {
            if (u.side !== p.side && !u.isDead && Math.hypot(u.x - p.x, u.y - p.y) < 60) {
              u.stats.hp -= p.damage;
            }
          });
          createParticles(p.x, p.y, '#ff00ff', 10); // AOE Visual
        } else {
          target.stats.hp -= p.damage;
          createParticles(p.x, p.y, p.color, 5);
        }
        projectiles.splice(i, 1);
      }
    }

    // Cleanup Dead Units
    currentUnits.forEach(unit => {
        if (unit.stats.hp <= 0 && !unit.isDead) {
            unit.isDead = true;
            createParticles(unit.x, unit.y, unit.stats.color, 15);
            // Death Protocol Upgrade
            if (unit.side === Side.PLAYER && playerUpgrades.includes('explosion')) {
                currentUnits.forEach(nearby => {
                    if (nearby.side === Side.ENEMY && !nearby.isDead && Math.hypot(nearby.x - unit.x, nearby.y - unit.y) < 80) {
                        nearby.stats.hp -= 30;
                        createParticles(nearby.x, nearby.y, '#FFA500', 8);
                    }
                });
            }
        }
    });

    // Update Ref and State
    unitsRef.current = currentUnits;
    setUnits(currentUnits); // Trigger react update occasionally if needed, but here we mostly rely on ref for loop
  }, [gameState, onBattleEnd, setUnits, playerUpgrades]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Grid Background
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1;
    for (let i = 0; i < CANVAS_WIDTH; i += 50) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, CANVAS_HEIGHT); ctx.stroke();
    }
    for (let i = 0; i < CANVAS_HEIGHT; i += 50) {
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(CANVAS_WIDTH, i); ctx.stroke();
    }

    // Draw Placement Zone (if planning)
    if (gameState === GameState.PLANNING) {
      ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
      ctx.fillRect(CANVAS_WIDTH * 0.6, 0, CANVAS_WIDTH * 0.4, CANVAS_HEIGHT);
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.3)';
      ctx.lineWidth = 2;
      ctx.strokeRect(CANVAS_WIDTH * 0.6, 0, CANVAS_WIDTH * 0.4, CANVAS_HEIGHT);
      
      ctx.fillStyle = 'rgba(59, 130, 246, 0.8)';
      ctx.font = '20px Orbitron';
      ctx.fillText("DEPLOYMENT ZONE", CANVAS_WIDTH * 0.7, 40);
    }

    // Draw Units
    unitsRef.current.forEach(unit => {
      if (unit.isDead) return;

      ctx.save();
      // Glow effect
      ctx.shadowBlur = 10;
      ctx.shadowColor = unit.stats.color;
      
      // Body
      ctx.fillStyle = unit.stats.color;
      ctx.beginPath();
      
      // Differentiate shapes
      if (unit.type === UnitType.TANK || unit.type === UnitType.ENEMY_BOSS) {
         ctx.fillRect(unit.x - unit.stats.radius, unit.y - unit.stats.radius, unit.stats.radius*2, unit.stats.radius*2);
      } else if (unit.type === UnitType.RANGER || unit.type === UnitType.MAGE) {
         ctx.moveTo(unit.x, unit.y - unit.stats.radius);
         ctx.lineTo(unit.x + unit.stats.radius, unit.y + unit.stats.radius);
         ctx.lineTo(unit.x - unit.stats.radius, unit.y + unit.stats.radius);
         ctx.fill();
      } else {
         ctx.arc(unit.x, unit.y, unit.stats.radius, 0, Math.PI * 2);
         ctx.fill();
      }
      ctx.shadowBlur = 0;

      // HP Bar
      const hpPct = Math.max(0, unit.stats.hp / unit.stats.maxHp);
      ctx.fillStyle = '#333';
      ctx.fillRect(unit.x - 15, unit.y - 25, 30, 5);
      ctx.fillStyle = hpPct > 0.5 ? '#22c55e' : '#ef4444';
      ctx.fillRect(unit.x - 15, unit.y - 25, 30 * hpPct, 5);

      ctx.restore();
    });

    // Draw Projectiles
    projectilesRef.current.forEach(p => {
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.isAOE ? 6 : 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Draw Particles
    for (let i = particlesRef.current.length - 1; i >= 0; i--) {
      const p = particlesRef.current[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      
      ctx.globalAlpha = p.life / 30;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
      
      if (p.life <= 0) particlesRef.current.splice(i, 1);
    }
    ctx.globalAlpha = 1;

  }, [gameState]);

  // Main Loop
  useEffect(() => {
    const loop = () => {
      update();
      draw();
      animationFrameId.current = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(animationFrameId.current!);
  }, [update, draw]);

  return (
    <canvas 
      ref={canvasRef} 
      width={CANVAS_WIDTH} 
      height={CANVAS_HEIGHT}
      className="w-full h-full object-contain bg-neutral-900 shadow-2xl rounded-lg border border-neutral-800"
    />
  );
};
