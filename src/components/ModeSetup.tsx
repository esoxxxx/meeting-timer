import { useState } from 'react';
import { Check, Minus, Pencil, Plus } from 'lucide-react';
import type { TimerMode } from '../types/timer';
import {
  formatClockTime,
  formatHumanDuration,
  getNextQuarterHourSlots,
  parseTargetTimeToTimestamp,
  splitDurationMs,
} from '../utils/time';

interface ModeSetupProps {
  mode: TimerMode;
  durationMs: number;
  targetTimeStr: string;
  nowMs: number;
  onModeChange: (mode: TimerMode) => void;
  onDurationChange: (ms: number) => void;
  onTargetTimeChange: (hhmm: string) => void;
}

const DURATION_PRESETS_MIN = [5, 10, 15, 20, 30, 45, 60];

export function ModeSetup({
  mode,
  durationMs,
  targetTimeStr,
  nowMs,
  onModeChange,
  onDurationChange,
  onTargetTimeChange,
}: ModeSetupProps) {
  const [editingCustom, setEditingCustom] = useState(false);
  const parts = splitDurationMs(durationMs);

  const [customHours, setCustomHours] = useState(String(parts.hours));
  const [customMinutes, setCustomMinutes] = useState(String(parts.minutes));
  const [customSeconds, setCustomSeconds] = useState(String(parts.seconds));

  const openCustomEditor = () => {
    const p = splitDurationMs(durationMs);
    setCustomHours(String(p.hours));
    setCustomMinutes(String(p.minutes));
    setCustomSeconds(String(p.seconds));
    setEditingCustom(true);
  };

  const applyCustomDuration = () => {
    const h = Math.max(0, Math.min(23, parseInt(customHours || '0', 10) || 0));
    const m = Math.max(0, Math.min(59, parseInt(customMinutes || '0', 10) || 0));
    const s = Math.max(0, Math.min(59, parseInt(customSeconds || '0', 10) || 0));
    const totalMs = (h * 3600 + m * 60 + s) * 1000;
    if (totalMs >= 5000) {
      onDurationChange(totalMs);
    }
    setEditingCustom(false);
  };

  const nudgeDuration = (deltaMs: number) => {
    const next = Math.max(60_000, durationMs + deltaMs);
    onDurationChange(next);
  };

  const nudgeTargetTime = (deltaMin: number) => {
    const resolved = parseTargetTimeToTimestamp(targetTimeStr, nowMs);
    const baseTs = resolved ? resolved.timestamp : nowMs + 15 * 60 * 1000;
    const shifted = baseTs + deltaMin * 60 * 1000;
    onTargetTimeChange(formatClockTime(shifted));
  };

  const quarterSlots = getNextQuarterHourSlots(nowMs, 4);
  const targetResolved = parseTargetTimeToTimestamp(targetTimeStr, nowMs);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-3.5">
      {/* Segmented mode switch */}
      <div
        role="tablist"
        aria-label="Timer-Modus wählen"
        className="glass-panel inline-grid grid-cols-2 rounded-full p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'duration'}
          onClick={() => {
            setEditingCustom(false);
            onModeChange('duration');
          }}
          className={`rounded-full px-5 py-1.5 text-[13px] font-medium transition-all duration-200 cursor-pointer ${
            mode === 'duration'
              ? 'bg-white/[0.11] text-white shadow-[0_1px_10px_rgba(0,0,0,0.25)]'
              : 'text-[#8E95A9] hover:text-[#D6DBE7]'
          }`}
        >
          Dauer
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'target'}
          onClick={() => {
            setEditingCustom(false);
            onModeChange('target');
          }}
          className={`rounded-full px-5 py-1.5 text-[13px] font-medium transition-all duration-200 cursor-pointer ${
            mode === 'target'
              ? 'bg-white/[0.11] text-white shadow-[0_1px_10px_rgba(0,0,0,0.25)]'
              : 'text-[#8E95A9] hover:text-[#D6DBE7]'
          }`}
        >
          Ziel-Uhrzeit
        </button>
      </div>

      {/* Mode content */}
      {mode === 'duration' ? (
        <div className="flex w-full flex-col items-center gap-3">
          {/* Quick preset pills */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            {DURATION_PRESETS_MIN.map((min) => {
              const presetMs = min * 60 * 1000;
              const isSelected = durationMs === presetMs && !editingCustom;
              return (
                <button
                  key={min}
                  type="button"
                  onClick={() => {
                    setEditingCustom(false);
                    onDurationChange(presetMs);
                  }}
                  className={`tabular-nums min-h-[38px] rounded-full border px-3.5 py-1.5 text-[13.5px] font-medium transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'border-sky-400/50 bg-sky-400/18 text-sky-50 shadow-[0_0_20px_rgba(96,165,250,0.18)]'
                      : 'border-white/[0.085] bg-white/[0.035] text-[#A8B0C4] hover:border-white/[0.17] hover:bg-white/[0.075] hover:text-white'
                  }`}
                >
                  {min}m
                </button>
              );
            })}
          </div>

          {/* Fine-tune & custom duration input */}
          {!editingCustom ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => nudgeDuration(-5 * 60 * 1000)}
                aria-label="5 Minuten abziehen"
                className="glass-button tabular-nums whitespace-nowrap min-h-[38px] rounded-full px-3 sm:px-3.5 py-1.5 text-[13px] text-[#A8B0C4] hover:text-white cursor-pointer"
              >
                -5m
              </button>
              <button
                type="button"
                onClick={() => nudgeDuration(-60 * 1000)}
                aria-label="1 Minute abziehen"
                className="glass-button flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#A8B0C4] hover:text-white cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={openCustomEditor}
                className="glass-button inline-flex min-h-[38px] whitespace-nowrap items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-1.5 text-[13px] font-medium text-[#D0D6E4] hover:text-white cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5 shrink-0 text-[#8891A8]" />
                Eigene Zeit
              </button>
              <button
                type="button"
                onClick={() => nudgeDuration(60 * 1000)}
                aria-label="1 Minute hinzufügen"
                className="glass-button flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#A8B0C4] hover:text-white cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => nudgeDuration(5 * 60 * 1000)}
                aria-label="5 Minuten hinzufügen"
                className="glass-button tabular-nums whitespace-nowrap min-h-[38px] rounded-full px-3 sm:px-3.5 py-1.5 text-[13px] text-[#A8B0C4] hover:text-white cursor-pointer"
              >
                +5m
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                applyCustomDuration();
              }}
              className="glass-panel flex items-center gap-2 rounded-2xl px-3.5 py-2"
            >
              <label className="flex flex-col items-center">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={23}
                  value={customHours}
                  onChange={(e) => setCustomHours(e.target.value)}
                  aria-label="Stunden"
                  className="tabular-nums w-12 rounded-lg bg-white/[0.07] py-1.5 text-center text-[16px] font-medium text-white outline-none focus:ring-1 focus:ring-sky-400/60"
                />
                <span className="mt-0.5 text-[10px] uppercase tracking-wider text-[#7A8299]">
                  Std
                </span>
              </label>
              <span className="mb-3 text-sm text-[#7A8299]">:</span>
              <label className="flex flex-col items-center">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={59}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  aria-label="Minuten"
                  autoFocus
                  className="tabular-nums w-12 rounded-lg bg-white/[0.07] py-1.5 text-center text-[16px] font-medium text-white outline-none focus:ring-1 focus:ring-sky-400/60"
                />
                <span className="mt-0.5 text-[10px] uppercase tracking-wider text-[#7A8299]">
                  Min
                </span>
              </label>
              <span className="mb-3 text-sm text-[#7A8299]">:</span>
              <label className="flex flex-col items-center">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={59}
                  value={customSeconds}
                  onChange={(e) => setCustomSeconds(e.target.value)}
                  aria-label="Sekunden"
                  className="tabular-nums w-12 rounded-lg bg-white/[0.07] py-1.5 text-center text-[16px] font-medium text-white outline-none focus:ring-1 focus:ring-sky-400/60"
                />
                <span className="mt-0.5 text-[10px] uppercase tracking-wider text-[#7A8299]">
                  Sek
                </span>
              </label>
              <button
                type="submit"
                aria-label="Eigene Dauer übernehmen"
                className="mb-3 ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-sky-400/22 text-sky-100 hover:bg-sky-400/32 cursor-pointer"
              >
                <Check className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      ) : (
        <div className="flex w-full flex-col items-center gap-3">
          {/* Target clock picker with quick +/- 5m steppers */}
          <div className="glass-panel flex items-center gap-2 rounded-2xl px-3 py-2">
            <button
              type="button"
              onClick={() => nudgeTargetTime(-5)}
              aria-label="Ziel-Uhrzeit um 5 Minuten vorverlegen"
              className="glass-button tabular-nums rounded-xl px-2.5 py-1.5 text-[12px] text-[#9EA6BA] hover:text-white cursor-pointer"
            >
              -5m
            </button>

            <input
              type="time"
              value={targetTimeStr}
              onChange={(e) => {
                if (e.target.value) {
                  onTargetTimeChange(e.target.value);
                }
              }}
              aria-label="Ziel-Uhrzeit auswählen"
              className="tabular-nums rounded-xl bg-white/[0.06] px-3 py-1.5 text-[18px] font-medium tracking-tight text-white outline-none focus:ring-1 focus:ring-sky-400/50"
            />

            <button
              type="button"
              onClick={() => nudgeTargetTime(5)}
              aria-label="Ziel-Uhrzeit um 5 Minuten nach hinten verschieben"
              className="glass-button tabular-nums rounded-xl px-2.5 py-1.5 text-[12px] text-[#9EA6BA] hover:text-white cursor-pointer"
            >
              +5m
            </button>
          </div>

          {/* Smart next quarter-hour suggestions + live duration preview */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            {quarterSlots.map((slot) => {
              const isSelected = targetTimeStr === slot.value;
              return (
                <button
                  key={slot.value}
                  type="button"
                  onClick={() => onTargetTimeChange(slot.value)}
                  className={`tabular-nums min-h-[38px] rounded-full border px-3.5 py-1.5 text-[13.5px] font-medium transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'border-sky-400/50 bg-sky-400/18 text-sky-50 shadow-[0_0_20px_rgba(96,165,250,0.18)]'
                      : 'border-white/[0.085] bg-white/[0.035] text-[#A8B0C4] hover:border-white/[0.17] hover:bg-white/[0.075] hover:text-white'
                  }`}
                >
                  {slot.label}
                </button>
              );
            })}
          </div>

          {targetResolved && (
            <p className="text-[12px] text-[#7D859B]">
              {targetResolved.isTomorrow ? 'Morgen · ' : ''}
              in {formatHumanDuration(targetResolved.durationMs)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
