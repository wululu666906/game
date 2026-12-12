import {
  createInitialBonusProps,
  createSnowGrid,
  GARAGE_ZONE,
  getShiftConfig,
  isPointOnIce,
  SNOW_TILE_SIZE,
  TOWN_BUILDINGS,
  TRUCK_SPAWN,
  WORLD_HALF_EXTENT,
} from './townLayout';
import type {
  BonusProp,
  ComboState,
  GamePhase,
  HudSnapshot,
  InputState,
  ShiftConfig,
  SimEventBatch,
  SnowTile,
  TruckState,
  UpgradeId,
  UpgradeLevels,
} from './types';
import {
  applyUpgradePurchase,
  countAffordableUpgrades,
  DEFAULT_UPGRADES,
  getTruckStats,
} from './upgrades';

export const TRUCK_COLLISION_RADIUS = 1.45;
export const COMBO_THRESHOLDS = [0, 4, 10, 18, 28, 42, 60]; // tiles for x1..x7, 82+ => x8

export function computeComboMultiplier(tilesInCombo: number): number {
  if (tilesInCombo >= 82) return 8;
  for (let i = COMBO_THRESHOLDS.length - 1; i >= 0; i--) {
    if (tilesInCombo >= COMBO_THRESHOLDS[i]) {
      return i + 1;
    }
  }
  return 1;
}

export interface SimulationState {
  phase: GamePhase;
  shiftNumber: number;
  shiftConfig: ShiftConfig;
  timeRemaining: number;
  shiftElapsed: number;
  coins: number;
  totalCoinsEarned: number;
  upgrades: UpgradeLevels;
  truck: TruckState;
  combo: ComboState;
  snowTiles: SnowTile[];
  snowLookup: Map<string, SnowTile>;
  totalSnowTiles: number;
  clearedSnowTiles: number;
  bonusProps: BonusProp[];
  snowmenBonked: number;
  lastBankedCoins: number;
  shiftBonusPayout: number;
  bestComboOverall: number;
}

function tileKey(gx: number, gz: number): string {
  return `${Math.round(gx)},${Math.round(gz)}`;
}

export function createTruckState(): TruckState {
  return {
    x: TRUCK_SPAWN.x,
    z: TRUCK_SPAWN.z,
    heading: TRUCK_SPAWN.heading,
    vx: 0,
    vz: 0,
    speed: 0,
    forwardSpeed: 0,
    lateralSpeed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    isDrifting: false,
    isBoosting: false,
    onIce: false,
    boost: 75,
    bodyRoll: 0,
    bodyPitch: 0,
    squash: 1,
    inGarageZone: false,
  };
}

export function createComboState(windowSeconds: number): ComboState {
  return {
    active: false,
    multiplier: 1,
    points: 0,
    tilesInCombo: 0,
    timer: 0,
    maxTimer: windowSeconds,
    bestMultiplier: 1,
    totalBanked: 0,
  };
}

export function createSimulation(options?: {
  shiftNumber?: number;
  coins?: number;
  upgrades?: UpgradeLevels;
  bestCombo?: number;
  phase?: GamePhase;
}): SimulationState {
  const shiftNumber = Math.max(1, options?.shiftNumber ?? 1);
  const upgrades: UpgradeLevels = options?.upgrades
    ? { ...options.upgrades }
    : { ...DEFAULT_UPGRADES };
  const stats = getTruckStats(upgrades);
  const shiftConfig = getShiftConfig(shiftNumber);
  const snowTiles = createSnowGrid(shiftNumber);
  const snowLookup = new Map<string, SnowTile>();
  for (const tile of snowTiles) {
    snowLookup.set(tileKey(tile.x, tile.z), tile);
  }

  return {
    phase: options?.phase ?? 'title',
    shiftNumber,
    shiftConfig,
    timeRemaining: shiftConfig.durationSeconds,
    shiftElapsed: 0,
    coins: Math.max(0, Math.round(options?.coins ?? 0)),
    totalCoinsEarned: Math.max(0, Math.round(options?.coins ?? 0)),
    upgrades,
    truck: createTruckState(),
    combo: createComboState(stats.comboWindow),
    snowTiles,
    snowLookup,
    totalSnowTiles: snowTiles.length,
    clearedSnowTiles: 0,
    bonusProps: createInitialBonusProps(),
    snowmenBonked: 0,
    lastBankedCoins: 0,
    shiftBonusPayout: 0,
    bestComboOverall: Math.max(1, options?.bestCombo ?? 1),
  };
}

export function resetShift(state: SimulationState, shiftNumber: number): void {
  const stats = getTruckStats(state.upgrades);
  const shiftConfig = getShiftConfig(shiftNumber);
  const snowTiles = createSnowGrid(shiftNumber);
  const snowLookup = new Map<string, SnowTile>();
  for (const tile of snowTiles) {
    snowLookup.set(tileKey(tile.x, tile.z), tile);
  }
  state.shiftNumber = shiftNumber;
  state.shiftConfig = shiftConfig;
  state.timeRemaining = shiftConfig.durationSeconds;
  state.shiftElapsed = 0;
  state.truck = createTruckState();
  state.truck.boost = stats.boostMax * 0.75;
  state.combo = createComboState(stats.comboWindow);
  state.snowTiles = snowTiles;
  state.snowLookup = snowLookup;
  state.totalSnowTiles = snowTiles.length;
  state.clearedSnowTiles = 0;
  state.bonusProps = createInitialBonusProps();
  state.snowmenBonked = 0;
  state.lastBankedCoins = 0;
  state.shiftBonusPayout = 0;
}

export function getClearPercent(state: SimulationState): number {
  if (state.totalSnowTiles <= 0) return 100;
  return Math.min(100, (state.clearedSnowTiles / state.totalSnowTiles) * 100);
}

export function bankCombo(state: SimulationState): number {
  if (!state.combo.active || state.combo.points <= 0) {
    state.combo.active = false;
    state.combo.multiplier = 1;
    state.combo.points = 0;
    state.combo.tilesInCombo = 0;
    state.combo.timer = 0;
    return 0;
  }
  const payout = Math.round(state.combo.points * (state.combo.multiplier >= 2 ? state.combo.multiplier * 0.45 : 0.25));
  if (payout > 0) {
    state.coins += payout;
    state.totalCoinsEarned += payout;
    state.combo.totalBanked += payout;
    state.lastBankedCoins = payout;
  }
  state.combo.active = false;
  state.combo.multiplier = 1;
  state.combo.points = 0;
  state.combo.tilesInCombo = 0;
  state.combo.timer = 0;
  return payout;
}

export function purchaseShopUpgrade(
  state: SimulationState,
  id: UpgradeId
): { purchased: boolean; cost: number } {
  const result = applyUpgradePurchase(id, state.upgrades, state.coins);
  if (!result.purchased) {
    return { purchased: false, cost: result.cost };
  }
  state.upgrades = result.nextLevels;
  state.coins = result.nextCoins;
  const stats = getTruckStats(state.upgrades);
  state.combo.maxTimer = stats.comboWindow;
  state.truck.boost = Math.min(stats.boostMax, state.truck.boost + 25);
  return { purchased: true, cost: result.cost };
}

/**
 * Resolves circle vs building AABB + outer world fence bounds cleanly,
 * sliding velocity along the contact tangent so the truck never snags on corners.
 */
function resolveCollisions(truck: TruckState): boolean {
  let heavyHit = false;
  const r = TRUCK_COLLISION_RADIUS;

  // World perimeter boundary (soft wooden fence edge)
  const limit = WORLD_HALF_EXTENT - 7.5;
  if (truck.x < -limit) {
    truck.x = -limit;
    if (truck.vx < -4) heavyHit = true;
    truck.vx = Math.max(0, truck.vx * -0.25);
  } else if (truck.x > limit) {
    truck.x = limit;
    if (truck.vx > 4) heavyHit = true;
    truck.vx = Math.min(0, truck.vx * -0.25);
  }
  if (truck.z < -limit) {
    truck.z = -limit;
    if (truck.vz < -4) heavyHit = true;
    truck.vz = Math.max(0, truck.vz * -0.25);
  } else if (truck.z > limit) {
    truck.z = limit;
    if (truck.vz > 4) heavyHit = true;
    truck.vz = Math.min(0, truck.vz * -0.25);
  }

  // Building AABBs
  for (const b of TOWN_BUILDINGS) {
    const halfW = b.w / 2 + 0.35;
    const halfD = b.d / 2 + 0.35;
    const minX = b.x - halfW;
    const maxX = b.x + halfW;
    const minZ = b.z - halfD;
    const maxZ = b.z + halfD;

    const closestX = Math.max(minX, Math.min(truck.x, maxX));
    const closestZ = Math.max(minZ, Math.min(truck.z, maxZ));
    const dx = truck.x - closestX;
    const dz = truck.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < r * r) {
      let nx = 0;
      let nz = 0;
      let overlap = 0;

      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        nx = dx / dist;
        nz = dz / dist;
        overlap = r - dist;
      } else {
        // Center penetrated box — push along shallowest axis
        const penLeft = Math.abs(truck.x - minX);
        const penRight = Math.abs(maxX - truck.x);
        const penTop = Math.abs(truck.z - minZ);
        const penBottom = Math.abs(maxZ - truck.z);
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);
        if (minPen === penLeft) {
          nx = -1;
          overlap = penLeft + r;
        } else if (minPen === penRight) {
          nx = 1;
          overlap = penRight + r;
        } else if (minPen === penTop) {
          nz = -1;
          overlap = penTop + r;
        } else {
          nz = 1;
          overlap = penBottom + r;
        }
      }

      truck.x += nx * overlap;
      truck.z += nz * overlap;

      const vn = truck.vx * nx + truck.vz * nz;
      if (vn < 0) {
        if (Math.abs(vn) > 6.5) heavyHit = true;
        // Slide smoothly along wall with mild bounce
        truck.vx -= 1.22 * vn * nx;
        truck.vz -= 1.22 * vn * nz;
        // Mild tangential scrape damping
        truck.vx *= 0.92;
        truck.vz *= 0.92;
      }
    }
  }

  return heavyHit;
}

export function stepSimulation(
  state: SimulationState,
  input: InputState,
  rawDt: number
): SimEventBatch {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  const events: SimEventBatch = {
    tilesCleared: 0,
    deepTilesCleared: 0,
    coinsEarned: 0,
    comboLevelUp: 0,
    comboBankedAmount: 0,
    snowmanBonked: false,
    cocoaCollected: false,
    heavyImpact: false,
    shiftCompleted: false,
    shiftFailed: false,
    sprayWorldX: state.truck.x,
    sprayWorldZ: state.truck.z,
    sprayDirX: 0,
    sprayDirZ: 0,
  };

  if (state.phase !== 'playing' || dt <= 0) {
    return events;
  }

  const stats = getTruckStats(state.upgrades);
  const truck = state.truck;

  // 1. Shift timer
  state.shiftElapsed += dt;
  state.timeRemaining = Math.max(0, state.timeRemaining - dt);

  // 2. Forward & right basis vectors from heading (heading = 0 -> +Z, PI/2 -> +X)
  const fwdX = Math.sin(truck.heading);
  const fwdZ = Math.cos(truck.heading);
  const rightX = Math.cos(truck.heading);
  const rightZ = -Math.sin(truck.heading);

  let forwardSpeed = truck.vx * fwdX + truck.vz * fwdZ;
  let lateralSpeed = truck.vx * rightX + truck.vz * rightZ;

  // 3. Surface detection (ice patches reduce lateral grip -> extra slide!)
  truck.onIce = isPointOnIce(truck.x, truck.z);

  // 4. Turbo Boost
  const wantsBoost = input.boost && truck.boost > 2 && (input.forward || Math.abs(forwardSpeed) > 2);
  truck.isBoosting = wantsBoost;
  if (wantsBoost) {
    truck.boost = Math.max(0, truck.boost - stats.boostDrainRate * dt);
  } else {
    // Gentle passive regen so player never gets permanently stuck at 0
    truck.boost = Math.min(stats.boostMax, truck.boost + 4.5 * dt);
  }

  const activeMaxSpeed = stats.maxSpeed * (wantsBoost ? stats.boostSpeedMult : 1.0);
  const activeAccel = stats.acceleration * (wantsBoost ? 1.55 : 1.0);

  // 5. Throttle / Brake / Reverse
  const throttle = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
  if (throttle > 0) {
    forwardSpeed += activeAccel * dt;
    if (forwardSpeed > activeMaxSpeed) {
      forwardSpeed += (activeMaxSpeed - forwardSpeed) * Math.min(1, dt * 6);
    }
  } else if (throttle < 0) {
    if (forwardSpeed > 0.6) {
      // Crisp braking
      forwardSpeed = Math.max(0, forwardSpeed - stats.acceleration * 1.45 * dt);
    } else {
      forwardSpeed = Math.max(-stats.reverseSpeed, forwardSpeed - stats.acceleration * 0.72 * dt);
    }
  } else {
    // Natural rolling resistance
    const coastDrag = Math.exp(-2.4 * dt);
    forwardSpeed *= coastDrag;
    if (Math.abs(forwardSpeed) < 0.08) forwardSpeed = 0;
  }

  // 6. Steering & Drift physics
  const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  const targetSteer = steerInput * 0.52;
  truck.steerAngle += (targetSteer - truck.steerAngle) * Math.min(1, dt * 14);

  const speedAbs = Math.hypot(forwardSpeed, lateralSpeed);
  const canDrift =
    (input.drift && speedAbs > 4.2 && (Math.abs(steerInput) > 0 || Math.abs(lateralSpeed) > 1.8)) ||
    (truck.onIce && speedAbs > 5.0 && Math.abs(lateralSpeed) > 2.2);

  truck.isDrifting = canDrift;

  if (speedAbs > 0.35) {
    const reverseSign = forwardSpeed < -0.4 ? -1 : 1;
    const speedFactor = Math.min(1, speedAbs / 4.5);
    const driftTurnBonus = canDrift ? stats.driftControl : 1.0;
    truck.heading += steerInput * stats.turnRate * driftTurnBonus * speedFactor * reverseSign * dt;
  }

  // Recompute basis after yaw update, transferring velocity smoothly into new frame
  const newFwdX = Math.sin(truck.heading);
  const newFwdZ = Math.cos(truck.heading);
  const newRightX = Math.cos(truck.heading);
  const newRightZ = -Math.sin(truck.heading);

  // Project old world velocity onto new heading to preserve drift momentum!
  const worldVxBefore = fwdX * forwardSpeed + rightX * lateralSpeed;
  const worldVzBefore = fwdZ * forwardSpeed + rightZ * lateralSpeed;

  let nextFwd = worldVxBefore * newFwdX + worldVzBefore * newFwdZ;
  let nextLat = worldVxBefore * newRightX + worldVzBefore * newRightZ;

  // Drift kick-out + lateral grip damping
  let lateralGrip = canDrift ? stats.driftGrip : 8.2;
  if (truck.onIce) lateralGrip *= 0.42;

  if (canDrift && Math.abs(steerInput) > 0 && nextFwd > 3.5) {
    // Subtle playful tail swing when holding drift
    nextLat -= steerInput * 3.4 * dt;
    // Slight drift speed preservation
    nextFwd *= Math.exp(-0.28 * dt);
    // Charge Turbo Boost while drifting!
    truck.boost = Math.min(stats.boostMax, truck.boost + stats.boostDriftFillRate * dt);
  }

  nextLat *= Math.exp(-lateralGrip * dt);
  if (Math.abs(nextLat) < 0.04) nextLat = 0;

  truck.vx = newFwdX * nextFwd + newRightX * nextLat;
  truck.vz = newFwdZ * nextFwd + newRightZ * nextLat;
  truck.forwardSpeed = nextFwd;
  truck.lateralSpeed = nextLat;
  truck.speed = Math.hypot(truck.vx, truck.vz);

  // 7. Integrate position & resolve building/fence collisions
  truck.x += truck.vx * dt;
  truck.z += truck.vz * dt;
  const hitWall = resolveCollisions(truck);
  if (hitWall) {
    events.heavyImpact = true;
    truck.squash = 0.86;
  }

  // Re-sync derived speed after collision
  truck.forwardSpeed = truck.vx * newFwdX + truck.vz * newFwdZ;
  truck.lateralSpeed = truck.vx * newRightX + truck.vz * newRightZ;
  truck.speed = Math.hypot(truck.vx, truck.vz);

  // Wheel rotation synced strictly to distance traveled
  truck.wheelSpin += (truck.forwardSpeed * dt) / 0.48;

  // Suspension body roll & pitch (spring-damped)
  const targetRoll = Math.max(-0.22, Math.min(0.22, -truck.lateralSpeed * 0.025 + steerInput * (canDrift ? 0.1 : 0.04)));
  const targetPitch = Math.max(-0.1, Math.min(0.1, -throttle * 0.045 - (wantsBoost ? 0.045 : 0)));
  truck.bodyRoll += (targetRoll - truck.bodyRoll) * Math.min(1, dt * 11);
  truck.bodyPitch += (targetPitch - truck.bodyPitch) * Math.min(1, dt * 10);
  truck.squash += (1 - truck.squash) * Math.min(1, dt * 12);

  // Garage zone proximity check
  truck.inGarageZone = Math.hypot(truck.x - GARAGE_ZONE.x, truck.z - GARAGE_ZONE.z) <= GARAGE_ZONE.radius;

  // 8. Snow Plow Blade Sweeping (Spatial Grid Lookup)
  const bladeCenterX = truck.x + newFwdX * 2.15;
  const bladeCenterZ = truck.z + newFwdZ * 2.15;
  const halfBlade = stats.bladeWidth * 0.5 + 0.55;
  const sweepRadius = halfBlade + 1.1;

  const minGx = Math.floor((bladeCenterX - sweepRadius) / SNOW_TILE_SIZE) * SNOW_TILE_SIZE;
  const maxGx = Math.ceil((bladeCenterX + sweepRadius) / SNOW_TILE_SIZE) * SNOW_TILE_SIZE;
  const minGz = Math.floor((bladeCenterZ - sweepRadius) / SNOW_TILE_SIZE) * SNOW_TILE_SIZE;
  const maxGz = Math.ceil((bladeCenterZ + sweepRadius) / SNOW_TILE_SIZE) * SNOW_TILE_SIZE;

  let clearedThisStep = 0;
  let deepClearedThisStep = 0;

  for (let gx = minGx; gx <= maxGx; gx += SNOW_TILE_SIZE) {
    for (let gz = minGz; gz <= maxGz; gz += SNOW_TILE_SIZE) {
      const tile = state.snowLookup.get(tileKey(gx, gz));
      if (!tile || tile.depth <= 0) continue;

      // Transform tile offset into blade local space
      const dx = tile.x - bladeCenterX;
      const dz = tile.z - bladeCenterZ;
      const localRight = dx * newRightX + dz * newRightZ;
      const localFwd = dx * newFwdX + dz * newFwdZ;

      if (Math.abs(localRight) <= halfBlade && localFwd >= -1.65 && localFwd <= 1.35) {
        const wasDeep = tile.depth >= 2;
        tile.depth = 0;
        state.clearedSnowTiles += 1;
        clearedThisStep += 1;
        if (wasDeep) deepClearedThisStep += 1;
      }
    }
  }

  if (clearedThisStep > 0) {
    events.tilesCleared = clearedThisStep;
    events.deepTilesCleared = deepClearedThisStep;
    events.sprayWorldX = bladeCenterX;
    events.sprayWorldZ = bladeCenterZ;
    // Snow arcs sideways off the angled blade in the direction of drift or right side
    const sideSign = truck.lateralSpeed < -0.5 ? -1 : 1;
    events.sprayDirX = newRightX * sideSign + newFwdX * 0.35;
    events.sprayDirZ = newRightZ * sideSign + newFwdZ * 0.35;

    // Snow resistance drag on deep drifts (mitigated by blade/engine upgrades and boost)
    if (deepClearedThisStep > 0 && !wantsBoost) {
      const dragFactor = Math.max(0.76, 1 - deepClearedThisStep * 0.08 * (1 - stats.deepSnowResist));
      truck.vx *= dragFactor;
      truck.vz *= dragFactor;
      if (deepClearedThisStep >= 2) {
        events.heavyImpact = true;
      }
    }

    // Immediate base coins + Drift Combo accrual
    const baseTileValue = (clearedThisStep * 2 + deepClearedThisStep * 2) * stats.coinMultiplier;
    const isDriftBonus = truck.isDrifting || Math.abs(truck.lateralSpeed) > 2.0;

    const prevMult = state.combo.multiplier;
    const comboGainTiles = isDriftBonus ? clearedThisStep * 2 : clearedThisStep;
    state.combo.active = true;
    state.combo.tilesInCombo += comboGainTiles;
    state.combo.points += Math.round(baseTileValue * (isDriftBonus ? 1.8 : 1.0));
    state.combo.timer = stats.comboWindow;
    state.combo.maxTimer = stats.comboWindow;
    state.combo.multiplier = computeComboMultiplier(state.combo.tilesInCombo);

    if (state.combo.multiplier > prevMult) {
      events.comboLevelUp = state.combo.multiplier;
    }
    if (state.combo.multiplier > state.combo.bestMultiplier) {
      state.combo.bestMultiplier = state.combo.multiplier;
    }
    if (state.combo.multiplier > state.bestComboOverall) {
      state.bestComboOverall = state.combo.multiplier;
    }

    const instantCoins = Math.max(1, Math.round(baseTileValue * (1 + (state.combo.multiplier - 1) * 0.2)));
    state.coins += instantCoins;
    state.totalCoinsEarned += instantCoins;
    events.coinsEarned += instantCoins;

    // Slight boost refill on plowing snow while drifting
    if (isDriftBonus) {
      truck.boost = Math.min(stats.boostMax, truck.boost + clearedThisStep * 1.4);
    }
  }

  // 9. Combo timer decay & banking
  if (state.combo.active) {
    // Drifting keeps the combo decaying slower so you can link corners!
    const decayRate = truck.isDrifting ? 0.55 : 1.0;
    state.combo.timer -= dt * decayRate;
    if (state.combo.timer <= 0) {
      const banked = bankCombo(state);
      events.comboBankedAmount = banked;
    }
  }

  // 10. Update smooth visual heights for recently cleared tiles
  for (let i = 0; i < state.snowTiles.length; i++) {
    const t = state.snowTiles[i];
    if (t.depth === 0 && t.visualHeight > 0) {
      t.visualHeight = Math.max(0, t.visualHeight - dt * 6.5);
    }
  }

  // 11. Bonus Props (Snowmen bonks & Hot Cocoa pickups)
  for (const prop of state.bonusProps) {
    if (!prop.active) {
      if (prop.knockTimer > 0) {
        prop.knockTimer = Math.max(0, prop.knockTimer - dt);
      }
      if (prop.respawnTimer > 0) {
        prop.respawnTimer -= dt;
        if (prop.respawnTimer <= 0) {
          prop.active = true;
        }
      }
      continue;
    }

    const hitRadius = prop.kind === 'cocoa' ? stats.pickupRadius : 2.15;
    const dist = Math.hypot(truck.x - prop.x, truck.z - prop.z);
    if (dist <= hitRadius) {
      prop.active = false;
      if (prop.kind === 'snowman') {
        prop.knockVx = (prop.x - truck.x) * 4 + truck.vx * 0.6;
        prop.knockVz = (prop.z - truck.z) * 4 + truck.vz * 0.6;
        prop.knockTimer = 0.65;
        prop.respawnTimer = 28;
        state.snowmenBonked += 1;
        const bonus = Math.round(25 * stats.coinMultiplier * Math.max(1, state.combo.multiplier * 0.5));
        state.coins += bonus;
        state.totalCoinsEarned += bonus;
        events.coinsEarned += bonus;
        events.snowmanBonked = true;
        events.heavyImpact = true;
        truck.squash = 0.88;
        if (state.combo.active) {
          state.combo.timer = stats.comboWindow;
          state.combo.points += 15;
        }
      } else {
        // Hot Cocoa Thermos: full boost + coin treat
        prop.respawnTimer = 22;
        truck.boost = stats.boostMax;
        const bonus = Math.round(15 * stats.coinMultiplier);
        state.coins += bonus;
        state.totalCoinsEarned += bonus;
        events.coinsEarned += bonus;
        events.cocoaCollected = true;
      }
    }
  }

  // 12. Check Shift Completion (Victory) or Time Up (Game Over)
  const clearPct = getClearPercent(state);
  if (clearPct >= state.shiftConfig.targetPercent) {
    const banked = bankCombo(state);
    events.comboBankedAmount += banked;
    const timeBonus = Math.round(state.timeRemaining * 1.5);
    const payout = state.shiftConfig.bonusPayout + timeBonus;
    state.shiftBonusPayout = payout;
    state.coins += payout;
    state.totalCoinsEarned += payout;
    state.phase = 'victory';
    events.shiftCompleted = true;
  } else if (state.timeRemaining <= 0) {
    const banked = bankCombo(state);
    events.comboBankedAmount += banked;
    state.phase = 'gameover';
    events.shiftFailed = true;
  }

  return events;
}

export function buildHudSnapshot(state: SimulationState, muted: boolean): HudSnapshot {
  const stats = getTruckStats(state.upgrades);
  return {
    phase: state.phase,
    shiftNumber: state.shiftNumber,
    shiftTitle: state.shiftConfig.title,
    clearPercent: Math.round(getClearPercent(state)),
    targetPercent: state.shiftConfig.targetPercent,
    timeRemaining: Math.ceil(state.timeRemaining),
    coins: Math.round(state.coins),
    totalCoinsEarned: Math.round(state.totalCoinsEarned),
    speedKmh: Math.round(state.truck.speed * 3.6),
    boostRatio: Math.max(0, Math.min(1, state.truck.boost / stats.boostMax)),
    isDrifting: state.truck.isDrifting,
    isBoosting: state.truck.isBoosting,
    onIce: state.truck.onIce,
    inGarageZone: state.truck.inGarageZone,
    comboActive: state.combo.active && state.combo.points > 0,
    comboMultiplier: state.combo.multiplier,
    comboPoints: state.combo.points,
    comboTimerRatio:
      state.combo.maxTimer > 0 ? Math.max(0, Math.min(1, state.combo.timer / state.combo.maxTimer)) : 0,
    bestCombo: state.bestComboOverall,
    snowmenBonked: state.snowmenBonked,
    tilesClearedTotal: state.clearedSnowTiles,
    upgrades: { ...state.upgrades },
    affordableUpgrades: countAffordableUpgrades(state.upgrades, state.coins),
    muted,
    lastBankedCoins: state.lastBankedCoins,
    shiftBonusPayout: state.shiftBonusPayout,
    clearTimeSeconds: Math.round(state.shiftElapsed),
  };
}
