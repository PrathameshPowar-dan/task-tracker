'use client';

import { useEffect, useMemo, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { formatClock, formatDateTime, formatHuman } from '@/lib/format';
import { TimeLog } from '@/lib/types';
import { elapsedSeconds, useTimer } from '@/context/TimerContext';
import { useToast } from '@/context/ToastContext';

export default function LogsPage() {
  const { version, active, now } = useTimer();
  const { notify } = useToast();
  const [logs, setLogs] = useState<TimeLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [taskId, setTaskId] = useState('');

  useEffect(() => {
    let cancelled = false;
    api<{ timeLogs: TimeLog[] }>('/api/time-logs')
      .then((r) => {
        if (!cancelled) setLogs(r.timeLogs);
      })
      .catch((e) => notify(errorMessage(e), 'error'))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [version, notify]);

  const secondsOf = (l: TimeLog) =>
    l.endTime ? (l.durationSeconds ?? 0) : active && active.id === l.id ? elapsedSeconds(active, now) : 0;

  // Total time per task, built from the logs (a running session counts live).
  const totals = useMemo(() => {
    const map = new Map<string, { title: string; seconds: number; sessions: number }>();
    for (const l of logs) {
      const secs = l.endTime ? (l.durationSeconds ?? 0) : active && active.id === l.id ? elapsedSeconds(active, now) : 0;
      const row = map.get(l.taskId) ?? { title: l.task.title, seconds: 0, sessions: 0 };
      row.seconds += secs;
      row.sessions += 1;
      map.set(l.taskId, row);
    }
    return [...map.entries()].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.seconds - a.seconds);
  }, [logs, active, now]);

  const visible = taskId ? logs.filter((l) => l.taskId === taskId) : logs;

  if (loading) return <p className="text-sm text-slate-500">Loading time logs...</p>;

  return (
    <div className="space-y-6">
      <section>
        <h2 className="mb-3 text-lg font-semibold">Total time per task</h2>
        {totals.length === 0 ? (
          <p className="text-sm text-slate-500">No time tracked yet. Start a timer from the Tasks page.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {totals.map((t) => (
              <div key={t.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="truncate font-medium">{t.title}</p>
                <p className="mt-1 text-2xl font-semibold text-indigo-600">{formatHuman(t.seconds)}</p>
                <p className="text-xs text-slate-500">
                  {t.sessions} session{t.sessions === 1 ? '' : 's'}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">All sessions</h2>
          <select
            value={taskId}
            onChange={(e) => setTaskId(e.target.value)}
            aria-label="Filter by task"
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700"
          >
            <option value="">All tasks</option>
            {totals.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </div>

        {visible.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No sessions to show.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Started</th>
                  <th className="px-4 py-3">Ended</th>
                  <th className="px-4 py-3 text-right">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((l) => (
                  <tr key={l.id}>
                    <td className="max-w-xs truncate px-4 py-3 font-medium">{l.task.title}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDateTime(l.startTime)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {l.endTime ? (
                        formatDateTime(l.endTime)
                      ) : (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                          Running
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums">
                      {formatClock(secondsOf(l))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
