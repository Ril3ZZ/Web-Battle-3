import React, { useState, useCallback, useEffect } from 'react';
import { UnitType, GameState, Unit, Side } from './types';
import { UNIT_TEMPLATES, UPGRADES, CANVAS_WIDTH, CANVAS_HEIGHT } from './constants';
import { BattleCanvas } from './components/BattleCanvas';
import { Sword, Crosshair, Shield, Zap, Heart, Trophy, Skull, Play, Users, Coins, Repeat } from 'lucide-react';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(3);
  const [money, setMoney] = useState(25);
  const [units, setUnits] = useState<Unit[]>([]);
  const [selectedUnitType, setSelectedUnitType] = useState<UnitType>(UnitType.SOLDIER);
  const [playerUpgrades, setPlayerUpgrades] = useState<string[]>([]);
  const [offeredUpgrades, setOfferedUpgrades] = useState<typeof UPGRADES[number][]>([]);

  // Sound effects stub (browser policy requires interaction)
  const playSound = (type: 'start' | 'place' | 'win' | 'lose') => {
    // In a real app, use Audio API here.
  };

  const generateLevel = useCallback((lvl: number, currentUpgrades: string[]) => {
    const newUnits: Unit[] = [];
    const difficulty = lvl * 15; // points value for enemies
    
    // Simple enemy generation logic
    let remainingBudget = difficulty;
    
    // 1 Boss every 5 levels
    if (lvl % 5 === 0) {
       newUnits.push({
        id: `enemy_boss_${lvl}`,
        type: UnitType.ENEMY_BOSS,
        side: Side.ENEMY,
        x: 100,
        y: CANVAS_HEIGHT / 2,
        stats: { ...UNIT_TEMPLATES[UnitType.ENEMY_BOSS], hp: UNIT_TEMPLATES[UnitType.ENEMY_BOSS].hp + (lvl * 50) },
        cooldown: 0,
        targetId: null,
        isDead: false
      });
      remainingBudget -= 100;
    }

    while (remainingBudget > 0) {
      const yPos = Math.random() * (CANVAS_HEIGHT - 100) + 50;
      const xPos = Math.random() * 300 + 50;
      
      // Randomly spawn ranged or melee enemies
      const type = Math.random() > 0.7 ? UnitType.RANGER : UnitType.SOLDIER; 
      const template = UNIT_TEMPLATES[type];
      
      // Enemy Scaling
      const stats = { ...template, hp: template.hp + (lvl * 2), damage: template.damage + Math.floor(lvl/2) };

      newUnits.push({
        id: `enemy_${Math.random()}`,
        type: UnitType.ENEMY_MINION, // Visual override handled in canvas, keeping stats separate logic
        side: Side.ENEMY,
        x: xPos,
        y: yPos,
        stats: { ...stats, color: '#ef4444' }, // Force red color
        cooldown: 0,
        targetId: null,
        isDead: false
      });
      remainingBudget -= 10;
    }
    
    // Keep player units that survived? No, full reset each round for roguelike placement puzzle feel.
    // Or keep them? Let's keep survivor units but reset position to deployment zone to allow re-arranging.
    // For this revamp, let's clear board to encourage new spending strategies.
    
    return newUnits;
  }, []);

  const startGame = (heroType: UnitType) => {
    setLevel(1);
    setLives(3);
    setMoney(25);
    setPlayerUpgrades([]);
    setUnits([{
      id: 'hero',
      type: heroType,
      side: Side.PLAYER,
      x: 800,
      y: CANVAS_HEIGHT / 2,
      stats: UNIT_TEMPLATES[heroType],
      cooldown: 0,
      targetId: null,
      isDead: false
    }]);
    
    // Add initial enemies
    const enemies = generateLevel(1, []);
    setUnits(prev => [...prev, ...enemies]);
    
    setGameState(GameState.PLANNING);
    playSound('start');
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (gameState !== GameState.PLANNING) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    // Check Deployment Zone (Right side 40%)
    if (x < CANVAS_WIDTH * 0.6) return;

    const template = UNIT_TEMPLATES[selectedUnitType];
    if (money >= template.cost) {
      setMoney(m => m - template.cost);
      
      // Apply Upgrades to new unit
      const stats = { ...template };
      if (playerUpgrades.includes('vitality')) stats.hp = Math.floor(stats.hp * 1.25); stats.maxHp = stats.hp;

      const newUnit: Unit = {
        id: `u_${Date.now()}`,
        type: selectedUnitType,
        side: Side.PLAYER,
        x,
        y,
        stats,
        cooldown: 0,
        targetId: null,
        isDead: false
      };
      setUnits(prev => [...prev, newUnit]);
      playSound('place');
    }
  };

  const startBattle = () => {
    setGameState(GameState.BATTLE);
  };

  const onBattleEnd = useCallback((winner: Side) => {
    if (winner === Side.PLAYER) {
      playSound('win');
      setGameState(GameState.VICTORY);
      setTimeout(() => {
        // Prepare Upgrade Screen
        const randomUpgrades = [...UPGRADES]
            .filter(u => !playerUpgrades.includes(u.id)) // Don't show owned unique ones (logic can vary)
            .sort(() => 0.5 - Math.random())
            .slice(0, 3);
        
        if (randomUpgrades.length > 0) {
            setOfferedUpgrades(randomUpgrades);
            setGameState(GameState.UPGRADE);
        } else {
            advanceLevel();
        }
      }, 1500);
    } else {
      playSound('lose');
      setLives(l => l - 1);
      if (lives - 1 <= 0) {
        setGameState(GameState.DEFEAT);
      } else {
        // Retry Level
        setGameState(GameState.PLANNING);
        // Reset Units (Revive hero, remove enemies, keep purchased units?)
        // Simplification: Soft reset - Remove dead, heal living, respawn enemies
        resetRound(false);
      }
    }
  }, [lives, playerUpgrades]);

  const advanceLevel = () => {
    setLevel(l => l + 1);
    
    // Income Logic
    let income = 25 + (level * 10);
    if (playerUpgrades.includes('economy')) income = Math.floor(income * 1.3);
    setMoney(m => m + income);

    resetRound(true);
    setGameState(GameState.PLANNING);
  };

  const resetRound = (newLevel: boolean) => {
    setUnits(prev => {
        // Keep Player units
        const survivors = prev.filter(u => u.side === Side.PLAYER && (!u.isDead || u.type.includes('HERO')));
        
        // Heal survivors & Revive Hero
        survivors.forEach(u => {
            u.isDead = false;
            u.stats.hp = u.stats.maxHp;
            // Reset positions nicely
            u.x = CANVAS_WIDTH * 0.8 + (Math.random() * 100 - 50);
            u.y = CANVAS_HEIGHT / 2 + (Math.random() * 400 - 200);
        });

        // Generate Enemies
        const enemies = generateLevel(newLevel ? level + 1 : level, playerUpgrades);
        return [...survivors, ...enemies];
    });
  };

  const selectUpgrade = (upgradeId: string) => {
    setPlayerUpgrades(prev => [...prev, upgradeId]);
    advanceLevel();
  };

  const UnitButton = ({ type }: { type: UnitType }) => {
    const stats = UNIT_TEMPLATES[type];
    const isSelected = selectedUnitType === type;
    const canAfford = money >= stats.cost;

    let Icon = Sword;
    if (type === UnitType.RANGER) Icon = Crosshair;
    if (type === UnitType.TANK) Icon = Shield;
    if (type === UnitType.MAGE) Icon = Zap;

    return (
      <button 
        onClick={() => setSelectedUnitType(type)}
        className={`relative flex flex-col items-center p-3 rounded-lg border-2 transition-all duration-200 
          ${isSelected ? 'border-blue-500 bg-blue-900/40 scale-105' : 'border-neutral-700 bg-neutral-800 hover:border-neutral-500'}
          ${!canAfford ? 'opacity-50 grayscale' : ''}
        `}
      >
        <div className="p-2 rounded-full mb-1" style={{ backgroundColor: stats.color }}>
            <Icon size={20} className="text-white" />
        </div>
        <span className="text-xs font-bold text-neutral-300 font-display">{type}</span>
        <span className="text-xs text-yellow-500 font-mono mt-1">${stats.cost}</span>
        {isSelected && <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full animate-ping" />}
      </button>
    );
  };

  return (
    <div className="w-full h-screen bg-neutral-950 flex flex-col items-center justify-center text-white overflow-hidden relative">
      
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-neutral-800/20 via-neutral-950 to-neutral-950 -z-10 pointer-events-none" />

      {/* Header UI */}
      {gameState !== GameState.MENU && (
        <div className="absolute top-4 left-0 right-0 px-8 flex justify-between items-center z-10 max-w-6xl mx-auto w-full">
            <div className="flex gap-6 bg-neutral-900/80 backdrop-blur-md p-4 rounded-xl border border-neutral-800 shadow-lg">
                <div className="flex items-center gap-2">
                    <Heart className="text-red-500 fill-red-500" />
                    <span className="text-2xl font-display font-bold">{lives}</span>
                </div>
                <div className="w-px bg-neutral-700 h-8" />
                <div className="flex items-center gap-2">
                    <Coins className="text-yellow-400" />
                    <span className="text-2xl font-mono text-yellow-400">${money}</span>
                </div>
                <div className="w-px bg-neutral-700 h-8" />
                <div className="flex items-center gap-2">
                    <Trophy className="text-purple-400" />
                    <span className="text-xl font-display text-purple-200">LVL {level}</span>
                </div>
            </div>

            {gameState === GameState.PLANNING && (
                <button 
                    onClick={startBattle}
                    className="bg-green-600 hover:bg-green-500 text-white px-8 py-3 rounded-xl font-display font-bold text-xl shadow-[0_0_20px_rgba(34,197,94,0.4)] hover:shadow-[0_0_30px_rgba(34,197,94,0.6)] transition-all flex items-center gap-2 animate-pulse"
                >
                    <Play fill="currentColor" /> BATTLE START
                </button>
            )}
        </div>
      )}

      {/* Game Canvas Container */}
      <div className="relative w-full max-w-6xl aspect-[5/3] my-4" onClick={handleCanvasClick}>
        <BattleCanvas 
            gameState={gameState} 
            units={units} 
            setUnits={setUnits} 
            onBattleEnd={onBattleEnd}
            playerUpgrades={playerUpgrades}
        />
        
        {/* Game Over / Victory Overlays */}
        {(gameState === GameState.VICTORY || gameState === GameState.DEFEAT) && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm z-20">
                <h1 className={`text-6xl font-display font-bold mb-4 ${gameState === GameState.VICTORY ? 'text-green-500' : 'text-red-500'}`}>
                    {gameState === GameState.VICTORY ? 'SECTOR CLEARED' : 'CRITICAL FAILURE'}
                </h1>
                {gameState === GameState.DEFEAT && (
                    <button onClick={() => setGameState(GameState.MENU)} className="mt-8 px-6 py-3 bg-white text-black font-bold rounded hover:scale-105 transition">
                        RETURN TO BASE
                    </button>
                )}
            </div>
        )}

        {/* Upgrade Selection Overlay */}
        {gameState === GameState.UPGRADE && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md z-30">
                <h2 className="text-3xl font-display text-yellow-400 mb-8">SYSTEM UPGRADE AVAILABLE</h2>
                <div className="flex gap-6">
                    {offeredUpgrades.map(u => (
                        <button 
                            key={u.id}
                            onClick={() => selectUpgrade(u.id)}
                            className="w-64 bg-neutral-800 border-2 border-neutral-600 hover:border-yellow-400 p-6 rounded-xl flex flex-col items-center gap-4 transition-all hover:-translate-y-2 group"
                        >
                            <div className="p-4 bg-neutral-900 rounded-full group-hover:bg-yellow-400/20 transition-colors">
                                {u.icon === 'heart' && <Heart className="text-red-400" size={32} />}
                                {u.icon === 'sword' && <Sword className="text-blue-400" size={32} />}
                                {u.icon === 'zap' && <Zap className="text-yellow-400" size={32} />}
                                {u.icon === 'coins' && <Coins className="text-green-400" size={32} />}
                                {u.icon === 'droplet' && <Skull className="text-purple-400" size={32} />}
                                {u.icon === 'bomb' && <Trophy className="text-orange-400" size={32} />}
                            </div>
                            <h3 className="text-xl font-bold">{u.name}</h3>
                            <p className="text-neutral-400 text-center text-sm">{u.description}</p>
                        </button>
                    ))}
                </div>
            </div>
        )}
      </div>

      {/* Unit Selection Footer */}
      {gameState === GameState.PLANNING && (
        <div className="w-full max-w-6xl bg-neutral-900/90 border-t border-neutral-800 p-4 flex justify-center gap-4 animate-slide-up backdrop-blur-lg rounded-t-xl">
             <UnitButton type={UnitType.SOLDIER} />
             <UnitButton type={UnitType.RANGER} />
             <UnitButton type={UnitType.TANK} />
             <UnitButton type={UnitType.MAGE} />
        </div>
      )}

      {/* Main Menu */}
      {gameState === GameState.MENU && (
        <div className="absolute inset-0 bg-neutral-950 z-50 flex flex-col items-center justify-center">
            <h1 className="text-8xl font-display font-black text-transparent bg-clip-text bg-gradient-to-br from-blue-400 to-purple-600 mb-2">
                NEON TACTICS
            </h1>
            <p className="text-2xl text-neutral-400 tracking-widest mb-12 font-light">CYBER FATE</p>
            
            <div className="flex gap-8">
                <button 
                    onClick={() => startGame(UnitType.HERO_BLADE)}
                    className="w-64 h-80 bg-neutral-900 border border-neutral-800 hover:border-blue-500 rounded-2xl p-6 flex flex-col items-center justify-between transition-all hover:scale-105 group"
                >
                    <div className="w-32 h-32 rounded-full bg-blue-500/10 flex items-center justify-center group-hover:bg-blue-500/30 transition-colors">
                        <Sword size={64} className="text-blue-500" />
                    </div>
                    <div className="text-center">
                        <h3 className="text-2xl font-bold text-white mb-2">Blade Master</h3>
                        <p className="text-neutral-500 text-sm">High Health, Melee Cleave attacks.</p>
                    </div>
                    <span className="text-blue-400 font-mono text-sm opacity-0 group-hover:opacity-100 transition-opacity">SELECT &gt;</span>
                </button>

                <button 
                    onClick={() => startGame(UnitType.HERO_GUN)}
                    className="w-64 h-80 bg-neutral-900 border border-neutral-800 hover:border-red-500 rounded-2xl p-6 flex flex-col items-center justify-between transition-all hover:scale-105 group"
                >
                    <div className="w-32 h-32 rounded-full bg-red-500/10 flex items-center justify-center group-hover:bg-red-500/30 transition-colors">
                        <Crosshair size={64} className="text-red-500" />
                    </div>
                    <div className="text-center">
                        <h3 className="text-2xl font-bold text-white mb-2">Cyber Gunner</h3>
                        <p className="text-neutral-500 text-sm">Extreme Range, High Single-Target Damage.</p>
                    </div>
                    <span className="text-red-400 font-mono text-sm opacity-0 group-hover:opacity-100 transition-opacity">SELECT &gt;</span>
                </button>
            </div>
        </div>
      )}
    </div>
  );
};

export default App;
