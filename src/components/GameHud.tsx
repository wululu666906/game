import React from 'react';
import type { FloatingEvent, HudSnapshot, InputState } from '../game/types';
import {
  BoostBoltIcon,
  CoinIcon,
  PauseIcon,
  RestartIcon,
  SnowflakeIcon,
  SoundOffIcon,
  SoundOnIcon,
  WrenchIcon,
} from './HudIcons';

interface GameHudProps {
  hud: HudSnapshot;
  floatingEvents: FloatingEvent[];
  onOpenShop: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onTouchChange: (patch: Partial<InputState>) => void;
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  floatingEvents,
  onOpenShop,
  onTogglePause,
  onRestart,
  onToggleMute,
  onTouchChange,
}) => {
  const lowTime = hud.timeRemaining <= 20;
  const clearWidthPct = Math.min(100, Math.max(0, (hud.clearPercent / hud.targetPercent) * 100));

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 sm:p-5">
      {/* TOP PERIMETER ROW */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left World-Matched Timber & Slate Status Cluster */}
        <div className="bg-[#162231]/90 border-2 border-[#c88d48]/75 rounded-xl px-3 py-2 sm:px-4 sm:py-3 shadow-[0_6px_20px_rgba(8,14,22,0.5)] min-w-0 w-[198px] sm:w-auto sm:min-w-[268px]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <SnowflakeIcon className="w-5 h-5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-[0.12em] text-[#b9cde2] font-semibold">
                  Shift {hud.shiftNumber} &middot; {hud.shiftTitle}
                </div>
                <div className="flex items-baseline gap-2">
                  <span
                    className="font-mono-num text-2xl font-bold text-[#faf4ea] leading-none"
                    data-testid="hud-clear-percent"
                  >
                    {hud.clearPercent}%
                  </span>
                  <span className="text-xs text-[#c2d4e7] font-mono-num">
                    / {hud.targetPercent}% goal
                  </span>
                </div>
              </div>
            </div>

            <div className="text-right">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#b9cde2] font-semibold">
                Bell
              </div>
              <div
                className={`font-mono-num text-xl font-bold leading-none ${
                  lowTime ? 'text-[#ff7869]' : 'text-[#fde68a]'
                }`}
                data-testid="hud-timer"
              >
                {formatClock(hud.timeRemaining)}
              </div>
            </div>
          </div>

          {/* Snow Clear Progress Bar */}
          <div className="mt-2.5 h-2.5 w-full rounded-full bg-[#0e1621] border border-[#3a4f66] overflow-hidden">
            <div
              className="h-full bg-[#6ec1f8] transition-transform duration-150 origin-left"
              style={{ transform: `scaleX(${clearWidthPct / 100})` }}
            />
          </div>

          {/* Coin Readout */}
          <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-[#ffffff]/12">
            <div className="flex items-center gap-2">
              <CoinIcon className="w-5 h-5 shrink-0" />
              <span
                className="font-mono-num text-xl font-bold text-[#fcd34d]"
                data-testid="hud-coins"
              >
                ${hud.coins}
              </span>
            </div>
            <div className="text-xs text-[#c7d6e6] font-mono-num">
              Best x{hud.bestCombo}
            </div>
          </div>
        </div>

        {/* Top-Center Transient Drift Combo & Garage Prompt */}
        <div className="hidden sm:flex flex-col items-center gap-2 pt-1 min-w-[210px]">
          {hud.comboActive && (
            <div
              className="bg-[#1b293b]/95 border-2 border-[#f59e0b] rounded-xl px-4 py-2 text-center shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
              data-testid="hud-combo"
            >
              <div className="flex items-baseline justify-center gap-2">
                <span className="font-display text-2xl font-extrabold text-[#fbbf24] leading-none">
                  x{hud.comboMultiplier}
                </span>
                <span className="text-xs font-bold uppercase tracking-[0.1em] text-[#faf4ea]">
                  {hud.isDrifting ? 'Snow Drift!' : 'Plow Chain'}
                </span>
              </div>
              <div className="mt-1 font-mono-num text-xs text-[#fde68a]">
                +{hud.comboPoints} pts banking
              </div>
              <div className="mt-1.5 h-1.5 w-36 rounded-full bg-[#0e1621] overflow-hidden">
                <div
                  className="h-full bg-[#f59e0b] origin-left"
                  style={{ transform: `scaleX(${hud.comboTimerRatio})` }}
                />
              </div>
            </div>
          )}

          {hud.inGarageZone && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenShop();
              }}
              className="pointer-events-auto px-4 py-1.5 rounded-lg bg-[#d9822b] hover:bg-[#e5923c] text-[#17212d] font-bold text-xs tracking-wide border border-[#fde68a] shadow-md cursor-pointer whitespace-nowrap"
            >
              Plow Garage Ready &middot; Press B to Upgrade
            </button>
          )}
        </div>

        {/* Top-Right Compact Utility Controls */}
        <div className="flex flex-wrap justify-end items-center gap-1.5 sm:gap-2 max-w-[155px] sm:max-w-none">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenShop();
            }}
            aria-label="Open Garage Shop (B)"
            className="pointer-events-auto relative h-10 sm:h-11 px-2.5 sm:px-3.5 rounded-lg bg-[#162231]/90 hover:bg-[#22344b] border-2 border-[#d99b4e]/85 text-[#faf4ea] flex items-center gap-1.5 sm:gap-2 font-semibold text-xs sm:text-sm shadow-[0_4px_12px_rgba(0,0,0,0.4)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <WrenchIcon className="w-4 h-4 shrink-0" />
            <span>Shop</span>
            <span className="hidden sm:inline font-mono-num text-[11px] text-[#f5c26b]">[B]</span>
            {hud.affordableUpgrades > 0 && (
              <span
                className="ml-0.5 px-1.5 py-0.5 rounded bg-[#d94336] text-[#fff8f0] font-mono-num text-[11px] font-bold leading-none"
                aria-label={`${hud.affordableUpgrades} upgrades affordable`}
              >
                {hud.affordableUpgrades}
              </span>
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={hud.muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
            className="pointer-events-auto w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[#162231]/90 hover:bg-[#22344b] border border-[#5e748c]/70 flex items-center justify-center transition-colors cursor-pointer"
          >
            {hud.muted ? <SoundOffIcon className="w-5 h-5" /> : <SoundOnIcon className="w-5 h-5" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            aria-label="Pause game (P)"
            className="pointer-events-auto w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[#162231]/90 hover:bg-[#22344b] border border-[#5e748c]/70 flex items-center justify-center transition-colors cursor-pointer"
          >
            <PauseIcon className="w-5 h-5" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="Restart shift (R)"
            className="pointer-events-auto w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[#162231]/90 hover:bg-[#22344b] border border-[#5e748c]/70 flex items-center justify-center transition-colors cursor-pointer"
          >
            <RestartIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* CENTER-UPPER FLOATING SCORE / COMBO POPS (Non-blocking) */}
      <div className="fixed left-1/2 top-[24%] z-10 pointer-events-none">
        {floatingEvents.map((ev) => (
          <div
            key={ev.id}
            className={`animate-float-pop font-display font-bold text-lg sm:text-xl whitespace-nowrap drop-shadow-[0_3px_6px_rgba(0,0,0,0.85)] ${
              ev.tone === 'combo'
                ? 'text-[#fbbf24]'
                : ev.tone === 'bonus'
                  ? 'text-[#7dd3fc]'
                  : 'text-[#fef08a]'
            }`}
          >
            {ev.text}
          </div>
        ))}
      </div>

      {/* BOTTOM PERIMETER ROW */}
      <div className="flex items-end justify-between gap-2 sm:gap-4">
        {/* Bottom-Left Compact Speed & Turbo Boost Meter */}
        <div className="bg-[#162231]/90 border-2 border-[#4e657d]/80 rounded-xl px-3 py-2 sm:px-4 sm:py-2.5 shadow-[0_6px_16px_rgba(8,14,22,0.5)] min-w-[136px] sm:min-w-[196px]">
          <div className="flex items-baseline justify-between gap-2 sm:gap-3">
            <div className="flex items-baseline gap-1">
              <span
                className="font-mono-num text-xl sm:text-2xl font-bold text-[#faf4ea] leading-none"
                data-testid="hud-speed"
              >
                {hud.speedKmh}
              </span>
              <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-[#9db4ca]">
                km/h
              </span>
            </div>

            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#f5c26b]">
              {hud.isBoosting
                ? 'Turbo'
                : hud.onIce
                  ? 'Ice'
                  : hud.isDrifting
                    ? 'Drift'
                    : 'Plow'}
            </span>
          </div>

          <div className="mt-1.5 sm:mt-2 flex items-center gap-1.5 sm:gap-2">
            <BoostBoltIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <div className="flex-1 h-2 sm:h-2.5 rounded-full bg-[#0e1621] border border-[#3a4f66] overflow-hidden">
              <div
                className={`h-full origin-left ${
                  hud.isBoosting ? 'bg-[#fb923c]' : 'bg-[#f59e0b]'
                }`}
                style={{ transform: `scaleX(${hud.boostRatio})` }}
              />
            </div>
            <span className="hidden sm:inline text-[10px] font-mono-num text-[#b7cade]">Shift</span>
          </div>
        </div>

        {/* Bottom-Right Quiet Control Hint (Desktop) */}
        <div className="hidden md:block text-xs text-[#f2f6fb] bg-[#162231]/78 px-3.5 py-2 rounded-lg border border-[#ffffff]/12">
          WASD Drive &middot; Space Drift &middot; Shift Boost &middot; B Shop
        </div>

        {/* Compact Touch Driving Controls (Narrow / Mobile Viewports Only) */}
        <div className="md:hidden pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Steer Left"
            onPointerDown={() => onTouchChange({ left: true, forward: true })}
            onPointerUp={() => onTouchChange({ left: false, forward: false })}
            onPointerLeave={() => onTouchChange({ left: false, forward: false })}
            className="w-11 h-11 rounded-lg bg-[#162231]/90 border border-[#d99b4e]/60 text-[#faf4ea] font-bold text-base"
          >
            &larr;
          </button>
          <button
            type="button"
            aria-label="Drive Forward"
            onPointerDown={() => onTouchChange({ forward: true })}
            onPointerUp={() => onTouchChange({ forward: false })}
            onPointerLeave={() => onTouchChange({ forward: false })}
            className="w-11 h-11 rounded-lg bg-[#d94336]/95 border border-[#f8d38d] text-[#faf4ea] font-bold text-xs"
          >
            Go
          </button>
          <button
            type="button"
            aria-label="Drift"
            onPointerDown={() => onTouchChange({ drift: true, forward: true })}
            onPointerUp={() => onTouchChange({ drift: false, forward: false })}
            onPointerLeave={() => onTouchChange({ drift: false, forward: false })}
            className="w-11 h-11 rounded-lg bg-[#d9822b]/95 border border-[#fde68a] text-[#17212d] font-bold text-xs"
          >
            Drift
          </button>
          <button
            type="button"
            aria-label="Steer Right"
            onPointerDown={() => onTouchChange({ right: true, forward: true })}
            onPointerUp={() => onTouchChange({ right: false, forward: false })}
            onPointerLeave={() => onTouchChange({ right: false, forward: false })}
            className="w-11 h-11 rounded-lg bg-[#162231]/90 border border-[#d99b4e]/60 text-[#faf4ea] font-bold text-base"
          >
            &rarr;
          </button>
        </div>
      </div>
    </div>
  );
};
