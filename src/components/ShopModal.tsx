import React from 'react';
import type { HudSnapshot, UpgradeId } from '../game/types';
import { getUpgradeCost, UPGRADE_CONFIGS } from '../game/upgrades';
import { CoinIcon, UpgradeBadgeIcon } from './HudIcons';

interface ShopModalProps {
  hud: HudSnapshot;
  onBuy: (id: UpgradeId) => void;
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({ hud, onBuy, onClose }) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0b131e]/72"
      role="dialog"
      aria-modal="true"
      aria-labelledby="garage-shop-title"
    >
      <div className="w-full max-w-2xl bg-[#182536] border-2 border-[#d99b4e] rounded-2xl shadow-[0_22px_54px_rgba(0,0,0,0.65)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 bg-[#121d2b] border-b border-[#ffffff]/12">
          <div>
            <h2 id="garage-shop-title" className="font-display text-2xl font-bold text-[#faf4ea]">
              Pinefall Plow Garage
            </h2>
            <p className="text-xs text-[#b9cde2] mt-0.5">
              Upgrade your rig between drifts &mdash; clock pauses while shopping
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-[#1c2c40] border border-[#d99b4e]/55 rounded-lg px-3 py-1.5">
              <CoinIcon className="w-5 h-5" />
              <span className="font-mono-num text-lg font-bold text-[#fcd34d]" data-testid="shop-coins">
                ${hud.coins}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#d94336] hover:bg-[#e55245] text-[#fff8f0] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Back to Street
            </button>
          </div>
        </div>

        {/* Upgrade Rows */}
        <div className="p-5 space-y-3 max-h-[68vh] overflow-y-auto">
          {UPGRADE_CONFIGS.map((cfg) => {
            const level = hud.upgrades[cfg.id] ?? 1;
            const isMax = level >= cfg.maxLevel;
            const cost = getUpgradeCost(cfg.id, level);
            const canBuy = !isMax && hud.coins >= cost;

            return (
              <div
                key={cfg.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#203045] border border-[#ffffff]/10"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <UpgradeBadgeIcon id={cfg.id} className="w-10 h-10 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-semibold text-[15px] text-[#faf4ea]">{cfg.name}</h3>
                      <span className="font-mono-num text-xs text-[#f5c26b]">
                        Lv {level}/{cfg.maxLevel}
                      </span>
                    </div>
                    <p className="text-xs text-[#bdd0e3] mt-0.5">{cfg.tagline}</p>

                    {/* Level Pips + Current/Next Effect */}
                    <div className="mt-2 flex items-center gap-3 flex-wrap">
                      <div className="flex items-center gap-1" aria-hidden="true">
                        {Array.from({ length: cfg.maxLevel }).map((_, idx) => (
                          <span
                            key={idx}
                            className={`w-4 h-1.5 rounded-sm ${
                              idx < level ? 'bg-[#f59e0b]' : 'bg-[#0f1722] border border-[#3e5269]'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-mono-num text-[11px] text-[#9ad5ff]">
                        {cfg.effectPerLevel(level)}
                        {!isMax && ` → ${cfg.effectPerLevel(level + 1)}`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 flex sm:justify-end">
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => onBuy(cfg.id)}
                    aria-label={
                      isMax
                        ? `${cfg.name} maxed out`
                        : `Upgrade ${cfg.name} for $${cost}`
                    }
                    className={`px-4 py-2.5 rounded-lg font-mono-num text-sm font-bold min-w-[116px] transition-colors whitespace-nowrap ${
                      isMax
                        ? 'bg-[#172332] text-[#7e95ad] border border-[#304258] cursor-default'
                        : canBuy
                          ? 'bg-[#f59e0b] hover:bg-[#fbbf24] text-[#17212d] cursor-pointer shadow-[0_3px_0_#925708]'
                          : 'bg-[#1a2636] text-[#7c90a6] border border-[#32455c] cursor-not-allowed'
                    }`}
                  >
                    {isMax ? 'MAXED' : `Buy $${cost}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
