export type TimerMode = 'duration' | 'target';

export type TimerStatus = 'idle' | 'running' | 'paused' | 'finished' | 'overtime';

export type TimerPhase = 'normal' | 'warning' | 'overtime';

export type DisplayMode = 'calm' | 'precise' | 'zen';

export interface TimerSettings {
  soundEnabled: boolean;
  warningSoundEnabled: boolean;
  overtimeEnabled: boolean;
  displayMode: DisplayMode;
}

export interface PersistedTimerState {
  mode: TimerMode;
  title: string;
  durationMs: number;
  targetTimeStr: string;
  status: TimerStatus;
  totalMs: number;
  endTimestamp: number | null;
  remainingMsAtPause: number | null;
  warningPlayed: boolean;
  finishPlayed: boolean;
}
