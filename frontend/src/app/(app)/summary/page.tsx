'use client';

import { useEffect, useState } from 'react';
import MinutesChart, { ChartRow } from '@/components/MinutesChart';
import StatusBadge from '@/components/StatusBadge';
import { api, errorMessage } from '@/lib/api';
import { dayRange, formatHuman, fromInputDate, toInputDate } from '@/lib/format';
import { Summary } from '@/lib/types';
import { useTimer } from '@/context/TimerContext';
import { useToast } from '@/context/ToastContext';

const fetchSummary = (date: Date) => {
  const { from, to } = dayRange(date);
  return api<{ summary: Summary }>(
    `/api/summary/daily?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
  ).then((r) => r.summary);
};

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
    </div>
  );
}

export default function SummaryPage() {
  const { version, active } = useTimer();
  const { notify } = useToast();
  const [date, setDate] = useState(() => toInputDate(new Date()));
  const [summary, setSummary] = useState<Summary | null>(null);
  const [week, setWeek] = useState<ChartRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  // While a timer runs, refresh now and then so the running session keeps counting.
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setReload((r) => r + 1), 15000);
    return () => clearInterval(id);
  }, [active]);

  useEffect(() => {
    let cancelled = false;
    fetchSummary(fromInputDate(date))
      .then((s) => {
        if (!cancelled) setSummary(s);
      })
      .catch((e) => notify(errorMessage(e), 'error'))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [date, version, reload, notify]);

  // Bonus: last 7 days, one summary request per day.
  useEffect(() => {
    let cancelled = false;
    const today = new Date();
    const days = Array.from(
      { length: 7 },
      (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i)),
    );
    Promise.all(
      days.map((d) =>
        fetchSummary(d).then((s) => ({
          label: d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }),
          minutes: Math.round((s.totalSeconds / 60) * 10) / 10,
        })),
      ),
    )
      .then((rows) => {
        if (!cancelled) setWeek(rows);
      })
      .catch((e) => notify(errorMessage(e), 'error'));
    return () => {
      cancelled = true;
    };
  }, [version, reload, notify]);

  if (loading || !summary) return <p className="text-sm text-slate-500">Loading summary...</p>;

  const open = summary.counts.inProgress + summary.counts.pending;
  const dayChart: ChartRow[] = summary.tasksWorkedOn.map((t) => ({
    label: t.title.length > 14 ? `${t.title.slice(0, 13)}...` : t.title,
    minutes: Math.round((t.seconds / 60) * 10) / 10,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Daily summary</h1>
        <input
          type="date"
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
          aria-label="Choose a day"
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total time tracked" value={formatHuman(summary.totalSeconds)} />
        <StatCard label="Tasks worked on" value={summary.counts.tasksWorkedOn} />
        <StatCard label="Completed this day" value={summary.counts.completed} />
        <StatCard label="Still in progress or pending" value={open} />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Time per task (minutes)</h2>
        {dayChart.length === 0 ? (
          <p className="text-sm text-slate-500">No time was tracked on this day.</p>
        ) : (
          <MinutesChart data={dayChart} />
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-semibold">Tasks worked on</h2>
          {summary.tasksWorkedOn.length === 0 ? (
            <p className="text-sm text-slate-500">Nothing yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {summary.tasksWorkedOn.map((t) => (
                <li key={t.taskId} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 truncate">{t.title}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    <StatusBadge status={t.status} />
                    <span className="font-medium">{formatHuman(t.seconds)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-semibold">Completed</h2>
          {summary.completedTasks.length === 0 ? (
            <p className="text-sm text-slate-500">No tasks completed on this day.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {summary.completedTasks.map((t) => (
                <li key={t.id} className="py-2 text-sm">
                  {t.title}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Still in progress or pending</h2>
        {summary.openTasks.length === 0 ? (
          <p className="text-sm text-slate-500">All caught up.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {summary.openTasks.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0 truncate">{t.title}</span>
                <StatusBadge status={t.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Last 7 days (minutes tracked)</h2>
        {week.length === 0 ? <p className="text-sm text-slate-500">Loading...</p> : <MinutesChart data={week} />}
      </section>
    </div>
  );
}
