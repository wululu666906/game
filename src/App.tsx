import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { ShopModal } from './components/ShopModal';
import { StatusModal } from './components/StatusModal';
import { TitleOverlay } from './components/TitleOverlay';
import { SnowPlowEngine } from './game/SnowPlowEngine';
import type { FloatingEvent, HudSnapshot, InputState, UpgradeId } from './game/types';
import { DEFAULT_UPGRADES } from './game/upgrades';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  shiftNumber: 1,
  shiftTitle: 'Morning Flurries',
  clearPercent: 0,
  targetPercent: 85,
  timeRemaining: 120,
  coins: 0,
  totalCoinsEarned: 0,
  speedKmh: 0,
  boostRatio: 0.75,
  isDrifting: false,
  isBoosting: false,
  onIce: false,
  inGarageZone: false,
  comboActive: false,
  comboMultiplier: 1,
  comboPoints: 0,
  comboTimerRatio: 0,
  bestCombo: 1,
  snowmenBonked: 0,
  tilesClearedTotal: 0,
  upgrades: { ...DEFAULT_UPGRADES },
  affordableUpgrades: 0,
  muted: false,
  lastBankedCoins: 0,
  shiftBonusPayout: 0,
  clearTimeSeconds: 0,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SnowPlowEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [floatingEvents, setFloatingEvents] = useState<FloatingEvent[]>([]);

  const handleFloatingEvent = useCallback((ev: FloatingEvent) => {
    setFloatingEvents((prev) => [...prev.slice(-3), ev]);
    window.setTimeout(() => {
      setFloatingEvents((prev) => prev.filter((item) => item.id !== ev.id));
    }, 1100);
  }, []);

  // Mount Three.js WebGL scene strictly once outside re-rendering React HUD
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const engine = new SnowPlowEngine(
      mountEl,
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onFloatingEvent: handleFloatingEvent,
      },
      autostart
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleFloatingEvent]);

  const handleStart = useCallback(() => engineRef.current?.startGame(), []);
  const handleTogglePause = useCallback(() => engineRef.current?.togglePause(), []);
  const handleOpenShop = useCallback(() => engineRef.current?.setPhase('shop'), []);
  const handleCloseShop = useCallback(() => engineRef.current?.setPhase('playing'), []);
  const handleRestart = useCallback(() => engineRef.current?.restartShift(), []);
  const handleTitle = useCallback(() => engineRef.current?.returnToTitle(), []);
  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);
  const handleBuyUpgrade = useCallback((id: UpgradeId) => {
    engineRef.current?.buyUpgrade(id);
  }, []);
  const handleTouchChange = useCallback((patch: Partial<InputState>) => {
    engineRef.current?.setTouchInput(patch);
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#15202e]">
      {/* Isolated Full-Viewport WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 w-full h-full"
        aria-label="3D Isometric Snow-Plowing Mountain Town"
      />

      {/* Title Screen Overlay */}
      {hud.phase === 'title' && (
        <TitleOverlay
          bestCombo={hud.bestCombo}
          savedCoins={hud.coins}
          muted={hud.muted}
          onStart={handleStart}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Active Playing HUD */}
      {hud.phase !== 'title' && (
        <GameHud
          hud={hud}
          floatingEvents={floatingEvents}
          onOpenShop={handleOpenShop}
          onTogglePause={handleTogglePause}
          onRestart={handleRestart}
          onToggleMute={handleToggleMute}
          onTouchChange={handleTouchChange}
        />
      )}

      {/* Garage Upgrade Shop Modal */}
      {hud.phase === 'shop' && (
        <ShopModal hud={hud} onBuy={handleBuyUpgrade} onClose={handleCloseShop} />
      )}

      {/* Pause / Shift Complete / Shift Ended Modal */}
      {(hud.phase === 'paused' || hud.phase === 'victory' || hud.phase === 'gameover') && (
        <StatusModal
          hud={hud}
          onResume={handleTogglePause}
          onNextOrRetry={handleStart}
          onOpenShop={handleOpenShop}
          onRestart={handleRestart}
          onTitle={handleTitle}
        />
      )}
    </main>
  );
}
