import type {
  BonusProp,
  BuildingFootprint,
  IcePatch,
  RoadRect,
  ShiftConfig,
  SnowTile,
} from './types';

export const WORLD_HALF_EXTENT = 44;
export const SNOW_TILE_SIZE = 2.0;

/**
 * Garage shop trigger zone right in front of the Plow Garage on South-West Main Street.
 */
export const GARAGE_ZONE = {
  x: -16,
  z: 20.5,
  radius: 5.8,
};

/**
 * Spawn position on wide Main Street facing East toward the central Clock Tower Plaza.
 * Guaranteed clear open road >= 10m wide with snow directly ahead.
 */
export const TRUCK_SPAWN = {
  x: -18,
  z: 0,
  heading: Math.PI / 2, // +X direction (East toward Clock Tower)
};

/**
 * Connected alpine village street network.
 * Every street is 10–14m wide so drifting feels generous and joyous.
 */
export const ROAD_RECTS: RoadRect[] = [
  // East-West Main Street
  { x: 0, z: 0, w: 68, d: 10, name: 'Main Street' },
  // North-South Pine Avenue
  { x: 0, z: 0, w: 10, d: 64, name: 'Pine Avenue' },
  // Central Clock Tower Square Plaza
  { x: 0, z: 0, w: 22, d: 22, name: 'Clock Square' },
  // North Scenic Loop
  { x: 0, z: -28, w: 64, d: 10, name: 'North Overlook' },
  // South Timber Lane
  { x: 0, z: 28, w: 64, d: 10, name: 'Timber Lane' },
  // West Ridge Connector
  { x: -29, z: 0, w: 10, d: 64, name: 'West Ridge Road' },
  // East Bakery Connector
  { x: 29, z: 0, w: 10, d: 64, name: 'Bakery Lane' },
  // Garage Courtyard Pull-in
  { x: -22, z: 19, w: 14, d: 10, name: 'Garage Courtyard' },
];

/**
 * Cozy village buildings tucked cleanly inside the 4 town blocks & central plaza island.
 * All footprints have generous clearance from roads so driving never snags unexpectedly.
 */
export const TOWN_BUILDINGS: BuildingFootprint[] = [
  // Central Landmark: Tall Alpine Clock Tower in the middle of Clock Square
  {
    id: 'clocktower',
    x: 0,
    z: 0,
    w: 5.4,
    d: 5.4,
    h: 13.5,
    rotation: 0,
    kind: 'clocktower',
    wallColor: 0xe6dccb,
    roofColor: 0x3b6e6c,
    label: 'Town Clock',
  },

  // SW Block: The Plow Garage (Shop) facing North/East into the Garage Courtyard
  {
    id: 'garage',
    x: -16,
    z: 13.5,
    w: 9.2,
    d: 7.4,
    h: 5.2,
    rotation: 0,
    kind: 'garage',
    wallColor: 0xb63f33,
    roofColor: 0x3c4856,
    label: 'Plow Garage',
  },

  // NW Block: Alpine Chalets & Cozy Lodge
  {
    id: 'chalet_nw_1',
    x: -17,
    z: -15,
    w: 7.8,
    d: 6.4,
    h: 4.8,
    rotation: 0,
    kind: 'chalet',
    wallColor: 0xd7b996,
    roofColor: 0x4b5c70,
  },
  {
    id: 'chalet_nw_2',
    x: -11,
    z: -19,
    w: 5.6,
    d: 5.2,
    h: 4.2,
    rotation: Math.PI / 2,
    kind: 'chalet',
    wallColor: 0xc59a72,
    roofColor: 0x5c3d35,
  },

  // NE Block: Warm Hearth Bakery & Timber Chalet
  {
    id: 'bakery_ne',
    x: 15.5,
    z: -15.5,
    w: 8.6,
    d: 6.8,
    h: 5.0,
    rotation: 0,
    kind: 'bakery',
    wallColor: 0xe7cfa8,
    roofColor: 0x7c3b36,
    label: 'Hearth Bakery',
  },

  // SE Block: Pine Lodge & Mountain Cabin
  {
    id: 'lodge_se_1',
    x: 15.5,
    z: 15.5,
    w: 8.8,
    d: 7.2,
    h: 5.4,
    rotation: 0,
    kind: 'lodge',
    wallColor: 0x9b6b47,
    roofColor: 0x354b45,
  },

  // Outer Cozy Perimeter Chalets (outside the road ring for lush village depth)
  {
    id: 'outer_n1',
    x: -15,
    z: -39,
    w: 7.5,
    d: 6.0,
    h: 4.8,
    rotation: 0.08,
    kind: 'chalet',
    wallColor: 0xd9c2a3,
    roofColor: 0x46586e,
  },
  {
    id: 'outer_n2',
    x: 16,
    z: -39,
    w: 8.2,
    d: 6.2,
    h: 5.2,
    rotation: -0.06,
    kind: 'lodge',
    wallColor: 0xa6744e,
    roofColor: 0x3e564e,
  },
  {
    id: 'outer_e1',
    x: 40,
    z: -12,
    w: 6.8,
    d: 7.4,
    h: 4.7,
    rotation: -Math.PI / 2,
    kind: 'chalet',
    wallColor: 0xe2cfb4,
    roofColor: 0x6b3a34,
  },
  {
    id: 'outer_e2',
    x: 40,
    z: 14,
    w: 7.0,
    d: 6.4,
    h: 4.9,
    rotation: -Math.PI / 2,
    kind: 'bakery',
    wallColor: 0xcba680,
    roofColor: 0x3c4d63,
  },
  {
    id: 'outer_w1',
    x: -40,
    z: -13,
    w: 6.8,
    d: 7.2,
    h: 4.8,
    rotation: Math.PI / 2,
    kind: 'chalet',
    wallColor: 0xc2956e,
    roofColor: 0x435852,
  },
  {
    id: 'outer_s1',
    x: 14,
    z: 39.5,
    w: 8.0,
    d: 6.2,
    h: 4.8,
    rotation: Math.PI,
    kind: 'chalet',
    wallColor: 0xdfd0b9,
    roofColor: 0x6c3e37,
  },
];

export const ICE_PATCHES: IcePatch[] = [
  { x: 16, z: 0, rx: 4.5, rz: 3.4 },
  { x: 0, z: -28, rx: 5.5, rz: 3.2 },
  { x: 29, z: 12, rx: 3.2, rz: 5.0 },
  { x: -29, z: -12, rx: 3.2, rz: 5.0 },
  { x: 0, z: 28, rx: 5.2, rz: 3.2 },
];

export const STREETLAMP_POSITIONS: Array<{ x: number; z: number; rot: number }> = [
  { x: -11.5, z: -6.2, rot: 0 },
  { x: 11.5, z: -6.2, rot: 0 },
  { x: -11.5, z: 6.2, rot: Math.PI },
  { x: 11.5, z: 6.2, rot: Math.PI },
  { x: -23, z: -6.2, rot: 0 },
  { x: 23, z: 6.2, rot: Math.PI },
  { x: -6.2, z: -22, rot: -Math.PI / 2 },
  { x: 6.2, z: 22, rot: Math.PI / 2 },
  { x: -23, z: 22, rot: Math.PI },
  { x: 23, z: -22, rot: 0 },
];

export const SHIFTS: ShiftConfig[] = [
  {
    shiftNumber: 1,
    title: 'Morning Flurries',
    subtitle: 'Fresh powder blankets Main Street before the bakery opens',
    targetPercent: 85,
    durationSeconds: 120,
    deepDriftRatio: 0.14,
    bonusPayout: 120,
  },
  {
    shiftNumber: 2,
    title: 'Timber Ridge Squall',
    subtitle: 'Deeper drifts piled up along the north overlook',
    targetPercent: 85,
    durationSeconds: 130,
    deepDriftRatio: 0.3,
    bonusPayout: 190,
  },
  {
    shiftNumber: 3,
    title: 'Alpine Blizzard',
    subtitle: 'Heavy snowbanks and slick ice across Pinefall Village',
    targetPercent: 88,
    durationSeconds: 140,
    deepDriftRatio: 0.48,
    bonusPayout: 280,
  },
];

export function getShiftConfig(shiftNumber: number): ShiftConfig {
  if (shiftNumber <= SHIFTS.length) {
    return SHIFTS[Math.max(0, shiftNumber - 1)];
  }
  const extra = shiftNumber - SHIFTS.length;
  return {
    shiftNumber,
    title: `Storm Front #${shiftNumber}`,
    subtitle: 'Relentless mountain snow — drift wide and keep town moving',
    targetPercent: Math.min(92, 88 + extra),
    durationSeconds: Math.max(125, 145 - extra * 3),
    deepDriftRatio: Math.min(0.65, 0.5 + extra * 0.05),
    bonusPayout: 280 + extra * 90,
  };
}

export function isPointInsideBuilding(x: number, z: number, margin = 0): boolean {
  for (const b of TOWN_BUILDINGS) {
    const hw = b.w / 2 + margin;
    const hd = b.d / 2 + margin;
    if (Math.abs(x - b.x) <= hw && Math.abs(z - b.z) <= hd) {
      return true;
    }
  }
  return false;
}

export function isPointOnRoad(x: number, z: number): boolean {
  if (isPointInsideBuilding(x, z, 0.85)) {
    return false;
  }
  for (const r of ROAD_RECTS) {
    if (Math.abs(x - r.x) <= r.w / 2 && Math.abs(z - r.z) <= r.d / 2) {
      return true;
    }
  }
  return false;
}

export function isPointOnIce(x: number, z: number): boolean {
  for (const p of ICE_PATCHES) {
    const dx = (x - p.x) / p.rx;
    const dz = (z - p.z) / p.rz;
    if (dx * dx + dz * dz <= 1) {
      return true;
    }
  }
  return false;
}

/** Deterministic pseudo-random helper for repeatable snowdrifts */
function hash2d(x: number, z: number, seed: number): number {
  const n = Math.sin(x * 12.9898 + z * 78.233 + seed * 37.719) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Generates the grid of plowable snow tiles across every navigable road in Pinefall.
 * Leaves a tiny 3m clear launch pad right under the truck's rear tires so the player
 * starts cleanly with snow right in front of the blade.
 */
export function createSnowGrid(shiftNumber: number): SnowTile[] {
  const cfg = getShiftConfig(shiftNumber);
  const tiles: SnowTile[] = [];
  const step = SNOW_TILE_SIZE;
  const minCoord = -34;
  const maxCoord = 34;

  let index = 0;
  for (let gx = minCoord; gx <= maxCoord; gx += step) {
    for (let gz = minCoord; gz <= maxCoord; gz += step) {
      if (!isPointOnRoad(gx, gz)) continue;

      // Keep the truck's exact starting footprint clear so snow sits right ahead of the blade
      const distFromSpawn = Math.hypot(gx - TRUCK_SPAWN.x, gz - TRUCK_SPAWN.z);
      if (distFromSpawn < 2.2) continue;

      // Keep the inner garage pad clear so the golden workshop pad is readable
      const distFromGaragePad = Math.hypot(gx - GARAGE_ZONE.x, gz - GARAGE_ZONE.z);
      if (distFromGaragePad < 3.6) continue;

      // Smooth clustered drift noise + shift ratio
      const driftWave =
        (Math.sin(gx * 0.14 + shiftNumber) * Math.cos(gz * 0.14 - shiftNumber * 0.7) + 1) * 0.5;
      const noise = hash2d(gx, gz, shiftNumber * 13);
      const isDeep = driftWave * 0.65 + noise * 0.35 > 1 - cfg.deepDriftRatio;
      const depth = isDeep ? 2 : 1;

      tiles.push({
        index,
        x: gx,
        z: gz,
        depth,
        initialDepth: depth,
        visualHeight: depth === 2 ? 1.0 : 0.62,
      });
      index += 1;
    }
  }
  return tiles;
}

export function createInitialBonusProps(): BonusProp[] {
  return [
    // Cheerful snowmen along street corners & plaza edges (bonkable for coins + boing!)
    { id: 'sm_1', kind: 'snowman', x: -7.5, z: -7.5, active: true, respawnTimer: 0, knockVx: 0, knockVz: 0, knockTimer: 0 },
    { id: 'sm_2', kind: 'snowman', x: 7.5, z: 7.5, active: true, respawnTimer: 0, knockVx: 0, knockVz: 0, knockTimer: 0 },
    { id: 'sm_3', kind: 'snowman', x: 25.5, z: -24.5, active: true, respawnTimer: 0, knockVx: 0, knockVz: 0, knockTimer: 0 },
    { id: 'sm_4', kind: 'snowman', x: -25.5, z: -24.5, active: true, respawnTimer: 0, knockVx: 0, knockVz: 0, knockTimer: 0 },
    { id: 'sm_5', kind: 'snowman', x: 25.5, z: 24.5, active: true, respawnTimer: 0, knockVx: 0, knockVz: 0, knockTimer: 0 },
    { id: 'sm_6', kind: 'snowman', x: -8.5, z: 25, active: true, respawnTimer: 0, knockVx: 0, knockVz: 0, knockTimer: 0 },

    // Hot cocoa boost thermoses on roadsides
    { id: 'cc_1', kind: 'cocoa', x: 14, z: -28, active: true, respawnTimer: 0, knockVx: 0, knockVz: 0, knockTimer: 0 },
    { id: 'cc_2', kind: 'cocoa', x: -29, z: 8, active: true, respawnTimer: 0, knockVx: 0, knockVz: 0, knockTimer: 0 },
    { id: 'cc_3', kind: 'cocoa', x: 29, z: -6, active: true, respawnTimer: 0, knockVx: 0, knockVz: 0, knockTimer: 0 },
    { id: 'cc_4', kind: 'cocoa', x: 8, z: 28, active: true, respawnTimer: 0, knockVx: 0, knockVz: 0, knockTimer: 0 },
  ];
}
