import { Pause, Play, RotateCcw } from 'lucide-react';
import type { TimerPhase, TimerStatus } from '../types/timer';

interface TimerControlsProps {
  status: TimerStatus;
  phase: TimerPhase;
  onStartPause: () => void;
  onReset: () => void;
  onExtend: (deltaMs: number) => void;
  isFocusMode: boolean;
}

export function TimerControls({
  status,
  phase,
  onStartPause,
  onReset,
  onExtend,
  isFocusMode,
}: TimerControlsProps) {
  const isIdle = status === 'idle';
  const isRunning = status === 'running';
  const isEnded = status === 'overtime' || status === 'finished';

  const primaryLabel = isRunning
    ? 'Pausieren'
    : status === 'paused'
    ? 'Weiter'
    : isEnded
    ? 'Beenden'
    : 'Starten';

  const primaryButtonClass = isEnded
    ? 'bg-rose-500/90 text-white hover:bg-rose-500 shadow-[0_8px_32px_rgba(244,63,94,0.32)]'
    : isRunning
    ? phase === 'warning'
      ? 'border border-amber-300/25 bg-amber-400/15 text-amber-100 hover:bg-amber-400/22'
      : 'border border-white/15 bg-white/[0.09] text-white hover:bg-white/[0.14]'
    : 'bg-[#F5F7FA] text-[#090A0F] hover:bg-white shadow-[0_8px_30px_rgba(255,255,255,0.14)]';

  return (
    <div className="flex flex-col items-center gap-3.5">
      {/* Primary transport controls */}
      <div className="flex items-center justify-center gap-3">
        {!isIdle && !isEnded && (
          <button
            type="button"
            onClick={onReset}
            aria-label="Timer zurücksetzen"
            title="Zurücksetzen (R)"
            className={`glass-button flex h-12 w-12 items-center justify-center rounded-full text-[#C8CFDE] hover:text-white cursor-pointer ${
              isFocusMode ? 'opacity-50 hover:opacity-100' : 'opacity-100'
            }`}
          >
            <RotateCcw className="h-[18px] w-[18px]" />
          </button>
        )}

        <button
          type="button"
          onClick={onStartPause}
          className={`inline-flex h-13 min-w-[164px] items-center justify-center gap-2.5 rounded-full px-8 text-[15px] font-medium tracking-[-0.01em] transition-all duration-200 active:scale-[0.97] cursor-pointer ${primaryButtonClass}`}
        >
          {isRunning ? (
            <Pause className="h-[18px] w-[18px] fill-current" />
          ) : isEnded ? (
            <RotateCcw className="h-[17px] w-[17px]" />
          ) : (
            <Play className="h-[18px] w-[18px] fill-current translate-x-[1px]" />
          )}
          <span>{primaryLabel}</span>
        </button>
      </div>

      {/* Quick extend controls while active / paused / ended */}
      {!isIdle && (
        <div
          className={`flex items-center gap-2.5 transition-opacity duration-500 ${
            isFocusMode
              ? 'opacity-55 hover:opacity-100 focus-within:opacity-100'
              : 'opacity-100'
          }`}
        >
          <button
            type="button"
            onClick={() => onExtend(60 * 1000)}
            className="glass-button tabular-nums min-h-[40px] rounded-full px-4.5 py-2 text-[13.5px] font-medium text-[#C8CFDE] hover:text-white cursor-pointer"
          >
            +1 Min
          </button>
          <button
            type="button"
            onClick={() => onExtend(5 * 60 * 1000)}
            className="glass-button tabular-nums min-h-[40px] rounded-full px-4.5 py-2 text-[13.5px] font-medium text-[#C8CFDE] hover:text-white cursor-pointer"
          >
            +5 Min
          </button>
        </div>
      )}
    </div>
  );
}
