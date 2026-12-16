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
