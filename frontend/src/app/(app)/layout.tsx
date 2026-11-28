'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Navbar from '@/components/Navbar';
import TimerBar from '@/components/TimerBar';
import { useAuth } from '@/context/AuthContext';
import { TimerProvider } from '@/context/TimerContext';

// Protects every page inside the (app) group: no user means redirect to /login.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading...</div>
    );
  }

  return (
    <TimerProvider>
      <Navbar />
      <TimerBar />
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </TimerProvider>
  );
}
