import { useEffect, useRef, useState } from 'react';

export function useWakeLock(shouldKeepAwake: boolean) {
  const isSupported =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [isActive, setIsActive] = useState(false);
  const sentinelRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    if (!isSupported) return;

    let cancelled = false;

    const requestLock = async () => {
      if (
        !shouldKeepAwake ||
        cancelled ||
        document.visibilityState !== 'visible'
      ) {
        return;
      }
      if (sentinelRef.current && !sentinelRef.current.released) {
        return;
      }
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (cancelled) {
          await sentinel.release();
          return;
        }
        sentinelRef.current = sentinel;
        setIsActive(true);

        sentinel.addEventListener('release', () => {
          if (sentinelRef.current === sentinel) {
            sentinelRef.current = null;
          }
          setIsActive(false);
        });
      } catch {
        setIsActive(false);
      }
    };

    const releaseLock = async () => {
      if (sentinelRef.current) {
        const current = sentinelRef.current;
        sentinelRef.current = null;
        try {
          await current.release();
        } catch {
          // Already released
        }
      }
      setIsActive(false);
    };

    if (shouldKeepAwake) {
      void requestLock();
    } else {
      void releaseLock();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && shouldKeepAwake) {
        void requestLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void releaseLock();
    };
  }, [shouldKeepAwake, isSupported]);

  return { isSupported, isActive };
}
