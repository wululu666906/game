import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bankCombo,
  computeComboMultiplier,
  createSimulation,
  getClearPercent,
  purchaseShopUpgrade,
  resetShift,
  stepSimulation,
} from './simulation';
import type { InputState } from './types';
import { getTruckStats, getUpgradeCost } from './upgrades';

const IDLE_INPUT: InputState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  drift: false,
  boost: false,
};

test('simulation starts on open road and survives idle frames cleanly', () => {
  const sim = createSimulation({ phase: 'playing' });
  assert.ok(sim.totalSnowTiles > 200, 'Town should contain rich plowable snow tiles');
  const startX = sim.truck.x;
  const startZ = sim.truck.z;

  for (let i = 0; i < 60; i++) {
    stepSimulation(sim, IDLE_INPUT, 1 / 60);
  }
  assert.equal(sim.phase, 'playing');
  assert.equal(sim.truck.x, startX);
  assert.equal(sim.truck.z, startZ);
  assert.ok(sim.timeRemaining < sim.shiftConfig.durationSeconds);
});

test('forward driving moves truck east, clears snow tiles, and awards coins', () => {
  const sim = createSimulation({ phase: 'playing' });
  const startX = sim.truck.x;
  let totalCleared = 0;
  let totalEarned = 0;

  for (let i = 0; i < 90; i++) {
    const ev = stepSimulation(sim, { ...IDLE_INPUT, forward: true }, 1 / 60);
    totalCleared += ev.tilesCleared;
    totalEarned += ev.coinsEarned;
  }

  assert.ok(sim.truck.x > startX + 8, 'Truck should drive forward along Main Street (+X)');
  assert.ok(totalCleared >= 6, `Expected >= 6 snow tiles cleared, got ${totalCleared}`);
  assert.ok(totalEarned > 0 && sim.coins > 0, 'Clearing snow should earn coins');
  assert.ok(getClearPercent(sim) > 0, 'Town clear percentage should rise');
});

test('drifting builds lateral slip, charges boost, and climbs drift combo multiplier', () => {
  const sim = createSimulation({ phase: 'playing' });
  sim.truck.boost = 20;

  // Build speed first
  for (let i = 0; i < 45; i++) {
    stepSimulation(sim, { ...IDLE_INPUT, forward: true }, 1 / 60);
  }
  const boostBeforeDrift = sim.truck.boost;

  // Drift turn through snow
  let sawDrifting = false;
  for (let i = 0; i < 75; i++) {
    stepSimulation(sim, { ...IDLE_INPUT, forward: true, left: true, drift: true }, 1 / 60);
    if (sim.truck.isDrifting) sawDrifting = true;
  }

  assert.equal(sawDrifting, true, 'Holding drift while steering at speed should trigger drifting');
  assert.ok(sim.truck.boost > boostBeforeDrift, 'Drifting should recharge turbo boost');
  assert.ok(sim.combo.active, 'Plowing while drifting should activate combo');
  assert.ok(sim.combo.multiplier >= 2, `Expected drift combo multiplier >= 2, got ${sim.combo.multiplier}`);

  const coinsBeforeBank = sim.coins;
  const banked = bankCombo(sim);
  assert.ok(banked > 0, 'Banking an active combo should yield bonus coins');
  assert.equal(sim.coins, coinsBeforeBank + banked);
  assert.equal(sim.combo.active, false);
});

test('combo multiplier thresholds scale smoothly up to x8', () => {
  assert.equal(computeComboMultiplier(1), 1);
  assert.equal(computeComboMultiplier(5), 2);
  assert.equal(computeComboMultiplier(18), 4);
  assert.equal(computeComboMultiplier(85), 8);
});

test('shop upgrades validate funds, deduct coins, and widen plow blade', () => {
  const sim = createSimulation({ phase: 'playing', coins: 50 });
  const cost1 = getUpgradeCost('blade', 1);
  assert.ok(cost1 > 50);

  const failRes = purchaseShopUpgrade(sim, 'blade');
  assert.equal(failRes.purchased, false);
  assert.equal(sim.upgrades.blade, 1);

  const widthBefore = getTruckStats(sim.upgrades).bladeWidth;
  sim.coins = cost1 + 10;
  const okRes = purchaseShopUpgrade(sim, 'blade');
  assert.equal(okRes.purchased, true);
  assert.equal(sim.upgrades.blade, 2);
  assert.equal(sim.coins, 10);

  const widthAfter = getTruckStats(sim.upgrades).bladeWidth;
  assert.ok(widthAfter > widthBefore, 'Upgrading blade must widen effective sweep width');
});

test('shift triggers victory at target clear percentage and gameover on timeout', () => {
  const sim = createSimulation({ phase: 'playing' });
  const targetTiles = Math.ceil((sim.totalSnowTiles * sim.shiftConfig.targetPercent) / 100);
  // Pre-clear almost all tiles except 1
  sim.clearedSnowTiles = targetTiles;
  const evWin = stepSimulation(sim, IDLE_INPUT, 1 / 60);
  assert.equal(evWin.shiftCompleted, true);
  assert.equal(sim.phase, 'victory');
  assert.ok(sim.shiftBonusPayout > 0);

  // Reset to shift 2 and expire timer
  resetShift(sim, 2);
  sim.phase = 'playing';
  sim.timeRemaining = 0.01;
  const evLoss = stepSimulation(sim, IDLE_INPUT, 0.05);
  assert.equal(evLoss.shiftFailed, true);
  assert.equal(sim.phase, 'gameover');
});
