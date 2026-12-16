import {
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface HeaderProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  settingsOpen: boolean;
  onToggleSettings: () => void;
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  onToggleFullscreen: () => void;
  isFocusMode: boolean;
  wakeLockActive: boolean;
}

export function Header({
  soundEnabled,
  onToggleSound,
  settingsOpen,
  onToggleSettings,
  isFullscreen,
  fullscreenSupported,
  onToggleFullscreen,
  isFocusMode,
  wakeLockActive,
}: HeaderProps) {
  return (
    <header
      className={`relative z-30 mx-auto flex w-full max-w-3xl items-center justify-between transition-opacity duration-500 ${
        isFocusMode && !settingsOpen
          ? 'opacity-30 hover:opacity-100 focus-within:opacity-100'
          : 'opacity-100'
      }`}
    >
      {/* Brand mark */}
      <div className="flex items-center gap-2.5 select-none">
        <span className="relative flex h-6 w-6 items-center justify-center">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <circle
              cx="12"
              cy="12"
              r="9"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="2"
            />
            <circle
              cx="12"
              cy="12"
              r="9"
              stroke="url(#brandArc)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="40 57"
              transform="rotate(-90 12 12)"
            />
            <defs>
              <linearGradient id="brandArc" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#60A5FA" />
                <stop offset="100%" stopColor="#A5B4FC" />
              </linearGradient>
            </defs>
          </svg>
        </span>
        <span className="text-[13px] font-medium tracking-[0.06em] uppercase text-[#8E95A9]">
          Meeting Timer
        </span>
        {wakeLockActive && (
          <span
            title="Bildschirm bleibt während des Timers wach"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 text-[10px] font-medium tracking-wider uppercase text-[#7C859C]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
            Wach
          </span>
        )}
      </div>

      {/* Action icons */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Ton stummschalten' : 'Ton aktivieren'}
          title={soundEnabled ? 'Ton an (M)' : 'Ton aus (M)'}
          className={`glass-button flex h-10 w-10 items-center justify-center rounded-full cursor-pointer ${
            soundEnabled ? 'text-[#D6DBE7]' : 'text-[#626A80]'
          }`}
        >
          {soundEnabled ? <Volume2 className="h-[18px] w-[18px]" /> : <VolumeX className="h-[18px] w-[18px]" />}
        </button>

        <button
          type="button"
          onClick={onToggleSettings}
          aria-label="Einstellungen"
          aria-expanded={settingsOpen}
          title="Einstellungen"
          className={`glass-button flex h-10 w-10 items-center justify-center rounded-full cursor-pointer ${
            settingsOpen
              ? 'border-indigo-400/40 bg-indigo-400/15 text-white'
              : 'text-[#D6DBE7]'
          }`}
        >
          <SlidersHorizontal className="h-[17px] w-[17px]" />
        </button>

        {fullscreenSupported && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Vollbild beenden' : 'Vollbildmodus'}
            title={isFullscreen ? 'Vollbild beenden (F)' : 'Vollbild (F)'}
            className="glass-button hidden sm:flex h-10 w-10 items-center justify-center rounded-full text-[#D6DBE7] cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="h-[17px] w-[17px]" />
            ) : (
              <Maximize2 className="h-[17px] w-[17px]" />
            )}
          </button>
        )}
      </div>
    </header>
  );
}
