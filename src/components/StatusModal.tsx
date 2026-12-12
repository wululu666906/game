import React from 'react';
import type { HudSnapshot } from '../game/types';

interface StatusModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onNextOrRetry: () => void;
  onOpenShop: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export const StatusModal: React.FC<StatusModalProps> = ({
  hud,
  onResume,
  onNextOrRetry,
  onOpenShop,
  onRestart,
  onTitle,
}) => {
  const isPause = hud.phase === 'paused';
  const isVictory = hud.phase === 'victory';

  const heading = isPause
    ? 'Shift Paused'
    : isVictory
      ? `Shift ${hud.shiftNumber} Cleared!`
      : 'Morning Bell Rang';

  const subtext = isPause
    ? 'Catch your breath by the hearth — Pinefall streets will wait.'
    : isVictory
      ? `Town streets are wide open! Earned a $${hud.shiftBonusPayout} shift completion bonus.`
      : `Cleared ${hud.clearPercent}% of the ${hud.targetPercent}% target. Keep your coins and upgrades for another run!`;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0b131e]/72"
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-modal-title"
    >
      <div className="w-full max-w-md bg-[#182536] border-2 border-[#d99b4e] rounded-2xl p-6 shadow-[0_22px_54px_rgba(0,0,0,0.65)] text-center">
        <div className="text-xs uppercase tracking-[0.14em] text-[#f5c26b] font-semibold">
          Shift {hud.shiftNumber} &middot; {hud.shiftTitle}
        </div>
        <h2
          id="status-modal-title"
          className="mt-1 font-display text-3xl font-extrabold text-[#faf4ea]"
        >
          {heading}
        </h2>
        <p className="mt-2 text-sm text-[#c4d5e8] leading-relaxed">{subtext}</p>

        {/* Tabular Metrics Strip */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#121d2b] border border-[#ffffff]/10 py-3 px-2">
            <div className="text-[10px] uppercase tracking-wider text-[#9db4ca]">Cleared</div>
            <div className="mt-1 font-mono-num text-xl font-bold text-[#7dd3fc]">
              {hud.clearPercent}%
            </div>
          </div>
          <div className="rounded-xl bg-[#121d2b] border border-[#ffffff]/10 py-3 px-2">
            <div className="text-[10px] uppercase tracking-wider text-[#9db4ca]">Best Drift</div>
            <div className="mt-1 font-mono-num text-xl font-bold text-[#fbbf24]">
              x{hud.bestCombo}
            </div>
          </div>
          <div className="rounded-xl bg-[#121d2b] border border-[#ffffff]/10 py-3 px-2">
            <div className="text-[10px] uppercase tracking-wider text-[#9db4ca]">
              {isVictory ? 'Time' : 'Coins'}
            </div>
            <div className="mt-1 font-mono-num text-xl font-bold text-[#fde68a]">
              {isVictory ? `${hud.clearTimeSeconds}s` : `$${hud.coins}`}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-2.5">
          {isPause ? (
            <>
              <button
                type="button"
                onClick={onResume}
                className="w-full py-3 rounded-lg bg-[#d94336] hover:bg-[#e55245] text-[#fff8f0] font-bold text-base border border-[#f8d38d] cursor-pointer"
              >
                Resume Driving
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onRestart}
                  className="py-2.5 rounded-lg bg-[#23354c] hover:bg-[#2d4360] text-[#faf4ea] font-semibold text-sm cursor-pointer"
                >
                  Restart Shift
                </button>
                <button
                  type="button"
                  onClick={onTitle}
                  className="py-2.5 rounded-lg bg-[#1d2b3e] hover:bg-[#273952] text-[#c7d6e6] font-semibold text-sm cursor-pointer"
                >
                  Title Screen
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onNextOrRetry}
                className="w-full py-3 rounded-lg bg-[#d94336] hover:bg-[#e55245] text-[#fff8f0] font-bold text-base border border-[#f8d38d] cursor-pointer"
              >
                {isVictory ? `Start Shift ${hud.shiftNumber + 1}` : 'Try Shift Again'}
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="py-2.5 rounded-lg bg-[#f59e0b] hover:bg-[#fbbf24] text-[#17212d] font-bold text-sm cursor-pointer"
                >
                  Garage Shop (${hud.coins})
                </button>
                <button
                  type="button"
                  onClick={onTitle}
                  className="py-2.5 rounded-lg bg-[#1d2b3e] hover:bg-[#273952] text-[#c7d6e6] font-semibold text-sm cursor-pointer"
                >
                  Title Screen
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
