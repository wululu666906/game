export type GamePhase = 'title' | 'playing' | 'paused' | 'shop' | 'victory' | 'gameover';

export type UpgradeId = 'blade' | 'engine' | 'tires' | 'turbo' | 'salter';

export type UpgradeLevels = Record<UpgradeId, number>;

export interface UpgradeConfig {
  id: UpgradeId;
  name: string;
  tagline: string;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  effectPerLevel: (level: number) => string;
}

export interface TruckStats {
  bladeWidth: number;
  maxSpeed: number;
  acceleration: number;
  reverseSpeed: number;
  turnRate: number;
  driftGrip: number;
  driftControl: number;
  comboWindow: number;
  boostMax: number;
  boostSpeedMult: number;
  boostDrainRate: number;
  boostDriftFillRate: number;
  coinMultiplier: number;
  deepSnowResist: number;
  pickupRadius: number;
}

export interface RoadRect {
  x: number;
  z: number;
  w: number;
  d: number;
  name: string;
}

export interface BuildingFootprint {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rotation: number;
  kind: 'clocktower' | 'garage' | 'chalet' | 'bakery' | 'lodge';
  wallColor: number;
  roofColor: number;
  label?: string;
}

export interface IcePatch {
  x: number;
  z: number;
  rx: number;
  rz: number;
}

export interface BonusProp {
  id: string;
  kind: 'snowman' | 'cocoa';
  x: number;
  z: number;
  active: boolean;
  respawnTimer: number;
  knockVx: number;
  knockVz: number;
  knockTimer: number;
}

export interface SnowTile {
  index: number;
  x: number;
  z: number;
  /** 0 = cleared, 1 = fresh powder, 2 = deep packed drift */
  depth: number;
  initialDepth: number;
  /** Smooth 0..1 visual height for rendering squash transition */
  visualHeight: number;
}

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  drift: boolean;
  boost: boolean;
}

export interface TruckState {
  x: number;
  z: number;
  heading: number;
  vx: number;
  vz: number;
  speed: number;
  forwardSpeed: number;
  lateralSpeed: number;
  steerAngle: number;
  wheelSpin: number;
  isDrifting: boolean;
  isBoosting: boolean;
  onIce: boolean;
  boost: number;
  bodyRoll: number;
  bodyPitch: number;
  squash: number;
  inGarageZone: boolean;
}

export interface ComboState {
  active: boolean;
  multiplier: number;
  points: number;
  tilesInCombo: number;
  timer: number;
  maxTimer: number;
  bestMultiplier: number;
  totalBanked: number;
}

export interface ShiftConfig {
  shiftNumber: number;
  title: string;
  subtitle: string;
  targetPercent: number;
  durationSeconds: number;
  deepDriftRatio: number;
  bonusPayout: number;
}

export interface FloatingEvent {
  id: number;
  text: string;
  tone: 'coin' | 'combo' | 'bonus' | 'shift';
}

export interface SimEventBatch {
  tilesCleared: number;
  deepTilesCleared: number;
  coinsEarned: number;
  comboLevelUp: number;
  comboBankedAmount: number;
  snowmanBonked: boolean;
  cocoaCollected: boolean;
  heavyImpact: boolean;
  shiftCompleted: boolean;
  shiftFailed: boolean;
  sprayWorldX: number;
  sprayWorldZ: number;
  sprayDirX: number;
  sprayDirZ: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  shiftNumber: number;
  shiftTitle: string;
  clearPercent: number;
  targetPercent: number;
  timeRemaining: number;
  coins: number;
  totalCoinsEarned: number;
  speedKmh: number;
  boostRatio: number;
  isDrifting: boolean;
  isBoosting: boolean;
  onIce: boolean;
  inGarageZone: boolean;
  comboActive: boolean;
  comboMultiplier: number;
  comboPoints: number;
  comboTimerRatio: number;
  bestCombo: number;
  snowmenBonked: number;
  tilesClearedTotal: number;
  upgrades: UpgradeLevels;
  affordableUpgrades: number;
  muted: boolean;
  lastBankedCoins: number;
  shiftBonusPayout: number;
  clearTimeSeconds: number;
}
