'use client';

import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { formatClock, formatHuman } from '@/lib/format';
import { STATUS_LABEL, Task, TaskStatus } from '@/lib/types';
import { elapsedSeconds, useTimer } from '@/context/TimerContext';
import { useToast } from '@/context/ToastContext';
import StatusBadge from './StatusBadge';

const STATUSES: TaskStatus[] = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];

export default function TaskCard({ task }: { task: Task }) {
  const { active, now, start, stop, refresh } = useTimer();
  const { notify } = useToast();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const [busy, setBusy] = useState(false);

  const running = active !== null && active.taskId === task.id;
  const session = running ? elapsedSeconds(active, now) : 0;
  const completed = task.status === 'COMPLETED';

  async function run(action: () => Promise<unknown>, success?: string) {
    setBusy(true);
    try {
      await action();
      if (success) notify(success);
    } catch (e) {
      notify(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  }

  const changeStatus = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const status = e.target.value;
    return run(async () => {
      await api(`/api/tasks/${task.id}`, { method: 'PATCH', body: { status } });
      refresh();
    });
  };

  const saveEdit = () =>
    run(async () => {
      await api(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        body: { title: title.trim(), description: description.trim() },
      });
      setEditing(false);
      refresh();
    }, 'Task updated');

  const remove = () => {
    if (!window.confirm('Delete this task and all of its time logs?')) return;
    return run(async () => {
      await api(`/api/tasks/${task.id}`, { method: 'DELETE' });
      refresh();
    }, 'Task deleted');
  };

  return (
    <li
      className={`rounded-xl border bg-white p-4 shadow-sm ${
        running ? 'border-indigo-400 ring-2 ring-indigo-200' : 'border-slate-200'
      }`}
    >
      {editing ? (
        <div className="space-y-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            maxLength={2000}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
          <div className="flex gap-2">
            <button
              onClick={saveEdit}
              disabled={busy || !title.trim()}
              className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Save
            </button>
            <button
              onClick={() => {
                setEditing(false);
                setTitle(task.title);
                setDescription(task.description);
              }}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className={`font-medium ${completed ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                {task.title}
              </h3>
              {task.description && <p className="mt-1 text-sm text-slate-600">{task.description}</p>}
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={task.status} />
              <select
                value={task.status}
                onChange={changeStatus}
                disabled={busy}
                aria-label="Change status"
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-600">
              Total: <span className="font-medium text-slate-900">{formatHuman(task.totalSeconds + session)}</span>
              {running && (
                <span className="ml-3 font-mono tabular-nums text-indigo-600">{formatClock(session)}</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {running ? (
                <button
                  onClick={() => run(() => stop(), 'Timer stopped')}
                  disabled={busy}
                  className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  Stop
                </button>
              ) : (
                <button
                  onClick={() => run(() => start(task.id))}
                  disabled={busy || completed}
                  title={completed ? 'Reopen the task to track time' : undefined}
                  className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
                >
                  Start
                </button>
              )}
              <button
                onClick={() => {
                  setTitle(task.title);
                  setDescription(task.description);
                  setEditing(true);
                }}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Edit
              </button>
              <button
                onClick={remove}
                disabled={busy}
                className="rounded-md border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                Delete
              </button>
            </div>
          </div>
        </>
      )}
    </li>
  );
}
