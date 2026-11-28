'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { TaskRef } from '@/lib/types';

export interface ActiveLog {
  id: string;
  taskId: string;
  startTime: string;
  task: TaskRef;
}

interface TimerState {
  active: ActiveLog | null;
  /** Current time in ms, updated every second while a timer runs. */
  now: number;
  /** Incremented whenever data changed, so pages know to reload. */
  version: number;
  start: (taskId: string) => Promise<void>;
  stop: () => Promise<void>;
  refresh: () => void;
}

const TimerContext = createContext<TimerState | null>(null);

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const [active, setActive] = useState<ActiveLog | null>(null);
  const [now, setNow] = useState(0);
  const [version, setVersion] = useState(0);

  // The running timer lives on the server (startTime), so it survives refreshes and other devices.
  const loadActive = useCallback(async () => {
    try {
      const r = await api<{ timeLog: ActiveLog | null }>('/api/time-logs/active');
      setNow(Date.now());
      setActive(r.timeLog);
    } catch {
      /* the page that needs data will surface its own error */
    }
  }, []);

  useEffect(() => {
    loadActive();
  }, [loadActive]);

  // Tick once per second only while a timer is running.
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);

  const start = useCallback(async (taskId: string) => {
    const r = await api<{ timeLog: ActiveLog }>('/api/time-logs/start', { method: 'POST', body: { taskId } });
    setNow(Date.now());
    setActive(r.timeLog);
    setVersion((v) => v + 1);
  }, []);

  const stop = useCallback(async () => {
    await api('/api/time-logs/stop', { method: 'POST' });
    setActive(null);
    setVersion((v) => v + 1);
  }, []);

  const refresh = useCallback(() => {
    setVersion((v) => v + 1);
    loadActive();
  }, [loadActive]);

  const value = useMemo(
    () => ({ active, now, version, start, stop, refresh }),
    [active, now, version, start, stop, refresh],
  );
  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useTimer(): TimerState {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used inside TimerProvider');
  return ctx;
}

/** Seconds elapsed in the running session (0 if nothing runs). */
export function elapsedSeconds(active: ActiveLog | null, now: number): number {
  if (!active) return 0;
  return Math.max(0, Math.floor((now - new Date(active.startTime).getTime()) / 1000));
}
