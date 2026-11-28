'use client';

import { useState } from 'react';
import { errorMessage } from '@/lib/api';
import { formatClock } from '@/lib/format';
import { elapsedSeconds, useTimer } from '@/context/TimerContext';
import { useToast } from '@/context/ToastContext';

/** Sticky banner shown on every page while a timer is running. */
export default function TimerBar() {
  const { active, now, stop } = useTimer();
  const { notify } = useToast();
  const [busy, setBusy] = useState(false);

  if (!active) return null;

  async function onStop() {
    setBusy(true);
    try {
      await stop();
      notify('Timer stopped');
    } catch (e) {
      notify(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sticky top-0 z-40 border-b border-indigo-200 bg-indigo-600 text-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2 text-sm">
        <div className="flex min-w-0 items-center gap-3">
          <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-red-400" />
          <span className="truncate">
            Tracking: <strong>{active.task.title}</strong>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-base tabular-nums">{formatClock(elapsedSeconds(active, now))}</span>
          <button
            onClick={onStop}
            disabled={busy}
            className="rounded-md bg-white px-3 py-1 font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-60"
          >
            Stop
          </button>
        </div>
      </div>
    </div>
  );
}
