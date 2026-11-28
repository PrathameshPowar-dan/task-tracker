'use client';

import { useEffect, useState } from 'react';
import NewTaskForm from '@/components/NewTaskForm';
import TaskCard from '@/components/TaskCard';
import { api, errorMessage } from '@/lib/api';
import { STATUS_LABEL, Task, TaskStatus } from '@/lib/types';
import { useTimer } from '@/context/TimerContext';
import { useToast } from '@/context/ToastContext';

type Filter = 'ALL' | TaskStatus;
const FILTERS: Filter[] = ['ALL', 'PENDING', 'IN_PROGRESS', 'COMPLETED'];

export default function TasksPage() {
  const { version } = useTimer();
  const { notify } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('ALL');

  useEffect(() => {
    let cancelled = false;
    api<{ tasks: Task[] }>('/api/tasks')
      .then((r) => {
        if (!cancelled) setTasks(r.tasks);
      })
      .catch((e) => notify(errorMessage(e), 'error'))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [version, notify]);

  const visible = filter === 'ALL' ? tasks : tasks.filter((t) => t.status === filter);
  const countOf = (f: Filter) => (f === 'ALL' ? tasks.length : tasks.filter((t) => t.status === f).length);

  return (
    <div className="space-y-5">
      <NewTaskForm />

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1 text-sm font-medium ${filter === f ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
              }`}
          >
            {f === 'ALL' ? 'All' : STATUS_LABEL[f]} ({countOf(f)})
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading tasks...</p>
      ) : visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          {tasks.length === 0 ? 'No tasks yet. Add your first one above.' : 'No tasks match this filter.'}
        </p>
      ) : (
        <ul className="space-y-3">
          {visible.map((t) => (
            <TaskCard key={t.id} task={t} />
          ))}
        </ul>
      )}
    </div>
  );
}
