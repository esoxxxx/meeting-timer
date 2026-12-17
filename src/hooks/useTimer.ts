import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DisplayMode,
  PersistedTimerState,
  TimerMode,
  TimerPhase,
  TimerSettings,
  TimerStatus,
} from '../types/timer';
import {
  formatCalmDisplay,
  formatClockTime,
  formatCountdown,
  getDefaultTargetTime,
  getWarningThresholdMs,
  parseTargetTimeToTimestamp,
} from '../utils/time';
import {
  playFinishGong,
  playWarningChime,
  unlockAudio,
} from '../utils/sound';

const STATE_STORAGE_KEY = 'meeting-timer.state.v1';
const SETTINGS_STORAGE_KEY = 'meeting-timer.settings.v1';
const DEFAULT_DURATION_MS = 20 * 60 * 1000;

const DEFAULT_SETTINGS: TimerSettings = {
  soundEnabled: true,
  warningSoundEnabled: true,
  overtimeEnabled: true,
  displayMode: 'calm',
};

const DISPLAY_MODE_ORDER: DisplayMode[] = ['calm', 'precise', 'zen'];

function isValidDisplayMode(value: unknown): value is DisplayMode {
  return value === 'calm' || value === 'precise' || value === 'zen';
}

function loadSettings(): TimerSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<TimerSettings>;
    return {
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_SETTINGS.soundEnabled,
      warningSoundEnabled:
        typeof parsed.warningSoundEnabled === 'boolean'
          ? parsed.warningSoundEnabled
          : DEFAULT_SETTINGS.warningSoundEnabled,
      overtimeEnabled:
        typeof parsed.overtimeEnabled === 'boolean'
          ? parsed.overtimeEnabled
          : DEFAULT_SETTINGS.overtimeEnabled,
      displayMode: isValidDisplayMode(parsed.displayMode)
        ? parsed.displayMode
        : DEFAULT_SETTINGS.displayMode,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadInitialState(nowMs: number, settings: TimerSettings): PersistedTimerState {
  const fallback: PersistedTimerState = {
    mode: 'duration',
    title: '',
    durationMs: DEFAULT_DURATION_MS,
    targetTimeStr: getDefaultTargetTime(nowMs),
    status: 'idle',
    totalMs: DEFAULT_DURATION_MS,
    endTimestamp: null,
    remainingMsAtPause: null,
    warningPlayed: false,
    finishPlayed: false,
  };

  try {
    const raw = localStorage.getItem(STATE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedTimerState>;

    const state: PersistedTimerState = {
      mode: parsed.mode === 'target' ? 'target' : 'duration',
      title: typeof parsed.title === 'string' ? parsed.title : '',
      durationMs:
        typeof parsed.durationMs === 'number' && parsed.durationMs >= 1000
          ? parsed.durationMs
          : DEFAULT_DURATION_MS,
      targetTimeStr:
        typeof parsed.targetTimeStr === 'string' &&
        /^\d{2}:\d{2}$/.test(parsed.targetTimeStr)
          ? parsed.targetTimeStr
          : getDefaultTargetTime(nowMs),
      status:
        parsed.status === 'running' ||
        parsed.status === 'paused' ||
        parsed.status === 'finished' ||
        parsed.status === 'overtime'
          ? parsed.status
          : 'idle',
      totalMs:
        typeof parsed.totalMs === 'number' && parsed.totalMs >= 1000
          ? parsed.totalMs
          : DEFAULT_DURATION_MS,
      endTimestamp:
        typeof parsed.endTimestamp === 'number' ? parsed.endTimestamp : null,
      remainingMsAtPause:
        typeof parsed.remainingMsAtPause === 'number'
          ? parsed.remainingMsAtPause
          : null,
      warningPlayed: Boolean(parsed.warningPlayed),
      finishPlayed: Boolean(parsed.finishPlayed),
    };

    // Reconcile restored active timer if it expired while closed
    if (
      (state.status === 'running' || state.status === 'overtime') &&
      state.endTimestamp !== null
    ) {
      const rem = state.endTimestamp - nowMs;
      if (rem <= 0) {
        state.status = settings.overtimeEnabled ? 'overtime' : 'finished';
        state.finishPlayed = true;
        state.warningPlayed = true;
      }
    }

    return state;
  } catch {
    return fallback;
  }
}

export function useTimer() {
  const [settings, setSettings] = useState<TimerSettings>(() => loadSettings());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [state, setState] = useState<PersistedTimerState>(() =>
    loadInitialState(Date.now(), loadSettings())
  );

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const stateRef = useRef(state);
  stateRef.current = state;

  // Persist settings
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota issues
    }
  }, [settings]);

  // Persist timer state
  useEffect(() => {
    try {
      localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  // If user toggles overtime setting while already finished or in overtime, adapt cleanly
  useEffect(() => {
    setState((prev) => {
      if (prev.status === 'overtime' && !settings.overtimeEnabled) {
        return { ...prev, status: 'finished' };
      }
      if (
        prev.status === 'finished' &&
        settings.overtimeEnabled &&
        prev.endTimestamp !== null
      ) {
        return { ...prev, status: 'overtime' };
      }
      return prev;
    });
  }, [settings.overtimeEnabled]);

  const isTicking = state.status === 'running' || state.status === 'overtime';

  // Evaluate transitions (warning chime & finish gong)
  const evaluateTick = useCallback((currentNow: number) => {
    const cur = stateRef.current;
    const cfg = settingsRef.current;

    if (cur.status !== 'running' || cur.endTimestamp === null) return;

    const remaining = cur.endTimestamp - currentNow;
    const warnThreshold = getWarningThresholdMs(cur.totalMs);

    if (remaining <= 0) {
      if (!cur.finishPlayed && cfg.soundEnabled) {
        playFinishGong();
      }
      const nextStatus: TimerStatus = cfg.overtimeEnabled
        ? 'overtime'
        : 'finished';

      setState((prev) => {
        if (prev.status !== 'running') return prev;
        return {
          ...prev,
          status: nextStatus,
          warningPlayed: true,
          finishPlayed: true,
        };
      });
      return;
    }

    if (
      remaining <= warnThreshold &&
      !cur.warningPlayed &&
      cur.totalMs > warnThreshold
    ) {
      if (cfg.soundEnabled && cfg.warningSoundEnabled) {
        playWarningChime();
      }
      setState((prev) =>
        prev.warningPlayed ? prev : { ...prev, warningPlayed: true }
      );
    }
  }, []);

  // 60fps animation frame while running/overtime + background interval fallback
  useEffect(() => {
    if (!isTicking) {
      // Keep live clock & target previews accurate every second while idle/paused
      const id = window.setInterval(() => {
        setNowMs(Date.now());
      }, 1000);
      return () => window.clearInterval(id);
    }

    let rafId = 0;
    const loop = () => {
      const t = Date.now();
      setNowMs(t);
      evaluateTick(t);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    // Background tab fallback so sounds still fire when rAF is throttled
    const bgId = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      evaluateTick(t);
    }, 500);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(bgId);
    };
  }, [isTicking, evaluateTick]);

  // Derived time calculations
  const targetResolution = useMemo(
    () => parseTargetTimeToTimestamp(state.targetTimeStr, nowMs),
    [state.targetTimeStr, nowMs]
  );

  const remainingMs = useMemo(() => {
    if (state.status === 'idle') {
      if (state.mode === 'target') {
        return targetResolution?.durationMs ?? 0;
      }
      return state.durationMs;
    }

    if (state.status === 'paused') {
      return state.remainingMsAtPause ?? state.durationMs;
    }

    if (state.status === 'finished') {
      return 0;
    }

    if (state.endTimestamp !== null) {
      return state.endTimestamp - nowMs;
    }

    return 0;
  }, [state, targetResolution, nowMs]);

  const effectiveTotalMs = useMemo(() => {
    if (state.status === 'idle') {
      return state.mode === 'target'
        ? targetResolution?.durationMs ?? 1000
        : state.durationMs;
    }
    return Math.max(1000, state.totalMs);
  }, [state.status, state.mode, state.durationMs, state.totalMs, targetResolution]);

  const progress = useMemo(() => {
    if (state.status === 'idle') return 1;
    if (state.status === 'finished' || state.status === 'overtime') return 0;
    return Math.max(0, Math.min(1, remainingMs / effectiveTotalMs));
  }, [state.status, remainingMs, effectiveTotalMs]);

  const phase: TimerPhase = useMemo(() => {
    if (state.status === 'overtime' || state.status === 'finished') {
      return 'overtime';
    }
    if (state.status === 'idle') {
      return 'normal';
    }
    const threshold = getWarningThresholdMs(effectiveTotalMs);
    if (remainingMs <= threshold) {
      return 'warning';
    }
    return 'normal';
  }, [state.status, remainingMs, effectiveTotalMs]);

  const projectedEndTimestamp = useMemo(() => {
    if (
      (state.status === 'running' ||
        state.status === 'overtime' ||
        state.status === 'finished') &&
      state.endTimestamp !== null
    ) {
      return state.endTimestamp;
    }
    if (state.status === 'paused') {
      return nowMs + (state.remainingMsAtPause ?? 0);
    }
    // Idle
    if (state.mode === 'target' && targetResolution) {
      return targetResolution.timestamp;
    }
    return nowMs + state.durationMs;
  }, [state, nowMs, targetResolution]);

  // Sync browser tab title while active (calm in 'calm' & 'zen' modes to avoid tab flickering)
  useEffect(() => {
    if (state.status === 'idle') {
      document.title = state.title.trim()
        ? `${state.title.trim()} · Meeting Timer`
        : 'Meeting Timer';
      return;
    }

    const prefix = state.status === 'paused' ? '⏸ ' : '';
    const suffix = state.title.trim()
      ? ` · ${state.title.trim()}`
      : ' · Meeting Timer';

    let timeLabel: string;
    if (settings.displayMode === 'zen') {
      timeLabel =
        state.status === 'overtime' || state.status === 'finished'
          ? 'Überzug'
          : `Bis ${formatClockTime(projectedEndTimestamp)}`;
    } else if (settings.displayMode === 'calm') {
      timeLabel = formatCalmDisplay(remainingMs).tabLabel;
    } else {
      timeLabel = formatCountdown(remainingMs).text;
    }

    const nextTitle = `${prefix}${timeLabel}${suffix}`;
    if (document.title !== nextTitle) {
      document.title = nextTitle;
    }
  }, [
    state.status,
    state.title,
    remainingMs,
    settings.displayMode,
    projectedEndTimestamp,
  ]);

  // Actions
  const setMode = useCallback((mode: TimerMode) => {
    setState((prev) => {
      if (prev.status !== 'idle') return prev;
      if (mode === 'target') {
        const now = Date.now();
        const existing = parseTargetTimeToTimestamp(prev.targetTimeStr, now);
        return {
          ...prev,
          mode,
          targetTimeStr: existing ? prev.targetTimeStr : getDefaultTargetTime(now),
        };
      }
      return { ...prev, mode };
    });
  }, []);

  const setTitle = useCallback((title: string) => {
    setState((prev) => ({ ...prev, title }));
  }, []);

  const setDurationMs = useCallback((ms: number) => {
    const clamped = Math.max(5_000, Math.min(24 * 60 * 60 * 1000, ms));
    setState((prev) => {
      if (prev.status !== 'idle') return prev;
      return {
        ...prev,
        durationMs: clamped,
        totalMs: clamped,
      };
    });
  }, []);

  const setTargetTimeStr = useCallback((hhmm: string) => {
    setState((prev) => {
      if (prev.status !== 'idle') return prev;
      return {
        ...prev,
        targetTimeStr: hhmm,
      };
    });
  }, []);

  const start = useCallback(() => {
    unlockAudio();
    const now = Date.now();
    setNowMs(now);

    setState((prev) => {
      if (prev.status === 'paused' && prev.remainingMsAtPause !== null) {
        const endTs = now + prev.remainingMsAtPause;
        const warnThreshold = getWarningThresholdMs(prev.totalMs);
        return {
          ...prev,
          status: 'running',
          endTimestamp: endTs,
          remainingMsAtPause: null,
          warningPlayed: prev.remainingMsAtPause <= warnThreshold,
        };
      }

      if (prev.mode === 'target') {
        const resolved = parseTargetTimeToTimestamp(prev.targetTimeStr, now);
        if (!resolved || resolved.durationMs < 1000) return prev;
        return {
          ...prev,
          status: 'running',
          totalMs: resolved.durationMs,
          endTimestamp: resolved.timestamp,
          remainingMsAtPause: null,
          warningPlayed: false,
          finishPlayed: false,
        };
      }

      if (prev.durationMs < 1000) return prev;
      return {
        ...prev,
        status: 'running',
        totalMs: prev.durationMs,
        endTimestamp: now + prev.durationMs,
        remainingMsAtPause: null,
        warningPlayed: false,
        finishPlayed: false,
      };
    });
  }, []);

  const pause = useCallback(() => {
    const now = Date.now();
    setNowMs(now);

    setState((prev) => {
      if (prev.status !== 'running' || prev.endTimestamp === null) return prev;
      const rem = Math.max(0, prev.endTimestamp - now);
      return {
        ...prev,
        status: 'paused',
        endTimestamp: null,
        remainingMsAtPause: rem,
      };
    });
  }, []);

  const toggleStartPause = useCallback(() => {
    const cur = stateRef.current;
    if (cur.status === 'running') {
      pause();
    } else if (cur.status === 'idle' || cur.status === 'paused') {
      start();
    } else {
      // Finished or overtime: clicking main button resets cleanly
      setState((prev) => ({
        ...prev,
        status: 'idle',
        endTimestamp: null,
        remainingMsAtPause: null,
        warningPlayed: false,
        finishPlayed: false,
      }));
    }
  }, [pause, start]);

  const reset = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    setState((prev) => ({
      ...prev,
      status: 'idle',
      totalMs: prev.durationMs,
      endTimestamp: null,
      remainingMsAtPause: null,
      warningPlayed: false,
      finishPlayed: false,
    }));
  }, []);

  const extend = useCallback((deltaMs: number) => {
    unlockAudio();
    const now = Date.now();
    setNowMs(now);

    setState((prev) => {
      if (prev.status === 'idle') {
        if (prev.mode === 'duration') {
          const nextDur = Math.max(60_000, prev.durationMs + deltaMs);
          return { ...prev, durationMs: nextDur, totalMs: nextDur };
        }
        const resolved = parseTargetTimeToTimestamp(prev.targetTimeStr, now);
        if (!resolved) return prev;
        const shifted = resolved.timestamp + deltaMs;
        return { ...prev, targetTimeStr: formatClockTime(shifted) };
      }

      if (prev.status === 'running' && prev.endTimestamp !== null) {
        const nextEnd = prev.endTimestamp + deltaMs;
        const nextRemaining = nextEnd - now;
        const nextTotal = Math.max(prev.totalMs + deltaMs, nextRemaining);
        const warnThreshold = getWarningThresholdMs(nextTotal);
        return {
          ...prev,
          endTimestamp: nextEnd,
          totalMs: nextTotal,
          targetTimeStr:
            prev.mode === 'target' ? formatClockTime(nextEnd) : prev.targetTimeStr,
          warningPlayed: nextRemaining <= warnThreshold ? prev.warningPlayed : false,
        };
      }

      if (prev.status === 'paused' && prev.remainingMsAtPause !== null) {
        const nextRem = prev.remainingMsAtPause + deltaMs;
        const nextTotal = Math.max(prev.totalMs + deltaMs, nextRem);
        const warnThreshold = getWarningThresholdMs(nextTotal);
        return {
          ...prev,
          remainingMsAtPause: nextRem,
          totalMs: nextTotal,
          warningPlayed: nextRem <= warnThreshold ? prev.warningPlayed : false,
        };
      }

      // If finished or in overtime: resume cleanly with +deltaMs from now
      const nextEnd = now + deltaMs;
      return {
        ...prev,
        status: 'running',
        totalMs: deltaMs,
        endTimestamp: nextEnd,
        remainingMsAtPause: null,
        targetTimeStr:
          prev.mode === 'target' ? formatClockTime(nextEnd) : prev.targetTimeStr,
        warningPlayed: false,
        finishPlayed: false,
      };
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<TimerSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const cycleDisplayMode = useCallback(() => {
    setSettings((prev) => {
      const idx = DISPLAY_MODE_ORDER.indexOf(prev.displayMode);
      const next = DISPLAY_MODE_ORDER[(idx + 1) % DISPLAY_MODE_ORDER.length];
      return { ...prev, displayMode: next };
    });
  }, []);

  return {
    state,
    settings,
    nowMs,
    remainingMs,
    effectiveTotalMs,
    progress,
    phase,
    projectedEndTimestamp,
    targetIsTomorrow: state.mode === 'target' && Boolean(targetResolution?.isTomorrow),
    setMode,
    setTitle,
    setDurationMs,
    setTargetTimeStr,
    start,
    pause,
    toggleStartPause,
    reset,
    extend,
    updateSettings,
    cycleDisplayMode,
  };
}
