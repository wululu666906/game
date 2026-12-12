import type { TruckStats, UpgradeConfig, UpgradeId, UpgradeLevels } from './types';

export const STORAGE_KEY_SAVE = 'pinefall_plow_save_v1';

export const DEFAULT_UPGRADES: UpgradeLevels = {
  blade: 1,
  engine: 1,
  tires: 1,
  turbo: 1,
  salter: 1,
};

export const UPGRADE_CONFIGS: UpgradeConfig[] = [
  {
    id: 'blade',
    name: 'Steel Plow Blade',
    tagline: 'Widens your 3D blade and slices deep drifts cleaner',
    maxLevel: 5,
    baseCost: 75,
    costMultiplier: 1.75,
    effectPerLevel: (lvl) => `${(2.8 + (lvl - 1) * 0.65).toFixed(1)}m sweep width`,
  },
  {
    id: 'engine',
    name: 'Alpine V8 Engine',
    tagline: 'Higher top speed, stronger torque, faster drift recovery',
    maxLevel: 5,
    baseCost: 90,
    costMultiplier: 1.8,
    effectPerLevel: (lvl) => `${Math.round((15.5 + (lvl - 1) * 2.1) * 3.6)} km/h top speed`,
  },
  {
    id: 'tires',
    name: 'Studded Drift Tires',
    tagline: 'Smoother snow-drifting, longer combo timer, better ice grip',
    maxLevel: 5,
    baseCost: 85,
    costMultiplier: 1.75,
    effectPerLevel: (lvl) => `${(2.8 + (lvl - 1) * 0.45).toFixed(1)}s combo hold`,
  },
  {
    id: 'turbo',
    name: 'Twin Turbo Exhaust',
    tagline: 'Stronger boost surge and faster drift-to-boost charging',
    maxLevel: 5,
    baseCost: 100,
    costMultiplier: 1.85,
    effectPerLevel: (lvl) => `+${Math.round((0.42 + (lvl - 1) * 0.1) * 100)}% turbo surge`,
  },
  {
    id: 'salter',
    name: 'Golden Salter Rig',
    tagline: 'More coins per cleared tile and wider cocoa pickup reach',
    maxLevel: 5,
    baseCost: 110,
    costMultiplier: 1.9,
    effectPerLevel: (lvl) => `${Math.round((1 + (lvl - 1) * 0.35) * 100)}% coin yield`,
  },
];

export function getUpgradeCost(id: UpgradeId, currentLevel: number): number {
  const cfg = UPGRADE_CONFIGS.find((u) => u.id === id);
  if (!cfg) return 99999;
  if (currentLevel >= cfg.maxLevel) return 0;
  return Math.round((cfg.baseCost * Math.pow(cfg.costMultiplier, currentLevel - 1)) / 5) * 5;
}

export function canAffordUpgrade(id: UpgradeId, levels: UpgradeLevels, coins: number): boolean {
  const cfg = UPGRADE_CONFIGS.find((u) => u.id === id);
  if (!cfg) return false;
  const lvl = levels[id] ?? 1;
  if (lvl >= cfg.maxLevel) return false;
  return coins >= getUpgradeCost(id, lvl);
}

export function countAffordableUpgrades(levels: UpgradeLevels, coins: number): number {
  let count = 0;
  for (const cfg of UPGRADE_CONFIGS) {
    if (canAffordUpgrade(cfg.id, levels, coins)) {
      count += 1;
    }
  }
  return count;
}

export function applyUpgradePurchase(
  id: UpgradeId,
  levels: UpgradeLevels,
  coins: number
): { purchased: boolean; nextLevels: UpgradeLevels; nextCoins: number; cost: number } {
  const cfg = UPGRADE_CONFIGS.find((u) => u.id === id);
  if (!cfg) {
    return { purchased: false, nextLevels: levels, nextCoins: coins, cost: 0 };
  }
  const currentLevel = levels[id] ?? 1;
  if (currentLevel >= cfg.maxLevel) {
    return { purchased: false, nextLevels: levels, nextCoins: coins, cost: 0 };
  }
  const cost = getUpgradeCost(id, currentLevel);
  if (coins < cost) {
    return { purchased: false, nextLevels: levels, nextCoins: coins, cost };
  }
  return {
    purchased: true,
    nextLevels: { ...levels, [id]: currentLevel + 1 },
    nextCoins: coins - cost,
    cost,
  };
}

export function getTruckStats(levels: UpgradeLevels): TruckStats {
  const blade = Math.max(1, levels.blade ?? 1) - 1;
  const engine = Math.max(1, levels.engine ?? 1) - 1;
  const tires = Math.max(1, levels.tires ?? 1) - 1;
  const turbo = Math.max(1, levels.turbo ?? 1) - 1;
  const salter = Math.max(1, levels.salter ?? 1) - 1;

  return {
    bladeWidth: 2.8 + blade * 0.65,
    maxSpeed: 15.5 + engine * 2.1,
    acceleration: 24 + engine * 4.0,
    reverseSpeed: 7.5 + engine * 0.9,
    turnRate: 2.75 + tires * 0.22,
    driftGrip: 2.15 + tires * 0.28,
    driftControl: 1.15 + tires * 0.14,
    comboWindow: 2.8 + tires * 0.45,
    boostMax: 100 + turbo * 20,
    boostSpeedMult: 1.42 + turbo * 0.1,
    boostDrainRate: Math.max(20, 36 - turbo * 3),
    boostDriftFillRate: 28 + turbo * 8 + tires * 4,
    coinMultiplier: 1 + salter * 0.35,
    deepSnowResist: Math.min(0.92, 0.35 + blade * 0.12 + engine * 0.08),
    pickupRadius: 2.5 + salter * 0.55,
  };
}

export interface PersistedProgress {
  coins: number;
  upgrades: UpgradeLevels;
  highestShift: number;
  bestCombo: number;
}

export function loadProgress(): PersistedProgress {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { coins: 0, upgrades: { ...DEFAULT_UPGRADES }, highestShift: 1, bestCombo: 1 };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY_SAVE);
    if (!raw) {
      return { coins: 0, upgrades: { ...DEFAULT_UPGRADES }, highestShift: 1, bestCombo: 1 };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    const upgrades: UpgradeLevels = { ...DEFAULT_UPGRADES };
    if (parsed.upgrades) {
      for (const cfg of UPGRADE_CONFIGS) {
        const val = Number(parsed.upgrades[cfg.id]);
        if (Number.isFinite(val)) {
          upgrades[cfg.id] = Math.max(1, Math.min(cfg.maxLevel, Math.round(val)));
        }
      }
    }
    return {
      coins: Math.max(0, Math.round(Number(parsed.coins) || 0)),
      upgrades,
      highestShift: Math.max(1, Math.round(Number(parsed.highestShift) || 1)),
      bestCombo: Math.max(1, Math.round(Number(parsed.bestCombo) || 1)),
    };
  } catch {
    return { coins: 0, upgrades: { ...DEFAULT_UPGRADES }, highestShift: 1, bestCombo: 1 };
  }
}

export function saveProgress(progress: PersistedProgress): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY_SAVE, JSON.stringify(progress));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
