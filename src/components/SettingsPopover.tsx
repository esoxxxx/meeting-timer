import { useEffect } from 'react';
import { Bell, Clock4, Eye, Volume2, X } from 'lucide-react';
import type { DisplayMode, TimerSettings } from '../types/timer';
import { playFinishGong, unlockAudio } from '../utils/sound';

interface SettingsPopoverProps {
  open: boolean;
  settings: TimerSettings;
  wakeLockSupported: boolean;
  onUpdate: (patch: Partial<TimerSettings>) => void;
  onClose: () => void;
}

const DISPLAY_MODE_OPTIONS: Array<{
  value: DisplayMode;
  label: string;
  description: string;
}> = [
  {
    value: 'calm',
    label: 'Ruhig',
    description:
      'Nur ganze Minuten ohne Sekunden-Flackern – Sekunden erst ab der letzten Minute.',
  },
  {
    value: 'precise',
    label: 'Präzise',
    description: 'Durchgängig sekundengenaue Anzeige mit laufender Ring-Spitze.',
  },
  {
    value: 'zen',
    label: 'Zen',
    description:
      'Maximale Ruhe im Meeting: nur Fortschrittsring und feste Ziel-Uhrzeit.',
  },
];

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}

function ToggleRow({
  label,
  description,
  checked,
  disabled = false,
  onChange,
}: ToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`flex w-full items-center justify-between gap-4 rounded-xl px-2.5 py-2.5 text-left transition-colors ${
        disabled
          ? 'opacity-40 cursor-not-allowed'
          : 'hover:bg-white/[0.04] cursor-pointer'
      }`}
    >
      <div className="min-w-0">
        <div className="text-[13.5px] font-medium text-[#ECEFF6]">{label}</div>
        <div className="mt-0.5 text-[11.5px] leading-snug text-[#7D869E]">
          {description}
        </div>
      </div>
      <span
        className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors duration-200 ${
          checked ? 'bg-sky-400/80' : 'bg-white/[0.12]'
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform duration-200 ${
            checked ? 'translate-x-[19px]' : 'translate-x-[3px]'
          }`}
        />
      </span>
    </button>
  );
}

export function SettingsPopover({
  open,
  settings,
  wakeLockSupported,
  onUpdate,
  onClose,
}: SettingsPopoverProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeModeInfo =
    DISPLAY_MODE_OPTIONS.find((opt) => opt.value === settings.displayMode) ??
    DISPLAY_MODE_OPTIONS[0];

  const handleTestSound = () => {
    unlockAudio();
    playFinishGong();
  };

  return (
    <>
      {/* Click-outside backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Popover panel */}
      <div
        role="dialog"
        aria-label="Timer-Einstellungen"
        className="fixed top-16 right-4 left-4 z-50 mx-auto max-h-[calc(100dvh-5rem)] max-w-sm overflow-y-auto rounded-3xl border border-white/[0.11] bg-[#11131B]/95 p-4 shadow-[0_24px_70px_rgba(0,0,0,0.65)] backdrop-blur-2xl sm:left-auto sm:right-6 sm:w-[350px]"
      >
        <div className="mb-3 flex items-center justify-between px-2">
          <h2 className="text-[13px] font-semibold tracking-[0.06em] uppercase text-[#A4ACC0]">
            Einstellungen
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#8E95A9] hover:bg-white/[0.08] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Display mode 3-way selector */}
        <div className="mb-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[12.5px] font-medium text-[#ECEFF6]">
            <Eye className="h-3.5 w-3.5 text-sky-300" />
            <span>Anzeige-Modus</span>
          </div>

          <div
            role="radiogroup"
            aria-label="Anzeige-Modus wählen"
            className="grid grid-cols-3 gap-1 rounded-xl bg-white/[0.04] p-1"
          >
            {DISPLAY_MODE_OPTIONS.map((opt) => {
              const selected = settings.displayMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onUpdate({ displayMode: opt.value })}
                  className={`rounded-lg py-1.5 text-[12.5px] font-medium transition-all duration-150 cursor-pointer ${
                    selected
                      ? 'bg-sky-400/20 text-white shadow-[0_1px_8px_rgba(0,0,0,0.28)] ring-1 ring-sky-300/30'
                      : 'text-[#8E95A9] hover:text-[#DCE1EC]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <p className="mt-2 text-[11.5px] leading-snug text-[#8A93AA]">
            {activeModeInfo.description}
          </p>
          <p className="mt-1 text-[11px] text-[#66708A]">
            Tipp: Direktes Tippen auf den Ring wechselt die Ansicht.
          </p>
        </div>

        <div className="space-y-1">
          <ToggleRow
            label="Sanfter Gong bei Ablauf"
            description="Ruhiger Zweiklang bei 00:00 (komplett offline)"
            checked={settings.soundEnabled}
            onChange={(soundEnabled) => {
              if (soundEnabled) unlockAudio();
              onUpdate({ soundEnabled });
            }}
          />

          <ToggleRow
            label="Hinweis im Endspurt"
            description="Dezenter Einzelton bei den letzten 15 % der Zeit"
            checked={settings.warningSoundEnabled}
            disabled={!settings.soundEnabled}
            onChange={(warningSoundEnabled) =>
              onUpdate({ warningSoundEnabled })
            }
          />

          <ToggleRow
            label="Überzug weiterzählen"
            description="Zählt nach 00:00 im roten Bereich hoch"
            checked={settings.overtimeEnabled}
            onChange={(overtimeEnabled) => onUpdate({ overtimeEnabled })}
          />
        </div>

        {/* Sound preview action */}
        <div className="mt-3 border-t border-white/[0.07] pt-3">
          <button
            type="button"
            onClick={handleTestSound}
            className="glass-button flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-[13px] font-medium text-[#DCE1EC] hover:text-white cursor-pointer"
          >
            <Volume2 className="h-4 w-4 text-sky-300" />
            Gong testen
          </button>
        </div>

        {/* Subtle status & desktop shortcuts */}
        <div className="mt-3.5 space-y-2 rounded-2xl bg-white/[0.025] px-3 py-2.5 text-[11.5px] text-[#788099]">
          <div className="flex items-center gap-2">
            <Bell className="h-3.5 w-3.5 shrink-0 text-[#66708A]" />
            <span>
              {wakeLockSupported
                ? 'Display bleibt bei aktivem Timer automatisch wach.'
                : 'Display-Wachhalten wird von diesem Browser nicht unterstützt.'}
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <Clock4 className="h-3.5 w-3.5 shrink-0 text-[#66708A]" />
            <span>
              Kürzel: <kbd className="text-[#B4BCD0]">Leertaste</kbd> Start/Pause ·{' '}
              <kbd className="text-[#B4BCD0]">V</kbd> Ansicht ·{' '}
              <kbd className="text-[#B4BCD0]">R</kbd> Reset ·{' '}
              <kbd className="text-[#B4BCD0]">M</kbd> Ton ·{' '}
              <kbd className="text-[#B4BCD0]">F</kbd> Vollbild
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
