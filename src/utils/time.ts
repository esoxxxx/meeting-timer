export interface TargetTimeResolution {
  timestamp: number;
  durationMs: number;
  isTomorrow: boolean;
}

export interface TimeSlotSuggestion {
  label: string;
  value: string;
}

export function pad2(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

export function formatClockTime(timestampMs: number): string {
  const date = new Date(timestampMs);
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatCountdown(remainingMs: number): {
  text: string;
  isNegative: boolean;
  hasHours: boolean;
} {
  if (remainingMs < 0) {
    const overtimeSec = Math.floor(Math.abs(remainingMs) / 1000);
    const hours = Math.floor(overtimeSec / 3600);
    const minutes = Math.floor((overtimeSec % 3600) / 60);
    const seconds = overtimeSec % 60;

    if (hours > 0) {
      return {
        text: `+${hours}:${pad2(minutes)}:${pad2(seconds)}`,
        isNegative: true,
        hasHours: true,
      };
    }

    return {
      text: `+${pad2(minutes)}:${pad2(seconds)}`,
      isNegative: true,
      hasHours: false,
    };
  }

  const totalSec = Math.ceil(remainingMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  if (hours > 0) {
    return {
      text: `${hours}:${pad2(minutes)}:${pad2(seconds)}`,
      isNegative: false,
      hasHours: true,
    };
  }

  return {
    text: `${pad2(minutes)}:${pad2(seconds)}`,
    isNegative: false,
    hasHours: false,
  };
}

export function parseTargetTimeToTimestamp(
  hhmm: string,
  nowMs: number
): TargetTimeResolution | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  const candidate = new Date(nowMs);
  candidate.setHours(hours, minutes, 0, 0);

  let isTomorrow = false;
  if (candidate.getTime() <= nowMs + 1000) {
    candidate.setDate(candidate.getDate() + 1);
    isTomorrow = true;
  }

  const timestamp = candidate.getTime();
  return {
    timestamp,
    durationMs: Math.max(1000, timestamp - nowMs),
    isTomorrow,
  };
}

export function getNextQuarterHourSlots(
  nowMs: number,
  count = 4
): TimeSlotSuggestion[] {
  const minOffsetMs = 3 * 60 * 1000;
  const base = new Date(nowMs + minOffsetMs);
  base.setSeconds(0, 0);

  const currentMinutes = base.getMinutes();
  const remainder = currentMinutes % 15;
  const minutesToAdd = remainder === 0 ? 0 : 15 - remainder;
  base.setMinutes(currentMinutes + minutesToAdd);

  const slots: TimeSlotSuggestion[] = [];
  for (let i = 0; i < count; i++) {
    const slotDate = new Date(base.getTime() + i * 15 * 60 * 1000);
    const formatted = `${pad2(slotDate.getHours())}:${pad2(slotDate.getMinutes())}`;
    slots.push({
      label: formatted,
      value: formatted,
    });
  }
  return slots;
}

export function getDefaultTargetTime(nowMs: number): string {
  const slots = getNextQuarterHourSlots(nowMs, 2);
  return slots[1]?.value ?? slots[0]?.value ?? '12:00';
}

export function formatHumanDuration(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  if (totalSec < 60) {
    return `${totalSec} Sek`;
  }
  const totalMin = Math.round(totalSec / 60);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;

  if (hours === 0) {
    return `${mins} Min`;
  }
  if (mins === 0) {
    return `${hours} Std`;
  }
  return `${hours} Std ${mins} Min`;
}

export function getWarningThresholdMs(totalMs: number): number {
  if (totalMs <= 0) return 0;
  if (totalMs <= 60_000) {
    return Math.max(3_000, totalMs * 0.25);
  }
  return Math.min(5 * 60 * 1000, Math.max(30 * 1000, totalMs * 0.15));
}

export function splitDurationMs(durationMs: number): {
  hours: number;
  minutes: number;
  seconds: number;
} {
  const totalSec = Math.max(0, Math.round(durationMs / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { hours, minutes, seconds };
}

export interface CalmDisplayParts {
  primary: string;
  unit: string | null;
  isSeconds: boolean;
  isHoursMinutes: boolean;
  isNegative: boolean;
  tabLabel: string;
}

/**
 * Formats remaining time for the distraction-free "Ruhig" mode:
 * - > 1 min remaining: rounded-up whole minutes ("19" + "MIN") or "1:15" + "STD : MIN"
 * - <= 1 min remaining: seamless transition to precise seconds ("00:59" ... "00:00")
 * - Overtime: first 60s as "+00:XX", afterwards calm "+1" + "MIN", "+2" + "MIN"
 */
export function formatCalmDisplay(
  remainingMs: number,
  options?: { isIdle?: boolean; preserveIdleSeconds?: boolean }
): CalmDisplayParts {
  const isIdle = Boolean(options?.isIdle);
  const preserveIdleSeconds = Boolean(options?.preserveIdleSeconds);

  if (remainingMs < 0) {
    const overtimeSec = Math.floor(Math.abs(remainingMs) / 1000);
    if (overtimeSec < 60) {
      const precise = formatCountdown(remainingMs);
      return {
        primary: precise.text,
        unit: null,
        isSeconds: true,
        isHoursMinutes: false,
        isNegative: true,
        tabLabel: precise.text,
      };
    }

    const overtimeMin = Math.floor(overtimeSec / 60);
    if (overtimeMin <= 60) {
      return {
        primary: `+${overtimeMin}`,
        unit: 'MIN',
        isSeconds: false,
        isHoursMinutes: false,
        isNegative: true,
        tabLabel: `+${overtimeMin} min`,
      };
    }

    const hours = Math.floor(overtimeMin / 60);
    const mins = overtimeMin % 60;
    return {
      primary: `+${hours}:${pad2(mins)}`,
      unit: 'STD : MIN',
      isSeconds: false,
      isHoursMinutes: true,
      isNegative: true,
      tabLabel: mins > 0 ? `+${hours}h ${mins}m` : `+${hours}h`,
    };
  }

  if (remainingMs <= 0) {
    return {
      primary: '00:00',
      unit: null,
      isSeconds: true,
      isHoursMinutes: false,
      isNegative: false,
      tabLabel: '00:00',
    };
  }

  const totalSec = Math.ceil(remainingMs / 1000);

  // If user configured custom non-zero seconds in Duration idle mode, show exact seconds
  if (isIdle && preserveIdleSeconds && totalSec % 60 !== 0) {
    const precise = formatCountdown(remainingMs);
    return {
      primary: precise.text,
      unit: null,
      isSeconds: true,
      isHoursMinutes: false,
      isNegative: false,
      tabLabel: precise.text,
    };
  }

  // Exactly 1 minute in idle looks cleaner as "1 MIN" than "01:00"
  if (isIdle && totalSec === 60) {
    return {
      primary: '1',
      unit: 'MIN',
      isSeconds: false,
      isHoursMinutes: false,
      isNegative: false,
      tabLabel: '1 min',
    };
  }

  // Final minute (<= 60s): smooth transition to precise seconds
  if (totalSec <= 60) {
    const precise = formatCountdown(remainingMs);
    return {
      primary: precise.text,
      unit: null,
      isSeconds: true,
      isHoursMinutes: false,
      isNegative: false,
      tabLabel: precise.text,
    };
  }

  const totalMin = Math.ceil(totalSec / 60);
  if (totalMin <= 60) {
    return {
      primary: String(totalMin),
      unit: 'MIN',
      isSeconds: false,
      isHoursMinutes: false,
      isNegative: false,
      tabLabel: `${totalMin} min`,
    };
  }

  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return {
    primary: `${hours}:${pad2(mins)}`,
    unit: 'STD : MIN',
    isSeconds: false,
    isHoursMinutes: true,
    isNegative: false,
    tabLabel: mins > 0 ? `${hours}h ${mins}m` : `${hours}h`,
  };
}

