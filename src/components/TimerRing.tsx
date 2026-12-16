import { useMemo } from 'react';
import { Clock } from 'lucide-react';
import type { TimerMode, TimerPhase, TimerStatus } from '../types/timer';
import { formatClockTime, formatCountdown } from '../utils/time';

interface TimerRingProps {
  remainingMs: number;
  progress: number;
  phase: TimerPhase;
  status: TimerStatus;
  mode: TimerMode;
  projectedEndTimestamp: number;
  targetIsTomorrow: boolean;
  isFocusMode: boolean;
}

const SIZE = 360;
const CENTER = SIZE / 2;
const RADIUS = 160;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const PHASE_PALETTE: Record<
  TimerPhase,
  {
    gradStart: string;
    gradEnd: string;
    glow: string;
    dot: string;
    badgeText: string;
    badgeBg: string;
    digitTint: string;
  }
> = {
  normal: {
    gradStart: '#60A5FA',
    gradEnd: '#818CF8',
    glow: 'rgba(114, 150, 250, 0.56)',
    dot: '#93C5FD',
    badgeText: 'text-sky-200/95',
    badgeBg: 'bg-sky-400/12 border-sky-300/25',
    digitTint: 'text-white',
  },
  warning: {
    gradStart: '#F59E0B',
    gradEnd: '#FCD34D',
    glow: 'rgba(245, 158, 11, 0.6)',
    dot: '#FDE68A',
    badgeText: 'text-amber-100',
    badgeBg: 'bg-amber-400/15 border-amber-300/30',
    digitTint: 'text-[#FFF9EC]',
  },
  overtime: {
    gradStart: '#F43F5E',
    gradEnd: '#FB7185',
    glow: 'rgba(244, 63, 94, 0.68)',
    dot: '#FDA4AF',
    badgeText: 'text-rose-100',
    badgeBg: 'bg-rose-500/18 border-rose-400/35',
    digitTint: 'text-[#FFE8EC]',
  },
};

export function TimerRing({
  remainingMs,
  progress,
  phase,
  status,
  mode,
  projectedEndTimestamp,
  targetIsTomorrow,
  isFocusMode,
}: TimerRingProps) {
  const palette = PHASE_PALETTE[phase];
  const formatted = formatCountdown(remainingMs);
  const endClockStr = formatClockTime(projectedEndTimestamp);

  const clampedProgress = Math.max(0, Math.min(1, progress));
  const strokeDashoffset = CIRCUMFERENCE * (1 - clampedProgress);

  // Leading-edge tip coordinates (starting from 12 o'clock, moving clockwise)
  const tipAngleRad = (-90 + clampedProgress * 360) * (Math.PI / 180);
  const tipX = CENTER + RADIUS * Math.cos(tipAngleRad);
  const tipY = CENTER + RADIUS * Math.sin(tipAngleRad);
  const showTip =
    status !== 'idle' &&
    status !== 'finished' &&
    status !== 'overtime' &&
    clampedProgress > 0.008 &&
    clampedProgress < 0.996;

  // 60 subtle architectural dial ticks positioned closely inside the ring to maximize inner space
  const ticks = useMemo(() => {
    const items: Array<{
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      major: boolean;
    }> = [];
    const outerR = RADIUS - 11;
    for (let i = 0; i < 60; i++) {
      const major = i % 5 === 0;
      const innerR = major ? outerR - 6 : outerR - 2.6;
      const rad = ((i * 6 - 90) * Math.PI) / 180;
      items.push({
        x1: CENTER + innerR * Math.cos(rad),
        y1: CENTER + innerR * Math.sin(rad),
        x2: CENTER + outerR * Math.cos(rad),
        y2: CENTER + outerR * Math.sin(rad),
        major,
      });
    }
    return items;
  }, []);

  const statusLabel = (() => {
    if (status === 'idle') {
      return mode === 'target' ? 'Ziel-Uhrzeit' : 'Dauer';
    }
    if (status === 'paused') return 'Pausiert';
    if (status === 'overtime') return 'Überzug';
    if (status === 'finished') return 'Zeit abgelaufen';
    if (phase === 'warning') return 'Endspurt';
    return 'Läuft';
  })();

  const endLabel = (() => {
    if (status === 'overtime' || status === 'finished') {
      return `Ziel war ${endClockStr}`;
    }
    if (targetIsTomorrow && status === 'idle') {
      return `Ende ${endClockStr} · morgen`;
    }
    return `Ende ${endClockStr}`;
  })();

  // Container-query proportional digit sizing: always maximizes readability inside the ring
  const digitFontSize = formatted.hasHours
    ? formatted.isNegative
      ? 'text-[14.8cqi]'
      : 'text-[16.2cqi]'
    : formatted.isNegative
    ? 'text-[19.8cqi]'
    : 'text-[23cqi]';

  const isExpanded = isFocusMode || status === 'overtime' || status === 'finished';

  return (
    <div
      className={`timer-ring-container relative mx-auto flex shrink-0 items-center justify-center transition-all duration-500 ease-out select-none aspect-square ${
        isExpanded ? 'timer-ring-focus' : 'timer-ring-idle'
      }`}
    >
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="h-full w-full overflow-visible"
        role="img"
        aria-label={`Verbleibende Zeit ${formatted.text}`}
      >
        <defs>
          <linearGradient
            id="timerArcGradient"
            x1="10%"
            y1="0%"
            x2="90%"
            y2="100%"
          >
            <stop offset="0%" stopColor={palette.gradStart} />
            <stop offset="100%" stopColor={palette.gradEnd} />
          </linearGradient>

          <filter id="arcGlow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle horological dial ticks */}
        <g aria-hidden="true">
          {ticks.map((t, idx) => (
            <line
              key={idx}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke="#FFFFFF"
              strokeOpacity={t.major ? 0.16 : 0.05}
              strokeWidth={t.major ? 1.4 : 0.9}
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* Precision hairline track */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          stroke="rgba(255, 255, 255, 0.085)"
          strokeWidth={6.5}
        />

        {/* Overtime / finished calm breathing perimeter */}
        {(status === 'overtime' || status === 'finished') && (
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            stroke="url(#timerArcGradient)"
            strokeWidth={7.5}
            filter="url(#arcGlow)"
            className="animate-overtime-ring"
          />
        )}

        {/* Active progress arc */}
        {status !== 'overtime' && status !== 'finished' && (
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            stroke="url(#timerArcGradient)"
            strokeWidth={status === 'idle' ? 5.5 : 7.5}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
            transform={`rotate(-90 ${CENTER} ${CENTER})`}
            opacity={status === 'idle' ? 0.62 : status === 'paused' ? 0.72 : 1}
            filter="url(#arcGlow)"
            style={{
              transition:
                status === 'idle'
                  ? 'stroke-dashoffset 260ms ease, opacity 300ms ease'
                  : 'opacity 300ms ease',
            }}
          />
        )}

        {/* Luminous leading-edge bead */}
        {showTip && (
          <g>
            <circle
              cx={tipX}
              cy={tipY}
              r={9}
              fill={palette.glow}
              opacity={0.48}
            />
            <circle cx={tipX} cy={tipY} r={4} fill="#FFFFFF" />
          </g>
        )}
      </svg>

      {/* Center readout */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-[9%] text-center">
        {/* Status pill */}
        <div
          className={`mb-[3.5cqi] inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[clamp(10px,3.1cqi,12.5px)] font-semibold tracking-[0.14em] uppercase transition-colors duration-500 ${
            status === 'idle'
              ? 'border-white/[0.09] bg-white/[0.04] text-[#959EB4]'
              : `${palette.badgeBg} ${palette.badgeText}`
          }`}
        >
          {status !== 'idle' && (
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                status === 'running' || status === 'overtime'
                  ? 'animate-pulse'
                  : ''
              }`}
              style={{ backgroundColor: palette.dot }}
            />
          )}
          {statusLabel}
        </div>

        {/* Main countdown digits — high-contrast & proportional to ring */}
        <div
          className={`tabular-nums font-normal leading-none tracking-[-0.035em] drop-shadow-[0_2px_18px_rgba(0,0,0,0.45)] transition-colors duration-500 ${digitFontSize} ${palette.digitTint}`}
        >
          {formatted.text}
        </div>

        {/* Target end-time readout */}
        <div className="mt-[4cqi] inline-flex items-center gap-1.5 text-[clamp(13px,4.4cqi,17px)] font-medium tracking-[0.01em] text-[#B8C0D4]">
          <Clock className="h-[clamp(13px,4cqi,16px)] w-[clamp(13px,4cqi,16px)] text-[#818BA3]" />
          <span className="tabular-nums">{endLabel}</span>
        </div>
      </div>
    </div>
  );
}
