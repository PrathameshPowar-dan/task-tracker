'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { errorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export default function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const { user, loading, login, signup } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isLogin = mode === 'login';

  useEffect(() => {
    if (!loading && user) router.replace('/tasks');
  }, [loading, user, router]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (isLogin) await login(email, password);
      else await signup(name, email, password);
      router.replace('/tasks');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500';

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-indigo-600">TaskTracker</h1>
        <p className="mb-5 mt-1 text-sm text-slate-600">
          {isLogin ? 'Log in to manage your tasks and time.' : 'Create an account to get started.'}
        </p>

        <form onSubmit={onSubmit} className="space-y-3">
          {!isLogin && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="name">
                Name
              </label>
              <input id="name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="email">
              Email
            </label>
            <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={isLogin ? 1 : 8}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
            {!isLogin && <p className="mt-1 text-xs text-slate-500">At least 8 characters.</p>}
          </div>

          {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {busy ? 'Please wait...' : isLogin ? 'Log in' : 'Sign up'}
          </button>
        </form>

        {isLogin && (
          <button
            type="button"
            onClick={() => {
              setEmail('demo@example.com');
              setPassword('Demo@1234');
            }}
            className="mt-3 w-full text-center text-xs text-slate-500 underline hover:text-slate-700"
          >
            Fill demo credentials
          </button>
        )}

        <p className="mt-4 text-center text-sm text-slate-600">
          {isLogin ? 'No account yet? ' : 'Already have an account? '}
          <Link href={isLogin ? '/signup' : '/login'} className="font-medium text-indigo-600 hover:underline">
            {isLogin ? 'Sign up' : 'Log in'}
          </Link>
        </p>
      </div>
    </div>
  );
}
