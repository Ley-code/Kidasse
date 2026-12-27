import { useEffect } from "react";

/** Keeps the screen on while a service is being marked or followed. */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;

    async function claim() {
      if (!("wakeLock" in navigator) || cancelled) return;
      try {
        lock = await navigator.wakeLock.request("screen");
      } catch {
        lock = null;
      }
    }

    function onVisible() {
      if (document.visibilityState === "visible") void claim();
    }

    void claim();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release();
    };
  }, []);
}
