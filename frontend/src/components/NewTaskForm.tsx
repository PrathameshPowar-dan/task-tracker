'use client';

import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { Suggestion } from '@/lib/types';
import { useTimer } from '@/context/TimerContext';
import { useToast } from '@/context/ToastContext';

export default function NewTaskForm() {
  const { refresh } = useTimer();
  const { notify } = useToast();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Suggestion | null>(null);

  async function createTask(title: string, description: string) {
    setBusy(true);
    try {
      await api('/api/tasks', { method: 'POST', body: { title, description } });
      setInput('');
      setDraft(null);
      notify('Task created');
      refresh();
    } catch (e) {
      notify(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function enhance() {
    const text = input.trim();
    if (!text) return;
    setBusy(true);
    try {
      const r = await api<{ suggestion: Suggestion }>('/api/tasks/enhance', {
        method: 'POST',
        body: { input: text },
      });
      setDraft(r.suggestion);
    } catch (e) {
      notify(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = input.trim();
    if (text) createTask(text, '');
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <form onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={200}
          placeholder="Describe a task, e.g. follow up with designer"
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={enhance}
            disabled={busy || !input.trim()}
            className="rounded-lg border border-indigo-300 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
          >
            {busy && !draft ? 'Thinking...' : 'Enhance with AI'}
          </button>
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Add
          </button>
        </div>
      </form>

      {draft && (
        <div className="mt-4 rounded-lg border border-indigo-200 bg-indigo-50 p-3">
          <p className="mb-2 text-xs font-medium text-indigo-800">
            {draft.source === 'ai'
              ? 'AI suggestion (edit if you like)'
              : 'AI is unavailable right now. You can edit the text below.'}
          </p>
          <input
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            maxLength={200}
            className="mb-2 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
          <textarea
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            rows={3}
            maxLength={2000}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
          <div className="mt-2 flex gap-2">
            <button
              onClick={() => createTask(draft.title.trim(), draft.description.trim())}
              disabled={busy || !draft.title.trim()}
              className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Save task
            </button>
            <button
              onClick={() => setDraft(null)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Discard
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
