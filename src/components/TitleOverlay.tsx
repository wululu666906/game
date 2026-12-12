import React from 'react';
import { SoundOffIcon, SoundOnIcon } from './HudIcons';

interface TitleOverlayProps {
  bestCombo: number;
  savedCoins: number;
  muted: boolean;
  onStart: () => void;
  onToggleMute: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  bestCombo,
  savedCoins,
  muted,
  onStart,
  onToggleMute,
}) => {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 sm:p-10">
      {/* Subtle left-edge and bottom-edge contrast gradients so typography reads cleanly over live 3D town */}
      <div
        className="fixed inset-y-0 left-0 w-[min(560px,78vw)] pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(16, 26, 39, 0.84) 0%, rgba(16, 26, 39, 0.58) 58%, rgba(16, 26, 39, 0) 100%)',
        }}
      />
      <div
        className="fixed inset-x-0 bottom-0 h-24 pointer-events-none"
        style={{
          background:
            'linear-gradient(0deg, rgba(16, 26, 39, 0.78) 0%, rgba(16, 26, 39, 0) 100%)',
        }}
      />

      {/* Top Bar: Quiet Sound Toggle Only */}
      <div className="relative z-10 flex justify-end">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
          className="pointer-events-auto w-11 h-11 rounded-lg bg-[#162231]/90 border border-[#d99b4e]/50 flex items-center justify-center hover:bg-[#1f3045] transition-colors cursor-pointer"
        >
          {muted ? <SoundOffIcon className="w-5 h-5" /> : <SoundOnIcon className="w-5 h-5" />}
        </button>
      </div>

      {/* Main Left-Third Alpine Crest Title Lockup + Primary CTA */}
      <div className="relative z-10 max-w-md my-auto">
        {/* Bespoke Inline SVG Title Emblem */}
        <svg
          viewBox="0 0 420 176"
          className="w-full max-w-[390px] h-auto drop-shadow-[0_6px_18px_rgba(10,18,28,0.65)]"
          role="img"
          aria-label="Pinefall Plow"
        >
          {/* Mountain ridge & pine silhouette emblem */}
          <g transform="translate(8, 6)">
            <path
              d="M12 52 L54 12 L88 42 L124 8 L174 52 Z"
              fill="#273c54"
              stroke="#e9d8bc"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Snow-capped peaks */}
            <path d="M54 12 L41 25 L54 22 L66 26 Z" fill="#f4f8fd" />
            <path d="M124 8 L108 24 L123 20 L139 26 Z" fill="#f4f8fd" />
            {/* Twin alpine pines */}
            <path d="M196 50 L205 24 L214 50 Z" fill="#3a6b5c" stroke="#162231" strokeWidth="1.5" />
            <path d="M212 50 L220 30 L228 50 Z" fill="#2d574a" stroke="#162231" strokeWidth="1.5" />
            {/* Curved snow-plow blade accent sweep */}
            <path
              d="M8 54 C108 54 224 54 340 50 C360 49 376 42 384 32"
              stroke="#f59e0b"
              strokeWidth="4.5"
              strokeLinecap="round"
              fill="none"
            />
          </g>

          {/* Display Wordmark */}
          <text
            x="10"
            y="112"
            fill="#faf4ea"
            stroke="#162231"
            strokeWidth="7"
            paintOrder="stroke fill"
            style={{
              fontFamily: "'Fraunces', Georgia, serif",
              fontWeight: 800,
              fontSize: '56px',
              letterSpacing: '-0.02em',
            }}
          >
            PINEFALL
          </text>
          <text
            x="12"
            y="160"
            fill="#fbbf24"
            stroke="#162231"
            strokeWidth="6.5"
            paintOrder="stroke fill"
            style={{
              fontFamily: "'Fraunces', Georgia, serif",
              fontWeight: 800,
              fontSize: '46px',
              letterSpacing: '0.06em',
            }}
          >
            PLOW
          </text>
        </svg>

        <p className="mt-3 text-[15px] leading-relaxed text-[#e6edf5] max-w-sm">
          Clear cozy mountain streets before the morning bell, chain snowy drift combos, and tune up your rig at the Plow Garage.
        </p>

        {/* Primary Action Button */}
        <div className="mt-6 flex items-center gap-4">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="pointer-events-auto px-7 py-3.5 rounded-lg bg-[#d94336] hover:bg-[#e55245] active:translate-y-[1px] text-[#fff8f0] font-bold text-base tracking-wide border-2 border-[#f8d38d] shadow-[0_6px_0_#7d1f18,0_12px_24px_rgba(0,0,0,0.4)] transition-transform cursor-pointer whitespace-nowrap"
          >
            Start Plowing
          </button>

          {(savedCoins > 0 || bestCombo > 1) && (
            <div className="text-xs text-[#dce7f4] font-mono-num leading-snug">
              <div>Garage Fund: ${savedCoins}</div>
              {bestCombo > 1 && <div>Best Drift: x{bestCombo}</div>}
            </div>
          )}
        </div>
      </div>

      {/* Single Flat Borderless Control-Hint Line in Bottom Safe Margin */}
      <div className="relative z-10 flex items-center justify-between text-xs sm:text-[13px] text-[#e6eef7] tracking-wide">
        <p className="drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
          WASD / Arrows Drive &middot; Space Drift &middot; Shift Boost &middot; B Garage Shop &middot; Esc Pause
        </p>
      </div>
    </div>
  );
};
