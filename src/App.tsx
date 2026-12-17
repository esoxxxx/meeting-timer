import { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { ModeSetup } from './components/ModeSetup';
import { SettingsPopover } from './components/SettingsPopover';
import { TimerControls } from './components/TimerControls';
import { TimerRing } from './components/TimerRing';
import { useTimer } from './hooks/useTimer';
import { useWakeLock } from './hooks/useWakeLock';
import type { DisplayMode } from './types/timer';
import { unlockAudio } from './utils/sound';

const DISPLAY_MODE_LABELS: Record<DisplayMode, string> = {
  calm: 'Ansicht · Ruhig',
  precise: 'Ansicht · Präzise',
  zen: 'Ansicht · Zen',
};

const NEXT_DISPLAY_MODE: Record<DisplayMode, DisplayMode> = {
  calm: 'precise',
  precise: 'zen',
  zen: 'calm',
};

export default function App() {
  const {
    state,
    settings,
    nowMs,
    remainingMs,
    progress,
    phase,
    projectedEndTimestamp,
    targetIsTomorrow,
    setMode,
    setTitle,
    setDurationMs,
    setTargetTimeStr,
    toggleStartPause,
    reset,
    extend,
    updateSettings,
    cycleDisplayMode,
  } = useTimer();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [modeHintLabel, setModeHintLabel] = useState<string | null>(null);
  const hintTimerRef = useRef<number | null>(null);

  const isActive = state.status === 'running' || state.status === 'overtime';
  const isFocusMode = state.status === 'running';
  const wakeLock = useWakeLock(isActive);

  const handleCycleDisplayMode = useCallback(() => {
    const nextMode = NEXT_DISPLAY_MODE[settings.displayMode];
    cycleDisplayMode();
    setModeHintLabel(DISPLAY_MODE_LABELS[nextMode]);
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
    }
    hintTimerRef.current = window.setTimeout(() => {
      setModeHintLabel(null);
      hintTimerRef.current = null;
    }, 1600);
  }, [settings.displayMode, cycleDisplayMode]);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current !== null) {
        window.clearTimeout(hintTimerRef.current);
      }
    };
  }, []);

  const fullscreenSupported =
    typeof document !== 'undefined' &&
    Boolean(document.documentElement.requestFullscreen);

  const toggleFullscreen = useCallback(() => {
    if (!fullscreenSupported) return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, [fullscreenSupported]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard shortcuts (ignored when typing in inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (isInputFocused || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === 'Space') {
        e.preventDefault();
        toggleStartPause();
      } else if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        handleCycleDisplayMode();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        reset();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        const nextSound = !settings.soundEnabled;
        if (nextSound) unlockAudio();
        updateSettings({ soundEnabled: nextSound });
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    toggleStartPause,
    handleCycleDisplayMode,
    reset,
    settings.soundEnabled,
    updateSettings,
    toggleFullscreen,
  ]);

  // Ambient glow radial gradient based on timer phase
  const ambientGlowStyle = (() => {
    if (phase === 'overtime') {
      return 'radial-gradient(circle, rgba(244, 63, 94, 0.22) 0%, rgba(251, 113, 133, 0.08) 38%, rgba(9, 10, 15, 0) 70%)';
    }
    if (phase === 'warning') {
      return 'radial-gradient(circle, rgba(245, 158, 11, 0.19) 0%, rgba(251, 191, 36, 0.07) 38%, rgba(9, 10, 15, 0) 70%)';
    }
    return 'radial-gradient(circle, rgba(96, 165, 250, 0.14) 0%, rgba(129, 140, 248, 0.06) 40%, rgba(9, 10, 15, 0) 70%)';
  })();

  const hasTitle = state.title.trim().length > 0;
  const showTitleInput = state.status === 'idle' || hasTitle;

  return (
    <div className="safe-area-inset relative flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden bg-[#090A0F]">
      {/* Subtle dynamic ambient glow behind the ring */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed top-1/2 left-1/2 h-[min(120vw,780px)] w-[min(120vw,780px)] -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-1000 ${
          phase === 'overtime' ? 'animate-breathe-glow' : 'opacity-90'
        }`}
        style={{ background: ambientGlowStyle }}
      />

      {/* Top minimal bar */}
      <Header
        soundEnabled={settings.soundEnabled}
        onToggleSound={() => {
          const next = !settings.soundEnabled;
          if (next) unlockAudio();
          updateSettings({ soundEnabled: next });
        }}
        settingsOpen={settingsOpen}
        onToggleSettings={() => setSettingsOpen((prev) => !prev)}
        isFullscreen={isFullscreen}
        fullscreenSupported={fullscreenSupported}
        onToggleFullscreen={toggleFullscreen}
        isFocusMode={isFocusMode}
        wakeLockActive={wakeLock.isActive}
      />

      {/* Main timer stage */}
      <main className="phone-landscape-main relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-4 sm:gap-5 py-2 sm:py-3">
        {/* Optional inline session topic / title */}
        <div
          className={`phone-landscape-title w-full max-w-md text-center transition-all duration-500 ${
            showTitleInput
              ? 'max-h-14 opacity-100'
              : 'pointer-events-none max-h-0 overflow-hidden opacity-0'
          }`}
        >
          <input
            type="text"
            value={state.title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={60}
            placeholder="Thema oder Gruppenarbeit (optional)…"
            aria-label="Thema oder Titel der Sitzung"
            className={`w-full rounded-xl bg-transparent px-3 py-1.5 text-center outline-none transition-all duration-300 placeholder:text-[#565E75] focus:bg-white/[0.04] ${
              isFocusMode && hasTitle
                ? 'text-[19px] sm:text-[22px] font-medium tracking-[-0.01em] text-[#EEF1F8]'
                : 'text-[16px] font-normal text-[#DCE1EC]'
            }`}
          />
        </div>

        {/* Center precision ring */}
        <div className="phone-landscape-ring flex items-center justify-center">
          <TimerRing
            remainingMs={remainingMs}
            progress={progress}
            phase={phase}
            status={state.status}
            mode={state.mode}
            displayMode={settings.displayMode}
            projectedEndTimestamp={projectedEndTimestamp}
            targetIsTomorrow={targetIsTomorrow}
            isFocusMode={isFocusMode}
            onCycleDisplayMode={handleCycleDisplayMode}
            modeHintLabel={modeHintLabel}
          />
        </div>

        {/* Mode setup (visible only while idle) */}
        {state.status === 'idle' && (
          <div className="phone-landscape-setup w-full">
            <ModeSetup
              mode={state.mode}
              durationMs={state.durationMs}
              targetTimeStr={state.targetTimeStr}
              nowMs={nowMs}
              onModeChange={setMode}
              onDurationChange={setDurationMs}
              onTargetTimeChange={setTargetTimeStr}
            />
          </div>
        )}

        {/* Primary controls & quick extend */}
        <div className="phone-landscape-controls">
          <TimerControls
            status={state.status}
            phase={phase}
            onStartPause={toggleStartPause}
            onReset={reset}
            onExtend={extend}
            isFocusMode={isFocusMode}
          />
        </div>
      </main>

      {/* Subtle bottom spacer for balanced vertical optical centering */}
      <footer
        className="phone-landscape-hide-footer relative z-10 hidden sm:block h-4 shrink-0"
        aria-hidden="true"
      />

      {/* Settings popover */}
      <SettingsPopover
        open={settingsOpen}
        settings={settings}
        wakeLockSupported={wakeLock.isSupported}
        onUpdate={updateSettings}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
